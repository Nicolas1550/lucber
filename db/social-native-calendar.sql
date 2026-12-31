CREATE TABLE IF NOT EXISTS public.lucber_social_native_imports (
 platform text NOT NULL CHECK(platform='tiktok'),
 month date NOT NULL CHECK(EXTRACT(DAY FROM month)=1),
 captured_at timestamptz NOT NULL DEFAULT now(),
 posts jsonb NOT NULL CHECK(jsonb_typeof(posts)='array' AND jsonb_array_length(posts)<=1000),
 PRIMARY KEY(platform,month)
);
ALTER TABLE public.lucber_social_native_imports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lucber_social_native_imports FROM PUBLIC;
