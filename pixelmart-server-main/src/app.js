import express from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import { env } from "./config/env.js";
import { createAuthMiddlewares } from "./middlewares/authMiddleware.js";
import { notFoundHandler, errorHandler } from "./middlewares/errorHandler.js";
import { createProductRoutes } from "./modules/products/product.routes.js";
import { createOrderRoutes, createStripeWebhookHandler } from "./modules/orders/order.routes.js";
import { createUserRoutes } from "./modules/users/user.routes.js";
import { createReviewRoutes } from "./modules/reviews/review.routes.js";
import { createAnalyticsRoutes } from "./modules/analytics/analytics.routes.js";
import { createAIRoutes } from "./modules/ai/ai.routes.js";
import { createContactRoutes } from "./modules/contact/contact.routes.js";

export function createApp(auth) {
  const app = express();
  app.set("trust proxy", 1);

  const clientOrigins = env.CLIENT_URL.split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  const allowedOrigins = [...new Set([...clientOrigins, "http://localhost:3000"])];

  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (allowedOrigins.includes(origin) || origin.endsWith(".vercel.app")) {
          return cb(null, true);
        }
        return cb(null, env.NODE_ENV !== "production");
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
            exposedHeaders: ["Content-Disposition"],
    })
  );

  // Better Auth handler MUST come before express.json()
  app.all("/api/auth/*", toNodeHandler(auth));

  // Stripe webhook MUST come before express.json() so it receives the raw body
  app.post(
    "/api/orders/webhook",
    express.raw({ type: "application/json" }),
    createStripeWebhookHandler()
  );

  // 5mb limit allows compressed PC/Phone image uploads (data URL fallback when ImgBB key is unset)
  app.use(express.json({ limit: "5mb" }));

  const middlewares = createAuthMiddlewares(auth);

  app.get("/", (_req, res) => {
    res.json({ success: true, message: "PixelMart API Server is live. Visit /api/health." });
  });

  app.get("/api/health", (_req, res) => {
    res.json({ success: true, status: "healthy", timestamp: new Date().toISOString() });
  });

  app.use("/api/products", createProductRoutes(middlewares));
  app.use("/api/orders", createOrderRoutes(middlewares));
  app.use("/api/users", createUserRoutes(middlewares));
  app.use("/api/reviews", createReviewRoutes(middlewares));
  app.use("/api/analytics", createAnalyticsRoutes(middlewares));
  app.use("/api/ai", createAIRoutes(middlewares));
  app.use("/api/contact", createContactRoutes(middlewares));


  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}