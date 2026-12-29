import { z } from "zod";

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().email("Valid email address is required").toLowerCase(),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number")
    .optional(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
  preferredLanguage: z.enum(["en", "hi"]).default("en"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Valid email is required").toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16, "Invalid reset token"),
  newPassword: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "New password must be at least 8 characters").max(128),
});

export const addressSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
  addressLine1: z.string().trim().min(5).max(200),
  addressLine2: z.string().trim().max(200).optional().default(""),
  landmark: z.string().trim().max(120).optional().default(""),
  city: z.string().trim().min(2).max(80),
  district: z.string().trim().max(80).optional().default(""),
  state: z.string().trim().min(2).max(80),
  stateCode: z.string().trim().length(2),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit Indian PIN code"),
  label: z.enum(["Home", "Work", "Other"]).default("Home"),
  isDefault: z.boolean().default(false),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  nameHi: z.string().trim().max(100).optional().nullable(),
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/),
  description: z.string().trim().max(600).optional().nullable(),
  parentId: z.string().optional().nullable(),
  gender: z.enum(["MEN", "WOMEN", "KIDS", "UNISEX"]).optional().nullable(),
  imageUrl: z.string().url().optional().nullable().or(z.literal("")),
  bannerUrl: z.string().url().optional().nullable().or(z.literal("")),
  displayOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
});

export const productVariantSchema = z.object({
  id: z.string().optional(),
  sku: z.string().trim().min(2).max(64),
  barcode: z.string().trim().max(64).optional().nullable(),
  size: z.string().trim().min(1).max(30),
  color: z.string().trim().min(1).max(40),
  colorHex: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/).optional().nullable(),
  priceOverride: z.number().positive().optional().nullable(),
  salePriceOverride: z.number().positive().optional().nullable(),
  stockQty: z.number().int().min(0).default(0),
  lowStockThreshold: z.number().int().min(0).default(5),
  isActive: z.boolean().default(true),
});

export const productSchema = z.object({
  name: z.string().trim().min(2).max(180),
  nameHi: z.string().trim().max(180).optional().nullable(),
  slug: z.string().trim().min(2).max(200).regex(/^[a-z0-9-]+$/),
  sku: z.string().trim().min(2).max(64),
  barcode: z.string().trim().max(64).optional().nullable(),
  shortDescription: z.string().trim().max(320).optional().nullable(),
  description: z.string().trim().min(5).max(5000),
  descriptionHi: z.string().trim().max(5000).optional().nullable(),
  categoryId: z.string().min(1),
  brandId: z.string().optional().nullable(),
  gender: z.enum(["MEN", "WOMEN", "KIDS", "UNISEX"]).default("UNISEX"),
  regularPrice: z.number().positive(),
  salePrice: z.number().positive().optional().nullable(),
  costPrice: z.number().nonnegative().optional().nullable(),
  hsnCode: z.string().trim().min(4).max(12).default("6205"),
  gstRatePercent: z.number().min(0).max(28).default(5),
  fabric: z.string().trim().max(120).optional().nullable(),
  material: z.string().trim().max(120).optional().nullable(),
  fitType: z.string().trim().max(80).optional().nullable(),
  careInstructions: z.string().trim().max(400).optional().nullable(),
  collectionTags: z.array(z.string()).default([]),
  isFeatured: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  isTrending: z.boolean().default(false),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("PUBLISHED"),
  images: z
    .array(
      z.object({
        url: z.string().min(1),
        altText: z.string().max(160).optional().nullable(),
        isPrimary: z.boolean().default(false),
        sortOrder: z.number().int().min(0).default(0),
      })
    )
    .default([]),
  variants: z.array(productVariantSchema).min(1, "At least one variant is required"),
});

export const cartItemAddSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1),
  quantity: z.number().int().min(1).max(20).default(1),
});

export const cartItemUpdateSchema = z.object({
  quantity: z.number().int().min(1).max(20).optional(),
  variantId: z.string().min(1).optional(),
});

export const couponApplySchema = z.object({
  code: z.string().trim().min(2).max(32).toUpperCase(),
});

export const couponSchema = z.object({
  code: z.string().trim().min(2).max(32).toUpperCase(),
  description: z.string().trim().max(240).optional().default(""),
  discountType: z.enum(["PERCENTAGE", "FIXED"]),
  discountValue: z.number().positive(),
  minOrderValue: z.number().nonnegative().default(0),
  maxDiscount: z.number().positive().optional().nullable(),
  usageLimit: z.number().int().positive().optional().nullable(),
  startsAt: z.string().optional().nullable(),
  expiresAt: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
});

export const createOrderSchema = z.object({
  addressId: z.string().optional(),
  shippingAddress: addressSchema.optional(),
  shippingMethod: z.enum(["STANDARD", "EXPRESS", "STORE_PICKUP"]).default("STANDARD"),
  paymentMethod: z.enum(["COD", "RAZORPAY", "UPI", "CARD", "NETBANKING"]).default("COD"),
  couponCode: z.string().trim().optional().nullable(),
  customerNote: z.string().trim().max(500).optional().default(""),
  customerEmail: z.string().trim().email().optional(),
  customerPhone: z.string().trim().regex(/^[6-9]\d{9}$/).optional(),
  customerName: z.string().trim().min(2).max(120).optional(),
});

export const orderStatusUpdateSchema = z.object({
  status: z.enum([
    "PENDING",
    "CONFIRMED",
    "PROCESSING",
    "PACKED",
    "SHIPPED",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
    "CANCELLED",
    "RETURN_REQUESTED",
    "RETURNED",
    "REFUNDED",
  ]),
  note: z.string().trim().max(400).optional().default(""),
  trackingNumber: z.string().trim().max(80).optional(),
  courierName: z.string().trim().max(80).optional(),
});

export const paymentVerifySchema = z.object({
  orderId: z.string().min(1),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

export const inventoryAdjustSchema = z.object({
  adjustment: z.number().int().refine((v) => v !== 0, "Adjustment cannot be zero"),
  reason: z.string().trim().min(2).max(240),
  type: z.enum(["PURCHASE", "ADJUSTMENT", "DAMAGE", "RETURN"]).default("ADJUSTMENT"),
});

export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(2).max(120),
  comment: z.string().trim().min(5).max(1200),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
});

export const returnRequestSchema = z.object({
  reason: z.string().trim().min(5).max(500),
});
