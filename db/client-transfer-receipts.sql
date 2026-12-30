CREATE TABLE IF NOT EXISTS public.lucber_transfer_receipts (
 report_id bigint PRIMARY KEY REFERENCES public.lucber_transfer_reports(id),
 filename text NOT NULL CHECK(char_length(filename) BETWEEN 1 AND 160),
 mime_type text NOT NULL CHECK(mime_type IN ('application/pdf','image/jpeg','image/png','image/webp')),
 size_bytes integer NOT NULL CHECK(size_bytes BETWEEN 1 AND 3145728),
 payload bytea NOT NULL CHECK(octet_length(payload)=size_bytes),
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.lucber_transfer_receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lucber_transfer_receipts FROM PUBLIC;
