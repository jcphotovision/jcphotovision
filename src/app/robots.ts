import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/utils";

/**
 * Search engines and AI assistants may read the public site. Booking confirmations and private
 * offers are not listed here on purpose: they carry "noindex", which crawlers only see if they
 * are allowed to open the page.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/checkout/"] },
    sitemap: appUrl("/sitemap.xml"),
  };
}
