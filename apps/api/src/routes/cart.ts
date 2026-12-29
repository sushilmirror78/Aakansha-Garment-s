import { Router } from "express";
import { calculateGST } from "@aakansha/shared";
import {
  cartItemAddSchema,
  cartItemUpdateSchema,
  couponApplySchema,
} from "@aakansha/validation";
import { config } from "../config";
import { requireAuth } from "../middleware/auth";
import { asyncHandler, HttpError, validateBody } from "../middleware/security";
import { prisma } from "../prisma";

export const cartRouter = Router();
cartRouter.use(requireAuth);

async function ensureCustomerCart(customerId: string) {
  let cart = await prisma.cart.findUnique({ where: { customerId } });
  if (!cart) {
    cart = await prisma.cart.create({ data: { customerId } });
  }
  return cart;
}

export async function computeCartSummary(customerId: string, buyerStateCode = config.storeStateCode) {
  const cart = await prisma.cart.findUnique({
    where: { customerId },
    include: {
      items: {
        orderBy: { createdAt: "asc" },
        include: {
          product: {
            include: { images: { orderBy: { isPrimary: "desc" }, take: 1 } },
          },
          variant: true,
        },
      },
    },
  });

  if (!cart) {
    return { items: [], subtotal: 0, discount: 0, taxableAmount: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0, shippingCharge: 0, grandTotal: 0, couponCode: null };
  }

  let subtotal = 0;
  let totalTax = 0;
  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  const items = cart.items.map((item) => {
    const unitPrice = Number(
      item.variant.salePriceOverride ??
        item.variant.priceOverride ??
        item.product.salePrice ??
        item.product.regularPrice
    );
    const lineSubtotal = unitPrice * item.quantity;
    subtotal += lineSubtotal;
    return {
      id: item.id,
      productId: item.productId,
      variantId: item.variantId,
      quantity: item.quantity,
      unitPrice,
      lineSubtotal,
      availableStock: item.variant.stockQty - item.variant.reservedQty,
      product: {
        id: item.product.id,
        name: item.product.name,
        slug: item.product.slug,
        sku: item.product.sku,
        hsnCode: item.product.hsnCode,
        gstRatePercent: Number(item.product.gstRatePercent),
        imageUrl: item.product.images[0]?.url ?? null,
      },
      variant: {
        id: item.variant.id,
        sku: item.variant.sku,
        size: item.variant.size,
        color: item.variant.color,
        colorHex: item.variant.colorHex,
        stockQty: item.variant.stockQty,
      },
    };
  });

  let discount = 0;
  let appliedCoupon: string | null = cart.couponCode;
  if (cart.couponCode) {
    const coupon = await prisma.coupon.findUnique({ where: { code: cart.couponCode } });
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
        discount = (subtotal * Number(coupon.discountValue)) / 100;
        if (coupon.maxDiscount) discount = Math.min(discount, Number(coupon.maxDiscount));
      } else {
        discount = Number(coupon.discountValue);
      }
      discount = Math.min(discount, subtotal);
    } else {
      appliedCoupon = null;
    }
  }

  const discountRatio = subtotal > 0 ? discount / subtotal : 0;
  for (const item of items) {
    const taxable = item.lineSubtotal * (1 - discountRatio);
    const gst = calculateGST({
      taxableAmount: taxable,
      gstRatePercent: item.product.gstRatePercent,
      sellerStateCode: config.storeStateCode,
      buyerStateCode,
    });
    cgst += gst.cgstAmount;
    sgst += gst.sgstAmount;
    igst += gst.igstAmount;
    totalTax += gst.totalTax;
  }

  const taxableAmount = Math.round((subtotal - discount) * 100) / 100;
  const shippingCharge = items.length === 0 ? 0 : taxableAmount >= 999 ? 0 : 69;
  const grandTotal = Math.round((taxableAmount + totalTax + shippingCharge) * 100) / 100;

  return {
    items,
    couponCode: appliedCoupon,
    subtotal: Math.round(subtotal * 100) / 100,
    discount: Math.round(discount * 100) / 100,
    taxableAmount,
    cgst: Math.round(cgst * 100) / 100,
    sgst: Math.round(sgst * 100) / 100,
    igst: Math.round(igst * 100) / 100,
    totalTax: Math.round(totalTax * 100) / 100,
    shippingCharge,
    grandTotal,
  };
}

cartRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    if (!req.user?.customerId) throw new HttpError(403, "Customer profile required");
    const stateCode = String(req.query.stateCode || config.storeStateCode);
    const summary = await computeCartSummary(req.user.customerId, stateCode);
    res.json({ cart: summary });
  })
);

cartRouter.post(
  "/items",
  validateBody(cartItemAddSchema),
  asyncHandler(async (req, res) => {
    if (!req.user?.customerId) throw new HttpError(403, "Customer profile required");
    const { productId, variantId, quantity } = req.body;
    const variant = await prisma.productVariant.findUnique({ where: { id: variantId } });
    if (!variant || variant.productId !== productId || !variant.isActive) {
      throw new HttpError(404, "Selected product variant not found");
    }

    const cart = await ensureCustomerCart(req.user.customerId);
    const existing = await prisma.cartItem.findUnique({
      where: { cartId_variantId: { cartId: cart.id, variantId } },
    });
    const nextQty = (existing?.quantity ?? 0) + quantity;
    if (nextQty > variant.stockQty - variant.reservedQty) {
      throw new HttpError(400, `Only ${Math.max(0, variant.stockQty - variant.reservedQty)} items in stock`);
    }

    await prisma.cartItem.upsert({
      where: { cartId_variantId: { cartId: cart.id, variantId } },
      update: { quantity: nextQty },
      create: { cartId: cart.id, productId, variantId, quantity },
    });

    const summary = await computeCartSummary(req.user.customerId);
    res.status(201).json({ cart: summary });
  })
);

cartRouter.patch(
  "/items/:id",
  validateBody(cartItemUpdateSchema),
  asyncHandler(async (req, res) => {
    if (!req.user?.customerId) throw new HttpError(403, "Customer profile required");
    const cart = await ensureCustomerCart(req.user.customerId);
    const item = await prisma.cartItem.findFirst({ where: { id: req.params.id, cartId: cart.id } });
    if (!item) throw new HttpError(404, "Cart item not found");

    const targetVariantId = req.body.variantId ?? item.variantId;
    const targetQty = req.body.quantity ?? item.quantity;
    const variant = await prisma.productVariant.findUnique({ where: { id: targetVariantId } });
    if (!variant || !variant.isActive) throw new HttpError(404, "Variant not found");
    if (targetQty > variant.stockQty - variant.reservedQty) {
      throw new HttpError(400, `Only ${Math.max(0, variant.stockQty - variant.reservedQty)} items in stock`);
    }

    await prisma.cartItem.update({
      where: { id: item.id },
      data: { variantId: targetVariantId, quantity: targetQty },
    });

    const summary = await computeCartSummary(req.user.customerId);
    res.json({ cart: summary });
  })
);

cartRouter.delete(
  "/items/:id",
  asyncHandler(async (req, res) => {
    if (!req.user?.customerId) throw new HttpError(403, "Customer profile required");
    const cart = await ensureCustomerCart(req.user.customerId);
    await prisma.cartItem.deleteMany({ where: { id: req.params.id, cartId: cart.id } });
    const summary = await computeCartSummary(req.user.customerId);
    res.json({ cart: summary });
  })
);

cartRouter.post(
  "/coupon",
  validateBody(couponApplySchema),
  asyncHandler(async (req, res) => {
    if (!req.user?.customerId) throw new HttpError(403, "Customer profile required");
    const coupon = await prisma.coupon.findUnique({ where: { code: req.body.code } });
    if (!coupon || !coupon.isActive) throw new HttpError(400, "Invalid or inactive coupon code");
    const now = new Date();
    if (coupon.startsAt && coupon.startsAt > now) throw new HttpError(400, "Coupon is not active yet");
    if (coupon.expiresAt && coupon.expiresAt < now) throw new HttpError(400, "Coupon has expired");
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      throw new HttpError(400, "Coupon usage limit reached");
    }

    const cart = await ensureCustomerCart(req.user.customerId);
    await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: coupon.code } });
    const summary = await computeCartSummary(req.user.customerId);
    if (summary.subtotal < Number(coupon.minOrderValue)) {
      await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
      throw new HttpError(400, `Minimum order value of ₹${coupon.minOrderValue} required for ${coupon.code}`);
    }
    res.json({ cart: summary, message: `Coupon ${coupon.code} applied!` });
  })
);

cartRouter.delete(
  "/coupon",
  asyncHandler(async (req, res) => {
    if (!req.user?.customerId) throw new HttpError(403, "Customer profile required");
    const cart = await ensureCustomerCart(req.user.customerId);
    await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
    const summary = await computeCartSummary(req.user.customerId);
    res.json({ cart: summary });
  })
);
