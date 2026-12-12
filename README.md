# Jasmine Gallery

An all-in-one platform for a portrait photography studio: portfolio, services & pricing, online booking with add-ons, e-signed contracts, deposit payments, and a private studio dashboard.

Built with Next.js 16 (App Router), TypeScript, Tailwind CSS v4 and Prisma (SQLite in development, PostgreSQL in production).

```bash
npm install
cp .env.example .env   # then set ADMIN_PASSWORD
npm run db:push
npm run db:seed
npm run dev            # http://localhost:3000 — dashboard at /admin
```

- Payments run in simulated mode (`PAYMENT_PROVIDER=mock`) until Stripe test keys are added.
- Emails (inquiry auto-replies, booking confirmations, receipts) are saved for preview at `/admin/emails` until `RESEND_API_KEY` and `EMAIL_FROM` are set.
- All imagery is Unsplash demo photography (`prisma/demo-images.ts`) — replace it from the dashboard before launch.

The full phased plan (in Traditional Chinese) is in [docs/PLAN.md](docs/PLAN.md).
