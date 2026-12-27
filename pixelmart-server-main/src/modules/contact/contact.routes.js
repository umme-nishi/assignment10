import { Router } from "express";
import crypto from "crypto";
import { getDB } from "../../config/db.js";

const CONTACT_DOC_SLUG = "__contact_messages__";
const MAX_STORED_MESSAGES = 500;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function createContactRoutes({
  verifyAdmin,
  optionalAuth = (_req, _res, next) => next(),
}) {
  const router = Router();

  const ensureContactDoc = async (db) => {
    let doc = await db.collection("categories").findOne({ slug: CONTACT_DOC_SLUG });
    if (!doc) {
      doc = {
        slug: CONTACT_DOC_SLUG,
        name: "System Contact Messages",
        isActive: false,
        messages: [],
      };
      await db.collection("categories").insertOne(doc);
    }
    return doc;
  };

  // Public: Submit Contact Form (guests & logged-in users)
  router.post("/", optionalAuth, async (req, res, next) => {
    try {
      const name = String(req.body?.name || "").trim();
      const email = String(req.body?.email || "").trim().toLowerCase();
      const phone = String(req.body?.phone || "").trim();
      const subject = String(req.body?.subject || "").trim();
      const message = String(req.body?.message || "").trim();

      if (name.length < 2 || name.length > 100) {
        return res.status(400).json({
          success: false,
          message: "Please enter your full name (2–100 characters).",
        });
      }
      if (!EMAIL_REGEX.test(email)) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid email address.",
        });
      }
      if (phone.length > 25) {
        return res.status(400).json({
          success: false,
          message: "Phone number is too long.",
        });
      }
      if (subject.length < 2 || subject.length > 120) {
        return res.status(400).json({
          success: false,
          message: "Please choose or enter a subject.",
        });
      }
      if (message.length < 5 || message.length > 2000) {
        return res.status(400).json({
          success: false,
          message: "Message must be between 5 and 2000 characters.",
        });
      }

      const db = getDB();
      await ensureContactDoc(db);

      const entry = {
        id: `MSG-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
        name,
        email,
        phone,
        subject,
        message,
        status: "unread", // unread | read | replied
        adminNote: "",
        userId: req.user?.id || null,
        userRole: req.user?.role || "guest",
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await db.collection("categories").updateOne(
        { slug: CONTACT_DOC_SLUG },
        {
          $push: {
            messages: {
              $each: [entry],
              $position: 0,
              $slice: MAX_STORED_MESSAGES,
            },
          },
        }
      );

      res.status(201).json({
        success: true,
        message: "Your message has been sent to the Admin team.",
        data: { id: entry.id, createdAt: entry.createdAt },
      });
    } catch (err) {
      next(err);
    }
  });

  // Admin: List All Contact Messages
  router.get("/admin/all", verifyAdmin, async (_req, res, next) => {
    try {
      const db = getDB();
      const doc = await ensureContactDoc(db);
      const messages = [...(doc.messages || [])].sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
      const unreadCount = messages.filter((m) => m.status === "unread").length;

      res.json({
        success: true,
        data: messages,
        unreadCount,
      });
    } catch (err) {
      next(err);
    }
  });

  // Admin: Update Status / Save Internal Note
  router.patch("/admin/:id", verifyAdmin, async (req, res, next) => {
    try {
      const { status, adminNote } = req.body || {};
      const setFields = { "messages.$.updatedAt": new Date() };

      if (status !== undefined) {
        if (!["unread", "read", "replied"].includes(status)) {
          return res.status(400).json({ success: false, message: "Invalid status value." });
        }
        setFields["messages.$.status"] = status;
      }

      if (adminNote !== undefined) {
        setFields["messages.$.adminNote"] = String(adminNote).trim().slice(0, 1000);
      }

      const db = getDB();
      const result = await db.collection("categories").updateOne(
        { slug: CONTACT_DOC_SLUG, "messages.id": req.params.id },
        { $set: setFields }
      );

      if (result.matchedCount === 0) {
        return res.status(404).json({ success: false, message: "Message not found." });
      }

      res.json({ success: true, message: "Message updated." });
    } catch (err) {
      next(err);
    }
  });

  // Admin: Delete Message
  router.delete("/admin/:id", verifyAdmin, async (req, res, next) => {
    try {
      const db = getDB();
      const result = await db.collection("categories").updateOne(
        { slug: CONTACT_DOC_SLUG },
        { $pull: { messages: { id: req.params.id } } }
      );

      if (result.modifiedCount === 0) {
        return res.status(404).json({ success: false, message: "Message not found." });
      }

      res.json({ success: true, message: "Message deleted." });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
