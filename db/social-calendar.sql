CREATE TABLE IF NOT EXISTS public.lucber_social_calendar_imports (
 provider text NOT NULL CHECK(provider='metricool'),
 month date NOT NULL CHECK(EXTRACT(DAY FROM month)=1),
 captured_at timestamptz NOT NULL DEFAULT now(),
 posts jsonb NOT NULL CHECK(jsonb_typeof(posts)='array' AND jsonb_array_length(posts)<=1000),
 PRIMARY KEY(provider,month)
);
ALTER TABLE public.lucber_social_calendar_imports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lucber_social_calendar_imports FROM PUBLIC;
