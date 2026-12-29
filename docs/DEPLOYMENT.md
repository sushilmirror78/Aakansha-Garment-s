# Deployment Guide — Aakansha Garment's

## Recommended Stack
- **Frontend (`apps/web`)**: Vercel
- **Backend API (`apps/api`)**: Render / Railway / Fly.io (Node.js 20+)
- **Database**: Managed PostgreSQL (Neon, Supabase, Render Postgres, or RDS)
- **Media Storage**: Cloudinary or AWS S3
- **Payments**: Razorpay (Live Mode)

## 1. Deploy Database
1. Provision a PostgreSQL instance.
2. Set `DATABASE_URL` in your backend host environment.
3. Run:
   ```bash
   npm run db:generate
   npm run db:deploy
   npm run db:seed
   ```

## 2. Deploy Backend API (`apps/api`)
- Build Command:
  ```bash
  npm run build:packages && npm run build:api
  ```
- Start Command:
  ```bash
  npm run start --workspace=@aakansha/api
  ```
- Health Check Path: `/health`
- Required env vars: `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`, `STORE_GSTIN` (optional), `RAZORPAY_*` (for online payments).

## 3. Deploy Frontend (`apps/web`) on Vercel
- Root Directory: `apps/web`
- Framework Preset: Next.js
- Environment Variables:
  - `NEXT_PUBLIC_API_URL=https://your-api-domain.com/api/v1`
  - `NEXT_PUBLIC_SITE_URL=https://your-store-domain.com`
  - `NEXT_PUBLIC_WHATSAPP_NUMBER=916261778522`
  - `NEXT_PUBLIC_RAZORPAY_KEY_ID=<live_key_if_enabled>`
