"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import Script from "next/script";
import { useRouter } from "next/navigation";
import type { Product } from "@/db/schema";
import { useCart } from "@/lib/cart-context";
import { formatPrice, formatStockLabel } from "@/lib/format";
import { LinkButton } from "@/components/Button";

type FormState = {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
};

const EMPTY_FORM: FormState = {
  fullName: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
};

export default function CheckoutPage() {
  const { items, subtotal, isLoaded, addItem, clearCart } = useCart();
  const router = useRouter();

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [showMobileSummary, setShowMobileSummary] = useState(false);

  const [suggestedProducts, setSuggestedProducts] = useState<Product[]>([]);
  const [addedSuggestId, setAddedSuggestId] = useState<number | null>(null);

  const total = subtotal;
  const canSubmit = useMemo(() => items.length > 0, [items]);

  useEffect(() => {
    fetch("/api/products")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.products)) {
          setSuggestedProducts(data.products);
        }
      })
      .catch(() => {});
  }, []);

  const displayedSuggestions = useMemo(() => {
    if (suggestedProducts.length === 0) return [];
    const cartProductIds = new Set(items.map((i) => Number(i.productId)));
    const notInCart = suggestedProducts.filter(
      (p) => !cartProductIds.has(Number(p.id)) && p.inventoryQuantity > 0,
    );
    const pool =
      notInCart.length >= 2
        ? notInCart
        : suggestedProducts.filter((p) => p.inventoryQuantity > 0);
    return (pool.length > 0 ? pool : suggestedProducts).slice(0, 4);
  }, [suggestedProducts, items]);

  function update(field: keyof FormState, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  function validate(): boolean {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (form.fullName.trim().length < 2) next.fullName = "Enter your full name";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = "Enter a valid email address";
    const cleanPhone = form.phone.replace(/\D/g, "");
    if (cleanPhone.length < 10) next.phone = "Enter a valid 10-digit mobile number";
    if (form.address.trim().length < 5) next.address = "Enter your delivery address";
    if (form.city.trim().length < 2) next.city = "Enter city";
    if (form.state.trim().length < 2) next.state = "Enter state";
    if (form.pincode.trim().length < 4) next.pincode = "Enter 6-digit pincode";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleAddSuggested(product: Product) {
    const maxStock = Math.max(0, Number(product.inventoryQuantity) || 0);
    if (maxStock <= 0) return;

    const inBag = items
      .filter((i) => Number(i.productId) === Number(product.id))
      .reduce((sum, i) => sum + i.quantity, 0);
    if (inBag >= maxStock) {
      setNotice(`Only ${maxStock} pieces available for ${product.name}.`);
      return;
    }

    const defaultSize =
      Array.isArray(product.availableSizes) && product.availableSizes.length > 0
        ? product.availableSizes[0]
        : "M";

    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      category: product.category,
      price: product.price,
      imageUrl: product.mainImageUrl,
      size: defaultSize,
      isMadeToMeasure: false,
      measurements: null,
      quantity: 1,
      maxQuantity: maxStock,
    });
    setAddedSuggestId(product.id);
    setTimeout(() => {
      setAddedSuggestId((prev) => (prev === product.id ? null : prev));
    }, 2000);
  }

  async function handlePayWithRazorpay() {
    setNotice(null);
    if (!validate() || !canSubmit) return;
    setSubmitting(true);

    try {
      const res = await fetch("/api/checkout/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: {
            fullName: form.fullName.trim(),
            email: form.email.trim(),
            phone: form.phone.trim(),
            address: form.address.trim(),
            city: form.city.trim(),
            state: form.state.trim(),
            pincode: form.pincode.trim(),
          },
          items: items.map((rawItem) => {
            const i = rawItem as any;
            return {
              cartItemId:
                i.cartItemId ||
                `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              productId: Number(i.productId || i.id || 1),
              slug: String(i.slug || "jacket"),
              name: String(i.name || "Handcrafted Ikat Piece"),
              category: String(i.category || "Ikat Jackets"),
              price: Number(i.price) || 0,
              imageUrl: String(i.imageUrl || ""),
              size: i.size || "M",
              isMadeToMeasure: Boolean(i.isMadeToMeasure),
              measurements: i.isMadeToMeasure
                ? {
                    chest: String(i.measurements?.chest || i.customMeasurements?.chest || "38"),
                    waist: String(i.measurements?.waist || i.customMeasurements?.waist || "32"),
                    shoulder: String(i.measurements?.shoulder || "17"),
                    sleeveLength: String(i.measurements?.sleeveLength || "25"),
                    garmentLength: String(
                      i.measurements?.garmentLength || i.customMeasurements?.length || "28",
                    ),
                    neck: String(i.measurements?.neck || "15"),
                  }
                : null,
              quantity: Math.max(1, Number(i.quantity) || 1),
            };
          }),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setNotice(data.error || "Unable to initiate order. Please try again.");
        setSubmitting(false);
        return;
      }

      try {
        localStorage.setItem(
          "naade_last_order",
          JSON.stringify({
            orderNumber: data.orderNumber,
            total: data.total,
            date: new Date().toISOString(),
          }),
        );
      } catch {}

      if (typeof window !== "undefined" && data.razorpayOrderId) {
        if (!(window as any).Razorpay) {
          await new Promise<void>((resolve, reject) => {
            const existingScript = document.querySelector(
              'script[src*="checkout.razorpay.com"]',
            );
            if (existingScript && (window as any).Razorpay) return resolve();
            const script = document.createElement("script");
            script.src = "https://checkout.razorpay.com/v1/checkout.js";
            script.async = true;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error("Failed to load Razorpay SDK"));
            document.body.appendChild(script);
          });
        }
        const rzp = new (window as any).Razorpay({
          key: data.razorpayKey || "rzp_live_U20A0XYBIMGZTI",
          amount: data.amountInPaise,
          currency: "INR",
          name: "NAADE",
          description: "Wear the Legacy — Contemporary Pochampally Ikat",
          image: "/images/naade-logo.jpg",
          order_id: data.razorpayOrderId,
          prefill: {
            name: form.fullName.trim(),
            email: form.email.trim(),
            contact: form.phone.trim(),
          },
          theme: {
            color: "#2a1a12",
          },
          modal: {
            ondismiss: function () {
              setSubmitting(false);
            },
          },
          handler: async function (response: any) {
            setSubmitting(true);
            try {
              await fetch("/api/checkout/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  orderNumber: data.orderNumber,
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                }),
              });
            } catch (err) {
              console.warn("Signature verification warning:", err);
            }
            clearCart();
            router.push(`/order-confirmation/${data.orderNumber}?paid=true`);
          },
        });

        rzp.on("payment.failed", function (resp: any) {
          setNotice(
            resp.error?.description || "Payment was not completed. Please try again.",
          );
          setSubmitting(false);
        });

        rzp.open();
        return;
      }

      clearCart();
      if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
      } else {
        router.push(`/order-confirmation/${data.orderNumber}`);
      }
    } catch {
      setNotice("Something went wrong connecting to Razorpay. Please try again.");
      setSubmitting(false);
    }
  }

  const renderSuggestedProducts = () => {
    if (displayedSuggestions.length === 0) return null;
    return (
      <section
        id="checkout-suggestions"
        className="mt-14 pt-10 border-t border-[var(--line)] w-full clear-both"
      >
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <span className="eyebrow block">Complete Your Wardrobe</span>
            <h2 className="font-serif-display text-2xl sm:text-3xl text-[var(--ink)] mt-1">
              You May Also Like
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-xs font-semibold uppercase tracking-[0.12em] underline hover:text-[var(--gold)]"
          >
            View All &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {displayedSuggestions.map((p) => {
            const outOfStock = Number(p.inventoryQuantity) <= 0;
            const justAdded = addedSuggestId === p.id;
            return (
              <div
                key={p.id}
                className="flex flex-col justify-between border border-[var(--line)] bg-[var(--bg)] p-3"
              >
                <div>
                  <Link
                    href={`/product/${p.slug}`}
                    className="block relative aspect-[3/4] overflow-hidden bg-[var(--bg2)]"
                  >
                    {p.mainImageUrl ? (
                      <Image
                        src={p.mainImageUrl}
                        alt={p.name}
                        fill
                        sizes="(max-width: 768px) 50vw, 25vw"
                        unoptimized={p.mainImageUrl.startsWith("data:")}
                        className={`object-cover transition-transform duration-500 hover:scale-105 ${
                          outOfStock ? "opacity-65" : ""
                        }`}
                      />
                    ) : null}
                    {outOfStock && (
                      <span className="absolute left-2 top-2 bg-[#2a1a12] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
                        Sold Out
                      </span>
                    )}
                  </Link>
                  <p className="mt-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--gold)] capitalize">
                    {p.category}
                  </p>
                  <Link href={`/product/${p.slug}`} className="block">
                    <h3 className="mt-0.5 font-serif-display text-base leading-snug text-[var(--ink)] hover:underline line-clamp-2">
                      {p.name}
                    </h3>
                  </Link>
                  <p className="mt-1 text-xs font-semibold text-[var(--ink)]">
                    {formatPrice(p.price)}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-[var(--mar)]">
                    {formatStockLabel(p.inventoryQuantity)}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() => handleAddSuggested(p)}
                  className="mt-3 w-full border border-[var(--ink)] py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink)] hover:bg-[var(--ink)] hover:text-white transition-colors disabled:opacity-40 cursor-pointer"
                >
                  {outOfStock
                    ? "Sold Out"
                    : justAdded
                      ? "✓ Added to Bag"
                      : "+ Add to Bag"}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    );
  };

  if (!isLoaded) {
    return (
      <main className="mx-auto max-w-[1440px] px-4 py-20 sm:px-6 lg:px-10 text-center">
        <p className="text-sm opacity-60">Loading checkout…</p>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 sm:py-20 lg:px-10">
        <div className="flex flex-col items-center text-center py-8">
          <h1 className="font-serif-display text-3xl">Your bag is empty</h1>
          <p className="mt-3 text-sm opacity-60">
            Add something to your bag before checking out.
          </p>
          <div className="mt-8">
            <LinkButton href="/shop">Continue Shopping</LinkButton>
          </div>
        </div>
        {renderSuggestedProducts()}
      </main>
    );
  }

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-10 lg:px-10 lg:py-14 pb-16">
        {/* HEADER */}
        <div className="mb-6 sm:mb-8">
          <div className="flex items-center gap-2 mb-1">
            <span className="eyebrow">Prepaid Express Checkout</span>
            <span className="text-[10px] text-[var(--gold)] font-medium">
              • 100% Secure
            </span>
          </div>
          <h1 className="font-serif-display text-2xl sm:text-4xl text-[var(--ink)]">
            Complete Your Order
          </h1>
        </div>

        {/* MOBILE ORDER SUMMARY ACCORDION */}
        <div className="lg:hidden mb-6 border border-[var(--line)] bg-[var(--bg2)]/30">
          <button
            type="button"
            onClick={() => setShowMobileSummary((prev) => !prev)}
            className="w-full flex items-center justify-between p-4 text-xs font-medium tracking-wide uppercase"
            aria-expanded={showMobileSummary}
          >
            <div className="flex items-center gap-2 text-[var(--gold)]">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              <span>
                {showMobileSummary ? "Hide order summary" : "Show order summary"} ({items.length})
              </span>
              <span className="text-[10px]">{showMobileSummary ? "▲" : "▼"}</span>
            </div>
            <span className="font-bold text-sm text-[var(--ink)]">{formatPrice(total)}</span>
          </button>

          {showMobileSummary && (
            <div className="p-4 pt-2 border-t border-[var(--line)] space-y-4">
              <div className="divide-y divide-[var(--line)]">
                {items.map((item) => (
                  <div
                    key={item.cartItemId}
                    className="py-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      {item.imageUrl ? (
                        <div className="relative w-12 h-14 flex-none bg-[var(--bg2)] overflow-hidden border border-[var(--line)]">
                          <Image
                            src={item.imageUrl}
                            alt={item.name}
                            fill
                            sizes="48px"
                            className="object-cover"
                            unoptimized={item.imageUrl.startsWith("data:")}
                          />
                        </div>
                      ) : null}
                      <div>
                        <p className="font-medium font-serif-display text-sm leading-tight text-[var(--ink)]">
                          {item.name}
                        </p>
                        <p className="opacity-60 text-[11px] mt-0.5">
                          Qty: {item.quantity} &bull;{" "}
                          {item.isMadeToMeasure
                            ? "Custom Sizing"
                            : item.size
                              ? `Size: ${item.size}`
                              : "Standard Fit"}
                        </p>
                      </div>
                    </div>
                    <span className="font-medium text-[var(--gold)] whitespace-nowrap">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-[var(--line)] pt-3 space-y-1.5 text-xs">
                <div className="flex justify-between text-opacity-70">
                  <span>Subtotal</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                <div className="flex justify-between text-opacity-70">
                  <span>Shipping</span>
                  <span className="text-[var(--gold)] font-medium">
                    Complimentary Free Shipping
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[var(--line)] font-bold text-sm">
                  <span>Total Amount</span>
                  <span className="text-[var(--gold)]">{formatPrice(total)}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 2-COLUMN RESPONSIVE LAYOUT */}
        <div className="flex flex-col lg:flex-row items-start gap-8 w-full">
          {/* LEFT: SHIPPING & BUY NOW FORM */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handlePayWithRazorpay();
            }}
            className="flex flex-col gap-6 w-full flex-1 min-w-0"
            noValidate
          >
            {/* STEP 1: DELIVERY ADDRESS */}
            <div className="w-full border border-[var(--line)] bg-[var(--bg2)]/30 p-4 sm:p-6 lg:p-7">
              <div className="flex items-center justify-between border-b border-[var(--line)] pb-3 mb-5">
                <h2 className="font-serif-display text-lg sm:text-xl text-[var(--ink)]">
                  1. Delivery Information
                </h2>
                <span className="text-[11px] uppercase tracking-wider text-[var(--gold)] font-medium">
                  Step 1 of 2
                </span>
              </div>

              <div className="flex flex-col gap-4 w-full">
                <Field
                  label="Full Name"
                  value={form.fullName}
                  error={errors.fullName}
                  placeholder="e.g. Jashwanth Reddy"
                  autoComplete="name"
                  onChange={(v) => update("fullName", v)}
                />

                <div className="flex flex-col sm:flex-row gap-4 w-full">
                  <div className="flex-1 w-full">
                    <Field
                      label="Email Address"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      value={form.email}
                      error={errors.email}
                      placeholder="name@example.com"
                      onChange={(v) => update("email", v)}
                    />
                  </div>
                  <div className="flex-1 w-full">
                    <Field
                      label="Mobile Number"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={form.phone}
                      error={errors.phone}
                      placeholder="10-digit mobile number"
                      onChange={(v) => update("phone", v)}
                    />
                  </div>
                </div>

                <Field
                  label="Street Address / House No."
                  value={form.address}
                  error={errors.address}
                  autoComplete="street-address"
                  placeholder="Flat / House No., Apartment, Street, Landmark"
                  onChange={(v) => update("address", v)}
                />

                <div className="flex flex-col sm:flex-row gap-4 w-full">
                  <div className="flex-1 w-full">
                    <Field
                      label="City"
                      value={form.city}
                      error={errors.city}
                      autoComplete="address-level2"
                      placeholder="e.g. Hyderabad"
                      onChange={(v) => update("city", v)}
                    />
                  </div>
                  <div className="flex-1 w-full">
                    <Field
                      label="State"
                      value={form.state}
                      error={errors.state}
                      autoComplete="address-level1"
                      placeholder="e.g. Telangana"
                      onChange={(v) => update("state", v)}
                    />
                  </div>
                  <div className="flex-1 w-full">
                    <Field
                      label="PIN Code"
                      value={form.pincode}
                      error={errors.pincode}
                      autoComplete="postal-code"
                      inputMode="numeric"
                      placeholder="e.g. 500033"
                      onChange={(v) => update("pincode", v.slice(0, 6))}
                    />
                  </div>
                </div>
              </div>
            </div>

            {notice && (
              <div className="p-4 bg-[var(--mar)]/10 border border-[var(--mar)] text-[var(--mar)] text-xs sm:text-sm flex items-start gap-2.5">
                <span className="text-base leading-none">⚠️</span>
                <span>{notice}</span>
              </div>
            )}

            {/* STEP 2: PAYMENT METHOD & BUY NOW */}
            <div className="border border-[var(--line)] bg-[var(--bg2)]/30 p-4 sm:p-6 lg:p-7">
              <div className="flex items-center justify-between border-b border-[var(--line)] pb-3 mb-4">
                <h2 className="font-serif-display text-lg sm:text-xl text-[var(--ink)]">
                  2. Payment Method
                </h2>
                <span className="text-[11px] uppercase tracking-wider text-[var(--gold)] font-medium">
                  Step 2 of 2
                </span>
              </div>

              <div className="p-4 sm:p-5 border-2 border-[var(--gold)] bg-[var(--bg)] shadow-sm">
                <div className="flex items-start gap-3 sm:gap-4">
                  <div className="w-5 h-5 rounded-full border-2 border-[var(--gold)] flex items-center justify-center shrink-0 mt-0.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-[var(--gold)]" />
                  </div>
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-serif-display font-semibold text-base sm:text-lg text-[var(--ink)]">
                        Razorpay Secure Checkout
                      </span>
                      <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 bg-emerald-950/10 text-emerald-800 border border-emerald-800/20 font-semibold">
                        Instant Payment
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm opacity-75 mt-1 leading-relaxed">
                      Pay securely via UPI (PhonePe, GPay, Paytm), Debit/Credit Card, NetBanking, or Wallets.
                    </p>
                    <div className="flex flex-wrap gap-2 mt-3">
                      <span className="inline-flex items-center px-2.5 py-1 text-[11px] font-medium bg-[var(--bg2)]/50 border border-[var(--line)]">
                        UPI / QR
                      </span>
                      <span className="inline-flex items-center px-2.5 py-1 text-[11px] font-medium bg-[var(--bg2)]/50 border border-[var(--line)]">
                        Cards
                      </span>
                      <span className="inline-flex items-center px-2.5 py-1 text-[11px] font-medium bg-[var(--bg2)]/50 border border-[var(--line)]">
                        NetBanking
                      </span>
                      <span className="inline-flex items-center px-2.5 py-1 text-[11px] font-medium bg-[var(--bg2)]/50 border border-[var(--line)]">
                        Cred / Wallets
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                style={{ backgroundColor: "#2a1a12", color: "#ffffff" }}
                className="w-full mt-6 min-h-[54px] py-4 px-6 !text-white bg-[#2a1a12] hover:bg-black font-semibold text-xs sm:text-sm tracking-[0.14em] uppercase transition-all duration-200 flex items-center justify-center gap-2.5 shadow-lg active:scale-[0.99] disabled:opacity-50 cursor-pointer"
              >
                {submitting ? (
                  <span style={{ color: "#ffffff" }} className="!text-white font-bold">
                    Securing Razorpay Order…
                  </span>
                ) : (
                  <>
                    <span
                      style={{ color: "#ffffff" }}
                      className="!text-white font-bold tracking-[0.12em]"
                    >
                      Buy Now &mdash; {formatPrice(total)}
                    </span>
                    <span style={{ color: "#dfd1b8" }} className="text-lg leading-none font-bold">
                      &rarr;
                    </span>
                  </>
                )}
              </button>

              <div className="mt-4 pt-4 border-t border-[var(--line)] flex flex-wrap items-center justify-center gap-4 text-[11px] opacity-70">
                <span>256-bit SSL Encrypted</span>
                <span>Official Razorpay Verified</span>
                <span>Complimentary Free Express Shipping</span>
              </div>
            </div>
          </form>

          {/* RIGHT: DESKTOP ORDER SUMMARY */}
          <aside className="hidden lg:block w-[380px] xl:w-[420px] shrink-0 h-fit lg:sticky lg:top-24 border border-[var(--line)] bg-[var(--bg)] p-6 shadow-sm">
            <h2 className="font-serif-display text-xl pb-3 border-b border-[var(--line)]">
              Order Summary
            </h2>

            <div className="mt-4 flex flex-col divide-y divide-[var(--line)] max-h-[380px] overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.cartItemId} className="py-3.5 flex justify-between gap-3 text-sm">
                  <div className="flex gap-3">
                    {item.imageUrl ? (
                      <div className="relative w-12 h-16 flex-none bg-[var(--bg2)] overflow-hidden border border-[var(--line)]">
                        <Image
                          src={item.imageUrl}
                          alt={item.name}
                          fill
                          sizes="48px"
                          className="object-cover"
                          unoptimized={item.imageUrl.startsWith("data:")}
                        />
                      </div>
                    ) : null}
                    <div>
                      <p className="font-medium font-serif-display text-base leading-tight text-[var(--ink)]">
                        {item.name}
                      </p>
                      <p className="text-xs opacity-65 mt-1">
                        Qty: {item.quantity} &bull;{" "}
                        {item.isMadeToMeasure
                          ? "Custom Made to Measure"
                          : item.size
                            ? `Size: ${item.size}`
                            : "Standard Fit"}
                      </p>
                    </div>
                  </div>
                  <p className="font-semibold whitespace-nowrap text-[var(--gold)]">
                    {formatPrice(item.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-col gap-2 border-t border-[var(--line)] pt-4 text-sm">
              <div className="flex justify-between">
                <span className="opacity-70">Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-70">Shipping</span>
                <span className="text-[var(--gold)] font-medium">Complimentary</span>
              </div>
              <div className="mt-3 flex justify-between border-t border-[var(--line)] pt-3 text-lg font-serif-display font-medium">
                <span>Total Amount</span>
                <span className="text-[var(--gold)] font-bold">{formatPrice(total)}</span>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[var(--line)] flex justify-between items-center text-xs opacity-75">
              <Link href="/shop" className="underline hover:opacity-100">
                &larr; Back to Shop
              </Link>
              <span>Authentic Pochampally Ikat</span>
            </div>
          </aside>
        </div>

        {/* BOTTOM SUGGESTED PRODUCTS — ALWAYS VISIBLE BELOW CHECKOUT */}
        {renderSuggestedProducts()}
      </main>
    </>
  );
}

function Field({
  label,
  value,
  onChange,
  error,
  placeholder,
  type = "text",
  inputMode,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  type?: string;
  inputMode?: "text" | "email" | "tel" | "numeric";
  autoComplete?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5 w-full">
      <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--gold)]">
        {label}
      </span>
      <input
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full min-h-[46px] border ${
          error ? "border-[var(--mar)] bg-[var(--mar)]/5" : "border-[var(--line)] bg-[var(--bg)]"
        } px-3.5 py-2.5 text-base sm:text-sm outline-none focus:border-[var(--ink)] focus:ring-1 focus:ring-[var(--gold)]/40 transition-colors placeholder:opacity-40 text-[var(--ink)]`}
      />
      {error && (
        <span className="text-[11px] text-[var(--mar)] font-medium mt-0.5 flex items-center gap-1">
          <span>&times;</span> {error}
        </span>
      )}
    </label>
  );
}
