"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export type NavLink = { href: string; label: string; icon?: string };

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
  links?: NavLink[];
  onOpenSearch?: () => void;
  wishlistCount?: number;
  cartCount?: number;
  onOpenWishlist?: () => void;
  onOpenCart?: () => void;
}

const DEFAULT_LINKS: NavLink[] = [
  { href: "/", label: "Home", icon: "🏛️" },
  { href: "/shop", label: "All Ikat Handloom Fashion", icon: "✨" },
  { href: "/shop?category=Silk%20Sarees", label: "Silk Sarees", icon: "🪷" },
  { href: "/shop?category=Cotton%20Sarees", label: "Cotton Sarees", icon: "🧶" },
  { href: "/shop?category=Cotton%20Blend%20Sarees", label: "Cotton Blend Sarees", icon: "🪡" },
  { href: "/shop?category=Women%20Dresses", label: "Women Dresses", icon: "👗" },
  { href: "/shop?filter=new", label: "New Arrivals", icon: "🌟" },
  { href: "/made-to-measure", label: "Custom Order (Made to Measure)", icon: "✂️" },
  { href: "/story", label: "Our Story & Heritage", icon: "📜" },
  { href: "/track-order", label: "Track Order (Shiprocket)", icon: "📦" },
  { href: "/contact", label: "Contact Us & Concierge", icon: "💬" },
];

export function MobileMenu({
  open,
  onClose,
  links = DEFAULT_LINKS,
  onOpenSearch,
  wishlistCount = 0,
  cartCount = 0,
  onOpenWishlist,
  onOpenCart,
}: MobileMenuProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  // Lock body scroll when options menu is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/shop?q=${encodeURIComponent(query.trim())}`);
      onClose();
      setQuery("");
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[100] transition-opacity duration-300 ${
        open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
      }`}
      aria-hidden={!open}
    >
      {/* Dimmed backdrop overlay */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-label="Close options menu backdrop"
      />

      {/* Slide-out Menu Panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Options Menu"
        className={`absolute top-0 left-0 flex h-full w-[88%] max-w-sm flex-col bg-[#faf6ee] text-[#1c1815] shadow-2xl transition-transform duration-300 ease-out sm:max-w-md ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Header with Title and Close Button */}
        <div className="flex items-center justify-between border-b border-[#1c1815]/10 px-5 py-4 bg-[#f4ece0]">
          <div className="flex items-center gap-3">
            <img
              src="/images/naade-logo.jpg"
              alt="NAADE Logo"
              className="h-9 w-9 rounded-full object-cover border border-[#1c1815]/15 shrink-0"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif-display text-xl font-bold tracking-[0.14em]">
                  NAADE
                </span>
                <span className="inline-block rounded bg-[#800020]/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#800020]">
                  Options
                </span>
              </div>
              <p className="font-serif text-[10px] tracking-[0.14em] text-[#1c1815]/60 uppercase">
                Ikat Handloom Fashion
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close options menu"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#1c1815]/15 text-lg font-light text-[#1c1815] transition-colors hover:bg-black/5 active:scale-95"
          >
            &times;
          </button>
        </div>

        {/* Quick Search Form inside Menu */}
        <div className="border-b border-[#1c1815]/10 p-4 bg-[#f8f2e6]">
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <svg
              className="absolute left-3 h-4 w-4 text-[#1c1815]/40"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <circle cx="11" cy="11" r="7" />
              <line x1="16.5" y1="16.5" x2="22" y2="22" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              placeholder="Search Silk Sarees, Cotton Sarees, Dresses..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-md border border-[#1c1815]/20 bg-white py-2 pl-9 pr-14 text-xs text-[#1c1815] placeholder-[#1c1815]/40 focus:border-[#800020] focus:outline-none"
            />
            <button
              type="submit"
              className="absolute right-1 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#800020] hover:underline"
            >
              Go
            </button>
          </form>
        </div>

        {/* Quick Drawer Shortcuts: Bag & Wishlist */}
        <div className="grid grid-cols-2 gap-2 border-b border-[#1c1815]/10 p-3 bg-white/40">
          <button
            type="button"
            onClick={() => {
              onClose();
              if (onOpenWishlist) onOpenWishlist();
            }}
            className="flex items-center justify-center gap-2 rounded border border-[#1c1815]/10 bg-white/80 py-2 text-xs font-medium text-[#1c1815] hover:bg-white"
          >
            <span>♥ Wishlist</span>
            {wishlistCount > 0 && (
              <span className="rounded-full bg-[#800020] px-1.5 py-0.2 text-[10px] font-bold text-white">
                {wishlistCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              if (onOpenCart) onOpenCart();
            }}
            className="flex items-center justify-center gap-2 rounded border border-[#1c1815]/10 bg-white/80 py-2 text-xs font-medium text-[#1c1815] hover:bg-white"
          >
            <span>🛍️ Bag</span>
            {cartCount > 0 && (
              <span className="rounded-full bg-[#800020] px-1.5 py-0.2 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </button>
        </div>

        {/* Scrollable Navigation Options */}
        <nav className="flex-1 overflow-y-auto px-4 py-3 divide-y divide-[#1c1815]/5">
          <div className="py-2">
            <span className="px-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#800020]">
              Collections & Shop
            </span>
            <div className="mt-1 flex flex-col">
              {links.map((link) => (
                <Link
                  key={link.href + link.label}
                  href={link.href}
                  onClick={onClose}
                  className="group flex items-center justify-between rounded px-2.5 py-2.5 text-xs font-medium uppercase tracking-[0.08em] text-[#1c1815]/85 transition-colors hover:bg-black/5 hover:text-[#800020]"
                >
                  <span className="flex items-center gap-2.5">
                    {link.icon && <span className="text-sm">{link.icon}</span>}
                    <span>{link.label}</span>
                  </span>
                  <span className="text-xs text-[#1c1815]/30 group-hover:text-[#800020] transition-colors">
                    &rsaquo;
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* Customer Care & Policies */}
          <div className="py-3">
            <span className="px-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#1c1815]/50">
              Customer Services
            </span>
            <div className="mt-1 flex flex-col">
              <Link
                href="/size-guide"
                onClick={onClose}
                className="flex items-center justify-between px-2.5 py-2 text-xs text-[#1c1815]/75 hover:text-[#800020]"
              >
                <span>📏 Size Guide</span>
                <span className="text-xs text-[#1c1815]/30">&rsaquo;</span>
              </Link>
              <Link
                href="/shipping"
                onClick={onClose}
                className="flex items-center justify-between px-2.5 py-2 text-xs text-[#1c1815]/75 hover:text-[#800020]"
              >
                <span>🚚 Shipping & Logistics</span>
                <span className="text-xs text-[#1c1815]/30">&rsaquo;</span>
              </Link>
              <Link
                href="/returns"
                onClick={onClose}
                className="flex items-center justify-between px-2.5 py-2 text-xs text-[#1c1815]/75 hover:text-[#800020]"
              >
                <span>🔄 Returns & Exchanges</span>
                <span className="text-xs text-[#1c1815]/30">&rsaquo;</span>
              </Link>
            </div>
          </div>
        </nav>

        {/* Footer: Instagram & Atelier Login */}
        <div className="border-t border-[#1c1815]/10 p-4 bg-[#f4ece0] text-xs">
          <div className="flex items-center justify-between">
            <a
              href="https://www.instagram.com/naade_handloom"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 font-medium text-[#800020] hover:underline"
            >
              <span>📷</span>
              <span>@naade_handloom</span>
            </a>

            <Link
              href="/admin/login"
              onClick={onClose}
              className="font-medium text-[#1c1815]/60 hover:text-[#1c1815] underline"
            >
              Atelier Login
            </Link>
          </div>
          <p className="mt-2 text-[10px] text-[#1c1815]/50">
            Handwoven in Telangana, India &bull; Pan-India Express Delivery
          </p>
        </div>
      </div>
    </div>
  );
}

export default MobileMenu;
