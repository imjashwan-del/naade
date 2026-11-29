"use client";

import Image from "next/image";
import { useState, useRef } from "react";

export function ProductGallery({ images, alt }: { images: string[]; alt: string }) {
  const gallery = images.length > 0 ? images : ["/images/hero.jpg"];
  const [active, setActive] = useState(0);
  const [zoomOrigin, setZoomOrigin] = useState("center");
  const [isZooming, setIsZooming] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const { left, top, width, height } = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setZoomOrigin(`${x}% ${y}%`);
  };

  return (
    <div>
      <div
        ref={containerRef}
        onMouseEnter={() => setIsZooming(true)}
        onMouseLeave={() => setIsZooming(false)}
        onMouseMove={handleMouseMove}
        className="relative aspect-[3/4] w-full overflow-hidden bg-[var(--color-offwhite)] cursor-zoom-in"
      >
        <Image
          key={gallery[active]}
          src={gallery[active]}
          alt={alt}
          fill
          priority
          unoptimized={gallery[active]?.startsWith("data:")}
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover transition-transform duration-300 ease-out"
          style={{
            transform: isZooming ? "scale(1.85)" : "scale(1)",
            transformOrigin: zoomOrigin,
          }}
        />
        <div className="pointer-events-none absolute bottom-3 right-3 rounded bg-black/40 px-2 py-1 text-[10px] uppercase tracking-wider text-white backdrop-blur">
          {isZooming ? "Panning" : "Hover to zoom"}
        </div>
      </div>
      {gallery.length > 1 ? (
        <div className="mt-3 grid grid-cols-4 gap-3">
          {gallery.map((image, index) => (
            <button
              key={image + index}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`View image ${index + 1}`}
              className={`relative aspect-square overflow-hidden bg-[var(--color-offwhite)] transition-opacity ${
                active === index ? "opacity-100 ring-1 ring-[var(--color-charcoal)]" : "opacity-70 hover:opacity-100"
              }`}
            >
              <Image src={image} alt="" fill unoptimized={image?.startsWith("data:")} sizes="120px" className="object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
