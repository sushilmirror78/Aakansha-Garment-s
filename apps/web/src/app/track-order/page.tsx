"use client";

import { useState } from "react";
import { PackageCheck, Search, Truck } from "lucide-react";
import { formatINR, ORDER_STATUS_LABELS, type OrderStatus } from "@aakansha/shared";
import { apiFetch } from "@/lib/api";

interface TrackingData {
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: string;
  grandTotal: string;
  createdAt: string;
  statusHistory: Array<{ id: string; status: OrderStatus; note: string; createdAt: string }>;
  shipment?: { courierName?: string; trackingNumber?: string; status?: string } | null;
}

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [contact, setContact] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<TrackingData | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const res = await apiFetch<{ tracking: TrackingData }>(
        `/orders/track/${encodeURIComponent(orderNumber.trim())}?contact=${encodeURIComponent(contact.trim())}`
      );
      setData(res.tracking);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not find order");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-700">
          Pan-India Shipment Status
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-burgundy-900 sm:text-4xl">
          Track Your Order
        </h1>
      </div>

      <form onSubmit={handleTrack} className="card-luxe mt-8 space-y-4 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
            placeholder="Order Number (e.g. AG-261229-1234)"
            className="input-luxe uppercase"
          />
          <input
            type="text"
            required
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="Registered Phone or Email"
            className="input-luxe"
          />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full">
          <Search className="h-4 w-4" />
          {loading ? "Searching..." : "Track Order"}
        </button>
        {error && <p className="text-center text-sm text-red-700">{error}</p>}
      </form>

      {data && (
        <div className="card-luxe mt-8 space-y-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cream-200 pb-4">
            <div>
              <p className="text-xs text-charcoal-500">Order Number</p>
              <p className="font-serif text-2xl font-bold text-burgundy-900">{data.orderNumber}</p>
            </div>
            <div className="text-right">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-100 px-3 py-1 text-xs font-bold text-burgundy-900">
                <PackageCheck className="h-3.5 w-3.5" />
                {ORDER_STATUS_LABELS[data.status]?.en || data.status}
              </span>
              <p className="mt-1 text-sm font-semibold text-charcoal-800">{formatINR(data.grandTotal)}</p>
            </div>
          </div>

          {data.shipment?.trackingNumber && (
            <div className="flex items-center gap-3 rounded-xl bg-cream-100 p-4 text-sm">
              <Truck className="h-5 w-5 text-burgundy-700" />
              <span>
                Courier: <strong>{data.shipment.courierName}</strong> • Tracking ID:{" "}
                <strong>{data.shipment.trackingNumber}</strong>
              </span>
            </div>
          )}

          <div className="space-y-3">
            <h3 className="font-serif text-lg font-bold text-burgundy-900">Status Timeline</h3>
            {data.statusHistory.map((ev) => (
              <div key={ev.id} className="flex items-start justify-between border-l-2 border-gold-500 pl-4 text-sm">
                <div>
                  <p className="font-semibold text-charcoal-900">{ORDER_STATUS_LABELS[ev.status]?.en || ev.status}</p>
                  <p className="text-xs text-charcoal-600">{ev.note}</p>
                </div>
                <span className="text-xs text-charcoal-500">
                  {new Date(ev.createdAt).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
