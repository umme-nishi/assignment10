import { Router } from "express";
import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";

export function createUserRoutes({ verifyToken, verifySeller, verifyAdmin }) {
  const router = Router();

  const findUserCollection = async (db, id) => {
    const query = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { id };
    if (await db.collection("user").findOne(query)) return { col: "user", query };
    return { col: "users", query };
  };

  // Public: Featured Creators
  router.get("/creators", async (_req, res, next) => {
    try {
      const db = getDB();
      const creators = await db
        .collection("products")
        .aggregate([
          { $match: { status: "approved" } },
          {
            $group: {
              _id: "$sellerId",
              name: { $first: "$sellerName" },
              image: { $first: "$sellerImage" },
              verified: { $first: "$sellerVerified" },
              productCount: { $sum: 1 },
              totalSales: { $sum: "$totalSales" },
            },
          },
          { $sort: { productCount: -1, totalSales: -1 } },
          { $limit: 4 },
        ])
        .toArray();
      res.json({ success: true, data: creators });
    } catch (err) {
      next(err);
    }
  });

  // Get Own Profile
  router.get("/me", verifyToken, async (req, res, next) => {
    try {
      const db = getDB();
      const { col, query } = await findUserCollection(db, req.user.id);
      const user = await db.collection(col).findOne(query, { projection: { password: 0 } });
      res.json({ success: true, data: user || req.user });
    } catch (err) {
      next(err);
    }
  });

  // Update Own Profile (role, status & isVerifiedSeller strictly locked)
  router.patch("/me", verifyToken, async (req, res, next) => {
    try {
      const db = getDB();
      const { name, image, phone, bio, storeName, storeDescription, portfolioUrl, storeLogo } = req.body;
      const { col, query } = await findUserCollection(db, req.user.id);

      const updateFields = { updatedAt: new Date() };
      if (name !== undefined && String(name).trim()) updateFields.name = String(name).trim();
      if (image !== undefined) updateFields.image = String(image).trim();
      if (phone !== undefined) updateFields.phone = String(phone).trim();
      if (bio !== undefined) updateFields.bio = String(bio).trim();

      if (req.user.role === "seller") {
        if (storeName !== undefined) updateFields["sellerProfile.storeName"] = String(storeName).trim();
        if (storeDescription !== undefined) updateFields["sellerProfile.storeDescription"] = String(storeDescription).trim();
        if (portfolioUrl !== undefined) updateFields["sellerProfile.portfolioUrl"] = String(portfolioUrl).trim();
        if (storeLogo !== undefined) updateFields["sellerProfile.storeLogo"] = String(storeLogo).trim();
      }

      await db.collection(col).updateOne(query, { $set: updateFields });

      // Keep seller display name & avatar synced on their products
      if (req.user.role === "seller" && (updateFields.name || updateFields.image)) {
        const productSync = {};
        if (updateFields.name) productSync.sellerName = updateFields.name;
        if (updateFields.image) productSync.sellerImage = updateFields.image;
        await db.collection("products").updateMany({ sellerId: req.user.id }, { $set: productSync });
      }

      const updatedUser = await db.collection(col).findOne(query, { projection: { password: 0 } });
      res.json({ success: true, message: "Profile updated successfully.", data: updatedUser });
    } catch (err) {
      next(err);
    }
  });

  // Optional 1: Wishlist
  router.get("/wishlist", verifyToken, async (req, res, next) => {
    try {
      const db = getDB();
      const { col, query } = await findUserCollection(db, req.user.id);
      const user = await db.collection(col).findOne(query);
      const ids = (user?.wishlist || []).filter(ObjectId.isValid).map((id) => new ObjectId(id));
      const products = ids.length
        ? await db.collection("products").find({ _id: { $in: ids }, status: "approved" }).toArray()
        : [];
      res.json({ success: true, data: products, ids: user?.wishlist || [] });
    } catch (err) {
      next(err);
    }
  });

  router.post("/wishlist/toggle", verifyToken, async (req, res, next) => {
    try {
      const db = getDB();
      const { productId } = req.body;
      if (!ObjectId.isValid(productId)) return res.status(400).json({ success: false, message: "Invalid product ID." });
      const { col, query } = await findUserCollection(db, req.user.id);
      const user = await db.collection(col).findOne(query);
      const exists = (user?.wishlist || []).includes(productId);
      if (exists) {
        await db.collection(col).updateOne(query, { $pull: { wishlist: productId } });
        return res.json({ success: true, saved: false, message: "Removed from wishlist." });
      }
      await db.collection(col).updateOne(query, { $addToSet: { wishlist: productId } });
      res.json({ success: true, saved: true, message: "Added to wishlist!" });
    } catch (err) {
      next(err);
    }
  });

  // Buyer: Apply to Become a Seller (includes phone & storeLogo)
  router.post("/become-seller", verifyToken, async (req, res, next) => {
    try {
      const db = getDB();
      const { storeName, storeDescription, portfolioUrl, phone, storeLogo } = req.body;
      if (!storeName || !storeDescription) {
        return res.status(400).json({ success: false, message: "Store name and description are required." });
      }
      const { col, query } = await findUserCollection(db, req.user.id);
      const setData = {
        sellerApplication: {
          storeName: String(storeName).trim(),
          storeDescription: String(storeDescription).trim(),
          portfolioUrl: String(portfolioUrl || "").trim(),
          phone: String(phone || "").trim(),
          storeLogo: String(storeLogo || "").trim(),
          status: "pending",
          appliedAt: new Date(),
        },
        "sellerProfile.storeName": String(storeName).trim(),
        "sellerProfile.storeDescription": String(storeDescription).trim(),
        "sellerProfile.portfolioUrl": String(portfolioUrl || "").trim(),
        "sellerProfile.storeLogo": String(storeLogo || "").trim(),
      };
      if (phone) setData.phone = String(phone).trim();

      await db.collection(col).updateOne(query, { $set: setData });
      res.json({ success: true, message: "Seller application submitted successfully." });
    } catch (err) {
      next(err);
    }
  });

  // Optional 4: Seller Verification Request
  router.post("/seller-verification", verifySeller, async (req, res, next) => {
    try {
      const db = getDB();
      const { portfolioLink, identityNote } = req.body;
      if (!portfolioLink || !identityNote) {
        return res.status(400).json({ success: false, message: "Portfolio link and verification note are required." });
      }
      const { col, query } = await findUserCollection(db, req.user.id);
      await db.collection(col).updateOne(query, {
        $set: {
          sellerVerification: {
            portfolioLink: portfolioLink.trim(),
            identityNote: identityNote.trim(),
            status: "pending",
            submittedAt: new Date(),
          },
        },
      });
      res.json({ success: true, message: "Verification request submitted for Admin review." });
    } catch (err) {
      next(err);
    }
  });

  // Admin: List All Users
  router.get("/admin/all", verifyAdmin, async (_req, res, next) => {
    try {
      const db = getDB();
      const users = await db.collection("user").find({}, { projection: { password: 0 } }).sort({ createdAt: -1 }).toArray();
      res.json({ success: true, data: users });
    } catch (err) {
      next(err);
    }
  });

  // Admin: Change Role or Block/Unblock
  router.patch("/admin/:id", verifyAdmin, async (req, res, next) => {
    try {
      const db = getDB();
      const { role, status } = req.body;
      const { col, query } = await findUserCollection(db, req.params.id);
      const target = await db.collection(col).findOne(query);
      if (!target) return res.status(404).json({ success: false, message: "User not found." });

      if (target.role === "admin" && ((role && role !== "admin") || status === "blocked")) {
        const adminCount = await db.collection(col).countDocuments({ role: "admin", status: { $ne: "blocked" } });
        if (adminCount <= 1) {
          return res.status(400).json({ success: false, message: "Cannot demote or block the only active Admin." });
        }
      }

      const update = {};
      if (["admin", "seller", "buyer"].includes(role)) update.role = role;
      if (["active", "blocked"].includes(status)) update.status = status;

      await db.collection(col).updateOne(query, { $set: update });
      res.json({ success: true, message: "User updated." });
    } catch (err) {
      next(err);
    }
  });

  // Admin: Review Seller Applications
  router.patch("/admin/seller-application/:id", verifyAdmin, async (req, res, next) => {
    try {
      const db = getDB();
      const { action } = req.body;
      if (!["approved", "rejected"].includes(action)) {
        return res.status(400).json({ success: false, message: "Action must be approved or rejected." });
      }
      const { col, query } = await findUserCollection(db, req.params.id);
      const update = { "sellerApplication.status": action, "sellerApplication.reviewedAt": new Date() };
      if (action === "approved") update.role = "seller";

      await db.collection(col).updateOne(query, { $set: update });
      res.json({ success: true, message: `Seller application ${action}.` });
    } catch (err) {
      next(err);
    }
  });

  // Admin: Approve/Reject Seller Verification Badge
  router.patch("/admin/seller-verification/:id", verifyAdmin, async (req, res, next) => {
    try {
      const db = getDB();
      const { action } = req.body;
      if (!["approved", "rejected"].includes(action)) {
        return res.status(400).json({ success: false, message: "Action must be approved or rejected." });
      }
      const { col, query } = await findUserCollection(db, req.params.id);
      const verified = action === "approved";
      await db.collection(col).updateOne(query, {
        $set: {
          "sellerVerification.status": action,
          "sellerVerification.reviewedAt": new Date(),
          isVerifiedSeller: verified,
        },
      });
      await db.collection("products").updateMany({ sellerId: req.params.id }, { $set: { sellerVerified: verified } });
      res.json({ success: true, message: `Seller verification ${action}.` });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
