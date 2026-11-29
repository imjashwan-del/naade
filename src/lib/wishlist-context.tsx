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
import { useToast } from "./toast-context";

const STORAGE_KEY = "naade_wishlist_items_v2";
const LEGACY_STORAGE_KEY = "naade_wishlist_v1";

export interface WishlistItem {
  id: number;
  name: string;
  price: number;
  imageUrl: string;
  slug?: string;
  category?: string;
}

type WishlistContextType = {
  wishlistIds: number[];
  wishlistItems: WishlistItem[];
  wishlistCount: number;
  isWishlisted: (id: number) => boolean;
  toggleWishlist: (itemOrId: WishlistItem | number, name?: string, price?: number, imageUrl?: string) => void;
  removeFromWishlist: (id: number) => void;
  clearWishlist: () => void;
  isWishlistOpen: boolean;
  openWishlist: () => void;
  closeWishlist: () => void;
};

const WishlistContext = createContext<WishlistContextType | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const { showToast } = useToast();

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setWishlistItems(parsed);
          setIsLoaded(true);
          return;
        }
      }
      // Fallback for legacy IDs
      const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const legacyIds = JSON.parse(legacyRaw);
        if (Array.isArray(legacyIds)) {
          const converted = legacyIds.map((id: number) => ({
            id: Number(id),
            name: "Handwoven Ikat Piece",
            price: 6499,
            imageUrl: "/images/product-jacket-001.jpg",
            category: "Ikat Jackets",
          }));
          setWishlistItems(converted);
        }
      }
    } catch {
      // ignore
    }
    setIsLoaded(true);
  }, []);

  // Save to localStorage
  useEffect(() => {
    if (!isLoaded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(wishlistItems));
      // Keep legacy IDs in sync
      const ids = wishlistItems.map((i) => i.id);
      window.localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(ids));
    } catch {
      // ignore
    }
  }, [wishlistItems, isLoaded]);

  const wishlistIds = useMemo(() => wishlistItems.map((i) => i.id), [wishlistItems]);

  const isWishlisted = useCallback(
    (id: number) => wishlistIds.includes(Number(id)),
    [wishlistIds]
  );

  const toggleWishlist = useCallback(
    (
      itemOrId: WishlistItem | number,
      nameArg?: string,
      priceArg?: number,
      imageUrlArg?: string
    ) => {
      let targetId: number;
      let targetItem: WishlistItem;

      if (typeof itemOrId === "object" && itemOrId !== null) {
        targetId = Number(itemOrId.id);
        targetItem = itemOrId;
      } else {
        targetId = Number(itemOrId);
        targetItem = {
          id: targetId,
          name: nameArg || "Handwoven Ikat Piece",
          price: priceArg || 6499,
          imageUrl: imageUrlArg || "/images/product-jacket-001.jpg",
          category: "Ikat Jackets",
        };
      }

      setWishlistItems((prev) => {
        const exists = prev.some((i) => i.id === targetId);
        if (exists) {
          showToast(`Removed from Wishlist`);
          return prev.filter((i) => i.id !== targetId);
        } else {
          showToast(`Saved to Wishlist`);
          return [...prev, targetItem];
        }
      });
    },
    [showToast]
  );

  const removeFromWishlist = useCallback(
    (id: number) => {
      setWishlistItems((prev) => prev.filter((i) => i.id !== Number(id)));
      showToast("Removed from Wishlist");
    },
    [showToast]
  );

  const clearWishlist = useCallback(() => setWishlistItems([]), []);

  const openWishlist = useCallback(() => setIsWishlistOpen(true), []);
  const closeWishlist = useCallback(() => setIsWishlistOpen(false), []);

  const wishlistCount = useMemo(() => wishlistItems.length, [wishlistItems]);

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        wishlistItems,
        wishlistCount,
        isWishlisted,
        toggleWishlist,
        removeFromWishlist,
        clearWishlist,
        isWishlistOpen,
        openWishlist,
        closeWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used within WishlistProvider");
  }
  return context;
}
