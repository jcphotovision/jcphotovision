// Filters for the home page photo, chosen in the dashboard settings.
// `css` is a CSS filter on the photo; `tint` lays a colour over it with a blend mode.

export type HeroFilter = {
  id: string;
  name: string;
  css?: string;
  tint?: { color: string; blend: "soft-light" | "overlay" | "multiply" | "screen" | "color"; opacity: number };
};

export const HERO_FILTERS: HeroFilter[] = [
  { id: "none", name: "Original" },
  { id: "mono", name: "Black & white", css: "grayscale(1) contrast(1.1)" },
  { id: "noir", name: "Noir", css: "grayscale(1) contrast(1.45) brightness(0.82)" },
  { id: "golden", name: "Golden hour", css: "saturate(1.1) contrast(1.05) sepia(0.2)", tint: { color: "#ffa64d", blend: "soft-light", opacity: 0.5 } },
  { id: "rose", name: "Rosé", css: "saturate(1.05) brightness(1.02)", tint: { color: "#f48fb1", blend: "soft-light", opacity: 0.5 } },
  { id: "ice", name: "Ice", css: "saturate(0.6) contrast(1.08) brightness(0.96)", tint: { color: "#6f9fc8", blend: "color", opacity: 0.3 } },
  { id: "matte", name: "Matte", css: "contrast(0.8) saturate(0.78) brightness(1.08)" },
  { id: "vintage", name: "Vintage", css: "sepia(0.45) saturate(0.85) contrast(0.92) brightness(1.03)" },
];

export function heroFilter(id: string | null | undefined): HeroFilter {
  return HERO_FILTERS.find((f) => f.id === id) ?? HERO_FILTERS[0];
}

export function isHeroFilter(id: string): boolean {
  return HERO_FILTERS.some((f) => f.id === id);
}
