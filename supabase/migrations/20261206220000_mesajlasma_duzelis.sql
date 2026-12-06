-- Kəndim: "Ev sahibinə yaz" xətasının düzəlişi
-- Xəta: new row violates row-level security policy for table "sohbetler"
-- Səbəb: yeni söhbət yaradılanda baza onu geri qaytarır, amma "görmə" qaydası
-- söhbəti cədvəldən axtarırdı və yeni sətri hələ görmürdü.
-- Supabase → SQL Editor → hamısını yapışdır → Run. Təkrar işə salmaq olar.

DROP POLICY IF EXISTS "Sohbet: istirakcilar gorur" ON public.sohbetler;
CREATE POLICY "Sohbet: istirakcilar gorur" ON public.sohbetler FOR SELECT
  USING (auth.uid() = qonaq_id OR auth.uid() = public.elan_sahibi(elan_id));

NOTIFY pgrst, 'reload schema';
