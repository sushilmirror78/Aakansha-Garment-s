import { Router } from "express";
import {
  categorySchema,
  couponSchema,
  inventoryAdjustSchema,
  orderStatusUpdateSchema,
  productSchema,
} from "@aakansha/validation";
import { requireAuth, requirePermission, requireStaff } from "../middleware/auth";
import { asyncHandler, HttpError, logAudit, validateBody } from "../middleware/security";
import { prisma } from "../prisma";

export const adminRouter = Router();
adminRouter.use(requireAuth, requireStaff);

function escapeCsvCell(value: unknown): string {
  const s = String(value ?? "");
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

// -----------------------------------------------------------------------------
// DASHBOARD ANALYTICS
// -----------------------------------------------------------------------------
adminRouter.get(
  "/dashboard",
  requirePermission("dashboard:read"),
  asyncHandler(async (_req, res) => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalOrders,
      pendingOrders,
      deliveredOrders,
      totalCustomers,
      totalProducts,
      lowStockVariants,
      outOfStockVariants,
      allOrdersAgg,
      todayOrdersAgg,
      monthOrdersAgg,
      refundsAgg,
      statusGroups,
      recentOrders,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { status: { in: ["PENDING", "CONFIRMED", "PROCESSING", "PACKED"] } } }),
      prisma.order.count({ where: { status: "DELIVERED" } }),
      prisma.customer.count(),
      prisma.product.count(),
      prisma.productVariant.count({ where: { stockQty: { gt: 0, lte: 5 } } }),
      prisma.productVariant.count({ where: { stockQty: 0 } }),
      prisma.order.aggregate({
        where: { status: { not: "CANCELLED" } },
        _sum: { grandTotal: true, discountAmount: true, totalTax: true },
      }),
      prisma.order.aggregate({
        where: { status: { not: "CANCELLED" }, createdAt: { gte: startOfToday } },
        _sum: { grandTotal: true },
      }),
      prisma.order.aggregate({
        where: { status: { not: "CANCELLED" }, createdAt: { gte: startOfMonth } },
        _sum: { grandTotal: true },
      }),
      prisma.refund.aggregate({ _sum: { amount: true } }),
      prisma.order.groupBy({ by: ["status"], _count: { status: true } }),
      prisma.order.findMany({
        take: 8,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          orderNumber: true,
          customerName: true,
          grandTotal: true,
          status: true,
          paymentStatus: true,
          createdAt: true,
        },
      }),
    ]);

    const totalRevenue = Number(allOrdersAgg._sum.grandTotal ?? 0);
    const totalDiscounts = Number(allOrdersAgg._sum.discountAmount ?? 0);
    const totalRefunds = Number(refundsAgg._sum.amount ?? 0);

    // Daily trend (last 7 days)
    const dailyTrend: Array<{ label: string; sales: number; orders: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      const dayEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
      const agg = await prisma.order.aggregate({
        where: { createdAt: { gte: dayStart, lt: dayEnd }, status: { not: "CANCELLED" } },
        _sum: { grandTotal: true },
        _count: { id: true },
      });
      dailyTrend.push({
        label: dayStart.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
        sales: Number(agg._sum.grandTotal ?? 0),
        orders: agg._count.id,
      });
    }

    res.json({
      kpis: {
        totalSales: totalRevenue,
        todaySales: Number(todayOrdersAgg._sum.grandTotal ?? 0),
        monthlySales: Number(monthOrdersAgg._sum.grandTotal ?? 0),
        totalOrders,
        pendingOrders,
        deliveredOrders,
        totalCustomers,
        totalProducts,
        lowStockProducts: lowStockVariants,
        outOfStockProducts: outOfStockVariants,
        totalRevenue,
        discounts: totalDiscounts,
        refunds: totalRefunds,
        estimatedProfit: Math.round((totalRevenue - totalRefunds) * 0.34),
      },
      orderStatusDistribution: statusGroups.map((g) => ({ status: g.status, count: g._count.status })),
      dailyTrend,
      recentOrders,
    });
  })
);

// -----------------------------------------------------------------------------
// PRODUCTS CRUD & CSV EXPORT
// -----------------------------------------------------------------------------
adminRouter.get(
  "/products",
  requirePermission("products:read"),
  asyncHandler(async (req, res) => {
    const q = String(req.query.q || "").trim();
    const products = await prisma.product.findMany({
      where: q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { sku: { contains: q, mode: "insensitive" } },
            ],
          }
        : undefined,
      orderBy: { createdAt: "desc" },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        brand: { select: { id: true, name: true } },
        images: { orderBy: { isPrimary: "desc" }, take: 1 },
        variants: true,
      },
    });
    res.json({ products });
  })
);

adminRouter.post(
  "/products",
  requirePermission("products:create"),
  validateBody(productSchema),
  asyncHandler(async (req, res) => {
    const { images, variants, ...data } = req.body;
    const defaultLoc = await prisma.warehouseOrStoreLocation.findFirst({ where: { isDefault: true } });

    const product = await prisma.product.create({
      data: {
        ...data,
        images: { create: images },
        variants: { create: variants },
      },
      include: { images: true, variants: true },
    });

    if (defaultLoc) {
      for (const v of product.variants) {
        await prisma.inventory.create({
          data: {
            variantId: v.id,
            locationId: defaultLoc.id,
            availableQty: v.stockQty,
            reservedQty: 0,
            reorderLevel: v.lowStockThreshold,
          },
        });
      }
    }

    await logAudit({ userId: req.user!.id, action: "PRODUCT_CREATED", entityType: "Product", entityId: product.id });
    res.status(201).json({ product });
  })
);

adminRouter.patch(
  "/products/:id",
  requirePermission("products:update"),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { images, variants, ...data } = req.body;
    const product = await prisma.product.update({
      where: { id },
      data,
      include: { images: true, variants: true },
    });

    if (Array.isArray(variants)) {
      for (const v of variants) {
        if (v.id) {
          await prisma.productVariant.update({
            where: { id: v.id },
            data: { stockQty: v.stockQty, size: v.size, color: v.color, colorHex: v.colorHex ?? null, isActive: v.isActive ?? true },
          });
        }
      }
    }
    if (Array.isArray(images)) {
      await prisma.productImage.deleteMany({ where: { productId: id } });
      await prisma.productImage.createMany({
        data: images.map((img: { url: string; altText?: string; isPrimary?: boolean; sortOrder?: number }, idx: number) => ({
          productId: id,
          url: img.url,
          altText: img.altText ?? product.name,
          isPrimary: img.isPrimary ?? idx === 0,
          sortOrder: img.sortOrder ?? idx,
        })),
      });
    }

    await logAudit({ userId: req.user!.id, action: "PRODUCT_UPDATED", entityType: "Product", entityId: id });
    res.json({ product });
  })
);

adminRouter.delete(
  "/products/:id",
  requirePermission("products:delete"),
  asyncHandler(async (req, res) => {
    await prisma.product.delete({ where: { id: req.params.id } });
    await logAudit({ userId: req.user!.id, action: "PRODUCT_DELETED", entityType: "Product", entityId: req.params.id });
    res.json({ message: "Product deleted" });
  })
);

adminRouter.get(
  "/products/export/csv",
  requirePermission("products:read"),
  asyncHandler(async (_req, res) => {
    const products = await prisma.product.findMany({
      include: { category: true, variants: true },
      orderBy: { name: "asc" },
    });
    const header = ["SKU", "Name", "Category", "Gender", "RegularPrice", "SalePrice", "HSN", "GSTRate", "Status", "TotalStock"].join(",");
    const rows = products.map((p) => {
      const totalStock = p.variants.reduce((acc, v) => acc + v.stockQty, 0);
      return [p.sku, p.name, p.category.name, p.gender, p.regularPrice, p.salePrice ?? "", p.hsnCode, p.gstRatePercent, p.status, totalStock]
        .map(escapeCsvCell)
        .join(",");
    });
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="aakansha-products.csv"');
    res.send([header, ...rows].join("\n"));
  })
);

// -----------------------------------------------------------------------------
// CATEGORIES CRUD
// -----------------------------------------------------------------------------
adminRouter.get(
  "/categories",
  requirePermission("categories:read"),
  asyncHandler(async (_req, res) => {
    const categories = await prisma.category.findMany({
      orderBy: [{ parentId: "asc" }, { displayOrder: "asc" }],
      include: { _count: { select: { products: true, children: true } }, parent: { select: { name: true } } },
    });
    res.json({ categories });
  })
);

adminRouter.post(
  "/categories",
  requirePermission("categories:create"),
  validateBody(categorySchema),
  asyncHandler(async (req, res) => {
    const category = await prisma.category.create({ data: req.body });
    await logAudit({ userId: req.user!.id, action: "CATEGORY_CREATED", entityType: "Category", entityId: category.id });
    res.status(201).json({ category });
  })
);

adminRouter.patch(
  "/categories/:id",
  requirePermission("categories:update"),
  asyncHandler(async (req, res) => {
    const category = await prisma.category.update({ where: { id: req.params.id }, data: req.body });
    res.json({ category });
  })
);

adminRouter.delete(
  "/categories/:id",
  requirePermission("categories:delete"),
  asyncHandler(async (req, res) => {
    await prisma.category.delete({ where: { id: req.params.id } });
    res.json({ message: "Category deleted" });
  })
);

// -----------------------------------------------------------------------------
// ORDERS MANAGEMENT
// -----------------------------------------------------------------------------
adminRouter.get(
  "/orders",
  requirePermission("orders:read"),
  asyncHandler(async (req, res) => {
    const status = String(req.query.status || "").trim();
    const q = String(req.query.q || "").trim();
    const orders = await prisma.order.findMany({
      where: {
        ...(status ? { status: status as never } : {}),
        ...(q
          ? {
              OR: [
                { orderNumber: { contains: q, mode: "insensitive" } },
                { customerName: { contains: q, mode: "insensitive" } },
                { customerPhone: { contains: q } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      include: { items: true, address: true, shipment: true, invoice: true },
    });
    res.json({ orders });
  })
);

adminRouter.patch(
  "/orders/:id/status",
  requirePermission("orders:update"),
  validateBody(orderStatusUpdateSchema),
  asyncHandler(async (req, res) => {
    const { status, note, trackingNumber, courierName } = req.body;
    const order = await prisma.order.update({
      where: { id: req.params.id },
      data: {
        status,
        statusHistory: {
          create: { status, note: note || `Status updated to ${status}`, changedBy: req.user!.id },
        },
        ...(trackingNumber || courierName
          ? {
              shipment: {
                upsert: {
                  update: {
                    ...(trackingNumber ? { trackingNumber } : {}),
                    ...(courierName ? { courierName } : {}),
                    status,
                    ...(status === "SHIPPED" ? { shippedAt: new Date() } : {}),
                    ...(status === "DELIVERED" ? { deliveredAt: new Date() } : {}),
                  },
                  create: {
                    trackingNumber: trackingNumber || null,
                    courierName: courierName || "Standard Courier",
                    status,
                  },
                },
              },
            }
          : {}),
      },
      include: { statusHistory: { orderBy: { createdAt: "desc" } }, shipment: true },
    });
    await logAudit({ userId: req.user!.id, action: "ORDER_STATUS_UPDATED", entityType: "Order", entityId: order.id, metadata: { status } });
    res.json({ order });
  })
);

// -----------------------------------------------------------------------------
// CUSTOMERS
// -----------------------------------------------------------------------------
adminRouter.get(
  "/customers",
  requirePermission("customers:read"),
  asyncHandler(async (_req, res) => {
    const customers = await prisma.customer.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { fullName: true, email: true, phone: true, isActive: true, createdAt: true } },
        _count: { select: { orders: true } },
      },
    });
    res.json({ customers });
  })
);

// -----------------------------------------------------------------------------
// INVENTORY
// -----------------------------------------------------------------------------
adminRouter.get(
  "/inventory",
  requirePermission("inventory:read"),
  asyncHandler(async (req, res) => {
    const q = String(req.query.q || "").trim();
    const variants = await prisma.productVariant.findMany({
      where: q
        ? {
            OR: [
              { sku: { contains: q, mode: "insensitive" } },
              { barcode: { contains: q, mode: "insensitive" } },
              { product: { name: { contains: q, mode: "insensitive" } } },
            ],
          }
        : undefined,
      include: {
        product: { select: { name: true, sku: true, status: true } },
      },
      orderBy: { stockQty: "asc" },
    });
    res.json({ inventory: variants });
  })
);

adminRouter.patch(
  "/inventory/:variantId",
  requirePermission("inventory:update"),
  validateBody(inventoryAdjustSchema),
  asyncHandler(async (req, res) => {
    const { variantId } = req.params;
    const { adjustment, reason, type } = req.body;
    const variant = await prisma.productVariant.findUnique({ where: { id: variantId } });
    if (!variant) throw new HttpError(404, "Variant not found");

    const newQty = Math.max(0, variant.stockQty + adjustment);
    const updated = await prisma.$transaction([
      prisma.productVariant.update({ where: { id: variantId }, data: { stockQty: newQty } }),
      prisma.inventory.updateMany({ where: { variantId }, data: { availableQty: newQty } }),
      prisma.stockMovement.create({
        data: {
          variantId,
          type,
          quantity: adjustment,
          previousQty: variant.stockQty,
          newQty,
          reason,
          createdById: req.user!.id,
        },
      }),
    ]);

    res.json({ variant: updated[0] });
  })
);

adminRouter.get(
  "/inventory/movements",
  requirePermission("inventory:read"),
  asyncHandler(async (_req, res) => {
    const movements = await prisma.stockMovement.findMany({
      take: 100,
      orderBy: { createdAt: "desc" },
      include: {
        variant: { select: { sku: true, size: true, color: true, product: { select: { name: true } } } },
        createdBy: { select: { fullName: true } },
      },
    });
    res.json({ movements });
  })
);

// -----------------------------------------------------------------------------
// COUPONS
// -----------------------------------------------------------------------------
adminRouter.get(
  "/coupons",
  requirePermission("coupons:read"),
  asyncHandler(async (_req, res) => {
    const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
    res.json({ coupons });
  })
);

adminRouter.post(
  "/coupons",
  requirePermission("coupons:create"),
  validateBody(couponSchema),
  asyncHandler(async (req, res) => {
    const coupon = await prisma.coupon.create({
      data: {
        ...req.body,
        startsAt: req.body.startsAt ? new Date(req.body.startsAt) : null,
        expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : null,
      },
    });
    res.status(201).json({ coupon });
  })
);

adminRouter.delete(
  "/coupons/:id",
  requirePermission("coupons:delete"),
  asyncHandler(async (req, res) => {
    await prisma.coupon.delete({ where: { id: req.params.id } });
    res.json({ message: "Coupon deleted" });
  })
);

// -----------------------------------------------------------------------------
// REPORTS (SALES, PRODUCTS, INVENTORY, GST)
// -----------------------------------------------------------------------------
adminRouter.get(
  "/reports/:type",
  requirePermission("reports:read"),
  asyncHandler(async (req, res) => {
    const type = req.params.type;
    if (type === "sales" || type === "gst") {
      const invoices = await prisma.invoice.findMany({
        orderBy: { issuedAt: "desc" },
        take: 200,
        include: { order: { select: { orderNumber: true, status: true, paymentMethod: true } } },
      });
      if (req.query.format === "csv") {
        const header = ["InvoiceNumber", "OrderNumber", "Date", "Buyer", "PlaceOfSupply", "Taxable", "CGST", "SGST", "IGST", "TotalTax", "GrandTotal"].join(",");
        const rows = invoices.map((inv) =>
          [inv.invoiceNumber, inv.order.orderNumber, inv.issuedAt.toISOString().slice(0, 10), inv.buyerName, inv.placeOfSupply, inv.taxableAmount, inv.cgstAmount, inv.sgstAmount, inv.igstAmount, inv.totalTax, inv.grandTotal]
            .map(escapeCsvCell)
            .join(",")
        );
        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader("Content-Disposition", `attachment; filename="aakansha-${type}-report.csv"`);
        res.send([header, ...rows].join("\n"));
        return;
      }
      res.json({ reportType: type, rows: invoices });
      return;
    }

    if (type === "products") {
      const products = await prisma.product.findMany({
        include: { category: { select: { name: true } }, variants: true },
        orderBy: { reviewCount: "desc" },
      });
      res.json({ reportType: type, rows: products });
      return;
    }

    if (type === "inventory") {
      const variants = await prisma.productVariant.findMany({
        include: { product: { select: { name: true, sku: true } } },
        orderBy: { stockQty: "asc" },
      });
      res.json({ reportType: type, rows: variants });
      return;
    }

    throw new HttpError(400, "Unknown report type");
  })
);

// -----------------------------------------------------------------------------
// PAYMENTS, SHIPPING, CMS, STAFF
// -----------------------------------------------------------------------------
adminRouter.get(
  "/payments",
  requirePermission("payments:read"),
  asyncHandler(async (_req, res) => {
    const payments = await prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
      include: { order: { select: { orderNumber: true, customerName: true } } },
      take: 100,
    });
    res.json({ payments });
  })
);

adminRouter.get(
  "/shipping/providers",
  requirePermission("shipping:read"),
  asyncHandler(async (_req, res) => {
    const providers = await prisma.shippingProvider.findMany({ orderBy: { baseCharge: "asc" } });
    res.json({ providers });
  })
);

adminRouter.get(
  "/cms",
  requirePermission("cms:read"),
  asyncHandler(async (_req, res) => {
    const [banners, sections, pages, settings] = await Promise.all([
      prisma.banner.findMany({ orderBy: { displayOrder: "asc" } }),
      prisma.homepageSection.findMany({ orderBy: { displayOrder: "asc" } }),
      prisma.page.findMany({ orderBy: { slug: "asc" } }),
      prisma.setting.findMany(),
    ]);
    res.json({ banners, sections, pages, settings });
  })
);

adminRouter.patch(
  "/cms/settings/:key",
  requirePermission("cms:update"),
  asyncHandler(async (req, res) => {
    const setting = await prisma.setting.upsert({
      where: { key: req.params.key },
      update: { value: req.body.value },
      create: { key: req.params.key, value: req.body.value },
    });
    res.json({ setting });
  })
);

adminRouter.get(
  "/staff",
  requirePermission("staff:read"),
  asyncHandler(async (_req, res) => {
    const staff = await prisma.user.findMany({
      where: { roles: { some: { role: { key: { not: "CUSTOMER" } } } } },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        isActive: true,
        lastLoginAt: true,
        roles: { include: { role: { select: { key: true, name: true } } } },
      },
    });
    res.json({ staff });
  })
);

adminRouter.get(
  "/tax-rates",
  requirePermission("gst:read"),
  asyncHandler(async (_req, res) => {
    const taxRates = await prisma.taxRate.findMany({ orderBy: { ratePercent: "asc" } });
    res.json({ taxRates });
  })
);
