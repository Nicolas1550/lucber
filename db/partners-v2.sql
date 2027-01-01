-- @statement
-- Aditiva: no cambia URLs, comisiones, clientes ni estados de enlaces existentes.
ALTER TABLE public.lucber_partner_links ADD COLUMN IF NOT EXISTS is_primary boolean NOT NULL DEFAULT false;
-- @statement
CREATE UNIQUE INDEX IF NOT EXISTS lucber_partner_primary_channel_idx ON public.lucber_partner_links(partner_id,channel) WHERE is_primary;
-- @statement
CREATE OR REPLACE FUNCTION public.lucber_provision_partner_links(p_owner bigint,p_tiktok_slug text DEFAULT NULL,p_actor text DEFAULT 'system')
RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public AS $$
DECLARE
 base text; network text; label_text text; slug_text text; fallback text; existing_id bigint;
 n integer; inserted_id bigint; created_count integer:=0;
BEGIN
 -- This lock also serializes per-partner campaign creation.
 PERFORM 1 FROM public.lucber_partners WHERE id=p_owner FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Partner inexistente'; END IF;
 IF p_tiktok_slug IS NOT NULL AND p_tiktok_slug !~ '^[a-z0-9][a-z0-9-]{2,63}$' THEN RAISE EXCEPTION 'Código inválido'; END IF;
 SELECT slug INTO base FROM public.lucber_partner_links WHERE partner_id=p_owner AND channel='tiktok' ORDER BY is_primary DESC,id LIMIT 1;
 base:=coalesce(p_tiktok_slug,base,'partner-'||p_owner);
 base:=rtrim(left(regexp_replace(base,'-tiktok$',''),40),'-');
 IF base='' THEN base:='partner-'||p_owner; END IF;
 FOR network,label_text IN SELECT * FROM (VALUES ('tiktok','TikTok'),('instagram','Instagram'),('facebook','Facebook'),('youtube','YouTube'),('whatsapp','WhatsApp'),('linkedin','LinkedIn'),('other','General')) AS channels(code,label)
 LOOP
  IF EXISTS(SELECT 1 FROM public.lucber_partner_links WHERE partner_id=p_owner AND channel=network AND is_primary) THEN CONTINUE; END IF;
  -- Keep an already-created URL and its active/paused state.
  SELECT id INTO existing_id FROM public.lucber_partner_links WHERE partner_id=p_owner AND channel=network ORDER BY id LIMIT 1;
  IF existing_id IS NOT NULL THEN
   UPDATE public.lucber_partner_links SET is_primary=true WHERE id=existing_id;
   CONTINUE;
  END IF;
  slug_text:=CASE WHEN network='tiktok' AND p_tiktok_slug IS NOT NULL THEN p_tiktok_slug ELSE base||'-'||CASE WHEN network='other' THEN 'general' ELSE network END END;
  fallback:='partner-'||p_owner||'-'||CASE WHEN network='other' THEN 'general' ELSE network END;
  n:=0;
  LOOP
   INSERT INTO public.lucber_partner_links(partner_id,slug,channel,label,is_primary) VALUES(p_owner,slug_text,network,label_text||' · Enlace principal',true)
   ON CONFLICT DO NOTHING RETURNING id INTO inserted_id;
   EXIT WHEN inserted_id IS NOT NULL;
   -- The selected TikTok code must be honored or fail atomically, not silently changed.
   IF network='tiktok' AND p_tiktok_slug IS NOT NULL THEN RAISE EXCEPTION 'Código de TikTok ya utilizado'; END IF;
   n:=n+1;
   IF n>100 THEN RAISE EXCEPTION 'No se pudo reservar enlace'; END IF;
   slug_text:=fallback||CASE WHEN n=1 THEN '' ELSE '-'||n::text END;
  END LOOP;
  INSERT INTO public.lucber_partner_audit(partner_id,actor,action,detail) VALUES(p_owner,p_actor,'primary_link_created',slug_text);
  created_count:=created_count+1;
 END LOOP;
 RETURN created_count;
END;
$$;
-- @statement
REVOKE ALL ON FUNCTION public.lucber_provision_partner_links(bigint,text,text) FROM PUBLIC;
-- @statement
-- Completa las redes faltantes sin sustituir los enlaces que ya están compartidos.
SELECT public.lucber_provision_partner_links(id,NULL,'migration-partners-v2') FROM public.lucber_partners;
-- @statement
ALTER TABLE public.lucber_partner_visits ADD COLUMN IF NOT EXISTS first_campaign text NOT NULL DEFAULT '', ADD COLUMN IF NOT EXISTS first_content text NOT NULL DEFAULT '';
