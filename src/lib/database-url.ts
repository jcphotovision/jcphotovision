/**
 * Connection string for Prisma Client, tuned for poolers:
 * - Neon's pooled host ("-pooler.") runs PgBouncer in transaction mode → disable prepared statements.
 * - Neon's free tier suspends idle databases; the first connection can take a few seconds → longer timeout.
 * Shared by the app (src/lib/db.ts) and the seed script.
 */
export function databaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    if (url.hostname.includes("-pooler.") && !url.searchParams.has("pgbouncer")) url.searchParams.set("pgbouncer", "true");
    if (!url.searchParams.has("connect_timeout")) url.searchParams.set("connect_timeout", "15");
    return url.toString();
  } catch {
    return raw;
  }
}
