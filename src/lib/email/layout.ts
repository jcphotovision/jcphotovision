/**
 * Email building blocks. Table-based markup with inline styles, because many mail clients
 * (Outlook, Gmail) ignore stylesheets and modern layout. Every dynamic value goes through esc().
 */
import { appUrl } from "../utils";

export type Brand = {
  businessName: string;
  email: string;
  phone?: string | null;
  location?: string | null;
};

const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const SERIF = "Georgia,'Times New Roman',Times,serif";
const INK = "#1d1d1f";
const INK2 = "#424245";
const MUTED = "#86868b";
const LINE = "#e8e8ed";
const GOLD = "#9c7c54";
const MIST = "#f5f5f7";

export function esc(value: string | number | null | undefined): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Escape and keep the writer's line breaks. */
export function escMultiline(value: string): string {
  return esc(value).replace(/\r?\n/g, "<br>");
}

export function p(html: string, opts: { muted?: boolean; small?: boolean } = {}) {
  const size = opts.small ? 13 : 15;
  return `<p style="margin:0 0 16px;font-family:${SANS};font-size:${size}px;line-height:1.65;color:${opts.muted ? MUTED : INK2};">${html}</p>`;
}

export function h2(text: string) {
  return `<p style="margin:32px 0 12px;font-family:${SANS};font-size:11px;font-weight:600;letter-spacing:1.6px;text-transform:uppercase;color:${MUTED};">${esc(text)}</p>`;
}

export function button(href: string, label: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 8px;"><tr>
<td style="border-radius:980px;background:${INK};"><a href="${esc(href)}" style="display:inline-block;padding:13px 26px;font-family:${SANS};font-size:14px;font-weight:500;color:#ffffff;text-decoration:none;border-radius:980px;">${esc(label)}</a></td>
</tr></table>`;
}

/** Two-column label/value rows separated by hairlines. Values are pre-escaped HTML. */
export function rows(items: Array<[label: string, valueHtml: string] | null | false>, opts: { strongLast?: boolean } = {}) {
  const list = items.filter(Boolean) as Array<[string, string]>;
  const body = list
    .map(([label, value], i) => {
      const strong = opts.strongLast && i === list.length - 1;
      const top = i === 0 ? "" : `border-top:1px solid ${LINE};`;
      const weight = strong ? "font-weight:600;color:" + INK + ";" : "color:" + INK + ";";
      return `<tr>
<td style="${top}padding:11px 0;font-family:${SANS};font-size:14px;color:${MUTED};vertical-align:top;">${esc(label)}</td>
<td align="right" style="${top}padding:11px 0 11px 16px;font-family:${SANS};font-size:14px;${weight}vertical-align:top;">${value}</td>
</tr>`;
    })
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">${body}</table>`;
}

/** Soft grey panel, e.g. to echo a client's message. */
export function panel(html: string) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 8px;"><tr>
<td style="background:${MIST};border-radius:14px;padding:18px 20px;font-family:${SANS};font-size:14px;line-height:1.65;color:${INK2};">${html}</td>
</tr></table>`;
}

export function signOff(brand: Brand) {
  return `<p style="margin:32px 0 0;font-family:${SANS};font-size:15px;line-height:1.65;color:${INK2};">Warmly,<br><span style="font-family:${SERIF};font-size:19px;color:${INK};">${esc(brand.businessName)}</span></p>`;
}

export function layout(opts: { brand: Brand; preheader: string; eyebrow: string; heading: string; body: string; footerNote?: string }) {
  const { brand } = opts;
  const site = appUrl("/");
  const siteLabel = site.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const contact = [brand.location, brand.email, brand.phone].filter(Boolean).map(esc).join(" &nbsp;·&nbsp; ");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${esc(opts.heading)}</title>
<style>@media (max-width:600px){.card{padding:34px 22px!important}.h1{font-size:26px!important}}</style>
</head>
<body style="margin:0;padding:0;background:${MIST};-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(opts.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${MIST};">
<tr><td align="center" style="padding:40px 14px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
<tr><td align="center" style="padding:0 0 26px;font-family:${SERIF};font-size:24px;letter-spacing:0.3px;">
<a href="${esc(site)}" style="color:${INK};text-decoration:none;">${esc(brand.businessName)}</a>
</td></tr>
<tr><td class="card" style="background:#ffffff;border-radius:22px;padding:44px 40px;">
<p style="margin:0 0 14px;font-family:${SANS};font-size:11px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:${GOLD};">${esc(opts.eyebrow)}</p>
<h1 class="h1" style="margin:0 0 22px;font-family:${SERIF};font-size:31px;font-weight:normal;line-height:1.18;color:${INK};">${esc(opts.heading)}</h1>
${opts.body}
</td></tr>
<tr><td align="center" style="padding:26px 20px 0;font-family:${SANS};font-size:12px;line-height:1.8;color:${MUTED};">
${opts.footerNote ? `${opts.footerNote}<br>` : ""}${contact}<br>
<a href="${esc(site)}" style="color:${MUTED};text-decoration:underline;">${esc(siteLabel)}</a>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

/** Plain-text twin of an email (shown by clients that block HTML; also helps deliverability). */
export function textEmail(lines: Array<string | null | false | undefined>, brand: Brand) {
  const body = lines.filter((l) => l !== null && l !== false && l !== undefined).join("\n");
  return `${body}\n\n—\n${brand.businessName}\n${[brand.location, brand.email, brand.phone].filter(Boolean).join(" · ")}\n${appUrl("/")}\n`;
}
