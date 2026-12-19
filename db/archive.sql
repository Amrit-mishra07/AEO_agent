CREATE TABLE IF NOT EXISTS public.aeo_reports (
  id text PRIMARY KEY,
  created_at timestamptz NOT NULL,
  report jsonb NOT NULL CHECK (report->>'status' = 'completed' AND report->>'id' = id)
);
CREATE INDEX IF NOT EXISTS aeo_reports_recent ON public.aeo_reports (created_at DESC);
