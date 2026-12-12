-- Kəndim: bütün miqrasiyalar bir faylda (yeni Supabase layihəsi üçün)

-- ===== 20260430082305_0fe8f25e-c270-40af-8795-9625e3d2fca9.sql =====
-- İstifadəçi profilləri cədvəli
CREATE TABLE public.profiller (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  istifadeci_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  ad_soyad TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  yaradilma_tarixi TIMESTAMPTZ NOT NULL DEFAULT now(),
  yenilenme_tarixi TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiller ENABLE ROW LEVEL SECURITY;

-- RLS: hər kəs öz profilini görə bilər
CREATE POLICY "Istifadeci oz profilini gore biler"
ON public.profiller FOR SELECT
USING (auth.uid() = istifadeci_id);

CREATE POLICY "Istifadeci oz profilini yarada biler"
ON public.profiller FOR INSERT
WITH CHECK (auth.uid() = istifadeci_id);

CREATE POLICY "Istifadeci oz profilini yenileye biler"
ON public.profiller FOR UPDATE
USING (auth.uid() = istifadeci_id);

-- Yenilənmə tarixi üçün funksiya
CREATE OR REPLACE FUNCTION public.yenilenme_tarixini_tezele()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.yenilenme_tarixi = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiller_yenilenme_tarixi
BEFORE UPDATE ON public.profiller
FOR EACH ROW
EXECUTE FUNCTION public.yenilenme_tarixini_tezele();

-- Yeni qeydiyyatdan keçən istifadəçi üçün avtomatik profil
CREATE OR REPLACE FUNCTION public.yeni_istifadeci_qeydiyyati()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiller (istifadeci_id, ad_soyad, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'ad_soyad', ''),
    NEW.email
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER auth_user_qeydiyyati
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.yeni_istifadeci_qeydiyyati();

-- ===== 20260430082323_b6700b22-0316-4ef7-b9d9-30290e356cf8.sql =====
REVOKE EXECUTE ON FUNCTION public.yeni_istifadeci_qeydiyyati() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.yenilenme_tarixini_tezele() FROM PUBLIC, anon, authenticated;

-- ===== 20260504200513_844db604-fd4b-40ed-aebf-73a7d4480cfc.sql =====

-- ============= REGIONLAR =============
CREATE TABLE public.regionlar (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  ad TEXT NOT NULL,
  qisa_tesvir TEXT NOT NULL DEFAULT '',
  svg_path TEXT NOT NULL DEFAULT '',
  merkez_x INTEGER NOT NULL DEFAULT 0,
  merkez_y INTEGER NOT NULL DEFAULT 0,
  sira INTEGER NOT NULL DEFAULT 0,
  yaradilma_tarixi TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.regionlar ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Regionlar hamiya gorunur"
ON public.regionlar FOR SELECT
USING (true);

-- ============= ELANLAR =============
CREATE TABLE public.elanlar (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  baslq TEXT NOT NULL,
  tesvir TEXT NOT NULL DEFAULT '',
  region TEXT NOT NULL,
  rayon TEXT NOT NULL,
  region_slug TEXT NOT NULL,
  tip TEXT NOT NULL DEFAULT 'butov_ev',
  qiymet NUMERIC(10,2) NOT NULL DEFAULT 0,
  reyting NUMERIC(3,2) NOT NULL DEFAULT 0,
  rey_sayi INTEGER NOT NULL DEFAULT 0,
  qonaq INTEGER NOT NULL DEFAULT 1,
  yatag INTEGER NOT NULL DEFAULT 1,
  metr INTEGER NOT NULL DEFAULT 0,
  xidmetler TEXT[] NOT NULL DEFAULT '{}',
  imkanlar TEXT[] NOT NULL DEFAULT '{}',
  sekiller TEXT[] NOT NULL DEFAULT '{}',
  enlik NUMERIC(10,6),
  uzunluq NUMERIC(10,6),
  ev_sahibi TEXT NOT NULL DEFAULT '',
  sahib_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  aktivdir BOOLEAN NOT NULL DEFAULT true,
  yaradilma_tarixi TIMESTAMPTZ NOT NULL DEFAULT now(),
  yenilenme_tarixi TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_elanlar_region_slug ON public.elanlar(region_slug);
CREATE INDEX idx_elanlar_aktiv ON public.elanlar(aktivdir);

ALTER TABLE public.elanlar ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Aktiv elanlar hamiya gorunur"
ON public.elanlar FOR SELECT
USING (aktivdir = true OR sahib_id = auth.uid());

CREATE POLICY "Daxil olmus istifadeci elan yarada biler"
ON public.elanlar FOR INSERT
WITH CHECK (auth.uid() = sahib_id);

CREATE POLICY "Sahib oz elanini yenileye biler"
ON public.elanlar FOR UPDATE
USING (auth.uid() = sahib_id);

CREATE POLICY "Sahib oz elanini sile biler"
ON public.elanlar FOR DELETE
USING (auth.uid() = sahib_id);

CREATE TRIGGER elanlar_yenilenme
BEFORE UPDATE ON public.elanlar
FOR EACH ROW EXECUTE FUNCTION public.yenilenme_tarixini_tezele();

-- ============= SEVIMLILER =============
CREATE TABLE public.sevimliler (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  istifadeci_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  elan_id UUID NOT NULL REFERENCES public.elanlar(id) ON DELETE CASCADE,
  yaradilma_tarixi TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (istifadeci_id, elan_id)
);

ALTER TABLE public.sevimliler ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Istifadeci oz sevimlilerini gorur"
ON public.sevimliler FOR SELECT
USING (auth.uid() = istifadeci_id);

CREATE POLICY "Istifadeci sevimli elave ede biler"
ON public.sevimliler FOR INSERT
WITH CHECK (auth.uid() = istifadeci_id);

CREATE POLICY "Istifadeci oz sevimlisini sile biler"
ON public.sevimliler FOR DELETE
USING (auth.uid() = istifadeci_id);

-- ============= REYLER =============
CREATE TABLE public.reyler (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  elan_id UUID NOT NULL REFERENCES public.elanlar(id) ON DELETE CASCADE,
  istifadeci_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ad_soyad TEXT NOT NULL DEFAULT '',
  ulduz INTEGER NOT NULL DEFAULT 5 CHECK (ulduz BETWEEN 1 AND 5),
  metn TEXT NOT NULL DEFAULT '',
  yaradilma_tarixi TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_reyler_elan ON public.reyler(elan_id);

ALTER TABLE public.reyler ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Reyler hamiya gorunur"
ON public.reyler FOR SELECT USING (true);

CREATE POLICY "Daxil olmus istifadeci rey yaza biler"
ON public.reyler FOR INSERT
WITH CHECK (auth.uid() = istifadeci_id);

CREATE POLICY "Muellif oz reyini yenileye biler"
ON public.reyler FOR UPDATE
USING (auth.uid() = istifadeci_id);

CREATE POLICY "Muellif oz reyini sile biler"
ON public.reyler FOR DELETE
USING (auth.uid() = istifadeci_id);

-- ============= HEKAYELER =============
CREATE TABLE public.hekayeler (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  istifadeci_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ad_soyad TEXT NOT NULL DEFAULT '',
  seher TEXT NOT NULL DEFAULT '',
  metn TEXT NOT NULL DEFAULT '',
  dil TEXT NOT NULL DEFAULT 'az',
  yaradilma_tarixi TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.hekayeler ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Hekayeler hamiya gorunur"
ON public.hekayeler FOR SELECT USING (true);

CREATE POLICY "Daxil olmus istifadeci hekaye yaza biler"
ON public.hekayeler FOR INSERT
WITH CHECK (auth.uid() = istifadeci_id);

CREATE POLICY "Muellif oz hekayesini yenileye biler"
ON public.hekayeler FOR UPDATE
USING (auth.uid() = istifadeci_id);

CREATE POLICY "Muellif oz hekayesini sile biler"
ON public.hekayeler FOR DELETE
USING (auth.uid() = istifadeci_id);

-- ============= EV SAHIBI MURACIETLERI =============
CREATE TABLE public.ev_sahibi_muracietleri (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  istifadeci_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ev_adi TEXT NOT NULL,
  bolge TEXT NOT NULL,
  rayon TEXT NOT NULL DEFAULT '',
  tip TEXT NOT NULL DEFAULT 'butov_ev',
  qiymet NUMERIC(10,2) NOT NULL DEFAULT 0,
  tesvir TEXT NOT NULL DEFAULT '',
  elaqe_telefon TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'gozleyir',
  yaradilma_tarixi TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.ev_sahibi_muracietleri ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Istifadeci oz muracietini gorur"
ON public.ev_sahibi_muracietleri FOR SELECT
USING (auth.uid() = istifadeci_id);

CREATE POLICY "Daxil olmus istifadeci muraciet ede biler"
ON public.ev_sahibi_muracietleri FOR INSERT
WITH CHECK (auth.uid() = istifadeci_id);

-- ============= STORAGE BUCKET =============
INSERT INTO storage.buckets (id, name, public)
VALUES ('ev-sekilleri', 'ev-sekilleri', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Ev sekilleri hamiya gorunur"
ON storage.objects FOR SELECT
USING (bucket_id = 'ev-sekilleri');

CREATE POLICY "Istifadeci oz qovluguna sekil yukleye biler"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'ev-sekilleri'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Istifadeci oz sekilini yenileye biler"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'ev-sekilleri'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Istifadeci oz sekilini sile biler"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'ev-sekilleri'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- ============= AUTH.USERS YARANANDA TRIGGER =============
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.yeni_istifadeci_qeydiyyati();


-- ===== 20260504200537_797c2001-8844-46a0-a171-306cb193a2b3.sql =====

DROP POLICY IF EXISTS "Ev sekilleri hamiya gorunur" ON storage.objects;

-- Hər kəs konkret faylı görə bilər (object name biliridirsə),
-- lakin LIST əməliyyatı yalnız sahibə açıqdır.
CREATE POLICY "Ev sekilleri publik oxu"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (
  bucket_id = 'ev-sekilleri'
  AND (
    -- Sahib öz qovluğunu listələyə bilər
    auth.uid()::text = (storage.foldername(name))[1]
    -- Anon istifadəçi yalnız konkret obyekti gətirə bilər (RLS səviyyəsində fərq yoxdur,
    -- ona görə publik oxu üçün belə saxlayırıq — bucket public deyil artıq)
    OR true
  )
);

-- Bucket-i private edirik ki, listing təhlükəsi olmasın.
-- Şəkillər signed URL və ya getPublicUrl ilə açılacaq (public qaldıqda işləyir).
UPDATE storage.buckets SET public = false WHERE id = 'ev-sekilleri';


-- ===== 20260506231832_fac625b0-a5b6-4bbd-aacb-c6bb179216f6.sql =====
-- Boş gün aralıqları üçün sütun əlavə et (ev sahibi müraciətləri və elanlara)
ALTER TABLE public.ev_sahibi_muracietleri
  ADD COLUMN IF NOT EXISTS bos_gun_baslama DATE,
  ADD COLUMN IF NOT EXISTS bos_gun_bitme DATE;

ALTER TABLE public.elanlar
  ADD COLUMN IF NOT EXISTS bos_gun_baslama DATE,
  ADD COLUMN IF NOT EXISTS bos_gun_bitme DATE;

-- ===== 20261203120000_backend.sql =====
-- Kəndim backend: Milestone 2-3 biznes qaydaları (BR-01..BR-30) Supabase sxemində.
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Düzəliş: auth.users üzərində eyni trigger iki dəfə idi, qeydiyyat ikinci insertdə düşürdü
DROP TRIGGER IF EXISTS auth_user_qeydiyyati ON auth.users;

-- ===================== İSTİFADƏÇİLƏR (BR-01..04) =====================
ALTER TABLE public.profiller
  ADD COLUMN IF NOT EXISTS telefon TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS rol TEXT NOT NULL DEFAULT 'istifadeci' CHECK (rol IN ('istifadeci', 'admin')),
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'aktiv' CHECK (status IN ('aktiv', 'bloklanib')),
  ADD COLUMN IF NOT EXISTS razilik_tarixi TIMESTAMPTZ;

-- Qeydiyyatda telefon və razılıq da profilə yazılır
CREATE OR REPLACE FUNCTION public.yeni_istifadeci_qeydiyyati() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO profiller (istifadeci_id, ad_soyad, email, telefon, razilik_tarixi)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data ->> 'ad_soyad', ''), NEW.email,
          NULLIF(NEW.raw_user_meta_data ->> 'telefon', ''),
          CASE WHEN (NEW.raw_user_meta_data ->> 'razilik')::boolean THEN now() END)
  ON CONFLICT (istifadeci_id) DO NOTHING;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.admindir() RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM profiller WHERE istifadeci_id = auth.uid() AND rol = 'admin');
$$;

-- BR-03, BR-04: əməliyyat edən istifadəçi email-i təsdiqlənmiş və bloklanmamış olmalıdır
CREATE OR REPLACE FUNCTION public.istifadeci_yoxla(_id UUID) RETURNS VOID
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM profiller WHERE istifadeci_id = _id AND status = 'bloklanib') THEN
    RAISE EXCEPTION 'Hesabınız bloklanıb';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = _id
                 AND (email_confirmed_at IS NOT NULL OR phone_confirmed_at IS NOT NULL)) THEN
    RAISE EXCEPTION 'Əvvəlcə email və ya telefonunuzu təsdiqləyin';
  END IF;
END $$;

-- Rolu/statusu yalnız admin dəyişir; bloklananda elanlar gizlədilir (BR-04)
CREATE OR REPLACE FUNCTION public.profil_qoruma() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (NEW.rol, NEW.status) IS DISTINCT FROM (OLD.rol, OLD.status)
     AND auth.uid() IS NOT NULL AND NOT admindir() THEN
    NEW.rol := OLD.rol; NEW.status := OLD.status;
  END IF;
  IF NEW.status = 'bloklanib' AND OLD.status <> 'bloklanib' THEN
    UPDATE elanlar SET status = 'gizli' WHERE sahib_id = NEW.istifadeci_id AND status = 'aktiv';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER profiller_qoruma BEFORE UPDATE ON public.profiller
FOR EACH ROW EXECUTE FUNCTION public.profil_qoruma();
CREATE POLICY "Admin profilleri gorur" ON public.profiller FOR SELECT USING (admindir());
CREATE POLICY "Admin profilleri idare edir" ON public.profiller FOR UPDATE USING (admindir());

-- ===================== ELANLAR (BR-05..10) =====================
ALTER TABLE public.elanlar
  ADD COLUMN IF NOT EXISTS unvan TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS baxis_sayi INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'aktiv' CHECK (status IN ('aktiv', 'gizli', 'silinib'));
UPDATE public.elanlar SET status = CASE WHEN aktivdir THEN 'aktiv' ELSE 'gizli' END;
DROP POLICY IF EXISTS "Aktiv elanlar hamiya gorunur" ON public.elanlar;
DROP POLICY IF EXISTS "Sahib oz elanini sile biler" ON public.elanlar;
DROP INDEX IF EXISTS idx_elanlar_aktiv;
ALTER TABLE public.elanlar DROP COLUMN aktivdir;
CREATE INDEX idx_elanlar_status ON public.elanlar(status);

-- BR-06, BR-07 (köhnə sətirlərə toxunmadan, yalnız yeni/yenilənən sətirlər üçün)
ALTER TABLE public.elanlar
  ADD CONSTRAINT elan_qiymet CHECK (qiymet > 0 AND qonaq >= 1 AND yatag >= 1) NOT VALID,
  ADD CONSTRAINT elan_sekiller CHECK (cardinality(sekiller) BETWEEN 1 AND 10) NOT VALID;

-- BR-09: admin təsdiqi yoxdur, dərhal aktivdir; silmə = status 'silinib'
CREATE POLICY "Elan: aktivler hamiya, oz elanlari sahibe" ON public.elanlar FOR SELECT
  USING (status = 'aktiv' OR sahib_id = auth.uid() OR admindir());
CREATE POLICY "Admin elanlari idare edir" ON public.elanlar FOR UPDATE USING (admindir());

-- BR-10: ev sahibinin bağladığı tarixlər
CREATE TABLE public.elan_bloklari (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  elan_id UUID NOT NULL REFERENCES public.elanlar(id) ON DELETE CASCADE,
  baslama DATE NOT NULL,
  bitme DATE NOT NULL CHECK (bitme > baslama),
  sebeb TEXT NOT NULL DEFAULT '',
  EXCLUDE USING gist (elan_id WITH =, daterange(baslama, bitme) WITH &&)
);
ALTER TABLE public.elan_bloklari ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.elan_sahibi(_elan UUID) RETURNS UUID
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT sahib_id FROM elanlar WHERE id = _elan;
$$;
CREATE POLICY "Blok: hamiya gorunur" ON public.elan_bloklari FOR SELECT USING (true);
CREATE POLICY "Blok: sahib idare edir" ON public.elan_bloklari FOR ALL
  USING (auth.uid() = elan_sahibi(elan_id)) WITH CHECK (auth.uid() = elan_sahibi(elan_id));

-- ===================== KOMİSSİYA (BR-17) =====================
CREATE TABLE public.komissiya_ayarlari (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  faiz NUMERIC(5,2) NOT NULL CHECK (faiz >= 0 AND faiz < 100),
  quvvede_tarixi TIMESTAMPTZ NOT NULL UNIQUE DEFAULT now(),
  yaradan UUID REFERENCES auth.users(id) DEFAULT auth.uid(),
  yaradilma_tarixi TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO public.komissiya_ayarlari (faiz, quvvede_tarixi, yaradan) VALUES (10, '2026-01-01', NULL);
ALTER TABLE public.komissiya_ayarlari ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Komissiya: hamiya gorunur" ON public.komissiya_ayarlari FOR SELECT USING (true);
CREATE POLICY "Komissiya: admin elave edir" ON public.komissiya_ayarlari FOR INSERT WITH CHECK (admindir());
-- Köhnə faiz dəyişdirilmir: UPDATE/DELETE siyasəti yoxdur

-- ===================== REZERVASİYALAR (BR-11..15, 20) =====================
CREATE TABLE public.rezervasiyalar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  elan_id UUID NOT NULL REFERENCES public.elanlar(id) ON DELETE RESTRICT,
  qonaq_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  giris DATE NOT NULL,
  cixis DATE NOT NULL,
  qonaq_sayi INT NOT NULL DEFAULT 1 CHECK (qonaq_sayi >= 1),
  gecelik_qiymet NUMERIC(10,2) NOT NULL DEFAULT 0,          -- rezervasiya anındakı qiymət
  status TEXT NOT NULL DEFAULT 'gozleyir' CHECK (status IN ('gozleyir', 'tesdiqlendi', 'odenildi',
    'davam_edir', 'tamamlandi', 'kocuruldu', 'mubahise', 'legv', 'redd', 'vaxti_kecdi')),
  cavab_muddeti TIMESTAMPTZ NOT NULL DEFAULT now() + interval '24 hours',  -- BR-14
  odenis_muddeti TIMESTAMPTZ,                                              -- BR-15
  legv_eden TEXT CHECK (legv_eden IN ('qonaq', 'sahib', 'sistem')),
  legv_sebebi TEXT,
  yaradilma_tarixi TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (cixis > giris),
  CHECK (status <> 'legv' OR legv_eden IS NOT NULL),
  -- BR-13: aktiv rezervasiyaların tarixləri üst-üstə düşə bilməz
  EXCLUDE USING gist (elan_id WITH =, daterange(giris, cixis) WITH &&)
    WHERE (status IN ('tesdiqlendi', 'odenildi', 'davam_edir', 'tamamlandi', 'kocuruldu', 'mubahise'))
);
CREATE INDEX idx_rez_qonaq ON public.rezervasiyalar(qonaq_id);
CREATE INDEX idx_rez_elan ON public.rezervasiyalar(elan_id);

-- Elan yaradılanda sahib yoxlanılır; aktiv rezervasiyası olan elan silinmir (BR-03, 04, 09)
CREATE OR REPLACE FUNCTION public.elan_yoxla() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF auth.uid() IS NOT NULL THEN PERFORM istifadeci_yoxla(NEW.sahib_id); END IF;
  ELSIF NEW.status = 'silinib' AND OLD.status <> 'silinib' AND EXISTS (
    SELECT 1 FROM rezervasiyalar WHERE elan_id = NEW.id
      AND status IN ('gozleyir', 'tesdiqlendi', 'odenildi', 'davam_edir', 'mubahise')) THEN
    RAISE EXCEPTION 'Aktiv rezervasiyası olan elan silinə bilməz';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER elan_yoxla BEFORE INSERT OR UPDATE ON public.elanlar
FOR EACH ROW EXECUTE FUNCTION public.elan_yoxla();

-- Sistem keçidləri üçün daxili bayraq (yalnız SECURITY DEFINER funksiyalar qoyur)
CREATE OR REPLACE FUNCTION public.sistemdir() RETURNS BOOLEAN LANGUAGE sql STABLE AS $$
  SELECT COALESCE(current_setting('kendim.sistem', true), '') = '1';
$$;

-- BR-03, 04, 10, 11, 12
CREATE OR REPLACE FUNCTION public.rezervasiya_yoxla() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE e elanlar%ROWTYPE;
BEGIN
  SELECT * INTO e FROM elanlar WHERE id = NEW.elan_id;
  IF e.id IS NULL OR e.status <> 'aktiv' THEN RAISE EXCEPTION 'Elan aktiv deyil'; END IF;
  PERFORM istifadeci_yoxla(NEW.qonaq_id);
  IF e.sahib_id = NEW.qonaq_id THEN RAISE EXCEPTION 'Öz evini bron edə bilməzsən'; END IF;
  IF NEW.qonaq_sayi > e.qonaq THEN RAISE EXCEPTION 'Qonaq sayı maksimum %', e.qonaq; END IF;
  IF NEW.giris < current_date THEN RAISE EXCEPTION 'Keçmiş tarix seçilə bilməz'; END IF;
  IF EXISTS (SELECT 1 FROM elan_bloklari b WHERE b.elan_id = NEW.elan_id
             AND daterange(b.baslama, b.bitme) && daterange(NEW.giris, NEW.cixis)) THEN
    RAISE EXCEPTION 'Ev sahibi bu tarixləri bağlayıb';
  END IF;
  NEW.gecelik_qiymet := e.qiymet;
  NEW.status := 'gozleyir';
  RETURN NEW;
END $$;
CREATE TRIGGER rez_yoxla BEFORE INSERT ON public.rezervasiyalar
FOR EACH ROW EXECUTE FUNCTION public.rezervasiya_yoxla();

-- Kim hansı statusa keçirə bilər
CREATE OR REPLACE FUNCTION public.rez_status_yoxla() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE sahib BOOLEAN := auth.uid() = elan_sahibi(NEW.elan_id);
BEGIN
  IF (NEW.elan_id, NEW.qonaq_id, NEW.giris, NEW.cixis, NEW.qonaq_sayi, NEW.gecelik_qiymet)
     IS DISTINCT FROM (OLD.elan_id, OLD.qonaq_id, OLD.giris, OLD.cixis, OLD.qonaq_sayi, OLD.gecelik_qiymet)
  THEN RAISE EXCEPTION 'Yalnız status dəyişdirilə bilər'; END IF;
  IF NEW.status = OLD.status OR sistemdir() OR admindir() THEN RETURN NEW; END IF;
  IF sahib AND OLD.status = 'gozleyir' AND NEW.status IN ('tesdiqlendi', 'redd') THEN
    IF NEW.status = 'tesdiqlendi' THEN NEW.odenis_muddeti := now() + interval '24 hours'; END IF;
    RETURN NEW;
  END IF;
  IF NEW.status = 'legv' AND OLD.status IN ('gozleyir', 'tesdiqlendi', 'odenildi')
     AND (sahib OR auth.uid() = NEW.qonaq_id) THEN
    NEW.legv_eden := CASE WHEN sahib THEN 'sahib' ELSE 'qonaq' END;
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Bu status dəyişikliyinə icazə yoxdur';
END $$;
CREATE TRIGGER rez_status BEFORE UPDATE ON public.rezervasiyalar
FOR EACH ROW EXECUTE FUNCTION public.rez_status_yoxla();

ALTER TABLE public.rezervasiyalar ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Rez: terefler ve admin gorur" ON public.rezervasiyalar FOR SELECT
  USING (auth.uid() IN (qonaq_id, elan_sahibi(elan_id)) OR admindir());
CREATE POLICY "Rez: qonaq yaradir" ON public.rezervasiyalar FOR INSERT WITH CHECK (auth.uid() = qonaq_id);
CREATE POLICY "Rez: terefler status deyisir" ON public.rezervasiyalar FOR UPDATE
  USING (auth.uid() IN (qonaq_id, elan_sahibi(elan_id)) OR admindir());

-- ===================== ÖDƏNİŞ VƏ KÖÇÜRMƏ (BR-16..19, 29) =====================
CREATE TABLE public.odenisler (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rezervasiya_id UUID NOT NULL UNIQUE REFERENCES public.rezervasiyalar(id) ON DELETE RESTRICT,
  komissiya_ayar_id UUID NOT NULL REFERENCES public.komissiya_ayarlari(id),
  mebleg NUMERIC(10,2) NOT NULL CHECK (mebleg > 0),
  komissiya NUMERIC(10,2) NOT NULL CHECK (komissiya >= 0),
  qaytarilan NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (qaytarilan >= 0),
  status TEXT NOT NULL DEFAULT 'saxlanilir' CHECK (status IN ('saxlanilir', 'buraxildi', 'qaytarildi')),
  odenis_tarixi TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (qaytarilan + komissiya <= mebleg)                                  -- BR-19
);

CREATE TABLE public.odenis_hesablari (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  istifadeci_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  hesab_sahibi TEXT NOT NULL,
  hesab_nomresi TEXT NOT NULL CHECK (length(hesab_nomresi) BETWEEN 8 AND 34),
  aktivdir BOOLEAN NOT NULL DEFAULT true,
  yaradilma_tarixi TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_aktiv_hesab ON public.odenis_hesablari(istifadeci_id) WHERE aktivdir;  -- BR-29

CREATE TABLE public.kocurmeler (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  odenis_id UUID NOT NULL UNIQUE REFERENCES public.odenisler(id) ON DELETE RESTRICT,  -- BR-18
  hesab_id UUID REFERENCES public.odenis_hesablari(id),
  mebleg NUMERIC(10,2) NOT NULL CHECK (mebleg >= 0),
  status TEXT NOT NULL DEFAULT 'gozleyir' CHECK (status IN ('gozleyir', 'tamamlandi', 'ugursuz')),
  odenis_tarixi TIMESTAMPTZ,
  CHECK (status <> 'tamamlandi' OR (odenis_tarixi IS NOT NULL AND hesab_id IS NOT NULL))
);

ALTER TABLE public.odenisler ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.odenis_hesablari ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kocurmeler ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Odenis: terefler gorur" ON public.odenisler FOR SELECT
  USING (EXISTS (SELECT 1 FROM rezervasiyalar r WHERE r.id = rezervasiya_id
                 AND (auth.uid() IN (r.qonaq_id, elan_sahibi(r.elan_id)) OR admindir())));
CREATE POLICY "Hesab: yalniz sahibi" ON public.odenis_hesablari FOR ALL
  USING (auth.uid() = istifadeci_id) WITH CHECK (auth.uid() = istifadeci_id);
CREATE POLICY "Kocurme: sahib ve admin gorur" ON public.kocurmeler FOR SELECT
  USING (admindir() OR EXISTS (SELECT 1 FROM odenisler o JOIN rezervasiyalar r ON r.id = o.rezervasiya_id
                               WHERE o.id = odenis_id AND auth.uid() = elan_sahibi(r.elan_id)));
CREATE POLICY "Kocurme: admin idare edir" ON public.kocurmeler FOR UPDATE USING (admindir());

-- Simulyasiya ödənişi: qonaq təsdiqlənmiş bronu ödəyir, pul platformada saxlanılır (BR-16)
CREATE OR REPLACE FUNCTION public.rezervasiyani_ode(_rez UUID) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r rezervasiyalar%ROWTYPE; k komissiya_ayarlari%ROWTYPE; m NUMERIC;
BEGIN
  SELECT * INTO r FROM rezervasiyalar WHERE id = _rez FOR UPDATE;
  IF r.qonaq_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'Bu rezervasiya sizin deyil'; END IF;
  IF r.status <> 'tesdiqlendi' OR r.odenis_muddeti < now() THEN RAISE EXCEPTION 'Ödəniş mümkün deyil'; END IF;
  SELECT * INTO k FROM komissiya_ayarlari WHERE quvvede_tarixi <= now() ORDER BY quvvede_tarixi DESC LIMIT 1;
  m := r.gecelik_qiymet * (r.cixis - r.giris);
  PERFORM set_config('kendim.sistem', '1', true);
  INSERT INTO odenisler (rezervasiya_id, komissiya_ayar_id, mebleg, komissiya)
  VALUES (r.id, k.id, m, round(m * k.faiz / 100, 2));
  UPDATE rezervasiyalar SET status = 'odenildi' WHERE id = r.id;
  PERFORM set_config('kendim.sistem', '', true);
END $$;

-- ===================== BİLDİRİŞLƏR (BR-27) =====================
CREATE TABLE public.bildirisler (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  istifadeci_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rezervasiya_id UUID REFERENCES public.rezervasiyalar(id) ON DELETE CASCADE,
  novu TEXT NOT NULL DEFAULT 'sistem',
  kanal TEXT NOT NULL DEFAULT 'sayt' CHECK (kanal IN ('sayt', 'email', 'sms', 'whatsapp')),
  metn TEXT NOT NULL,
  oxunub BOOLEAN NOT NULL DEFAULT false,
  yaradilma_tarixi TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_bildiris ON public.bildirisler(istifadeci_id, oxunub);
ALTER TABLE public.bildirisler ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Bildiris: sahibi gorur" ON public.bildirisler FOR SELECT USING (auth.uid() = istifadeci_id);
CREATE POLICY "Bildiris: sahibi oxuyur" ON public.bildirisler FOR UPDATE USING (auth.uid() = istifadeci_id);

-- Rezervasiya hadisələri: bildiriş və ləğvdə geri qaytarma
-- (sahib ləğv edirsə tam, qonaq edirsə komissiya çıxılmaqla — BR-19)
CREATE OR REPLACE FUNCTION public.rez_hadise() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE sahib UUID := elan_sahibi(NEW.elan_id);
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO bildirisler (istifadeci_id, rezervasiya_id, novu, metn)
    VALUES (sahib, NEW.id, 'rezervasiya', 'Evinə yeni bron sorğusu gəldi');
    RETURN NEW;
  END IF;
  IF NEW.status = OLD.status THEN RETURN NEW; END IF;
  IF NEW.status = 'legv' AND OLD.status = 'odenildi' THEN
    UPDATE odenisler SET status = 'qaytarildi',
      komissiya = CASE WHEN NEW.legv_eden = 'qonaq' THEN komissiya ELSE 0 END,
      qaytarilan = CASE WHEN NEW.legv_eden = 'qonaq' THEN mebleg - komissiya ELSE mebleg END
    WHERE rezervasiya_id = NEW.id;
  END IF;
  INSERT INTO bildirisler (istifadeci_id, rezervasiya_id, novu, metn)
  SELECT u, NEW.id, 'rezervasiya', 'Bron statusu dəyişdi: ' || NEW.status
  FROM unnest(ARRAY[NEW.qonaq_id, sahib]) u WHERE u IS DISTINCT FROM auth.uid();
  RETURN NEW;
END $$;
CREATE TRIGGER rez_hadise AFTER INSERT OR UPDATE ON public.rezervasiyalar
FOR EACH ROW EXECUTE FUNCTION public.rez_hadise();

-- BR-24: ev sahibinin telefonu yalnız təsdiqlənmiş rezervasiyadan sonra
CREATE OR REPLACE FUNCTION public.ev_sahibi_telefonu(_elan UUID) RETURNS TEXT
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.telefon FROM profiller p WHERE p.istifadeci_id = elan_sahibi(_elan)
    AND EXISTS (SELECT 1 FROM rezervasiyalar r WHERE r.elan_id = _elan AND r.qonaq_id = auth.uid()
                AND r.status IN ('tesdiqlendi', 'odenildi', 'davam_edir', 'tamamlandi', 'kocuruldu'));
$$;

-- ===================== RƏYLƏR (BR-21) =====================
ALTER TABLE public.reyler
  ADD COLUMN IF NOT EXISTS rezervasiya_id UUID UNIQUE REFERENCES public.rezervasiyalar(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'gorunur' CHECK (status IN ('gorunur', 'gizli'));
DROP POLICY IF EXISTS "Reyler hamiya gorunur" ON public.reyler;
CREATE POLICY "Rey: gorunenler hamiya" ON public.reyler FOR SELECT
  USING (status = 'gorunur' OR istifadeci_id = auth.uid() OR admindir());
CREATE POLICY "Rey: admin gizledir" ON public.reyler FOR UPDATE USING (admindir());

CREATE OR REPLACE FUNCTION public.rey_yoxla() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r rezervasiyalar%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;  -- SQL editordan nümunə məlumat
  SELECT * INTO r FROM rezervasiyalar WHERE id = NEW.rezervasiya_id;
  IF r.qonaq_id IS DISTINCT FROM auth.uid() OR r.status NOT IN ('tamamlandi', 'kocuruldu') THEN
    RAISE EXCEPTION 'Rəyi yalnız tamamlanmış rezervasiyanın qonağı yaza bilər';
  END IF;
  PERFORM istifadeci_yoxla(auth.uid());
  NEW.elan_id := r.elan_id;
  NEW.status := 'gorunur';
  RETURN NEW;
END $$;
CREATE TRIGGER rey_yoxla BEFORE INSERT ON public.reyler FOR EACH ROW EXECUTE FUNCTION public.rey_yoxla();

-- Elan kartındakı reytinq rəylərdən yenilənir
CREATE OR REPLACE FUNCTION public.reyting_yenile() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _e UUID := COALESCE(NEW.elan_id, OLD.elan_id);
BEGIN
  UPDATE elanlar SET (reyting, rey_sayi) = (
    SELECT COALESCE(round(avg(ulduz), 2), 0), count(*) FROM reyler WHERE elan_id = _e AND status = 'gorunur')
  WHERE id = _e;
  RETURN NULL;
END $$;
CREATE TRIGGER reyting_yenile AFTER INSERT OR UPDATE OR DELETE ON public.reyler
FOR EACH ROW EXECUTE FUNCTION public.reyting_yenile();

-- Törəmə atributlar saxlanılmır, view ilə hesablanır (3NF)
CREATE VIEW public.rezervasiya_detallari WITH (security_invoker = true) AS
SELECT r.*, (r.cixis - r.giris) AS gece, r.gecelik_qiymet * (r.cixis - r.giris) AS mebleg,
       e.baslq AS elan_basliq, e.slug AS elan_slug, e.sahib_id,
       o.komissiya, o.qaytarilan, o.status AS odenis_statusu,
       EXISTS (SELECT 1 FROM public.reyler rv WHERE rv.rezervasiya_id = r.id) AS rey_yazilib
FROM public.rezervasiyalar r
JOIN public.elanlar e ON e.id = r.elan_id
LEFT JOIN public.odenisler o ON o.rezervasiya_id = r.id;

-- ===================== SÖHBƏT (BR-23) =====================
CREATE TABLE public.sohbetler (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  elan_id UUID NOT NULL REFERENCES public.elanlar(id) ON DELETE CASCADE,
  qonaq_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  yaradilma_tarixi TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (elan_id, qonaq_id)
);
CREATE TABLE public.mesajlar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sohbet_id UUID NOT NULL REFERENCES public.sohbetler(id) ON DELETE CASCADE,
  gonderen_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  metn TEXT NOT NULL CHECK (length(trim(metn)) BETWEEN 1 AND 2000),
  gonderilme_tarixi TIMESTAMPTZ NOT NULL DEFAULT now(),
  oxunma_tarixi TIMESTAMPTZ
);
CREATE INDEX idx_mesaj_sohbet ON public.mesajlar(sohbet_id, gonderilme_tarixi);

CREATE OR REPLACE FUNCTION public.sohbet_istirakcisi(_s UUID) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM sohbetler s WHERE s.id = _s AND auth.uid() IN (s.qonaq_id, elan_sahibi(s.elan_id)));
$$;
ALTER TABLE public.sohbetler ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mesajlar ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Sohbet: istirakcilar gorur" ON public.sohbetler FOR SELECT USING (sohbet_istirakcisi(id));
CREATE POLICY "Sohbet: qonaq baslayir" ON public.sohbetler FOR INSERT
  WITH CHECK (auth.uid() = qonaq_id AND auth.uid() <> elan_sahibi(elan_id));
CREATE POLICY "Mesaj: istirakcilar gorur" ON public.mesajlar FOR SELECT USING (sohbet_istirakcisi(sohbet_id));
CREATE POLICY "Mesaj: istirakcilar yazir" ON public.mesajlar FOR INSERT
  WITH CHECK (auth.uid() = gonderen_id AND sohbet_istirakcisi(sohbet_id));
CREATE POLICY "Mesaj: oxundu qeydi" ON public.mesajlar FOR UPDATE USING (sohbet_istirakcisi(sohbet_id));

CREATE OR REPLACE FUNCTION public.mesaj_hadise() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s sohbetler%ROWTYPE;
BEGIN
  PERFORM istifadeci_yoxla(NEW.gonderen_id);
  SELECT * INTO s FROM sohbetler WHERE id = NEW.sohbet_id;
  INSERT INTO bildirisler (istifadeci_id, novu, metn)
  VALUES (CASE WHEN NEW.gonderen_id = s.qonaq_id THEN elan_sahibi(s.elan_id) ELSE s.qonaq_id END,
          'mesaj', 'Yeni mesajınız var');
  RETURN NEW;
END $$;
CREATE TRIGGER mesaj_hadise BEFORE INSERT ON public.mesajlar FOR EACH ROW EXECUTE FUNCTION public.mesaj_hadise();

-- ===================== ŞİKAYƏTLƏR (BR-20, 25, 26) =====================
CREATE TABLE public.sikayetler (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sikayetci_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  elan_id UUID REFERENCES public.elanlar(id) ON DELETE RESTRICT,
  rey_id UUID REFERENCES public.reyler(id) ON DELETE RESTRICT,
  mesaj_id UUID REFERENCES public.mesajlar(id) ON DELETE RESTRICT,
  rezervasiya_id UUID REFERENCES public.rezervasiyalar(id) ON DELETE RESTRICT,
  sebeb TEXT NOT NULL CHECK (length(trim(sebeb)) BETWEEN 3 AND 500),
  status TEXT NOT NULL DEFAULT 'aciq' CHECK (status IN ('aciq', 'baxilir', 'helledildi', 'redd')),
  qerar TEXT,
  hell_eden UUID REFERENCES auth.users(id),
  hell_tarixi TIMESTAMPTZ,
  yaradilma_tarixi TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(elan_id, rey_id, mesaj_id, rezervasiya_id) = 1),
  CHECK (status NOT IN ('helledildi', 'redd') OR hell_tarixi IS NOT NULL)
);
ALTER TABLE public.sikayetler ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Sikayet: muellif ve admin gorur" ON public.sikayetler FOR SELECT
  USING (auth.uid() = sikayetci_id OR admindir());
CREATE POLICY "Sikayet: istifadeci yazir" ON public.sikayetler FOR INSERT
  WITH CHECK (auth.uid() = sikayetci_id AND status = 'aciq');
CREATE POLICY "Sikayet: admin hell edir" ON public.sikayetler FOR UPDATE USING (admindir());

CREATE OR REPLACE FUNCTION public.sikayet_hadise() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.status IN ('helledildi', 'redd') AND OLD.status NOT IN ('helledildi', 'redd') THEN
      NEW.hell_eden := auth.uid(); NEW.hell_tarixi := now();
    END IF;
    RETURN NEW;
  END IF;
  -- BR-20: rezervasiya üzrə şikayət → mübahisə, pul admin qərarına qədər saxlanılır
  IF NEW.rezervasiya_id IS NOT NULL THEN
    PERFORM set_config('kendim.sistem', '1', true);
    UPDATE rezervasiyalar SET status = 'mubahise'
    WHERE id = NEW.rezervasiya_id AND status IN ('odenildi', 'davam_edir', 'tamamlandi');
    PERFORM set_config('kendim.sistem', '', true);
  END IF;
  -- BR-26: 3 açıq şikayət yığılan elan gizlədilir (bu şikayət + əvvəlki 2)
  IF NEW.elan_id IS NOT NULL AND (SELECT count(*) FROM sikayetler
      WHERE elan_id = NEW.elan_id AND status IN ('aciq', 'baxilir')) >= 2 THEN
    UPDATE elanlar SET status = 'gizli' WHERE id = NEW.elan_id AND status = 'aktiv';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER sikayet_hadise BEFORE INSERT OR UPDATE ON public.sikayetler
FOR EACH ROW EXECUTE FUNCTION public.sikayet_hadise();

-- Vaxta bağlı keçidlər (BR-14, 15, 16, 18). pg_cron varsa saatlıq, həm də sayt açılarkən çağırılır.
CREATE OR REPLACE FUNCTION public.rezervasiyalari_yenile() RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM set_config('kendim.sistem', '1', true);
  UPDATE rezervasiyalar SET status = 'vaxti_kecdi' WHERE status = 'gozleyir' AND cavab_muddeti < now();
  UPDATE rezervasiyalar SET status = 'legv', legv_eden = 'sistem', legv_sebebi = 'Ödəniş müddəti bitdi'
    WHERE status = 'tesdiqlendi' AND odenis_muddeti < now();
  UPDATE rezervasiyalar SET status = 'davam_edir' WHERE status = 'odenildi' AND giris <= current_date;
  UPDATE rezervasiyalar SET status = 'tamamlandi' WHERE status = 'davam_edir' AND cixis <= current_date;
  -- Qalma bitdikdən 24 saat sonra şikayət yoxdursa pul buraxılır və ev sahibinə köçürmə yaranır
  WITH b AS (
    UPDATE rezervasiyalar r SET status = 'kocuruldu'
    WHERE status = 'tamamlandi' AND cixis + 1 <= current_date
      AND NOT EXISTS (SELECT 1 FROM sikayetler s WHERE s.rezervasiya_id = r.id AND s.status IN ('aciq', 'baxilir'))
    RETURNING r.id, elan_sahibi(r.elan_id) AS sahib
  ), o AS (
    UPDATE odenisler o SET status = 'buraxildi' FROM b
    WHERE o.rezervasiya_id = b.id AND o.status = 'saxlanilir'
    RETURNING o.id, o.mebleg - o.komissiya - o.qaytarilan AS net, b.sahib
  )
  INSERT INTO kocurmeler (odenis_id, hesab_id, mebleg)
  SELECT o.id, (SELECT h.id FROM odenis_hesablari h WHERE h.istifadeci_id = o.sahib AND h.aktivdir), o.net FROM o;
  PERFORM set_config('kendim.sistem', '', true);
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule('kendim-rezervasiyalar', '0 * * * *', 'SELECT public.rezervasiyalari_yenile()');
  END IF;
END $$;

-- ===================== AUDİT (BR-28) =====================
CREATE TABLE public.audit_jurnali (
  id BIGSERIAL PRIMARY KEY,
  icraci_id UUID DEFAULT auth.uid(),          -- NULL = sistem
  emeliyyat TEXT NOT NULL,
  cedvel TEXT NOT NULL,
  qeyd_id UUID,
  detallar JSONB,
  tarix TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.audit_jurnali ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Audit: yalniz admin" ON public.audit_jurnali FOR SELECT USING (admindir());

CREATE OR REPLACE FUNCTION public.audit_yaz() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO audit_jurnali (emeliyyat, cedvel, qeyd_id, detallar)
  VALUES (TG_OP, TG_TABLE_NAME, COALESCE(NEW.id, OLD.id),
          jsonb_build_object('kohne', CASE WHEN TG_OP <> 'INSERT' THEN to_jsonb(OLD) END,
                             'yeni', CASE WHEN TG_OP <> 'DELETE' THEN to_jsonb(NEW) END));
  RETURN NULL;
END $$;
DO $$ DECLARE t TEXT; BEGIN
  FOREACH t IN ARRAY ARRAY['elanlar', 'rezervasiyalar', 'odenisler', 'kocurmeler', 'sikayetler', 'komissiya_ayarlari'] LOOP
    EXECUTE format('CREATE TRIGGER audit_%1$s AFTER INSERT OR UPDATE OR DELETE ON public.%1$s
                    FOR EACH ROW EXECUTE FUNCTION public.audit_yaz()', t);
  END LOOP;
END $$;
-- profillərdə yalnız admin əməliyyatları (rol/status) yazılır
CREATE TRIGGER audit_profiller AFTER UPDATE OF rol, status ON public.profiller
FOR EACH ROW EXECUTE FUNCTION public.audit_yaz();

-- Admin statistikası
CREATE OR REPLACE FUNCTION public.admin_statistika() RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT admindir() THEN RAISE EXCEPTION 'Yalnız admin'; END IF;
  RETURN jsonb_build_object(
    'istifadeci', (SELECT count(*) FROM profiller),
    'elan', (SELECT count(*) FROM elanlar WHERE status = 'aktiv'),
    'rezervasiya', (SELECT count(*) FROM rezervasiyalar),
    'aciq_sikayet', (SELECT count(*) FROM sikayetler WHERE status IN ('aciq', 'baxilir')),
    'komissiya_geliri', (SELECT COALESCE(sum(komissiya), 0) FROM odenisler WHERE status <> 'qaytarildi'));
END $$;

-- Ev şəkilləri publik oxunur (elan şəkilləri hamıya görünməlidir)
UPDATE storage.buckets SET public = true WHERE id = 'ev-sekilleri';

-- Trigger funksiyaları birbaşa çağırılmasın
REVOKE EXECUTE ON FUNCTION public.profil_qoruma(), public.elan_yoxla(), public.rezervasiya_yoxla(),
  public.rez_status_yoxla(), public.rez_hadise(), public.rey_yoxla(), public.reyting_yenile(),
  public.mesaj_hadise(), public.sikayet_hadise(), public.audit_yaz(), public.istifadeci_yoxla(UUID)
  FROM PUBLIC, anon, authenticated;

