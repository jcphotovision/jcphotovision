import type { Viewport } from "next";

export const viewport: Viewport = { themeColor: "#f5f5f7" };

/** The dashboard keeps the original light look (the [data-admin] colours in globals.css). */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-admin className="min-h-screen bg-canvas text-ink">
      {children}
    </div>
  );
}
