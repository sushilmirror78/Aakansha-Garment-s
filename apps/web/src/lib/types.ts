export interface ProductImage {
  id?: string;
  url: string;
  altText?: string | null;
  isPrimary?: boolean;
}

export interface ProductVariant {
  id: string;
  sku: string;
  size: string;
  color: string;
  colorHex?: string | null;
  stockQty: number;
  reservedQty?: number;
  priceOverride?: string | number | null;
  salePriceOverride?: string | number | null;
}

export interface CategoryItem {
  id: string;
  name: string;
  nameHi?: string | null;
  slug: string;
  gender?: string | null;
  imageUrl?: string | null;
  displayOrder?: number;
  isActive?: boolean;
  children?: CategoryItem[];
  parent?: { name: string } | null;
  _count?: { products: number; children: number };
}

export interface ProductItem {
  id: string;
  name: string;
  nameHi?: string | null;
  slug: string;
  sku: string;
  shortDescription?: string | null;
  description: string;
  gender: "MEN" | "WOMEN" | "KIDS" | "UNISEX";
  regularPrice: string | number;
  salePrice?: string | number | null;
  hsnCode: string;
  gstRatePercent: string | number;
  fabric?: string | null;
  material?: string | null;
  fitType?: string | null;
  careInstructions?: string | null;
  avgRating?: string | number;
  reviewCount?: number;
  isFeatured?: boolean;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  isTrending?: boolean;
  status?: string;
  collectionTags?: string[];
  category?: CategoryItem;
  brand?: { id: string; name: string; slug: string } | null;
  images: ProductImage[];
  variants: ProductVariant[];
  reviews?: Array<{
    id: string;
    rating: number;
    title: string;
    comment: string;
    isVerifiedPurchase: boolean;
    createdAt: string;
    customer?: { user?: { fullName: string } };
  }>;
}

export interface CartSummary {
  items: Array<{
    id: string;
    productId: string;
    variantId: string;
    quantity: number;
    unitPrice: number;
    lineSubtotal: number;
    availableStock: number;
    product: {
      id: string;
      name: string;
      slug: string;
      sku: string;
      hsnCode: string;
      gstRatePercent: number;
      imageUrl: string | null;
    };
    variant: {
      id: string;
      sku: string;
      size: string;
      color: string;
      colorHex?: string | null;
      stockQty: number;
    };
  }>;
  couponCode: string | null;
  subtotal: number;
  discount: number;
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalTax: number;
  shippingCharge: number;
  grandTotal: number;
}

export interface UserSession {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  preferredLanguage: string;
  roles: string[];
  customerId: string | null;
}

export interface BannerItem {
  id: string;
  title: string;
  titleHi?: string | null;
  subtitle?: string | null;
  imageUrl: string;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  placement?: string;
}
