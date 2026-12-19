import { database } from './archive';
import { getDB } from './db';

export function dailyLimit() {
  const value = Number(process.env.AEO_DAILY_LIMIT);
  return Number.isSafeInteger(value) && value > 0 ? value : 3;
}

export async function remaining(account) {
  const today = new Date().toISOString().slice(0, 10);
  const row = process.env.AEO_ARCHIVE_URL
    ? (await database()`SELECT used FROM public.aeo_usage WHERE account = ${account} AND day = ${today}`)[0]
    : getDB().prepare('SELECT used FROM aeo_usage WHERE account = ? AND day = ?').get(account, today);
  return Math.max(0, dailyLimit() - (row?.used || 0));
}

export async function reserveAudit(account) {
  const today = new Date().toISOString().slice(0, 10);
  const limit = dailyLimit();
  // A conditional upsert gives even simultaneous requests a single atomic decision.
  if (process.env.AEO_ARCHIVE_URL) {
    const rows = await database()`INSERT INTO public.aeo_usage AS u (account, day, used)
      VALUES (${account}, ${today}, 1)
      ON CONFLICT (account) DO UPDATE SET day = excluded.day,
        used = CASE WHEN u.day < excluded.day THEN 1 ELSE u.used + 1 END
      WHERE u.day < excluded.day OR (u.day = excluded.day AND u.used < ${limit})
      RETURNING used`;
    return rows.length === 1;
  }
  return getDB().prepare(`INSERT INTO aeo_usage AS u (account, day, used) VALUES (?, ?, 1)
    ON CONFLICT (account) DO UPDATE SET day = excluded.day,
      used = CASE WHEN u.day < excluded.day THEN 1 ELSE u.used + 1 END
    WHERE u.day < excluded.day OR (u.day = excluded.day AND u.used < ?)`).run(account, today, limit).changes === 1;
}
