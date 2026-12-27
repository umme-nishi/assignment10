import { connectDB } from "../config/db.js";
import { createAuth } from "../config/auth.js";

async function seed() {
  const { db, client } = await connectDB();
  const auth = createAuth(db);

  // 1. Personal Admin Account from .env (no hardcoded public passwords)
  const adminEmail = process.env.ADMIN_EMAIL?.trim();
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();
  const adminName = process.env.ADMIN_NAME?.trim() || "PixelMart Admin";

  if (adminEmail && adminPassword) {
    let adminUser = await db.collection("user").findOne({ email: adminEmail });
    if (!adminUser) {
      await auth.api.signUpEmail({
        body: {
          name: adminName,
          email: adminEmail,
          password: adminPassword,
          image: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80",
        },
      });
      adminUser = await db.collection("user").findOne({ email: adminEmail });
    }
    if (adminUser) {
      await db.collection("user").updateOne(
        { _id: adminUser._id },
        { $set: { role: "admin", status: "active" } }
      );
      console.log(`Personal admin ready: ${adminEmail}`);
    }
  } else {
    console.log("ADMIN_EMAIL / ADMIN_PASSWORD not set in .env — skipping admin creation.");
  }

  // 2. Seed Categories + Embedded Platform Coupons
  const categories = [
    { name: "Website Templates", slug: "website-templates", isActive: true },
    { name: "UI Kits", slug: "ui-kits", isActive: true },
    { name: "Source Code", slug: "source-code", isActive: true },
    { name: "Illustrations", slug: "illustrations", isActive: true },
    { name: "E-Books", slug: "e-books", isActive: true },
    { name: "Presentations", slug: "presentations", isActive: true },
  ];

  for (const cat of categories) {
    await db.collection("categories").updateOne(
      { slug: cat.slug },
      { $setOnInsert: cat },
      { upsert: true }
    );
  }

  await db.collection("categories").updateOne(
    { slug: "__platform_coupons__" },
    {
      $setOnInsert: {
        slug: "__platform_coupons__",
        name: "System Coupons",
        isActive: false,
        coupons: [
          {
            code: "WELCOME10",
            discountPercent: 10,
            maxUses: 500,
            usedCount: 0,
            usedBy: [],
            expiresAt: new Date(Date.now() + 180 * 86400000),
            isActive: true,
          },
          {
            code: "PIXEL20",
            discountPercent: 20,
            maxUses: 200,
            usedCount: 0,
            usedBy: [],
            expiresAt: new Date(Date.now() + 90 * 86400000),
            isActive: true,
          },
        ],
      },
    },
    { upsert: true }
  );

  // 3. Upsert 8 Digital Products (all prices strictly within ৳1,000 – ৳10,000)
  const products = [
    {
      title: "NovaSaaS Next.js Dashboard Kit",
      categoryName: "Website Templates",
      shortDescription: "Modern analytics SaaS starter with Tailwind CSS, dark mode & 35+ reusable components.",
      fullDescription: "Complete Next.js App Router dashboard template engineered for SaaS founders. Includes authentication screens, billing cards, charts, and responsive sidebar navigation.",
      thumbnail: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&q=80",
      previewImages: ["https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&q=80"],
      livePreviewUrl: "https://nextjs.org",
      fileStorageKey: "private/novasaas-nextjs-v2.zip",
      price: 5500,
      discountPrice: 3900,
      tags: ["nextjs", "saas", "dashboard", "tailwind"],
      fileType: "ZIP",
      fileSize: "18.4 MB",
      version: "2.1.0",
      sellerId: "seed-seller-1",
      sellerName: "Studio Craft",
      sellerImage: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80",
      sellerVerified: true,
      status: "approved",
      defaultSales: 142,
      defaultRating: 4.9,
      defaultReviews: 18,
    },
    {
      title: "FinFlow Mobile Banking UI Kit",
      categoryName: "UI Kits",
      shortDescription: "120+ pixel-perfect Figma screens for fintech wallets, mobile banking & analytics.",
      fullDescription: "Clean, accessible Figma design system with auto-layout, variables, and light/dark themes ready for immediate handoff.",
      thumbnail: "https://images.unsplash.com/photo-1563986768609-322da13575f3?w=800&q=80",
      previewImages: [],
      livePreviewUrl: "https://figma.com",
      fileStorageKey: "private/finflow-ui-kit.fig",
      price: 4200,
      discountPrice: 2800,
      tags: ["figma", "fintech", "mobile", "ui-kit"],
      fileType: "FIGMA",
      fileSize: "42.0 MB",
      version: "1.4.0",
      sellerId: "seed-seller-2",
      sellerName: "Design Foundry",
      sellerImage: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80",
      sellerVerified: true,
      status: "approved",
      defaultSales: 98,
      defaultRating: 4.8,
      defaultReviews: 12,
    },
    {
      title: "MERN E-Commerce Pro Boilerplate",
      categoryName: "Source Code",
      shortDescription: "Production-ready Express + MongoDB + React store with Stripe webhooks & RBAC.",
      fullDescription: "Save weeks of engineering time with modular backend routes, aggregation analytics, role guards, and clean REST conventions.",
      thumbnail: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&q=80",
      previewImages: [],
      livePreviewUrl: "https://github.com",
      fileStorageKey: "private/mern-ecommerce-pro.zip",
      price: 8900,
      discountPrice: 6900,
      tags: ["mern", "stripe", "ecommerce", "nodejs"],
      fileType: "ZIP",
      fileSize: "12.2 MB",
      version: "3.0.0",
      sellerId: "seed-seller-1",
      sellerName: "Studio Craft",
      sellerImage: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80",
      sellerVerified: true,
      status: "approved",
      defaultSales: 215,
      defaultRating: 4.9,
      defaultReviews: 31,
    },
    {
      title: "Isometric Tech 3D Illustrations",
      categoryName: "Illustrations",
      shortDescription: "50 crisp 3D PNG & SVG illustrations for landing pages and startup pitch decks.",
      fullDescription: "High-resolution 4K renders with transparent backgrounds and customizable Figma color layers.",
      thumbnail: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=80",
      previewImages: [],
      livePreviewUrl: "",
      fileStorageKey: "private/isometric-3d-pack.zip",
      price: 2500,
      discountPrice: 1750,
      tags: ["3d", "svg", "illustration", "landing-page"],
      fileType: "SVG",
      fileSize: "64.5 MB",
      version: "1.0.0",
      sellerId: "seed-seller-2",
      sellerName: "Design Foundry",
      sellerImage: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80",
      sellerVerified: true,
      status: "approved",
      defaultSales: 76,
      defaultRating: 4.7,
      defaultReviews: 9,
    },
    {
      title: "System Design Mastery Handbook",
      categoryName: "E-Books",
      shortDescription: "Illustrated 280-page guide to distributed systems, caching & scaling APIs.",
      fullDescription: "Practical architecture patterns explained with clear diagrams, real interview case studies, and production checklists.",
      thumbnail: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&q=80",
      previewImages: [],
      livePreviewUrl: "",
      fileStorageKey: "private/system-design-handbook.pdf",
      price: 1800,
      discountPrice: 1200,
      tags: ["ebook", "pdf", "architecture", "backend"],
      fileType: "PDF",
      fileSize: "9.8 MB",
      version: "1.2.0",
      sellerId: "seed-seller-3",
      sellerName: "DevPress",
      sellerImage: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80",
      sellerVerified: false,
      status: "approved",
      defaultSales: 184,
      defaultRating: 4.9,
      defaultReviews: 24,
    },
    {
      title: "PitchDeck Series-A Slide System",
      categoryName: "Presentations",
      shortDescription: "45 clean investor presentation slides ready for Figma, Keynote & PowerPoint.",
      fullDescription: "Structured storytelling layouts that help founders present traction, financials, and vision clearly.",
      thumbnail: "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800&q=80",
      previewImages: [],
      livePreviewUrl: "",
      fileStorageKey: "private/series-a-pitchdeck.pptx",
      price: 3200,
      discountPrice: 2100,
      tags: ["pitch-deck", "slides", "startup", "pptx"],
      fileType: "PPTX",
      fileSize: "21.0 MB",
      version: "1.0.0",
      sellerId: "seed-seller-3",
      sellerName: "DevPress",
      sellerImage: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80",
      sellerVerified: false,
      status: "approved",
      defaultSales: 63,
      defaultRating: 4.6,
      defaultReviews: 7,
    },
    {
      title: "DevPortfolio Pro Next.js Template",
      categoryName: "Website Templates",
      shortDescription: "Recruiter-ready developer portfolio with MDX blog, dark mode & Framer Motion.",
      fullDescription: "Stand out in technical interviews with a fast, accessible portfolio built with Next.js App Router and Tailwind CSS.",
      thumbnail: "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=800&q=80",
      previewImages: [],
      livePreviewUrl: "https://vercel.com",
      fileStorageKey: "private/devportfolio-pro.zip",
      price: 2200,
      discountPrice: 1450,
      tags: ["portfolio", "nextjs", "framer-motion", "developer"],
      fileType: "ZIP",
      fileSize: "6.4 MB",
      version: "1.1.0",
      sellerId: "seed-seller-1",
      sellerName: "Studio Craft",
      sellerImage: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80",
      sellerVerified: true,
      status: "approved",
      defaultSales: 129,
      defaultRating: 4.9,
      defaultReviews: 15,
    },
    {
      title: "AI Prompt Engineering Playbook",
      categoryName: "E-Books",
      shortDescription: "180+ tested prompts and workflows for full-stack engineers and UI designers.",
      fullDescription: "Practical templates for code reviews, MongoDB optimization, UI copywriting, and product discovery.",
      thumbnail: "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&q=80",
      previewImages: [],
      livePreviewUrl: "",
      fileStorageKey: "private/ai-playbook.pdf",
      price: 1500,
      discountPrice: 1050,
      tags: ["ai", "ebook", "productivity", "pdf"],
      fileType: "PDF",
      fileSize: "5.2 MB",
      version: "1.0.0",
      sellerId: "seed-seller-3",
      sellerName: "DevPress",
      sellerImage: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80",
      sellerVerified: false,
      status: "approved",
      defaultSales: 88,
      defaultRating: 4.8,
      defaultReviews: 11,
    },
  ];

  for (const p of products) {
    const { defaultSales, defaultRating, defaultReviews, ...fields } = p;
    await db.collection("products").updateOne(
      { title: p.title },
      {
        $set: {
          ...fields,
          updatedAt: new Date(),
        },
        $setOnInsert: {
          totalSales: defaultSales,
          averageRating: defaultRating,
          reviewCount: defaultReviews,
          updateNotes: [],
          createdAt: new Date(),
        },
      },
      { upsert: true }
    );
  }

  // 4. Seed 4 Reviews only if reviews collection is empty
  const reviewCount = await db.collection("reviews").countDocuments();
  if (reviewCount === 0) {
    const p1 = await db.collection("products").findOne({ title: "NovaSaaS Next.js Dashboard Kit" });
    const p2 = await db.collection("products").findOne({ title: "FinFlow Mobile Banking UI Kit" });
    const p3 = await db.collection("products").findOne({ title: "MERN E-Commerce Pro Boilerplate" });
    const p4 = await db.collection("products").findOne({ title: "System Design Mastery Handbook" });

    if (p1 && p2 && p3 && p4) {
      await db.collection("reviews").insertMany([
        { productId: p1._id.toString(), productTitle: p1.title, buyerId: "seed-b-1", buyerName: "Arafat H.", rating: 5, comment: "Saved me 2 full weeks on my SaaS MVP launch! Super clean Tailwind structure.", createdAt: new Date() },
        { productId: p2._id.toString(), productTitle: p2.title, buyerId: "seed-b-2", buyerName: "Nusrat J.", rating: 5, comment: "Pixel-perfect Figma auto-layout and effortless dark mode tokens.", createdAt: new Date() },
        { productId: p3._id.toString(), productTitle: p3.title, buyerId: "seed-b-3", buyerName: "Tanvir R.", rating: 5, comment: "The aggregation pipeline and RBAC middleware are genuinely production-grade.", createdAt: new Date() },
        { productId: p4._id.toString(), productTitle: p4.title, buyerId: "seed-b-4", buyerName: "Sadia K.", rating: 5, comment: "Clear diagrams and real-world scaling lessons. Worth every Taka!", createdAt: new Date() },
      ]);
    }
  }

  console.log("Seed completed! All product prices updated to ৳1,050 – ৳8,900.");
  await client.close();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
