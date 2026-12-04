export const retentionMs = 30 * 24 * 60 * 60 * 1000;

// Await completion so Cloudflare records failures and exposes them in cron history.
export async function cleanupVisits(db: D1Database | undefined, now = Date.now()) {
  if (!db) throw new Error('DB binding is required for scheduled cleanup.');
  await db.prepare('DELETE FROM visits WHERE time < ?').bind(now - retentionMs).run();
}
