import Link from "next/link";
import { LinkButton } from "@/components/Button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-[1440px] flex-col items-center justify-center px-4 py-24 text-center sm:px-6 lg:px-10">
      <p className="ikat-diamonds text-[var(--color-maroon)]">
        <span />
        <span />
        <span />
      </p>
      <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--color-maroon)]">
        404 &middot; Not Found
      </p>
      <h1 className="mt-2 font-serif-display text-3xl text-[var(--color-charcoal)] sm:text-4xl">
        Piece Not Found
      </h1>
      <p className="mt-3 max-w-md text-sm text-[var(--color-charcoal)]/65">
        The page or handcrafted piece you are looking for does not exist or has been archived.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <LinkButton href="/shop">Explore Collection</LinkButton>
        <Link
          href="/"
          className="inline-flex items-center px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-charcoal)] underline underline-offset-4"
        >
          Return Home
        </Link>
      </div>
    </main>
  );
}
