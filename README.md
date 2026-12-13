# Jcphotovisions

An all-in-one platform for a portrait photography studio: portfolio, services with nested Bronze / Silver / Golden packages, online booking with add-ons, questionnaires, discount codes, e-signed contracts, deposit payments, quote / consultation / collaboration requests, and a private studio dashboard.

Built with Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Prisma and PostgreSQL.

```bash
npm install
cp .env.example .env            # then set ADMIN_PASSWORD
npx prisma dev --name jasmine   # local Postgres (separate terminal); paste its URL into .env
npm run db:migrate
npm run db:seed
npm run dev                     # http://localhost:3000 — dashboard at /admin
```

- Services, packages, prices, durations, deposits, add-ons, questionnaires, contracts and discount codes are all edited in the dashboard (`/admin/services`).
- `npm run db:upgrade` moves a database seeded before December 2026 onto the current service catalogue (deploys run it automatically; it does nothing once done).
- Payments run in simulated mode (`PAYMENT_PROVIDER=mock`) until Stripe test keys are added.
- Emails (inquiry auto-replies, booking confirmations, receipts) are saved for preview at `/admin/emails` until `RESEND_API_KEY` and `EMAIL_FROM` are set.
- The home page photo is chosen in the dashboard (Settings → Home page photo): pick one of the studio's photos, upload one or paste an https link, then set its focus point and an optional filter (`src/lib/hero-filters.ts`).
- Photos can be uploaded wherever the dashboard asks for one (home page, About, service and package covers). The browser resizes them to a large and a small WebP (`src/lib/prepare-photo.ts`); `src/lib/uploads.ts` stores them in Vercel Blob when `BLOB_READ_WRITE_TOKEN` is set, or in `public/uploads` (gitignored) during local development.
- Colours: the public site uses the Onyx palette (black, ivory and ice blue) and the dashboard keeps the original light palette; both are sets of `--t-*` variables at the top of `src/app/globals.css`.
- All imagery is the studio's own photography, taken from its Booksy portfolio: web-sized copies live in `public/photos` (a large and a small `-sm` WebP of each) and are listed in `prisma/photos.ts`; `prisma/portfolio.ts` sets up the default portfolio collections.

- Deploying a free demo to Vercel (Neon + Resend): [docs/DEPLOY.md](docs/DEPLOY.md).

The full phased plan (in Traditional Chinese) is in [docs/PLAN.md](docs/PLAN.md).
