import { Router } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { getDB } from "../../config/db.js";
import { env } from "../../config/env.js";

const genAI = env.GEMINI_API_KEY ? new GoogleGenerativeAI(env.GEMINI_API_KEY) : null;

export function createAIRoutes({ verifySeller }) {
  const router = Router();

  // Mandatory: AI Product Recommendation
  router.post("/recommend", async (req, res, next) => {
    try {
      const { query } = req.body;
      if (!query || !query.trim()) {
        return res.status(400).json({ success: false, message: "Please describe what you are looking for." });
      }

      const db = getDB();
      const products = await db
        .collection("products")
        .find({ status: "approved" })
        .project({ title: 1, categoryName: 1, shortDescription: 1, price: 1, discountPrice: 1, tags: 1, thumbnail: 1, averageRating: 1, sellerName: 1, sellerVerified: 1, reviewCount: 1 })
        .limit(30)
        .toArray();

      if (!genAI) {
        const q = query.toLowerCase();
        const tokens = q.split(/\s+/).filter((w) => w.length > 2);
        const matches = products
          .filter((p) => {
            const hay = `${p.title} ${p.categoryName} ${p.shortDescription} ${(p.tags || []).join(" ")}`.toLowerCase();
            return tokens.some((t) => hay.includes(t));
          })
          .slice(0, 3);
        return res.json({
          success: true,
          summary: `Top matching digital assets on PixelMart for "${query}":`,
          recommendations: matches.length ? matches : products.slice(0, 3),
        });
      }

      const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash" });
      const catalogText = products
        .map((p) => `- ID:${p._id} | ${p.title} | ${p.categoryName} | ৳${p.discountPrice ?? p.price} | ${p.shortDescription}`)
        .join("\n");

      const prompt = `You are PixelMart's AI digital asset advisor.
User query: "${query}"
Available approved products:
${catalogText}

Return ONLY valid JSON: {"summary": "1 concise helpful sentence", "productIds": ["id1", "id2", "id3"]}`;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      let parsed = { summary: "Recommended digital assets for your project:", productIds: [] };
      if (jsonMatch) parsed = JSON.parse(jsonMatch[0]);

      const recommended = products.filter((p) => (parsed.productIds || []).includes(p._id.toString()));
      res.json({
        success: true,
        summary: parsed.summary,
        recommendations: recommended.length ? recommended : products.slice(0, 3),
      });
    } catch (err) {
      next(err);
    }
  });

  // Extra Feature: AI Listing Assistant for Sellers
  router.post("/listing-assist", verifySeller, async (req, res, next) => {
    try {
      const { title, categoryName } = req.body;
      if (!title || !title.trim()) {
        return res.status(400).json({ success: false, message: "Enter a product title first." });
      }

      if (!genAI) {
        const slugTags = title.toLowerCase().replace(/[^a-z0-9\s]/g, "").split(/\s+/).filter(Boolean).slice(0, 4);
        return res.json({
          success: true,
          data: {
            shortDescription: `Production-ready ${title} designed for modern teams in ${categoryName || "digital design"}.`,
            fullDescription: `${title} delivers clean architecture, responsive layouts, and developer-friendly documentation so you can launch faster with confidence.`,
            tags: [...new Set([...slugTags, (categoryName || "digital").toLowerCase().split(" ")[0]])].join(", "),
          },
        });
      }

      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
      const prompt = `Write marketplace listing copy for a digital product titled "${title}" in category "${categoryName}".
Return ONLY valid JSON: {"shortDescription": "max 140 chars", "fullDescription": "3 concise sentences", "tags": "tag1, tag2, tag3, tag4"}`;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
      res.json({ success: true, data: parsed });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
