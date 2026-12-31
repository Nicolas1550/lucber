-- PayPal orders and event receipts. Sandbox orders are separate from real charges.
CREATE TABLE IF NOT EXISTS public.lucber_paypal_orders (
 id uuid PRIMARY KEY,
 mode text NOT NULL CHECK(mode IN ('sandbox','live')),
 charge_id bigint REFERENCES public.lucber_project_charges(id),
 amount_ars_cents bigint CHECK(amount_ars_cents>0),
 amount_usd_cents bigint NOT NULL CHECK(amount_usd_cents>0),
 exchange_rate numeric CHECK(exchange_rate>0),
 markup_pct numeric CHECK(markup_pct BETWEEN 0 AND 100),
 rate_at timestamptz,
 merchant_id text NOT NULL,
 capture_key uuid NOT NULL UNIQUE,
 order_id text,
 checkout_url text,
 capture_id text,
 state text NOT NULL DEFAULT 'creating' CHECK(state IN ('creating','open','pending','paid','terminal','review')),
 provider_status text NOT NULL DEFAULT 'CREATING',
 gross_usd_cents bigint CHECK(gross_usd_cents>=0),
 fee_usd_cents bigint CHECK(fee_usd_cents>=0),
 net_usd_cents bigint CHECK(net_usd_cents>=0),
 payment_id bigint UNIQUE REFERENCES public.lucber_project_payments(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK((mode='sandbox' AND charge_id IS NULL AND amount_ars_cents IS NULL AND payment_id IS NULL) OR (mode='live' AND charge_id IS NOT NULL AND amount_ars_cents IS NOT NULL AND exchange_rate IS NOT NULL AND markup_pct IS NOT NULL AND rate_at IS NOT NULL)),
 UNIQUE(mode,order_id), UNIQUE(mode,capture_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS lucber_paypal_active_idx ON public.lucber_paypal_orders(charge_id) WHERE mode='live' AND state IN ('creating','open','pending','paid','review');
CREATE INDEX IF NOT EXISTS lucber_paypal_charge_idx ON public.lucber_paypal_orders(charge_id,created_at DESC);
CREATE TABLE IF NOT EXISTS public.lucber_paypal_events (
 mode text NOT NULL CHECK(mode IN ('sandbox','live')),
 event_id text NOT NULL,
 event_type text NOT NULL,
 order_id text,
 received_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(mode,event_id)
);
ALTER TABLE public.lucber_paypal_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lucber_paypal_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lucber_paypal_orders,public.lucber_paypal_events FROM PUBLIC;
