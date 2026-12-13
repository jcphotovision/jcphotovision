"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { PhotoUploadButton } from "@/components/admin/photo-upload-button";
import { HeroPhoto } from "@/components/hero-photo";
import { HERO_FILTERS } from "@/lib/hero-filters";
import { cn } from "@/lib/utils";

export type PickerPhoto = { src: string; alt: string; width: number; height: number };
export type PickerGroup = { title: string; photos: PickerPhoto[] };

const clamp = (n: number) => Math.min(100, Math.max(0, Math.round(n)));
const isWide = (p: PickerPhoto) => p.width > p.height * 1.15;

/**
 * Chooses the home page photo from the studio's photos, an upload or an image link; where it is framed
 * (its focus point) and its filter, with live desktop and phone previews.
 */
export function HeroPhotoPicker({
  initial,
  groups: libraryGroups,
  uploads: initialUploads,
}: {
  initial: { src: string | null; focusX: number; focusY: number; filter: string };
  groups: PickerGroup[];
  /** Photos uploaded in the dashboard, newest first. */
  uploads: PickerPhoto[];
}) {
  const [uploads, setUploads] = useState(initialUploads);
  const groups = [{ title: "Your uploads", photos: uploads }, ...libraryGroups].filter((g) => g.photos.length);
  const all = groups.flatMap((g) => g.photos);
  const known = (src: string | null) => all.find((p) => p.src === src);

  const [src, setSrc] = useState(initial.src ?? "");
  const [focus, setFocus] = useState({ x: initial.focusX, y: initial.focusY });
  const [filter, setFilter] = useState(initial.filter);
  const [aspect, setAspect] = useState(() => {
    const p = known(initial.src);
    return p && p.height ? p.width / p.height : 1.5;
  });
  const [browsing, setBrowsing] = useState(false);
  const [wideOnly, setWideOnly] = useState(false);
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  function choose(p: PickerPhoto) {
    setSrc(p.src);
    setAspect(p.height ? p.width / p.height : 1.5);
    setFocus({ x: 50, y: 50 });
    setBrowsing(false);
  }

  function applyLink() {
    const url = link.trim();
    if (!/^https:\/\/\S+$/.test(url)) {
      setLinkError("Paste a full image link that starts with https://");
      return;
    }
    setLinkError("");
    setSrc(url);
    setFocus({ x: 50, y: 50 });
    setLink("");
    setBrowsing(false);
  }

  function focusFrom(e: React.PointerEvent) {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    setFocus({ x: clamp(((e.clientX - r.left) / r.width) * 100), y: clamp(((e.clientY - r.top) / r.height) * 100) });
  }

  function onKey(e: React.KeyboardEvent) {
    const step = e.shiftKey ? 10 : 2;
    const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!move) return;
    e.preventDefault();
    setFocus((f) => ({ x: clamp(f.x + move[0]), y: clamp(f.y + move[1]) }));
  }

  const current = known(src);
  const shown = groups
    .map((g) => ({ ...g, photos: wideOnly ? g.photos.filter(isWide) : g.photos }))
    .filter((g) => g.photos.length);

  return (
    <div className="space-y-8">
      <input type="hidden" name="heroImage" value={src} />
      <input type="hidden" name="heroFocusX" value={focus.x} />
      <input type="hidden" name="heroFocusY" value={focus.y} />
      <input type="hidden" name="heroFilter" value={filter} />

      {/* Previews */}
      <div>
        <p className="field-label">Preview</p>
        {src ? (
          <div className="flex items-end gap-4">
            <Frame label="Computer" aspect="aspect-[16/10]" className="min-w-0 flex-1">
              <HeroPhoto src={src} focusX={focus.x} focusY={focus.y} filter={filter} sizes="(min-width:1024px) 640px, 70vw" onAspect={current ? undefined : setAspect} />
            </Frame>
            <Frame label="Phone" aspect="aspect-[9/19.5]" className="w-[22%] max-w-[170px] shrink-0">
              <HeroPhoto src={src} focusX={focus.x} focusY={focus.y} filter={filter} sizes="170px" />
            </Frame>
          </div>
        ) : (
          <p className="rounded-xl bg-mist px-4 py-10 text-center text-[14px] text-muted">No photo yet — choose one below.</p>
        )}
      </div>

      {/* Photo */}
      <div>
        <p className="field-label">Photo</p>
        <div className="flex flex-wrap items-center gap-4">
          {src && (
            <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-mist ring-1 ring-hairline">
              <Image src={src} alt="" fill sizes="80px" className="object-cover" />
            </div>
          )}
          <p className="min-w-0 flex-1 text-[14px] text-ink-2">
            {current?.alt || (src ? <span className="break-all">{src}</span> : "None")}
          </p>
          <div className="flex flex-wrap items-start gap-2">
            <button type="button" onClick={() => setBrowsing((v) => !v)} className="btn btn-outline btn-sm" aria-expanded={browsing}>
              {browsing ? "Close" : "Change photo"}
            </button>
            <PhotoUploadButton
              onUploaded={(u) => {
                const photo = { src: u.url, alt: u.filename, width: u.width, height: u.height };
                setUploads((list) => [photo, ...list]);
                choose(photo);
              }}
            />
          </div>
        </div>

        {browsing && (
          <div className="mt-4 rounded-2xl ring-1 ring-hairline">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-4 py-3">
              <label className="flex items-center gap-2 text-[13px] text-ink-2">
                <input type="checkbox" checked={wideOnly} onChange={(e) => setWideOnly(e.target.checked)} className="accent-primary" />
                Wide photos only <span className="text-faint">(they fill a computer screen best)</span>
              </label>
            </div>
            <div className="max-h-[440px] space-y-6 overflow-y-auto p-4">
              {shown.map((g) => (
                <div key={g.title}>
                  <p className="mb-2 text-[12px] font-semibold tracking-wide text-muted uppercase">{g.title}</p>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 xl:grid-cols-8">
                    {g.photos.map((p) => (
                      <button
                        key={p.src}
                        type="button"
                        title={p.alt}
                        onClick={() => choose(p)}
                        className={cn(
                          "relative aspect-square overflow-hidden rounded-lg bg-mist ring-offset-2 transition-shadow hover:ring-2 hover:ring-line",
                          p.src === src && "ring-2 ring-ink hover:ring-ink",
                        )}
                      >
                        <Image src={p.src} alt={p.alt} fill sizes="120px" className="object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t border-hairline px-4 py-3">
              <p className="mb-1.5 text-[13px] text-ink-2">Or use an image link</p>
              <div className="flex gap-2">
                <input
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      applyLink();
                    }
                  }}
                  className="field text-[14px]"
                  placeholder="https://…"
                />
                <button type="button" onClick={applyLink} className="btn btn-outline btn-sm shrink-0">
                  Use link
                </button>
              </div>
              {linkError && <p className="mt-1.5 text-[12px] text-danger">{linkError}</p>}
            </div>
          </div>
        )}
      </div>

      {src && (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          {/* Focus point */}
          <div>
            <p className="field-label">Focus point</p>
            <p className="mb-3 text-[13px] text-muted">
              Click or drag to the part that must always stay in view — usually the face. Phones show a narrow slice of the photo.
            </p>
            <div
              ref={box}
              role="group"
              tabIndex={0}
              aria-label={`Focus point ${focus.x}% across, ${focus.y}% down. Use the arrow keys to move it.`}
              onKeyDown={onKey}
              onPointerDown={(e) => {
                dragging.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                focusFrom(e);
              }}
              onPointerMove={(e) => dragging.current && focusFrom(e)}
              onPointerUp={() => (dragging.current = false)}
              onPointerCancel={() => (dragging.current = false)}
              className="relative cursor-crosshair touch-none overflow-hidden rounded-xl bg-mist outline-none select-none focus-visible:ring-2 focus-visible:ring-ink"
              style={{ aspectRatio: aspect, width: `min(100%, ${Math.round(340 * aspect)}px)` }}
            >
              <Image src={src} alt="" fill sizes="(min-width:1024px) 480px, 90vw" className="pointer-events-none object-cover" draggable={false} />
              <span
                aria-hidden
                className="pointer-events-none absolute h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.35),0_2px_8px_rgba(0,0,0,0.4)]"
                style={{ left: `${focus.x}%`, top: `${focus.y}%` }}
              >
                <span className="absolute top-1/2 left-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
              </span>
            </div>
            <button type="button" onClick={() => setFocus({ x: 50, y: 50 })} className="mt-2 text-[13px] text-muted underline underline-offset-2 hover:text-ink">
              Reset to center
            </button>
          </div>

          {/* Filter */}
          <div>
            <p className="field-label">Filter</p>
            <p className="mb-3 text-[13px] text-muted">Applies to the home page photo only. Original keeps the photo exactly as it is.</p>
            <div className="grid grid-cols-4 gap-3">
              {HERO_FILTERS.map((f) => (
                <button key={f.id} type="button" onClick={() => setFilter(f.id)} aria-pressed={filter === f.id} className="group text-left">
                  <span
                    className={cn(
                      "relative block aspect-square overflow-hidden rounded-xl bg-mist ring-offset-2 transition-shadow group-hover:ring-2 group-hover:ring-line",
                      filter === f.id && "ring-2 ring-ink group-hover:ring-ink",
                    )}
                  >
                    <HeroPhoto src={src} focusX={focus.x} focusY={focus.y} filter={f.id} sizes="120px" />
                  </span>
                  <span className={cn("mt-1.5 block text-[12px]", filter === f.id ? "font-semibold text-ink" : "text-muted")}>{f.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** A preview frame that mimics the home page: dark gradient and the headline over the photo. */
function Frame({ label, aspect, className, children }: { label: string; aspect: string; className?: string; children: React.ReactNode }) {
  return (
    <figure className={className}>
      <div className={cn("@container relative isolate overflow-hidden rounded-xl bg-black", aspect)}>
        {children}
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/5 to-black/70" />
        <p className="display absolute inset-x-0 bottom-[12%] px-[6%] text-center text-[9cqw] leading-[1.05] text-white">
          Portraits that feel like <em>you</em>.
        </p>
      </div>
      <figcaption className="mt-1.5 text-[12px] text-faint">{label}</figcaption>
    </figure>
  );
}
