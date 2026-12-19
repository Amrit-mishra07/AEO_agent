import { neon } from '@neondatabase/serverless';

export function database() {
  return neon(process.env.AEO_ARCHIVE_URL, {
    fetchOptions: { signal: AbortSignal.timeout(10000), cache: 'no-store' },
  });
}

export async function saveReport(report) {
  if (!process.env.AEO_ARCHIVE_URL || report?.status !== 'completed' || !report.pages?.length) return;
  const sql = database();
  await sql`INSERT INTO public.aeo_reports (id, created_at, report)
    VALUES (${report.id}, ${report.created_at}::timestamp AT TIME ZONE 'UTC', ${JSON.stringify(report)}::jsonb)
    ON CONFLICT (id) DO NOTHING`;
}

export async function archivedReport(id, owner = 'operator') {
  if (!process.env.AEO_ARCHIVE_URL) return null;
  const sql = database();
  const [row] = await sql`SELECT report FROM public.aeo_reports WHERE id = ${id} AND COALESCE(report->>'owner_id', 'operator') = ${owner}`;
  return row?.report ?? null;
}

export async function withArchive(local, owner = 'operator') {
  if (!process.env.AEO_ARCHIVE_URL) return local;
  const sql = database();
  const rows = await sql`SELECT report - ARRAY['pages','seo_issues','schema_gaps','citations','content_scores','llms_txt'] AS summary
    FROM public.aeo_reports WHERE COALESCE(report->>'owner_id', 'operator') = ${owner} ORDER BY created_at DESC LIMIT 20`;
  const combined = new Map(rows.map(({summary}) => [summary.id, summary]));
  for (const row of local) combined.set(row.id, row);
  return [...combined.values()].sort((a,b) => b.created_at.localeCompare(a.created_at)).slice(0,20);
}
