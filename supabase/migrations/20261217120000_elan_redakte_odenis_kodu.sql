-- Kəndim: elan redaktəsi, otaqlar, kodla ödəniş və qarşılıqlı qiymətləndirmə
-- Supabase → SQL Editor → hamısını yapışdır → Run. Təkrar işə salmaq olar.
--
-- 1) Elanda otaqlar (növ + kvadrat) və ümumi sahə; sahib elanını redaktə edə bilir,
--    amma reytinq, rəy sayı, sahib və baxış sayını dəyişə bilmir.
-- 2) Rezervasiya axını:
--    gozleyir → tesdiqlendi → odenildi (pul saytda dondurulur)
--    → giriş günü davam_edir: ev sahibinə və qonağa bildiriş
--    → qonaq "Hər şey tamdır" və ya "Tam deyil (yarı ödəniş)" + səbəb seçir
--    → ev sahibinin email-inə 6 rəqəmli kod gedir
--    → ev sahibi kodu saytda daxil edir → pul onun hesabına köçürülür (kocuruldu)
-- 3) Yarı ödəniş ev sahibinin reytinqini aşağı salır.
-- 4) Qalma bitəndə hər iki tərəf bir-birini qiymətləndirir; reytinq hamıya görünür.

-- ===================== 1. ELAN: OTAQLAR, REDAKTƏ =====================
ALTER TABLE public.elanlar
  ADD COLUMN IF NOT EXISTS otaqlar JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE OR REPLACE FUNCTION public.elan_redakte_qoruma() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND auth.uid() = OLD.sahib_id AND NOT admindir() AND NOT sistemdir() THEN
    NEW.sahib_id := OLD.sahib_id;
    NEW.reyting := OLD.reyting;
    NEW.rey_sayi := OLD.rey_sayi;
    NEW.baxis_sayi := OLD.baxis_sayi;
    NEW.slug := OLD.slug;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS elan_redakte_qoruma ON public.elanlar;
CREATE TRIGGER elan_redakte_qoruma BEFORE UPDATE ON public.elanlar
FOR EACH ROW EXECUTE FUNCTION public.elan_redakte_qoruma();

-- ===================== 2. ÖDƏNİŞ KODU =====================
CREATE TABLE IF NOT EXISTS public.odenis_kodlari (
  rezervasiya_id UUID PRIMARY KEY REFERENCES public.rezervasiyalar(id) ON DELETE CASCADE,
  netice TEXT NOT NULL CHECK (netice IN ('tam', 'yari')),
  sebeb TEXT,
  kod TEXT NOT NULL,
  email TEXT,
  email_gonderildi BOOLEAN NOT NULL DEFAULT false,
  yaradilma_tarixi TIMESTAMPTZ NOT NULL DEFAULT now(),
  istifade_tarixi TIMESTAMPTZ,
  CHECK (netice = 'tam' OR length(trim(coalesce(sebeb, ''))) >= 3)
);
ALTER TABLE public.odenis_kodlari ENABLE ROW LEVEL SECURITY;
-- Kodu heç kim birbaşa oxumur: yalnız aşağıdakı funksiyalar (SECURITY DEFINER) işləyir.
REVOKE ALL ON public.odenis_kodlari FROM anon, authenticated;

-- Qonağın cavabı: "tam" və ya "yari" (səbəblə). Kod yaradılır, ev sahibinə bildiriş gedir.
-- Email-i sayt (Edge Function "odenis-kodu-email") göndərir.
CREATE OR REPLACE FUNCTION public.qonaq_cavabi(_rez UUID, _netice TEXT, _sebeb TEXT DEFAULT NULL)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r rezervasiyalar%ROWTYPE; sahib UUID; _kod TEXT; _email TEXT;
BEGIN
  SELECT * INTO r FROM rezervasiyalar WHERE id = _rez FOR UPDATE;
  IF r.id IS NULL OR r.qonaq_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'Bu rezervasiya sizin deyil'; END IF;
  IF r.status NOT IN ('davam_edir', 'tamamlandi') THEN
    RAISE EXCEPTION 'Cavabı yalnız evə giriş günündən sonra vermək olar';
  END IF;
  IF _netice NOT IN ('tam', 'yari') THEN RAISE EXCEPTION 'Yanlış seçim'; END IF;
  IF _netice = 'yari' AND length(trim(coalesce(_sebeb, ''))) < 3 THEN RAISE EXCEPTION 'Səbəbi yazın'; END IF;
  IF EXISTS (SELECT 1 FROM odenis_kodlari WHERE rezervasiya_id = _rez) THEN
    RAISE EXCEPTION 'Cavab artıq verilib';
  END IF;
  sahib := elan_sahibi(r.elan_id);
  SELECT email INTO _email FROM profiller WHERE istifadeci_id = sahib;
  _kod := lpad((floor(random() * 1000000))::int::text, 6, '0');
  INSERT INTO odenis_kodlari (rezervasiya_id, netice, sebeb, kod, email)
  VALUES (_rez, _netice, NULLIF(trim(coalesce(_sebeb, '')), ''), _kod, _email);
  INSERT INTO bildirisler (istifadeci_id, rezervasiya_id, novu, metn)
  VALUES (sahib, _rez, 'odenis_kodu', CASE WHEN _netice = 'tam'
    THEN 'Qonaq hər şeyin qaydasında olduğunu təsdiqlədi. Ödənişi əldə etmək üçün email-inizə gələn kodu saytda daxil edin.'
    ELSE 'Qonaq hər şeyin tam olmadığını bildirdi (yarı ödəniş). Səbəb: ' || trim(_sebeb) || '. Ödənişi əldə etmək üçün email-inizə gələn kodu saytda daxil edin.' END);
END $$;

-- Edge Function ("odenis-kodu-email") üçün: hələ göndərilməmiş kodu qaytarır (yalnız qonağın özünə).
CREATE OR REPLACE FUNCTION public.odenis_kodu_email_melumati(_rez UUID)
RETURNS TABLE (email TEXT, kod TEXT, netice TEXT, sebeb TEXT, elan TEXT, giris DATE, cixis DATE)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM rezervasiyalar r WHERE r.id = _rez AND r.qonaq_id = auth.uid()) THEN
    RAISE EXCEPTION 'Bu rezervasiya sizin deyil';
  END IF;
  RETURN QUERY
  SELECT k.email, k.kod, k.netice, k.sebeb, e.baslq, r.giris, r.cixis
  FROM odenis_kodlari k JOIN rezervasiyalar r ON r.id = k.rezervasiya_id JOIN elanlar e ON e.id = r.elan_id
  WHERE k.rezervasiya_id = _rez AND NOT k.email_gonderildi;
END $$;

-- Kod göndərildi qeydi. _email_ile = false olarsa (email xidməti qurulmayıb və ya xəta),
-- kod ev sahibinə saytdakı bildirişlə çatdırılır ki, axın dayanmasın.
CREATE OR REPLACE FUNCTION public.odenis_kodu_gonderildi(_rez UUID, _email_ile BOOLEAN)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE k odenis_kodlari%ROWTYPE; r rezervasiyalar%ROWTYPE;
BEGIN
  SELECT * INTO r FROM rezervasiyalar WHERE id = _rez;
  IF r.id IS NULL OR r.qonaq_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'Bu rezervasiya sizin deyil'; END IF;
  SELECT * INTO k FROM odenis_kodlari WHERE rezervasiya_id = _rez FOR UPDATE;
  IF k.rezervasiya_id IS NULL OR k.email_gonderildi THEN RETURN; END IF;
  UPDATE odenis_kodlari SET email_gonderildi = true WHERE rezervasiya_id = _rez;
  IF NOT _email_ile THEN
    INSERT INTO bildirisler (istifadeci_id, rezervasiya_id, novu, kanal, metn)
    VALUES (elan_sahibi(r.elan_id), _rez, 'odenis_kodu', 'sayt',
            'Ödənişi əldə etmək üçün kod: ' || k.kod || ' (email göndərilə bilmədiyi üçün kod burada göstərilir)');
  END IF;
END $$;

-- Ev sahibi kodu daxil edir → pul köçürülür
CREATE OR REPLACE FUNCTION public.odenis_kodunu_tesdiqle(_rez UUID, _kod TEXT)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r rezervasiyalar%ROWTYPE; k odenis_kodlari%ROWTYPE; o odenisler%ROWTYPE;
        sahib UUID; net NUMERIC; hesab UUID;
BEGIN
  SELECT * INTO r FROM rezervasiyalar WHERE id = _rez FOR UPDATE;
  sahib := elan_sahibi(r.elan_id);
  IF r.id IS NULL OR sahib IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'Bu rezervasiya sizin deyil'; END IF;
  SELECT * INTO k FROM odenis_kodlari WHERE rezervasiya_id = _rez FOR UPDATE;
  IF k.rezervasiya_id IS NULL THEN RAISE EXCEPTION 'Qonaq hələ evi yoxlamayıb'; END IF;
  IF k.istifade_tarixi IS NOT NULL THEN RAISE EXCEPTION 'Kod artıq istifadə olunub'; END IF;
  IF k.kod <> trim(_kod) THEN RAISE EXCEPTION 'Kod yanlışdır'; END IF;
  SELECT * INTO o FROM odenisler WHERE rezervasiya_id = _rez FOR UPDATE;
  IF o.id IS NULL OR o.status <> 'saxlanilir' THEN RAISE EXCEPTION 'Bu rezervasiya üçün saxlanılan ödəniş yoxdur'; END IF;

  net := o.mebleg - o.komissiya;
  IF k.netice = 'yari' THEN net := round(net / 2, 2); END IF;
  SELECT id INTO hesab FROM odenis_hesablari WHERE istifadeci_id = sahib AND aktivdir;

  PERFORM set_config('kendim.sistem', '1', true);
  UPDATE odenis_kodlari SET istifade_tarixi = now() WHERE rezervasiya_id = _rez;
  UPDATE odenisler SET status = 'buraxildi', qaytarilan = o.mebleg - o.komissiya - net WHERE id = o.id;
  INSERT INTO kocurmeler (odenis_id, hesab_id, mebleg, status, odenis_tarixi)
  VALUES (o.id, hesab, net, CASE WHEN hesab IS NULL THEN 'gozleyir' ELSE 'tamamlandi' END,
          CASE WHEN hesab IS NULL THEN NULL ELSE now() END);
  UPDATE rezervasiyalar SET status = 'kocuruldu' WHERE id = _rez;
  PERFORM set_config('kendim.sistem', '', true);

  INSERT INTO bildirisler (istifadeci_id, rezervasiya_id, novu, metn) VALUES
    (sahib, _rez, 'odenis', 'Ödəniş hesabınıza köçürüldü: ' || net || ' AZN'),
    (r.qonaq_id, _rez, 'odenis', CASE WHEN k.netice = 'yari'
      THEN 'Ev sahibinə yarı ödəniş edildi, qalan ' || (o.mebleg - o.komissiya - net) || ' AZN sizə qaytarılır'
      ELSE 'Ödəniş ev sahibinə köçürüldü. Təşəkkür edirik!' END);
  RETURN CASE WHEN hesab IS NULL THEN 'hesab_yoxdur' ELSE 'ok' END;
END $$;

-- ===================== 3–4. QARŞILIQLI QİYMƏTLƏNDİRMƏ =====================
CREATE TABLE IF NOT EXISTS public.istifadeci_qiymetleri (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rezervasiya_id UUID NOT NULL REFERENCES public.rezervasiyalar(id) ON DELETE CASCADE,
  qiymetlendiren_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  qiymetlendirilen_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rol TEXT NOT NULL CHECK (rol IN ('qonaq', 'sahib')),   -- qiymətləndirilənin rolu
  ulduz INT NOT NULL CHECK (ulduz BETWEEN 1 AND 5),
  serh TEXT NOT NULL DEFAULT '',
  yaradilma_tarixi TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (rezervasiya_id, qiymetlendiren_id)
);
ALTER TABLE public.istifadeci_qiymetleri ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Qiymet: terefler gorur" ON public.istifadeci_qiymetleri;
CREATE POLICY "Qiymet: terefler gorur" ON public.istifadeci_qiymetleri FOR SELECT
  USING (auth.uid() IN (qiymetlendiren_id, qiymetlendirilen_id) OR admindir());
GRANT SELECT ON public.istifadeci_qiymetleri TO authenticated;

CREATE OR REPLACE FUNCTION public.qarsi_terefi_qiymetlendir(_rez UUID, _ulduz INT, _serh TEXT DEFAULT '')
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r rezervasiyalar%ROWTYPE; sahib UUID;
BEGIN
  SELECT * INTO r FROM rezervasiyalar WHERE id = _rez;
  sahib := elan_sahibi(r.elan_id);
  IF r.id IS NULL OR auth.uid() NOT IN (r.qonaq_id, sahib) THEN RAISE EXCEPTION 'Bu rezervasiya sizin deyil'; END IF;
  IF r.status NOT IN ('tamamlandi', 'kocuruldu') AND r.cixis > current_date THEN
    RAISE EXCEPTION 'Qiymətləndirmə qalma bitdikdən sonra açılır';
  END IF;
  IF r.status IN ('gozleyir', 'tesdiqlendi', 'legv', 'redd', 'vaxti_kecdi') THEN
    RAISE EXCEPTION 'Bu rezervasiya baş tutmayıb';
  END IF;
  PERFORM istifadeci_yoxla(auth.uid());
  INSERT INTO istifadeci_qiymetleri (rezervasiya_id, qiymetlendiren_id, qiymetlendirilen_id, rol, ulduz, serh)
  VALUES (_rez, auth.uid(),
          CASE WHEN auth.uid() = sahib THEN r.qonaq_id ELSE sahib END,
          CASE WHEN auth.uid() = sahib THEN 'qonaq' ELSE 'sahib' END,
          _ulduz, coalesce(trim(_serh), ''));
EXCEPTION WHEN unique_violation THEN
  RAISE EXCEPTION 'Siz artıq qiymətləndirmisiniz';
END $$;

-- İstifadəçinin reytinqi hamıya görünür (adı ilə).
-- Hər "yarı ödəniş" ev sahibi üçün əlavə 1 ulduzluq qiymət kimi sayılır (reytinqi aşağı salır).
CREATE OR REPLACE FUNCTION public.istifadeci_reytinqi(_id UUID)
RETURNS TABLE (reyting NUMERIC, say INT, yari_odenis INT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH q AS (
    SELECT ulduz FROM istifadeci_qiymetleri WHERE qiymetlendirilen_id = _id
    UNION ALL
    SELECT 1 FROM odenis_kodlari k JOIN rezervasiyalar r ON r.id = k.rezervasiya_id
    WHERE k.netice = 'yari' AND elan_sahibi(r.elan_id) = _id
  )
  SELECT COALESCE(round(avg(ulduz), 2), 0), count(*)::int,
         (SELECT count(*)::int FROM odenis_kodlari k JOIN rezervasiyalar r ON r.id = k.rezervasiya_id
          WHERE k.netice = 'yari' AND elan_sahibi(r.elan_id) = _id)
  FROM q;
$$;
GRANT EXECUTE ON FUNCTION public.istifadeci_reytinqi(UUID) TO anon, authenticated;

-- ===================== BİLDİRİŞLƏR: giriş günü və qalmanın sonu =====================
CREATE OR REPLACE FUNCTION public.rez_hadise() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE sahib UUID := elan_sahibi(NEW.elan_id); ad TEXT;
BEGIN
  SELECT baslq INTO ad FROM elanlar WHERE id = NEW.elan_id;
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

  IF NEW.status = 'davam_edir' THEN
    INSERT INTO bildirisler (istifadeci_id, rezervasiya_id, novu, metn) VALUES
      (sahib, NEW.id, 'giris_gunu', 'Bu gün "' || ad || '" evinizə qonaq gəlir. Qonaq evi yoxladıqdan sonra email-inizə kod gələcək: ödənişi əldə etmək üçün kodu saytda daxil edin.'),
      (NEW.qonaq_id, NEW.id, 'giris_gunu', 'Rezervasiya etdiyiniz "' || ad || '" evinə bu gün daxil ola bilərsiniz. Evin elanda yazılmış imkanlarını (elektrik, su təchizatı və s.) yoxlayın və Rezervasiyalarım bölməsində nəticəni bildirin.');
    RETURN NEW;
  END IF;
  IF NEW.status = 'tamamlandi' THEN
    INSERT INTO bildirisler (istifadeci_id, rezervasiya_id, novu, metn) VALUES
      (sahib, NEW.id, 'qiymetlendir', 'Qonağın "' || ad || '" evində qalması bitdi. Qonağı qiymətləndirin.'),
      (NEW.qonaq_id, NEW.id, 'qiymetlendir', '"' || ad || '" evində qalmanız bitdi. Ev sahibini qiymətləndirin.');
    RETURN NEW;
  END IF;
  IF NEW.status = 'kocuruldu' THEN RETURN NEW; END IF;  -- ödəniş bildirişləri ayrıca yazılır

  INSERT INTO bildirisler (istifadeci_id, rezervasiya_id, novu, metn)
  SELECT u, NEW.id, 'rezervasiya', 'Bron statusu dəyişdi: ' || NEW.status
  FROM unnest(ARRAY[NEW.qonaq_id, sahib]) u WHERE u IS DISTINCT FROM auth.uid();
  RETURN NEW;
END $$;

-- Vaxta bağlı keçidlər. Avtomatik köçürmə yalnız qonaq heç cavab verməyibsə
-- (qalma bitdikdən 1 gün sonra); cavab veribsə pul ev sahibinin kodu ilə köçürülür.
CREATE OR REPLACE FUNCTION public.rezervasiyalari_yenile() RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM set_config('kendim.sistem', '1', true);
  UPDATE rezervasiyalar SET status = 'vaxti_kecdi' WHERE status = 'gozleyir' AND cavab_muddeti < now();
  UPDATE rezervasiyalar SET status = 'legv', legv_eden = 'sistem', legv_sebebi = 'Ödəniş müddəti bitdi'
    WHERE status = 'tesdiqlendi' AND odenis_muddeti < now();
  UPDATE rezervasiyalar SET status = 'davam_edir' WHERE status = 'odenildi' AND giris <= current_date;
  UPDATE rezervasiyalar SET status = 'tamamlandi' WHERE status = 'davam_edir' AND cixis <= current_date;
  WITH b AS (
    UPDATE rezervasiyalar r SET status = 'kocuruldu'
    WHERE status = 'tamamlandi' AND cixis + 1 <= current_date
      AND NOT EXISTS (SELECT 1 FROM odenis_kodlari k WHERE k.rezervasiya_id = r.id)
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

-- Görünüş üçün köməkçilər: yalnız rezervasiyanın tərəfləri görür, kodun özü heç vaxt qaytarılmır
CREATE OR REPLACE FUNCTION public.rez_terefidir(_rez UUID) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM rezervasiyalar r WHERE r.id = _rez
                 AND (auth.uid() IN (r.qonaq_id, elan_sahibi(r.elan_id)) OR admindir()));
$$;
CREATE OR REPLACE FUNCTION public.rez_qonaq_cavabi(_rez UUID) RETURNS TEXT
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT netice FROM odenis_kodlari WHERE rezervasiya_id = _rez AND rez_terefidir(_rez);
$$;
CREATE OR REPLACE FUNCTION public.rez_qonaq_sebebi(_rez UUID) RETURNS TEXT
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT sebeb FROM odenis_kodlari WHERE rezervasiya_id = _rez AND rez_terefidir(_rez);
$$;
CREATE OR REPLACE FUNCTION public.rez_kod_istifade(_rez UUID) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT istifade_tarixi IS NOT NULL FROM odenis_kodlari WHERE rezervasiya_id = _rez AND rez_terefidir(_rez);
$$;
CREATE OR REPLACE FUNCTION public.rez_qonaq_adi(_rez UUID) RETURNS TEXT
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT NULLIF(trim(p.ad_soyad), '') FROM rezervasiyalar r JOIN profiller p ON p.istifadeci_id = r.qonaq_id
  WHERE r.id = _rez AND rez_terefidir(_rez);
$$;

-- Rezervasiya görünüşünə yeni sahələr (sonuna əlavə olunur)
CREATE OR REPLACE VIEW public.rezervasiya_detallari WITH (security_invoker = true) AS
SELECT r.*, (r.cixis - r.giris) AS gece, r.gecelik_qiymet * (r.cixis - r.giris) AS mebleg,
       e.baslq AS elan_basliq, e.slug AS elan_slug, e.sahib_id,
       o.komissiya, o.qaytarilan, o.status AS odenis_statusu,
       EXISTS (SELECT 1 FROM public.reyler rv WHERE rv.rezervasiya_id = r.id) AS rey_yazilib,
       public.rez_qonaq_cavabi(r.id) AS qonaq_cavabi,
       public.rez_qonaq_sebebi(r.id) AS qonaq_sebebi,
       public.rez_kod_istifade(r.id) AS kod_istifade_olunub,
       EXISTS (SELECT 1 FROM public.istifadeci_qiymetleri q WHERE q.rezervasiya_id = r.id AND q.qiymetlendiren_id = auth.uid()) AS menim_qiymetim_var,
       public.rez_qonaq_adi(r.id) AS qonaq_adi
FROM public.rezervasiyalar r
JOIN public.elanlar e ON e.id = r.elan_id
LEFT JOIN public.odenisler o ON o.rezervasiya_id = r.id;

REVOKE EXECUTE ON FUNCTION public.elan_redakte_qoruma() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.qonaq_cavabi(UUID, TEXT, TEXT), public.odenis_kodu_email_melumati(UUID), public.odenis_kodu_gonderildi(UUID, BOOLEAN),
  public.odenis_kodunu_tesdiqle(UUID, TEXT), public.qarsi_terefi_qiymetlendir(UUID, INT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.qonaq_cavabi(UUID, TEXT, TEXT), public.odenis_kodu_email_melumati(UUID), public.odenis_kodu_gonderildi(UUID, BOOLEAN),
  public.odenis_kodunu_tesdiqle(UUID, TEXT), public.qarsi_terefi_qiymetlendir(UUID, INT, TEXT) TO authenticated;

NOTIFY pgrst, 'reload schema';

-- Yoxlama: 'otaqlar' sütunu və iki yeni cədvəl görünməlidir
SELECT 'elanlar.otaqlar' AS yoxlama, count(*) FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'elanlar' AND column_name = 'otaqlar'
UNION ALL
SELECT table_name, 1 FROM information_schema.tables
WHERE table_schema = 'public' AND table_name IN ('odenis_kodlari', 'istifadeci_qiymetleri');
