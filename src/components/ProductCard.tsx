"use client";

import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/db/schema";
import { formatPrice, formatStockLabel } from "@/lib/format";
import { formatCategoryLabel } from "@/lib/categories";
import { Badge } from "./Badge";
import { useWishlist } from "@/lib/wishlist-context";

export function ProductCard({ product }: { product: Product }) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const wishActive = isWishlisted(product.id);
  const isSoldOut = Number(product.inventoryQuantity) <= 0;

  return (
    <div className="group relative block">
      <Link href={`/product/${product.slug}`} className="block">
        <div className="relative aspect-[3/4] overflow-hidden bg-[var(--color-offwhite)]">
          <Image
            src={product.mainImageUrl}
            alt={product.name}
            fill
            unoptimized={product.mainImageUrl?.startsWith("data:")}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className={`object-cover transition-transform duration-700 ease-out group-hover:scale-105 ${
              isSoldOut ? "opacity-65" : ""
            }`}
          />
          {product.galleryImages?.[1] ? (
            <Image
              src={product.galleryImages[1]}
              alt=""
              fill
              unoptimized={product.galleryImages[1]?.startsWith("data:")}
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              aria-hidden
              className="object-cover opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100"
            />
          ) : null}
          {isSoldOut ? (
            <div className="absolute left-3 top-3">
              <span className="inline-block bg-[#2a1a12] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white">
                Sold Out
              </span>
            </div>
          ) : product.isNewArrival ? (
            <div className="absolute left-3 top-3">
              <Badge>New</Badge>
            </div>
          ) : null}
        </div>
      </Link>

      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggleWishlist({
            id: product.id,
            name: product.name,
            price: product.price,
            imageUrl: product.mainImageUrl,
            slug: product.slug,
            category: product.category,
          });
        }}
        aria-label={wishActive ? "Remove from wishlist" : "Add to wishlist"}
        className={`absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/80 backdrop-blur text-sm transition-transform active:scale-90 ${
          wishActive ? "text-[var(--mar)]" : "text-black/50 hover:text-black"
        }`}
      >
        {wishActive ? "♥" : "♡"}
      </button>

      <div className="mt-3.5 flex items-start justify-between gap-2">
        <Link href={`/product/${product.slug}`} className="block">
          <h3 className="text-[13px] font-medium uppercase tracking-[0.03em] text-[var(--color-charcoal)] hover:underline">
            {product.name}
          </h3>
          <p className="mt-1 text-[12px] text-[var(--color-charcoal)]/55">
            {formatCategoryLabel(product.category)}
          </p>
        </Link>
        <p className="whitespace-nowrap text-[13px] font-medium text-[var(--color-charcoal)]">
          {formatPrice(product.price)}
        </p>
      </div>
      <p className="mt-1.5 text-[11px] font-medium tracking-[0.05em] text-[var(--mar)]">
        {formatStockLabel(product.inventoryQuantity)}
      </p>
    </div>
  );
}
