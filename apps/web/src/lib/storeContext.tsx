"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch, getStoredToken, setStoredToken } from "./api";
import type { CartSummary, UserSession } from "./types";

interface StoreContextValue {
  user: UserSession | null;
  authLoading: boolean;
  lang: "en" | "hi";
  setLang: (lang: "en" | "hi") => void;
  cart: CartSummary;
  wishlistCount: number;
  login: (email: string, password: string) => Promise<UserSession>;
  register: (payload: { fullName: string; email: string; phone?: string; password: string }) => Promise<UserSession>;
  logout: () => Promise<void>;
  refreshCart: () => Promise<void>;
  refreshWishlist: () => Promise<void>;
  addToCart: (productId: string, variantId: string, quantity?: number) => Promise<void>;
  toast: string | null;
  showToast: (msg: string) => void;
}

const EMPTY_CART: CartSummary = {
  items: [],
  couponCode: null,
  subtotal: 0,
  discount: 0,
  taxableAmount: 0,
  cgst: 0,
  sgst: 0,
  igst: 0,
  totalTax: 0,
  shippingCharge: 0,
  grandTotal: 0,
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSession | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [lang, setLangState] = useState<"en" | "hi">("en");
  const [cart, setCart] = useState<CartSummary>(EMPTY_CART);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }, []);

  const setLang = useCallback((next: "en" | "hi") => {
    setLangState(next);
    if (typeof window !== "undefined") window.localStorage.setItem("ag_lang", next);
  }, []);

  const refreshCart = useCallback(async () => {
    if (!getStoredToken()) {
      setCart(EMPTY_CART);
      return;
    }
    try {
      const res = await apiFetch<{ cart: CartSummary }>("/cart");
      setCart(res.cart);
    } catch {
      setCart(EMPTY_CART);
    }
  }, []);

  const refreshWishlist = useCallback(async () => {
    if (!getStoredToken()) { setWishlistCount(0); return; }
    try {
      const res = await apiFetch<{ customer: { wishlist?: { items: unknown[] } } }>("/customers/me");
      setWishlistCount(res.customer?.wishlist?.items?.length ?? 0);
    } catch { setWishlistCount(0); }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem("ag_lang");
      if (saved === "hi" || saved === "en") setLangState(saved);
    }
    (async () => {
      if (!getStoredToken()) {
        setAuthLoading(false);
        return;
      }
      try {
        const res = await apiFetch<{ user: UserSession }>("/auth/me");
        setUser(res.user);
        await refreshCart();
        if (res.user.customerId) {
          await refreshWishlist();
        }
      } catch {
        setStoredToken(null);
        setUser(null);
      } finally {
        setAuthLoading(false);
      }
    })();
  }, [refreshCart, refreshWishlist]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiFetch<{ token: string; user: UserSession }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(res.token);
    setUser(res.user);
    if (res.user.customerId) {
      await refreshCart();
      await refreshWishlist();
    }
    showToast(`Welcome back, ${res.user.fullName}!`);
    return res.user;
  }, [refreshCart, refreshWishlist, showToast]);

  const register = useCallback(async (payload: { fullName: string; email: string; phone?: string; password: string }) => {
    const res = await apiFetch<{ token: string; user: UserSession }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    setStoredToken(res.token);
    setUser(res.user);
    await refreshCart();
    showToast("Account created! Welcome to Aakansha Garment's.");
    return res.user;
  }, [refreshCart, showToast]);

  const logout = useCallback(async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    setStoredToken(null);
    setUser(null);
    setCart(EMPTY_CART);
    setWishlistCount(0);
    showToast("Signed out successfully");
  }, [showToast]);

  const addToCart = useCallback(async (productId: string, variantId: string, quantity = 1) => {
    if (!user) {
      throw new Error("Please sign in to add items to your cart");
    }
    const res = await apiFetch<{ cart: CartSummary }>("/cart/items", {
      method: "POST",
      body: JSON.stringify({ productId, variantId, quantity }),
    });
    setCart(res.cart);
    showToast("Added to shopping bag");
  }, [user, showToast]);

  return (
    <StoreContext.Provider
      value={{ user, authLoading, lang, setLang, cart, wishlistCount, login, register, logout, refreshCart, refreshWishlist, addToCart, toast, showToast }}
    >
      {children}
      {toast && (
        <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-charcoal-900 px-5 py-2.5 text-sm font-medium text-cream-50 shadow-luxe">
          {toast}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
