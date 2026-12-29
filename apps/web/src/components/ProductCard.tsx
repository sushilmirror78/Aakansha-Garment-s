"use client";

import Link from "next/link";
import { Heart, ShoppingBag, Star } from "lucide-react";
import { calculateDiscountPercent, formatINR } from "@aakansha/shared";
import type { ProductItem } from "@/lib/types";
import { useStore } from "@/lib/storeContext";
import { apiFetch } from "@/lib/api";
import { useRouter } from "next/navigation";

export function ProductCard({ product }: { product: ProductItem }) {
  const router = useRouter();
  const { lang, user, addToCart, refreshWishlist, showToast } = useStore();
  const regular = Number(product.regularPrice);
  const sale = product.salePrice ? Number(product.salePrice) : null;
  const discount = calculateDiscountPercent(regular, sale);
  const imageUrl =
    product.images?.[0]?.url ||
    "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80";
  const firstInStock = product.variants?.find((v) => v.stockQty > 0);

  const handleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) { router.push("/login"); return; }
    try {
      const res = await apiFetch<{ message: string }>(`/customers/me/wishlist/${product.id}`, { method: "POST" });
      await refreshWishlist();
      showToast(res.message);
    } catch (err) { showToast(err instanceof Error ? err.message : "Could not update wishlist"); }
  };

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!firstInStock) return;
    try {
      await addToCart(product.id, firstInStock.id, 1);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Sign in to add items");
    }
  };

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-cream-300/70 bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-luxe">
      <Link href={`/product/${product.slug}`} className="flex min-h-0 flex-1 flex-col">
      <div className="relative aspect-[3/4] overflow-hidden bg-cream-200">
        <img
          src={imageUrl}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {discount > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-burgundy-700 px-2.5 py-1 text-[11px] font-bold text-cream-50">
            {discount}% OFF
          </span>
        )}
        {product.isNewArrival && discount === 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-gold-500 px-2.5 py-1 text-[11px] font-bold text-charcoal-900">
            NEW
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-wider text-charcoal-500">
          <span>{product.brand?.name || product.gender}</span>
          {Number(product.avgRating) > 0 && (
            <span className="inline-flex items-center gap-0.5 font-semibold text-gold-700">
              <Star className="h-3 w-3 fill-gold-500 text-gold-500" />
              {Number(product.avgRating).toFixed(1)}
            </span>
          )}
        </div>
        <h3 className="mt-1.5 line-clamp-2 font-sans text-sm font-semibold text-charcoal-900 group-hover:text-burgundy-800">
          {lang === "hi" && product.nameHi ? product.nameHi : product.name}
        </h3>
        <div className="mt-auto flex items-baseline gap-2 pt-3">
          <span className="text-base font-bold text-burgundy-800">
            {formatINR(sale ?? regular)}
          </span>
          {sale && sale < regular && (
            <span className="text-xs text-charcoal-500 line-through">
              {formatINR(regular)}
            </span>
          )}
        </div>
        {product.variants && product.variants.length > 0 && (
          <div className="mt-2 flex items-center gap-1.5">
            {product.variants.slice(0, 4).map((v) => (
              <span
                key={v.id}
                title={`${v.color} (${v.size})`}
                className="h-3 w-3 rounded-full border border-cream-300"
                style={{ backgroundColor: v.colorHex || "#6D1A2B" }}
              />
            ))}
            {product.variants.length > 4 && (
              <span className="text-[10px] text-charcoal-500">+{product.variants.length - 4}</span>
            )}
          </div>
        )}
      </div>
      </Link>
      <button type="button" onClick={handleQuickAdd} aria-label="Quick add to bag" disabled={!firstInStock} className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-burgundy-800 opacity-100 shadow-card transition-all duration-300 hover:bg-burgundy-700 hover:text-white disabled:opacity-40 sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100"><ShoppingBag className="h-4 w-4" /></button>
      <button type="button" onClick={handleWishlist} aria-label="Add to wishlist" className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-charcoal-700 backdrop-blur-sm transition hover:text-burgundy-700"><Heart className="h-4 w-4" /></button>
    </article>
  );
}
