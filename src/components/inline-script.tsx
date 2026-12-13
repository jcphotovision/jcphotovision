"use client";

/**
 * A script that runs while the HTML is parsed, before the first paint. On the client it renders as
 * text/plain so React doesn't warn about rendering a <script> (see Next's "Preventing flash before
 * hydration" guide); suppressHydrationWarning covers that type difference.
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
