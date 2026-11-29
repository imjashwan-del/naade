"use client";

import { useEffect } from "react";
import { useCart } from "@/lib/cart-context";

export function ClearCartOnPaid({ isPaid }: { isPaid: boolean }) {
  const { clearCart } = useCart();

  useEffect(() => {
    if (isPaid) {
      clearCart();
    }
  }, [isPaid, clearCart]);

  return null;
}
