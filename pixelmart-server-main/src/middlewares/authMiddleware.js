import { fromNodeHeaders } from "better-auth/node";
import { ObjectId } from "mongodb";
import { getDB } from "../config/db.js";

async function resolveSessionUser(auth, headers) {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(headers),
  });

  if (!session || !session.user) {
    return null;
  }

  const db = getDB();
  const userId = session.user.id;
  const query = ObjectId.isValid(userId) ? { _id: new ObjectId(userId) } : { id: userId };
  const dbUser =
    (await db.collection("user").findOne(query)) ||
    (await db.collection("users").findOne(query)) ||
    session.user;

  return {
    id: dbUser._id ? dbUser._id.toString() : dbUser.id,
    name: dbUser.name,
    email: dbUser.email,
    image: dbUser.image || "",
    role: dbUser.role || "buyer",
    status: dbUser.status || "active",
    isVerifiedSeller: Boolean(dbUser.isVerifiedSeller),
  };
}

// Challenge 4: Reusable verifyToken, optionalAuth & Role-Based Middleware
export function createAuthMiddlewares(auth) {
  const verifyToken = async (req, res, next) => {
    try {
      const user = await resolveSessionUser(auth, req.headers);

      if (!user) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized: Missing, invalid, or expired session.",
        });
      }

      if (user.status === "blocked") {
        return res.status(403).json({
          success: false,
          message: "Your account has been blocked by an administrator.",
        });
      }

      req.user = user;
      next();
    } catch {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: Session verification failed.",
      });
    }
  };

  const optionalAuth = async (req, _res, next) => {
    try {
      const user = await resolveSessionUser(auth, req.headers);
      req.user = user && user.status !== "blocked" ? user : null;
    } catch {
      req.user = null;
    }
    next();
  };

  const requireRole = (...allowedRoles) => (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Requires role ${allowedRoles.join(" or ")}.`,
      });
    }
    next();
  };

  return {
    verifyToken,
    optionalAuth,
    verifyAdmin: [verifyToken, requireRole("admin")],
    verifySeller: [verifyToken, requireRole("seller")],
    verifyBuyer: [verifyToken, requireRole("buyer")],
    verifySellerOrAdmin: [verifyToken, requireRole("seller", "admin")],
  };
}