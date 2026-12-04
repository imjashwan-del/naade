"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatDate, formatPrice } from "@/lib/format";
import type { Order, OrderItem } from "@/db/schema";

type OrderWithItems = Order & { items: OrderItem[] };

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [pushingId, setPushingId] = useState<number | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleUpdateEnquiryApproval(
    order: OrderWithItems,
    nextStatus: "APPROVED" | "UNAVAILABLE" | "ENQUIRY",
  ) {
    setUpdatingStatusId(order.id);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderStatus: nextStatus }),
      });
      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === order.id ? { ...o, orderStatus: nextStatus } : o,
          ),
        );
        setMessage(
          nextStatus === "APPROVED"
            ? `Order ${order.orderNumber} approved! Customer can now complete payment.`
            : nextStatus === "UNAVAILABLE"
              ? `Order ${order.orderNumber} marked as unavailable.`
              : `Order ${order.orderNumber} set back to Enquiry pending approval.`,
        );
      } else {
        const data = await res.json().catch(() => null);
        alert(data?.error || "Unable to update order status.");
      }
    } catch {
      alert("Network error updating order approval.");
    } finally {
      setUpdatingStatusId(null);
    }
  }

  async function handleQuickReady(order: OrderWithItems) {
    const ok = window.confirm(
      `Mark order ${order.orderNumber} as READY and push directly to Shiprocket?`
    );
    if (!ok) return;

    setPushingId(order.id);
    setMessage(null);

    try {
      const res = await fetch(`/api/admin/orders/${order.id}/shiprocket`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      const data = await res.json();
      if (res.ok) {
        setMessage(`Order ${order.orderNumber} is READY and sent to Shiprocket!`);
        loadOrders();
      } else {
        alert(data?.error || "Failed to push to Shiprocket.");
      }
    } catch {
      alert("Network error pushing to Shiprocket.");
    } finally {
      setPushingId(null);
    }
  }

  function loadOrders() {
    setLoading(true);
    fetch("/api/admin/orders")
      .then((res) => res.json())
      .then((data) => setOrders(data.orders ?? []))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function handleDeleteSingle(order: OrderWithItems) {
    const confirmDelete = window.confirm(
      `Are you sure you want to permanently delete order ${order.orderNumber} for ${order.customerName}?`
    );
    if (!confirmDelete) return;

    setDeletingId(order.id);
    setMessage(null);

    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setOrders((prev) => prev.filter((o) => o.id !== order.id));
        setSelectedIds((prev) => prev.filter((id) => id !== order.id));
        setMessage(`Order ${order.orderNumber} deleted successfully.`);
      } else {
        const data = await res.json().catch(() => null);
        alert(data?.error || "Failed to delete order.");
      }
    } catch {
      alert("Network error deleting order.");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleDeleteSelected() {
    if (selectedIds.length === 0) return;
    const confirmDelete = window.confirm(
      `Are you sure you want to permanently delete ${selectedIds.length} selected orders?`
    );
    if (!confirmDelete) return;

    setBulkDeleting(true);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/orders", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedIds }),
      });
      if (res.ok) {
        setOrders((prev) => prev.filter((o) => !selectedIds.includes(o.id)));
        setMessage(`${selectedIds.length} orders deleted successfully.`);
        setSelectedIds([]);
      } else {
        const data = await res.json().catch(() => null);
        alert(data?.error || "Failed to delete selected orders.");
      }
    } catch {
      alert("Network error deleting orders.");
    } finally {
      setBulkDeleting(false);
    }
  }

  function toggleSelectAll() {
    if (selectedIds.length === orders.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(orders.map((o) => o.id));
    }
  }

  function toggleSelectOne(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  return (
    <div className="max-w-[1440px]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-2xl text-[var(--color-charcoal)]">
            Orders
          </h1>
          <p className="text-xs text-[var(--color-charcoal)]/60 mt-0.5">
            Manage, fulfill, and clean up test orders. Total: {orders.length}
          </p>
        </div>

        {selectedIds.length > 0 && (
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-[var(--color-charcoal)]/70">
              {selectedIds.length} selected
            </span>
            <button
              type="button"
              onClick={handleDeleteSelected}
              disabled={bulkDeleting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider bg-red-700 text-white hover:bg-red-800 transition-colors shadow-sm disabled:opacity-50"
            >
              {bulkDeleting ? "Deleting…" : `Delete Selected (${selectedIds.length})`}
            </button>
          </div>
        )}
      </div>

      {message && (
        <div className="mt-4 p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs flex items-center justify-between">
          <span>✓ {message}</span>
          <button
            type="button"
            onClick={() => setMessage(null)}
            className="text-emerald-800 hover:opacity-70 font-bold ml-4"
          >
            ✕
          </button>
        </div>
      )}

      {loading ? (
        <p className="mt-8 text-sm text-[var(--color-charcoal)]/50">Loading orders…</p>
      ) : orders.length === 0 ? (
        <div className="mt-8 border border-[var(--color-line)] p-8 text-center bg-white/40">
          <p className="font-serif-display text-xl text-[var(--color-charcoal)]">No orders yet</p>
          <p className="mt-1 text-xs text-[var(--color-charcoal)]/60">
            Orders placed on the store will automatically appear here.
          </p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto border border-[var(--color-line)] bg-white/60">
          <table className="w-full min-w-[920px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--color-line)] bg-[var(--color-offwhite)]/40 text-left text-[11px] uppercase tracking-[0.08em] text-[var(--color-charcoal)]/60">
                <th className="py-3 px-4 w-10">
                  <input
                    type="checkbox"
                    aria-label="Select all orders"
                    checked={orders.length > 0 && selectedIds.length === orders.length}
                    onChange={toggleSelectAll}
                    className="cursor-pointer"
                  />
                </th>
                <th className="py-3 pr-4">Order Ref</th>
                <th className="py-3 pr-4">Customer</th>
                <th className="py-3 pr-4">Products</th>
                <th className="py-3 pr-4">Amount</th>
                <th className="py-3 pr-4">Payment</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 pr-4">Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const isSelected = selectedIds.includes(order.id);
                const isDeleting = deletingId === order.id;

                return (
                  <tr
                    key={order.id}
                    className={`border-b border-[var(--color-line)] align-top transition-colors ${
                      isSelected ? "bg-amber-50/60" : "hover:bg-black/[0.015]"
                    }`}
                  >
                    <td className="py-3.5 px-4">
                      <input
                        type="checkbox"
                        aria-label={`Select order ${order.orderNumber}`}
                        checked={isSelected}
                        onChange={() => toggleSelectOne(order.id)}
                        className="cursor-pointer"
                      />
                    </td>
                    <td className="py-3.5 pr-4 font-mono font-medium text-xs text-[var(--color-charcoal)]">
                      {order.orderNumber}
                    </td>
                    <td className="py-3.5 pr-4">
                      <p className="font-medium text-[var(--color-charcoal)]">{order.customerName}</p>
                      <p className="text-xs text-[var(--color-charcoal)]/60">{order.phone}</p>
                      <p className="text-xs text-[var(--color-charcoal)]/60">{order.email}</p>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-[var(--color-charcoal)]/80">
                      {(order.items || []).map((item) => (
                        <div key={item.id} className="py-0.5">
                          {item.productName} &times; {item.quantity}
                          {item.isMadeToMeasure ? " (MTM)" : item.size ? ` (${item.size})` : ""}
                        </div>
                      ))}
                    </td>
                    <td className="py-3.5 pr-4 font-medium whitespace-nowrap text-[var(--color-charcoal)]">
                      {formatPrice(order.total)}
                    </td>
                    <td className="py-3.5 pr-4">
                      <span
                        className={`inline-block px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider border ${
                          order.paymentStatus === "PAID"
                            ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                            : "bg-amber-50 text-amber-800 border-amber-300"
                        }`}
                      >
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4">
                      <span
                        className={`inline-block px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider border ${
                          order.orderStatus === "ENQUIRY"
                            ? "bg-amber-50 text-amber-800 border-amber-300"
                            : order.orderStatus === "APPROVED"
                              ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                              : order.orderStatus === "UNAVAILABLE" || order.orderStatus === "CANCELLED"
                                ? "bg-red-50 text-red-700 border-red-300"
                                : "bg-neutral-100 text-[var(--color-charcoal)]/80 border-black/15"
                        }`}
                      >
                        {order.orderStatus === "ENQUIRY"
                          ? "⏳ Enquiry · Pending"
                          : order.orderStatus === "APPROVED"
                            ? "✓ Approved · Pay Ready"
                            : order.orderStatus}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-[var(--color-charcoal)]/60 whitespace-nowrap">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2.5">
                        {order.orderStatus === "ENQUIRY" && (
                          <>
                            <button
                              type="button"
                              disabled={updatingStatusId === order.id}
                              onClick={() => handleUpdateEnquiryApproval(order, "APPROVED")}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider bg-emerald-700 text-white hover:bg-emerald-800 transition-colors shadow-2xs disabled:opacity-50 cursor-pointer"
                              title="Tick to approve availability so customer can pay"
                            >
                              <input
                                type="checkbox"
                                readOnly
                                checked={false}
                                className="pointer-events-none accent-white h-3 w-3"
                              />
                              <span>{updatingStatusId === order.id ? "Saving…" : "Approve ✓"}</span>
                            </button>
                            <button
                              type="button"
                              disabled={updatingStatusId === order.id}
                              onClick={() => handleUpdateEnquiryApproval(order, "UNAVAILABLE")}
                              className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider border border-red-300 text-red-700 hover:bg-red-50 transition-colors disabled:opacity-50 cursor-pointer"
                              title="Mark items unavailable"
                            >
                              Unavailable
                            </button>
                          </>
                        )}
                        {order.orderStatus === "APPROVED" && order.paymentStatus !== "PAID" && (
                          <button
                            type="button"
                            disabled={updatingStatusId === order.id}
                            onClick={() => handleUpdateEnquiryApproval(order, "ENQUIRY")}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-900 border border-emerald-400 hover:bg-emerald-200 transition-colors disabled:opacity-50 cursor-pointer"
                            title="Approved for payment (click to revert to pending enquiry)"
                          >
                            <input
                              type="checkbox"
                              readOnly
                              checked={true}
                              className="pointer-events-none accent-emerald-700 h-3 w-3"
                            />
                            <span>Approved</span>
                          </button>
                        )}
                        {order.orderStatus !== "ENQUIRY" &&
                          order.orderStatus !== "APPROVED" &&
                          order.orderStatus !== "UNAVAILABLE" &&
                          order.orderStatus !== "READY" &&
                          order.orderStatus !== "SHIPPED" &&
                          order.orderStatus !== "DELIVERED" && (
                            <button
                              type="button"
                              disabled={pushingId === order.id}
                              onClick={() => handleQuickReady(order)}
                              className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider bg-indigo-700 text-white hover:bg-indigo-800 transition-colors shadow-2xs disabled:opacity-50"
                              title="Send order to Shiprocket App"
                            >
                              {pushingId === order.id ? "Pushing…" : "Order Ready 🚀"}
                            </button>
                          )}
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="text-xs font-semibold uppercase tracking-wider text-[var(--color-charcoal)] hover:underline"
                        >
                          Manage
                        </Link>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => handleDeleteSingle(order)}
                          className="text-xs font-semibold uppercase tracking-wider text-red-600 hover:text-red-800 hover:underline disabled:opacity-50"
                        >
                          {isDeleting ? "…" : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
