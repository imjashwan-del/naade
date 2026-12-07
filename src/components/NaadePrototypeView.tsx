"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart-context";
import { useWishlist } from "@/lib/wishlist-context";
import { useToast } from "@/lib/toast-context";
import { formatStockLabel } from "@/lib/format";
import { hasActiveOverlayInStack, useBackToClose } from "@/lib/use-back-to-close";

export interface ProductItem {
  id: string;
  s: number;
  name: string;
  price: number;
  cats: string[];
  tag: string;
  ord: number;
  slug?: string;
  mainImageUrl?: string | null;
  images?: string[];
  description?: string | null;
  craftStory?: string | null;
  colourStory?: string | null;
  clothName?: string | null;
  inventoryQuantity?: number;
  rawId?: number;
}

const PRODUCT_FALLBACK_IMAGES = [
  "/images/product-jacket-001.jpg",
  "/images/product-jacket-002.jpg",
  "/images/product-shirt-001.jpg",
  "/images/product-shirt-002.jpg",
];

const DEFAULT_PRODUCTS: ProductItem[] = [
  { id: "p0", s: 0, name: "Pochampally Ikat Shirt", price: 6499, cats: ["Ikat Shirts", "New Arrivals"], tag: "New Arrival", ord: 8, slug: "naade-shirt-001", mainImageUrl: "/images/product-shirt-001.jpg", inventoryQuantity: 25 },
  { id: "p1", s: 1, name: "Heritage Ikat Shirt", price: 7299, cats: ["Heritage Collection", "Ikat Shirts"], tag: "Best Seller", ord: 7, slug: "naade-shirt-002", mainImageUrl: "/images/product-shirt-002.jpg", inventoryQuantity: 20 },
  { id: "p2", s: 2, name: "Classic Mandarin Shirt", price: 5499, cats: ["Classic Shirts"], tag: "", ord: 6, slug: "naade-shirt-003", mainImageUrl: "/images/product-shirt-001.jpg", inventoryQuantity: 18 },
  { id: "p3", s: 3, name: "Indigo Ikat Classic Shirt", price: 4999, cats: ["Ikat Shirts", "Classic Shirts"], tag: "", ord: 5, slug: "naade-shirt-004", mainImageUrl: "/images/product-shirt-002.jpg", inventoryQuantity: 15 },
  { id: "p4", s: 4, name: "Gold Border Heritage Piece", price: 8199, cats: ["Heritage Collection"], tag: "Best Seller", ord: 4, slug: "naade-jacket-005", mainImageUrl: "/images/product-jacket-001.jpg", inventoryQuantity: 12 },
  { id: "p5", s: 5, name: "Madder Ikat Overshirt", price: 4599, cats: ["New Arrivals", "Ikat Shirts"], tag: "New Arrival", ord: 3, slug: "naade-shirt-006", mainImageUrl: "/images/product-shirt-001.jpg", inventoryQuantity: 16 },
  { id: "p6", s: 6, name: "Ivory Classic Shirt", price: 5199, cats: ["Classic Shirts", "New Arrivals"], tag: "New Arrival", ord: 2, slug: "naade-shirt-007", mainImageUrl: "/images/product-shirt-002.jpg", inventoryQuantity: 14 },
  { id: "p7", s: 7, name: "Loom Heritage Shirt", price: 9499, cats: ["Heritage Collection", "Ikat Shirts"], tag: "", ord: 1, slug: "naade-shirt-008", mainImageUrl: "/images/product-jacket-002.jpg", inventoryQuantity: 10 },
];

export function formatCatalogProducts(catalog: any[]): ProductItem[] {
  if (!catalog || !catalog.length) return DEFAULT_PRODUCTS;
  return catalog.map((p, idx) => {
    const rawCat = String(p.category || "Ikat Shirts");
    const lowerCat = rawCat.toLowerCase();
    const cats = [rawCat];
    if (lowerCat === "shirt" || lowerCat.includes("ikat shirt")) {
      cats.push("Ikat Shirts");
    }
    if (lowerCat === "shirt" && !String(p.name || "").toLowerCase().includes("heritage")) {
      cats.push("Classic Shirts");
    }
    if (lowerCat.includes("classic shirt")) {
      cats.push("Classic Shirts");
    }
    if (p.isNewArrival) cats.push("New Arrivals");
    if (p.isFeatured) cats.push("Heritage Collection");
    const tag = p.isNewArrival ? "New Arrival" : (p.isFeatured ? "Best Seller" : "");
    const imgUrl = p.mainImageUrl || PRODUCT_FALLBACK_IMAGES[idx % PRODUCT_FALLBACK_IMAGES.length];
    return {
      id: `p${p.id}`,
      s: idx % 6,
      name: p.name,
      price: Number(p.price) || 0,
      cats,
      tag,
      ord: 1000 - idx,
      slug: p.slug,
      mainImageUrl: imgUrl,
      images: Array.isArray(p.images) && p.images.length > 0 ? p.images : [imgUrl],
      description: p.description,
      craftStory: p.craftStory,
      colourStory: p.colourStory,
      clothName: p.clothName,
      inventoryQuantity:
        p.inventoryQuantity !== undefined && p.inventoryQuantity !== null
          ? Number(p.inventoryQuantity)
          : 10,
      rawId: Number(p.id) || (idx + 1),
    };
  });
}

const CATS = ["Ikat Shirts", "Classic Shirts", "Heritage Collection", "New Arrivals"];

const PAL = [
  ["#5a1a1f", "#f1e6d0", "#c9a95b", "#2b1210"],
  ["#2c3e57", "#efe4cf", "#b98a4a", "#17202e"],
  ["#3b2418", "#e9d9b8", "#a8442f", "#1d110b"],
  ["#6b2a2f", "#f3ead6", "#8a6d2f", "#2a1114"],
  ["#27493f", "#eee3c8", "#c08a3e", "#142721"],
  ["#7a3b1d", "#f2e3c4", "#2f2a4a", "#2a150a"],
];

const CN = [
  "Maroon and Ivory",
  "Indigo and Ivory",
  "Brown and Cream",
  "Wine and Ivory",
  "Forest Green and Gold",
  "Rust and Ivory",
];

const stOf = (s: number) => (s * 5 + (s >> 1)) % 3;
const PN = (s: number) => ["Diamond", "Hourglass", "Zigzag"][stOf(s)] + " Ikat";

const rng = (a: number) => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const ic: Record<string, HTMLCanvasElement> = {};
const uc: Record<string, string> = {};

function ikat(seed: number, w: number, h: number, sc: number): HTMLCanvasElement {
  const k = [seed, w, h, sc].join();
  if (ic[k]) return ic[k];
  const r = rng(seed * 977 + 13);
  const p = PAL[seed % 6];
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = p[0];
  g.fillRect(0, 0, w, h);
  const cell = (20 + ((seed * 7) % 13)) * sc;
  const st = stOf(seed);
  const n = Math.ceil(w / cell) + 1;
  for (let y = 0; y < h; y += 3) {
    const q = y / cell;
    const f = q % 1;
    const row = Math.floor(q);
    const half =
      st === 0
        ? cell * 0.5 * (1 - Math.abs(f * 2 - 1))
        : st === 1
        ? cell * 0.5 * Math.abs(f * 2 - 1) + 2
        : cell * 0.3 * (1.2 + Math.sin(f * 6.283));
    for (let b = -1; b < n; b++) {
      const x = b * cell + (row % 2 ? cell / 2 : 0) + (r() - 0.5) * 3;
      g.fillStyle = p[1];
      g.fillRect(x - half, y, half * 2, 3);
      g.fillStyle = p[2];
      g.fillRect(x - half * 0.4, y, half * 0.8, 3);
    }
    if (f < 3 / cell) {
      g.fillStyle = p[2];
      g.fillRect(0, y, w, 2);
      g.fillStyle = p[3];
      g.fillRect(0, y + 2, w, 1);
    }
  }
  for (let y = 0; y < h; y += 2) {
    g.fillStyle = "rgba(0,0,0,.07)";
    g.fillRect(0, y, w, 1);
  }
  for (let x = 0; x < w; x += 3) {
    g.fillStyle = "rgba(255,255,255,.035)";
    g.fillRect(x, 0, 1, h);
  }
  const v = g.createRadialGradient(
    w / 2,
    h / 2,
    Math.min(w, h) * 0.3,
    w / 2,
    h / 2,
    Math.max(w, h) * 0.8
  );
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,.35)");
  g.fillStyle = v;
  g.fillRect(0, 0, w, h);
  return (ic[k] = c);
}

function U(s: number, w: number, h: number, c: number): string {
  if (typeof window === "undefined") return "";
  const k = [s, w, h, c].join();
  return uc[k] || (uc[k] = ikat(s, w, h, c).toDataURL("image/jpeg", 0.85));
}

const inr = (n: number) => "\u20B9" + n.toLocaleString("en-IN");

export function NaadePrototypeView({ initialProducts }: { initialProducts?: any[] } = {}) {
  const router = useRouter();
  const { items: cartItems, addItem, removeItem, updateQuantity, openDrawer } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  const [productsList, setProductsList] = useState<ProductItem[]>(() => {
    if (initialProducts && initialProducts.length > 0) {
      return formatCatalogProducts(initialProducts);
    }
    return DEFAULT_PRODUCTS;
  });

  const [flt, setFlt] = useState<string>("All");
  const [srt, setSrt] = useState<string>("n");
  const [qry, setQry] = useState<string>("");
  const [catUrls, setCatUrls] = useState<string[]>([]);
  const [prodUrls, setProdUrls] = useState<Record<string, { h: string; sw: string }>>({});
  const [rootsBg, setRootsBg] = useState<string>("");

  // Sync URL query filters & fresh catalog from backend on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const catParam = params.get("category");
      const filterParam = params.get("filter");
      const qParam = params.get("q");
      if (catParam) {
        const lower = catParam.trim().toLowerCase();
        if (lower === "shirt" || lower === "ikat shirts") setFlt("Ikat Shirts");
        else if (lower === "classic shirts") setFlt("Classic Shirts");
        else setFlt(catParam);
      } else if (filterParam === "new") {
        setFlt("New Arrivals");
      }
      if (qParam) setQry(qParam);
    }

    fetch("/api/products")
      .then((res) => res.json())
      .then((data) => {
        if (data?.products && Array.isArray(data.products) && data.products.length > 0) {
          setProductsList(formatCatalogProducts(data.products));
        }
      })
      .catch(() => {});
  }, []);

  // Hero featured catalogue carousel state
  const [slideIndex, setSlideIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  // Top featured pieces from catalog for hero rotation
  const featuredItems = productsList.length > 0 ? productsList.slice(0, 5) : DEFAULT_PRODUCTS.slice(0, 4);

  // Auto-slide every 2.8 seconds (2-3 seconds)
  useEffect(() => {
    if (isPaused || featuredItems.length <= 1) return;
    const interval = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % featuredItems.length);
    }, 2800);
    return () => clearInterval(interval);
  }, [isPaused, featuredItems.length]);

  const goToSlide = (dirOrIndex: number | "prev" | "next") => {
    if (typeof dirOrIndex === "number") {
      setSlideIndex((dirOrIndex + featuredItems.length) % featuredItems.length);
    } else if (dirOrIndex === "prev") {
      setSlideIndex((prev) => (prev - 1 + featuredItems.length) % featuredItems.length);
    } else {
      setSlideIndex((prev) => (prev + 1) % featuredItems.length);
    }
  };

  // Product detail overlay modal state
  const [activePdp, setActivePdp] = useState<ProductItem | null>(null);
  useBackToClose(Boolean(activePdp), () => setActivePdp(null), "pdp-modal");

  useEffect(() => {
    const onPopState = () => {
      if (hasActiveOverlayInStack() || typeof window === "undefined") return;
      const params = new URLSearchParams(window.location.search);
      const catParam = params.get("category");
      const filterParam = params.get("filter");
      if (catParam) {
        const lower = catParam.trim().toLowerCase();
        if (lower === "shirt" || lower === "ikat shirts") setFlt("Ikat Shirts");
        else if (lower === "classic shirts") setFlt("Classic Shirts");
        else setFlt(catParam);
      } else if (filterParam === "new") {
        setFlt("New Arrivals");
      } else {
        setFlt("All");
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const selectFilter = useCallback(
    (cat: string) => {
      setFlt(cat);
      if (typeof window === "undefined" || cat === flt) return;
      const url = new URL(window.location.href);
      url.searchParams.delete("category");
      url.searchParams.delete("filter");
      if (cat === "New Arrivals") {
        url.searchParams.set("filter", "new");
      } else if (cat !== "All") {
        url.searchParams.set("category", cat);
      }
      window.history.pushState(
        { ...(window.history.state || {}), __naadeCategory: cat },
        "",
        url.pathname + url.search + url.hash,
      );
    },
    [flt],
  );
  const [pdpSize, setPdpSize] = useState<string>("");
  const [pdpQty, setPdpQty] = useState<number>(1);
  const [customEnabled, setCustomEnabled] = useState<boolean>(false);
  const [measurements, setMeasurements] = useState<{ m1: string; m2: string; m3: string }>({
    m1: "",
    m2: "",
    m3: "",
  });
  // Active tab in PDP
  const [activeTab, setActiveTab] = useState<number>(0);

  // Initialize procedural data URLs on mount
  useEffect(() => {
    const urls = [0, 1, 3, 5].map((s) => U(s, 600, 800, 1.7));
    setCatUrls(urls);
    setRootsBg(U(3, 800, 900, 2));
  }, []);

  useEffect(() => {
    const pUrls: Record<string, { h: string; sw: string }> = {};
    productsList.forEach((p) => {
      pUrls[p.id] = {
        h: p.mainImageUrl || U(p.s, 500, 625, 1.3),
        sw: p.images?.[1] || p.mainImageUrl || U(p.s, 120, 120, 0.45),
      };
    });
    setProdUrls((prev) => ({ ...prev, ...pUrls }));
  }, [productsList]);


  // Filter and sort products
  const filteredProducts = productsList.filter((p) => {
    const matchCat =
      flt === "All" ||
      p.cats.some((c) => c.toLowerCase() === flt.toLowerCase()) ||
      (flt === "Ikat Shirts" && p.cats.some((c) => c.toLowerCase() === "shirt")) ||
      (flt === "Classic Shirts" &&
        p.cats.some((c) => c.toLowerCase().includes("shirt") || c.toLowerCase() === "classic shirts"));
    const matchQuery =
      !qry.trim() ||
      p.name.toLowerCase().includes(qry.toLowerCase()) ||
      p.cats.some((c) => c.toLowerCase().includes(qry.toLowerCase()));
    return matchCat && matchQuery;
  }).sort((a, b) => {
    if (srt === "l") return a.price - b.price;
    if (srt === "h") return b.price - a.price;
    return b.ord - a.ord;
  });

  // Open Product Modal
  const openPdp = (product: ProductItem) => {
    setActivePdp(product);
    setPdpSize("M");
    setPdpQty(1);
    setCustomEnabled(false);
    setMeasurements({ m1: "", m2: "", m3: "" });
    setActiveTab(0);
  };

  const handleAddToCart = (opts?: { openDrawer?: boolean; showToastMsg?: boolean }): boolean => {
    const { openDrawer: shouldOpenDrawer = true, showToastMsg = true } = opts || {};
    if (!activePdp) return false;
    let finalSize = pdpSize;
    if (customEnabled) {
      if (!measurements.m1 && !measurements.m2 && !measurements.m3) {
        showToast("Enter your measurements");
        return false;
      }
      finalSize = "Custom";
    }
    if (!finalSize) {
      showToast("Please choose a size");
      return false;
    }

    const prodIdNum = activePdp.rawId || (parseInt(activePdp.id.replace("p", "")) + 1);
    const maxStock =
      activePdp.inventoryQuantity !== undefined && activePdp.inventoryQuantity !== null
        ? Math.max(0, Number(activePdp.inventoryQuantity))
        : 99;
    if (maxStock <= 0) {
      showToast("This piece is currently out of stock");
      return false;
    }
    const inBagQty = cartItems
      .filter((i) => Number(i.productId) === Number(prodIdNum))
      .reduce((sum, i) => sum + i.quantity, 0);
    const remaining = Math.max(0, maxStock - inBagQty);
    if (pdpQty > maxStock || inBagQty + pdpQty > maxStock) {
      showToast(
        remaining === 0
          ? `All ${maxStock} available pieces are already in your bag`
          : `Only ${remaining} more ${remaining === 1 ? "piece" : "pieces"} left in stock`
      );
      return false;
    }

    addItem({
      id: prodIdNum,
      productId: prodIdNum,
      name: activePdp.name,
      price: activePdp.price,
      size: finalSize,
      isMadeToMeasure: customEnabled,
      customMeasurements: customEnabled
        ? {
            chest: measurements.m1,
            waist: measurements.m2,
            length: measurements.m3,
            notes: "",
          }
        : null,
      measurements: customEnabled
        ? {
            chest: measurements.m1,
            waist: measurements.m2,
            garmentLength: measurements.m3,
            shoulder: "",
            sleeveLength: "",
            neck: "",
          }
        : null,
      slug: activePdp.slug || activePdp.id,
      category: activePdp.cats[0] || "Ikat Shirts",
      quantity: pdpQty,
      maxQuantity: maxStock,
      imageUrl: activePdp.mainImageUrl || prodUrls[activePdp.id]?.h || "/images/product-jacket-001.jpg",
    } as any);

    if (showToastMsg) {
      showToast(`Added ${activePdp.name} to bag`);
    }
    if (shouldOpenDrawer) {
      openDrawer();
    }
    return true;
  };

  const handleBuyNow = () => {
    const added = handleAddToCart({ openDrawer: false, showToastMsg: false });
    if (added) {
      setActivePdp(null);
      router.push("/checkout");
    }
  };

  const currentFeatured = featuredItems[slideIndex] || featuredItems[0] || productsList[0];

  return (
    <>
      <main id="top">
        {/* 1. HERO SHOWCASE WITH AUTO-ROTATING CATALOGUE SLIDESHOW */}
        <div className="wrap hero">
          <div>
            <div className="eyebrow">Pochampally Ikat</div>
            <h1>Wear the Legacy</h1>
            <button
              className="btn"
              id="exp"
              onClick={() => {
                const el = document.getElementById("shop");
                if (el) el.scrollIntoView({ behavior: "smooth" });
              }}
            >
              Explore Collection <span>&rarr;</span>
            </button>
          </div>

          <div
            className="v"
            id="viewer"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            <button
              className="ar l"
              id="pv"
              aria-label="Previous piece"
              onClick={() => goToSlide("prev")}
            >
              &lsaquo;
            </button>

            <div
              className="stage"
              id="st"
              onClick={() => openPdp(currentFeatured)}
              style={{
                position: "relative",
                aspectRatio: "4/5",
                overflow: "hidden",
                cursor: "pointer",
                borderRadius: "3px",
                border: "1px solid var(--line)",
                backgroundColor: "var(--bg2)",
              }}
            >
              {featuredItems.map((item, idx) => (
                <div
                  key={item.id}
                  style={{
                    position: "absolute",
                    inset: 0,
                    backgroundImage: `url(${item.mainImageUrl || "/images/product-jacket-001.jpg"})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                    opacity: idx === slideIndex ? 1 : 0,
                    transform: idx === slideIndex ? "scale(1)" : "scale(1.05)",
                    transition: "opacity 0.7s ease-in-out, transform 0.7s ease-in-out",
                    zIndex: idx === slideIndex ? 2 : 1,
                    pointerEvents: idx === slideIndex ? "auto" : "none",
                  }}
                />
              ))}
              <div className="sh" />
            </div>

            <button
              className="ar r"
              id="nx"
              aria-label="Next piece"
              onClick={() => goToSlide("next")}
            >
              &rsaquo;
            </button>

            {/* Pagination & auto-slide indicators */}
            <div
              className="ind"
              style={{
                marginTop: "14px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "12px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                {featuredItems.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => goToSlide(idx)}
                    aria-label={`Go to slide ${idx + 1}`}
                    style={{
                      width: idx === slideIndex ? "24px" : "7px",
                      height: "7px",
                      borderRadius: "4px",
                      backgroundColor: idx === slideIndex ? "var(--gold)" : "rgba(138, 109, 47, 0.3)",
                      transition: "all 0.4s ease",
                      border: "none",
                      padding: 0,
                      cursor: "pointer",
                    }}
                  />
                ))}
              </div>
              <span
                className="cap"
                id="cp"
                style={{
                  fontSize: "11px",
                  letterSpacing: "0.1em",
                  opacity: 0.75,
                  fontWeight: 500,
                }}
              >
                {String(slideIndex + 1).padStart(2, "0")} / {String(featuredItems.length).padStart(2, "0")}
              </span>
            </div>
          </div>

          <div className="info" id="info">
            <div className="eyebrow">Featured Piece</div>
            <h3 style={{ transition: "all 0.3s ease" }}>{currentFeatured.name}</h3>
            <div className="price">{inr(currentFeatured.price)}</div>
            {currentFeatured.inventoryQuantity !== undefined && (
              <div
                style={{
                  fontSize: "11px",
                  fontWeight: 500,
                  letterSpacing: "0.06em",
                  color: "var(--mar)",
                  marginTop: "-8px",
                  marginBottom: "12px",
                }}
              >
                {formatStockLabel(currentFeatured.inventoryQuantity)}
              </div>
            )}
            <p>
              {currentFeatured.description ||
                "Handwoven Pochampally Ikat, cut in a clean contemporary silhouette and made to order."}
            </p>
            <dl>
              <div>
                <dt>Fabric</dt>
                <span>{currentFeatured.clothName || "Pochampally Ikat"}</span>
              </div>
              <div>
                <dt>Craft</dt>
                <span>{currentFeatured.craftStory ? "Artisan Handwoven" : "Double Ikat"}</span>
              </div>
            </dl>
            <button className="btn s" id="vp" onClick={() => openPdp(currentFeatured)}>
              View Piece
            </button>
          </div>
        </div>

        {/* OUR COLLECTION */}
        <section id="shop" style={{ paddingTop: "20px" }}>
          <div className="wrap">
            <div className="hd">
              <h2>Our Collection</h2>
              <div className="chips" id="chips">
                {["All", ...CATS].map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`chip ${flt === c ? "on" : ""}`}
                    onClick={() => selectFilter(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <select
                id="so"
                aria-label="Sort"
                value={srt}
                onChange={(e) => setSrt(e.target.value)}
              >
                <option value="n">Newest</option>
                <option value="l">Price: low to high</option>
                <option value="h">Price: high to low</option>
              </select>
            </div>

            <div className="grid" id="gr">
              {filteredProducts.length === 0 ? (
                <div className="empty">No pieces match your search.</div>
              ) : (
                filteredProducts.map((p) => {
                  const isSoldOut =
                    p.inventoryQuantity !== undefined &&
                    p.inventoryQuantity !== null &&
                    Number(p.inventoryQuantity) <= 0;
                  return (
                  <div key={p.id} className="card">
                    <div className="tile" onClick={() => openPdp(p)}>
                      <div
                        className="h"
                        style={{
                          backgroundImage: `url(${p.mainImageUrl || prodUrls[p.id]?.h || "/images/product-jacket-001.jpg"})`,
                          backgroundSize: "cover",
                          backgroundPosition: "center",
                          opacity: isSoldOut ? 0.65 : 1,
                        }}
                      />
                      <i
                        className="sw"
                        style={{
                          backgroundImage: `url(${p.images?.[1] || p.mainImageUrl || "/images/weave-texture.jpg"})`,
                          backgroundSize: "cover",
                          backgroundPosition: "center",
                        }}
                      />
                      {isSoldOut ? (
                        <span
                          className="tag"
                          style={{ backgroundColor: "#2a1a12", color: "#ffffff" }}
                        >
                          SOLD OUT
                        </span>
                      ) : p.tag ? (
                        <span className="tag">{p.tag}</span>
                      ) : null}
                      {(() => {
                        const prodId = p.rawId || (parseInt(p.id.replace("p", "")) + 1);
                        const active = isWishlisted(prodId);
                        return (
                          <button
                            className={`wish ${active ? "on" : ""}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleWishlist({
                                id: prodId,
                                name: p.name,
                                price: p.price,
                                imageUrl: p.mainImageUrl || prodUrls[p.id]?.h || "/images/product-jacket-001.jpg",
                                slug: p.slug,
                                category: p.cats[0] || "Ikat Shirts",
                              });
                            }}
                            aria-label="Wishlist"
                          >
                            {active ? "\u2665" : "\u2661"}
                          </button>
                        );
                      })()}
                    </div>
                    <h4>{p.name}</h4>
                    <div className="pr">{inr(p.price)}</div>
                    {p.inventoryQuantity !== undefined && (
                      <div className="stock-note">
                        {formatStockLabel(p.inventoryQuantity)}
                      </div>
                    )}
                    <button
                      className="add"
                      disabled={isSoldOut}
                      style={{
                        opacity: isSoldOut ? 0.55 : 1,
                        cursor: isSoldOut ? "not-allowed" : "pointer",
                      }}
                      onClick={() => openPdp(p)}
                    >
                      {isSoldOut ? "Sold Out" : "Add to bag"}
                    </button>
                  </div>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* 4. ROOTS OF NAADE */}
        <section className="roots" id="roots">
          <div className="g">
            <div className="tx">
              <div className="eyebrow">The Roots of NAADE</div>
              <h2>Rooted in Tradition. Designed for Tomorrow.</h2>
              <p>
                From the looms of Pochampally to your wardrobe, every thread carries a story of culture, craftsmanship and identity.
              </p>
              <button
                className="btn"
                onClick={() => {
                  const el = document.querySelector(".vals");
                  if (el) el.scrollIntoView({ behavior: "smooth" });
                  showToast("Pochampally Ikat: Handwoven by master weavers in Telangana");
                }}
              >
                Discover Our Craft
              </button>
            </div>
            <div
              className="pn"
              id="pn"
              style={{
                backgroundImage: `linear-gradient(rgba(47,17,21,.35), rgba(47,17,21,.35)), url(${rootsBg || ""})`,
              }}
            >
              <i>Weaver and loom photography to come</i>
            </div>
          </div>
        </section>

        {/* 5. VALUES */}
        <section>
          <div className="wrap vals">
            <div>
              <b>01</b>
              <h3>Authentic Handloom Craft</h3>
              <p>Woven by hand on traditional looms.</p>
            </div>
            <div>
              <b>02</b>
              <h3>Distinctive Ikat Patterns</h3>
              <p>Yarn resist-dyed before it is woven.</p>
            </div>
            <div>
              <b>03</b>
              <h3>Tradition Reimagined</h3>
              <p>Heritage cloth, contemporary cut.</p>
            </div>
          </div>
        </section>

        {/* 6. NEWSLETTER */}
        <section className="news">
          <div className="wrap">
            <div className="eyebrow">The NAADE Letter</div>
            <h2>New weaves, delivered occasionally.</h2>
            <form
              id="nf"
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const input = form.querySelector('input[type="email"]') as HTMLInputElement;
                const email = input?.value;
                try {
                  const res = await fetch("/api/newsletter", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email }),
                  });
                  const data = await res.json();
                  showToast(data.message || "Thank you for subscribing to The NAADE Letter.");
                } catch {
                  showToast("Thank you for subscribing to The NAADE Letter.");
                }
                form.reset();
              }}
            >
              <input type="email" required placeholder="Your email address" />
              <button type="submit" className="btn s">
                Subscribe
              </button>
            </form>
          </div>
        </section>
      </main>

      {/* PRODUCT DETAIL OVERLAY MODAL */}
      <div className={`ov ${activePdp ? "on" : ""}`} id="ov">
        <div className="wrap">
          <button className="ib" id="bk" style={{ marginTop: "18px" }} onClick={() => setActivePdp(null)}>
            &larr; Back to collection
          </button>
          {activePdp && (
            <div className="pd" id="pd">
              <div>
                <div className="zoom" id="zm">
                  <div
                    id="zi"
                    className={activeTab === 0 && !activePdp.mainImageUrl ? "p0" : ""}
                    style={{
                      backgroundImage:
                        activeTab === 0
                          ? (activePdp.mainImageUrl ? `url(${activePdp.mainImageUrl})` : "")
                          : activeTab === 1
                          ? `url(${activePdp.images?.[1] || activePdp.mainImageUrl || U(activePdp.s, 900, 1125, 2.2)})`
                          : activeTab === 2
                          ? `url(${activePdp.images?.[2] || activePdp.mainImageUrl || U(activePdp.s, 900, 1125, 0.9)})`
                          : "",
                      backgroundSize: activePdp.mainImageUrl ? "cover" : undefined,
                      backgroundPosition: "center",
                    }}
                  />
                </div>
                <div className="th">
                  {["Photo", "Fabric", "Weave"].map((n, i) => (
                    <div
                      key={n}
                      className="tb"
                      title={n}
                      onClick={() => setActiveTab(i)}
                      style={{
                        background:
                          i === 0
                            ? (activePdp.mainImageUrl ? `url(${activePdp.mainImageUrl}) center/cover` : "var(--bg2)")
                            : i === 1
                            ? `url(${activePdp.images?.[1] || activePdp.mainImageUrl || U(activePdp.s, 120, 150, 2.2)}) center/cover`
                            : i === 2
                            ? `url(${activePdp.images?.[2] || activePdp.mainImageUrl || U(activePdp.s, 120, 150, 0.9)}) center/cover`
                            : "var(--bg2)",
                        border: activeTab === i ? "1px solid var(--gold)" : "1px solid var(--line)",
                      }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="eyebrow">Pochampally Ikat</div>
                <h2>{activePdp.name}</h2>
                <div style={{ color: "var(--gold)", fontSize: "20px", marginBottom: "4px" }}>
                  {inr(activePdp.price)}
                </div>
                {activePdp.inventoryQuantity !== undefined && (
                  <div
                    style={{
                      color: "var(--mar)",
                      fontSize: "12px",
                      fontWeight: 500,
                      letterSpacing: "0.05em",
                      marginBottom: "12px",
                    }}
                  >
                    {formatStockLabel(activePdp.inventoryQuantity)}
                  </div>
                )}
                <p>
                  {activePdp.description ||
                    `Handwoven Pochampally Ikat in ${CN[activePdp.s % 6].toLowerCase()}, cut in a clean contemporary silhouette and made to order for you.`}
                </p>
                {activePdp.craftStory && (
                  <p style={{ fontSize: "13px", opacity: 0.8, marginTop: "6px" }}>
                    {activePdp.craftStory}
                  </p>
                )}

                <div className="lab">Size</div>
                <div className="sizes">
                  {["S", "M", "L", "XL"].map((s) => (
                    <button
                      key={s}
                      className={`sz ${pdpSize === s && !customEnabled ? "on" : ""}`}
                      onClick={() => {
                        setPdpSize(s);
                        setCustomEnabled(false);
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>

                <label style={{ fontSize: "13px", display: "block", marginTop: "14px" }}>
                  <input
                    type="checkbox"
                    id="cmk"
                    checked={customEnabled}
                    onChange={(e) => setCustomEnabled(e.target.checked)}
                  />{" "}
                  Custom measurements
                </label>
                <div className={`cm ${customEnabled ? "on" : ""}`} id="cm">
                  <input
                    id="m1"
                    placeholder="Chest in"
                    value={measurements.m1}
                    onChange={(e) => setMeasurements({ ...measurements, m1: e.target.value })}
                  />
                  <input
                    id="m2"
                    placeholder="Waist in"
                    value={measurements.m2}
                    onChange={(e) => setMeasurements({ ...measurements, m2: e.target.value })}
                  />
                  <input
                    id="m3"
                    placeholder="Length in"
                    value={measurements.m3}
                    onChange={(e) => setMeasurements({ ...measurements, m3: e.target.value })}
                  />
                </div>

                <div className="lab">Quantity</div>
                {(() => {
                  const maxStock =
                    activePdp.inventoryQuantity !== undefined &&
                    activePdp.inventoryQuantity !== null
                      ? Math.max(0, Number(activePdp.inventoryQuantity))
                      : 99;
                  const outOfStock = maxStock <= 0;
                  return (
                    <>
                      <span className="q">
                        <button
                          id="qm"
                          disabled={outOfStock || pdpQty <= 1}
                          style={{ opacity: outOfStock || pdpQty <= 1 ? 0.4 : 1 }}
                          onClick={() => setPdpQty(Math.max(1, pdpQty - 1))}
                        >
                          &minus;
                        </button>
                        <span id="qv">{pdpQty}</span>
                        <button
                          id="qp"
                          disabled={outOfStock || pdpQty >= maxStock}
                          style={{ opacity: outOfStock || pdpQty >= maxStock ? 0.4 : 1 }}
                          onClick={() => setPdpQty(Math.min(maxStock, pdpQty + 1))}
                        >
                          +
                        </button>
                      </span>
                      {!outOfStock && pdpQty >= maxStock && (
                        <div style={{ fontSize: "11px", color: "var(--mar)", marginTop: "6px" }}>
                          Max available selected (Only {maxStock} {maxStock === 1 ? "piece" : "pieces"} left)
                        </div>
                      )}

                      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", margin: "24px 0" }}>
                        <button
                          className="btn s"
                          id="ac"
                          disabled={outOfStock}
                          style={{ opacity: outOfStock ? 0.5 : 1 }}
                          onClick={() => handleAddToCart({ openDrawer: true, showToastMsg: true })}
                        >
                          {outOfStock ? "Sold Out" : "Add to Cart"}
                        </button>
                        <button
                          className="btn"
                          id="bn"
                          disabled={outOfStock}
                          style={{ opacity: outOfStock ? 0.5 : 1 }}
                          onClick={handleBuyNow}
                        >
                          {outOfStock ? "Sold Out" : "Buy Now"}
                        </button>
                      </div>
                    </>
                  );
                })()}

                <details open>
                  <summary>Product information</summary>
                  <p>Made to order. Lined, finished with antique gold buttons.</p>
                </details>
                <details>
                  <summary>Fabric and craftsmanship</summary>
                  <p>Hand-tied, resist-dyed yarn woven on a traditional Pochampally loom.</p>
                </details>
                <details>
                  <summary>Shipping</summary>
                  <p>Complimentary Free Shipping on all orders across India. Handcrafted and dispatched after quality check.</p>
                </details>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default NaadePrototypeView;
