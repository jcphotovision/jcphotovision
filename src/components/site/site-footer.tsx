import Link from "next/link";
import { OTHER_PROFILES, STUDIO_ADDRESS, STUDIO_CITY_LINE, STUDIO_MAP_URL } from "@/lib/studio";

type Props = {
  businessName: string;
  email: string;
  phone: string | null;
  instagram: string | null;
  categories: { slug: string; name: string }[];
  occasions: { path: string; label: string }[];
};

export function SiteFooter({ businessName, email, phone, instagram, categories, occasions }: Props) {
  return (
    <footer className="bg-mist text-ink">
      <div className="container-x py-20 md:py-28">
        <div className="flex flex-col items-start justify-between gap-10 border-b border-line pb-16 md:flex-row md:items-end">
          <h2 className="display max-w-2xl text-5xl md:text-7xl">
            Let&apos;s make something <em>timeless</em>.
          </h2>
          <Link href="/book" className="btn btn-primary btn-lg">
            Book a session
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-10 pt-14 text-[14px] md:grid-cols-5">
          <div>
            <p className="eyebrow mb-4">Explore</p>
            <ul className="space-y-2.5 text-ink-2">
              <li><Link href="/portfolio" className="hover:text-ink">Portfolio</Link></li>
              <li><Link href="/services" className="hover:text-ink">Sessions & pricing</Link></li>
              <li><Link href="/about" className="hover:text-ink">About</Link></li>
              <li><Link href="/contact" className="hover:text-ink">Contact</Link></li>
            </ul>
          </div>
          <div>
            <p className="eyebrow mb-4">Occasions</p>
            <ul className="space-y-2.5 text-ink-2">
              {occasions.map((o) => (
                <li key={o.path}>
                  <Link href={o.path} className="hover:text-ink">{o.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="eyebrow mb-4">Sessions</p>
            <ul className="space-y-2.5 text-ink-2">
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link href={`/services/${c.slug}`} className="hover:text-ink">{c.name}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="eyebrow mb-4">Studio</p>
            <ul className="space-y-2.5 text-ink-2">
              <li>
                <a href={STUDIO_MAP_URL} target="_blank" rel="noreferrer" className="hover:text-ink">
                  {STUDIO_ADDRESS.street}
                  <br />
                  {STUDIO_CITY_LINE}
                </a>
                <span className="mt-0.5 block text-muted">By appointment</span>
              </li>
              <li>
                {/* May break before the @ on narrow phones instead of running off the screen. */}
                <a href={`mailto:${email}`} className="hover:text-ink">
                  {email.split("@")[0]}
                  <wbr />@{email.split("@")[1]}
                </a>
              </li>
              {phone && <li><a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="hover:text-ink">{phone}</a></li>}
              {instagram && (
                <li>
                  <a href={`https://instagram.com/${instagram}`} target="_blank" rel="noreferrer" className="hover:text-ink">
                    Instagram @{instagram}
                  </a>
                </li>
              )}
              <li className="flex gap-x-4">
                {OTHER_PROFILES.map((p) => (
                  <a key={p.name} href={p.url} target="_blank" rel="noreferrer" className="hover:text-ink">
                    {p.name}
                  </a>
                ))}
              </li>
            </ul>
          </div>
          <div>
            <p className="eyebrow mb-4">Clients</p>
            <ul className="space-y-2.5 text-ink-2">
              <li><Link href="/book" className="hover:text-ink">Book online</Link></li>
              <li><Link href="/contact" className="hover:text-ink">Ask a question</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-16 text-[12px] text-faint">
          <p>© {new Date().getFullYear()} {businessName}. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
