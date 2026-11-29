"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/admin/session").then((res) => {
      if (res.ok) router.replace("/admin/products");
    });
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error || "Invalid PIN. Please try again.");
        return;
      }
      router.push("/admin/products");
      router.refresh();
    } catch {
      setError(
        "Unable to reach the server. Check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 bg-[var(--bg)]">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm border border-[var(--color-line)] bg-white p-8 shadow-sm"
      >
        <p className="font-serif text-3xl tracking-[0.12em] text-[var(--color-charcoal)] text-center font-medium">
          NAADE
        </p>
        <p className="mt-1.5 text-[11px] uppercase tracking-[0.2em] text-[var(--color-charcoal)]/60 text-center font-medium">
          Admin Access
        </p>

        <div className="mt-8 flex flex-col gap-4">
          <label className="flex flex-col gap-2">
            <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--color-charcoal)]/80">
              Security PIN
            </span>
            <div className="relative">
              <input
                type={showPin ? "text" : "password"}
                required
                autoFocus
                placeholder="Enter PIN"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="w-full border border-[var(--color-charcoal)]/25 px-3.5 py-3 text-base tracking-[0.2em] outline-none focus:border-[var(--color-charcoal)] pr-14 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPin(!showPin)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[var(--color-charcoal)]/60 hover:text-[var(--color-charcoal)] uppercase tracking-wider"
              >
                {showPin ? "Hide" : "Show"}
              </button>
            </div>
          </label>
        </div>

        {error ? (
          <p className="mt-4 text-xs tracking-wide text-[var(--color-maroon)] font-medium text-center">{error}</p>
        ) : null}

        <button
          type="submit"
          disabled={loading || !pin.trim()}
          className="mt-6 w-full bg-[#2a1a12] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] !text-[#ffffff] hover:bg-black disabled:opacity-50 transition-colors"
        >
          {loading ? "Authenticating…" : "Unlock Admin"}
        </button>
      </form>
    </div>
  );
}
