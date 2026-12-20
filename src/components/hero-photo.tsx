import Image from "next/image";
import { heroFilter } from "@/lib/hero-filters";
import { cn } from "@/lib/utils";

/**
 * The home page photo, framed on its focus point and with its filter. Fills the nearest positioned
 * parent. Also used for the previews in the dashboard settings, so they match the live page.
 */
export function HeroPhoto({
  src,
  alt = "",
  focusX,
  focusY,
  filter,
  sizes,
  priority,
  className,
  onAspect,
}: {
  src: string;
  /** What the photo shows; leave empty for previews. */
  alt?: string;
  focusX: number;
  focusY: number;
  filter: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  /** Reports the photo's width ÷ height once it loads. */
  onAspect?: (aspect: number) => void;
}) {
  const f = heroFilter(filter);
  return (
    <>
      <Image
        src={src}
        alt={alt}
        fill
        priority={priority}
        sizes={sizes}
        className={cn("object-cover", className)}
        style={{ objectPosition: `${focusX}% ${focusY}%`, filter: f.css }}
        onLoad={onAspect ? (e) => onAspect(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight) : undefined}
      />
      {f.tint && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ backgroundColor: f.tint.color, mixBlendMode: f.tint.blend, opacity: f.tint.opacity }}
        />
      )}
    </>
  );
}
