-- Migración aditiva: no se eliminan consultas, usuarios ni métricas anteriores.
ALTER TABLE public.lucber_chat_leads
 ADD COLUMN IF NOT EXISTS lead_channel text NOT NULL DEFAULT 'chat' CHECK (lead_channel IN ('chat','calculator','contact')),
 ADD COLUMN IF NOT EXISTS attribution_source text NOT NULL DEFAULT 'unknown',
 ADD COLUMN IF NOT EXISTS attribution_campaign text NOT NULL DEFAULT '',
 ADD COLUMN IF NOT EXISTS attribution_content text NOT NULL DEFAULT '',
 ADD COLUMN IF NOT EXISTS requested_service text,
 ADD COLUMN IF NOT EXISTS requested_options jsonb NOT NULL DEFAULT '[]'::jsonb,
 ADD COLUMN IF NOT EXISTS estimated_base integer CHECK(estimated_base >= 0),
 ADD COLUMN IF NOT EXISTS business_name text NOT NULL DEFAULT '',
 ADD COLUMN IF NOT EXISTS follow_up_on date,
 ADD COLUMN IF NOT EXISTS last_contact_at timestamptz,
 ADD COLUMN IF NOT EXISTS proposal_title text,
 ADD COLUMN IF NOT EXISTS proposal_amount integer CHECK(proposal_amount >= 0 AND proposal_amount <= 1000000000),
 ADD COLUMN IF NOT EXISTS proposal_scope text,
 ADD COLUMN IF NOT EXISTS proposal_valid_until date,
 ADD COLUMN IF NOT EXISTS proposal_updated_at timestamptz;
CREATE INDEX IF NOT EXISTS lucber_leads_follow_up_idx ON public.lucber_chat_leads(follow_up_on) WHERE status IN ('new','contacted','quoted');
CREATE INDEX IF NOT EXISTS lucber_leads_attribution_idx ON public.lucber_chat_leads(created_at, attribution_source);
CREATE TABLE IF NOT EXISTS public.lucber_campaign_views (
 day date NOT NULL,
 source text NOT NULL,
 campaign text NOT NULL DEFAULT '',
 content text NOT NULL DEFAULT '',
 count integer NOT NULL DEFAULT 0 CHECK(count >= 0),
 PRIMARY KEY(day,source,campaign,content)
);
