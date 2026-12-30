-- Growth Analytics: three new private tables only; no changes to existing leads, expenses or payments.
CREATE TABLE IF NOT EXISTS public.lucber_growth_social_snapshots (
 day date NOT NULL,
 platform text NOT NULL CHECK (platform IN ('instagram','tiktok','facebook')),
 metrics jsonb NOT NULL CHECK (jsonb_typeof(metrics)='object'),
 provider_as_of timestamptz,
 captured_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(day,platform)
);
CREATE TABLE IF NOT EXISTS public.lucber_growth_ad_allocations (
 expense_id bigint PRIMARY KEY REFERENCES public.lucber_crm_expenses(id),
 source text NOT NULL CHECK (source IN ('instagram','tiktok','facebook','google','linkedin')),
 campaign text NOT NULL CHECK (campaign ~ '^ld-ads-[a-z0-9][a-z0-9_-]{0,40}$' AND char_length(campaign)<=48),
 updated_at timestamptz NOT NULL DEFAULT now(),
 updated_by text NOT NULL
);
CREATE TABLE IF NOT EXISTS public.lucber_growth_reports (
 week_start date NOT NULL,
 period_days integer NOT NULL CHECK (period_days IN (7,30,90)),
 report text NOT NULL CHECK (char_length(report) BETWEEN 1 AND 5000),
 generated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(week_start,period_days)
);
ALTER TABLE public.lucber_growth_social_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lucber_growth_ad_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lucber_growth_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lucber_growth_social_snapshots,public.lucber_growth_ad_allocations,public.lucber_growth_reports FROM PUBLIC;
