import { Router } from "express";
import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";

export function createReviewRoutes({ verifyToken, verifySeller, verifyAdmin }) {
  const router = Router();

  const recomputeRating = async (db, productId) => {
    const stats = await db
      .collection("reviews")
      .aggregate([
        { $match: { productId } },
        { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
      ])
      .toArray();
    if (ObjectId.isValid(productId)) {
      await db.collection("products").updateOne(
        { _id: new ObjectId(productId) },
        { $set: { averageRating: Number((stats[0]?.avg || 0).toFixed(1)), reviewCount: stats[0]?.count || 0 } }
      );
    }
  };

  router.get("/latest", async (_req, res, next) => {
    try {
      const db = getDB();
      const reviews = await db.collection("reviews").find().sort({ createdAt: -1 }).limit(6).toArray();
      res.json({ success: true, data: reviews });
    } catch (err) {
      next(err);
    }
  });

  router.post("/", verifyToken, async (req, res, next) => {
    try {
      const db = getDB();
      const { productId, rating, comment } = req.body;
      if (!productId || !rating || !comment) {
        return res.status(400).json({ success: false, message: "Product ID, rating, and comment are required." });
      }
      const product = await db.collection("products").findOne({ _id: new ObjectId(productId) });
      if (!product) return res.status(404).json({ success: false, message: "Product not found." });
      if (product.sellerId === req.user.id) {
        return res.status(403).json({ success: false, message: "Sellers cannot review their own products." });
      }
      const hasPurchased = await db.collection("orders").findOne({
        buyerId: req.user.id,
        paymentStatus: "paid",
        "items.productId": productId,
      });
      if (!hasPurchased) {
        return res.status(403).json({ success: false, message: "Only verified purchasers can review this product." });
      }

      const reviewDoc = {
        productId,
        productTitle: product.title,
        sellerId: product.sellerId,
        buyerId: req.user.id,
        buyerName: req.user.name,
        buyerImage: req.user.image,
        rating: Math.min(5, Math.max(1, Number(rating))),
        comment: comment.trim(),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await db.collection("reviews").insertOne(reviewDoc);
      await recomputeRating(db, productId);
      res.status(201).json({ success: true, data: reviewDoc });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({ success: false, message: "You already reviewed this product." });
      }
      next(err);
    }
  });

  // Buyer: Update own review
  router.patch("/:id", verifyToken, async (req, res, next) => {
    try {
      const db = getDB();
      const { rating, comment } = req.body;
      const review = await db.collection("reviews").findOne({ _id: new ObjectId(req.params.id) });
      if (!review) return res.status(404).json({ success: false, message: "Review not found." });
      if (review.buyerId !== req.user.id) return res.status(403).json({ success: false, message: "Forbidden." });

      await db.collection("reviews").updateOne(
        { _id: review._id },
        {
          $set: {
            ...(rating ? { rating: Math.min(5, Math.max(1, Number(rating))) } : {}),
            ...(comment ? { comment: comment.trim() } : {}),
            updatedAt: new Date(),
          },
        }
      );
      await recomputeRating(db, review.productId);
      res.json({ success: true, message: "Review updated." });
    } catch (err) {
      next(err);
    }
  });

  router.get("/mine", verifyToken, async (req, res, next) => {
    try {
      const db = getDB();
      const reviews = await db.collection("reviews").find({ buyerId: req.user.id }).sort({ createdAt: -1 }).toArray();
      res.json({ success: true, data: reviews });
    } catch (err) {
      next(err);
    }
  });

  // Seller: Reviews on own products (with optional rating filter)
  router.get("/seller/mine", verifySeller, async (req, res, next) => {
    try {
      const db = getDB();
      const { rating } = req.query;
      const sellerProducts = await db.collection("products").find({ sellerId: req.user.id }).project({ _id: 1 }).toArray();
      const ids = sellerProducts.map((p) => p._id.toString());
      const filter = { productId: { $in: ids } };
      if (rating) filter.rating = Number(rating);
      const reviews = await db.collection("reviews").find(filter).sort({ createdAt: -1 }).toArray();
      res.json({ success: true, data: reviews });
    } catch (err) {
      next(err);
    }
  });

  router.get("/admin/all", verifyAdmin, async (_req, res, next) => {
    try {
      const db = getDB();
      const reviews = await db.collection("reviews").find().sort({ createdAt: -1 }).toArray();
      res.json({ success: true, data: reviews });
    } catch (err) {
      next(err);
    }
  });

  router.delete("/:id", verifyToken, async (req, res, next) => {
    try {
      const db = getDB();
      const review = await db.collection("reviews").findOne({ _id: new ObjectId(req.params.id) });
      if (!review) return res.status(404).json({ success: false, message: "Review not found." });
      if (req.user.role !== "admin" && review.buyerId !== req.user.id) {
        return res.status(403).json({ success: false, message: "Forbidden." });
      }
      await db.collection("reviews").deleteOne({ _id: review._id });
      await recomputeRating(db, review.productId);
      res.json({ success: true, message: "Review deleted." });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
