import type { Viewport } from "next";

export const viewport: Viewport = { themeColor: "#f5f5f7" };

/** The dashboard always uses the original look, whatever theme the public site shows. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-theme="classic" className="min-h-screen bg-canvas text-ink">
      {children}
    </div>
  );
}
