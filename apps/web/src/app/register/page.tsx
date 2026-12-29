"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useStore } from "@/lib/storeContext";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useStore();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await register({ fullName, email, phone: phone || undefined, password });
      router.push("/account");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="card-luxe p-8">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.2em] text-gold-700">
          Join Our Family
        </p>
        <h1 className="mt-1 text-center font-serif text-3xl font-bold text-burgundy-900">
          Create Account
        </h1>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Full Name"
            className="input-luxe"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email Address"
            className="input-luxe"
          />
          <input
            type="tel"
            pattern="[6-9][0-9]{9}"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
            placeholder="10-digit Mobile Number (optional)"
            className="input-luxe"
          />
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 8 characters)"
            className="input-luxe"
          />
          {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? "Creating Account..." : "Create Account"}
          </button>
        </form>
        <p className="mt-6 text-center text-xs text-charcoal-600">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-burgundy-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
