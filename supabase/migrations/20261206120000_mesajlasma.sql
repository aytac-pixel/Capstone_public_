-- Kəndim: qonaq ↔ ev sahibi mesajlaşması
-- Supabase → SQL Editor → bu faylın hamısını yapışdır → Run.
-- Təkrar işə salmaq təhlükəsizdir: olan cədvəllərə və mesajlara toxunmur.

-- 1) Söhbət və mesaj cədvəlləri (yoxdursa yaradılır)
CREATE TABLE IF NOT EXISTS public.sohbetler (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  elan_id UUID NOT NULL REFERENCES public.elanlar(id) ON DELETE CASCADE,
  qonaq_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  yaradilma_tarixi TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (elan_id, qonaq_id)
);
CREATE TABLE IF NOT EXISTS public.mesajlar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sohbet_id UUID NOT NULL REFERENCES public.sohbetler(id) ON DELETE CASCADE,
  gonderen_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  metn TEXT NOT NULL CHECK (length(trim(metn)) BETWEEN 1 AND 2000),
  gonderilme_tarixi TIMESTAMPTZ NOT NULL DEFAULT now(),
  oxunma_tarixi TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_mesaj_sohbet ON public.mesajlar(sohbet_id, gonderilme_tarixi);

-- Elanın sahibi (əsas sxemdə var, burada da təmin olunur)
CREATE OR REPLACE FUNCTION public.elan_sahibi(_elan UUID) RETURNS UUID
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT sahib_id FROM elanlar WHERE id = _elan;
$$;

CREATE OR REPLACE FUNCTION public.sohbet_istirakcisi(_s UUID) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM sohbetler s WHERE s.id = _s AND auth.uid() IN (s.qonaq_id, elan_sahibi(s.elan_id)));
$$;

-- 2) İcazələr (RLS): söhbəti yalnız qonaq və elanın sahibi görür və yazır
ALTER TABLE public.sohbetler ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mesajlar ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Sohbet: istirakcilar gorur" ON public.sohbetler;
DROP POLICY IF EXISTS "Sohbet: qonaq baslayir" ON public.sohbetler;
DROP POLICY IF EXISTS "Mesaj: istirakcilar gorur" ON public.mesajlar;
DROP POLICY IF EXISTS "Mesaj: istirakcilar yazir" ON public.mesajlar;
DROP POLICY IF EXISTS "Mesaj: oxundu qeydi" ON public.mesajlar;
-- Diqqət: sohbet_istirakcisi(id) burada işlənmir, yeni yaradılan söhbəti görmür
CREATE POLICY "Sohbet: istirakcilar gorur" ON public.sohbetler FOR SELECT
  USING (auth.uid() = qonaq_id OR auth.uid() = elan_sahibi(elan_id));
CREATE POLICY "Sohbet: qonaq baslayir" ON public.sohbetler FOR INSERT
  WITH CHECK (auth.uid() = qonaq_id AND auth.uid() <> elan_sahibi(elan_id));
CREATE POLICY "Mesaj: istirakcilar gorur" ON public.mesajlar FOR SELECT USING (sohbet_istirakcisi(sohbet_id));
CREATE POLICY "Mesaj: istirakcilar yazir" ON public.mesajlar FOR INSERT
  WITH CHECK (auth.uid() = gonderen_id AND sohbet_istirakcisi(sohbet_id));
-- "Oxundu" qeydini yalnız mesajı alan tərəf qoya bilər
CREATE POLICY "Mesaj: oxundu qeydi" ON public.mesajlar FOR UPDATE
  USING (sohbet_istirakcisi(sohbet_id) AND gonderen_id <> auth.uid());

GRANT SELECT, INSERT ON public.sohbetler TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.mesajlar TO authenticated;

-- 3) Mesajın mətni sonradan dəyişdirilə bilməz, yalnız oxunma vaxtı yazılır
CREATE OR REPLACE FUNCTION public.mesaj_deyisme_qorumasi() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.metn IS DISTINCT FROM OLD.metn OR NEW.gonderen_id IS DISTINCT FROM OLD.gonderen_id
     OR NEW.sohbet_id IS DISTINCT FROM OLD.sohbet_id OR NEW.gonderilme_tarixi IS DISTINCT FROM OLD.gonderilme_tarixi THEN
    RAISE EXCEPTION 'Mesajı dəyişmək olmaz';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS mesaj_deyisme_qorumasi ON public.mesajlar;
CREATE TRIGGER mesaj_deyisme_qorumasi BEFORE UPDATE ON public.mesajlar
  FOR EACH ROW EXECUTE FUNCTION public.mesaj_deyisme_qorumasi();

-- 4) Yeni mesaj gələndə qarşı tərəfə bildiriş (bildirisler cədvəli varsa)
CREATE OR REPLACE FUNCTION public.mesaj_hadise() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s sohbetler%ROWTYPE;
BEGIN
  -- bloklanmış istifadəçi yaza bilməz (əsas sxemdəki yoxlama)
  IF to_regprocedure('public.istifadeci_yoxla(uuid)') IS NOT NULL THEN
    PERFORM istifadeci_yoxla(NEW.gonderen_id);
  END IF;
  SELECT * INTO s FROM sohbetler WHERE id = NEW.sohbet_id;
  IF to_regclass('public.bildirisler') IS NOT NULL THEN
    INSERT INTO bildirisler (istifadeci_id, novu, metn)
    VALUES (CASE WHEN NEW.gonderen_id = s.qonaq_id THEN elan_sahibi(s.elan_id) ELSE s.qonaq_id END,
            'mesaj', 'Yeni mesajınız var');
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS mesaj_hadise ON public.mesajlar;
CREATE TRIGGER mesaj_hadise BEFORE INSERT ON public.mesajlar FOR EACH ROW EXECUTE FUNCTION public.mesaj_hadise();

-- 5) Söhbət siyahısında qarşı tərəfin adı (profillər başqalarına bağlıdır,
--    ona görə yalnız öz söhbətlərindəki adlar qaytarılır)
CREATE OR REPLACE FUNCTION public.sohbet_adlari()
RETURNS TABLE (sohbet_id UUID, qonaq_adi TEXT, ev_sahibi_adi TEXT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.id,
         NULLIF(trim(pq.ad_soyad), ''),
         NULLIF(trim(ps.ad_soyad), '')
  FROM sohbetler s
  JOIN elanlar e ON e.id = s.elan_id
  LEFT JOIN profiller pq ON pq.istifadeci_id = s.qonaq_id
  LEFT JOIN profiller ps ON ps.istifadeci_id = e.sahib_id
  WHERE auth.uid() IN (s.qonaq_id, e.sahib_id);
$$;
REVOKE ALL ON FUNCTION public.sohbet_adlari() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sohbet_adlari() TO authenticated;

NOTIFY pgrst, 'reload schema';

-- Yoxlama: aşağıdakı sorğu 2 sətir qaytarmalıdır (sohbetler, mesajlar)
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public' AND table_name IN ('sohbetler', 'mesajlar');
