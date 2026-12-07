"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { formatPrice, formatStockLabel } from "@/lib/format";
import { useCart } from "@/lib/cart-context";
import { useBackToClose } from "@/lib/use-back-to-close";
import type { Product } from "@/db/schema";

type CategoryFilter = "All" | "Ikat Shirts" | "Classic Shirts" | "Heritage Collection" | "New Arrivals";

interface ShopClientProps {
  initialProducts: Product[];
  categories: string[];
}

export function ShopClient({ initialProducts }: ShopClientProps) {
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>("All");
  const [sortBy, setSortBy] = useState<"newest" | "price-asc" | "price-desc">("newest");
  const [searchQuery, setSearchQuery] = useState("");
  const [wishlist, setWishlist] = useState<Set<number>>(new Set());
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  
  // Quick size selection modal state
  const [activeModalProduct, setActiveModalProduct] = useState<Product | null>(null);
  useBackToClose(Boolean(activeModalProduct), () => setActiveModalProduct(null), "shop-quick-modal");
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [customMeasurements, setCustomMeasurements] = useState(false);
  const [measurements, setMeasurements] = useState({ chest: "", waist: "", length: "" });
  const [qty, setQty] = useState(1);

  const { items: cartItems, addItem } = useCart();

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2500);
  };

  const toggleWishlist = (e: React.MouseEvent, id: number) => {
    e.preventDefault();
    e.stopPropagation();
    setWishlist((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        showToast("Removed from wishlist");
      } else {
        next.add(id);
        showToast("Saved to wishlist ♥");
      }
      return next;
    });
  };

  const filteredProducts = useMemo(() => {
    return initialProducts.filter((product) => {
      // Category filter
      if (selectedCategory !== "All") {
        if (selectedCategory === "New Arrivals") {
          if (!product.isNewArrival) return false;
        } else if (selectedCategory === "Heritage Collection") {
          const match =
            product.category?.toLowerCase().includes("heritage") ||
            product.name.toLowerCase().includes("heritage") ||
            product.weaveType?.toLowerCase().includes("double");
          if (!match && !product.isFeatured) return false;
        } else if (selectedCategory === "Classic Shirts") {
          const catLower = (product.category || "").toLowerCase();
          const match =
            catLower === "classic shirts" ||
            (catLower.includes("shirt") && !product.name.toLowerCase().includes("heritage"));
          if (!match) return false;
        } else if (selectedCategory === "Ikat Shirts") {
          const catLower = (product.category || "").toLowerCase();
          if (catLower !== "shirt" && catLower !== "ikat shirts") return false;
        }
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = product.name.toLowerCase().includes(q);
        const matchesDesc = product.description?.toLowerCase().includes(q);
        const matchesCategory = product.category?.toLowerCase().includes(q);
        const matchesCloth = product.clothName?.toLowerCase().includes(q);
        if (!matchesName && !matchesDesc && !matchesCategory && !matchesCloth) return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === "price-asc") return a.price - b.price;
      if (sortBy === "price-desc") return b.price - a.price;
      // Newest default
      return (b.sortOrder ?? 0) - (a.sortOrder ?? 0);
    });
  }, [initialProducts, selectedCategory, searchQuery, sortBy]);

  const handleOpenAddModal = (e: React.MouseEvent, p: Product) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveModalProduct(p);
    setSelectedSize(p.availableSizes?.[0] || "M");
    setCustomMeasurements(false);
    setQty(1);
  };

  const handleConfirmAddToCart = () => {
    if (!activeModalProduct) return;
    const maxStock = Math.max(0, Number(activeModalProduct.inventoryQuantity) || 0);
    if (maxStock <= 0) {
      showToast("This piece is currently out of stock");
      return;
    }
    const inBagQty = cartItems
      .filter((i) => Number(i.productId) === Number(activeModalProduct.id))
      .reduce((sum, i) => sum + i.quantity, 0);
    const remaining = Math.max(0, maxStock - inBagQty);
    if (qty > maxStock || inBagQty + qty > maxStock) {
      showToast(
        remaining === 0
          ? `All ${maxStock} available pieces are already in your bag`
          : `Only ${remaining} more ${remaining === 1 ? "piece" : "pieces"} left in stock`
      );
      return;
    }

    if (!selectedSize && !customMeasurements) {
      showToast("Please choose a size");
      return;
    }

    let customDetails: string | undefined;
    if (customMeasurements) {
      if (!measurements.chest || !measurements.waist || !measurements.length) {
        showToast("Please fill all measurement fields");
        return;
      }
      customDetails = `Chest: ${measurements.chest}", Waist: ${measurements.waist}", Length: ${measurements.length}"`;
    }

    addItem({
      productId: activeModalProduct.id,
      name: activeModalProduct.name,
      slug: activeModalProduct.slug,
      category: activeModalProduct.category,
      price: activeModalProduct.price,
      quantity: qty,
      maxQuantity: maxStock,
      size: customMeasurements ? "Custom" : selectedSize,
      isMadeToMeasure: customMeasurements,
      measurements: customMeasurements
        ? {
            chest: measurements.chest,
            waist: measurements.waist,
            shoulder: "",
            sleeveLength: "",
            garmentLength: measurements.length,
            neck: "",
          }
        : null,
      imageUrl: activeModalProduct.mainImageUrl,
    });

    showToast(`Added ${activeModalProduct.name} to bag`);
    setActiveModalProduct(null);
  };

  return (
    <>
      {/* Toast Notification */}
      <div className={`toast ${toastMsg ? "on" : ""}`}>{toastMsg}</div>

      {/* SHOP HERO / HEADER */}
      <section className="pt-12 pb-8 border-b border-[var(--line)]">
        <div className="wrap">
          <div className="max-w-2xl">
            <span className="eyebrow block mb-2">Authentic Pochampally Handloom</span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl tracking-tight leading-[1.08] mb-4 font-serif-display">
              The NAADE Collection
            </h1>
            <p className="sub text-lg opacity-85 max-w-xl">
              Contemporary silhouettes sculpted from heirloom Pochampally Ikat cloth.
              Hand-dyed, handwoven on pit looms in Telangana, and tailored to order.
            </p>
          </div>

          {/* Quick Collection Tiles (Banners) */}
          <div className="cols mt-8">
            {[
              {
                title: "Ikat Shirts",
                sub: "Tailored Menswear",
                filter: "Ikat Shirts" as CategoryFilter,
                bg: "linear-gradient(145deg, #5a1a1f, #2b1210)",
              },
              {
                title: "Classic Shirts",
                sub: "Heritage Cuts",
                filter: "Classic Shirts" as CategoryFilter,
                bg: "linear-gradient(145deg, #2c3e57, #17202e)",
              },
              {
                title: "Heritage Weaves",
                sub: "Double Ikat Masterpieces",
                filter: "Heritage Collection" as CategoryFilter,
                bg: "linear-gradient(145deg, #3b2418, #1d110b)",
              },
              {
                title: "New Arrivals",
                sub: "Fresh from the Loom",
                filter: "New Arrivals" as CategoryFilter,
                bg: "linear-gradient(145deg, #27493f, #142721)",
              },
            ].map((col, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedCategory(col.filter)}
                className={`cc text-left group transition-transform ${
                  selectedCategory === col.filter ? "ring-2 ring-[var(--gold)] ring-offset-2" : ""
                }`}
                style={{ background: col.bg }}
              >
                <div className="opacity-90 group-hover:scale-105 transition-transform duration-700" />
                <span>{col.title}</span>
                <small>{col.sub} →</small>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* FILTER & CONTROL BAR */}
      <section id="shop" className="py-8">
        <div className="wrap">
          <div className="hd flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[var(--line)]">
            <div>
              <span className="eyebrow block mb-1">Browse Pieces</span>
              <h2 className="text-3xl font-serif-display">
                {selectedCategory === "All" ? "All Pieces" : selectedCategory}
              </h2>
            </div>

            {/* Chips for Category Filters */}
            <div className="chips items-center">
              {(
                [
                  "All",
                  "Ikat Shirts",
                  "Classic Shirts",
                  "Heritage Collection",
                  "New Arrivals",
                ] as CategoryFilter[]
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`chip ${selectedCategory === cat ? "on font-semibold" : ""}`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Sort & Search Controls */}
            <div className="flex flex-wrap items-center gap-4">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search weave, colour, jacket…"
                className="bg-transparent border-0 border-b border-[var(--line)] py-1.5 text-xs text-[var(--ink)] placeholder:opacity-50 outline-none w-48 sm:w-60 focus:border-[var(--ink)]"
              />

              <select
                aria-label="Sort products"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="text-xs uppercase tracking-[0.14em] cursor-pointer"
              >
                <option value="newest">Featured / Newest</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Results Count */}
          <div className="pt-4 pb-8 flex items-center justify-between text-xs tracking-[0.15em] uppercase opacity-70">
            <span>
              Showing {filteredProducts.length}{" "}
              {filteredProducts.length === 1 ? "design" : "designs"}
            </span>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="underline hover:opacity-100"
              >
                Clear Search &times;
              </button>
            )}
          </div>

          {/* PRODUCT GRID */}
          {filteredProducts.length === 0 ? (
            <div className="py-24 text-center">
              <p className="font-serif-display text-2xl text-[var(--gold)] mb-2">
                No pieces match your selection
              </p>
              <p className="text-xs tracking-[0.14em] uppercase opacity-70 mb-6">
                Try resetting your filters or search terms
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("All");
                  setSearchQuery("");
                }}
                className="btn text-xs"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-12 sm:gap-x-6 sm:gap-y-14">
              {filteredProducts.map((p) => {
                const isSaved = wishlist.has(p.id);
                return (
                  <div key={p.id} className="group card flex flex-col justify-between">
                    <div>
                      {/* Product Tile */}
                      <Link
                        href={`/product/${p.slug}`}
                        className="tile block relative overflow-hidden aspect-[4/5] bg-[var(--bg2)]"
                      >
                        {p.mainImageUrl ? (
                          <Image
                            src={p.mainImageUrl}
                            alt={p.name}
                            fill
                            unoptimized={p.mainImageUrl?.startsWith("data:")}
                            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                            className="object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                        ) : (
                          <div className="ph">
                            <span>{p.clothName || "Authentic Handloom Ikat"}</span>
                          </div>
                        )}

                        {/* Secondary Hover Image if available */}
                        {p.galleryImages?.[1] && (
                          <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                            <Image
                              src={p.galleryImages[1]}
                              alt=""
                              fill
                              unoptimized={p.galleryImages[1]?.startsWith("data:")}
                              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                              className="object-cover"
                            />
                          </div>
                        )}

                        {/* Badges */}
                        {p.isNewArrival && <span className="tag">New Arrival</span>}
                        {!p.isNewArrival && p.isFeatured && (
                          <span className="tag bg-[var(--gold)] text-white">Heirloom</span>
                        )}

                        {/* Wishlist Button */}
                        <button
                          type="button"
                          onClick={(e) => toggleWishlist(e, p.id)}
                          className={`wish ${isSaved ? "on text-[var(--mar)]" : "opacity-70 hover:opacity-100"}`}
                          aria-label="Save to Wishlist"
                        >
                          {isSaved ? "♥" : "♡"}
                        </button>
                      </Link>

                      {/* Info & Title */}
                      <div className="mt-3.5">
                        <div className="flex items-center justify-between text-[11px] tracking-[0.14em] uppercase text-[var(--gold)]">
                          <span>{p.category}</span>
                          {p.productCode && <span>#{p.productCode}</span>}
                        </div>
                        <h4 className="font-serif-display text-xl text-[var(--ink)] mt-1 group-hover:underline decoration-[var(--line)]">
                          <Link href={`/product/${p.slug}`}>{p.name}</Link>
                        </h4>
                        <div className="pr text-sm font-medium mt-1 text-[var(--gold)]">
                          {formatPrice(p.price)}
                        </div>
                        <p className="mt-1 text-[11px] font-medium tracking-[0.05em] text-[var(--mar)]">
                          {formatStockLabel(p.inventoryQuantity)}
                        </p>
                      </div>
                    </div>

                    {/* Quick Add Button */}
                    <div className="mt-3 pt-2">
                      <button
                        type="button"
                        onClick={(e) => handleOpenAddModal(e, p)}
                        className="add-btn text-[10.5px] uppercase tracking-[0.2em] hover:text-[var(--mar)] transition-colors"
                      >
                        + Quick Add to Bag
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* QUICK ADD MODAL */}
      {activeModalProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => setActiveModalProduct(null)}
        >
          <div
            className="bg-[var(--bg)] border border-[var(--line)] max-w-lg w-full p-6 sm:p-8 relative shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveModalProduct(null)}
              className="absolute top-4 right-4 text-xs tracking-[0.18em] uppercase opacity-60 hover:opacity-100"
            >
              Close &times;
            </button>

            <span className="eyebrow block mb-1">Tailored Selection</span>
            <h3 className="text-2xl font-serif-display mb-1 text-[var(--ink)]">
              {activeModalProduct.name}
            </h3>
            <p className="text-base text-[var(--gold)] font-medium mb-1">
              {formatPrice(activeModalProduct.price)}
            </p>
            <p className="text-xs font-medium tracking-[0.05em] text-[var(--mar)] mb-4">
              {formatStockLabel(activeModalProduct.inventoryQuantity)}
            </p>

            <div className="border-t border-[var(--line)] pt-4 mt-2">
              <label className="text-xs uppercase tracking-[0.14em] block font-semibold mb-2">
                Select Size
              </label>
              <div className="flex flex-wrap gap-2 mb-4">
                {(activeModalProduct.availableSizes || ["S", "M", "L", "XL", "XXL"]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => {
                      setSelectedSize(sz);
                      setCustomMeasurements(false);
                    }}
                    className={`w-12 h-12 text-xs font-semibold tracking-wider border border-[var(--line)] transition-colors ${
                      selectedSize === sz && !customMeasurements
                        ? "bg-[#2a1a12] !text-[#ffffff]"
                        : "hover:border-[var(--ink)]"
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>

              {activeModalProduct.customMeasurementsEnabled && (
                <div className="mb-4">
                  <label className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={customMeasurements}
                      onChange={(e) => setCustomMeasurements(e.target.checked)}
                      className="accent-[var(--mar)]"
                    />
                    <span>I want bespoke custom measurements</span>
                  </label>

                  {customMeasurements && (
                    <div className="grid grid-cols-3 gap-2 mt-3 p-3 bg-[var(--bg2)] border border-[var(--line)]">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider block opacity-70">
                          Chest (in)
                        </span>
                        <input
                          type="number"
                          placeholder="38"
                          value={measurements.chest}
                          onChange={(e) =>
                            setMeasurements((m) => ({ ...m, chest: e.target.value }))
                          }
                          className="w-full bg-transparent border-b border-[var(--ink)] text-xs py-1 outline-none"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] uppercase tracking-wider block opacity-70">
                          Waist (in)
                        </span>
                        <input
                          type="number"
                          placeholder="32"
                          value={measurements.waist}
                          onChange={(e) =>
                            setMeasurements((m) => ({ ...m, waist: e.target.value }))
                          }
                          className="w-full bg-transparent border-b border-[var(--ink)] text-xs py-1 outline-none"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] uppercase tracking-wider block opacity-70">
                          Length (in)
                        </span>
                        <input
                          type="number"
                          placeholder="29"
                          value={measurements.length}
                          onChange={(e) =>
                            setMeasurements((m) => ({ ...m, length: e.target.value }))
                          }
                          className="w-full bg-transparent border-b border-[var(--ink)] text-xs py-1 outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Quantity */}
              {(() => {
                const maxStock = Math.max(
                  0,
                  Number(activeModalProduct.inventoryQuantity) || 0,
                );
                const outOfStock = maxStock <= 0;
                return (
                  <>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs uppercase tracking-[0.14em]">Quantity</span>
                      <div className="inline-flex items-center border border-[var(--line)]">
                        <button
                          type="button"
                          disabled={outOfStock || qty <= 1}
                          onClick={() => setQty((q) => Math.max(1, q - 1))}
                          className="w-9 h-9 flex items-center justify-center hover:bg-[var(--bg2)] disabled:opacity-35 disabled:cursor-not-allowed"
                        >
                          −
                        </button>
                        <span className="w-10 text-center text-xs font-medium">{qty}</span>
                        <button
                          type="button"
                          disabled={outOfStock || qty >= maxStock}
                          onClick={() => setQty((q) => Math.min(maxStock, q + 1))}
                          className="w-9 h-9 flex items-center justify-center hover:bg-[var(--bg2)] disabled:opacity-35 disabled:cursor-not-allowed"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    {!outOfStock && qty >= maxStock && (
                      <p className="text-[11px] font-medium text-[var(--mar)] text-right mb-4">
                        Max available selected (Only {maxStock} {maxStock === 1 ? "piece" : "pieces"} left)
                      </p>
                    )}

                    {/* Add CTA */}
                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={handleConfirmAddToCart}
                      className="btn s w-full text-center justify-center py-3.5 text-xs tracking-[0.2em] mt-4 disabled:opacity-50"
                    >
                      {outOfStock
                        ? "Out of Stock"
                        : `Add to Bag • ${formatPrice(activeModalProduct.price * qty)}`}
                    </button>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* VALUES BANNER */}
      <section className="bg-[var(--bg2)] py-14 border-t border-[var(--line)]">
        <div className="wrap vals">
          <div>
            <b>01</b>
            <h3>Authentic Handloom Craft</h3>
            <p>Every piece is crafted by generational master weavers on Pochampally pit looms.</p>
          </div>
          <div>
            <b>02</b>
            <h3>Distinctive Resist Dyeing</h3>
            <p>Yarn is precision resist-dyed before weaving, creating the signature feathered Ikat motif.</p>
          </div>
          <div>
            <b>03</b>
            <h3>Custom Bespoke Tailoring</h3>
            <p>Choose standard sizes or enter your custom dimensions for an effortless personal fit.</p>
          </div>
        </div>
      </section>
    </>
  );
}
export default ShopClient;
