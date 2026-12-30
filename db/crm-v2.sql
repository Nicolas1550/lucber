-- Lucber CRM 2.0: additive, private tables. No existing rows are changed.
CREATE TABLE IF NOT EXISTS public.lucber_crm_project_links (
 lead_id bigint PRIMARY KEY REFERENCES public.lucber_chat_leads(id),
 project_id bigint NOT NULL UNIQUE REFERENCES public.lucber_client_projects(id),
 created_by text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.lucber_crm_activity (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 lead_id bigint NOT NULL REFERENCES public.lucber_chat_leads(id),
 actor text NOT NULL, action text NOT NULL CHECK(action IN ('status','notes','follow_up','contacted','proposal','project_created','project_linked')),
 detail text NOT NULL DEFAULT '' CHECK(char_length(detail)<=500), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lucber_crm_activity_lead_idx ON public.lucber_crm_activity(lead_id,id DESC);
CREATE TABLE IF NOT EXISTS public.lucber_crm_expenses (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 description text NOT NULL CHECK(char_length(description) BETWEEN 2 AND 180),
 category text NOT NULL CHECK(category IN ('software','publicidad','hosting','colaboradores','equipamiento','otros')),
 currency text NOT NULL CHECK(currency IN ('ARS','USD')), amount_cents bigint NOT NULL CHECK(amount_cents BETWEEN 1 AND 100000000000),
 spent_on date NOT NULL, recorded_by text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 voided_at timestamptz, voided_by text
);
CREATE INDEX IF NOT EXISTS lucber_crm_expenses_date_idx ON public.lucber_crm_expenses(spent_on,id DESC) WHERE voided_at IS NULL;
ALTER TABLE public.lucber_crm_project_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lucber_crm_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lucber_crm_expenses ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lucber_crm_project_links,public.lucber_crm_activity,public.lucber_crm_expenses FROM PUBLIC;
