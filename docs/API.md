# REST API Reference (`/api/v1`)

Base URL (local): `http://localhost:4000/api/v1`  
Health Check: `GET /health`

## Authentication
- `POST /auth/register` — Register customer account
- `POST /auth/login` — Login (returns JWT + sets HttpOnly cookie)
- `POST /auth/logout` — Revoke active session
- `GET /auth/me` — Current user session & roles
- `POST /auth/forgot-password` — Generate password reset token
- `POST /auth/reset-password` — Reset password using token
- `POST /auth/change-password` — Change password (authenticated)

## Storefront Catalog (Public)
- `GET /home` — Banners, sections, categories, featured brands, new arrivals, best sellers, trending
- `GET /products` — Filterable catalog (`q`, `category`, `brand`, `gender`, `size`, `color`, `collection`, `minPrice`, `maxPrice`, `inStock`, `sort`, `page`, `limit`)
- `GET /products/:slug` — Full product details, gallery, variants, reviews, related products
- `POST /products/:productId/reviews` — Submit product review (authenticated customer)
- `GET /categories` — Full hierarchical category tree
- `GET /brands` — Active brands
- `GET /pages/:slug` — CMS pages (`about-us`, `contact-us`, `privacy-policy`, `terms-and-conditions`, `return-policy`, `shipping-policy`)
- `GET /pincode/:code` — Delivery availability & ETA check
- `POST /newsletter` — Subscribe email

## Cart & Coupons (Authenticated Customer)
- `GET /cart` — Persistent cart with GST breakdown & coupon calculation
- `POST /cart/items` — Add item with stock validation
- `PATCH /cart/items/:id` — Update quantity or variant
- `DELETE /cart/items/:id` — Remove item
- `POST /cart/coupon` — Validate & apply coupon
- `DELETE /cart/coupon` — Remove coupon

## Orders & Tracking
- `GET /orders/track/:orderNumber?contact=<phone|email>` — Public safe tracking
- `POST /orders` — Transactional order creation (stock decrement, GST invoice, coupon usage)
- `GET /orders` — List authenticated customer's orders
- `GET /orders/:id` — Order detail with invoice & shipment events
- `POST /orders/:id/return` — Request return for delivered order

## Payments (Razorpay Server-Side)
- `POST /payments/create-order` — Create Razorpay order from DB total
- `POST /payments/verify` — Constant-time HMAC-SHA256 verification
- `POST /payments/webhook` — Raw-body webhook signature verification

## Customers (Authenticated)
- `GET /customers/me` — Profile, addresses, wishlist, reviews
- `PATCH /customers/me` — Update profile/language
- `GET /customers/me/orders` — Customer order history
- `POST /customers/me/addresses` — Add address
- `DELETE /customers/me/addresses/:id` — Remove address
- `POST /customers/me/wishlist/:productId` — Toggle wishlist item

## Admin Dashboard (`/admin/*` — Staff + RBAC Permissions)
- `GET /admin/dashboard` — KPIs, 7-day trend, status distribution, recent orders
- `GET /admin/products`, `POST /admin/products`, `PATCH /admin/products/:id`, `DELETE /admin/products/:id`
- `GET /admin/products/export/csv` — CSV catalog export
- `GET /admin/categories`, `POST /admin/categories`, `PATCH /admin/categories/:id`, `DELETE /admin/categories/:id`
- `GET /admin/orders`, `PATCH /admin/orders/:id/status`
- `GET /admin/customers`
- `GET /admin/inventory`, `PATCH /admin/inventory/:variantId`, `GET /admin/inventory/movements`
- `GET /admin/coupons`, `POST /admin/coupons`, `DELETE /admin/coupons/:id`
- `GET /admin/reports/:type` (`sales`, `gst`, `products`, `inventory`, supports `?format=csv`)
- `GET /admin/payments`, `GET /admin/shipping/providers`, `GET /admin/tax-rates`
- `GET /admin/cms`, `PATCH /admin/cms/settings/:key`, `GET /admin/staff`
