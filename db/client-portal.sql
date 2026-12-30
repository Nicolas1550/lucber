-- Migración aditiva, independiente del CRM y de los usuarios existentes.
CREATE TABLE IF NOT EXISTS public.lucber_client_projects (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 client_email text NOT NULL CHECK (client_email=lower(client_email) AND char_length(client_email) BETWEEN 5 AND 160),
 business_name text NOT NULL CHECK (char_length(business_name) BETWEEN 2 AND 100),
 title text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 120),
 service text NOT NULL CHECK (char_length(service) BETWEEN 2 AND 120),
 phase text NOT NULL DEFAULT 'planning' CHECK (phase IN ('planning','design','development','review','live')),
 progress integer NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
 summary text NOT NULL DEFAULT '' CHECK (char_length(summary)<=2000),
 next_step text NOT NULL DEFAULT '' CHECK (char_length(next_step)<=500),
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lucber_client_projects_email_idx ON public.lucber_client_projects (client_email, active);
CREATE TABLE IF NOT EXISTS public.lucber_client_items (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 project_id bigint NOT NULL REFERENCES public.lucber_client_projects(id),
 kind text NOT NULL CHECK (kind IN ('content','design','milestone','report','document')),
 title text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 120),
 details text NOT NULL DEFAULT '' CHECK (char_length(details)<=4000),
 channel text NOT NULL DEFAULT '' CHECK (char_length(channel)<=60),
 due_on date,
 state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','approved','changes','published','info')),
 client_note text NOT NULL DEFAULT '' CHECK (char_length(client_note)<=1000),
 reviewed_at timestamptz,
 visible boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lucber_client_items_project_idx ON public.lucber_client_items(project_id, visible, due_on, id);
