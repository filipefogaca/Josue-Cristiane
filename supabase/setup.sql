-- ==============================================================
-- Configuração do banco no SEU projeto Supabase.
-- Cole tudo no SQL Editor e clique em Run. Rode UMA vez, em projeto vazio.
-- Parte 1: tabelas, políticas e funções (cópia de drizzle/migrations/0000_gift_registry.sql)
-- Parte 2: bucket privado de imagens (a migração original não cria o bucket)
-- ==============================================================

CREATE TYPE public.app_role AS ENUM ('admin');
CREATE TABLE public.user_roles (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 role public.app_role NOT NULL,
 UNIQUE(user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT _user_id = auth.uid() AND EXISTS(SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
CREATE POLICY roles_read_admin ON public.user_roles FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.categories (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL UNIQUE CHECK (char_length(btrim(name)) BETWEEN 1 AND 40),
 sort_order integer NOT NULL DEFAULT 0
);
GRANT SELECT ON public.categories TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY categories_public ON public.categories FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY categories_admin ON public.categories FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.gifts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
 name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
 description text CHECK (char_length(description) <= 500),
 price_cents integer CHECK (price_cents >= 0),
 store_url text CHECK (store_url IS NULL OR store_url ~ '^https?://[^[:space:]]+$'),
 image_path text CHECK (image_path IS NULL OR image_path ~ '^[a-f0-9-]+/[a-f0-9-]+\.(jpg|png|webp)$'),
 sort_order integer NOT NULL DEFAULT 0,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX gifts_category_id_idx ON public.gifts(category_id);
GRANT SELECT ON public.gifts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gifts TO authenticated;
GRANT ALL ON public.gifts TO service_role;
ALTER TABLE public.gifts ENABLE ROW LEVEL SECURITY;
CREATE POLICY gifts_public ON public.gifts FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY gifts_admin ON public.gifts FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.event_settings (
 id boolean PRIMARY KEY DEFAULT true CHECK(id),
 title text NOT NULL DEFAULT 'Chá de Panela — Josué e Cristhiane',
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_settings TO authenticated;
GRANT ALL ON public.event_settings TO service_role;
ALTER TABLE public.event_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY settings_admin ON public.event_settings FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
INSERT INTO public.event_settings(id) VALUES (true);

CREATE TABLE public.reservations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 gift_id uuid NOT NULL UNIQUE REFERENCES public.gifts(id) ON DELETE CASCADE,
 guest_name text NOT NULL CHECK (char_length(btrim(guest_name)) BETWEEN 2 AND 80),
 cancel_token_hash text NOT NULL UNIQUE CHECK (char_length(cancel_token_hash) = 64),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT (id, gift_id, guest_name, created_at), DELETE ON public.reservations TO authenticated;
GRANT ALL ON public.reservations TO service_role;
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;
CREATE POLICY reservations_admin_read ON public.reservations FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY reservations_admin_delete ON public.reservations FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE FUNCTION public.list_public_gifts() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT jsonb_build_object(
 'categories', COALESCE((SELECT jsonb_agg(to_jsonb(c) ORDER BY c.sort_order, c.name) FROM public.categories c), '[]'::jsonb),
 'gifts', COALESCE((SELECT jsonb_agg(jsonb_build_object(
 'id', g.id, 'name', g.name, 'description', g.description, 'category_id', g.category_id, 'category', c.name,
 'price_cents', g.price_cents, 'store_url', g.store_url, 'image_path', g.image_path, 'sort_order', g.sort_order,
 'is_reserved', EXISTS(SELECT 1 FROM public.reservations r WHERE r.gift_id = g.id)
 ) ORDER BY g.sort_order, g.id) FROM public.gifts g JOIN public.categories c ON c.id = g.category_id), '[]'::jsonb)) $$;
REVOKE ALL ON FUNCTION public.list_public_gifts() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_public_gifts() TO anon, authenticated, service_role;

CREATE FUNCTION public.reserve_gift(_gift_id uuid, _guest_name text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions
AS $$ DECLARE token text; BEGIN
 IF _guest_name IS NULL OR char_length(btrim(_guest_name)) NOT BETWEEN 2 AND 80 THEN RAISE EXCEPTION 'Nome inválido.'; END IF;
 PERFORM 1 FROM public.gifts WHERE id = _gift_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Presente não encontrado.'; END IF;
 token := encode(extensions.gen_random_bytes(32), 'hex');
 INSERT INTO public.reservations(gift_id, guest_name, cancel_token_hash) VALUES (_gift_id, btrim(_guest_name), encode(extensions.digest(token, 'sha256'), 'hex'));
 RETURN token;
 EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'Este presente acabou de ser reservado por outra pessoa.';
END $$;
REVOKE ALL ON FUNCTION public.reserve_gift(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reserve_gift(uuid, text) TO anon, authenticated;

CREATE FUNCTION public.cancel_reservation(_token text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions
AS $$ BEGIN
 IF _token IS NULL OR _token !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'Código de cancelamento inválido.'; END IF;
 DELETE FROM public.reservations WHERE cancel_token_hash = encode(extensions.digest(_token, 'sha256'), 'hex');
 IF NOT FOUND THEN RAISE EXCEPTION 'Código de cancelamento inválido.'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.cancel_reservation(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_reservation(text) TO anon, authenticated;

CREATE FUNCTION public.admin_move_gift(_gift_id uuid, _direction integer) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$ DECLARE ids uuid[]; pos integer; other uuid; BEGIN
 IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Acesso não autorizado.'; END IF;
 IF _direction NOT IN (-1, 1) THEN RAISE EXCEPTION 'Direção inválida.'; END IF;
 PERFORM pg_advisory_xact_lock(6102026);
 SELECT array_agg(id ORDER BY sort_order, id) INTO ids FROM public.gifts;
 pos := array_position(ids, _gift_id);
 IF pos IS NULL THEN RAISE EXCEPTION 'Presente não encontrado.'; END IF;
 other := ids[pos + _direction];
 IF other IS NULL THEN RETURN; END IF;
 ids[pos + _direction] := _gift_id; ids[pos] := other;
 UPDATE public.gifts SET sort_order = ordering.ord, updated_at = now() FROM unnest(ids) WITH ORDINALITY AS ordering(id, ord) WHERE gifts.id = ordering.id;
END $$;
REVOKE ALL ON FUNCTION public.admin_move_gift(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_move_gift(uuid, integer) TO authenticated;

CREATE POLICY gift_images_admin_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'gift-images' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY gift_images_admin_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'gift-images' AND public.has_role(auth.uid(), 'admin') AND name ~ '^[a-f0-9-]+/[a-f0-9-]+\.(jpg|png|webp)$');
CREATE POLICY gift_images_admin_update ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'gift-images' AND public.has_role(auth.uid(), 'admin')) WITH CHECK (bucket_id = 'gift-images' AND public.has_role(auth.uid(), 'admin') AND name ~ '^[a-f0-9-]+/[a-f0-9-]+\.(jpg|png|webp)$');
CREATE POLICY gift_images_admin_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'gift-images' AND public.has_role(auth.uid(), 'admin'));

-- Parte 2: bucket privado 'gift-images' (5 MB, só JPG/PNG/WebP)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('gift-images', 'gift-images', false, 5242880, ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO NOTHING;
