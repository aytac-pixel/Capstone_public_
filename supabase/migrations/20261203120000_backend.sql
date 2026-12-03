-- Kəndim backend: rollar, rezervasiya, ödəniş, çat, şikayət, bildiriş, audit.
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Düzəliş: auth.users üzərində eyni trigger iki dəfə idi, qeydiyyat ikinci insertdə düşürdü
DROP TRIGGER IF EXISTS auth_user_qeydiyyati ON auth.users;

-- ===== Rollar (vahid hesab: hər istifadəçi həm ev sahibi, həm səyahətçidir) =====
ALTER TABLE public.profiller ADD COLUMN IF NOT EXISTS rol TEXT NOT NULL DEFAULT 'istifadeci'
  CHECK (rol IN ('istifadeci', 'admin'));

CREATE OR REPLACE FUNCTION public.admindir() RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM profiller WHERE istifadeci_id = auth.uid() AND rol = 'admin');
$$;

-- İstifadəçi öz rolunu dəyişə bilməz (admin təyini: SQL editorda UPDATE profiller SET rol='admin')
CREATE OR REPLACE FUNCTION public.rol_qoruma() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.rol IS DISTINCT FROM OLD.rol AND auth.uid() IS NOT NULL AND NOT admindir() THEN NEW.rol := OLD.rol; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER profiller_rol_qoruma BEFORE UPDATE ON public.profiller
FOR EACH ROW EXECUTE FUNCTION public.rol_qoruma();

-- Elan birbaşa dərc olunur; əlaqə telefonu elanın özündə saxlanılır
ALTER TABLE public.elanlar ADD COLUMN IF NOT EXISTS elaqe_telefon TEXT NOT NULL DEFAULT '';

-- Admin hər şeyi idarə edir
CREATE POLICY "Admin profilleri gorur" ON public.profiller FOR SELECT USING (admindir());
CREATE POLICY "Admin elanlari idare edir" ON public.elanlar FOR ALL USING (admindir());

-- ===== Rezervasiyalar =====
CREATE TABLE public.rezervasiyalar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  elan_id UUID NOT NULL REFERENCES public.elanlar(id) ON DELETE CASCADE,
  qonaq_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  giris DATE NOT NULL,
  cixis DATE NOT NULL,
  qonaq_sayi INT NOT NULL DEFAULT 1 CHECK (qonaq_sayi > 0),
  mebleg NUMERIC(10,2) NOT NULL DEFAULT 0,                       -- trigger hesablayır
  komissiya NUMERIC(10,2) GENERATED ALWAYS AS (round(mebleg * 0.10, 2)) STORED,
  cem NUMERIC(10,2) GENERATED ALWAYS AS (mebleg + round(mebleg * 0.10, 2)) STORED,
  status TEXT NOT NULL DEFAULT 'gozleyir'
    CHECK (status IN ('gozleyir', 'tesdiqlendi', 'redd', 'legv', 'bitdi')),
  yaradilma_tarixi TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (cixis > giris),
  -- Eyni ev üçün aktiv bronlar üst-üstə düşə bilməz
  EXCLUDE USING gist (elan_id WITH =, daterange(giris, cixis) WITH &&)
    WHERE (status IN ('gozleyir', 'tesdiqlendi'))
);
CREATE INDEX idx_rez_qonaq ON public.rezervasiyalar(qonaq_id);

CREATE OR REPLACE FUNCTION public.elan_sahibi(_elan UUID) RETURNS UUID
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT sahib_id FROM elanlar WHERE id = _elan;
$$;

-- Məbləği serverdə hesabla, öz evini bron etməyə və tutumu aşmağa icazə vermə
CREATE OR REPLACE FUNCTION public.rezervasiya_yoxla() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE e elanlar%ROWTYPE;
BEGIN
  SELECT * INTO e FROM elanlar WHERE id = NEW.elan_id;
  IF e.id IS NULL OR NOT e.aktivdir THEN RAISE EXCEPTION 'Elan aktiv deyil'; END IF;
  IF e.sahib_id = NEW.qonaq_id THEN RAISE EXCEPTION 'Öz evini bron edə bilməzsən'; END IF;
  IF NEW.qonaq_sayi > e.qonaq THEN RAISE EXCEPTION 'Qonaq sayı maksimum %', e.qonaq; END IF;
  IF NEW.giris < current_date THEN RAISE EXCEPTION 'Keçmiş tarix seçilə bilməz'; END IF;
  NEW.mebleg := e.qiymet * (NEW.cixis - NEW.giris);
  RETURN NEW;
END $$;
CREATE TRIGGER rez_yoxla BEFORE INSERT ON public.rezervasiyalar
FOR EACH ROW EXECUTE FUNCTION public.rezervasiya_yoxla();

ALTER TABLE public.rezervasiyalar ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Rez: qonaq, sahib, admin gorur" ON public.rezervasiyalar FOR SELECT
  USING (auth.uid() IN (qonaq_id, elan_sahibi(elan_id)) OR admindir());
CREATE POLICY "Rez: qonaq yaradir" ON public.rezervasiyalar FOR INSERT
  WITH CHECK (auth.uid() = qonaq_id AND status = 'gozleyir');
CREATE POLICY "Rez: qonaq ve sahib status deyisir" ON public.rezervasiyalar FOR UPDATE
  USING (auth.uid() IN (qonaq_id, elan_sahibi(elan_id)) OR admindir());

-- Statusu kim necə dəyişə bilər: sahib təsdiq/rədd, qonaq ləğv
CREATE OR REPLACE FUNCTION public.rez_status_yoxla() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF (NEW.elan_id, NEW.qonaq_id, NEW.giris, NEW.cixis, NEW.qonaq_sayi, NEW.mebleg)
     IS DISTINCT FROM (OLD.elan_id, OLD.qonaq_id, OLD.giris, OLD.cixis, OLD.qonaq_sayi, OLD.mebleg)
  THEN RAISE EXCEPTION 'Yalnız status dəyişdirilə bilər'; END IF;
  IF admindir() THEN RETURN NEW; END IF;
  IF auth.uid() = elan_sahibi(NEW.elan_id) AND OLD.status = 'gozleyir'
     AND NEW.status IN ('tesdiqlendi', 'redd') THEN RETURN NEW; END IF;
  IF auth.uid() = NEW.qonaq_id AND OLD.status IN ('gozleyir', 'tesdiqlendi')
     AND NEW.status = 'legv' THEN RETURN NEW; END IF;
  RAISE EXCEPTION 'Bu status dəyişikliyinə icazə yoxdur';
END $$;
CREATE TRIGGER rez_status BEFORE UPDATE ON public.rezervasiyalar
FOR EACH ROW EXECUTE FUNCTION public.rez_status_yoxla();

-- ===== Ödənişlər (bron təsdiqlənəndə avtomatik yaranır) =====
CREATE TABLE public.odenisler (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rezervasiya_id UUID NOT NULL UNIQUE REFERENCES public.rezervasiyalar(id) ON DELETE CASCADE,
  mebleg NUMERIC(10,2) NOT NULL,
  komissiya NUMERIC(10,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'gozleyir' CHECK (status IN ('gozleyir', 'odenildi', 'qaytarildi')),
  yaradilma_tarixi TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.odenisler ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Odenis: rezervasiya terefleri gorur" ON public.odenisler FOR SELECT
  USING (EXISTS (SELECT 1 FROM rezervasiyalar r WHERE r.id = rezervasiya_id
                 AND (auth.uid() IN (r.qonaq_id, elan_sahibi(r.elan_id)) OR admindir())));
CREATE POLICY "Odenis: admin idare edir" ON public.odenisler FOR ALL USING (admindir());

-- ===== Mesajlar (rezervasiya üzrə çat) =====
CREATE TABLE public.mesajlar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rezervasiya_id UUID NOT NULL REFERENCES public.rezervasiyalar(id) ON DELETE CASCADE,
  gonderen_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  metn TEXT NOT NULL CHECK (length(trim(metn)) BETWEEN 1 AND 2000),
  yaradilma_tarixi TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_mesaj_rez ON public.mesajlar(rezervasiya_id, yaradilma_tarixi);
ALTER TABLE public.mesajlar ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Mesaj: terefler gorur" ON public.mesajlar FOR SELECT
  USING (EXISTS (SELECT 1 FROM rezervasiyalar r WHERE r.id = rezervasiya_id
                 AND auth.uid() IN (r.qonaq_id, elan_sahibi(r.elan_id))));
CREATE POLICY "Mesaj: terefler yazir" ON public.mesajlar FOR INSERT
  WITH CHECK (auth.uid() = gonderen_id AND EXISTS (SELECT 1 FROM rezervasiyalar r
    WHERE r.id = rezervasiya_id AND auth.uid() IN (r.qonaq_id, elan_sahibi(r.elan_id))));

-- ===== Şikayətlər =====
CREATE TABLE public.sikayetler (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sikayetci_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  elan_id UUID REFERENCES public.elanlar(id) ON DELETE CASCADE,
  rezervasiya_id UUID REFERENCES public.rezervasiyalar(id) ON DELETE CASCADE,
  sebeb TEXT NOT NULL CHECK (length(trim(sebeb)) BETWEEN 5 AND 2000),
  status TEXT NOT NULL DEFAULT 'aciq' CHECK (status IN ('aciq', 'baxilir', 'helledildi')),
  yaradilma_tarixi TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (elan_id IS NOT NULL OR rezervasiya_id IS NOT NULL)
);
ALTER TABLE public.sikayetler ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Sikayet: muellif ve admin gorur" ON public.sikayetler FOR SELECT
  USING (auth.uid() = sikayetci_id OR admindir());
CREATE POLICY "Sikayet: istifadeci yazir" ON public.sikayetler FOR INSERT
  WITH CHECK (auth.uid() = sikayetci_id AND status = 'aciq');
CREATE POLICY "Sikayet: admin baxir" ON public.sikayetler FOR UPDATE USING (admindir());

-- ===== Bildirişlər =====
CREATE TABLE public.bildirisler (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  istifadeci_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  metn TEXT NOT NULL,
  link TEXT,
  oxunub BOOLEAN NOT NULL DEFAULT false,
  yaradilma_tarixi TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_bildiris ON public.bildirisler(istifadeci_id, oxunub);
ALTER TABLE public.bildirisler ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Bildiris: sahibi gorur" ON public.bildirisler FOR SELECT USING (auth.uid() = istifadeci_id);
CREATE POLICY "Bildiris: sahibi oxuyur" ON public.bildirisler FOR UPDATE USING (auth.uid() = istifadeci_id);

-- Rezervasiya hadisələri: bildiriş + ödəniş
CREATE OR REPLACE FUNCTION public.rez_hadise() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE sahib UUID := elan_sahibi(NEW.elan_id);
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO bildirisler (istifadeci_id, metn, link)
    VALUES (sahib, 'Evinə yeni bron sorğusu gəldi', '/rezervasiyalar');
  ELSIF NEW.status <> OLD.status THEN
    INSERT INTO bildirisler (istifadeci_id, metn, link)
    VALUES (CASE WHEN NEW.status = 'legv' THEN sahib ELSE NEW.qonaq_id END,
            'Bron statusu: ' || NEW.status, '/rezervasiyalar');
    IF NEW.status = 'tesdiqlendi' THEN
      INSERT INTO odenisler (rezervasiya_id, mebleg, komissiya)
      VALUES (NEW.id, NEW.cem, NEW.komissiya) ON CONFLICT DO NOTHING;
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER rez_hadise AFTER INSERT OR UPDATE ON public.rezervasiyalar
FOR EACH ROW EXECUTE FUNCTION public.rez_hadise();

-- ===== Audit =====
CREATE TABLE public.audit_jurnali (
  id BIGSERIAL PRIMARY KEY,
  cedvel TEXT NOT NULL,
  emeliyyat TEXT NOT NULL,
  qeyd_id UUID,
  istifadeci_id UUID DEFAULT auth.uid(),
  kohne JSONB,
  yeni JSONB,
  tarix TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.audit_jurnali ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Audit: yalniz admin" ON public.audit_jurnali FOR SELECT USING (admindir());

CREATE OR REPLACE FUNCTION public.audit_yaz() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO audit_jurnali (cedvel, emeliyyat, qeyd_id, kohne, yeni)
  VALUES (TG_TABLE_NAME, TG_OP, COALESCE(NEW.id, OLD.id),
          CASE WHEN TG_OP <> 'INSERT' THEN to_jsonb(OLD) END,
          CASE WHEN TG_OP <> 'DELETE' THEN to_jsonb(NEW) END);
  RETURN COALESCE(NEW, OLD);
END $$;
CREATE TRIGGER audit_elanlar AFTER INSERT OR UPDATE OR DELETE ON public.elanlar
FOR EACH ROW EXECUTE FUNCTION public.audit_yaz();
CREATE TRIGGER audit_rezervasiyalar AFTER INSERT OR UPDATE OR DELETE ON public.rezervasiyalar
FOR EACH ROW EXECUTE FUNCTION public.audit_yaz();
CREATE TRIGGER audit_odenisler AFTER INSERT OR UPDATE OR DELETE ON public.odenisler
FOR EACH ROW EXECUTE FUNCTION public.audit_yaz();

-- Trigger funksiyaları birbaşa çağırılmasın
REVOKE EXECUTE ON FUNCTION public.rol_qoruma(), public.rezervasiya_yoxla(), public.rez_status_yoxla(),
  public.rez_hadise(), public.audit_yaz() FROM PUBLIC, anon, authenticated;
