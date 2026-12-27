# PixelMart – Multi-Vendor Digital Product Marketplace

**PixelMart** is a production-grade, full-stack multi-vendor digital marketplace built for **Assignment-10_CAT_0006** and designed as a portfolio-ready software engineering showcase. Independent creators publish and monetize digital assets (website templates, Figma UI kits, source-code packages, 3D illustrations, e-books, and pitch decks), while customers discover, compare, purchase in **৳ (BDT)**, and unlock instant license keys, printable PDF invoices, and update notifications.

---

## Live Links & Demo Accounts (After Running `npm run seed`)
- **Admin:** `admin@pixelmart.dev` / `Admin123`
- **Seller:** `seller@pixelmart.dev` / `Seller123`
- **Buyer:** `buyer@pixelmart.dev` / `Buyer123`
- **Sample Coupons:** `WELCOME10` (10% off), `PIXEL20` (20% off)

---

## Complete Feature & Architecture Breakdown

### 1. Mandatory 6-Collection MongoDB Design (Optimized with Indexes)
1. **`user` / `users`** — Managed with Better Auth MongoDB Adapter; stores profile, `role` (`admin` | `seller` | `buyer`), `status` (`active` | `blocked`), `isVerifiedSeller`, embedded `wishlist[]`, `sellerApplication`, and `sellerVerification`.
2. **`categories`** — Active marketplace categories + embedded `__platform_coupons__` config document (strictly preserving the 6-collection architecture).
3. **`products`** — Approved/Pending/Rejected/Archived digital assets with `fileStorageKey` (private), `livePreviewUrl`, `version`, `updateNotes[]`, text & compound indexes.
4. **`orders`** — Verified order items with **10% platform commission / 90% seller net earnings** calculated server-side, unique `licenseKey` per item, and embedded Buyer-Seller-Admin `messages[]` chat thread.
5. **`payments`** — Non-sensitive payment gateway audit logs (`transactionId`, `gateway`, `amount`, `validatedAt`).
6. **`reviews`** — Verified purchaser reviews with a unique compound index on `{ productId, buyerId }` preventing duplicate reviews.

### 2. All 4 Challenge Requirements Implemented
- **Challenge 1 (Server-Side Search, Filter & Sort):** Dynamic search by title, description, tags, creator, and category; filters for category, min/max price, rating, and file type; sorting by Price (Low–High, High–Low), Recently Added, and Best Selling—all synced via URL query parameters.
- **Challenge 2 (Backend Pagination):** Implemented on **Explore Products** and **Admin Product Moderation** returning `total`, `page`, `pageSize`, and `totalPages`.
- **Challenge 3 (MongoDB Aggregation & Indexing):** All Buyer, Seller, and Admin dashboard KPIs, monthly revenue/sales charts, and category distributions are computed dynamically via MongoDB Aggregation Pipelines (`$match`, `$unwind`, `$group`, `$sort`) backed by compound/text indexes.
- **Challenge 4 (Better Auth Verification & RBAC Middleware):** `verifyToken` validates Better Auth sessions on Express via `auth.api.getSession({ headers: fromNodeHeaders(req.headers) })`, reloads fresh `role` and `status` from MongoDB (never trusting client payloads), blocks `blocked` users with `403`, and enforces `verifyAdmin`, `verifySeller`, and `verifyBuyer`.

### 3. All 5 Optional Requirements + Standout Features
- **Optional 1: Wishlist** — Embedded user wishlist with duplicate prevention and `/wishlist` page.
- **Optional 2: Product Comparison** — Compare up to 3 digital assets side-by-side at `/compare`.
- **Optional 3: Coupon & Discount System** — Admin creates coupons at `/dashboard/admin/coupons`; backend validates expiry, usage limit, and one-use-per-buyer at `/checkout`.
- **Optional 4: Seller Verification** — Sellers submit verification at `/dashboard/seller/verification`; Admin approves Verified Creator checkmarks.
- **Optional 5: Product Update Notifications** — Sellers publish version changelogs from `/dashboard/seller/products`; Buyers see update alerts in `/dashboard/buyer/purchases`.
- **Standout Extras:**
  - **Light & Dark Mode** toggle persisted in `localStorage`.
  - **Custom SVG Logo & Favicon** (`src/app/icon.svg`).
  - **BDT (`৳`) Currency Formatting** across all cards, checkout, and analytics.
  - **Live Preview Links** on Product Details.
  - **Unique License Keys + Printable PDF Invoice** on Payment Success & Buyer Purchases.
  - **AI Product Finder** (Public Home Page) + **AI Listing Assistant** (Seller Add Product).
  - **Buyer–Seller–Admin Order Chat** for seamless post-purchase communication.

---

## Quick Start (Windows CMD / PowerShell / macOS / Linux)

### Step 1: Server (`pixelmart-server`)
```bash
cd pixelmart-server
npm install
# Windows CMD: copy .env.example .env
# PowerShell / macOS / Linux: cp .env.example .env
```
Open `pixelmart-server/.env` and set your `MONGODB_URI` (from MongoDB Atlas with `0.0.0.0/0` IP access) and `BETTER_AUTH_SECRET`. Optional keys: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `STRIPE_SECRET_KEY`, `GEMINI_API_KEY`.

```bash
npm run seed
npm run dev
```

### Step 2: Client (`pixelmart-client`)
```bash
cd pixelmart-client
npm install
# Windows CMD: copy .env.example .env.local
# PowerShell / macOS / Linux: cp .env.example .env.local
npm run dev
```
Visit **`http://localhost:3000`**!

---

## Deployment Guide (Vercel + Render / Northflank)
1. **Push to 2 Separate GitHub Repositories:**
   - `pixelmart-server` (at least **12+ meaningful commits**)
   - `pixelmart-client` (at least **20+ meaningful commits**)
2. **Deploy Backend (Render / Northflank):**
   - Build Command: `npm install` | Start Command: `npm start`
   - Env vars: `NODE_ENV=production`, `MONGODB_URI`, `DB_NAME=pixelmart`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL=<your-backend-live-url>`, `CLIENT_URL=<your-vercel-live-url>`, plus Stripe/Gemini/Google keys.
3. **Deploy Frontend (Vercel):**
   - Import `pixelmart-client` repository.
   - Env vars: `NEXT_PUBLIC_API_URL=<your-backend-live-url>` (no trailing slash), `NEXT_PUBLIC_APP_URL=<your-vercel-live-url>`.
