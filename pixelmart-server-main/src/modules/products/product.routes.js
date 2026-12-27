import { Router } from "express";
import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";

function escapeRegex(value) {
  return String(value || "").trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeStringList(value, separator = /[\n,]+/) {
  const list = Array.isArray(value)
    ? value
    : String(value || "").split(separator);
  return list.map((item) => String(item || "").trim()).filter(Boolean);
}

export function createProductRoutes({
  verifyToken,
  verifySeller,
  verifyAdmin,
  optionalAuth = (_req, _res, next) => next(),
}) {
  const router = Router();

  // Public: Featured 6 Approved Products
  router.get("/featured", async (_req, res, next) => {
    try {
      const db = getDB();
      const products = await db
        .collection("products")
        .find({ status: "approved" })
        .sort({ averageRating: -1, totalSales: -1 })
        .limit(6)
        .toArray();
      res.json({ success: true, data: products });
    } catch (err) {
      next(err);
    }
  });

  // Public: Trending Products (by totalSales)
  router.get("/trending", async (_req, res, next) => {
    try {
      const db = getDB();
      const products = await db
        .collection("products")
        .find({ status: "approved" })
        .sort({ totalSales: -1 })
        .limit(6)
        .toArray();
      res.json({ success: true, data: products });
    } catch (err) {
      next(err);
    }
  });

  // Public: Recently Added Products
  router.get("/recent", async (_req, res, next) => {
    try {
      const db = getDB();
      const products = await db
        .collection("products")
        .find({ status: "approved" })
        .sort({ createdAt: -1 })
        .limit(4)
        .toArray();
      res.json({ success: true, data: products });
    } catch (err) {
      next(err);
    }
  });

  // Public: Active Categories
  router.get("/categories", async (_req, res, next) => {
    try {
      const db = getDB();
      const categories = await db
        .collection("categories")
        .find({ isActive: true })
        .sort({ name: 1 })
        .toArray();
      res.json({ success: true, data: categories });
    } catch (err) {
      next(err);
    }
  });

  // Challenge 1 & 2: Server-Side Search, Filter, Sort & Pagination
  router.get("/", async (req, res, next) => {
    try {
      const db = getDB();
      const {
        search = "",
        category = "",
        minPrice,
        maxPrice,
        rating,
        fileType,
        sort = "recent",
        page = "1",
        limit = "9",
      } = req.query;

      const filter = { status: "approved" };

      if (String(search).trim()) {
        const rx = new RegExp(escapeRegex(search), "i");
        filter.$or = [
          { title: rx },
          { shortDescription: rx },
          { tags: { $in: [rx] } },
          { sellerName: rx },
          { categoryName: rx },
        ];
      }

      if (category && category !== "all") {
        filter.categoryName = new RegExp(`^${escapeRegex(category)}$`, "i");
      }

      const priceFilter = {};
      if (minPrice !== undefined && minPrice !== "" && !Number.isNaN(Number(minPrice))) {
        priceFilter.$gte = Number(minPrice);
      }
      if (maxPrice !== undefined && maxPrice !== "" && !Number.isNaN(Number(maxPrice))) {
        priceFilter.$lte = Number(maxPrice);
      }
      if (Object.keys(priceFilter).length > 0) {
        filter.price = priceFilter;
      }

      if (rating !== undefined && rating !== "" && !Number.isNaN(Number(rating))) {
        filter.averageRating = { $gte: Number(rating) };
      }

      if (fileType && fileType !== "all") {
        filter.fileType = new RegExp(`^${escapeRegex(fileType)}$`, "i");
      }

      const sortMap = {
        price_asc: { price: 1 },
        price_desc: { price: -1 },
        recent: { createdAt: -1 },
        popular: { totalSales: -1 },
      };
      const sortOption = sortMap[sort] || sortMap.recent;

      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const pageSize = Math.min(24, Math.max(1, parseInt(limit, 10) || 9));
      const skip = (pageNum - 1) * pageSize;

      const [items, total] = await Promise.all([
        db
          .collection("products")
          .find(filter)
          .sort(sortOption)
          .skip(skip)
          .limit(pageSize)
          .toArray(),
        db.collection("products").countDocuments(filter),
      ]);

      res.json({
        success: true,
        data: items,
        pagination: {
          total,
          page: pageNum,
          pageSize,
          totalPages: Math.ceil(total / pageSize) || 1,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  // Seller: My Products
  router.get("/seller/mine", verifySeller, async (req, res, next) => {
    try {
      const db = getDB();
      const products = await db
        .collection("products")
        .find({ sellerId: req.user.id })
        .sort({ createdAt: -1 })
        .toArray();
      res.json({ success: true, data: products });
    } catch (err) {
      next(err);
    }
  });

  // Admin: All Products (Paginated - 2nd Paginated Page for Challenge 2)
  router.get("/admin/all", verifyAdmin, async (req, res, next) => {
    try {
      const db = getDB();
      const { status = "all", search = "", page = "1", limit = "8" } = req.query;
      const filter = {};

      if (status && status !== "all") {
        filter.status = status;
      }
      if (String(search).trim()) {
        const rx = new RegExp(escapeRegex(search), "i");
        filter.$or = [{ title: rx }, { sellerName: rx }];
      }

      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const pageSize = Math.min(50, Math.max(1, parseInt(limit, 10) || 8));

      const [items, total] = await Promise.all([
        db
          .collection("products")
          .find(filter)
          .sort({ createdAt: -1 })
          .skip((pageNum - 1) * pageSize)
          .limit(pageSize)
          .toArray(),
        db.collection("products").countDocuments(filter),
      ]);

      res.json({
        success: true,
        data: items,
        pagination: {
          total,
          page: pageNum,
          pageSize,
          totalPages: Math.ceil(total / pageSize) || 1,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  // Public: Single Product Details (unapproved products visible only to Admin or owning Seller)
  router.get("/:id", optionalAuth, async (req, res, next) => {
    try {
      const db = getDB();
      const { id } = req.params;
      if (!ObjectId.isValid(id)) {
        return res.status(400).json({ success: false, message: "Invalid product ID." });
      }

      const product = await db.collection("products").findOne({ _id: new ObjectId(id) });
      if (!product) {
        return res.status(404).json({ success: false, message: "Product not found." });
      }

      const isAdmin = req.user?.role === "admin";
      const isOwner = Boolean(req.user?.id && product.sellerId === req.user.id);
      if (product.status !== "approved" && !isAdmin && !isOwner) {
        return res.status(404).json({ success: false, message: "Product not found." });
      }

      const reviews = await db
        .collection("reviews")
        .find({ productId: id, status: { $ne: "removed" } })
        .sort({ createdAt: -1 })
        .toArray();

      res.json({ success: true, data: { ...product, reviews } });
    } catch (err) {
      next(err);
    }
  });

  // Seller: Create Product (Always Pending)
  router.post("/", verifySeller, async (req, res, next) => {
    try {
      const db = getDB();
      const {
        title,
        categoryName,
        shortDescription,
        fullDescription,
        thumbnail,
        previewImages = [],
        livePreviewUrl = "",
        fileStorageKey,
        price,
        discountPrice,
        tags = [],
        fileType,
        fileSize,
      } = req.body;

      if (
        !title ||
        !categoryName ||
        !shortDescription ||
        !thumbnail ||
        !fileStorageKey ||
        price === undefined ||
        price === "" ||
        !fileType
      ) {
        return res.status(400).json({ success: false, message: "Missing required product fields." });
      }

      const numPrice = Number(price);
      if (Number.isNaN(numPrice) || numPrice < 100) {
        return res.status(400).json({ success: false, message: "Please provide a valid price in BDT." });
      }

      const hasDiscountInput =
        discountPrice !== undefined && discountPrice !== null && String(discountPrice).trim() !== "";
      const numDiscount = hasDiscountInput ? Number(discountPrice) : null;
      if (numDiscount !== null && (Number.isNaN(numDiscount) || numDiscount < 0 || numDiscount >= numPrice)) {
        return res
          .status(400)
          .json({ success: false, message: "Discount price must be lower than regular price." });
      }

      const newProduct = {
        title: String(title).trim(),
        categoryName: String(categoryName).trim(),
        shortDescription: String(shortDescription).trim(),
        fullDescription: String(fullDescription || shortDescription).trim(),
        thumbnail: String(thumbnail).trim(),
        previewImages: normalizeStringList(previewImages),
        livePreviewUrl: String(livePreviewUrl || "").trim(),
        fileStorageKey: String(fileStorageKey).trim(),
        price: numPrice,
        discountPrice: numDiscount,
        tags: normalizeStringList(tags, ","),
        fileType: String(fileType).trim().toUpperCase(),
        fileSize: String(fileSize || "14 MB").trim(),
        version: "1.0.0",
        updateNotes: [],
        sellerId: req.user.id,
        sellerName: req.user.name,
        sellerImage: req.user.image,
        sellerVerified: req.user.isVerifiedSeller,
        status: "pending",
        rejectionReason: "",
        totalSales: 0,
        averageRating: 0,
        reviewCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const result = await db.collection("products").insertOne(newProduct);
      res.status(201).json({ success: true, data: { ...newProduct, _id: result.insertedId } });
    } catch (err) {
      next(err);
    }
  });

  // Seller: Update Own Product, Archive, or Publish Update Notification (Optional 5)
  router.patch("/:id", verifySeller, async (req, res, next) => {
    try {
      const db = getDB();
      if (!ObjectId.isValid(req.params.id)) {
        return res.status(400).json({ success: false, message: "Invalid product ID." });
      }

      const product = await db.collection("products").findOne({ _id: new ObjectId(req.params.id) });
      if (!product) {
        return res.status(404).json({ success: false, message: "Product not found." });
      }
      if (product.sellerId !== req.user.id) {
        return res.status(403).json({ success: false, message: "Forbidden: Not your product." });
      }

      const {
        title,
        price,
        discountPrice,
        shortDescription,
        fullDescription,
        livePreviewUrl,
        previewImages,
        version,
        updateNote,
        status,
        reSubmitForApproval,
      } = req.body;

      const updateFields = { updatedAt: new Date() };
      if (title !== undefined && String(title).trim()) updateFields.title = String(title).trim();

      if (price !== undefined && price !== "") {
        const numPrice = Number(price);
        if (Number.isNaN(numPrice) || numPrice < 100) {
          return res.status(400).json({ success: false, message: "Please provide a valid price in BDT." });
        }
        updateFields.price = numPrice;
      }

      if (discountPrice !== undefined) {
        const hasDiscountInput = discountPrice !== null && String(discountPrice).trim() !== "";
        if (!hasDiscountInput) {
          updateFields.discountPrice = null;
        } else {
          const numDiscount = Number(discountPrice);
          const effectivePrice = updateFields.price ?? product.price;
          if (Number.isNaN(numDiscount) || numDiscount < 0 || numDiscount >= effectivePrice) {
            return res
              .status(400)
              .json({ success: false, message: "Discount price must be lower than regular price." });
          }
          updateFields.discountPrice = numDiscount;
        }
      }

      if (shortDescription !== undefined && String(shortDescription).trim()) {
        updateFields.shortDescription = String(shortDescription).trim();
      }
      if (fullDescription !== undefined) {
        updateFields.fullDescription = String(fullDescription).trim();
      }
      if (livePreviewUrl !== undefined) {
        updateFields.livePreviewUrl = String(livePreviewUrl).trim();
      }
      if (previewImages !== undefined) {
        updateFields.previewImages = normalizeStringList(previewImages);
      }
      if (version !== undefined && String(version).trim()) {
        updateFields.version = String(version).trim();
      }

      // Sellers may archive their own product or resubmit to pending (never self-approve)
      if (status === "archived") {
        updateFields.status = "archived";
      } else if (reSubmitForApproval) {
        updateFields.status = "pending";
        updateFields.rejectionReason = "";
      }

      const updateOp = { $set: updateFields };
      if (updateNote && String(updateNote).trim()) {
        updateOp.$push = {
          updateNotes: {
            version: updateFields.version || product.version || "1.1.0",
            note: String(updateNote).trim(),
            releasedAt: new Date(),
          },
        };
      }

      await db.collection("products").updateOne({ _id: product._id }, updateOp);
      res.json({ success: true, message: "Product updated successfully." });
    } catch (err) {
      next(err);
    }
  });

  // Admin: Approve / Reject / Archive Product
  router.patch("/:id/status", verifyAdmin, async (req, res, next) => {
    try {
      const db = getDB();
      if (!ObjectId.isValid(req.params.id)) {
        return res.status(400).json({ success: false, message: "Invalid product ID." });
      }

      const { status, rejectionReason = "" } = req.body;
      if (!["approved", "rejected", "archived", "pending"].includes(status)) {
        return res.status(400).json({ success: false, message: "Invalid status." });
      }
      if (status === "rejected" && !String(rejectionReason).trim()) {
        return res.status(400).json({ success: false, message: "Rejection reason is required." });
      }

      const result = await db.collection("products").updateOne(
        { _id: new ObjectId(req.params.id) },
        {
          $set: {
            status,
            rejectionReason: status === "rejected" ? String(rejectionReason).trim() : "",
            updatedAt: new Date(),
          },
        }
      );

      if (result.matchedCount === 0) {
        return res.status(404).json({ success: false, message: "Product not found." });
      }

      res.json({ success: true, message: `Product marked as ${status}.` });
    } catch (err) {
      next(err);
    }
  });

  // Seller or Admin: Delete Product
  router.delete("/:id", verifyToken, async (req, res, next) => {
    try {
      const db = getDB();
      if (!ObjectId.isValid(req.params.id)) {
        return res.status(400).json({ success: false, message: "Invalid product ID." });
      }

      const product = await db.collection("products").findOne({ _id: new ObjectId(req.params.id) });
      if (!product) {
        return res.status(404).json({ success: false, message: "Product not found." });
      }
      if (req.user.role !== "admin" && product.sellerId !== req.user.id) {
        return res.status(403).json({ success: false, message: "Forbidden: Not your product." });
      }

      await db.collection("products").deleteOne({ _id: product._id });
      res.json({ success: true, message: "Product deleted." });
    } catch (err) {
      next(err);
    }
  });

  return router;
}