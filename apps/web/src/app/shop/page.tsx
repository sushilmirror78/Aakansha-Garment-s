"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Filter, Grid, List, Search, SlidersHorizontal } from "lucide-react";
import { formatINR } from "@aakansha/shared";
import { ProductCard } from "@/components/ProductCard";
import { apiFetch } from "@/lib/api";
import type { CategoryItem, ProductItem } from "@/lib/types";

function ShopContent() {
  const router = useRouter();
  const params = useSearchParams();

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [brands, setBrands] = useState<Array<{ id: string; name: string; slug: string }>>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [showFilters, setShowFilters] = useState(false);

  const q = params.get("q") || "";
  const gender = params.get("gender") || "";
  const category = params.get("category") || "";
  const brand = params.get("brand") || "";
  const size = params.get("size") || "";
  const color = params.get("color") || "";
  const minPrice = params.get("minPrice") || "";
  const maxPrice = params.get("maxPrice") || "";
  const sort = params.get("sort") || "newest";
  const page = Number(params.get("page") || "1");
  const inStock = params.get("inStock") === "true";
  const collection = params.get("collection") || "";
  const bestSeller = params.get("bestSeller") === "true";
  const newArrival = params.get("newArrival") === "true";
  const trending = params.get("trending") === "true";

  useEffect(() => {
    apiFetch<{ categories: CategoryItem[] }>("/categories")
      .then((res) => setCategories(res.categories))
      .catch(() => {});
    apiFetch<{ brands: Array<{ id: string; name: string; slug: string }> }>("/brands")
      .then((res) => setBrands(res.brands))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (q) qs.set("q", q);
    if (gender) qs.set("gender", gender);
    if (category) qs.set("category", category);
    if (brand) qs.set("brand", brand);
    if (size) qs.set("size", size);
    if (color) qs.set("color", color);
    if (minPrice) qs.set("minPrice", minPrice);
    if (maxPrice) qs.set("maxPrice", maxPrice);
    if (collection) qs.set("collection", collection);
    if (bestSeller) qs.set("bestSeller", "true");
    if (newArrival) qs.set("newArrival", "true");
    if (trending) qs.set("trending", "true");
    if (inStock) qs.set("inStock", "true");
    qs.set("sort", sort);
    qs.set("page", String(page));
    qs.set("limit", "12");

    apiFetch<{
      items: ProductItem[];
      pagination: { total: number; totalPages: number };
    }>(`/products?${qs.toString()}`)
      .then((res) => {
        setProducts(res.items);
        setTotal(res.pagination.total);
        setTotalPages(res.pagination.totalPages);
      })
      .catch(() => {
        setProducts([]);
        setTotal(0);
      })
      .finally(() => setLoading(false));
  }, [q, gender, category, brand, size, color, minPrice, maxPrice, sort, page, inStock, collection, bestSeller, newArrival, trending]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    router.push(`/shop?${next.toString()}`);
  };

  const clearFilters = () => router.push("/shop");

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <nav className="mb-4 flex gap-2 text-xs text-charcoal-500"><Link href="/">Home</Link><span>/</span><span className="font-semibold text-burgundy-800">Clothing</span>{gender && <><span>/</span><span>{gender[0] + gender.slice(1).toLowerCase()}</span></>}</nav>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-cream-300 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-700">
            Aakansha Garment&apos;s Fashion Store
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-burgundy-900 sm:text-4xl">
            {gender ? `${gender.charAt(0) + gender.slice(1).toLowerCase()} Collection` : category ? category.replace(/-/g, " ").toUpperCase() : "All Clothing"}
          </h1>
          <p className="mt-1 text-sm text-charcoal-600">{total} products found</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            className="inline-flex items-center gap-2 rounded-full border border-cream-300 bg-white px-4 py-2 text-xs font-semibold lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
          </button>

          <select
            value={sort}
            onChange={(e) => updateParam("sort", e.target.value)}
            className="rounded-full border border-cream-300 bg-white px-4 py-2 text-xs font-semibold text-charcoal-800 focus:border-burgundy-700 focus:outline-none"
          >
            <option value="newest">Sort: Recommended</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="popular">Most Popular</option>
            <option value="rating">Highest Rated</option>
          </select>

          <div className="hidden overflow-hidden rounded-full border border-cream-300 bg-white sm:flex">
            <button
              type="button"
              onClick={() => setView("grid")}
              className={`p-2 ${view === "grid" ? "bg-burgundy-700 text-white" : "text-charcoal-700"}`}
              aria-label="Grid View"
            >
              <Grid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              className={`p-2 ${view === "list" ? "bg-burgundy-700 text-white" : "text-charcoal-700"}`}
              aria-label="List View"
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[260px_1fr]">
        {/* Filters Sidebar */}
        <aside className={`${showFilters ? "block" : "hidden"} space-y-6 lg:block`}>
          <div className="card-luxe p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-burgundy-900">
                <Filter className="h-4 w-4" />
                Filters
              </h2>
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-burgundy-700 hover:underline"
              >
                Reset
              </button>
            </div>

            {/* Search */}
            <div className="mt-4">
              <label className="text-xs font-semibold uppercase tracking-wider text-charcoal-600">
                Search
              </label>
              <div className="relative mt-1.5">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal-500" />
                <input
                  type="text"
                  defaultValue={q}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") updateParam("q", (e.target as HTMLInputElement).value);
                  }}
                  placeholder="Press Enter..."
                  className="input-luxe py-2 pl-9 text-xs"
                />
              </div>
            </div>

            {/* Gender */}
            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-600">
                Gender
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {["", "MEN", "WOMEN", "KIDS", "UNISEX"].map((g) => (
                  <button
                    key={g || "ALL"}
                    type="button"
                    onClick={() => updateParam("gender", g)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      gender === g
                        ? "bg-burgundy-700 text-white"
                        : "border border-cream-300 bg-cream-50 text-charcoal-800 hover:border-burgundy-700"
                    }`}
                  >
                    {g || "All"}
                  </button>
                ))}
              </div>
            </div>

            {/* Size */}
            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-600">
                Size
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {["S", "M", "L", "XL", "Free Size", "30", "32", "34"].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => updateParam("size", size === sz ? "" : sz)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      size === sz
                        ? "border-burgundy-700 bg-burgundy-700 text-white"
                        : "border-cream-300 bg-white text-charcoal-800 hover:border-burgundy-700"
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 border-t border-cream-200 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-600">Price Range</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className="text-[10px] text-charcoal-500">Min ₹<input aria-label="Minimum price" type="number" min="0" value={minPrice} onChange={e=>updateParam("minPrice",e.target.value)} className="input-luxe mt-1 py-2 text-xs" placeholder="0" /></label>
                <label className="text-[10px] text-charcoal-500">Max ₹<input aria-label="Maximum price" type="number" min="0" value={maxPrice} onChange={e=>updateParam("maxPrice",e.target.value)} className="input-luxe mt-1 py-2 text-xs" placeholder="5000" /></label>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">{[["Under ₹499","0","499"],["₹500–₹999","500","999"],["₹1,000+","1000",""]].map(([label,min,max])=><button key={label} type="button" onClick={()=>{const next=new URLSearchParams(params.toString()); next.set("minPrice",min); if(max)next.set("maxPrice",max);else next.delete("maxPrice");next.delete("page");router.push(`/shop?${next.toString()}`)}} className="rounded-full border border-cream-300 px-2 py-1 text-[10px] hover:border-burgundy-700">{label}</button>)}</div>
            </div>

            <div className="mt-5">
              <label className="text-xs font-semibold uppercase tracking-wider text-charcoal-600" htmlFor="shop-color">Color</label>
              <select id="shop-color" value={color} onChange={e=>updateParam("color",e.target.value)} className="input-luxe mt-2 py-2 text-xs">
                <option value="">Any color</option>{["Black","Blue","White","Red","Pink","Green","Yellow","Beige"].map(c=><option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-600">Shop By Style</p>
              <div className="mt-2 flex flex-wrap gap-2">{[["Ethnic Wear","womens-sarees"],["Western Wear","womens-dresses"],["Casual Wear","mens-tshirts"],["Festive","festival-collection"]].map(([label,value])=><button key={value} type="button" onClick={()=>updateParam(value==="festival-collection"?"collection":"category",value)} className="rounded-full border border-cream-300 px-2.5 py-1 text-[10px] hover:border-burgundy-700 hover:text-burgundy-800">{label}</button>)}</div>
            </div>

            {/* Categories */}
            {categories.length > 0 && (
              <div className="mt-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-600">
                  Categories
                </p>
                <div className="mt-2 max-h-64 space-y-1 overflow-y-auto pr-1 text-sm">
                  {categories.map((cat) => (
                    <div key={cat.id}>
                      <button
                        type="button"
                        onClick={() => updateParam("category", cat.slug)}
                        className={`w-full rounded-lg px-2 py-1 text-left font-medium transition ${
                          category === cat.slug
                            ? "bg-burgundy-50 text-burgundy-800"
                            : "text-charcoal-800 hover:bg-cream-100"
                        }`}
                      >
                        {cat.name}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {brands.length > 0 && <div className="mt-5"><label className="text-xs font-semibold uppercase tracking-wider text-charcoal-600" htmlFor="shop-brand">Brand</label><select id="shop-brand" value={brand} onChange={e=>updateParam("brand",e.target.value)} className="input-luxe mt-2 py-2 text-xs"><option value="">All brands</option>{brands.map(b=><option key={b.id} value={b.slug}>{b.name}</option>)}</select></div>}

            {/* Availability */}
            <label className="mt-5 flex items-center gap-2 text-xs font-medium text-charcoal-800">
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => updateParam("inStock", e.target.checked ? "true" : "")}
                className="rounded border-cream-400 text-burgundy-700 focus:ring-burgundy-700"
              />
              In Stock Only
            </label>
          </div>
        </aside>

        {/* Product Results */}
        <div>
          {loading ? (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="aspect-[3/4] animate-pulse rounded-2xl bg-cream-200" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="card-luxe p-12 text-center">
              <h3 className="font-serif text-2xl font-bold text-burgundy-900">
                No products matched your filters
              </h3>
              <p className="mt-2 text-sm text-charcoal-600">
                Try clearing filters or make sure the API server and PostgreSQL seed data are running.
              </p>
              <button type="button" onClick={clearFilters} className="btn-primary mt-5">
                Clear All Filters
              </button>
            </div>
          ) : view === "grid" ? (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {products.map((p) => (
                <Link
                  key={p.id}
                  href={`/product/${p.slug}`}
                  className="card-luxe flex gap-4 p-4 transition hover:shadow-luxe sm:gap-6"
                >
                  <img
                    src={p.images?.[0]?.url || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=400&q=80"}
                    alt={p.name}
                    className="h-32 w-24 shrink-0 rounded-xl object-cover sm:h-40 sm:w-32"
                  />
                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <p className="text-xs uppercase tracking-wider text-gold-700">{p.gender}</p>
                      <h3 className="font-serif text-xl font-bold text-burgundy-900">{p.name}</h3>
                      <p className="mt-1 line-clamp-2 text-sm text-charcoal-600">{p.shortDescription || p.description}</p>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-lg font-bold text-burgundy-800">
                        {formatINR(p.salePrice ?? p.regularPrice)}
                      </span>
                      {p.salePrice && (
                        <span className="text-xs text-charcoal-500 line-through">
                          {formatINR(p.regularPrice)}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => updateParam("page", String(p))}
                  className={`h-9 w-9 rounded-full text-xs font-semibold transition ${
                    p === page
                      ? "bg-burgundy-700 text-white"
                      : "border border-cream-300 bg-white text-charcoal-800 hover:border-burgundy-700"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-sm text-charcoal-600">Loading shop...</div>}>
      <ShopContent />
    </Suspense>
  );
}
