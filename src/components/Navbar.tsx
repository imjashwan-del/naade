"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/lib/cart-context";
import { useWishlist } from "@/lib/wishlist-context";
import { useToast } from "@/lib/toast-context";
import { MobileMenu } from "./MobileMenu";
import { SearchModal } from "./SearchModal";
import type { SiteContentValues } from "@/lib/site-content";

export function Navbar({ content }: { content?: SiteContentValues }) {
  const { itemCount, isLoaded, openDrawer } = useCart();
  const { wishlistCount, openWishlist } = useWishlist();
  const { showToast } = useToast();
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 bg-[var(--bg,#faf6ee)] border-b border-[var(--line,#e5dccb)] backdrop-blur-md">
        <div className="wrap nav">
          {/* Desktop Left Navigation Links + Quick Options trigger */}
          <div className="nl">
            <Link href="/">Home</Link>
            <Link href="/shop">Shop</Link>
            <Link href="/story">Our Story</Link>
            <button
              type="button"
              onClick={() => setOptionsOpen(true)}
              className="text-xs uppercase tracking-[0.14em] text-[var(--ink,#1c1815)]/70 hover:text-[var(--ink,#1c1815)] cursor-pointer inline-flex items-center gap-1.5 transition-colors"
              title="Open Options Menu"
            >
              <span>Options</span>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="12" cy="5" r="2.2" />
                <circle cx="12" cy="12" r="2.2" />
                <circle cx="12" cy="19" r="2.2" />
              </svg>
            </button>
          </div>

          {/* Mobile Left Menu / 3-Line Options Toggle */}
          <button
            type="button"
            className="nav-icon-btn ham"
            onClick={() => setOptionsOpen(true)}
            aria-label="3 dots and lines options menu"
            title="Options Menu"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>

          {/* Center Brand Wordmark with Instagram Emblem */}
          <Link href="/" className="logo inline-flex items-center justify-center gap-2.5">
            <img
              src="/images/naade-logo.jpg"
              alt="NAADE Logo"
              className="h-8 w-8 rounded-full object-cover border border-[var(--line,#e5dccb)] shadow-2xs shrink-0"
            />
            <span>NAADE</span>
          </Link>

          {/* Right Action Icons: Search, Wishlist, Bag, and 3-Dots Options Menu */}
          <div className="nr">
            {/* Search Trigger (Opens Interactive Live Search Modal) */}
            <button
              type="button"
              className="nav-icon-btn cursor-pointer"
              onClick={() => setSearchModalOpen(true)}
              aria-label="Search collection"
              title="Search"
            >
              <span className="icon-wrapper">
                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="7" />
                  <line x1="16.5" y1="16.5" x2="22" y2="22" />
                </svg>
              </span>
              <span className="nav-label">Search</span>
            </button>

            {/* Wishlist Trigger */}
            <button
              type="button"
              className="nav-icon-btn cursor-pointer"
              onClick={openWishlist}
              aria-label={`Wishlist (${wishlistCount})`}
              title="Wishlist"
            >
              <span className="icon-wrapper">
                <svg
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill={wishlistCount > 0 ? "currentColor" : "none"}
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
                {wishlistCount > 0 && (
                  <span className="count-badge" id="wc">
                    {wishlistCount}
                  </span>
                )}
              </span>
              <span className="nav-label">Wishlist</span>
            </button>

            {/* Shopping Bag Trigger */}
            <button
              type="button"
              className="nav-icon-btn cursor-pointer"
              onClick={openDrawer}
              aria-label={`Shopping Bag (${itemCount})`}
              title="Bag"
            >
              <span className="icon-wrapper">
                <svg
                  width="19"
                  height="19"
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
                {isLoaded && itemCount > 0 && (
                  <span className="count-badge" id="cc">
                    {itemCount}
                  </span>
                )}
              </span>
              <span className="nav-label">Bag</span>
            </button>

            {/* Dedicated 3-Dots Options Menu Button */}
            <button
              type="button"
              className="nav-icon-btn cursor-pointer"
              onClick={() => setOptionsOpen(true)}
              aria-label="3 dots options menu"
              title="3 Dots Options Menu"
            >
              <span className="icon-wrapper">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <circle cx="12" cy="5" r="2.2" />
                  <circle cx="12" cy="12" r="2.2" />
                  <circle cx="12" cy="19" r="2.2" />
                </svg>
              </span>
              <span className="nav-label">Options</span>
            </button>
          </div>
        </div>
      </header>

      {/* Interactive Search Modal */}
      <SearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
      />

      {/* Comprehensive 3-Dots / Mobile Options Menu Drawer */}
      <MobileMenu
        open={optionsOpen}
        onClose={() => setOptionsOpen(false)}
        onOpenSearch={() => {
          setOptionsOpen(false);
          setSearchModalOpen(true);
        }}
        wishlistCount={wishlistCount}
        cartCount={itemCount}
        onOpenWishlist={() => {
          setOptionsOpen(false);
          openWishlist();
        }}
        onOpenCart={() => {
          setOptionsOpen(false);
          openDrawer();
        }}
      />
    </>
  );
}

export default Navbar;
