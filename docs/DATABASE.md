# Database Schema & GST Design

Engine: **PostgreSQL** via **Prisma ORM** (`database/prisma/schema.prisma`).

## Design Principles
- All monetary columns use `Decimal(12, 2)` — never floating-point.
- Inventory mutations are recorded in `StockMovement` inside database transactions.
- Critical user & admin actions are recorded in `AuditLog`.
- Seeding (`database/prisma/seed.ts`) is idempotent and never overwrites live customer/order data.

## GST Handling
- Store default state: **Chhattisgarh (State Code `22`)**.
- **Intra-state orders** (buyer state code `22`): GST splits evenly into **CGST + SGST**.
- **Inter-state orders** (buyer state code `!= 22`): Full GST rate is charged as **IGST**.
- Every product stores its own `hsnCode` and `gstRatePercent` (no hardcoded single rate for all clothing).
- Tax slabs are configurable via `TaxRate` in PostgreSQL.

## Entities Included
- **Auth & RBAC**: `User`, `Role`, `Permission`, `RolePermission`, `UserRole`, `Session`, `PasswordResetToken`
- **Catalog**: `Category`, `Brand`, `Product`, `ProductImage`, `ProductVariant`, `ProductAttribute`, `ProductAttributeValue`, `ProductTranslation`
- **Customers**: `Customer`, `CustomerAddress`, `Wishlist`, `WishlistItem`, `Review`
- **Shopping**: `Cart`, `CartItem`, `Coupon`, `CouponUsage`
- **Orders & Payments**: `Order`, `OrderItem`, `OrderAddress`, `OrderStatusHistory`, `Payment`, `Refund`
- **Inventory**: `WarehouseOrStoreLocation`, `Inventory`, `StockMovement`, `StockReservation`
- **Shipping**: `ShippingProvider`, `Shipment`, `TrackingEvent`
- **GST & Billing**: `TaxRate`, `Invoice`, `InvoiceItem`, `CreditNote`
- **Business Management**: `Supplier`, `PurchaseOrder`, `PurchaseOrderItem`, `Expense`, `AuditLog`
- **CMS**: `Banner`, `HomepageSection`, `Page`, `Setting`, `NewsletterSubscriber`
