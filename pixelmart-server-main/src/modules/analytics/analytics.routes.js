import { Router } from "express";
import { getDB } from "../../config/db.js";

// Challenge 3: Dynamic Dashboard Statistics via MongoDB Aggregation Pipeline
export function createAnalyticsRoutes({ verifyToken, verifySeller, verifyAdmin }) {
  const router = Router();

  // =========================================================================
  // BUYER DASHBOARD ANALYTICS
  // =========================================================================
  router.get("/buyer", verifyToken, async (req, res, next) => {
    try {
      const db = getDB();
      const [orderStats, reviewCount, recentOrders] = await Promise.all([
        db
          .collection("orders")
          .aggregate([
            { $match: { buyerId: req.user.id, paymentStatus: "paid" } },
            {
              $group: {
                _id: null,
                totalPurchases: { $sum: 1 },
                totalSpent: { $sum: "$totalAmount" },
                totalDownloads: { $sum: { $size: "$items" } },
              },
            },
          ])
          .toArray(),
        db.collection("reviews").countDocuments({ buyerId: req.user.id }),
        db
          .collection("orders")
          .find({ buyerId: req.user.id })
          .sort({ createdAt: -1 })
          .limit(5)
          .toArray(),
      ]);

      res.json({
        success: true,
        data: {
          totalPurchases: orderStats[0]?.totalPurchases || 0,
          totalSpent: Number((orderStats[0]?.totalSpent || 0).toFixed(2)),
          totalDownloads: orderStats[0]?.totalDownloads || 0,
          totalReviews: reviewCount,
          recentOrders,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  // =========================================================================
  // STEP 3: SELLER DASHBOARD ANALYTICS (with rejected count & averageRating)
  // =========================================================================
  router.get("/seller", verifySeller, async (req, res, next) => {
    try {
      const db = getDB();
      const [productStats, salesStats, monthlyStats, bestSelling] = await Promise.all([
        db
          .collection("products")
          .aggregate([
            { $match: { sellerId: req.user.id } },
            {
              $group: {
                _id: "$status",
                count: { $sum: 1 },
                avgRating: { $avg: "$averageRating" },
              },
            },
          ])
          .toArray(),
        db
          .collection("orders")
          .aggregate([
            { $match: { paymentStatus: "paid" } },
            { $unwind: "$items" },
            { $match: { "items.sellerId": req.user.id } },
            {
              $group: {
                _id: null,
                totalSales: { $sum: { $ifNull: ["$items.quantity", 1] } },
                grossSales: { $sum: "$items.grossSale" },
                commission: { $sum: "$items.commission" },
                netEarnings: { $sum: "$items.netEarnings" },
              },
            },
          ])
          .toArray(),
        db
          .collection("orders")
          .aggregate([
            { $match: { paymentStatus: "paid", createdAt: { $type: "date" } } },
            { $unwind: "$items" },
            { $match: { "items.sellerId": req.user.id } },
            {
              $group: {
                _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
                sales: { $sum: "$items.grossSale" },
                earnings: { $sum: "$items.netEarnings" },
              },
            },
            { $sort: { _id: 1 } },
          ])
          .toArray(),
        db
          .collection("products")
          .find({ sellerId: req.user.id })
          .sort({ totalSales: -1 })
          .limit(5)
          .toArray(),
      ]);

      const counts = { total: 0, approved: 0, pending: 0, rejected: 0, archived: 0 };
      let weightedRatingSum = 0;
      let weightedRatingCount = 0;

      productStats.forEach((s) => {
        counts.total += s.count;
        if (counts[s._id] !== undefined) {
          counts[s._id] = s.count;
        }
        if (typeof s.avgRating === "number" && s.avgRating > 0) {
          weightedRatingSum += s.avgRating * s.count;
          weightedRatingCount += s.count;
        }
      });

      const averageRating = weightedRatingCount
        ? Number((weightedRatingSum / weightedRatingCount).toFixed(1))
        : 0;

      res.json({
        success: true,
        data: {
          products: counts,
          averageRating,
          sales: salesStats[0]
            ? {
                totalSales: salesStats[0].totalSales || 0,
                grossSales: Number((salesStats[0].grossSales || 0).toFixed(2)),
                commission: Number((salesStats[0].commission || 0).toFixed(2)),
                netEarnings: Number((salesStats[0].netEarnings || 0).toFixed(2)),
              }
            : { totalSales: 0, grossSales: 0, commission: 0, netEarnings: 0 },
          monthlyChart: monthlyStats.map((m) => ({
            month: m._id,
            sales: Number((m.sales || 0).toFixed(2)),
            earnings: Number((m.earnings || 0).toFixed(2)),
          })),
          bestSelling,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  // =========================================================================
  // STEP 4: ADMIN DASHBOARD ANALYTICS (with userRegistrations & full stats)
  // =========================================================================
  router.get("/admin", verifyAdmin, async (_req, res, next) => {
    try {
      const db = getDB();
      const [
        totalUsers,
        totalSellers,
        totalBuyers,
        totalAdmins,
        totalProducts,
        approvedProducts,
        pendingApprovals,
        rejectedProducts,
        pendingSellerApps,
        pendingVerifications,
        totalReviews,
        pendingOrders,
        orderStats,
        commissionStats,
        categoryChart,
        monthlyRevenue,
        userRegistrations,
        recentOrders,
        recentPendingProducts,
        recentUsers,
      ] = await Promise.all([
        db.collection("user").countDocuments(),
        db.collection("user").countDocuments({ role: "seller" }),
        db.collection("user").countDocuments({ role: "buyer" }),
        db.collection("user").countDocuments({ role: "admin" }),
        db.collection("products").countDocuments(),
        db.collection("products").countDocuments({ status: "approved" }),
        db.collection("products").countDocuments({ status: "pending" }),
        db.collection("products").countDocuments({ status: "rejected" }),
        db.collection("user").countDocuments({ "sellerApplication.status": "pending" }),
        db.collection("user").countDocuments({
          "sellerVerification.status": "pending",
          isVerifiedSeller: { $ne: true },
        }),
        db.collection("reviews").countDocuments(),
        db.collection("orders").countDocuments({ paymentStatus: "pending" }),
        db
          .collection("orders")
          .aggregate([
            { $match: { paymentStatus: "paid" } },
            {
              $group: {
                _id: null,
                totalOrders: { $sum: 1 },
                grossRevenue: { $sum: "$totalAmount" },
              },
            },
          ])
          .toArray(),
        db
          .collection("orders")
          .aggregate([
            { $match: { paymentStatus: "paid" } },
            { $unwind: "$items" },
            {
              $group: {
                _id: null,
                totalCommission: { $sum: { $ifNull: ["$items.commission", 0] } },
                totalItemsSold: { $sum: { $ifNull: ["$items.quantity", 1] } },
              },
            },
          ])
          .toArray(),
        db
          .collection("products")
          .aggregate([
            { $group: { _id: "$categoryName", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
          ])
          .toArray(),
        db
          .collection("orders")
          .aggregate([
            { $match: { paymentStatus: "paid", createdAt: { $type: "date" } } },
            {
              $group: {
                _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
                revenue: { $sum: "$totalAmount" },
                orders: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
          ])
          .toArray(),
        db
          .collection("user")
          .aggregate([
            { $match: { createdAt: { $type: "date" } } },
            {
              $group: {
                _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
                users: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
          ])
          .toArray(),
        db
          .collection("orders")
          .find(
            {},
            {
              projection: {
                orderNumber: 1,
                buyerName: 1,
                buyerEmail: 1,
                totalAmount: 1,
                paymentStatus: 1,
                orderStatus: 1,
                createdAt: 1,
                items: 1,
              },
            }
          )
          .sort({ createdAt: -1 })
          .limit(5)
          .toArray(),
        db
          .collection("products")
          .find(
            { status: "pending" },
            {
              projection: {
                title: 1,
                sellerName: 1,
                categoryName: 1,
                price: 1,
                thumbnail: 1,
                createdAt: 1,
              },
            }
          )
          .sort({ createdAt: -1 })
          .limit(5)
          .toArray(),
        db
          .collection("user")
          .find(
            {},
            {
              projection: {
                name: 1,
                email: 1,
                role: 1,
                status: 1,
                image: 1,
                createdAt: 1,
              },
            }
          )
          .sort({ createdAt: -1 })
          .limit(5)
          .toArray(),
      ]);

      res.json({
        success: true,
        data: {
          totalUsers,
          totalSellers,
          totalBuyers,
          totalAdmins,
          totalProducts,
          approvedProducts,
          pendingApprovals,
          rejectedProducts,
          pendingSellerApps,
          pendingVerifications,
          totalReviews,
          pendingOrders,
          totalOrders: orderStats[0]?.totalOrders || 0,
          grossRevenue: Number((orderStats[0]?.grossRevenue || 0).toFixed(2)),
          platformCommission: Number((commissionStats[0]?.totalCommission || 0).toFixed(2)),
          totalItemsSold: commissionStats[0]?.totalItemsSold || 0,
          categoryChart: categoryChart.map((c) => ({
            name: c._id || "Uncategorized",
            value: c.count,
          })),
          monthlyRevenue: monthlyRevenue.map((m) => ({
            month: m._id,
            revenue: Number((m.revenue || 0).toFixed(2)),
            orders: m.orders,
          })),
          userRegistrations: userRegistrations.map((u) => ({
            month: u._id,
            users: u.users,
          })),
          recentOrders,
          recentPendingProducts,
          recentUsers,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}