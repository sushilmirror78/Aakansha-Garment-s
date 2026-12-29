import { Router } from "express";
import { calculateGST } from "@aakansha/shared";
import { createOrderSchema, returnRequestSchema } from "@aakansha/validation";
import { config } from "../config";
import { optionalAuth, requireAuth } from "../middleware/auth";
import { asyncHandler, HttpError, logAudit, validateBody } from "../middleware/security";
import { prisma } from "../prisma";

export const ordersRouter = Router();

function generateOrderNumber(): string {
  const d = new Date();
  const y = d.getFullYear().toString().slice(-2);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `AG-${y}${m}${day}-${rand}`;
}

function generateInvoiceNumber(): string {
  const d = new Date();
  const fy = d.getMonth() >= 3 ? `${d.getFullYear().toString().slice(-2)}${(d.getFullYear() + 1).toString().slice(-2)}` : `${(d.getFullYear() - 1).toString().slice(-2)}${d.getFullYear().toString().slice(-2)}`;
  const rand = Math.floor(10000 + Math.random() * 90000);
  return `INV/${fy}/${rand}`;
}

// Public order tracking endpoint (requires orderNumber + phone or email — never leaks private info blindly)
ordersRouter.get(
  "/track/:orderNumber",
  asyncHandler(async (req, res) => {
    const orderNumber = req.params.orderNumber.trim().toUpperCase();
    const contact = String(req.query.contact || "").trim().toLowerCase();
    if (!contact) throw new HttpError(400, "Please provide registered phone number or email");

    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: {
        items: { select: { productName: true, size: true, color: true, quantity: true, totalPrice: true, imageUrl: true } },
        statusHistory: { orderBy: { createdAt: "desc" } },
        shipment: { include: { events: { orderBy: { eventTime: "desc" } } } },
      },
    });
    if (!order) throw new HttpError(404, "Order not found");
    if (order.customerPhone !== contact && order.customerEmail.toLowerCase() !== contact) {
      throw new HttpError(403, "Order details do not match the provided phone or email");
    }

    res.json({
      tracking: {
        orderNumber: order.orderNumber,
        status: order.status,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        grandTotal: order.grandTotal,
        createdAt: order.createdAt,
        items: order.items,
        statusHistory: order.statusHistory,
        shipment: order.shipment,
      },
    });
  })
);

ordersRouter.use(requireAuth);

ordersRouter.post(
  "/",
  validateBody(createOrderSchema),
  asyncHandler(async (req, res) => {
    if (!req.user?.customerId) throw new HttpError(403, "Customer profile required to place orders");
    const customerId = req.user.customerId;
    const { addressId, shippingAddress, shippingMethod, paymentMethod, couponCode, customerNote } = req.body;

    // Resolve address
    let resolvedAddress = shippingAddress;
    if (addressId) {
      const saved = await prisma.customerAddress.findFirst({ where: { id: addressId, customerId } });
      if (!saved) throw new HttpError(404, "Saved shipping address not found");
      resolvedAddress = {
        fullName: saved.fullName,
        phone: saved.phone,
        addressLine1: saved.addressLine1,
        addressLine2: saved.addressLine2 || "",
        landmark: saved.landmark || "",
        city: saved.city,
        district: saved.district || "",
        state: saved.state,
        stateCode: saved.stateCode,
        pincode: saved.pincode,
        label: (saved.label as "Home" | "Work" | "Other") || "Home",
        isDefault: saved.isDefault,
      };
    }
    if (!resolvedAddress) {
      throw new HttpError(400, "Delivery address is required");
    }

    const order = await prisma.$transaction(async (tx) => {
      const cart = await tx.cart.findUnique({
        where: { customerId },
        include: {
          items: {
            include: {
              product: { include: { images: { orderBy: { isPrimary: "desc" }, take: 1 } } },
              variant: true,
            },
          },
        },
      });
      if (!cart || cart.items.length === 0) {
        throw new HttpError(400, "Your shopping cart is empty");
      }

      // Check stock atomically
      let subtotal = 0;
      for (const item of cart.items) {
        const available = item.variant.stockQty - item.variant.reservedQty;
        if (item.quantity > available) {
          throw new HttpError(400, `Insufficient stock for ${item.product.name} (${item.variant.size} / ${item.variant.color})`);
        }
        const unitPrice = Number(
          item.variant.salePriceOverride ??
            item.variant.priceOverride ??
            item.product.salePrice ??
            item.product.regularPrice
        );
        subtotal += unitPrice * item.quantity;
      }

      // Coupon validation
      let discountAmount = 0;
      const effectiveCouponCode = (couponCode || cart.couponCode || "").trim().toUpperCase() || null;
      let appliedCoupon: { id: string; code: string } | null = null;
      if (effectiveCouponCode) {
        const coupon = await tx.coupon.findUnique({ where: { code: effectiveCouponCode } });
        const now = new Date();
        if (
          coupon &&
          coupon.isActive &&
          (!coupon.startsAt || coupon.startsAt <= now) &&
          (!coupon.expiresAt || coupon.expiresAt >= now) &&
          (!coupon.usageLimit || coupon.usedCount < coupon.usageLimit) &&
          subtotal >= Number(coupon.minOrderValue)
        ) {
          if (coupon.discountType === "PERCENTAGE") {
            discountAmount = (subtotal * Number(coupon.discountValue)) / 100;
            if (coupon.maxDiscount) discountAmount = Math.min(discountAmount, Number(coupon.maxDiscount));
          } else {
            discountAmount = Number(coupon.discountValue);
          }
          discountAmount = Math.min(discountAmount, subtotal);
          appliedCoupon = { id: coupon.id, code: coupon.code };
        }
      }

      const discountRatio = subtotal > 0 ? discountAmount / subtotal : 0;
      let cgstTotal = 0;
      let sgstTotal = 0;
      let igstTotal = 0;
      let taxTotal = 0;
      const isIntraState = config.storeStateCode === resolvedAddress!.stateCode;

      const orderItemsData = cart.items.map((item) => {
        const unitPrice = Number(
          item.variant.salePriceOverride ??
            item.variant.priceOverride ??
            item.product.salePrice ??
            item.product.regularPrice
        );
        const lineSubtotal = unitPrice * item.quantity;
        const taxableAmount = lineSubtotal * (1 - discountRatio);
        const gst = calculateGST({
          taxableAmount,
          gstRatePercent: Number(item.product.gstRatePercent),
          sellerStateCode: config.storeStateCode,
          buyerStateCode: resolvedAddress!.stateCode,
        });
        cgstTotal += gst.cgstAmount;
        sgstTotal += gst.sgstAmount;
        igstTotal += gst.igstAmount;
        taxTotal += gst.totalTax;

        return {
          productId: item.productId,
          variantId: item.variantId,
          productName: item.product.name,
          sku: item.variant.sku,
          hsnCode: item.product.hsnCode,
          size: item.variant.size,
          color: item.variant.color,
          imageUrl: item.product.images[0]?.url ?? null,
          quantity: item.quantity,
          unitPrice,
          taxableAmount: gst.taxableAmount,
          gstRatePercent: gst.gstRate,
          cgstAmount: gst.cgstAmount,
          sgstAmount: gst.sgstAmount,
          igstAmount: gst.igstAmount,
          totalPrice: gst.totalAmount,
        };
      });

      const taxableAmountTotal = Math.round((subtotal - discountAmount) * 100) / 100;
      let shippingCharge = 0;
      if (shippingMethod === "STORE_PICKUP") shippingCharge = 0;
      else if (shippingMethod === "EXPRESS") shippingCharge = taxableAmountTotal >= 2499 ? 0 : 149;
      else shippingCharge = taxableAmountTotal >= 999 ? 0 : 69;

      const grandTotal = Math.round((taxableAmountTotal + taxTotal + shippingCharge) * 100) / 100;
      const orderNumber = generateOrderNumber();

      const createdOrder = await tx.order.create({
        data: {
          orderNumber,
          customerId,
          customerName: req.body.customerName || resolvedAddress!.fullName,
          customerEmail: req.body.customerEmail || req.user!.email,
          customerPhone: req.body.customerPhone || resolvedAddress!.phone,
          status: paymentMethod === "COD" ? "CONFIRMED" : "PENDING",
          paymentMethod,
          paymentStatus: "PENDING",
          shippingMethod,
          couponCode: appliedCoupon?.code ?? null,
          subtotal,
          discountAmount,
          taxableAmount: taxableAmountTotal,
          cgstAmount: Math.round(cgstTotal * 100) / 100,
          sgstAmount: Math.round(sgstTotal * 100) / 100,
          igstAmount: Math.round(igstTotal * 100) / 100,
          totalTax: Math.round(taxTotal * 100) / 100,
          shippingCharge,
          grandTotal,
          isIntraState,
          customerNote: customerNote || null,
          items: { create: orderItemsData },
          address: {
            create: {
              fullName: resolvedAddress!.fullName,
              phone: resolvedAddress!.phone,
              addressLine1: resolvedAddress!.addressLine1,
              addressLine2: resolvedAddress!.addressLine2 || null,
              landmark: resolvedAddress!.landmark || null,
              city: resolvedAddress!.city,
              district: resolvedAddress!.district || null,
              state: resolvedAddress!.state,
              stateCode: resolvedAddress!.stateCode,
              pincode: resolvedAddress!.pincode,
            },
          },
          statusHistory: {
            create: {
              status: paymentMethod === "COD" ? "CONFIRMED" : "PENDING",
              note: paymentMethod === "COD" ? "Order confirmed (Cash on Delivery)" : "Awaiting online payment verification",
              changedBy: req.user!.id,
            },
          },
          shipment: {
            create: {
              courierName: shippingMethod === "STORE_PICKUP" ? "Store Pickup — Geedam" : "Standard Courier",
              status: "PENDING",
            },
          },
        },
        include: { items: true, address: true },
      });

      // Decrement stock & log StockMovement
      for (const item of cart.items) {
        const previousQty = item.variant.stockQty;
        const newQty = Math.max(0, previousQty - item.quantity);
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stockQty: newQty },
        });
        await tx.inventory.updateMany({
          where: { variantId: item.variantId },
          data: { availableQty: newQty },
        });
        await tx.stockMovement.create({
          data: {
            variantId: item.variantId,
            type: "SALE",
            quantity: -item.quantity,
            previousQty,
            newQty,
            reason: `Order ${orderNumber}`,
            referenceId: createdOrder.id,
            createdById: req.user!.id,
          },
        });
      }

      // Generate GST Invoice
      const invoice = await tx.invoice.create({
        data: {
          invoiceNumber: generateInvoiceNumber(),
          orderId: createdOrder.id,
          sellerGstin: config.storeGstin || null,
          sellerName: config.storeName,
          sellerAddress: config.storeAddress,
          sellerState: config.storeState,
          sellerCode: config.storeStateCode,
          buyerName: resolvedAddress!.fullName,
          buyerAddress: `${resolvedAddress!.addressLine1}, ${resolvedAddress!.city}, ${resolvedAddress!.state} - ${resolvedAddress!.pincode}`,
          placeOfSupply: `${resolvedAddress!.state} (${resolvedAddress!.stateCode})`,
          buyerStateCode: resolvedAddress!.stateCode,
          isIntraState,
          taxableAmount: taxableAmountTotal,
          cgstAmount: Math.round(cgstTotal * 100) / 100,
          sgstAmount: Math.round(sgstTotal * 100) / 100,
          igstAmount: Math.round(igstTotal * 100) / 100,
          totalTax: Math.round(taxTotal * 100) / 100,
          grandTotal,
          items: {
            create: orderItemsData.map((oi) => ({
              description: `${oi.productName} (${oi.size}, ${oi.color})`,
              hsnCode: oi.hsnCode,
              quantity: oi.quantity,
              unitPrice: oi.unitPrice,
              taxableAmount: oi.taxableAmount,
              gstRatePercent: oi.gstRatePercent,
              cgstAmount: oi.cgstAmount,
              sgstAmount: oi.sgstAmount,
              igstAmount: oi.igstAmount,
              totalAmount: oi.totalPrice,
            })),
          },
        },
      });

      // Record coupon usage
      if (appliedCoupon) {
        await tx.coupon.update({ where: { id: appliedCoupon.id }, data: { usedCount: { increment: 1 } } });
        await tx.couponUsage.create({
          data: {
            couponId: appliedCoupon.id,
            customerId,
            orderId: createdOrder.id,
            discount: discountAmount,
          },
        });
      }

      // Update customer stats & clear cart
      await tx.customer.update({
        where: { id: customerId },
        data: { totalOrders: { increment: 1 }, totalSpent: { increment: grandTotal } },
      });
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      await tx.cart.update({ where: { id: cart.id }, data: { couponCode: null } });

      return { ...createdOrder, invoice };
    });

    await logAudit({
      userId: req.user!.id,
      action: "ORDER_CREATED",
      entityType: "Order",
      entityId: order.id,
      metadata: { orderNumber: order.orderNumber, grandTotal: Number(order.grandTotal), paymentMethod },
    });

    res.status(201).json({ order });
  })
);

ordersRouter.get(
  "/",
  optionalAuth,
  asyncHandler(async (req, res) => {
    if (!req.user?.customerId) throw new HttpError(403, "Customer profile required");
    const orders = await prisma.order.findMany({
      where: { customerId: req.user.customerId },
      orderBy: { createdAt: "desc" },
      include: { items: true, shipment: true, invoice: true },
    });
    res.json({ orders });
  })
);

ordersRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: {
        items: true,
        address: true,
        statusHistory: { orderBy: { createdAt: "desc" } },
        shipment: { include: { events: { orderBy: { eventTime: "desc" } } } },
        invoice: { include: { items: true } },
        payments: true,
      },
    });
    if (!order) throw new HttpError(404, "Order not found");
    if (order.customerId !== req.user!.customerId && !req.user!.roles.some((r) => ["SUPER_ADMIN", "ADMIN", "MANAGER", "ORDER_MANAGER", "CUSTOMER_SUPPORT"].includes(r))) {
      throw new HttpError(403, "Forbidden");
    }
    res.json({ order });
  })
);

ordersRouter.post(
  "/:id/return",
  validateBody(returnRequestSchema),
  asyncHandler(async (req, res) => {
    const order = await prisma.order.findUnique({ where: { id: req.params.id } });
    if (!order || order.customerId !== req.user!.customerId) {
      throw new HttpError(404, "Order not found");
    }
    if (order.status !== "DELIVERED") {
      throw new HttpError(400, "Only delivered orders are eligible for return requests");
    }
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: "RETURN_REQUESTED",
        returnReason: req.body.reason,
        statusHistory: {
          create: {
            status: "RETURN_REQUESTED",
            note: `Return requested: ${req.body.reason}`,
            changedBy: req.user!.id,
          },
        },
      },
    });
    res.json({ order: updated });
  })
);
