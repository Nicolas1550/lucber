-- Ampliación no destructiva. Conserva todas las consultas anteriores.
ALTER TABLE public.lucber_chat_leads
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','quoted','won','lost')),
  ADD COLUMN IF NOT EXISTS read_at timestamptz,
  ADD COLUMN IF NOT EXISTS notes text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS notification_state text NOT NULL DEFAULT 'pending' CHECK (notification_state IN ('pending','sending','sent','failed')),
  ADD COLUMN IF NOT EXISTS notified_at timestamptz,
  ADD COLUMN IF NOT EXISTS notification_attempt_at timestamptz;
CREATE INDEX IF NOT EXISTS lucber_chat_leads_status_idx ON public.lucber_chat_leads (status, created_at DESC);
CREATE TABLE IF NOT EXISTS public.lucber_web_metrics (
  day date NOT NULL,
  event text NOT NULL,
  page text NOT NULL,
  target text NOT NULL DEFAULT '',
  count integer NOT NULL DEFAULT 0 CHECK (count >= 0),
  PRIMARY KEY (day, event, page, target)
);
CREATE TABLE IF NOT EXISTS public.lucber_report_log (
  day date PRIMARY KEY,
  sent_at timestamptz
);
