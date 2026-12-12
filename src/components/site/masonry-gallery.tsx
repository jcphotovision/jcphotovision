"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export type GalleryPhoto = { id: string; url: string; alt: string | null; width: number; height: number };

export function MasonryGallery({ photos }: { photos: GalleryPhoto[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const close = useCallback(() => setIndex(null), []);
  const prev = useCallback(() => setIndex((i) => (i === null ? i : (i - 1 + photos.length) % photos.length)), [photos.length]);
  const next = useCallback(() => setIndex((i) => (i === null ? i : (i + 1) % photos.length)), [photos.length]);

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [index, close, prev, next]);

  // Touch swipe in the lightbox
  const [touchX, setTouchX] = useState<number | null>(null);

  const current = index !== null ? photos[index] : null;

  return (
    <>
      <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 [&>*]:mb-4">
        {photos.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setIndex(i)}
            className="img-zoom block w-full overflow-hidden rounded-2xl bg-mist break-inside-avoid"
            aria-label={`Open image ${i + 1}`}
          >
            <Image
              src={p.url}
              alt={p.alt ?? ""}
              width={p.width}
              height={p.height}
              sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
              className="h-auto w-full"
              priority={i < 3}
            />
          </button>
        ))}
      </div>

      {current && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/95 animate-[fade-up_0.4s_ease-out]"
          role="dialog"
          aria-modal="true"
          onClick={close}
          onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX === null) return;
            const dx = e.changedTouches[0].clientX - touchX;
            if (Math.abs(dx) > 50) (dx > 0 ? prev : next)();
            setTouchX(null);
          }}
        >
          <div className="relative h-[86vh] w-[92vw]" onClick={(e) => e.stopPropagation()}>
            <Image key={current.id} src={current.url} alt={current.alt ?? ""} fill sizes="92vw" className="object-contain" priority />
          </div>
          <p className="absolute top-5 left-1/2 -translate-x-1/2 text-[13px] text-white/60">
            {index! + 1} / {photos.length}
          </p>
          <button type="button" onClick={close} className="absolute top-4 right-4 rounded-full p-2 text-white/80 hover:bg-white/10" aria-label="Close">
            <X className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); prev(); }}
            className="absolute left-3 hidden rounded-full p-3 text-white/80 hover:bg-white/10 md:block"
            aria-label="Previous image"
          >
            <ChevronLeft className="h-7 w-7" />
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); next(); }}
            className="absolute right-3 hidden rounded-full p-3 text-white/80 hover:bg-white/10 md:block"
            aria-label="Next image"
          >
            <ChevronRight className="h-7 w-7" />
          </button>
        </div>
      )}
    </>
  );
}
