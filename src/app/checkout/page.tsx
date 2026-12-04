"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import Script from "next/script";
import { useRouter } from "next/navigation";
import type { Product } from "@/db/schema";
import { useCart } from "@/lib/cart-context";
import { formatPrice, formatStockLabel } from "@/lib/format";
import { formatCategoryLabel } from "@/lib/categories";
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

const ACTIVE_ENQUIRY_KEY = "naade_active_enquiry_v1";
const WHATSAPP_NUMBER = "918555909550";

function buildWhatsAppEnquiryUrl(order: {
  orderNumber: string;
  customerName: string;
  phone: string;
  city: string;
  state: string;
  pincode: string;
  total: number;
  items?: Array<{
    productName: string;
    size?: string | null;
    isMadeToMeasure?: boolean;
    quantity: number;
    price: number;
  }>;
}) {
  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://naade.shop";
  const lines = [
    "Hello NAADE, I would like to enquire availability for my order:",
    "",
    `Order Ref: ${order.orderNumber}`,
    `Customer: ${order.customerName}`,
    `Phone: ${order.phone}`,
    `Location: ${order.city}, ${order.state} - ${order.pincode}`,
    "",
    "Items:",
    ...(order.items || []).map((it) => {
      const spec = it.isMadeToMeasure
        ? "Bespoke Measurement"
        : it.size || "Free Size";
      return `- ${it.productName} (${spec}) x${it.quantity} - INR ${(it.price * it.quantity).toLocaleString("en-IN")}`;
    }),
    "",
    `Total: INR ${order.total.toLocaleString("en-IN")}`,
    `Order Link: ${origin}/checkout?enquiry=${encodeURIComponent(order.orderNumber)}`,
  ];
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
}

type EnquiryOrderItem = {
  id?: number;
  productId?: number | null;
  productName: string;
  category?: string;
  price: number;
  quantity: number;
  size?: string | null;
  isMadeToMeasure?: boolean;
  imageUrl?: string | null;
};

type EnquiryOrder = {
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  total: number;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  items?: EnquiryOrderItem[];
};

export default function CheckoutPage() {
  const { items, subtotal, isLoaded, addItem, clearCart } = useCart();
  const router = useRouter();

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submittingEnquiry, setSubmittingEnquiry] = useState(false);
  const [initiatingPayment, setInitiatingPayment] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [showMobileSummary, setShowMobileSummary] = useState(false);

  const [enquiryOrder, setEnquiryOrder] = useState<EnquiryOrder | null>(null);
  const [suggestedProducts, setSuggestedProducts] = useState<Product[]>([]);
  const [addedSuggestId, setAddedSuggestId] = useState<number | null>(null);

  const total = enquiryOrder ? enquiryOrder.total : subtotal;
  const canSubmit = useMemo(() => items.length > 0, [items]);

  const fetchEnquiryStatus = useCallback(async (orderNumber: string) => {
    try {
      const res = await fetch(
        `/api/checkout/enquire?orderNumber=${encodeURIComponent(orderNumber)}&_t=${Date.now()}`,
        { cache: "no-store" },
      );
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.order) {
        setEnquiryOrder(data.order);
        if (data.order.paymentStatus === "PAID") {
          try {
            localStorage.removeItem(ACTIVE_ENQUIRY_KEY);
          } catch {}
        }
        return data.order as EnquiryOrder;
      }
    } catch {
      // ignore transient network errors
    }
    return null;
  }, []);

  // Load saved enquiry from URL (?enquiry=NAADE-...) or localStorage + load suggested products
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlEnquiry = params.get("enquiry")?.trim();
      let targetOrderNum = urlEnquiry || "";
      if (!targetOrderNum) {
        try {
          targetOrderNum = localStorage.getItem(ACTIVE_ENQUIRY_KEY) || "";
        } catch {}
      }
      if (targetOrderNum) {
        fetchEnquiryStatus(targetOrderNum);
      }
    }

    fetch("/api/products")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.products)) {
          setSuggestedProducts(data.products);
        }
      })
      .catch(() => {});
  }, [fetchEnquiryStatus]);

  // Poll live order approval status every 4 seconds while waiting on ENQUIRY
  useEffect(() => {
    if (!enquiryOrder || enquiryOrder.orderStatus !== "ENQUIRY") return;
    const timer = setInterval(() => {
      fetchEnquiryStatus(enquiryOrder.orderNumber);
    }, 4000);
    return () => clearInterval(timer);
  }, [enquiryOrder, fetchEnquiryStatus]);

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

  async function handleEnquireAvailability() {
    setNotice(null);
    if (!validate() || !canSubmit) return;
    setSubmittingEnquiry(true);

    try {
      const res = await fetch("/api/checkout/enquire", {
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
              slug: String(i.slug || "ikat-piece"),
              name: String(i.name || "Handcrafted Ikat Piece"),
              category: String(i.category || "Silk Sarees"),
              price: Number(i.price) || 0,
              imageUrl: String(i.imageUrl || ""),
              size: i.size || "Free Size",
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
        setNotice(data.error || "Unable to send availability enquiry. Please try again.");
        setSubmittingEnquiry(false);
        return;
      }

      if (data?.order) {
        setEnquiryOrder(data.order);
      } else {
        await fetchEnquiryStatus(data.orderNumber);
      }

      try {
        localStorage.setItem(ACTIVE_ENQUIRY_KEY, data.orderNumber);
      } catch {}
      if (typeof window !== "undefined") {
        window.history.replaceState(
          null,
          "",
          `/checkout?enquiry=${encodeURIComponent(data.orderNumber)}`,
        );
        const redirectTarget =
          data.whatsappUrl ||
          buildWhatsAppEnquiryUrl({
            orderNumber: data.orderNumber,
            customerName: form.fullName.trim(),
            phone: form.phone.trim(),
            city: form.city.trim(),
            state: form.state.trim(),
            pincode: form.pincode.trim(),
            total: data.total ?? total,
            items: data.order?.items,
          });
        window.location.assign(redirectTarget);
      }
    } catch {
      setNotice("Network error sending availability enquiry. Please try again.");
    } finally {
      setSubmittingEnquiry(false);
    }
  }

  async function handlePayApprovedOrder() {
    if (!enquiryOrder || enquiryOrder.orderStatus !== "APPROVED") {
      setNotice("Payment cannot start until store availability is approved.");
      return;
    }

    setNotice(null);
    setInitiatingPayment(true);

    try {
      const res = await fetch("/api/checkout/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber: enquiryOrder.orderNumber,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setNotice(data.error || "Unable to initiate payment. Please refresh approval status.");
        setInitiatingPayment(false);
        await fetchEnquiryStatus(enquiryOrder.orderNumber);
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
            const existingScript = document.querySelector('script[src*="checkout.razorpay.com"]');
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
          description: "Wear the Legacy — Pochampally Ikat Handloom Fashion",
          image: "/images/naade-logo.jpg",
          order_id: data.razorpayOrderId,
          prefill: {
            name: enquiryOrder.customerName,
            email: enquiryOrder.email,
            contact: enquiryOrder.phone,
          },
          theme: {
            color: "#2a1a12",
          },
          modal: {
            ondismiss: function () {
              setInitiatingPayment(false);
            },
          },
          handler: async function (response: any) {
            setInitiatingPayment(true);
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
            try {
              localStorage.removeItem(ACTIVE_ENQUIRY_KEY);
            } catch {}
            clearCart();
            router.push(`/order-confirmation/${data.orderNumber}?paid=true`);
          },
        });

        rzp.on("payment.failed", function (resp: any) {
          setNotice(resp.error?.description || "Payment was not completed. Please try again.");
          setInitiatingPayment(false);
        });

        rzp.open();
        return;
      }

      try {
        localStorage.removeItem(ACTIVE_ENQUIRY_KEY);
      } catch {}
      clearCart();
      if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
      } else {
        router.push(`/order-confirmation/${data.orderNumber}`);
      }
    } catch {
      setNotice("Something went wrong connecting to Razorpay. Please try again.");
      setInitiatingPayment(false);
    }
  }

  function handleResetEnquiry() {
    setEnquiryOrder(null);
    setNotice(null);
    try {
      localStorage.removeItem(ACTIVE_ENQUIRY_KEY);
    } catch {}
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", "/checkout");
    }
  }

  function handleAddSuggested(p: Product) {
    const maxStock = Math.max(0, Number(p.inventoryQuantity) || 0);
    if (maxStock <= 0) return;
    addItem({
      productId: p.id,
      slug: p.slug,
      name: p.name,
      category: formatCategoryLabel(p.category),
      price: p.price,
      imageUrl: p.mainImageUrl,
      size: p.availableSizes?.[0] || "Free Size",
      isMadeToMeasure: false,
      measurements: null,
      quantity: 1,
      maxQuantity: maxStock,
    });
    setAddedSuggestId(p.id);
    setTimeout(() => {
      setAddedSuggestId((prev) => (prev === p.id ? null : prev));
    }, 1800);
  }

  const renderSuggestedProducts = () => {
    if (displayedSuggestions.length === 0) return null;
    return (
      <section
        aria-label="Suggested handloom products"
        className="relative z-10 w-full mt-12 sm:mt-16 border-t border-[var(--line)] pt-10 pb-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
          <div>
            <span className="eyebrow block mb-1">Curated For You</span>
            <h2 className="font-serif-display text-2xl sm:text-3xl text-[var(--ink)]">
              You May Also Like
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--gold)] hover:underline"
          >
            Browse All Pieces &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {displayedSuggestions.map((p) => {
            const outOfStock = Number(p.inventoryQuantity) <= 0;
            const justAdded = addedSuggestId === p.id;
            return (
              <div
                key={p.id}
                className="flex flex-col justify-between border border-[var(--line)] bg-[var(--bg)] p-3 transition-shadow hover:shadow-sm"
              >
                <div>
                  <Link
                    href={`/product/${p.slug}`}
                    className="relative block aspect-[3/4] w-full overflow-hidden bg-[var(--bg2)]"
                  >
                    <Image
                      src={p.mainImageUrl || "/images/hero.jpg"}
                      alt={p.name}
                      fill
                      sizes="(max-width: 768px) 50vw, 25vw"
                      unoptimized={p.mainImageUrl?.startsWith("data:")}
                      className="object-cover transition-transform duration-500 hover:scale-105"
                    />
                  </Link>
                  <p className="mt-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--gold)]">
                    {formatCategoryLabel(p.category)}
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
                    ? "Out of Stock"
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

  if (items.length === 0 && !enquiryOrder) {
    return (
      <main className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 sm:py-20 lg:px-10">
        <div className="flex flex-col items-center text-center py-8">
          <h1 className="font-serif-display text-3xl">Your bag is empty</h1>
          <p className="mt-3 text-sm opacity-60">
            Add sarees or handloom pieces to your bag before enquiring availability.
          </p>
          <div className="mt-8">
            <LinkButton href="/shop">Continue Shopping</LinkButton>
          </div>
        </div>
        {renderSuggestedProducts()}
      </main>
    );
  }

  const displayItems: Array<{
    key: string;
    name: string;
    price: number;
    quantity: number;
    size?: string | null;
    isMadeToMeasure?: boolean;
    imageUrl?: string | null;
  }> = enquiryOrder?.items?.length
    ? enquiryOrder.items.map((it, idx) => ({
        key: String(it.id || idx),
        name: it.productName,
        price: it.price,
        quantity: it.quantity,
        size: it.size,
        isMadeToMeasure: it.isMadeToMeasure,
        imageUrl: it.imageUrl,
      }))
    : items.map((it) => ({
        key: it.cartItemId,
        name: it.name,
        price: it.price,
        quantity: it.quantity,
        size: it.size,
        isMadeToMeasure: it.isMadeToMeasure,
        imageUrl: it.imageUrl,
      }));

  const isEnquiryPending = enquiryOrder?.orderStatus === "ENQUIRY";
  const isApproved = enquiryOrder?.orderStatus === "APPROVED";
  const isUnavailable =
    enquiryOrder?.orderStatus === "UNAVAILABLE" ||
    enquiryOrder?.orderStatus === "CANCELLED";

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-10 lg:px-10 lg:py-14 pb-16">
        {/* HEADER */}
        <div className="mb-6 sm:mb-8">
          <div className="flex items-center gap-2 mb-1">
            <span className="eyebrow">Availability Check &amp; Express Checkout</span>
            <span className="text-[10px] text-[var(--gold)] font-medium">
              • Store Verified
            </span>
          </div>
          <h1 className="font-serif-display text-2xl sm:text-4xl text-[var(--ink)]">
            {enquiryOrder ? "Enquiry & Order Approval" : "Enquire & Complete Order"}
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
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              <span>
                {showMobileSummary ? "Hide order summary" : "Show order summary"} ({displayItems.length})
              </span>
              <span className="text-[10px]">{showMobileSummary ? "▲" : "▼"}</span>
            </div>
            <span className="font-bold text-sm text-[var(--ink)]">{formatPrice(total)}</span>
          </button>

          {showMobileSummary && (
            <div className="p-4 pt-2 border-t border-[var(--line)] space-y-4">
              <div className="divide-y divide-[var(--line)]">
                {displayItems.map((item) => (
                  <div key={item.key} className="py-3 flex items-center justify-between gap-3 text-xs">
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
                            ? "Bespoke Measurement"
                            : item.size
                              ? `Size: ${item.size}`
                              : "Free Size"}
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
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span className="text-[var(--gold)] font-medium">Complimentary</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[var(--line)] font-bold text-sm">
                  <span>Total Amount</span>
                  <span className="text-[var(--gold)]">{formatPrice(total)}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 2-COLUMN CHECKOUT LAYOUT */}
        <div className="flex flex-col lg:flex-row items-start gap-8 w-full">
          {/* LEFT: ENQUIRY OR DELIVERY FORM + PAYMENT GATE */}
          <div className="flex flex-col gap-6 w-full flex-1 min-w-0">
            {!enquiryOrder ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleEnquireAvailability();
                }}
                className="flex flex-col gap-6 w-full"
                noValidate
              >
                {/* STEP 1: DELIVERY ADDRESS */}
                <div className="w-full border border-[var(--line)] bg-[var(--bg2)]/30 p-4 sm:p-6 lg:p-7">
                  <div className="flex items-center justify-between border-b border-[var(--line)] pb-3 mb-5">
                    <h2 className="font-serif-display text-lg sm:text-xl text-[var(--ink)]">
                      1. Delivery Information
                    </h2>
                    <span className="text-[11px] uppercase tracking-wider text-[var(--gold)] font-medium">
                      Step 1 of 3
                    </span>
                  </div>

                  <div className="flex flex-col gap-4 w-full">
                    <Field
                      label="Full Name"
                      value={form.fullName}
                      error={errors.fullName}
                      placeholder="e.g. Ananya Reddy"
                      autoComplete="name"
                      onChange={(v) => update("fullName", v)}
                    />
                    <div className="flex flex-col sm:flex-row gap-4 w-full">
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
                    <Field
                      label="Street Address / House No."
                      value={form.address}
                      error={errors.address}
                      autoComplete="street-address"
                      placeholder="Flat / House No., Apartment, Street, Landmark"
                      onChange={(v) => update("address", v)}
                    />
                    <div className="flex flex-col sm:flex-row gap-4 w-full">
                      <Field
                        label="City"
                        value={form.city}
                        error={errors.city}
                        autoComplete="address-level2"
                        placeholder="e.g. Hyderabad"
                        onChange={(v) => update("city", v)}
                      />
                      <Field
                        label="State"
                        value={form.state}
                        error={errors.state}
                        autoComplete="address-level1"
                        placeholder="e.g. Telangana"
                        onChange={(v) => update("state", v)}
                      />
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

                {notice && (
                  <div className="p-4 bg-[var(--mar)]/10 border border-[var(--mar)] text-[var(--mar)] text-xs sm:text-sm flex items-start gap-2.5">
                    <span className="text-base leading-none">⚠️</span>
                    <span>{notice}</span>
                  </div>
                )}

                {/* STEP 2: ENQUIRE AVAILABILITY BEFORE PAYING */}
                <div className="border border-[var(--line)] bg-[var(--bg2)]/30 p-4 sm:p-6 lg:p-7">
                  <div className="flex items-center justify-between border-b border-[var(--line)] pb-3 mb-4">
                    <h2 className="font-serif-display text-lg sm:text-xl text-[var(--ink)]">
                      2. Enquire Availability Before Payment
                    </h2>
                    <span className="text-[11px] uppercase tracking-wider text-[var(--gold)] font-medium">
                      Step 2 of 3
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm opacity-80 leading-relaxed mb-5">
                    Every NAADE handloom saree and piece is woven in limited numbers.
                    Clicking <strong>Enquire Availability</strong> saves your order reference and
                    redirects you to our WhatsApp (<strong>+91 85559 09550</strong>) to confirm
                    stock — once approved by our store, payment will unlock on this page.
                  </p>

                  <button
                    type="submit"
                    disabled={submittingEnquiry}
                    style={{ backgroundColor: "#2a1a12", color: "#ffffff" }}
                    className="w-full min-h-[54px] py-4 px-6 !text-white bg-[#2a1a12] hover:bg-black font-semibold text-xs sm:text-sm tracking-[0.14em] uppercase transition-all flex items-center justify-center gap-2.5 shadow-lg disabled:opacity-50 cursor-pointer"
                  >
                    {submittingEnquiry ? (
                      <span>Redirecting to WhatsApp…</span>
                    ) : (
                      <>
                        <span>Enquire Availability on WhatsApp</span>
                        <span className="text-lg leading-none">&rarr;</span>
                      </>
                    )}
                  </button>

                  {/* LOCKED PAYMENT NOTICE */}
                  <div className="mt-4 p-3.5 border border-dashed border-[var(--line)] bg-[var(--bg)]/60 flex items-center justify-between gap-3 opacity-75">
                    <div className="flex items-center gap-2.5 text-xs">
                      <span>🔒</span>
                      <span>
                        Payment ({formatPrice(total)}) is locked until availability is approved by NAADE.
                      </span>
                    </div>
                    <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 bg-amber-100 text-amber-900">
                      Locked
                    </span>
                  </div>
                </div>
              </form>
            ) : (
              /* ENQUIRY SENT — WAITING FOR ADMIN APPROVAL OR READY TO PAY */
              <div className="border border-[var(--line)] bg-[var(--bg2)]/30 p-5 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-4">
                  <div>
                    <span className="eyebrow block mb-1">Enquiry Reference</span>
                    <p className="font-mono text-base sm:text-lg font-bold text-[var(--ink)]">
                      {enquiryOrder.orderNumber}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 text-xs font-bold uppercase tracking-wider border ${
                      isApproved
                        ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                        : isUnavailable
                          ? "bg-red-50 text-red-700 border-red-300"
                          : "bg-amber-50 text-amber-800 border-amber-300"
                    }`}
                  >
                    {isApproved
                      ? "✓ Approved · Payment Unlocked"
                      : isUnavailable
                        ? "✕ Unavailable"
                        : "⏳ Pending Store Approval"}
                  </span>
                </div>

                {/* STATUS MESSAGE CARD */}
                {isEnquiryPending && (
                  <div className="p-4 border border-amber-300 bg-amber-50/70 text-amber-950 text-xs sm:text-sm space-y-2">
                    <div className="flex items-center gap-2 font-semibold">
                      <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-600 animate-pulse" />
                      <span>Waiting for NAADE Store Availability Approval…</span>
                    </div>
                    <p className="opacity-80 text-xs leading-relaxed">
                      We have received your availability enquiry for{" "}
                      <strong>{formatPrice(enquiryOrder.total)}</strong>. Payment cannot be
                      initiated until our team verifies stock and ticks Approve on your order.
                      This page checks automatically every few seconds.
                    </p>
                  </div>
                )}

                {isApproved && (
                  <div className="p-4 border border-emerald-300 bg-emerald-50/80 text-emerald-950 text-xs sm:text-sm space-y-1.5">
                    <p className="font-semibold">
                      ✓ Availability Confirmed &amp; Approved!
                    </p>
                    <p className="opacity-80 text-xs">
                      Your handloom pieces are reserved. You can now initiate payment safely via Razorpay below.
                    </p>
                  </div>
                )}

                {isUnavailable && (
                  <div className="p-4 border border-red-300 bg-red-50/80 text-red-900 text-xs sm:text-sm space-y-2">
                    <p className="font-semibold">
                      ✕ Pieces Currently Unavailable
                    </p>
                    <p className="opacity-80 text-xs">
                      Unfortunately this weave is currently out of stock. Please explore other sarees &amp; dresses or message @naade_handloom on Instagram.
                    </p>
                  </div>
                )}

                <div className="text-xs grid sm:grid-cols-2 gap-3 p-3.5 border border-[var(--line)] bg-[var(--bg)]">
                  <div>
                    <p className="uppercase tracking-wider text-[10px] opacity-55">Customer</p>
                    <p className="font-medium mt-0.5">{enquiryOrder.customerName}</p>
                    <p className="opacity-70">{enquiryOrder.phone} &bull; {enquiryOrder.email}</p>
                  </div>
                  <div>
                    <p className="uppercase tracking-wider text-[10px] opacity-55">Delivery Address</p>
                    <p className="opacity-80 mt-0.5">
                      {enquiryOrder.address}, {enquiryOrder.city}, {enquiryOrder.state}{" "}
                      {enquiryOrder.pincode}
                    </p>
                  </div>
                </div>

                {notice && (
                  <div className="p-4 bg-[var(--mar)]/10 border border-[var(--mar)] text-[var(--mar)] text-xs sm:text-sm flex items-start gap-2.5">
                    <span className="text-base leading-none">⚠️</span>
                    <span>{notice}</span>
                  </div>
                )}

                {/* PAYMENT ACTION (LOCKED UNTIL APPROVED) */}
                <div className="pt-2 space-y-3">
                  {isApproved ? (
                    <button
                      type="button"
                      disabled={initiatingPayment}
                      onClick={handlePayApprovedOrder}
                      style={{ backgroundColor: "#2a1a12", color: "#ffffff" }}
                      className="w-full min-h-[54px] py-4 px-6 !text-white bg-[#2a1a12] hover:bg-black font-semibold text-xs sm:text-sm tracking-[0.14em] uppercase transition-all flex items-center justify-center gap-2.5 shadow-lg disabled:opacity-50 cursor-pointer"
                    >
                      <span>
                        {initiatingPayment
                          ? "Opening Razorpay Gateway…"
                          : `Pay ${formatPrice(enquiryOrder.total)} with Razorpay`}
                      </span>
                      <span className="text-lg leading-none">&rarr;</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={true}
                      className="w-full min-h-[54px] py-4 px-6 bg-neutral-300 text-neutral-600 font-semibold text-xs sm:text-sm tracking-[0.14em] uppercase flex items-center justify-center gap-2 cursor-not-allowed"
                    >
                      <span>
                        {isUnavailable
                          ? "Payment Unavailable"
                          : "🔒 Pay Now Locked — Awaiting Approval"}
                      </span>
                    </button>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs">
                    <a
                      href={buildWhatsAppEnquiryUrl(enquiryOrder)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline font-semibold text-emerald-800 hover:text-emerald-950"
                    >
                      Open on WhatsApp (+91 85559 09550) &rarr;
                    </a>
                    {isEnquiryPending && (
                      <button
                        type="button"
                        disabled={checkingStatus}
                        onClick={async () => {
                          setCheckingStatus(true);
                          await fetchEnquiryStatus(enquiryOrder.orderNumber);
                          setCheckingStatus(false);
                        }}
                        className="underline font-semibold text-[var(--ink)] hover:text-[var(--gold)] cursor-pointer"
                      >
                        {checkingStatus ? "Checking…" : "↻ Check Approval Status Now"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleResetEnquiry}
                      className="underline opacity-65 hover:opacity-100 cursor-pointer ml-auto"
                    >
                      Edit Details / New Enquiry
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: DESKTOP ORDER SUMMARY */}
          <aside className="hidden lg:block w-[380px] xl:w-[420px] shrink-0 h-fit lg:sticky lg:top-24 border border-[var(--line)] bg-[var(--bg)] p-6 shadow-sm">
            <h2 className="font-serif-display text-xl pb-3 border-b border-[var(--line)]">
              Order Summary
            </h2>

            <div className="mt-4 flex flex-col divide-y divide-[var(--line)] max-h-[380px] overflow-y-auto pr-1">
              {displayItems.map((item) => (
                <div key={item.key} className="py-3.5 flex justify-between gap-3 text-sm">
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
                            : "Free Size"}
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
                <span>{formatPrice(total)}</span>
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
