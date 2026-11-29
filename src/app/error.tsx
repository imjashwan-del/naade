"use client";

import { useEffect } from "react";
import { Button } from "@/components/Button";
import Link from "next/link";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Storefront runtime error:", error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-[1440px] flex-col items-center justify-center px-4 py-24 text-center sm:px-6 lg:px-10">
      <p className="ikat-diamonds text-[var(--color-maroon)]">
        <span />
        <span />
        <span />
      </p>
      <h1 className="mt-4 font-serif-display text-3xl text-[var(--color-charcoal)] sm:text-4xl">
        Something Went Wrong
      </h1>
      <p className="mt-3 max-w-md text-sm text-[var(--color-charcoal)]/65">
        We encountered an unexpected error while loading this page. Please try refreshing or return to the store.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Button onClick={() => reset()} variant="primary">
          Try Again
        </Button>
        <Link
          href="/"
          className="inline-flex items-center px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-charcoal)] underline underline-offset-4"
        >
          Return Home
        </Link>
      </div>
    </main>
  );
}
