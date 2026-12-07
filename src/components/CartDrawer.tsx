"use client";

import { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useCart } from "@/lib/cart-context";
import { formatPrice } from "@/lib/format";
import { useBackToClose } from "@/lib/use-back-to-close";

export function CartDrawer() {
  const {
    items,
    subtotal,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
  } = useCart();

  useBackToClose(isDrawerOpen, closeDrawer, "cart-drawer");

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && isDrawerOpen) {
        closeDrawer();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDrawerOpen, closeDrawer]);

  useEffect(() => {
    if (isDrawerOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isDrawerOpen]);

  if (!isDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* BACKDROP */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity animate-in fade-in"
        onClick={closeDrawer}
        aria-hidden="true"
      />

      {/* DRAWER PANEL */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping Bag Drawer"
        className="relative z-10 flex h-full w-full max-w-md flex-col bg-[var(--color-ivory)] shadow-2xl transition-transform duration-300 ease-out animate-in slide-in-from-right"
      >
        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-[var(--color-line)] px-6 py-5">
          <div>
            <h2 className="font-serif-display text-2xl text-[var(--color-charcoal)]">
              Your Bag
            </h2>
            <p className="mt-0.5 text-xs text-[var(--color-charcoal)]/55">
              {items.length} {items.length === 1 ? "piece" : "pieces"}
            </p>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close bag drawer"
            className="flex h-9 w-9 items-center justify-center rounded-full text-lg text-[var(--color-charcoal)] hover:bg-[var(--color-offwhite)] transition-colors"
          >
            ✕
          </button>
        </div>

        {/* ITEMS LIST */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-16">
              <p className="ikat-diamonds text-[var(--color-maroon)]">
                <span />
                <span />
                <span />
              </p>
              <p className="mt-4 font-serif-display text-xl text-[var(--color-charcoal)]">
                Your bag is empty
              </p>
              <p className="mt-2 text-xs text-[var(--color-charcoal)]/60">
                Discover contemporary menswear cut from handwoven Pochampally Ikat.
              </p>
              <button
                type="button"
                onClick={closeDrawer}
                className="mt-6 border border-[var(--color-charcoal)] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-charcoal)] hover:bg-[var(--color-charcoal)] hover:text-[var(--color-ivory)] transition-colors"
              >
                Browse Collection
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[var(--color-line)]">
              {items.map((item) => {
                const cap =
                  item.maxQuantity !== undefined && item.maxQuantity >= 0
                    ? item.maxQuantity
                    : 99;
                const otherQty = items
                  .filter(
                    (i) =>
                      i.cartItemId !== item.cartItemId &&
                      Number(i.productId) === Number(item.productId),
                  )
                  .reduce((s, i) => s + i.quantity, 0);
                const maxAllowed = Math.max(1, cap - otherQty);
                const atLimit = item.quantity >= maxAllowed;

                return (
                <div key={item.cartItemId} className="flex gap-4 py-5">
                  <div className="relative aspect-[3/4] w-20 flex-none overflow-hidden bg-[var(--color-offwhite)]">
                    <Image
                      src={item.imageUrl}
                      alt={item.name}
                      fill
                      unoptimized={item.imageUrl?.startsWith("data:")}
                      sizes="80px"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start gap-2">
                        <h3 className="text-sm font-medium uppercase tracking-[0.04em] text-[var(--color-charcoal)]">
                          {item.name}
                        </h3>
                        <p className="text-sm font-medium text-[var(--color-charcoal)] whitespace-nowrap">
                          {formatPrice(item.price * item.quantity)}
                        </p>
                      </div>
                      <p className="mt-1 text-xs text-[var(--color-charcoal)]/60">
                        {item.isMadeToMeasure
                          ? "Bespoke / Made to Measure"
                          : item.size
                            ? `Size: ${item.size}`
                            : ""}
                      </p>
                      {item.maxQuantity !== undefined && atLimit && (
                        <p className="mt-1 text-[10px] font-medium text-[var(--color-maroon)]">
                          Max available ({item.maxQuantity} left)
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-3">
                      {/* QUANTITY */}
                      <div className="flex h-8 items-center border border-[var(--color-charcoal)]/25 bg-white">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() =>
                            item.quantity > 1
                              ? updateQuantity(item.cartItemId, item.quantity - 1)
                              : removeItem(item.cartItemId)
                          }
                          className="h-full px-2.5 text-sm text-[var(--color-charcoal)] hover:bg-neutral-100"
                        >
                          −
                        </button>
                        <span className="w-7 text-center text-xs font-medium">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          disabled={atLimit}
                          onClick={() =>
                            updateQuantity(item.cartItemId, item.quantity + 1)
                          }
                          className="h-full px-2.5 text-sm text-[var(--color-charcoal)] hover:bg-neutral-100 disabled:opacity-35 disabled:cursor-not-allowed"
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.cartItemId)}
                        className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--color-maroon)] underline underline-offset-4 hover:opacity-80"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>

        {/* FOOTER */}
        {items.length > 0 ? (
          <div className="border-t border-[var(--color-line)] bg-white/70 px-6 py-5">
            <div className="flex justify-between text-sm font-medium text-[var(--color-charcoal)]">
              <span className="uppercase tracking-[0.08em] text-[var(--color-charcoal)]/70">
                Subtotal
              </span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            <p className="mt-1 text-[11px] text-[var(--color-charcoal)]/50">
              Complimentary Free Shipping on all orders across India.
            </p>

            <div className="mt-4 flex flex-col gap-2.5">
              <Link
                href="/checkout"
                onClick={closeDrawer}
                style={{ backgroundColor: "#2a1a12", color: "#ffffff" }}
                className="flex w-full items-center justify-center bg-[#2a1a12] py-3.5 text-xs font-semibold uppercase tracking-[0.14em] !text-white hover:bg-black transition-colors"
              >
                Proceed to Checkout &rarr;
              </Link>
              <Link
                href="/cart"
                onClick={closeDrawer}
                className="flex w-full items-center justify-center border border-[var(--color-charcoal)]/30 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-charcoal)] hover:bg-[var(--color-offwhite)] transition-colors"
              >
                View Full Bag
              </Link>
            </div>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
