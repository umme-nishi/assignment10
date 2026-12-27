import { Router } from "express";
import { ObjectId } from "mongodb";
import crypto from "crypto";
import fs from "fs";
import path from "path";

import Stripe from "stripe";
import { getDB } from "../../config/db.js";
import { env } from "../../config/env.js";

const stripe = env.STRIPE_SECRET_KEY ? new Stripe(env.STRIPE_SECRET_KEY) : null;
const STRIPE_CURRENCY = (env.STRIPE_CURRENCY || "bdt").toLowerCase();
const BDT_PER_USD = Number(env.BDT_PER_USD || 120) > 0 ? Number(env.BDT_PER_USD || 120) : 120;

function generateLicenseKey() {
  const seg = () => crypto.randomBytes(2).toString("hex").toUpperCase();
  return `PM-${seg()}-${seg()}-${seg()}`;
}

function escapeRegex(value) {
  return String(value || "").trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toStripeUnitAmount(amountBdt) {
  if (STRIPE_CURRENCY === "usd") {
    return Math.max(50, Math.round((Number(amountBdt) / BDT_PER_USD) * 100)); // min $0.50
  }
  return Math.max(10000, Math.round(Number(amountBdt) * 100)); // min ৳100.00
}

// Atomic & idempotent finalizer shared by /verify-payment and the Stripe webhook
async function finalizePaidOrder({ db, orderId, transactionId, gateway }) {
  const oid = typeof orderId === "string" ? new ObjectId(orderId) : orderId;

  const claimResult = await db.collection("orders").findOneAndUpdate(
    { _id: oid, paymentStatus: { $ne: "paid" } },
    {
      $set: {
        paymentStatus: "paid",
        orderStatus: "completed",
        transactionId,
        paymentGateway: gateway,
        paidAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );

  // Support mongodb v6 direct doc return as well as { value }
  const updatedOrder = claimResult?.value !== undefined ? claimResult.value : claimResult;

  if (!updatedOrder) {
    return await db.collection("orders").findOne({ _id: oid });
  }

  if (updatedOrder.couponCode) {
    await db.collection("categories").updateOne(
      { slug: "__platform_coupons__", "coupons.code": updatedOrder.couponCode },
      {
        $inc: { "coupons.$.usedCount": 1 },
        $addToSet: { "coupons.$.usedBy": updatedOrder.buyerId },
      }
    );
  }

  await db.collection("payments").updateOne(
    { transactionId },
    {
      $setOnInsert: {
        orderId: updatedOrder._id.toString(),
        orderNumber: updatedOrder.orderNumber,
        buyerId: updatedOrder.buyerId,
        buyerEmail: updatedOrder.buyerEmail,
        transactionId,
        gateway,
        amount: updatedOrder.totalAmount,
        currency: updatedOrder.paymentCurrency || STRIPE_CURRENCY,
        status: "paid",
        validatedAt: new Date(),
      },
    },
    { upsert: true }
  );

  for (const item of updatedOrder.items || []) {
    if (ObjectId.isValid(item.productId)) {
      await db
        .collection("products")
        .updateOne({ _id: new ObjectId(item.productId) }, { $inc: { totalSales: item.quantity || 1 } });
    }
  }

  return updatedOrder;
}

// Mount with express.raw({ type: "application/json" }) BEFORE express.json()
export function createStripeWebhookHandler() {
  return async (req, res) => {
    if (!stripe || !env.STRIPE_WEBHOOK_SECRET) {
      return res.status(400).send("Stripe webhook is not configured.");
    }

    const sig = req.headers["stripe-signature"];
    let event;
    try {
      event = stripe.webhooks.constructEvent(req.body, sig, env.STRIPE_WEBHOOK_SECRET);
    } catch (err) {
      console.error("Stripe webhook signature verification failed:", err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    try {
      const db = getDB();
      if (event.type === "checkout.session.completed") {
        const session = event.data.object;
        const orderId = session.metadata?.orderId;
        if (orderId && ObjectId.isValid(orderId) && session.payment_status === "paid") {
          const order = await db.collection("orders").findOne({ _id: new ObjectId(orderId) });
          if (order && (!order.stripeExpectedAmount || session.amount_total === order.stripeExpectedAmount)) {
            const transactionId = session.payment_intent || session.id;
            await finalizePaidOrder({ db, orderId: order._id, transactionId, gateway: "stripe" });
          }
        }
      } else if (event.type === "checkout.session.expired") {
        const session = event.data.object;
        const orderId = session.metadata?.orderId;
        if (orderId && ObjectId.isValid(orderId)) {
          await db.collection("orders").updateOne(
            { _id: new ObjectId(orderId), paymentStatus: "pending" },
            { $set: { paymentStatus: "cancelled", orderStatus: "cancelled", updatedAt: new Date() } }
          );
        }
      }
      return res.json({ received: true });
    } catch (err) {
      console.error("Stripe webhook processing error:", err);
      return res.status(500).json({ error: "Webhook processing failed." });
    }
  };
}

export function createOrderRoutes({ verifyToken, verifySeller, verifyAdmin }) {
  const router = Router();

  const getCouponsDoc = async (db) => {
    let doc = await db.collection("categories").findOne({ slug: "__platform_coupons__" });
    if (!doc) {
      doc = { slug: "__platform_coupons__", name: "System Coupons", isActive: false, coupons: [] };
      await db.collection("categories").insertOne(doc);
    }
    return doc;
  };

  // Admin: List & Create Coupons
  router.get("/coupons", verifyAdmin, async (_req, res, next) => {
    try {
      const db = getDB();
      const doc = await getCouponsDoc(db);
      res.json({ success: true, data: doc.coupons || [] });
    } catch (err) {
      next(err);
    }
  });

  router.post("/coupons", verifyAdmin, async (req, res, next) => {
    try {
      const db = getDB();
      const { code, discountPercent, maxUses = 100, expiresAt } = req.body;
      if (!code || !discountPercent) {
        return res.status(400).json({ success: false, message: "Coupon code and discount percent are required." });
      }
      const doc = await getCouponsDoc(db);
      const normalized = String(code).trim().toUpperCase();
      if ((doc.coupons || []).some((c) => c.code === normalized)) {
        return res.status(409).json({ success: false, message: "Coupon code already exists." });
      }
      const coupon = {
        code: normalized,
        discountPercent: Math.min(80, Math.max(1, Number(discountPercent))),
        maxUses: Number(maxUses) || 100,
        usedCount: 0,
        usedBy: [],
        expiresAt: expiresAt ? new Date(expiresAt) : new Date(Date.now() + 90 * 86400000),
        isActive: true,
        createdAt: new Date(),
      };
      await db.collection("categories").updateOne({ slug: "__platform_coupons__" }, { $push: { coupons: coupon } });
      res.status(201).json({ success: true, data: coupon });
    } catch (err) {
      next(err);
    }
  });

  // Buyer: Validate Coupon
  router.post("/coupons/validate", verifyToken, async (req, res, next) => {
    try {
      const db = getDB();
      const { code } = req.body;
      const doc = await getCouponsDoc(db);
      const coupon = (doc.coupons || []).find((c) => c.code === String(code || "").trim().toUpperCase() && c.isActive);
      if (!coupon) return res.status(404).json({ success: false, message: "Invalid or inactive coupon code." });
      if (new Date(coupon.expiresAt) < new Date()) return res.status(400).json({ success: false, message: "Coupon has expired." });
      if (coupon.usedCount >= coupon.maxUses) return res.status(400).json({ success: false, message: "Coupon usage limit reached." });
      if ((coupon.usedBy || []).includes(req.user.id)) return res.status(400).json({ success: false, message: "You already used this coupon." });

      res.json({ success: true, data: { code: coupon.code, discountPercent: coupon.discountPercent } });
    } catch (err) {
      next(err);
    }
  });

  // Create Checkout Session (Stripe + Coupon + License Key + 10%/90% Split)
  router.post("/checkout", verifyToken, async (req, res, next) => {
    try {
      const db = getDB();
      const { productIds, couponCode = "" } = req.body;
      if (!Array.isArray(productIds) || productIds.length === 0) {
        return res.status(400).json({ success: false, message: "No products provided." });
      }

      const uniqueIds = [...new Set(productIds.filter((id) => ObjectId.isValid(id)))];
      const objectIds = uniqueIds.map((id) => new ObjectId(id));
      const products = await db.collection("products").find({ _id: { $in: objectIds }, status: "approved" }).toArray();
      if (products.length === 0) {
        return res.status(404).json({ success: false, message: "No valid approved products found." });
      }

      let couponDiscountPercent = 0;
      let appliedCoupon = "";
      if (String(couponCode).trim()) {
        const doc = await getCouponsDoc(db);
        const coupon = (doc.coupons || []).find((c) => c.code === String(couponCode).trim().toUpperCase() && c.isActive);
        if (
          coupon &&
          new Date(coupon.expiresAt) >= new Date() &&
          coupon.usedCount < coupon.maxUses &&
          !(coupon.usedBy || []).includes(req.user.id)
        ) {
          couponDiscountPercent = coupon.discountPercent;
          appliedCoupon = coupon.code;
        }
      }

      let subtotal = 0;
      const items = products.map((p) => {
        const baseEffective = p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price;
        subtotal += p.price;
        const afterCoupon = Math.round(baseEffective * (1 - couponDiscountPercent / 100));
        const commission = Number((afterCoupon * 0.1).toFixed(2));
        const netEarnings = Number((afterCoupon * 0.9).toFixed(2));
        return {
          productId: p._id.toString(),
          sellerId: p.sellerId,
          sellerName: p.sellerName,
          title: p.title,
          thumbnail: p.thumbnail,
          fileType: p.fileType,
          fileSize: p.fileSize,
          fileStorageKey: p.fileStorageKey,
          licenseKey: generateLicenseKey(),
          version: p.version || "1.0.0",
          price: p.price,
          discountPrice: p.discountPrice,
          quantity: 1,
          grossSale: afterCoupon,
          commission,
          netEarnings,
        };
      });

      const totalAmount = items.reduce((acc, i) => acc + i.grossSale, 0);
      const discountAmount = Number((subtotal - totalAmount).toFixed(2));
      const orderNumber = `PM-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const lineItems = items.map((item) => ({
        price_data: {
          currency: STRIPE_CURRENCY,
          product_data: { name: item.title },
          unit_amount: toStripeUnitAmount(item.grossSale),
        },
        quantity: 1,
      }));
      const stripeExpectedAmount = lineItems.reduce((sum, li) => sum + li.price_data.unit_amount * li.quantity, 0);

      const orderDoc = {
        orderNumber,
        buyerId: req.user.id,
        buyerName: req.user.name,
        buyerEmail: req.user.email,
        items,
        subtotal,
        discountAmount,
        couponCode: appliedCoupon,
        totalAmount,
        paymentCurrency: stripe ? STRIPE_CURRENCY : "bdt",
        stripeExpectedAmount: stripe ? stripeExpectedAmount : totalAmount,
        paymentGateway: stripe ? "stripe" : "demo-verified",
        paymentStatus: "pending",
        orderStatus: "processing",
        messages: [],
        createdAt: new Date(),
      };

      const orderRes = await db.collection("orders").insertOne(orderDoc);
      const clientOrigin = env.CLIENT_URL.split(",")[0].trim().replace(/\/+$/, "");

      if (stripe) {
        try {
          const session = await stripe.checkout.sessions.create({
            mode: "payment",
            customer_email: req.user.email,
            line_items: lineItems,
            metadata: { orderId: orderRes.insertedId.toString(), orderNumber },
            success_url: `${clientOrigin}/payment/success?session_id={CHECKOUT_SESSION_ID}&order_id=${orderRes.insertedId}`,
            cancel_url: `${clientOrigin}/payment/cancelled?order_id=${orderRes.insertedId}`,
          });

          await db
            .collection("orders")
            .updateOne({ _id: orderRes.insertedId }, { $set: { stripeSessionId: session.id } });

          return res.json({ success: true, gateway: "stripe", checkoutUrl: session.url, orderId: orderRes.insertedId });
        } catch (stripeErr) {
          await db
            .collection("orders")
            .updateOne(
              { _id: orderRes.insertedId },
              { $set: { paymentStatus: "failed", orderStatus: "failed", updatedAt: new Date() } }
            );
          throw stripeErr;
        }
      }

      return res.json({
        success: true,
        gateway: "demo-verified",
        orderId: orderRes.insertedId,
        checkoutUrl: `${clientOrigin}/payment/success?demo=true&order_id=${orderRes.insertedId}`,
      });
    } catch (err) {
      next(err);
    }
  });

  // Verify Payment (Idempotent, ownership-checked & Stripe metadata/amount verified)
  router.post("/verify-payment", verifyToken, async (req, res, next) => {
    try {
      const db = getDB();
      const { orderId, sessionId } = req.body;
      if (!ObjectId.isValid(orderId)) return res.status(400).json({ success: false, message: "Invalid order ID." });

      const order = await db.collection("orders").findOne({ _id: new ObjectId(orderId) });
      if (!order) return res.status(404).json({ success: false, message: "Order not found." });
      if (order.buyerId !== req.user.id && req.user.role !== "admin") {
        return res.status(403).json({ success: false, message: "Forbidden." });
      }

      if (order.paymentStatus === "paid") {
        return res.json({ success: true, message: "Order already verified.", data: order, transactionId: order.transactionId });
      }

      let transactionId = `TXN-${Date.now()}-${Math.floor(Math.random() * 999)}`;
      if (stripe) {
        if (!sessionId) {
          return res.status(400).json({ success: false, message: "Missing Stripe session ID." });
        }
        const session = await stripe.checkout.sessions.retrieve(sessionId);
        if (session.metadata?.orderId !== order._id.toString()) {
          return res.status(400).json({ success: false, message: "Stripe session does not match this order." });
        }
        if (session.payment_status !== "paid") {
          return res.status(400).json({ success: false, message: "Payment has not been completed yet." });
        }
        if (order.stripeExpectedAmount && session.amount_total !== order.stripeExpectedAmount) {
          return res.status(400).json({ success: false, message: "Paid amount does not match order total." });
        }
        transactionId = session.payment_intent || session.id;
      }

      const updatedOrder = await finalizePaidOrder({
        db,
        orderId: order._id,
        transactionId,
        gateway: stripe ? "stripe" : "demo-verified",
      });

      res.json({ success: true, message: "Payment verified!", data: updatedOrder, transactionId });
    } catch (err) {
      next(err);
    }
  });

  // Buyer: My Purchases (enriched with latest product updateNotes)
  router.get("/buyer/mine", verifyToken, async (req, res, next) => {
    try {
      const db = getDB();
      const orders = await db.collection("orders").find({ buyerId: req.user.id }).sort({ createdAt: -1 }).toArray();
      const productIds = orders.flatMap((o) => (o.items || []).map((i) => i.productId)).filter(ObjectId.isValid);
      const products = productIds.length
        ? await db.collection("products").find({ _id: { $in: productIds.map((id) => new ObjectId(id)) } }).toArray()
        : [];
      const pMap = Object.fromEntries(products.map((p) => [p._id.toString(), p]));

      const enriched = orders.map((o) => ({
        ...o,
        items: (o.items || []).map((i) => ({
          ...i,
          latestVersion: pMap[i.productId]?.version || i.version || "1.0.0",
          updateNotes: pMap[i.productId]?.updateNotes || [],
        })),
      }));

      res.json({ success: true, data: enriched });
    } catch (err) {
      next(err);
    }
  });

  // Order Chat (Buyer / Seller / Admin Communication)
  router.post("/:orderId/messages", verifyToken, async (req, res, next) => {
    try {
      const db = getDB();
      if (!ObjectId.isValid(req.params.orderId)) return res.status(400).json({ success: false, message: "Invalid order ID." });
      const { text } = req.body;
      if (!text || !String(text).trim()) return res.status(400).json({ success: false, message: "Message cannot be empty." });
      const order = await db.collection("orders").findOne({ _id: new ObjectId(req.params.orderId) });
      if (!order) return res.status(404).json({ success: false, message: "Order not found." });

      const isSellerOnOrder = (order.items || []).some((i) => i.sellerId === req.user.id);
      if (order.buyerId !== req.user.id && !isSellerOnOrder && req.user.role !== "admin") {
        return res.status(403).json({ success: false, message: "Forbidden." });
      }

      const msg = {
        senderId: req.user.id,
        senderName: req.user.name,
        senderRole: req.user.role,
        text: String(text).trim(),
        sentAt: new Date(),
      };
      await db.collection("orders").updateOne({ _id: order._id }, { $push: { messages: msg } });
      res.status(201).json({ success: true, data: msg });
    } catch (err) {
      next(err);
    }
  });

   // Seller: Sales, Buyer Payment Details & Order Messages
  router.get("/seller/sales", verifySeller, async (req, res, next) => {
    try {
      const db = getDB();
      const sales = await db
        .collection("orders")
        .aggregate([
          { $match: { paymentStatus: "paid" } },
          { $unwind: "$items" },
          { $match: { "items.sellerId": req.user.id } },
          {
            $project: {
              orderId: "$_id",
              orderNumber: 1,
              buyerName: 1,
              buyerEmail: 1,
              transactionId: 1,
              paymentGateway: 1,
              paymentStatus: 1,
              orderStatus: 1,
              couponCode: 1,
              paidAt: 1,
              messages: 1,
              createdAt: 1,
              productTitle: "$items.title",
              productId: "$items.productId",
              version: { $ifNull: ["$items.version", "1.0.0"] },
              fileType: { $ifNull: ["$items.fileType", "ZIP"] },
              unitPrice: "$items.price",
              discountPrice: "$items.discountPrice",
              quantity: { $ifNull: ["$items.quantity", 1] },
              grossSale: { $ifNull: ["$items.grossSale", 0] },
              commission: { $ifNull: ["$items.commission", 0] },
              netEarnings: { $ifNull: ["$items.netEarnings", 0] },
            },
          },
          { $sort: { createdAt: -1 } },
        ])
        .toArray();

      res.json({ success: true, data: sales });
    } catch (err) {
      next(err);
    }
  });


  // Admin: All Orders (search & filter)
  router.get("/admin/all", verifyAdmin, async (req, res, next) => {
    try {
      const db = getDB();
      const { search = "", status = "all" } = req.query;
      const filter = {};
      if (status !== "all") filter.paymentStatus = status;
      if (search.trim()) {
        const rx = new RegExp(escapeRegex(search), "i");
        filter.$or = [{ orderNumber: rx }, { buyerEmail: rx }];
      }
      const orders = await db.collection("orders").find(filter).sort({ createdAt: -1 }).toArray();
      res.json({ success: true, data: orders });
    } catch (err) {
      next(err);
    }
  });

    // Admin: All Payments enriched with Buyer -> Seller payout breakdown & reason
  router.get("/admin/payments", verifyAdmin, async (req, res, next) => {
    try {
      const db = getDB();
      const { search = "", status = "all", gateway = "all" } = req.query;

      const preMatch = {};
      if (status && status !== "all") {
        preMatch.status = status;
      }
      if (gateway === "stripe") {
        preMatch.$or = [{ gateway: "stripe" }, { transactionId: /^(pi_|cs_)/ }];
      } else if (gateway === "demo-verified") {
        preMatch.$and = [
          { gateway: { $ne: "stripe" } },
          { transactionId: { $not: /^(pi_|cs_)/ } },
        ];
      }

      const pipeline = [
        { $match: preMatch },
        {
          $addFields: {
            orderObjId: {
              $convert: { input: "$orderId", to: "objectId", onError: null, onNull: null },
            },
          },
        },
        {
          $lookup: {
            from: "orders",
            let: { oid: "$orderObjId", ordNo: "$orderNumber" },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $or: [
                      { $and: [{ $ne: ["$$oid", null] }, { $eq: ["$_id", "$$oid"] }] },
                      {
                        $and: [
                          { $gt: [{ $strLenCP: { $toString: { $ifNull: ["$$ordNo", ""] } } }, 0] },
                          { $eq: ["$orderNumber", "$$ordNo"] },
                        ],
                      },
                    ],
                  },
                },
              },
              {
                $project: {
                  buyerName: 1,
                  buyerEmail: 1,
                  orderNumber: 1,
                  orderStatus: 1,
                  paymentStatus: 1,
                  paymentGateway: 1,
                  paymentCurrency: 1,
                  stripeExpectedAmount: 1,
                  subtotal: 1,
                  discountAmount: 1,
                  couponCode: 1,
                  totalAmount: 1,
                  createdAt: 1,
                  paidAt: 1,
                  items: {
                    productId: 1,
                    title: 1,
                    sellerId: 1,
                    sellerName: 1,
                    fileType: 1,
                    version: 1,
                    quantity: 1,
                    price: 1,
                    discountPrice: 1,
                    grossSale: 1,
                    commission: 1,
                    netEarnings: 1,
                  },
                },
              },
            ],
            as: "orderDoc",
          },
        },
        { $unwind: { path: "$orderDoc", preserveNullAndEmptyArrays: true } },
      ];

      if (String(search).trim()) {
        const rx = new RegExp(escapeRegex(search), "i");
        pipeline.push({
          $match: {
            $or: [
              { transactionId: rx },
              { orderNumber: rx },
              { buyerEmail: rx },
              { "orderDoc.buyerName": rx },
              { "orderDoc.items.sellerName": rx },
              { "orderDoc.items.title": rx },
            ],
          },
        });
      }

      pipeline.push({ $sort: { validatedAt: -1 } });

      const [rows, overallAgg] = await Promise.all([
        db.collection("payments").aggregate(pipeline).toArray(),
        db
          .collection("payments")
          .aggregate([
            {
              $group: {
                _id: "$status",
                count: { $sum: 1 },
                amount: { $sum: { $ifNull: ["$amount", 0] } },
              },
            },
          ])
          .toArray(),
      ]);

      const formatted = rows.map((p) => {
        const order = p.orderDoc || null;
        const items = Array.isArray(order?.items) ? order.items : [];
        const sellerMap = new Map();

        let totalCommission = 0;
        let totalSellerNet = 0;

        const cleanItems = items.map((item) => {
          const gross = Number(item.grossSale ?? item.price ?? 0);
          const commission = Number(item.commission ?? Number((gross * 0.1).toFixed(2)));
          const netEarnings = Number(item.netEarnings ?? Number((gross * 0.9).toFixed(2)));

          totalCommission += commission;
          totalSellerNet += netEarnings;

          const sellerKey = String(item.sellerId || item.sellerName || "unknown");
          const existing = sellerMap.get(sellerKey) || {
            sellerId: String(item.sellerId || ""),
            sellerName: item.sellerName || "Creator",
            products: [],
            grossTotal: 0,
            commissionTotal: 0,
            netTotal: 0,
          };
          existing.products.push(item.title || "Digital Product");
          existing.grossTotal = Number((existing.grossTotal + gross).toFixed(2));
          existing.commissionTotal = Number((existing.commissionTotal + commission).toFixed(2));
          existing.netTotal = Number((existing.netTotal + netEarnings).toFixed(2));
          sellerMap.set(sellerKey, existing);

          return {
            productId: item.productId || "",
            title: item.title || "Digital Product",
            sellerId: item.sellerId || "",
            sellerName: item.sellerName || "Creator",
            fileType: item.fileType || "ZIP",
            version: item.version || "1.0.0",
            quantity: item.quantity || 1,
            price: Number(item.price ?? gross),
            grossSale: gross,
            commission,
            netEarnings,
          };
        });

        const resolvedOrderId = order?._id ? order._id.toString() : String(p.orderId || "");
        const resolvedGateway =
          p.gateway ||
          order?.paymentGateway ||
          (/^pi_|^cs_/.test(String(p.transactionId || "")) ? "stripe" : "demo-verified");

        const amountBdt = Number(p.amount ?? order?.totalAmount ?? 0);
        const subtotal = Number(order?.subtotal ?? amountBdt);
        const discountAmount = Number(
          order?.discountAmount ?? Math.max(0, Number((subtotal - amountBdt).toFixed(2)))
        );

        return {
          _id: p._id,
          transactionId: p.transactionId || "N/A",
          orderId: resolvedOrderId,
          orderNumber: p.orderNumber || order?.orderNumber || "N/A",
          buyerId: p.buyerId || "",
          buyerName: order?.buyerName || "Customer",
          buyerEmail: p.buyerEmail || order?.buyerEmail || "",
          gateway: resolvedGateway,
          amount: amountBdt,
          subtotal,
          discountAmount,
          couponCode: order?.couponCode || "",
          currency: String(p.currency || order?.paymentCurrency || "bdt").toLowerCase(),
          gatewayChargeAmount:
            order?.stripeExpectedAmount && resolvedGateway === "stripe"
              ? Number((order.stripeExpectedAmount / 100).toFixed(2))
              : null,
          status: p.status || order?.paymentStatus || "paid",
          orderStatus: order?.orderStatus || "completed",
          validatedAt: p.validatedAt || order?.paidAt || order?.createdAt || null,
          orderCreatedAt: order?.createdAt || null,
          totalCommission: Number(totalCommission.toFixed(2)),
          totalSellerNet: Number(totalSellerNet.toFixed(2)),
          sellerBreakdown: Array.from(sellerMap.values()),
          items: cleanItems,
        };
      });

      const counts = { all: 0, paid: 0, pending: 0, failed: 0, cancelled: 0 };
      let totalPaidVolume = 0;
      overallAgg.forEach((b) => {
        counts.all += b.count || 0;
        if (b._id && counts[b._id] !== undefined) counts[b._id] = b.count || 0;
        if (b._id === "paid") totalPaidVolume += Number(b.amount || 0);
      });

      const filteredSummary = formatted.reduce(
        (acc, t) => ({
          volume: acc.volume + Number(t.amount || 0),
          commission: acc.commission + Number(t.totalCommission || 0),
          sellerNet: acc.sellerNet + Number(t.totalSellerNet || 0),
        }),
        { volume: 0, commission: 0, sellerNet: 0 }
      );

      res.json({
        success: true,
        data: formatted,
        counts,
        overallVolume: Number(totalPaidVolume.toFixed(2)),
        filteredSummary: {
          volume: Number(filteredSummary.volume.toFixed(2)),
          commission: Number(filteredSummary.commission.toFixed(2)),
          sellerNet: Number(filteredSummary.sellerNet.toFixed(2)),
        },
      });
    } catch (err) {
      next(err);
    }
  });

  const escapeHtml = (val) =>
    String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const formatBdtServer = (amount) => `৳${Number(amount || 0).toLocaleString("en-IN")}`;

  // Buyer/Admin: Secure Digital Asset Download (with safe license manifest fallback)
  router.get("/:orderId/download/:productId", verifyToken, async (req, res, next) => {
    try {
      const db = getDB();
      const { orderId, productId } = req.params;
      if (!ObjectId.isValid(orderId)) {
        return res.status(400).json({ success: false, message: "Invalid order ID." });
      }

      const order = await db.collection("orders").findOne({ _id: new ObjectId(orderId) });
      if (!order) {
        return res.status(404).json({ success: false, message: "Order not found." });
      }
      if (order.buyerId !== req.user.id && req.user.role !== "admin") {
        return res.status(403).json({ success: false, message: "Forbidden: Not your order." });
      }
      if (order.paymentStatus !== "paid") {
        return res.status(403).json({ success: false, message: "Payment must be completed before downloading." });
      }

      const item = (order.items || []).find((i) => String(i.productId) === String(productId));
      if (!item) {
        return res.status(404).json({ success: false, message: "Purchased product not found in this order." });
      }

      // Track last download timestamp & count for buyer activity
      await db.collection("orders").updateOne(
        { _id: order._id, "items.productId": item.productId },
        {
          $set: { "items.$.lastDownloadedAt": new Date() },
          $inc: { "items.$.downloadCount": 1 },
        }
      );

      // Serve real binary file from pixelmart-server/storage/ if present (path-traversal safe)
      const storageRoot = path.resolve(process.cwd(), "storage");
      const safeRel = String(item.fileStorageKey || "").replace(/^\/+/, "");
      const candidatePath = safeRel ? path.resolve(storageRoot, safeRel) : "";
      const hasRealFile =
        candidatePath &&
        candidatePath.startsWith(storageRoot + path.sep) &&
        fs.existsSync(candidatePath) &&
        fs.statSync(candidatePath).isFile();

      if (hasRealFile) {
        return res.download(candidatePath, path.basename(candidatePath));
      }

      // Otherwise download a valid .txt license & asset receipt (avoids corrupt .zip files)
      const slug =
        String(item.title || "pixelmart-asset")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 50) || "pixelmart-asset";
      const safeOrderNo = String(order.orderNumber || "order").replace(/[^a-zA-Z0-9_-]/g, "");
      const fileName = `${slug}-${safeOrderNo}-license.txt`;

      const receiptLines = [
        "==================================================",
        "PixelMart Digital Marketplace - Asset License Key",
        "==================================================",
        `Order ID        : ${order.orderNumber}`,
        `Transaction ID  : ${order.transactionId || "N/A"}`,
        `Payment Gateway : ${order.paymentGateway || "stripe"}`,
        `Payment Status  : ${order.paymentStatus}`,
        `Purchase Date   : ${new Date(order.createdAt).toLocaleString()}`,
        "",
        `Product Title   : ${item.title}`,
        `Version         : v${item.version || "1.0.0"}`,
        `File Type       : ${item.fileType || "ZIP"}`,
        `File Size       : ${item.fileSize || "N/A"}`,
        `Storage Key     : ${item.fileStorageKey || "N/A"}`,
        `License Key     : ${item.licenseKey || "PM-VERIFIED"}`,
        `Licensed To     : ${order.buyerName || ""} (${order.buyerEmail || ""})`,
        "",
        "Note: No binary file is uploaded on the server disk yet for this",
        "storage key. Place the real file at:",
        `pixelmart-server/storage/${safeRel || "private/your-file.zip"}`,
        "to serve the archive directly from this endpoint.",
        "==================================================",
      ].join("\n");

      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
      return res.send(receiptLines);
    } catch (err) {
      next(err);
    }
  });

     // Buyer/Seller/Admin: Downloadable / Printable HTML Invoice
  router.get("/:orderId/invoice", verifyToken, async (req, res, next) => {
    try {
      const db = getDB();
      const { orderId } = req.params;
      if (!ObjectId.isValid(orderId)) {
        return res.status(400).json({ success: false, message: "Invalid order ID." });
      }

      const order = await db.collection("orders").findOne({ _id: new ObjectId(orderId) });
      if (!order) {
        return res.status(404).json({ success: false, message: "Order not found." });
      }

      const isBuyer = order.buyerId === req.user.id;
      const isAdmin = req.user.role === "admin";
      const sellerItems = (order.items || []).filter(
        (i) => String(i.sellerId) === String(req.user.id)
      );
      const isSellerOnOrder = req.user.role === "seller" && sellerItems.length > 0;

      if (!isBuyer && !isAdmin && !isSellerOnOrder) {
        return res.status(403).json({ success: false, message: "Forbidden: Not your order." });
      }

      const esc = (val) =>
        String(val ?? "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;")
          .replace(/'/g, "&#39;");

      const fmtBdt = (amount) =>
        `৳${Number(Number(amount || 0).toFixed(2)).toLocaleString("en-IN", {
          maximumFractionDigits: 2,
        })}`;

      const isAdminInvoice = isAdmin && req.query.scope === "admin";
      const isSellerInvoice =
        !isAdminInvoice &&
        isSellerOnOrder &&
        (req.query.scope === "seller" || (!isBuyer && !isAdmin));

      const paymentDoc = isAdminInvoice
        ? await db.collection("payments").findOne({ orderId: order._id.toString() })
        : null;

      const displayedItems = isSellerInvoice ? sellerItems : order.items || [];
      const resolvedGateway =
        paymentDoc?.gateway ||
        order.paymentGateway ||
        (/^pi_|^cs_/.test(String(order.transactionId || "")) ? "stripe" : "demo-verified");
      const invoiceDate = paymentDoc?.validatedAt || order.paidAt || order.createdAt;
      const safeOrderNo = String(order.orderNumber || "order").replace(/[^a-zA-Z0-9_-]/g, "");
      const isInline = req.query.mode === "view";

      const splitMode = isSellerInvoice || isAdminInvoice;

      const rowsHtml = displayedItems
        .map((item) => {
          const itemGross = Number(item.grossSale ?? item.price ?? 0);
          const itemFee = Number(item.commission ?? Number((itemGross * 0.1).toFixed(2)));
          const itemNet = Number(item.netEarnings ?? Number((itemGross * 0.9).toFixed(2)));

          const itemMeta = isAdminInvoice
            ? `v${esc(item.version || "1.0.0")} • ${esc(item.fileType || "ZIP")} • Qty: ${esc(item.quantity || 1)}`
            : isSellerInvoice
            ? `v${esc(item.version || "1.0.0")} • ${esc(item.fileType || "ZIP")} • Qty: ${esc(item.quantity || 1)}`
            : `v${esc(item.version || "1.0.0")} • ${esc(item.fileType || "ZIP")} • License: <code>${esc(item.licenseKey || "PM-VERIFIED")}</code>`;

          return `
          <tr>
            <td>
              <strong>${esc(item.title)}</strong>
              <div class="meta">${itemMeta}</div>
            </td>
            ${isAdminInvoice ? `<td>${esc(item.sellerName || "Creator")}</td>` : ""}
            ${
              splitMode
                ? `<td style="text-align:right;white-space:nowrap;">${esc(fmtBdt(itemGross))}</td>
                   <td style="text-align:right;white-space:nowrap;color:#e11d48;">-${esc(fmtBdt(itemFee))}</td>
                   <td style="text-align:right;white-space:nowrap;color:#059669;font-weight:bold;">${esc(fmtBdt(itemNet))}</td>`
                : `<td style="text-align:right;white-space:nowrap;">${esc(fmtBdt(itemGross))}</td>`
            }
          </tr>`;
        })
        .join("");

      const totalGross = displayedItems.reduce(
        (sum, i) => sum + Number(i.grossSale ?? i.price ?? 0),
        0
      );
      const totalCommission = displayedItems.reduce(
        (sum, i) =>
          sum + Number(i.commission ?? Number((Number(i.grossSale ?? i.price ?? 0) * 0.1).toFixed(2))),
        0
      );
      const totalNet = displayedItems.reduce(
        (sum, i) =>
          sum + Number(i.netEarnings ?? Number((Number(i.grossSale ?? i.price ?? 0) * 0.9).toFixed(2))),
        0
      );

      let sellerSummaryHtml = "";
      if (isAdminInvoice && displayedItems.length > 0) {
        const sMap = new Map();
        displayedItems.forEach((i) => {
          const k = String(i.sellerId || i.sellerName || "unknown");
          const g = Number(i.grossSale ?? i.price ?? 0);
          const f = Number(i.commission ?? Number((g * 0.1).toFixed(2)));
          const n = Number(i.netEarnings ?? Number((g * 0.9).toFixed(2)));
          const prev = sMap.get(k) || { name: i.sellerName || "Creator", gross: 0, fee: 0, net: 0 };
          prev.gross += g;
          prev.fee += f;
          prev.net += n;
          sMap.set(k, prev);
        });
        const sRows = Array.from(sMap.values())
          .map(
            (s) => `<tr>
              <td><strong>${esc(s.name)}</strong></td>
              <td style="text-align:right;">${esc(fmtBdt(s.gross))}</td>
              <td style="text-align:right;color:#e11d48;">-${esc(fmtBdt(s.fee))}</td>
              <td style="text-align:right;color:#059669;font-weight:bold;">${esc(fmtBdt(s.net))}</td>
            </tr>`
          )
          .join("");
        sellerSummaryHtml = `
          <div style="margin-top:26px;">
            <div style="font-size:12px;font-weight:bold;text-transform:uppercase;color:#475569;margin-bottom:8px;">
              Payout Breakdown by Seller
            </div>
            <table>
              <thead>
                <tr>
                  <th>Seller (Recipient)</th>
                  <th style="text-align:right;">Gross</th>
                  <th style="text-align:right;">Platform (10%)</th>
                  <th style="text-align:right;">Seller Net (90%)</th>
                </tr>
              </thead>
              <tbody>${sRows}</tbody>
            </table>
          </div>`;
      }

      const subtotal = Number(order.subtotal ?? order.totalAmount ?? 0);
      const discount = Number(
        order.discountAmount ?? Math.max(0, subtotal - Number(order.totalAmount || 0))
      );

      const totalsHtml = isAdminInvoice
        ? `
          <div><span>Original Subtotal</span><span>${esc(fmtBdt(subtotal))}</span></div>
          ${discount > 0 ? `<div style="color:#059669;"><span>Discount${order.couponCode ? ` (${esc(order.couponCode)})` : ""}</span><span>-${esc(fmtBdt(discount))}</span></div>` : ""}
          <div><span>Buyer Paid (Gross)</span><span>${esc(fmtBdt(order.totalAmount))}</span></div>
          <div style="color:#e11d48;"><span>PixelMart Commission (10%)</span><span>${esc(fmtBdt(totalCommission))}</span></div>
          <div class="grand" style="color:#059669;"><span>Total Seller Payout (90%)</span><span>${esc(fmtBdt(totalNet))}</span></div>`
        : isSellerInvoice
        ? `
          <div><span>Gross Payment (Your Items)</span><span>${esc(fmtBdt(totalGross))}</span></div>
          <div style="color:#e11d48;"><span>Platform Commission (10%)</span><span>-${esc(fmtBdt(totalCommission))}</span></div>
          <div class="grand" style="color:#059669;"><span>Net Earnings (90%)</span><span>${esc(fmtBdt(totalNet))}</span></div>`
        : `
          <div><span>Subtotal</span><span>${esc(fmtBdt(subtotal))}</span></div>
          ${discount > 0 ? `<div style="color:#059669;"><span>Discount${order.couponCode ? ` (${esc(order.couponCode)})` : ""}</span><span>-${esc(fmtBdt(discount))}</span></div>` : ""}
          <div class="grand"><span>Total Paid</span><span>${esc(fmtBdt(order.totalAmount))}</span></div>`;

      const headingSubtitle = isAdminInvoice
        ? "Admin Transaction & Payout Audit Invoice"
        : isSellerInvoice
        ? "Seller Earnings & Commission Invoice"
        : "Digital Product Marketplace • Dhaka, Bangladesh";

      const docLabel = isAdminInvoice ? "AUDIT INVOICE" : isSellerInvoice ? "STATEMENT" : "INVOICE";
      const fileSuffix = isAdminInvoice ? "-admin" : isSellerInvoice ? "-seller" : "";

      const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${docLabel} ${esc(order.orderNumber)} - PixelMart</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0f172a; background: #f8fafc; margin: 0; padding: 32px; }
    .card { max-width: 820px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; }
    .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #e2e8f0; padding-bottom: 20px; gap: 16px; }
    h1 { margin: 0; font-size: 24px; color: #4f46e5; }
    .badge { display: inline-block; margin-top: 6px; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: bold; text-transform: uppercase; background: ${order.paymentStatus === "paid" ? "#dcfce7; color: #166534;" : "#fef3c7; color: #92400e;"} }
    .grid { display: flex; justify-content: space-between; gap: 20px; margin: 20px 0; font-size: 13px; color: #475569; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13.5px; }
    th { text-align: left; font-size: 11px; text-transform: uppercase; color: #64748b; border-bottom: 2px solid #e2e8f0; padding: 10px 8px; }
    td { border-bottom: 1px solid #f1f5f9; padding: 12px 8px; vertical-align: top; }
    .meta { font-size: 11px; color: #64748b; margin-top: 4px; }
    code { font-family: monospace; color: #4f46e5; background: #eef2ff; padding: 1px 5px; border-radius: 4px; }
    .totals { max-width: 340px; margin-left: auto; margin-top: 22px; font-size: 13.5px; }
    .totals div { display: flex; justify-content: space-between; padding: 5px 0; gap: 16px; }
    .grand { border-top: 2px solid #0f172a; margin-top: 6px; padding-top: 10px; font-size: 16px; font-weight: bold; }
    .actions { text-align: right; margin-top: 24px; }
    .btn { background: #4f46e5; color: #fff; border: none; border-radius: 8px; padding: 10px 18px; font-weight: bold; cursor: pointer; }
    @media print { body { background: #fff; padding: 0; } .card { border: none; padding: 0; } .actions { display: none; } }
  </style>
</head>
<body>
  <div class="card">
    <div class="top">
      <div>
        <h1>PixelMart</h1>
        <div class="meta">${headingSubtitle}</div>
      </div>
      <div style="text-align:right;">
        <div style="font-weight:bold;font-size:15px;">${docLabel} ${esc(order.orderNumber)}</div>
        <div class="meta">${esc(invoiceDate ? new Date(invoiceDate).toLocaleString() : "")}</div>
        <span class="badge">${esc(order.paymentStatus)}</span>
      </div>
    </div>
    <div class="grid">
      <div>
        <strong>Paid By (Buyer)</strong><br/>
        ${esc(order.buyerName || "Customer")}<br/>
        ${esc(order.buyerEmail || "")}
        ${isSellerInvoice ? `<br/><span class="meta">Seller: ${esc(req.user.name)}</span>` : ""}
      </div>
      <div style="text-align:right;">
        <strong>Payment Details</strong><br/>
        Gateway: ${esc(String(resolvedGateway).toUpperCase())}<br/>
        Tx ID: ${esc(order.transactionId || paymentDoc?.transactionId || "N/A")}
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th>${splitMode ? "Product (Reason for Payment)" : "Product & License"}</th>
          ${isAdminInvoice ? `<th>Seller</th>` : ""}
          ${
            splitMode
              ? `<th style="text-align:right;">Gross</th>
                 <th style="text-align:right;">Fee (10%)</th>
                 <th style="text-align:right;">Net (90%)</th>`
              : `<th style="text-align:right;">Amount</th>`
          }
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    ${sellerSummaryHtml}
    <div class="totals">${totalsHtml}</div>
    <div class="actions">
      <button class="btn" onclick="window.print()">Print / Save as PDF</button>
    </div>
  </div>
</body>
</html>`;

      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader(
        "Content-Disposition",
        `${isInline ? "inline" : "attachment"}; filename="invoice-${safeOrderNo}${fileSuffix}.html"`
      );
      return res.send(html);
    } catch (err) {
      next(err);
    }
  });


  return router;
}