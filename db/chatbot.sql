-- Ejecutar una vez en el SQL Editor de Neon, en la base de datos indicada por DATABASE_URL.
CREATE TABLE IF NOT EXISTS lucber_chat_limits (
  day date NOT NULL,
  bucket text NOT NULL,
  count integer NOT NULL DEFAULT 0 CHECK (count >= 0),
  PRIMARY KEY (day, bucket)
);
CREATE TABLE IF NOT EXISTS lucber_chat_leads (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 100),
  contact text NOT NULL CHECK (char_length(contact) BETWEEN 5 AND 160),
  inquiry text NOT NULL CHECK (char_length(inquiry) BETWEEN 3 AND 1200),
  consent_at timestamptz NOT NULL DEFAULT now(),
  conversation jsonb NOT NULL DEFAULT '[]'::jsonb
);
CREATE INDEX IF NOT EXISTS lucber_chat_leads_created_idx ON lucber_chat_leads (created_at DESC);
-- Consulta para revisar oportunidades desde el SQL Editor:
-- SELECT id, created_at, name, contact, inquiry, conversation FROM lucber_chat_leads ORDER BY created_at DESC;
-- Eliminar los contadores que ya no sirven:
-- DELETE FROM lucber_chat_limits WHERE day < (now() AT TIME ZONE 'UTC')::date - 7;
