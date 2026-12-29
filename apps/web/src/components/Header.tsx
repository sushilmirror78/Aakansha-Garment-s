"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Globe,
  Heart,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { isStaffRole, STORE_INFO } from "@aakansha/shared";
import { useStore } from "@/lib/storeContext";

export function Header() {
  const router = useRouter();
  const { user, lang, setLang, cart, wishlistCount } = useStore();
  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  const cartCount = cart.items.reduce((sum, i) => sum + i.quantity, 0);
  const canAccessAdmin = user ? isStaffRole(user.roles) : false;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) {
      router.push(`/shop?q=${encodeURIComponent(search.trim())}`);
      setMobileOpen(false);
    }
  };

  const navLinks = [
    { href: "/shop", label: lang === "hi" ? "सभी कपड़े" : "Shop All" },
    { href: "/shop?gender=WOMEN", label: lang === "hi" ? "महिलाएं" : "Women", groups: [{ title: "Ethnic Wear", items: [["Sarees", "womens-sarees"], ["Kurtis", "womens-kurtis"], ["Kurta Sets", "womens-kurta-sets"], ["Lehengas", "womens-lehengas"]] }, { title: "Western Wear", items: [["Dresses", "womens-western-dresses"], ["Tops", "womens-tops"], ["Jeans & Bottoms", "womens-jeans"], ["Nightwear", "womens-nightwear"]] }] },
    { href: "/shop?gender=MEN", label: lang === "hi" ? "पुरुष" : "Men", groups: [{ title: "Clothing", items: [["Shirts", "mens-shirts"], ["T-Shirts & Polos", "mens-t-shirts"], ["Jeans", "mens-jeans"], ["Trousers", "mens-trousers"], ["Kurtas & Ethnic", "mens-kurta"]] }, { title: "More Styles", items: [["Jackets & Sweaters", "mens-winter-wear"], ["Activewear", "mens-sportswear"], ["Innerwear", "mens-innerwear"]] }] },
    { href: "/shop?gender=KIDS", label: lang === "hi" ? "बच्चे" : "Kids", groups: [{ title: "Shop Kids", items: [["Boys Clothing", "boys-clothing"], ["Girls Clothing", "girls-clothing"], ["Baby Wear", "baby-boy-clothing"], ["Kids Ethnic Wear", "kids-ethnic-wear"]] }] },
    { href: "/shop?newArrival=true", label: lang === "hi" ? "नया कलेक्शन" : "New Arrivals" },
    { href: "/shop?bestSeller=true", label: lang === "hi" ? "बेस्टसेलर" : "Best Sellers" },
    { href: "/shop?maxPrice=499", label: lang === "hi" ? "बजट डील्स" : "Under ₹499" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-cream-300/80 bg-cream-50/95 backdrop-blur-md">
      {/* Announcement Bar */}
      <div className="announcement-bar px-4 py-1.5 text-center text-[11px] font-semibold tracking-wide text-cream-100 sm:text-xs">
        {lang === "hi"
          ? "पूरे भारत में डिलीवरी • ₹999+ पर मुफ्त शिपिंग • कोड WELCOME10 से 10% छूट पाएं"
          : "Pan-India Delivery • Free Shipping above ₹999 • Use code WELCOME10 for 10% OFF"}
        <span className="ml-2 hidden text-gold-300 sm:inline">• {STORE_INFO.city}, CG</span>
      </div>

      {/* Main Header */}
      <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-4 py-2.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle Menu"
            className="rounded-full p-2 text-charcoal-800 hover:bg-cream-200 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link href="/" className="brand-lockup group flex flex-col">
            <span className="font-serif text-xl font-bold tracking-tight text-burgundy-800 sm:text-2xl">
              {lang === "hi" ? STORE_INFO.nameHi : STORE_INFO.name}
            </span>
            <span className="text-[10px] font-medium tracking-wide text-charcoal-600">
              Wear Your Style...
            </span>
          </Link>
        </div>

        {/* Search bar (Desktop) */}
        <form onSubmit={handleSearch} className="header-search hidden max-w-2xl flex-1 md:flex">
          <div className="relative w-full">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-500" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                lang === "hi"
                  ? "साड़ी, कुर्ता, शर्ट, जींस खोजें..."
                  : "Search sarees, kurtas, shirts, jeans, kids..."
              }
              className="w-full rounded-lg border border-cream-300 bg-white py-2.5 pl-10 pr-12 text-sm text-charcoal-900 placeholder:text-charcoal-500/75 focus:border-burgundy-700 focus:outline-none focus:ring-2 focus:ring-burgundy-700/15"
            />
          </div>
        </form>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={() => setLang(lang === "en" ? "hi" : "en")}
            className="hidden items-center gap-1 rounded-full border border-cream-300 px-3 py-1.5 text-xs font-semibold text-charcoal-800 transition hover:border-burgundy-700 sm:inline-flex"
            title="Switch Language"
          >
            <Globe className="h-3.5 w-3.5 text-burgundy-700" />
            {lang === "en" ? "हिन्दी" : "EN"}
          </button>

          {canAccessAdmin && (
            <Link
              href="/admin"
              className="hidden items-center gap-1 rounded-full bg-gold-100 px-3 py-1.5 text-xs font-semibold text-burgundy-900 transition hover:bg-gold-200 sm:inline-flex"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin
            </Link>
          )}

          <Link
            href={user ? "/account" : "/login"}
            className="flex items-center gap-1.5 rounded-full p-2 text-charcoal-800 transition hover:bg-cream-200"
            aria-label="Account"
          >
            <User className="h-5 w-5" />
            <span className="hidden text-xs font-semibold lg:inline">
              {user ? user.fullName.split(" ")[0] : lang === "hi" ? "लॉगिन" : "Account"}
            </span>
          </Link>

          <Link
            href="/account?tab=wishlist"
            className="relative rounded-full p-2 text-charcoal-800 transition hover:bg-cream-200"
            aria-label="Wishlist"
          >
            <Heart className="h-5 w-5" />
            {wishlistCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gold-500 px-1 text-[10px] font-bold text-charcoal-900">
                {wishlistCount}
              </span>
            )}
          </Link>

          <Link
            href="/cart"
            className="relative flex items-center gap-1.5 rounded-full bg-burgundy-700 px-3.5 py-2 text-xs font-semibold text-cream-50 transition hover:bg-burgundy-800"
            aria-label="Shopping Bag"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">{lang === "hi" ? "बैग" : "Bag"}</span>
            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-gold-400 px-1 text-[11px] font-bold text-charcoal-900">
              {cartCount}
            </span>
          </Link>
        </div>
      </div>

      {/* Category Nav (Desktop) */}
      <nav className="main-nav hidden border-t border-cream-200/90 lg:block">
        <div className="mx-auto flex max-w-[1500px] items-center justify-start gap-2 px-6 py-1.5 text-sm font-semibold">
          {navLinks.map((item) => (
            <div key={item.href} className="nav-item">
              <Link href={item.href} className="relative rounded-md px-4 py-2 transition hover:text-burgundy-700">{item.label}</Link>
              {item.groups && <div className="nav-mega">{item.groups.map(group => <div key={group.title}><b>{group.title}</b>{group.items.map(([label,slug])=><Link key={slug} href={`/shop?category=${slug}`}>{label}</Link>)}</div>)}</div>}
            </div>
          ))}
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-cream-200 bg-white px-4 pb-5 pt-3 lg:hidden">
          <form onSubmit={handleSearch} className="mb-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-500" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search sarees, kurtis, shirts, jeans..."
                className="input-luxe rounded-full pl-10"
              />
            </div>
          </form>
          <div className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <div key={item.href}>
                <Link href={item.href} onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2.5 text-sm font-medium text-charcoal-800 hover:bg-cream-100 hover:text-burgundy-700">{item.label}</Link>
                {item.groups && <div className="grid grid-cols-2 gap-x-2 border-l border-cream-300 ml-4 mb-2 pl-2">{item.groups.flatMap(group=>group.items).map(([label,slug])=><Link key={slug} href={`/shop?category=${slug}`} onClick={()=>setMobileOpen(false)} className="rounded-lg px-2 py-1.5 text-xs text-charcoal-600 hover:bg-cream-100 hover:text-burgundy-700">{label}</Link>)}</div>}
              </div>
            ))}
            {canAccessAdmin && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-gold-100 px-3 py-2.5 text-sm font-semibold text-burgundy-900"
              >
                Admin Dashboard
              </Link>
            )}
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "hi" : "en")}
              className="mt-2 flex items-center justify-center gap-2 rounded-xl border border-cream-300 py-2 text-xs font-semibold text-charcoal-800"
            >
              <Globe className="h-4 w-4 text-burgundy-700" />
              Switch to {lang === "en" ? "हिन्दी (Hindi)" : "English"}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
