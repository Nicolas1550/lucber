-- Lucber Partners: isolated, additive migration. Existing CRM/payment data is untouched.
CREATE TABLE IF NOT EXISTS public.lucber_partners (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 name text NOT NULL CHECK(char_length(name) BETWEEN 2 AND 100),
 email text NOT NULL UNIQUE CHECK(email=lower(trim(email)) AND char_length(email) BETWEEN 5 AND 160),
 commission_bps integer NOT NULL DEFAULT 2000 CHECK(commission_bps BETWEEN 0 AND 10000),
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(), created_by text NOT NULL
);
CREATE TABLE IF NOT EXISTS public.lucber_partner_links (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 partner_id bigint NOT NULL REFERENCES public.lucber_partners(id),
 slug text NOT NULL UNIQUE CHECK(slug ~ '^[a-z0-9][a-z0-9-]{2,63}$'),
 channel text NOT NULL CHECK(channel IN ('tiktok','instagram','facebook','youtube','whatsapp','linkedin','other')),
 label text NOT NULL CHECK(char_length(label) BETWEEN 2 AND 100),
 active boolean NOT NULL DEFAULT true,created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lucber_partner_links_owner_idx ON public.lucber_partner_links(partner_id,id);
CREATE TABLE IF NOT EXISTS public.lucber_partner_visits (
 token_hash text PRIMARY KEY CHECK(token_hash ~ '^[a-f0-9]{64}$'),
 first_link_id bigint REFERENCES public.lucber_partner_links(id),
 first_source text NOT NULL CHECK(char_length(first_source) BETWEEN 2 AND 24),
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL DEFAULT (now()+interval '30 days')
);
CREATE TABLE IF NOT EXISTS public.lucber_partner_touches (
 token_hash text NOT NULL REFERENCES public.lucber_partner_visits(token_hash),
 link_id bigint NOT NULL REFERENCES public.lucber_partner_links(id),
 day date NOT NULL DEFAULT ((now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(token_hash,link_id,day)
);
CREATE INDEX IF NOT EXISTS lucber_partner_touches_link_idx ON public.lucber_partner_touches(link_id,day);
CREATE TABLE IF NOT EXISTS public.lucber_partner_referrals (
 lead_id bigint PRIMARY KEY REFERENCES public.lucber_chat_leads(id),
 partner_id bigint NOT NULL REFERENCES public.lucber_partners(id),
 link_id bigint NOT NULL REFERENCES public.lucber_partner_links(id),
 contact_key text NOT NULL UNIQUE CHECK(char_length(contact_key) BETWEEN 5 AND 160),
 commission_bps integer NOT NULL CHECK(commission_bps BETWEEN 0 AND 10000),
 visit_hash text REFERENCES public.lucber_partner_visits(token_hash),
 method text NOT NULL DEFAULT 'tracked' CHECK(method IN ('tracked','manual')),
 created_at timestamptz NOT NULL DEFAULT now(), created_by text NOT NULL DEFAULT 'system',
 reason text NOT NULL DEFAULT '' CHECK(char_length(reason)<=500)
);
CREATE INDEX IF NOT EXISTS lucber_partner_referral_owner_idx ON public.lucber_partner_referrals(partner_id,created_at);
CREATE TABLE IF NOT EXISTS public.lucber_partner_payouts (
 payment_id bigint PRIMARY KEY REFERENCES public.lucber_project_payments(id),
 partner_id bigint NOT NULL REFERENCES public.lucber_partners(id),
 commission_cents bigint NOT NULL CHECK(commission_cents>=0),
 currency text NOT NULL CHECK(currency IN ('ARS','USD')),
 reference text NOT NULL CHECK(char_length(reference) BETWEEN 2 AND 180),
 recorded_by text NOT NULL, recorded_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.lucber_partner_audit (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 partner_id bigint NOT NULL REFERENCES public.lucber_partners(id),
 actor text NOT NULL, action text NOT NULL, detail text NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lucber_partner_audit_owner_idx ON public.lucber_partner_audit(partner_id,id DESC);
-- One initial paid proposal per referred project. Select the first quote with any
-- recorded payment (including voided ones) so a refund cannot switch the eligible quote.
-- Derived from the existing ledger, not from the commercial "won" status.
CREATE OR REPLACE VIEW public.lucber_partner_commissions WITH (security_invoker=true) AS
 SELECT r.partner_id,r.lead_id,r.link_id,p.id payment_id,c.quote_id,c.currency,p.amount_cents,p.paid_on,
  r.commission_bps,((p.amount_cents*r.commission_bps+5000)/10000)::bigint commission_cents,
  po.recorded_at AS paid_out_at,po.reference payout_reference,
  CASE WHEN p.voided_at IS NOT NULL OR c.cancelled_at IS NOT NULL THEN CASE WHEN po.payment_id IS NOT NULL THEN 'adjustment' ELSE 'reversed' END
       WHEN EXISTS(SELECT 1 FROM public.lucber_mp_orders o WHERE o.payment_id=p.id AND o.state='review') THEN 'review'
       WHEN po.payment_id IS NOT NULL THEN 'paid' ELSE 'pending' END AS state
 FROM public.lucber_partner_referrals r
 JOIN public.lucber_crm_project_links k ON k.lead_id=r.lead_id
 JOIN LATERAL (SELECT c0.quote_id FROM public.lucber_project_charges c0
   JOIN public.lucber_project_payments p0 ON p0.charge_id=c0.id
   JOIN public.lucber_project_quotes q0 ON q0.id=c0.quote_id
   WHERE c0.project_id=k.project_id AND q0.status='accepted'
   ORDER BY p0.id LIMIT 1) initial ON true
 JOIN public.lucber_project_charges c ON c.project_id=k.project_id AND c.quote_id=initial.quote_id
 JOIN public.lucber_project_payments p ON p.charge_id=c.id
 LEFT JOIN public.lucber_partner_payouts po ON po.payment_id=p.id;
ALTER TABLE public.lucber_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lucber_partner_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lucber_partner_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lucber_partner_touches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lucber_partner_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lucber_partner_payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lucber_partner_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lucber_partners,public.lucber_partner_links,public.lucber_partner_visits,public.lucber_partner_touches,public.lucber_partner_referrals,public.lucber_partner_payouts,public.lucber_partner_audit,public.lucber_partner_commissions FROM PUBLIC;
