"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { isStaffRole } from "@aakansha/shared";
import { useStore } from "@/lib/storeContext";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const user = await login(email, password);
      if (isStaffRole(user.roles)) router.push("/admin");
      else router.push("/account");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid email or password");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="card-luxe p-8">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.2em] text-gold-700">
          Welcome Back
        </p>
        <h1 className="mt-1 text-center font-serif text-3xl font-bold text-burgundy-900">
          Sign In
        </h1>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="text-xs font-semibold text-charcoal-700">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-luxe mt-1"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-charcoal-700">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-luxe mt-1"
              placeholder="••••••••"
            />
          </div>
          {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? "Signing in..." : "Sign In"}
          </button>
        </form>
        <p className="mt-6 text-center text-xs text-charcoal-600">
          New to Aakansha Garment&apos;s?{" "}
          <Link href="/register" className="font-semibold text-burgundy-700 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
