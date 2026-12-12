# Jasmine Gallery

An all-in-one platform for a portrait photography studio: portfolio, services & pricing, online booking with add-ons, e-signed contracts, deposit payments, and a private studio dashboard.

Built with Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Prisma and PostgreSQL.

```bash
npm install
cp .env.example .env            # then set ADMIN_PASSWORD
npx prisma dev --name jasmine   # local Postgres (separate terminal); paste its URL into .env
npm run db:migrate
npm run db:seed
npm run dev                     # http://localhost:3000 — dashboard at /admin
```

- Payments run in simulated mode (`PAYMENT_PROVIDER=mock`) until Stripe test keys are added.
- Emails (inquiry auto-replies, booking confirmations, receipts) are saved for preview at `/admin/emails` until `RESEND_API_KEY` and `EMAIL_FROM` are set.
- All imagery is Unsplash demo photography (`prisma/demo-images.ts`) — replace it from the dashboard before launch.

- Deploying a free demo to Vercel (Neon + Resend): [docs/DEPLOY.md](docs/DEPLOY.md).

The full phased plan (in Traditional Chinese) is in [docs/PLAN.md](docs/PLAN.md).
