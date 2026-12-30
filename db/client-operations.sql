-- Additive migration for the client operations center.
CREATE TABLE IF NOT EXISTS public.lucber_project_charges (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, project_id bigint NOT NULL REFERENCES public.lucber_client_projects(id),
 title text NOT NULL CHECK(char_length(title) BETWEEN 2 AND 120), currency text NOT NULL CHECK(currency IN ('ARS','USD')),
 amount_cents bigint NOT NULL CHECK(amount_cents BETWEEN 1 AND 100000000000), due_on date NOT NULL,
 notes text NOT NULL DEFAULT '' CHECK(char_length(notes)<=500), created_at timestamptz NOT NULL DEFAULT now(), cancelled_at timestamptz
);
CREATE INDEX IF NOT EXISTS lucber_project_charges_idx ON public.lucber_project_charges(project_id,due_on,id);
CREATE TABLE IF NOT EXISTS public.lucber_project_payments (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, charge_id bigint NOT NULL REFERENCES public.lucber_project_charges(id),
 amount_cents bigint NOT NULL CHECK(amount_cents BETWEEN 1 AND 100000000000), paid_on date NOT NULL,
 reference text NOT NULL DEFAULT '' CHECK(char_length(reference)<=180), created_at timestamptz NOT NULL DEFAULT now(), voided_at timestamptz
);
CREATE INDEX IF NOT EXISTS lucber_project_payments_idx ON public.lucber_project_payments(charge_id,id DESC);
CREATE TABLE IF NOT EXISTS public.lucber_project_tickets (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, project_id bigint NOT NULL REFERENCES public.lucber_client_projects(id),
 subject text NOT NULL CHECK(char_length(subject) BETWEEN 3 AND 120), details text NOT NULL CHECK(char_length(details) BETWEEN 3 AND 2500),
 priority text NOT NULL CHECK(priority IN ('normal','high')), status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','working','resolved')),
 response text NOT NULL DEFAULT '' CHECK(char_length(response)<=2500), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lucber_project_tickets_idx ON public.lucber_project_tickets(project_id,updated_at DESC,id DESC);
CREATE TABLE IF NOT EXISTS public.lucber_project_briefs (
 project_id bigint PRIMARY KEY REFERENCES public.lucber_client_projects(id), description text NOT NULL CHECK(char_length(description) BETWEEN 3 AND 2000),
 audience text NOT NULL DEFAULT '' CHECK(char_length(audience)<=1200), goals text NOT NULL CHECK(char_length(goals) BETWEEN 3 AND 1500),
 style text NOT NULL DEFAULT '' CHECK(char_length(style)<=1200), links text NOT NULL DEFAULT '' CHECK(char_length(links)<=1200),
 assets text NOT NULL DEFAULT '' CHECK(char_length(assets)<=1200), status text NOT NULL DEFAULT 'submitted' CHECK(status IN ('submitted','reviewed')),
 admin_note text NOT NULL DEFAULT '' CHECK(char_length(admin_note)<=1500), submitted_at timestamptz NOT NULL DEFAULT now(), reviewed_at timestamptz
);
CREATE TABLE IF NOT EXISTS public.lucber_project_reports (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, project_id bigint NOT NULL REFERENCES public.lucber_client_projects(id),
 month date NOT NULL CHECK(extract(day from month)=1), channel text NOT NULL CHECK(channel IN ('Instagram','Facebook','TikTok','Meta Ads','Web','Otro')),
 source text NOT NULL CHECK(char_length(source) BETWEEN 2 AND 120),
 reach bigint CHECK(reach BETWEEN 0 AND 1000000000), impressions bigint CHECK(impressions BETWEEN 0 AND 1000000000),
 interactions bigint CHECK(interactions BETWEEN 0 AND 1000000000), clicks bigint CHECK(clicks BETWEEN 0 AND 1000000000), leads bigint CHECK(leads BETWEEN 0 AND 1000000000),
 spend_cents bigint CHECK(spend_cents BETWEEN 0 AND 100000000000), spend_currency text NOT NULL DEFAULT 'ARS' CHECK(spend_currency IN ('ARS','USD')),
 notes text NOT NULL DEFAULT '' CHECK(char_length(notes)<=2000), visible boolean NOT NULL DEFAULT true,
 updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(project_id,month,channel)
);
CREATE INDEX IF NOT EXISTS lucber_project_reports_idx ON public.lucber_project_reports(project_id,visible,month DESC);
CREATE TABLE IF NOT EXISTS public.lucber_project_activity_seen (
 project_id bigint NOT NULL REFERENCES public.lucber_client_projects(id), audience text NOT NULL CHECK(audience IN ('admin','client')),
 seen_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(project_id,audience)
);
ALTER TABLE public.lucber_project_charges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lucber_project_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lucber_project_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lucber_project_briefs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lucber_project_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lucber_project_activity_seen ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lucber_project_charges,public.lucber_project_payments,public.lucber_project_tickets,public.lucber_project_briefs,public.lucber_project_reports,public.lucber_project_activity_seen FROM PUBLIC;
