-- Additive migration: private attachments and human-to-human conversations.
CREATE TABLE IF NOT EXISTS public.lucber_client_files (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 project_id bigint NOT NULL REFERENCES public.lucber_client_projects(id),
 title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
 filename text NOT NULL CHECK (char_length(filename) BETWEEN 1 AND 160),
 mime_type text NOT NULL CHECK (mime_type IN ('application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','image/jpeg','image/png','image/webp')),
 size_bytes integer NOT NULL CHECK(size_bytes BETWEEN 1 AND 3145728),
 payload bytea NOT NULL CHECK(octet_length(payload)=size_bytes),
 visible boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lucber_client_files_project_idx ON public.lucber_client_files(project_id,visible,id DESC);
ALTER TABLE public.lucber_client_files ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lucber_client_files FROM PUBLIC;

CREATE TABLE IF NOT EXISTS public.lucber_client_messages (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 project_id bigint NOT NULL REFERENCES public.lucber_client_projects(id),
 sender_role text NOT NULL CHECK(sender_role IN ('admin','client')),
 sender_name text NOT NULL CHECK(char_length(sender_name) BETWEEN 1 AND 100),
 body text NOT NULL CHECK(char_length(body) BETWEEN 1 AND 2000),
 request_id uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 read_at timestamptz,
 UNIQUE(project_id,sender_role,request_id)
);
CREATE INDEX IF NOT EXISTS lucber_client_messages_project_idx ON public.lucber_client_messages(project_id,id DESC);
CREATE INDEX IF NOT EXISTS lucber_client_messages_unread_idx ON public.lucber_client_messages(project_id,sender_role,id) WHERE read_at IS NULL;
CREATE INDEX IF NOT EXISTS lucber_client_messages_rate_idx ON public.lucber_client_messages(project_id,sender_role,created_at DESC);
ALTER TABLE public.lucber_client_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lucber_client_messages FROM PUBLIC;
