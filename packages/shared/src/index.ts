export const STORE_INFO = {
  name: "Aakansha Garment's",
  nameHi: "आकांक्षा गारमेंट्स",
  tagline: "Timeless Indian & Western Fashion for Every Generation",
  taglineHi: "हर पीढ़ी के लिए पारंपरिक और आधुनिक फैशन",
  owner: "Abhishek Aakansha",
  phone: "6261778522",
  whatsapp: "916261778522",
  email: "care@aakanshagarments.in",
  address: "Main Market, Geedam, Dantewada, Chhattisgarh, India",
  addressHi: "मेन मार्केट, गीदम, दंतेवाड़ा, छत्तीसगढ़, भारत",
  city: "Geedam",
  district: "Dantewada",
  state: "Chhattisgarh",
  stateCode: "22",
  pincode: "494441",
  currency: "INR",
  currencySymbol: "₹",
  country: "India",
  hours: "Mon–Sun: 9:30 AM – 9:00 PM IST",
} as const;

export const INDIAN_STATES = [
  { code: "01", name: "Jammu and Kashmir" },
  { code: "02", name: "Himachal Pradesh" },
  { code: "03", name: "Punjab" },
  { code: "04", name: "Chandigarh" },
  { code: "05", name: "Uttarakhand" },
  { code: "06", name: "Haryana" },
  { code: "07", name: "Delhi" },
  { code: "08", name: "Rajasthan" },
  { code: "09", name: "Uttar Pradesh" },
  { code: "10", name: "Bihar" },
  { code: "11", name: "Sikkim" },
  { code: "12", name: "Arunachal Pradesh" },
  { code: "13", name: "Nagaland" },
  { code: "14", name: "Manipur" },
  { code: "15", name: "Mizoram" },
  { code: "16", name: "Tripura" },
  { code: "17", name: "Meghalaya" },
  { code: "18", name: "Assam" },
  { code: "19", name: "West Bengal" },
  { code: "20", name: "Jharkhand" },
  { code: "21", name: "Odisha" },
  { code: "22", name: "Chhattisgarh" },
  { code: "23", name: "Madhya Pradesh" },
  { code: "24", name: "Gujarat" },
  { code: "26", name: "Dadra and Nagar Haveli and Daman and Diu" },
  { code: "27", name: "Maharashtra" },
  { code: "29", name: "Karnataka" },
  { code: "30", name: "Goa" },
  { code: "31", name: "Lakshadweep" },
  { code: "32", name: "Kerala" },
  { code: "33", name: "Tamil Nadu" },
  { code: "34", name: "Puducherry" },
  { code: "35", name: "Andaman and Nicobar Islands" },
  { code: "36", name: "Telangana" },
  { code: "37", name: "Andhra Pradesh" },
  { code: "38", name: "Ladakh" },
] as const;

export const ORDER_STATUSES = [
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
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, { en: string; hi: string }> = {
  PENDING: { en: "Pending", hi: "लंबित" },
  CONFIRMED: { en: "Confirmed", hi: "पुष्ट" },
  PROCESSING: { en: "Processing", hi: "प्रक्रिया में" },
  PACKED: { en: "Packed", hi: "पैक किया गया" },
  SHIPPED: { en: "Shipped", hi: "भेज दिया गया" },
  OUT_FOR_DELIVERY: { en: "Out for Delivery", hi: "डिलीवरी के लिए निकला" },
  DELIVERED: { en: "Delivered", hi: "डिलीवर हो गया" },
  CANCELLED: { en: "Cancelled", hi: "रद्द" },
  RETURN_REQUESTED: { en: "Return Requested", hi: "रिटर्न का अनुरोध" },
  RETURNED: { en: "Returned", hi: "लौटा दिया गया" },
  REFUNDED: { en: "Refunded", hi: "रिफंड हो गया" },
};

export const ROLE_KEYS = [
  "SUPER_ADMIN",
  "ADMIN",
  "MANAGER",
  "PRODUCT_MANAGER",
  "ORDER_MANAGER",
  "INVENTORY_MANAGER",
  "CUSTOMER_SUPPORT",
  "CUSTOMER",
] as const;

export type RoleKey = (typeof ROLE_KEYS)[number];

export const STAFF_ROLES: RoleKey[] = [
  "SUPER_ADMIN",
  "ADMIN",
  "MANAGER",
  "PRODUCT_MANAGER",
  "ORDER_MANAGER",
  "INVENTORY_MANAGER",
  "CUSTOMER_SUPPORT",
];

export const ROLE_PERMISSIONS: Record<RoleKey, string[]> = {
  SUPER_ADMIN: ["*"],
  ADMIN: [
    "dashboard:read",
    "products:*",
    "categories:*",
    "orders:*",
    "customers:*",
    "inventory:*",
    "coupons:*",
    "payments:*",
    "shipping:*",
    "reports:*",
    "gst:*",
    "cms:*",
    "staff:read",
  ],
  MANAGER: [
    "dashboard:read",
    "products:read",
    "products:update",
    "categories:read",
    "orders:*",
    "customers:read",
    "inventory:*",
    "coupons:read",
    "reports:read",
    "shipping:*",
  ],
  PRODUCT_MANAGER: ["dashboard:read", "products:*", "categories:*", "inventory:read"],
  ORDER_MANAGER: ["dashboard:read", "orders:*", "shipping:*", "customers:read", "gst:read"],
  INVENTORY_MANAGER: ["dashboard:read", "inventory:*", "products:read", "reports:read"],
  CUSTOMER_SUPPORT: ["dashboard:read", "orders:read", "customers:read", "orders:return"],
  CUSTOMER: [],
};

export function hasPermission(roles: string[], requiredPermission: string): boolean {
  for (const role of roles) {
    const perms = ROLE_PERMISSIONS[role as RoleKey] ?? [];
    if (perms.includes("*") || perms.includes(requiredPermission)) {
      return true;
    }
    const [resource] = requiredPermission.split(":");
    if (resource && perms.includes(`${resource}:*`)) {
      return true;
    }
  }
  return false;
}

export function isStaffRole(roles: string[]): boolean {
  return roles.some((r) => STAFF_ROLES.includes(r as RoleKey));
}

export function formatINR(amount: number | string): string {
  const num = typeof amount === "string" ? Number.parseFloat(amount) : amount;
  if (!Number.isFinite(num)) return "₹0";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

/**
 * Computes Indian GST breakdown accurately using integer paise rounding.
 * Intra-state (seller state === buyer state): split equally into CGST + SGST.
 * Inter-state: full rate charged as IGST.
 */
export function calculateGST(params: {
  taxableAmount: number;
  gstRatePercent: number;
  sellerStateCode?: string;
  buyerStateCode: string;
}) {
  const sellerCode = params.sellerStateCode ?? STORE_INFO.stateCode;
  const isIntraState = sellerCode.trim() === params.buyerStateCode.trim();
  const taxablePaise = Math.round(params.taxableAmount * 100);
  const totalTaxPaise = Math.round((taxablePaise * params.gstRatePercent) / 100);

  if (isIntraState) {
    const cgstPaise = Math.floor(totalTaxPaise / 2);
    const sgstPaise = totalTaxPaise - cgstPaise;
    return {
      isIntraState: true,
      gstRate: params.gstRatePercent,
      taxableAmount: taxablePaise / 100,
      cgstRate: params.gstRatePercent / 2,
      sgstRate: params.gstRatePercent / 2,
      igstRate: 0,
      cgstAmount: cgstPaise / 100,
      sgstAmount: sgstPaise / 100,
      igstAmount: 0,
      totalTax: totalTaxPaise / 100,
      totalAmount: (taxablePaise + totalTaxPaise) / 100,
    };
  }

  return {
    isIntraState: false,
    gstRate: params.gstRatePercent,
    taxableAmount: taxablePaise / 100,
    cgstRate: 0,
    sgstRate: 0,
    igstRate: params.gstRatePercent,
    cgstAmount: 0,
    sgstAmount: 0,
    igstAmount: totalTaxPaise / 100,
    totalTax: totalTaxPaise / 100,
    totalAmount: (taxablePaise + totalTaxPaise) / 100,
  };
}

export function buildWhatsAppEnquiryUrl(params: {
  productName?: string;
  size?: string;
  color?: string;
  quantity?: number;
  orderNumber?: string;
  customMessage?: string;
}): string {
  let message = params.customMessage;
  if (!message) {
    if (params.productName) {
      const parts = [
        `Namaste ${STORE_INFO.name}! I would like to enquire about:`,
        `Product: ${params.productName}`,
      ];
      if (params.size) parts.push(`Size: ${params.size}`);
      if (params.color) parts.push(`Color: ${params.color}`);
      if (params.quantity) parts.push(`Quantity: ${params.quantity}`);
      parts.push("Please share availability and delivery details.");
      message = parts.join("\n");
    } else if (params.orderNumber) {
      message = `Namaste ${STORE_INFO.name}! I need help with my order: ${params.orderNumber}.`;
    } else {
      message = `Namaste ${STORE_INFO.name}! I would like to enquire about your clothing collection.`;
    }
  }
  return `https://wa.me/${STORE_INFO.whatsapp}?text=${encodeURIComponent(message)}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function calculateDiscountPercent(regularPrice: number, salePrice?: number | null): number {
  if (!salePrice || salePrice >= regularPrice || regularPrice <= 0) return 0;
  return Math.round(((regularPrice - salePrice) / regularPrice) * 100);
}
