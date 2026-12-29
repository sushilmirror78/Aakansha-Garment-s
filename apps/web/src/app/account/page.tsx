"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Heart, LogOut, MapPin, Package, User } from "lucide-react";
import { formatINR, ORDER_STATUS_LABELS, type OrderStatus } from "@aakansha/shared";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/lib/storeContext";
import type { ProductItem } from "@/lib/types";

interface OrderSummary {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  grandTotal: string;
  paymentMethod: string;
  paymentStatus: string;
  createdAt: string;
  invoice?: { invoiceNumber: string } | null;
}

export default function AccountPage() {
  const router = useRouter();
  const { user, authLoading, logout, showToast } = useStore();
  const [tab, setTab] = useState<"profile" | "orders" | "wishlist" | "addresses">(() => {
    if (typeof window === "undefined") return "orders";
    const requested = new URLSearchParams(window.location.search).get("tab");
    return requested === "wishlist" || requested === "profile" || requested === "addresses" ? requested : "orders";
  });
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [wishlist, setWishlist] = useState<Array<{ id: string; product: ProductItem }>>([]);
  const [addresses, setAddresses] = useState<Array<{ id: string; fullName: string; phone: string; addressLine1: string; city: string; state: string; pincode: string }>>([]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!user?.customerId) return;
    apiFetch<{ orders: OrderSummary[] }>("/customers/me/orders")
      .then((res) => setOrders(res.orders))
      .catch(() => {});
    apiFetch<{
      customer: {
        wishlist?: { items: Array<{ id: string; product: ProductItem }> };
        addresses: Array<{ id: string; fullName: string; phone: string; addressLine1: string; city: string; state: string; pincode: string }>;
      };
    }>("/customers/me")
      .then((res) => {
        setWishlist(res.customer.wishlist?.items || []);
        setAddresses(res.customer.addresses || []);
      })
      .catch(() => {});
  }, [user]);

  if (authLoading || !user) {
    return <div className="p-16 text-center text-sm text-charcoal-600">Loading account...</div>;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cream-300 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-700">My Account</p>
          <h1 className="font-serif text-3xl font-bold text-burgundy-900">
            Namaste, {user.fullName}
          </h1>
          <p className="text-sm text-charcoal-600">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await logout();
            router.push("/");
          }}
          className="btn-outline"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {[
          { id: "orders", label: "My Orders", icon: Package },
          { id: "wishlist", label: "Wishlist", icon: Heart },
          { id: "addresses", label: "Saved Addresses", icon: MapPin },
          { id: "profile", label: "Profile", icon: User },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
              tab === t.id ? "bg-burgundy-700 text-white" : "border border-cream-300 bg-white text-charcoal-800"
            }`}
          >
            <t.icon className="h-3.5 w-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {tab === "orders" && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="card-luxe p-10 text-center">
                <p className="text-sm text-charcoal-600">You haven&apos;t placed any orders yet.</p>
                <Link href="/shop" className="btn-primary mt-4">Start Shopping</Link>
              </div>
            ) : (
              orders.map((o) => (
                <div key={o.id} className="card-luxe flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <p className="font-serif text-lg font-bold text-burgundy-900">{o.orderNumber}</p>
                    <p className="text-xs text-charcoal-500">
                      {new Date(o.createdAt).toLocaleDateString("en-IN")} • {o.paymentMethod}
                      {o.invoice ? ` • Invoice: ${o.invoice.invoiceNumber}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="rounded-full bg-gold-100 px-3 py-1 text-xs font-bold text-burgundy-900">
                      {ORDER_STATUS_LABELS[o.status]?.en || o.status}
                    </span>
                    <span className="text-base font-bold text-burgundy-800">{formatINR(o.grandTotal)}</span>
                    {o.status === "DELIVERED" && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await apiFetch(`/orders/${o.id}/return`, {
                              method: "POST",
                              body: JSON.stringify({ reason: "Size/fit exchange requested via account dashboard" }),
                            });
                            showToast("Return request submitted");
                          } catch (err) {
                            showToast(err instanceof Error ? err.message : "Could not request return");
                          }
                        }}
                        className="text-xs font-semibold text-burgundy-700 hover:underline"
                      >
                        Request Return
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "wishlist" && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {wishlist.length === 0 ? (
              <p className="col-span-full card-luxe p-8 text-center text-sm text-charcoal-600">
                Your wishlist is empty.
              </p>
            ) : (
              wishlist.map((w) => (
                <Link key={w.id} href={`/product/${w.product.slug}`} className="card-luxe overflow-hidden">
                  <img
                    src={w.product.images?.[0]?.url || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=500&q=80"}
                    alt={w.product.name}
                    className="aspect-[3/4] w-full object-cover"
                  />
                  <div className="p-3">
                    <p className="truncate text-sm font-semibold text-burgundy-900">{w.product.name}</p>
                    <p className="text-xs font-bold text-charcoal-700">{formatINR(w.product.salePrice ?? w.product.regularPrice)}</p>
                  </div>
                </Link>
              ))
            )}
          </div>
        )}

        {tab === "addresses" && (
          <div className="grid gap-4 sm:grid-cols-2">
            {addresses.length === 0 ? (
              <p className="col-span-full card-luxe p-8 text-center text-sm text-charcoal-600">
                No saved addresses yet. Addresses added at checkout will appear here.
              </p>
            ) : (
              addresses.map((a) => (
                <div key={a.id} className="card-luxe p-5 text-sm">
                  <p className="font-semibold text-burgundy-900">{a.fullName}</p>
                  <p className="mt-1 text-charcoal-700">{a.addressLine1}</p>
                  <p className="text-charcoal-700">{a.city}, {a.state} - {a.pincode}</p>
                  <p className="mt-1 text-xs text-charcoal-500">Phone: {a.phone}</p>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "profile" && (
          <div className="card-luxe max-w-lg space-y-2 p-6 text-sm">
            <p><span className="text-charcoal-500">Full Name:</span> <strong>{user.fullName}</strong></p>
            <p><span className="text-charcoal-500">Email:</span> <strong>{user.email}</strong></p>
            <p><span className="text-charcoal-500">Phone:</span> <strong>{user.phone || "Not set"}</strong></p>
            <p><span className="text-charcoal-500">Roles:</span> <strong>{user.roles.join(", ")}</strong></p>
          </div>
        )}
      </div>
    </div>
  );
}
