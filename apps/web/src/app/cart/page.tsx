"use client";

import Link from "next/link";
import { useState } from "react";
import { Minus, Plus, ShoppingBag, Tag, Trash2 } from "lucide-react";
import { formatINR } from "@aakansha/shared";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/lib/storeContext";

export default function CartPage() {
  const { user, cart, refreshCart, showToast } = useStore();
  const [couponInput, setCouponInput] = useState("");
  const [busy, setBusy] = useState(false);

  const updateQty = async (itemId: string, quantity: number) => {
    setBusy(true);
    try {
      await apiFetch(`/cart/items/${itemId}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity }),
      });
      await refreshCart();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not update quantity");
    } finally {
      setBusy(false);
    }
  };

  const removeItem = async (itemId: string) => {
    setBusy(true);
    try {
      await apiFetch(`/cart/items/${itemId}`, { method: "DELETE" });
      await refreshCart();
      showToast("Item removed from bag");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Error removing item");
    } finally {
      setBusy(false);
    }
  };

  const applyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ message: string }>("/cart/coupon", {
        method: "POST",
        body: JSON.stringify({ code: couponInput.trim().toUpperCase() }),
      });
      await refreshCart();
      showToast(res.message);
      setCouponInput("");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Invalid coupon code");
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShoppingBag className="mx-auto h-12 w-12 text-burgundy-700/60" />
        <h1 className="mt-4 font-serif text-3xl font-bold text-burgundy-900">Your Shopping Bag</h1>
        <p className="mt-2 text-sm text-charcoal-600">
          Sign in to access your persistent shopping bag, coupons, and saved addresses.
        </p>
        <Link href="/login" className="btn-primary mt-6">
          Sign In to Continue
        </Link>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShoppingBag className="mx-auto h-12 w-12 text-burgundy-700/60" />
        <h1 className="mt-4 font-serif text-3xl font-bold text-burgundy-900">Your Bag is Empty</h1>
        <p className="mt-2 text-sm text-charcoal-600">
          Discover silk sarees, kurta sets, formal wear, and kidswear crafted for every occasion.
        </p>
        <Link href="/shop" className="btn-primary mt-6">
          Explore Collection
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-serif text-3xl font-bold text-burgundy-900 sm:text-4xl">
        Shopping Bag ({cart.items.reduce((s, i) => s + i.quantity, 0)} items)
      </h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          {cart.items.map((item) => (
            <div key={item.id} className="card-luxe flex gap-4 p-4 sm:p-5">
              <img
                src={item.product.imageUrl || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=300&q=80"}
                alt={item.product.name}
                className="h-28 w-22 shrink-0 rounded-xl object-cover sm:h-32 sm:w-24"
              />
              <div className="flex flex-1 flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link href={`/product/${item.product.slug}`} className="font-serif text-lg font-bold text-burgundy-900 hover:underline">
                      {item.product.name}
                    </Link>
                    <p className="mt-0.5 text-xs text-charcoal-600">
                      Size: <strong>{item.variant.size}</strong> • Color: <strong>{item.variant.color}</strong>
                    </p>
                    <p className="text-[11px] text-charcoal-500">
                      HSN {item.product.hsnCode} • GST {item.product.gstRatePercent}%
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => removeItem(item.id)}
                    aria-label="Remove item"
                    className="rounded-full p-1.5 text-charcoal-500 hover:bg-burgundy-50 hover:text-burgundy-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <div className="flex items-center rounded-full border border-cream-300 bg-cream-50">
                    <button
                      type="button"
                      disabled={busy || item.quantity <= 1}
                      onClick={() => updateQty(item.id, item.quantity - 1)}
                      className="p-2 text-charcoal-800 disabled:opacity-40"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-7 text-center text-xs font-bold">{item.quantity}</span>
                    <button
                      type="button"
                      disabled={busy || item.quantity >= item.availableStock}
                      onClick={() => updateQty(item.id, item.quantity + 1)}
                      className="p-2 text-charcoal-800 disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="text-base font-bold text-burgundy-800">
                    {formatINR(item.lineSubtotal)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className="card-luxe h-fit space-y-5 p-6">
          <h2 className="font-serif text-2xl font-bold text-burgundy-900">Order Summary</h2>

          <form onSubmit={applyCoupon} className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal-500" />
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="WELCOME10 / FESTIVE200"
                className="input-luxe py-2 pl-9 text-xs uppercase"
              />
            </div>
            <button type="submit" disabled={busy} className="btn-outline px-4 py-2 text-xs">
              Apply
            </button>
          </form>

          <div className="space-y-2.5 border-t border-cream-200 pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-charcoal-600">Subtotal</span>
              <span className="font-medium">{formatINR(cart.subtotal)}</span>
            </div>
            {cart.discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Coupon Discount ({cart.couponCode})</span>
                <span>-{formatINR(cart.discount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-charcoal-600">Estimated GST (CGST+SGST / IGST)</span>
              <span>{formatINR(cart.totalTax)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-charcoal-600">Shipping</span>
              <span>{cart.shippingCharge === 0 ? "FREE" : formatINR(cart.shippingCharge)}</span>
            </div>
            <div className="flex justify-between border-t border-cream-300 pt-3 text-lg font-bold text-burgundy-900">
              <span>Grand Total</span>
              <span>{formatINR(cart.grandTotal)}</span>
            </div>
          </div>

          <Link href="/checkout" className="btn-primary w-full">
            Proceed to Checkout →
          </Link>
        </aside>
      </div>
    </div>
  );
}
