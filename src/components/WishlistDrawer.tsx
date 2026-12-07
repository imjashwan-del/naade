"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useWishlist } from "@/lib/wishlist-context";
import { useCart } from "@/lib/cart-context";
import { formatPrice } from "@/lib/format";
import { useBackToClose } from "@/lib/use-back-to-close";

export function WishlistDrawer() {
  const { wishlistItems, isWishlistOpen, closeWishlist, removeFromWishlist } = useWishlist();
  const { addItem, openDrawer } = useCart();

  useBackToClose(isWishlistOpen, closeWishlist, "wishlist-drawer");

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && isWishlistOpen) {
        closeWishlist();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isWishlistOpen, closeWishlist]);

  useEffect(() => {
    if (isWishlistOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isWishlistOpen]);

  if (!isWishlistOpen) return null;

  function handleMoveToBag(item: any) {
    addItem({
      id: Number(item.id),
      productId: Number(item.id),
      name: item.name,
      price: item.price,
      size: "M",
      isMadeToMeasure: false,
      quantity: 1,
      imageUrl: item.imageUrl || "/images/product-jacket-001.jpg",
      slug: item.slug || `piece-${item.id}`,
      category: item.category || "Ikat Shirts",
    } as any);

    removeFromWishlist(item.id);
    closeWishlist();
    openDrawer();
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* BACKDROP */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity animate-in fade-in"
        onClick={closeWishlist}
        aria-hidden="true"
      />

      {/* DRAWER PANEL */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Wishlist Drawer"
        className="relative z-10 flex h-full w-full max-w-md flex-col bg-[var(--color-ivory)] shadow-2xl transition-transform duration-300 ease-out animate-in slide-in-from-right"
      >
        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-[var(--color-line)] px-6 py-5">
          <div>
            <h2 className="font-serif-display text-2xl text-[var(--color-charcoal)]">
              Your Wishlist
            </h2>
            <p className="mt-0.5 text-xs text-[var(--color-charcoal)]/55">
              {wishlistItems.length} {wishlistItems.length === 1 ? "saved piece" : "saved pieces"}
            </p>
          </div>
          <button
            type="button"
            onClick={closeWishlist}
            aria-label="Close wishlist drawer"
            className="flex h-9 w-9 items-center justify-center rounded-full text-lg text-[var(--color-charcoal)] hover:bg-[var(--color-offwhite)] transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* ITEMS LIST */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {wishlistItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-16">
              <span className="text-3xl text-[var(--color-maroon)] opacity-70">
                ♡
              </span>
              <p className="mt-4 font-serif-display text-xl text-[var(--color-charcoal)]">
                Your wishlist is empty
              </p>
              <p className="mt-2 text-xs text-[var(--color-charcoal)]/60 max-w-xs leading-relaxed">
                Explore our collection of contemporary Pochampally Ikat wear and tap the heart icon on pieces you love.
              </p>
              <button
                type="button"
                onClick={() => {
                  closeWishlist();
                  const shopEl = document.getElementById("shop");
                  if (shopEl) {
                    shopEl.scrollIntoView({ behavior: "smooth" });
                  } else {
                    window.location.href = "/shop";
                  }
                }}
                className="mt-6 border border-[var(--color-charcoal)] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-charcoal)] hover:bg-[var(--color-charcoal)] hover:text-[var(--color-ivory)] transition-colors cursor-pointer"
              >
                Browse Collection
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[var(--color-line)]">
              {wishlistItems.map((item) => (
                <div key={item.id} className="flex gap-4 py-5">
                  {/* THUMBNAIL */}
                  <div className="relative aspect-[3/4] w-20 flex-none overflow-hidden bg-[var(--color-offwhite)] border border-[var(--color-line)]">
                    <Image
                      src={item.imageUrl || "/images/product-jacket-001.jpg"}
                      alt={item.name}
                      fill
                      unoptimized={item.imageUrl?.startsWith("data:")}
                      sizes="80px"
                      className="object-cover"
                    />
                  </div>

                  {/* DETAILS */}
                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start gap-2">
                        <h3 className="text-sm font-medium uppercase tracking-[0.04em] text-[var(--color-charcoal)]">
                          {item.name}
                        </h3>
                        <p className="text-sm font-medium text-[var(--color-charcoal)] whitespace-nowrap">
                          {formatPrice(item.price)}
                        </p>
                      </div>
                      <p className="mt-1 text-xs text-[var(--color-charcoal)]/60">
                        {item.category || "Pochampally Ikat"}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-3 gap-2">
                      <button
                        type="button"
                        onClick={() => handleMoveToBag(item)}
                        style={{ backgroundColor: "#2a1a12", color: "#ffffff" }}
                        className="px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider !text-white bg-[#2a1a12] hover:bg-black transition-colors cursor-pointer"
                      >
                        Move to Bag &rarr;
                      </button>

                      <button
                        type="button"
                        onClick={() => removeFromWishlist(item.id)}
                        className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--color-maroon)] underline underline-offset-4 hover:opacity-80 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* FOOTER */}
        {wishlistItems.length > 0 && (
          <div className="border-t border-[var(--color-line)] bg-white/70 px-6 py-4">
            <button
              type="button"
              onClick={() => {
                // Add all to bag
                wishlistItems.forEach((item) => {
                  addItem({
                    id: Number(item.id),
                    productId: Number(item.id),
                    name: item.name,
                    price: item.price,
                    size: "M",
                    isMadeToMeasure: false,
                    quantity: 1,
                    imageUrl: item.imageUrl || "/images/product-jacket-001.jpg",
                    slug: item.slug || `piece-${item.id}`,
                    category: item.category || "Ikat Shirts",
                  } as any);
                });
                closeWishlist();
                openDrawer();
              }}
              style={{ backgroundColor: "#2a1a12", color: "#ffffff" }}
              className="flex w-full items-center justify-center bg-[#2a1a12] py-3.5 text-xs font-semibold uppercase tracking-[0.14em] !text-white hover:bg-black transition-colors cursor-pointer"
            >
              Move All to Bag ({wishlistItems.length}) &rarr;
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}

export default WishlistDrawer;
