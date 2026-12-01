"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { CartItem, cartItemVariantKey } from "./cart-types";

const STORAGE_KEY = "naade_cart_v1";

type CartContextValue = {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  isLoaded: boolean;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: Omit<CartItem, "cartItemId">) => void;
  removeItem: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function readStoredCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    const stored = readStoredCart();
    setItems(stored);
    setIsLoaded(true);

    // Sync live inventory caps for items already in localStorage
    fetch("/api/products")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const prods: Array<{ id: number; inventoryQuantity?: number }> =
          data?.products || [];
        if (prods.length === 0) return;
        const stockMap = new Map(
          prods.map((p) => [
            Number(p.id),
            p.inventoryQuantity !== undefined && p.inventoryQuantity !== null
              ? Math.max(0, Number(p.inventoryQuantity))
              : 99,
          ]),
        );
        setItems((prev) =>
          prev.map((item) => {
            const liveMax = stockMap.get(Number(item.productId));
            if (liveMax === undefined) return item;
            return {
              ...item,
              maxQuantity: liveMax,
              quantity:
                liveMax > 0 ? Math.min(item.quantity, liveMax) : item.quantity,
            };
          }),
        );
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, isLoaded]);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const addItem = useCallback((newItem: Omit<CartItem, "cartItemId">) => {
    setItems((prev) => {
      const cap =
        newItem.maxQuantity !== undefined && newItem.maxQuantity >= 0
          ? newItem.maxQuantity
          : 99;
      if (cap <= 0) return prev;

      const otherVariantsQty = prev
        .filter(
          (item) =>
            Number(item.productId) === Number(newItem.productId) &&
            cartItemVariantKey(item) !== cartItemVariantKey(newItem),
        )
        .reduce((sum, item) => sum + item.quantity, 0);
      const maxForThisVariant = Math.max(0, cap - otherVariantsQty);
      if (maxForThisVariant <= 0) return prev;

      const key = cartItemVariantKey(newItem);
      const existingIndex = prev.findIndex(
        (item) => cartItemVariantKey(item) === key
      );
      if (existingIndex >= 0) {
        const next = [...prev];
        const nextQty = Math.min(
          maxForThisVariant,
          next[existingIndex].quantity + newItem.quantity,
        );
        next[existingIndex] = {
          ...next[existingIndex],
          maxQuantity: newItem.maxQuantity ?? next[existingIndex].maxQuantity,
          quantity: Math.max(1, nextQty),
        };
        return next;
      }
      const cartItemId =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      return [
        ...prev,
        {
          ...newItem,
          quantity: Math.max(1, Math.min(maxForThisVariant, newItem.quantity)),
          cartItemId,
        },
      ];
    });
    setIsDrawerOpen(true);
  }, []);

  const removeItem = useCallback((cartItemId: string) => {
    setItems((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  }, []);

  const updateQuantity = useCallback((cartItemId: string, quantity: number) => {
    setItems((prev) => {
      const target = prev.find((i) => i.cartItemId === cartItemId);
      if (!target) return prev;
      const cap =
        target.maxQuantity !== undefined && target.maxQuantity >= 0
          ? target.maxQuantity
          : 99;
      const otherVariantsQty = prev
        .filter(
          (i) =>
            i.cartItemId !== cartItemId &&
            Number(i.productId) === Number(target.productId),
        )
        .reduce((sum, i) => sum + i.quantity, 0);
      const maxAllowed = Math.max(1, cap - otherVariantsQty);

      return prev.map((item) =>
        item.cartItemId === cartItemId
          ? { ...item, quantity: Math.max(1, Math.min(maxAllowed, quantity)) }
          : item,
      );
    });
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );
  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity * item.price, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        isLoaded,
        isDrawerOpen,
        openDrawer,
        closeDrawer,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within CartProvider");
  }
  return context;
}
