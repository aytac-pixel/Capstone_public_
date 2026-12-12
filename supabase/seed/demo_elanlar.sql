-- Kəndim: 5 demo elan
-- Supabase SQL Editor-da işə sal. Təkrar işə salmaq təhlükəsizdir (eyni slug varsa keçir).
-- Sahib: bazadakı ilk qeydiyyatlı istifadəçi (adətən sənin hesabın). Heç kim yoxdursa sahibsiz qalır.
-- Şəkillər saytın öz şəkilləridir (home1..home6), əlavə yükləmə lazım deyil.

WITH sahib AS (
  SELECT istifadeci_id, NULLIF(ad_soyad, '') AS ad
  FROM public.profiller
  ORDER BY yaradilma_tarixi
  LIMIT 1
)
INSERT INTO public.elanlar
  (slug, baslq, tesvir, region, rayon, region_slug, tip, qiymet, reyting, rey_sayi,
   qonaq, yatag, metr, xidmetler, imkanlar, sekiller, enlik, uzunluq, unvan, ev_sahibi, sahib_id, status)
SELECT d.slug, d.baslq, d.tesvir, d.region, d.rayon, d.region_slug, d.tip, d.qiymet, d.reyting, d.rey_sayi,
       d.qonaq, d.yatag, d.metr, d.xidmetler, d.imkanlar, d.sekiller, d.enlik, d.uzunluq, d.unvan,
       COALESCE((SELECT ad FROM sahib), 'Kəndim'), (SELECT istifadeci_id FROM sahib), 'aktiv'
FROM (VALUES
  ('seki-kohne-sheher-qonaq-evi', 'Köhnə Şəhərdə şəbəkəli qonaq evi',
   'Xan sarayına 10 dəqiqəlik piyada yolda, qırmızı kirəmid damlı ənənəvi Şəki evi. Səhər yeməyində yerli piti və halva, axşam həyətdə samovar çayı.',
   'Şəki', 'Şəki', 'seki', 'butov_ev', 90::numeric, 4.9::numeric, 18,
   5, 2, 110, ARRAY['yerli_metbex','cay_merasimi','el_isleri'], ARRAY['Wi-Fi','Səhər yeməyi','Bağça','İstilik'],
   ARRAY['home1','home2'], 41.2036::numeric, 47.1925::numeric, 'Şəki, M.F. Axundov küç.'),

  ('qebele-vendam-mese-evi', 'Vəndamda meşə kənarında taxta ev',
   'Qəbələnin Vəndam kəndində, meşənin içində iki mərtəbəli taxta ev. Çay kənarında gəzinti, şəlaləyə yürüyüş və kənd təsərrüfatında iştirak.',
   'Qəbələ', 'Qəbələ', 'qebele', 'daxma', 75::numeric, 4.7::numeric, 11,
   4, 2, 80, ARRAY['yuruyus','baliq_tutmaq','bag_isleri'], ARRAY['Wi-Fi','Parkinq','Mətbəx','Bağça'],
   ARRAY['home3','home4'], 40.9389::numeric, 47.9417::numeric, 'Qəbələ, Vəndam kəndi'),

  ('lahic-misgerler-dash-evi', 'Lahıcda misgərlər küçəsində daş ev',
   'Daş döşəmə küçənin üstündə 100 illik daş ev. Ev sahibi misgərdir, emalatxanasını göstərir. Girdiman çayına və dağlara gözəl mənzərə.',
   'Lahıc', 'İsmayıllı', 'ismayilli', 'daw_ev', 65::numeric, 4.8::numeric, 23,
   3, 1, 60, ARRAY['el_isleri','beledci','yerli_metbex'], ARRAY['Wi-Fi','Səhər yeməyi','İstilik'],
   ARRAY['home5','home6'], 40.8542::numeric, 48.3925::numeric, 'İsmayıllı, Lahıc qəsəbəsi'),

  ('xinaliq-dag-otagi', 'Xınalıqda dağ mənzərəli otaq',
   'Dəniz səviyyəsindən 2300 metr hündürlükdə, qədim Xınalıq kəndində ailə evində rahat otaq. Bələdçi ilə dağ yürüyüşü və at gəzintisi təşkil olunur.',
   'Xınalıq', 'Quba', 'quba', 'xususi_otaq', 50::numeric, 4.6::numeric, 9,
   2, 1, 25, ARRAY['atciliq','beledci','yuruyus','coban'], ARRAY['Səhər yeməyi','İstilik'],
   ARRAY['home2','home5'], 41.1806::numeric, 48.1264::numeric, 'Quba, Xınalıq kəndi'),

  ('quba-alma-bagi-evi', 'Qubada alma bağının içində ailə evi',
   'Qudyalçay sahilində, alma bağlarının arasında geniş ailə evi. Mövsümdə alma yığımı, ev mürəbbəsi və bal. Böyük ailələr və dost qrupları üçün uyğundur.',
   'Quba', 'Quba', 'quba', 'butov_ev', 120::numeric, 4.9::numeric, 31,
   8, 3, 160, ARRAY['bag_isleri','ariciliq','yerli_metbex'], ARRAY['Wi-Fi','Parkinq','Mətbəx','Televizor','Bağça'],
   ARRAY['home4','home1','home3'], 41.3611::numeric, 48.5131::numeric, 'Quba, Qırmızı Qəsəbə yolu')
) AS d(slug, baslq, tesvir, region, rayon, region_slug, tip, qiymet, reyting, rey_sayi,
       qonaq, yatag, metr, xidmetler, imkanlar, sekiller, enlik, uzunluq, unvan)
ON CONFLICT (slug) DO NOTHING;

-- Yoxlama
SELECT baslq, rayon, qiymet, status FROM public.elanlar WHERE slug IN (
  'seki-kohne-sheher-qonaq-evi', 'qebele-vendam-mese-evi', 'lahic-misgerler-dash-evi',
  'xinaliq-dag-otagi', 'quba-alma-bagi-evi');
