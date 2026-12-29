"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  Boxes,
  Download,
  FileText,
  FolderTree,
  Globe,
  IndianRupee,
  LayoutDashboard,
  Package,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Tag,
  Trash2,
  Truck,
  Users,
} from "lucide-react";
import { formatINR, isStaffRole, ORDER_STATUSES } from "@aakansha/shared";
import { API_BASE, apiFetch, getStoredToken } from "@/lib/api";
import { useStore } from "@/lib/storeContext";
import type { CategoryItem, ProductItem } from "@/lib/types";

type AdminTab =
  | "overview"
  | "products"
  | "categories"
  | "orders"
  | "inventory"
  | "customers"
  | "coupons"
  | "reports"
  | "cms";

interface DashboardResponse {
  kpis: {
    totalSales: number;
    todaySales: number;
    monthlySales: number;
    totalOrders: number;
    pendingOrders: number;
    deliveredOrders: number;
    totalCustomers: number;
    totalProducts: number;
    lowStockProducts: number;
    outOfStockProducts: number;
    totalRevenue: number;
    discounts: number;
    refunds: number;
    estimatedProfit: number;
  };
  orderStatusDistribution: Array<{ status: string; count: number }>;
  dailyTrend: Array<{ label: string; sales: number; orders: number }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    grandTotal: string;
    status: string;
    createdAt: string;
  }>;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, authLoading, showToast } = useStore();
  const [tab, setTab] = useState<AdminTab>("overview");

  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [orders, setOrders] = useState<Array<{ id: string; orderNumber: string; customerName: string; customerPhone: string; grandTotal: string; status: string; paymentMethod: string; paymentStatus: string; createdAt: string; shipment?: { trackingNumber?: string | null } | null }>>([]);
  const [inventory, setInventory] = useState<Array<{ id: string; sku: string; size: string; color: string; stockQty: number; lowStockThreshold: number; product: { name: string } }>>([]);
  const [customers, setCustomers] = useState<Array<{ id: string; customerCode: string; totalOrders: number; totalSpent: string; user: { fullName: string; email: string; phone: string | null } }>>([]);
  const [coupons, setCoupons] = useState<Array<{ id: string; code: string; discountType: string; discountValue: string; minOrderValue: string; usedCount: number; isActive: boolean }>>([]);
  const [taxRates, setTaxRates] = useState<Array<{ id: string; name: string; hsnCode: string; ratePercent: string }>>([]);
  const [staff, setStaff] = useState<Array<{ id: string; fullName: string; email: string; roles: Array<{ role: { key: string } }> }>>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Quick Add Coupon form
  const [newCouponCode, setNewCouponCode] = useState("");
  const [newCouponValue, setNewCouponValue] = useState("10");
  const [newCouponType, setNewCouponType] = useState<"PERCENTAGE" | "FIXED">("PERCENTAGE");

  // Quick Add Category form
  const [newCatName, setNewCatName] = useState("");
  const [newCatSlug, setNewCatSlug] = useState("");

  const loadTabData = useCallback(async (target: AdminTab) => {
    setLoadError(null);
    try {
      if (target === "overview") {
        const res = await apiFetch<DashboardResponse>("/admin/dashboard");
        setDashboard(res);
      } else if (target === "products") {
        const res = await apiFetch<{ products: ProductItem[] }>("/admin/products");
        setProducts(res.products);
      } else if (target === "categories") {
        const res = await apiFetch<{ categories: CategoryItem[] }>("/admin/categories");
        setCategories(res.categories);
      } else if (target === "orders") {
        const res = await apiFetch<{ orders: typeof orders }>("/admin/orders");
        setOrders(res.orders);
      } else if (target === "inventory") {
        const res = await apiFetch<{ inventory: typeof inventory }>("/admin/inventory");
        setInventory(res.inventory);
      } else if (target === "customers") {
        const res = await apiFetch<{ customers: typeof customers }>("/admin/customers");
        setCustomers(res.customers);
      } else if (target === "coupons") {
        const res = await apiFetch<{ coupons: typeof coupons }>("/admin/coupons");
        setCoupons(res.coupons);
      } else if (target === "reports") {
        const res = await apiFetch<{ taxRates: typeof taxRates }>("/admin/tax-rates");
        setTaxRates(res.taxRates);
      } else if (target === "cms") {
        const res = await apiFetch<{ staff: typeof staff }>("/admin/staff");
        setStaff(res.staff);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load admin data");
    }
  }, []);

  useEffect(() => {
    if (!authLoading && (!user || !isStaffRole(user.roles))) {
      return;
    }
    if (user && isStaffRole(user.roles)) {
      loadTabData(tab);
    }
  }, [authLoading, user, tab, loadTabData]);

  const downloadAuthenticatedCsv = async (endpoint: string, filename: string) => {
    const token = getStoredToken();
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: "include",
    });
    if (!res.ok) {
      showToast("Failed to export CSV");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (authLoading) {
    return <div className="p-16 text-center text-sm text-charcoal-600">Checking permissions...</div>;
  }

  if (!user || !isStaffRole(user.roles)) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <ShieldCheck className="mx-auto h-12 w-12 text-burgundy-700" />
        <h1 className="mt-4 font-serif text-3xl font-bold text-burgundy-900">
          Authorized Staff Only
        </h1>
        <p className="mt-2 text-sm text-charcoal-600">
          Please sign in with an Admin or Staff account to access the Aakansha Garment&apos;s Store Management Dashboard.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/login" className="btn-primary">Staff Sign In</Link>
          <button type="button" onClick={() => router.push("/")} className="btn-outline">Back to Store</button>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "orders", label: "Orders", icon: ShoppingCart },
    { id: "products", label: "Products", icon: Package },
    { id: "categories", label: "Categories", icon: FolderTree },
    { id: "inventory", label: "Inventory", icon: Boxes },
    { id: "customers", label: "Customers", icon: Users },
    { id: "coupons", label: "Coupons", icon: Tag },
    { id: "reports", label: "Reports & GST", icon: BarChart3 },
    { id: "cms", label: "CMS & Staff", icon: Globe },
  ];

  const maxDailySales = Math.max(1, ...(dashboard?.dailyTrend.map((d) => d.sales) || [1]));

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cream-300 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-700">
            Store Management System
          </p>
          <h1 className="font-serif text-3xl font-bold text-burgundy-900">
            Admin Dashboard
          </h1>
          <p className="text-xs text-charcoal-600">
            Signed in as <strong>{user.fullName}</strong> ({user.roles.join(", ")})
          </p>
        </div>
        <Link href="/" className="btn-outline text-xs">
          View Live Storefront →
        </Link>
      </div>

      {/* Navigation Tabs */}
      <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-2">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
              tab === item.id
                ? "bg-burgundy-700 text-cream-50 shadow-card"
                : "border border-cream-300 bg-white text-charcoal-800 hover:border-burgundy-700"
            }`}
          >
            <item.icon className="h-3.5 w-3.5" />
            {item.label}
          </button>
        ))}
      </div>

      {loadError && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {loadError}
        </div>
      )}

      {/* TAB: OVERVIEW */}
      {tab === "overview" && dashboard && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {[
              { label: "Total Sales", value: formatINR(dashboard.kpis.totalSales) },
              { label: "Today's Sales", value: formatINR(dashboard.kpis.todaySales) },
              { label: "Monthly Sales", value: formatINR(dashboard.kpis.monthlySales) },
              { label: "Est. Profit", value: formatINR(dashboard.kpis.estimatedProfit) },
              { label: "Total Orders", value: dashboard.kpis.totalOrders },
              { label: "Pending Orders", value: dashboard.kpis.pendingOrders },
              { label: "Delivered", value: dashboard.kpis.deliveredOrders },
              { label: "Customers", value: dashboard.kpis.totalCustomers },
              { label: "Products", value: dashboard.kpis.totalProducts },
              { label: "Low Stock Alerts", value: dashboard.kpis.lowStockProducts },
            ].map((kpi) => (
              <div key={kpi.label} className="card-luxe p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-500">
                  {kpi.label}
                </p>
                <p className="mt-1 font-serif text-2xl font-bold text-burgundy-900">
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* 7-Day Sales Chart */}
            <div className="card-luxe p-6">
              <h2 className="font-serif text-xl font-bold text-burgundy-900">
                Daily Sales Trend (Last 7 Days)
              </h2>
              <div className="mt-6 flex h-48 items-end gap-3">
                {dashboard.dailyTrend.map((d) => (
                  <div key={d.label} className="flex flex-1 flex-col items-center gap-2">
                    <div className="flex h-36 w-full items-end rounded-lg bg-cream-100 p-1">
                      <div
                        className="w-full rounded-md bg-gradient-to-t from-burgundy-800 to-gold-500 transition-all"
                        style={{ height: `${Math.max(4, Math.round((d.sales / maxDailySales) * 100))}%` }}
                        title={`${d.label}: ${formatINR(d.sales)} (${d.orders} orders)`}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-charcoal-600">{d.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Order Status Distribution */}
            <div className="card-luxe p-6">
              <h2 className="font-serif text-xl font-bold text-burgundy-900">
                Recent Orders
              </h2>
              <div className="mt-4 divide-y divide-cream-200 text-sm">
                {dashboard.recentOrders.map((o) => (
                  <div key={o.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-semibold text-burgundy-900">{o.orderNumber}</p>
                      <p className="text-xs text-charcoal-500">{o.customerName}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-charcoal-900">{formatINR(o.grandTotal)}</p>
                      <span className="rounded-full bg-gold-100 px-2 py-0.5 text-[10px] font-bold text-burgundy-900">
                        {o.status}
                      </span>
                    </div>
                  </div>
                ))}
                {dashboard.recentOrders.length === 0 && (
                  <p className="py-6 text-center text-xs text-charcoal-500">No orders yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: PRODUCTS */}
      {tab === "products" && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-2xl font-bold text-burgundy-900">
              Products ({products.length})
            </h2>
            <button
              type="button"
              onClick={() => downloadAuthenticatedCsv("/admin/products/export/csv", "aakansha-products.csv")}
              className="btn-outline text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
          <div className="card-luxe overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-cream-200 bg-cream-100 text-xs uppercase text-charcoal-600">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">GST</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {products.map((p) => {
                  const totalStock = p.variants?.reduce((s, v) => s + v.stockQty, 0) ?? 0;
                  return (
                    <tr key={p.id} className="hover:bg-cream-50">
                      <td className="px-4 py-3 font-medium text-charcoal-900">{p.name}</td>
                      <td className="px-4 py-3 text-xs text-charcoal-600">{p.sku}</td>
                      <td className="px-4 py-3 text-xs">{p.category?.name || "-"}</td>
                      <td className="px-4 py-3 font-semibold text-burgundy-800">{formatINR(p.salePrice ?? p.regularPrice)}</td>
                      <td className="px-4 py-3 text-xs">{Number(p.gstRatePercent)}%</td>
                      <td className="px-4 py-3 text-xs font-semibold">{totalStock}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/admin/products/${p.id}`, { method: "DELETE" });
                            showToast("Product deleted");
                            loadTabData("products");
                          }}
                          className="rounded p-1 text-red-700 hover:bg-red-50"
                          aria-label="Delete product"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: CATEGORIES */}
      {tab === "categories" && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await apiFetch("/admin/categories", {
                  method: "POST",
                  body: JSON.stringify({ name: newCatName, slug: newCatSlug, isActive: true, displayOrder: 99 }),
                });
                setNewCatName("");
                setNewCatSlug("");
                showToast("Category added");
                loadTabData("categories");
              } catch (err) {
                showToast(err instanceof Error ? err.message : "Error adding category");
              }
            }}
            className="card-luxe flex flex-wrap gap-3 p-5"
          >
            <input
              type="text"
              required
              value={newCatName}
              onChange={(e) => {
                setNewCatName(e.target.value);
                setNewCatSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
              }}
              placeholder="New Category Name"
              className="input-luxe max-w-xs"
            />
            <input
              type="text"
              required
              value={newCatSlug}
              onChange={(e) => setNewCatSlug(e.target.value)}
              placeholder="slug-name"
              className="input-luxe max-w-xs"
            />
            <button type="submit" className="btn-primary text-xs">
              <Plus className="h-3.5 w-3.5" /> Add Category
            </button>
          </form>

          <div className="card-luxe overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-cream-200 bg-cream-100 text-xs uppercase text-charcoal-600">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Parent</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Products</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {categories.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-2.5 font-medium">{c.name}</td>
                    <td className="px-4 py-2.5 text-xs text-charcoal-500">{c.parent?.name || "Top-level"}</td>
                    <td className="px-4 py-2.5 text-xs text-charcoal-600">{c.slug}</td>
                    <td className="px-4 py-2.5 text-xs">{c._count?.products ?? 0}</td>
                    <td className="px-4 py-2.5 text-xs">{c.isActive ? "Active" : "Hidden"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: ORDERS */}
      {tab === "orders" && (
        <div className="mt-6 card-luxe overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-cream-200 bg-cream-100 text-xs uppercase text-charcoal-600">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Update Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-3 font-semibold text-burgundy-900">{o.orderNumber}</td>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-medium">{o.customerName}</div>
                    <div className="text-charcoal-500">{o.customerPhone}</div>
                  </td>
                  <td className="px-4 py-3 font-bold">{formatINR(o.grandTotal)}</td>
                  <td className="px-4 py-3 text-xs">{o.paymentMethod} ({o.paymentStatus})</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-gold-100 px-2.5 py-0.5 text-[11px] font-bold text-burgundy-900">
                      {o.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={o.status}
                      onChange={async (e) => {
                        await apiFetch(`/admin/orders/${o.id}/status`, {
                          method: "PATCH",
                          body: JSON.stringify({ status: e.target.value }),
                        });
                        showToast(`Order ${o.orderNumber} updated to ${e.target.value}`);
                        loadTabData("orders");
                      }}
                      className="rounded-lg border border-cream-300 bg-white px-2.5 py-1 text-xs"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB: INVENTORY */}
      {tab === "inventory" && (
        <div className="mt-6 card-luxe overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-cream-200 bg-cream-100 text-xs uppercase text-charcoal-600">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Variant SKU</th>
                <th className="px-4 py-3">Size / Color</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Quick Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {inventory.map((v) => (
                <tr key={v.id}>
                  <td className="px-4 py-3 font-medium">{v.product.name}</td>
                  <td className="px-4 py-3 text-xs text-charcoal-600">{v.sku}</td>
                  <td className="px-4 py-3 text-xs">{v.size} / {v.color}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${v.stockQty <= 0 ? "bg-red-100 text-red-800" : v.stockQty <= v.lowStockThreshold ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>
                      {v.stockQty}
                    </span>
                  </td>
                  <td className="px-4 py-3 space-x-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/admin/inventory/${v.id}`, {
                          method: "PATCH",
                          body: JSON.stringify({ adjustment: 5, reason: "Manual restock +5", type: "PURCHASE" }),
                        });
                        loadTabData("inventory");
                      }}
                      className="rounded border border-cream-300 px-2.5 py-1 text-xs font-semibold hover:bg-emerald-50"
                    >
                      +5 Restock
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/admin/inventory/${v.id}`, {
                          method: "PATCH",
                          body: JSON.stringify({ adjustment: -1, reason: "Manual adjustment -1", type: "ADJUSTMENT" }),
                        });
                        loadTabData("inventory");
                      }}
                      className="rounded border border-cream-300 px-2.5 py-1 text-xs font-semibold hover:bg-red-50"
                    >
                      -1
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB: CUSTOMERS */}
      {tab === "customers" && (
        <div className="mt-6 card-luxe overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-cream-200 bg-cream-100 text-xs uppercase text-charcoal-600">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Lifetime Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3">
                    <div className="font-medium">{c.user.fullName}</div>
                    <div className="text-xs text-charcoal-500">{c.user.email}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">{c.customerCode}</td>
                  <td className="px-4 py-3 text-xs">{c.user.phone || "-"}</td>
                  <td className="px-4 py-3 text-xs font-semibold">{c.totalOrders}</td>
                  <td className="px-4 py-3 font-bold text-burgundy-800">{formatINR(c.totalSpent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB: COUPONS */}
      {tab === "coupons" && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch("/admin/coupons", {
                method: "POST",
                body: JSON.stringify({
                  code: newCouponCode.toUpperCase(),
                  discountType: newCouponType,
                  discountValue: Number(newCouponValue),
                  minOrderValue: 0,
                  isActive: true,
                }),
              });
              setNewCouponCode("");
              showToast("Coupon created");
              loadTabData("coupons");
            }}
            className="card-luxe flex flex-wrap gap-3 p-5"
          >
            <input type="text" required value={newCouponCode} onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())} placeholder="CODE (e.g. DIWALI20)" className="input-luxe max-w-[200px] uppercase" />
            <select value={newCouponType} onChange={(e) => setNewCouponType(e.target.value as "PERCENTAGE" | "FIXED")} className="input-luxe max-w-[160px]">
              <option value="PERCENTAGE">Percentage (%)</option>
              <option value="FIXED">Fixed (₹)</option>
            </select>
            <input type="number" required min="1" value={newCouponValue} onChange={(e) => setNewCouponValue(e.target.value)} className="input-luxe max-w-[120px]" />
            <button type="submit" className="btn-primary text-xs"><Plus className="h-3.5 w-3.5" /> Add Coupon</button>
          </form>

          <div className="grid gap-4 sm:grid-cols-3">
            {coupons.map((c) => (
              <div key={c.id} className="card-luxe flex items-center justify-between p-5">
                <div>
                  <p className="font-serif text-xl font-bold text-burgundy-900">{c.code}</p>
                  <p className="text-xs text-charcoal-600">
                    {c.discountType === "PERCENTAGE" ? `${c.discountValue}% OFF` : `Flat ₹${c.discountValue} OFF`} • Used {c.usedCount}×
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/admin/coupons/${c.id}`, { method: "DELETE" });
                    loadTabData("coupons");
                  }}
                  className="text-red-700 hover:opacity-75"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: REPORTS & GST */}
      {tab === "reports" && (
        <div className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <button
              type="button"
              onClick={() => downloadAuthenticatedCsv("/admin/reports/sales?format=csv", "aakansha-sales-report.csv")}
              className="card-luxe flex items-center gap-4 p-6 text-left transition hover:shadow-luxe"
            >
              <IndianRupee className="h-8 w-8 text-burgundy-700" />
              <div>
                <p className="font-serif text-lg font-bold text-burgundy-900">Export Sales Report (CSV)</p>
                <p className="text-xs text-charcoal-600">Orders, revenue &amp; payment summary</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => downloadAuthenticatedCsv("/admin/reports/gst?format=csv", "aakansha-gst-report.csv")}
              className="card-luxe flex items-center gap-4 p-6 text-left transition hover:shadow-luxe"
            >
              <FileText className="h-8 w-8 text-gold-600" />
              <div>
                <p className="font-serif text-lg font-bold text-burgundy-900">Export GST Report (CSV)</p>
                <p className="text-xs text-charcoal-600">CGST, SGST, IGST &amp; Place of Supply</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => downloadAuthenticatedCsv("/admin/products/export/csv", "aakansha-inventory.csv")}
              className="card-luxe flex items-center gap-4 p-6 text-left transition hover:shadow-luxe"
            >
              <Truck className="h-8 w-8 text-burgundy-700" />
              <div>
                <p className="font-serif text-lg font-bold text-burgundy-900">Export Catalogue CSV</p>
                <p className="text-xs text-charcoal-600">HSN codes, pricing &amp; stock levels</p>
              </div>
            </button>
          </div>

          <div className="card-luxe p-6">
            <h3 className="font-serif text-xl font-bold text-burgundy-900">Configured GST Tax Slabs</h3>
            <div className="mt-4 divide-y divide-cream-200 text-sm">
              {taxRates.map((t) => (
                <div key={t.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-medium">{t.name}</p>
                    <p className="text-xs text-charcoal-500">HSN: {t.hsnCode}</p>
                  </div>
                  <span className="font-bold text-burgundy-800">{Number(t.ratePercent)}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: CMS & STAFF */}
      {tab === "cms" && (
        <div className="mt-6 space-y-6">
          <div className="card-luxe p-6">
            <h3 className="font-serif text-xl font-bold text-burgundy-900">Staff &amp; Role-Based Access</h3>
            <div className="mt-4 divide-y divide-cream-200 text-sm">
              {staff.map((s) => (
                <div key={s.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-semibold">{s.fullName}</p>
                    <p className="text-xs text-charcoal-500">{s.email}</p>
                  </div>
                  <div className="flex gap-1.5">
                    {s.roles.map((r) => (
                      <span key={r.role.key} className="rounded-full bg-gold-100 px-3 py-1 text-xs font-bold text-burgundy-900">
                        {r.role.key}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
