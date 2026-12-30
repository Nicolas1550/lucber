CREATE TABLE IF NOT EXISTS public.lucber_project_quotes (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 project_id bigint NOT NULL REFERENCES public.lucber_client_projects(id),
 title text NOT NULL CHECK(char_length(title) BETWEEN 2 AND 120),
 scope text NOT NULL CHECK(char_length(scope) BETWEEN 3 AND 4000),
 amount_cents bigint NOT NULL CHECK(amount_cents BETWEEN 100 AND 100000000000),
 first_cents bigint NOT NULL CHECK(first_cents>0 AND first_cents<=amount_cents),
 expires_on date NOT NULL, first_due date NOT NULL, second_due date,
 status text NOT NULL DEFAULT 'sent' CHECK(status IN ('sent','accepted','declined','withdrawn')),
 created_at timestamptz NOT NULL DEFAULT now(), decided_at timestamptz,
 CHECK((first_cents=amount_cents AND second_due IS NULL) OR (first_cents<amount_cents AND second_due IS NOT NULL AND second_due>=first_due))
);
CREATE INDEX IF NOT EXISTS lucber_quotes_project_idx ON public.lucber_project_quotes(project_id,id DESC);
ALTER TABLE public.lucber_project_charges ADD COLUMN IF NOT EXISTS quote_id bigint REFERENCES public.lucber_project_quotes(id);
ALTER TABLE public.lucber_project_charges ADD COLUMN IF NOT EXISTS quote_part smallint CHECK(quote_part IN (1,2));
CREATE UNIQUE INDEX IF NOT EXISTS lucber_quote_charge_part_idx ON public.lucber_project_charges(quote_id,quote_part) WHERE quote_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS public.lucber_transfer_settings (
 id integer PRIMARY KEY CHECK(id=1), account_code text NOT NULL CHECK(char_length(account_code) BETWEEN 3 AND 60),
 holder text NOT NULL CHECK(char_length(holder) BETWEEN 2 AND 120)
);
CREATE TABLE IF NOT EXISTS public.lucber_transfer_reports (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, charge_id bigint NOT NULL REFERENCES public.lucber_project_charges(id),
 amount_cents bigint NOT NULL CHECK(amount_cents>0), reference text NOT NULL CHECK(char_length(reference) BETWEEN 3 AND 180),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','verified','rejected')),
 created_at timestamptz NOT NULL DEFAULT now(), reviewed_at timestamptz, payment_id bigint UNIQUE REFERENCES public.lucber_project_payments(id)
);
CREATE UNIQUE INDEX IF NOT EXISTS lucber_transfer_pending_idx ON public.lucber_transfer_reports(charge_id) WHERE status='pending';
CREATE TABLE IF NOT EXISTS public.lucber_mp_orders (
 id uuid PRIMARY KEY, charge_id bigint NOT NULL REFERENCES public.lucber_project_charges(id),
 amount_cents bigint NOT NULL CHECK(amount_cents>0), seller_id text NOT NULL,
 order_id text UNIQUE, checkout_url text,
 state text NOT NULL DEFAULT 'creating' CHECK(state IN ('creating','open','paid','terminal','review')),
 provider_status text NOT NULL DEFAULT '', payment_id bigint UNIQUE REFERENCES public.lucber_project_payments(id),
 created_at timestamptz NOT NULL DEFAULT now(), provider_updated_at timestamptz,
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS lucber_mp_active_idx ON public.lucber_mp_orders(charge_id) WHERE state IN ('creating','open','paid','review');
ALTER TABLE public.lucber_project_quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lucber_transfer_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lucber_transfer_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lucber_mp_orders ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lucber_project_quotes, public.lucber_transfer_settings, public.lucber_transfer_reports, public.lucber_mp_orders FROM PUBLIC;
