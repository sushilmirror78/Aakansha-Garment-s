# Aakansha Garment's — Complete E-Commerce & Store Management Platform

**Business Name:** Aakansha Garment's  
**Owner:** Abhishek Aakansha  
**Phone / WhatsApp:** +91 6261778522  
**Address:** Main Market, Geedam, Dantewada, Chhattisgarh, India  
**Currency:** INR (₹) | **Languages:** English & Hindi | **Delivery:** Pan India

---

## Architecture Overview

A clean modular-monolith TypeScript monorepo:

```
aakansha-garments/
├── apps/
│   ├── api/                 # Express + TypeScript REST API (/api/v1)
│   └── web/                 # Next.js 15 App Router Storefront & /admin Dashboard
├── packages/
│   ├── shared/              # Store constants, GST math, RBAC permissions, WhatsApp builder
│   └── validation/          # Zod schemas shared across frontend & backend
├── database/
│   └── prisma/
│       ├── schema.prisma    # Complete normalized PostgreSQL schema (Decimal money)
│       ├── migrations/      # Initial migration note
│       └── seed.ts          # Idempotent A–Z category, product, brand, CMS & role seed
├── docs/
│   ├── API.md               # REST API reference
│   ├── DATABASE.md          # Database design & GST handling
│   └── DEPLOYMENT.md        # Vercel + Render + Managed Postgres guide
├── .env.example             # Full environment variables template
└── package.json             # NPM Workspaces root
```

---

## Quick Start (Local Development)

### 1. Prerequisites
- Node.js `>= 20.x`
- PostgreSQL `>= 14.x`

### 2. Configure Environment Variables
```bash
cp .env.example .env
# Edit .env and set DATABASE_URL, JWT_SECRET, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD
```
Also copy or configure `NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1` in `apps/web/.env.local`.

### 3. Install Dependencies
```bash
npm install
```

### 4. Generate Prisma Client, Migrate & Seed Database
```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```
> **Security Note:** The seed script only creates a `SUPER_ADMIN` account when `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` are explicitly provided in `.env`. No production admin password is ever hardcoded in source code.

### 5. Build Shared Packages & Run
```bash
npm run build:packages
npm run dev:api   # http://localhost:4000/api/v1
npm run dev:web   # http://localhost:3000
```

### 6. Run Tests
```bash
npm test
```

---

## External Integrations (Require Live Credentials)

All external integrations are implemented cleanly and read credentials from `.env`:

| Integration | Environment Variables | Notes |
| --- | --- | --- |
| **Razorpay** | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Server-side order creation + HMAC-SHA256 verification |
| **Cloudinary** | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Product & banner image uploads |
| **Shiprocket** | `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD` | Pan-India shipment & tracking sync |
| **Resend** | `RESEND_API_KEY`, `EMAIL_FROM` | Transactional order & password reset emails |
| **Redis** | `REDIS_URL` | Optional caching / queues |
| **Firebase FCM** | `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Optional push notifications |
| **WhatsApp** | `NEXT_PUBLIC_WHATSAPP_NUMBER` | Pre-configured for `916261778522` (works immediately via `wa.me`) |

---

## Key Features Delivered

- **A–Z Clothing Category System**: Men's (30 subcategories), Women's (32 subcategories), Kids & Babies (20 subcategories), Footwear & Accessories (15 subcategories), Special Collections (14 collections).
- **Luxury Burgundy, Cream & Gold Storefront**: Responsive across desktop, tablet, and mobile with English/Hindi toggle.
- **Persistent Authenticated Cart & Multi-Step Checkout**: Stock validation, coupon redemption (`WELCOME10`, `FESTIVE200`, `GEEDAM15`), CGST/SGST vs IGST calculation, COD & Razorpay flows.
- **Separate Role-Protected Admin Dashboard (`/admin`)**: Dashboard analytics, sales trend chart, products, categories, orders, inventory, customers, coupons, GST/sales CSV exports, and staff RBAC.
- **Security Hardening**: Bcrypt password hashing, hashed session tokens in DB, Helmet headers, CORS whitelist, rate limiting, Zod validation, audit logs, and constant-time HMAC signature checks.
