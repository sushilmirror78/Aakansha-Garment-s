"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, Lock, ShieldCheck } from "lucide-react";
import { formatINR, INDIAN_STATES } from "@aakansha/shared";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/lib/storeContext";

export default function CheckoutPage() {
  const router = useRouter();
  const { user, cart, refreshCart, showToast } = useStore();
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<{ orderNumber: string; grandTotal: string } | null>(null);

  const [fullName, setFullName] = useState(user?.fullName || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [addressLine1, setAddressLine1] = useState("");
  const [city, setCity] = useState("Geedam");
  const [stateCode, setStateCode] = useState("22");
  const [pincode, setPincode] = useState("494441");
  const [shippingMethod, setShippingMethod] = useState<"STANDARD" | "EXPRESS" | "STORE_PICKUP">("STANDARD");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "RAZORPAY">("COD");
  const [note, setNote] = useState("");

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl font-bold text-burgundy-900">Sign In to Checkout</h1>
        <Link href="/login" className="btn-primary mt-6">
          Go to Login
        </Link>
      </div>
    );
  }

  if (placedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-600" />
        <h1 className="mt-4 font-serif text-4xl font-bold text-burgundy-900">Order Placed!</h1>
        <p className="mt-2 text-sm text-charcoal-600">
          Thank you for shopping with Aakansha Garment&apos;s. Your order{" "}
          <strong className="text-burgundy-800">{placedOrder.orderNumber}</strong> for{" "}
          <strong>{formatINR(placedOrder.grandTotal)}</strong> has been recorded with a GST invoice.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/account?tab=orders" className="btn-primary">
            View My Orders
          </Link>
          <Link href="/shop" className="btn-outline">
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const selectedState = INDIAN_STATES.find((s) => s.code === stateCode);
      const res = await apiFetch<{ order: { id: string; orderNumber: string; grandTotal: string } }>("/orders", {
        method: "POST",
        body: JSON.stringify({
          shippingMethod,
          paymentMethod,
          customerNote: note,
          shippingAddress: {
            fullName: fullName || user.fullName,
            phone,
            addressLine1,
            city,
            state: selectedState?.name || "Chhattisgarh",
            stateCode,
            pincode,
            label: "Home",
            isDefault: false,
          },
        }),
      });

      if (paymentMethod === "RAZORPAY") {
        // Attempt server-side Razorpay order creation; never fake payment success!
        try {
          await apiFetch("/payments/create-order", {
            method: "POST",
            body: JSON.stringify({ orderId: res.order.id }),
          });
          showToast("Razorpay order created — complete payment verification in live mode.");
        } catch (err) {
          showToast(
            err instanceof Error
              ? err.message
              : "Online payment gateway credentials not configured. Order saved as Pending."
          );
        }
      }

      await refreshCart();
      setPlacedOrder({ orderNumber: res.order.orderNumber, grandTotal: res.order.grandTotal });
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Checkout failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between border-b border-cream-300 pb-4">
        <h1 className="font-serif text-3xl font-bold text-burgundy-900 sm:text-4xl">
          Secure Checkout
        </h1>
        <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
          <Lock className="h-3.5 w-3.5" />
          SSL &amp; GST Compliant
        </span>
      </div>

      <form onSubmit={handleCheckout} className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <div className="card-luxe p-6">
            <h2 className="font-serif text-xl font-bold text-burgundy-900">1. Delivery Address</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className="input-luxe"
              />
              <input
                type="tel"
                required
                pattern="[6-9][0-9]{9}"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                placeholder="10-digit Mobile Number"
                className="input-luxe"
              />
              <input
                type="text"
                required
                value={addressLine1}
                onChange={(e) => setAddressLine1(e.target.value)}
                placeholder="House / Street / Market Address"
                className="input-luxe sm:col-span-2"
              />
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City / Town"
                className="input-luxe"
              />
              <select
                value={stateCode}
                onChange={(e) => setStateCode(e.target.value)}
                className="input-luxe"
              >
                {INDIAN_STATES.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                pattern="[1-9][0-9]{5}"
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="6-digit PIN Code"
                className="input-luxe"
              />
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Delivery note (optional)"
                className="input-luxe"
              />
            </div>
          </div>

          <div className="card-luxe p-6">
            <h2 className="font-serif text-xl font-bold text-burgundy-900">2. Shipping Method</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                { id: "STANDARD", title: "Standard Delivery", sub: "4–7 days • Free ₹999+" },
                { id: "EXPRESS", title: "Express Priority", sub: "2–3 days • ₹149" },
                { id: "STORE_PICKUP", title: "Store Pickup", sub: "Geedam • FREE" },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setShippingMethod(m.id as typeof shippingMethod)}
                  className={`rounded-xl border p-3.5 text-left transition ${
                    shippingMethod === m.id
                      ? "border-burgundy-700 bg-burgundy-50"
                      : "border-cream-300 bg-white hover:border-burgundy-400"
                  }`}
                >
                  <p className="text-sm font-semibold text-burgundy-900">{m.title}</p>
                  <p className="text-xs text-charcoal-600">{m.sub}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="card-luxe p-6">
            <h2 className="font-serif text-xl font-bold text-burgundy-900">3. Payment Method</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMethod("COD")}
                className={`rounded-xl border p-4 text-left transition ${
                  paymentMethod === "COD"
                    ? "border-burgundy-700 bg-burgundy-50"
                    : "border-cream-300 bg-white"
                }`}
              >
                <p className="text-sm font-semibold text-burgundy-900">Cash on Delivery (COD)</p>
                <p className="text-xs text-charcoal-600">Pay comfortably when your order arrives.</p>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("RAZORPAY")}
                className={`rounded-xl border p-4 text-left transition ${
                  paymentMethod === "RAZORPAY"
                    ? "border-burgundy-700 bg-burgundy-50"
                    : "border-cream-300 bg-white"
                }`}
              >
                <p className="text-sm font-semibold text-burgundy-900">UPI / Cards / NetBanking</p>
                <p className="text-xs text-charcoal-600">Verified server-side via Razorpay.</p>
              </button>
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-charcoal-600">
              <ShieldCheck className="h-4 w-4 text-gold-600" />
              Online payments are never marked paid without server-side HMAC signature verification.
            </p>
          </div>
        </div>

        <aside className="card-luxe h-fit space-y-4 p-6">
          <h2 className="font-serif text-2xl font-bold text-burgundy-900">Order Summary</h2>
          <div className="max-h-60 space-y-2 overflow-y-auto text-xs">
            {cart.items.map((item) => (
              <div key={item.id} className="flex justify-between gap-2">
                <span className="text-charcoal-700">
                  {item.product.name} ({item.variant.size}) × {item.quantity}
                </span>
                <span className="font-semibold">{formatINR(item.lineSubtotal)}</span>
              </div>
            ))}
          </div>
          <div className="space-y-2 border-t border-cream-200 pt-3 text-sm">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(cart.subtotal)}</span></div>
            {cart.discount > 0 && (
              <div className="flex justify-between text-emerald-700"><span>Discount</span><span>-{formatINR(cart.discount)}</span></div>
            )}
            <div className="flex justify-between">
              <span>{stateCode === "22" ? "CGST + SGST (Intra-state)" : "IGST (Inter-state)"}</span>
              <span>{formatINR(cart.totalTax)}</span>
            </div>
            <div className="flex justify-between">
              <span>Shipping</span>
              <span>{shippingMethod === "STORE_PICKUP" ? "FREE" : cart.shippingCharge === 0 ? "FREE" : formatINR(cart.shippingCharge)}</span>
            </div>
            <div className="flex justify-between border-t border-cream-300 pt-3 text-lg font-bold text-burgundy-900">
              <span>Total Payable</span>
              <span>{formatINR(cart.grandTotal)}</span>
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting || cart.items.length === 0}
            className="btn-primary w-full"
          >
            {submitting ? "Placing Order..." : "Confirm & Place Order"}
          </button>
          <button
            type="button"
            onClick={() => router.push("/cart")}
            className="w-full text-center text-xs font-semibold text-burgundy-700 hover:underline"
          >
            ← Back to Bag
          </button>
        </aside>
      </form>
    </div>
  );
}
