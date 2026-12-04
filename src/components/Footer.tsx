import Link from "next/link";
import type { SiteContentValues } from "@/lib/site-content";

export function Footer({ content }: { content?: SiteContentValues }) {
  return (
    <footer>
      <div className="wrap">
        <div className="fg">
          <div>
            <div className="logo flex items-center gap-2.5">
              <img
                src="/images/naade-logo.jpg"
                alt="NAADE Logo"
                className="h-9 w-9 rounded-full object-cover border border-[var(--line,#e5dccb)] shrink-0"
              />
              <span>NAADE</span>
            </div>
            <p style={{ marginTop: "10px", opacity: 0.7, maxWidth: "260px" }}>
              Pochampally Ikat handloom fashion — Silk Sarees, Cotton Sarees &amp; Women Dresses, handwoven in Telangana.
            </p>
          </div>
          <div>
            <h5>Discover</h5>
            <Link href="/#roots">About NAADE</Link>
            <Link href="/size-guide">Size Guide</Link>
            <Link href="/track-order">Track Order</Link>
            <Link href="/contact">Contact</Link>
          </div>
          <div>
            <h5>Policies</h5>
            <Link href="/shipping">Shipping Policy</Link>
            <Link href="/returns">Return Policy</Link>
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms and Conditions</Link>
          </div>
          <div>
            <h5>Follow</h5>
            <a
              href="https://www.instagram.com/naade_handloom/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow NAADE on Instagram"
            >
              Instagram (@naade_handloom)
            </a>
          </div>
        </div>
        <small>&copy; 2026 NAADE. Pochampally, Telangana.</small>
      </div>
    </footer>
  );
}

export default Footer;
