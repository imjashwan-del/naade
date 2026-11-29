"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/db/schema";

const PAL = [
  ["#5a1a1f", "#f1e6d0", "#c9a95b", "#2b1210"],
  ["#2c3e57", "#efe4cf", "#b98a4a", "#17202e"],
  ["#3b2418", "#e9d9b8", "#a8442f", "#1d110b"],
  ["#6b2a2f", "#f3ead6", "#8a6d2f", "#2a1114"],
  ["#27493f", "#eee3c8", "#c08a3e", "#142721"],
  ["#7a3b1d", "#f2e3c4", "#2f2a4a", "#2a150a"],
];

const CN = [
  "Maroon and Ivory",
  "Indigo and Ivory",
  "Brown and Cream",
  "Wine and Ivory",
  "Forest Green and Gold",
  "Rust and Ivory",
];

const stOf = (s: number) => (s * 5 + (s >> 1)) % 3;
const PN = (s: number) => ["Diamond", "Hourglass", "Zigzag"][stOf(s)] + " Ikat";

function drawProceduralIkat(ctx: CanvasRenderingContext2D, seed: number, w: number, h: number) {
  const p = PAL[seed % 6];
  ctx.fillStyle = p[0];
  ctx.fillRect(0, 0, w, h);

  const cell = 20 + ((seed * 7) % 13);
  const st = stOf(seed);
  const n = Math.ceil(w / cell) + 1;

  for (let y = 0; y < h; y += 3) {
    const q = y / cell;
    const f = q % 1;
    const row = Math.floor(q);
    const half =
      st === 0
        ? cell * 0.5 * (1 - Math.abs(f * 2 - 1))
        : st === 1
        ? cell * 0.5 * Math.abs(f * 2 - 1) + 2
        : cell * 0.3 * (1.2 + Math.sin(f * 6.283));

    for (let b = -1; b < n; b++) {
      const x = b * cell + (row % 2 ? cell / 2 : 0);
      ctx.fillStyle = p[1];
      ctx.fillRect(x - half, y, half * 2, 3);
      ctx.fillStyle = p[2];
      ctx.fillRect(x - half * 0.4, y, half * 0.8, 3);
    }
    if (f < 3 / cell) {
      ctx.fillStyle = p[2];
      ctx.fillRect(0, y, w, 2);
      ctx.fillStyle = p[3];
      ctx.fillRect(0, y + 2, w, 1);
    }
  }

  for (let y = 0; y < h; y += 2) {
    ctx.fillStyle = "rgba(0,0,0,0.07)";
    ctx.fillRect(0, y, w, 1);
  }
  for (let x = 0; x < w; x += 3) {
    ctx.fillStyle = "rgba(255,255,255,0.035)";
    ctx.fillRect(x, 0, 1, h);
  }

  const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.8);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.35)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
}

export function HeroTurntable({ products }: { products: Product[] }) {
  const items = products.length > 0 ? products : [];
  const [index, setIndex] = useState(0);
  const [rotationProgress, setRotationProgress] = useState(0);
  const [isReal, setIsReal] = useState(false);
  const [loading, setLoading] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const customFramesRef = useRef<HTMLImageElement[]>([]);
  const currentFrameIdx = useRef(0);
  const dragRef = useRef<{ startX: number; startFrame: number } | null>(null);
  const isPaused = useRef(false);
  const pauseTimeout = useRef<NodeJS.Timeout | null>(null);

  const activeProduct = items[index] ?? items[0];

  const interact = useCallback(() => {
    isPaused.current = true;
    if (pauseTimeout.current) clearTimeout(pauseTimeout.current);
    pauseTimeout.current = setTimeout(() => {
      isPaused.current = false;
    }, 2500);
  }, []);

  const drawCurrent = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, 800, 1000);

    const frames = customFramesRef.current;
    if (frames.length > 0) {
      const f = frames[currentFrameIdx.current % frames.length];
      const w = f.naturalWidth || f.width;
      const h = f.naturalHeight || f.height;
      const r = Math.min(800 / w, 1000 / h);
      ctx.drawImage(f, (800 - w * r) / 2, (1000 - h * r) / 2, w * r, h * r);
    } else if (activeProduct?.mainImageUrl) {
      const img = new Image();
      img.src = activeProduct.mainImageUrl;
      if (img.complete && img.naturalWidth) {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        const r = Math.min(680 / w, 880 / h);
        const x = (800 - w * r) / 2;
        const y = (1000 - h * r) / 2;
        ctx.drawImage(img, x, y, w * r, h * r);
      } else {
        img.onload = () => {
          ctx.clearRect(0, 0, 800, 1000);
          const w = img.naturalWidth || 600;
          const h = img.naturalHeight || 800;
          const r = Math.min(680 / w, 880 / h);
          ctx.drawImage(img, (800 - w * r) / 2, (1000 - h * r) / 2, w * r, h * r);
        };
        // Draw decorative Ikat panel while loading
        drawProceduralIkat(ctx, index, 620, 860);
      }
    } else {
      drawProceduralIkat(ctx, index, 620, 860);
    }
  }, [activeProduct, index]);

  useEffect(() => {
    drawCurrent();
  }, [drawCurrent, index]);

  // Turntable timer auto-advance
  useEffect(() => {
    const timer = setInterval(() => {
      if (isPaused.current) return;
      if (customFramesRef.current.length > 0) {
        currentFrameIdx.current = (currentFrameIdx.current + 1) % customFramesRef.current.length;
        setRotationProgress(currentFrameIdx.current / customFramesRef.current.length);
        drawCurrent();
      }
    }, 170);

    return () => clearInterval(timer);
  }, [drawCurrent]);

  function prevPiece() {
    interact();
    setIndex((prev) => (prev - 1 + items.length) % items.length);
  }

  function nextPiece() {
    interact();
    setIndex((prev) => (prev + 1) % items.length);
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true })
    );
    if (files.length < 2) return;

    setLoading(true);
    const loadedImages: HTMLImageElement[] = [];
    for (const f of files) {
      const url = URL.createObjectURL(f);
      const img = new Image();
      img.src = url;
      await new Promise((resolve) => {
        img.onload = resolve;
      });
      loadedImages.push(img);
    }

    customFramesRef.current = loadedImages;
    setIsReal(true);
    setLoading(false);
    drawCurrent();
  }

  if (!activeProduct) return null;

  const ringDash = 131.9 * (1 - (isReal ? rotationProgress : 0));

  return (
    <div className="hero-grid grid grid-cols-1 lg:grid-cols-[1fr_1.25fr_1fr] items-center gap-10 min-h-[calc(100vh-70px)] py-8">
      {/* LEFT: Branding & Main CTA */}
      <div>
        <div className="eyebrow">Pochampally Ikat</div>
        <h1 className="font-serif-display text-[clamp(48px,6vw,84px)] leading-[0.96] my-5">
          Wear the Legacy
        </h1>
        <p className="sub font-serif italic text-2xl mb-8 opacity-85">
          Handwoven. Timeless. Yours.
        </p>
        <Link href="#shop" className="btn inline-flex items-center gap-3">
          Explore Collection <span>&rarr;</span>
        </Link>
      </div>

      {/* CENTER: 360° Interactive Canvas Turntable */}
      <div className="v relative max-w-[500px] mx-auto w-full">
        <button
          type="button"
          onClick={prevPiece}
          aria-label="Previous piece"
          className="ar l left-[-10px] top-[45%]"
        >
          &lsaquo;
        </button>

        <div
          className="stage relative aspect-[4/5] overflow-hidden bg-[var(--bg2)] cursor-grab active:cursor-grabbing border border-[var(--line)]"
          onPointerDown={(e) => {
            if (!isReal) return;
            interact();
            dragRef.current = { startX: e.clientX, startFrame: currentFrameIdx.current };
          }}
          onPointerMove={(e) => {
            if (!dragRef.current || !isReal) return;
            interact();
            const n = customFramesRef.current.length;
            const delta = Math.round((e.clientX - dragRef.current.startX) / 10);
            currentFrameIdx.current = ((dragRef.current.startFrame - delta) % n + n) % n;
            setRotationProgress(currentFrameIdx.current / n);
            drawCurrent();
          }}
          onPointerUp={() => {
            dragRef.current = null;
          }}
          onPointerCancel={() => {
            dragRef.current = null;
          }}
        >
          <canvas ref={canvasRef} width={800} height={1000} className="w-full h-full object-cover" />
          <div className="sh" />
          {loading && (
            <div className="load">Preparing 360&deg; view&hellip;</div>
          )}
        </div>

        <button
          type="button"
          onClick={nextPiece}
          aria-label="Next piece"
          className="ar r right-[-10px] top-[45%]"
        >
          &rsaquo;
        </button>

        {/* 360 Indicator & photo loader */}
        <div className="ind flex items-center justify-center gap-4 mt-3">
          <svg viewBox="0 0 48 48" width="44" height="44">
            <circle cx="24" cy="24" r="21" className="ring" />
            <circle
              cx="24"
              cy="24"
              r="21"
              className="rp"
              strokeDasharray="131.9"
              strokeDashoffset={ringDash}
            />
            <text
              x="24"
              y="28"
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fill="currentColor"
            >
              360&deg;
            </text>
          </svg>
          <span className="cap">
            {isReal ? "Drag to rotate" : `${index + 1} of ${items.length} pieces`}
          </span>
          <label className="up text-xs">
            Load 360 photos
            <input
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={handleFileUpload}
            />
          </label>
        </div>
      </div>

      {/* RIGHT: Featured Spec Info */}
      <div className="info lg:border-l lg:border-[var(--line)] lg:pl-8">
        <div className="eyebrow">Featured Piece</div>
        <h3 className="font-serif-display text-3xl my-2 leading-tight">
          {activeProduct.name}
        </h3>
        <div className="price text-lg text-[var(--gold)] mb-3 font-medium">
          {formatPrice(activeProduct.price)}
        </div>
        <p className="text-sm opacity-85 leading-relaxed mb-4">
          {activeProduct.description ||
            "Handwoven Pochampally Ikat, cut in a clean contemporary silhouette and made to order."}
        </p>

        <dl className="border-t border-[var(--line)] my-4 text-xs">
          <div className="flex justify-between py-2 border-b border-[var(--line)]">
            <dt className="uppercase tracking-[0.14em] text-[var(--gold)]">Colour</dt>
            <span>{activeProduct.colourStory || CN[index % 6]}</span>
          </div>
          <div className="flex justify-between py-2 border-b border-[var(--line)]">
            <dt className="uppercase tracking-[0.14em] text-[var(--gold)]">Pattern</dt>
            <span>{activeProduct.weaveType || PN(index)}</span>
          </div>
        </dl>

        <Link
          href={`/product/${activeProduct.slug}`}
          className="btn s w-full text-center justify-center mt-2"
        >
          View Piece
        </Link>
      </div>
    </div>
  );
}
