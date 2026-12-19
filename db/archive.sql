CREATE TABLE IF NOT EXISTS public.aeo_reports (
  id text PRIMARY KEY,
  created_at timestamptz NOT NULL,
  report jsonb NOT NULL CHECK (report->>'status' = 'completed' AND report->>'id' = id)
);
CREATE INDEX IF NOT EXISTS aeo_reports_recent ON public.aeo_reports (created_at DESC);

-- Reports created before Google sign-in belong to the operator.
CREATE INDEX IF NOT EXISTS aeo_reports_owner_recent
  ON public.aeo_reports ((COALESCE(report->>'owner_id', 'operator')), created_at DESC);
CREATE TABLE IF NOT EXISTS public.aeo_usage (
  account text PRIMARY KEY,
  day date NOT NULL,
  used integer NOT NULL CHECK (used > 0)
);
