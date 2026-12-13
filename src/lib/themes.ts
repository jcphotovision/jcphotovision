// Colour themes for the public site. The colours themselves live in src/app/globals.css
// ([data-theme="…"] blocks); this list drives the theme switcher and the startup script.
// The switcher is a temporary tool for choosing the studio's palette.

export type Theme = { id: string; name: string; description: string };

export const THEMES: Theme[] = [
  { id: "onyx", name: "Onyx", description: "Black, ivory and ice blue" },
  { id: "noir-gold", name: "Noir Gold", description: "Black with champagne gold" },
  { id: "emerald", name: "Emerald", description: "Deep green with antique gold" },
  { id: "bordeaux", name: "Bordeaux", description: "Wine red with rose gold" },
  { id: "midnight", name: "Midnight", description: "Navy with champagne" },
  { id: "champagne", name: "Champagne", description: "Ivory, espresso and gold" },
  { id: "rose", name: "Rosé", description: "Blush, cocoa and rose gold" },
  { id: "classic", name: "Classic", description: "The original white look" },
];

export const DEFAULT_THEME = "onyx";
export const THEME_STORAGE_KEY = "jc-theme";

/**
 * Runs in <head> before the first paint: applies ?theme=… from the URL (and remembers it, so a
 * link can show someone a palette) or the theme saved by the switcher. The dashboard always uses classic.
 */
export const themeScript = `(function(){try{var ids=${JSON.stringify(THEMES.map((t) => t.id))};var q=new URLSearchParams(location.search).get("theme");if(q&&ids.indexOf(q)>-1)localStorage.setItem("${THEME_STORAGE_KEY}",q);var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(/^\\/admin(\\/|$)/.test(location.pathname))t="classic";if(t&&ids.indexOf(t)>-1)document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

/** The saved theme if it is a known one, else the default. Browser only. */
export function storedTheme(): string {
  try {
    const t = localStorage.getItem(THEME_STORAGE_KEY);
    if (t && THEMES.some((x) => x.id === t)) return t;
  } catch {
    /* storage unavailable */
  }
  return DEFAULT_THEME;
}
