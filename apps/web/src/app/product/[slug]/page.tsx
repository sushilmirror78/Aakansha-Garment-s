"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from "lucide-react";
import {
  buildWhatsAppEnquiryUrl,
  calculateDiscountPercent,
  formatINR,
} from "@aakansha/shared";
import { ProductCard } from "@/components/ProductCard";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/lib/storeContext";
import type { ProductItem } from "@/lib/types";

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { user, addToCart, showToast } = useStore();

  const [product, setProduct] = useState<ProductItem | null>(null);
  const [related, setRelated] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [qty, setQty] = useState(1);
  const [pincode, setPincode] = useState("");
  const [pinMsg, setPinMsg] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");

  useEffect(() => {
    setLoading(true);
    apiFetch<{ product: ProductItem; related: ProductItem[] }>(`/products/${slug}`)
      .then((res) => {
        setProduct(res.product);
        setRelated(res.related);
        const first = res.product.variants.find((v) => v.stockQty > 0) || res.product.variants[0];
        if (first) setSelectedVariantId(first.id);
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-charcoal-600">
        Loading product details...
      </div>
    );
  }
  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl font-bold text-burgundy-900">Product Not Found</h1>
        <Link href="/shop" className="btn-primary mt-6">
          Back to Shop
        </Link>
      </div>
    );
  }

  const selectedVariant = product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const regular = Number(selectedVariant?.priceOverride ?? product.regularPrice);
  const sale = selectedVariant?.salePriceOverride ?? (product.salePrice ? Number(product.salePrice) : null);
  const discount = calculateDiscountPercent(regular, sale ? Number(sale) : null);
  const images = product.images?.length
    ? product.images
    : [{ url: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=80", altText: product.name }];

  const handleAddToCart = async (buyNow = false) => {
    if (!selectedVariant) return;
    setAdding(true);
    try {
      await addToCart(product.id, selectedVariant.id, qty);
      if (buyNow) router.push("/checkout");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Please sign in first");
      if (!user) router.push("/login");
    } finally {
      setAdding(false);
    }
  };

  const handleWishlist = async () => {
    if (!user) {
      router.push("/login");
      return;
    }
    try {
      const res = await apiFetch<{ message: string }>(`/customers/me/wishlist/${product.id}`, { method: "POST" });
      showToast(res.message);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Wishlist error");
    }
  };

  const handlePinCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ message: string; estimatedDays: string }>(`/pincode/${pincode}`);
      setPinMsg(`${res.message} (${res.estimatedDays})`);
    } catch (err) {
      setPinMsg(err instanceof Error ? err.message : "Invalid PIN code");
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(`/products/${product.id}/reviews`, {
        method: "POST",
        body: JSON.stringify({ rating: reviewRating, title: reviewTitle, comment: reviewComment }),
      });
      showToast("Thank you for your review!");
      setReviewTitle("");
      setReviewComment("");
      const refreshed = await apiFetch<{ product: ProductItem; related: ProductItem[] }>(`/products/${slug}`);
      setProduct(refreshed.product);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Sign in to submit a review");
    }
  };

  const whatsappUrl = buildWhatsAppEnquiryUrl({
    productName: product.name,
    size: selectedVariant?.size,
    color: selectedVariant?.color,
    quantity: qty,
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    description: product.description,
    image: images.map((i) => i.url),
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: sale ?? regular,
      availability: (selectedVariant?.stockQty ?? 0) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Breadcrumb */}
      <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs text-charcoal-500">
        <Link href="/" className="hover:text-burgundy-700">Home</Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-burgundy-700">Shop</Link>
        {product.category && (
          <>
            <span>/</span>
            <Link href={`/shop?category=${product.category.slug}`} className="hover:text-burgundy-700">
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="font-medium text-charcoal-800">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Image Gallery */}
        <div className="space-y-4">
          <div className="overflow-hidden rounded-3xl border border-cream-300 bg-white shadow-card">
            <img
              src={images[activeImg]?.url}
              alt={product.name}
              className="aspect-[3/4] w-full object-cover"
            />
          </div>
          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {images.map((img, i) => (
                <button
                  key={img.url + i}
                  type="button"
                  onClick={() => setActiveImg(i)}
                  className={`h-24 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    i === activeImg ? "border-burgundy-700" : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">
              <span>{product.brand?.name || "Aakansha Garment's"}</span>
              <span>•</span>
              <span>SKU: {selectedVariant?.sku || product.sku}</span>
            </div>
            <h1 className="mt-2 font-serif text-3xl font-bold text-burgundy-900 sm:text-4xl">
              {product.name}
            </h1>
            {Number(product.avgRating) > 0 && (
              <div className="mt-2 flex items-center gap-1.5 text-sm text-charcoal-700">
                <Star className="h-4 w-4 fill-gold-500 text-gold-500" />
                <span className="font-semibold">{Number(product.avgRating).toFixed(1)}</span>
                <span className="text-charcoal-500">({product.reviewCount} reviews)</span>
              </div>
            )}
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-bold text-burgundy-800">{formatINR(sale ?? regular)}</span>
            {sale && Number(sale) < regular && (
              <>
                <span className="text-lg text-charcoal-500 line-through">{formatINR(regular)}</span>
                <span className="rounded-full bg-burgundy-100 px-3 py-0.5 text-xs font-bold text-burgundy-800">
                  {discount}% OFF
                </span>
              </>
            )}
            <span className="text-xs text-charcoal-500">+ {Number(product.gstRatePercent)}% GST (HSN {product.hsnCode})</span>
          </div>

          <p className="text-sm leading-relaxed text-charcoal-700">{product.description}</p>

          {/* Variant Selector */}
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-600">
              Select Size &amp; Color
            </p>
            <div className="flex flex-wrap gap-2.5">
              {product.variants.map((v) => {
                const active = v.id === selectedVariant?.id;
                const out = v.stockQty <= 0;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={out}
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      active
                        ? "border-burgundy-700 bg-burgundy-700 text-white"
                        : out
                          ? "cursor-not-allowed border-cream-200 bg-cream-100 text-charcoal-500 line-through"
                          : "border-cream-300 bg-white text-charcoal-800 hover:border-burgundy-700"
                    }`}
                  >
                    {v.colorHex && (
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-white/60"
                        style={{ backgroundColor: v.colorHex }}
                      />
                    )}
                    <span>{v.size} — {v.color}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs font-medium text-emerald-700">
              {selectedVariant && selectedVariant.stockQty > 0
                ? `${selectedVariant.stockQty} in stock — ready to dispatch`
                : "Currently out of stock"}
            </p>
          </div>

          {/* Quantity & Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="flex items-center rounded-full border border-cream-300 bg-white">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="p-2.5 text-charcoal-800 hover:text-burgundy-700"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center text-sm font-semibold">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(selectedVariant?.stockQty || 10, q + 1))}
                className="p-2.5 text-charcoal-800 hover:text-burgundy-700"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={adding || !selectedVariant || selectedVariant.stockQty <= 0}
              onClick={() => handleAddToCart(false)}
              className="btn-primary flex-1"
            >
              <ShoppingBag className="h-4 w-4" />
              {adding ? "Adding..." : "Add to Bag"}
            </button>

            <button
              type="button"
              onClick={handleWishlist}
              aria-label="Add to Wishlist"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-cream-300 bg-white text-charcoal-700 transition hover:border-burgundy-700 hover:text-burgundy-700"
            >
              <Heart className="h-5 w-5" />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={!selectedVariant || selectedVariant.stockQty <= 0}
              onClick={() => handleAddToCart(true)}
              className="btn-gold w-full"
            >
              Buy Now
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-[#25D366] bg-[#25D366]/10 px-5 py-3 text-sm font-semibold text-[#128C4A] transition hover:bg-[#25D366] hover:text-white"
            >
              <MessageCircle className="h-4 w-4" />
              Enquire on WhatsApp
            </a>
          </div>

          {/* PIN Check */}
          <form onSubmit={handlePinCheck} className="card-luxe p-4">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-charcoal-700">
              <Truck className="h-4 w-4 text-burgundy-700" />
              Check Delivery Availability
            </p>
            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                placeholder="Enter 6-digit PIN (e.g. 494441)"
                className="input-luxe flex-1 py-2 text-xs"
              />
              <button type="submit" className="btn-outline px-4 py-2 text-xs">
                Check
              </button>
            </div>
            {pinMsg && (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                {pinMsg}
              </p>
            )}
          </form>

          {/* Garment Specs */}
          <div className="card-luxe grid grid-cols-2 gap-4 p-5 text-xs">
            {product.fabric && <div><span className="text-charcoal-500">Fabric:</span> <strong className="block text-charcoal-900">{product.fabric}</strong></div>}
            {product.material && <div><span className="text-charcoal-500">Material:</span> <strong className="block text-charcoal-900">{product.material}</strong></div>}
            {product.fitType && <div><span className="text-charcoal-500">Fit Type:</span> <strong className="block text-charcoal-900">{product.fitType}</strong></div>}
            {product.careInstructions && <div><span className="text-charcoal-500">Care:</span> <strong className="block text-charcoal-900">{product.careInstructions}</strong></div>}
            <div className="col-span-2 flex items-center gap-2 border-t border-cream-200 pt-3 text-charcoal-700">
              <ShieldCheck className="h-4 w-4 text-gold-600" />
              GST invoice included with every order. 7-day easy exchange policy.
            </div>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="mt-16 grid gap-8 lg:grid-cols-3">
        <div className="card-luxe p-6">
          <h2 className="font-serif text-2xl font-bold text-burgundy-900">Write a Review</h2>
          <form onSubmit={handleReviewSubmit} className="mt-4 space-y-3">
            <div>
              <label className="text-xs font-semibold text-charcoal-600">Rating</label>
              <div className="mt-1 flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" onClick={() => setReviewRating(n)}>
                    <Star className={`h-5 w-5 ${n <= reviewRating ? "fill-gold-500 text-gold-500" : "text-cream-400"}`} />
                  </button>
                ))}
              </div>
            </div>
            <input
              type="text"
              required
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              placeholder="Headline (e.g. Gorgeous silk quality)"
              className="input-luxe"
            />
            <textarea
              required
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share your experience with fabric, fit & delivery..."
              className="input-luxe"
            />
            <button type="submit" className="btn-primary w-full">
              Submit Review
            </button>
          </form>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <h2 className="font-serif text-2xl font-bold text-burgundy-900">
            Customer Reviews ({product.reviews?.length || 0})
          </h2>
          {product.reviews?.length ? (
            product.reviews.map((r) => (
              <div key={r.id} className="card-luxe p-5">
                <div className="flex items-center justify-between">
                  <div className="flex gap-0.5 text-gold-500">
                    {Array.from({ length: r.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-gold-500" />
                    ))}
                  </div>
                  <span className="text-xs text-charcoal-500">
                    {new Date(r.createdAt).toLocaleDateString("en-IN")}
                  </span>
                </div>
                <h4 className="mt-2 font-semibold text-charcoal-900">{r.title}</h4>
                <p className="mt-1 text-sm text-charcoal-700">{r.comment}</p>
                <p className="mt-2 text-xs text-burgundy-700">
                  — {r.customer?.user?.fullName || "Verified Buyer"}
                </p>
              </div>
            ))
          ) : (
            <p className="card-luxe p-6 text-sm text-charcoal-600">
              No reviews yet. Be the first to review this garment!
            </p>
          )}
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="font-serif text-3xl font-bold text-burgundy-900">You May Also Like</h2>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
