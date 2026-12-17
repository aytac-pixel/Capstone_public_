-- =====================================================================
-- Kəndim — Milestone 4: queries.sql
-- SELECT, JOIN, aqreqat, alt sorğu, CTE / pəncərə funksiyaları və
-- EXPLAIN ANALYZE sorğuları. Hər sorğunun məqsədi şərhdə yazılıb.
--
-- İcra:  psql -U postgres -d kendim -f queries.sql
-- =====================================================================
SET search_path TO kendim, public;
SET timezone TO 'Asia/Baku';
\pset null '∅'


-- #####################################################################
-- 1. ƏSAS VƏ ÇOXCƏDVƏLLİ SORĞULAR (JOIN)
-- #####################################################################

-- Q1.1  INNER JOIN (4 cədvəl)
-- Məqsəd: axtarış səhifəsi — yalnız aktiv elanları kənd, rayon və ev
-- sahibinin adı ilə göstərmək; ucuzdan bahaya sıralanır.
SELECT l.id,
       l.title,
       v.name                              AS kend,
       r.name                              AS rayon,
       u.first_name || ' ' || u.last_name  AS ev_sahibi,
       l.price_per_night                   AS gecelik_qiymet,
       l.max_guests                        AS max_qonaq
FROM listings l
INNER JOIN villages v ON v.id = l.village_id
INNER JOIN regions  r ON r.id = v.region_id
INNER JOIN users    u ON u.id = l.owner_id
WHERE l.status = 'active'
ORDER BY l.price_per_night, l.id;

-- Q1.2  LEFT JOIN
-- Məqsəd: hər elanın neçə dəfə sevimlilərə əlavə olunduğunu və neçə
-- rezervasiyası olduğunu göstərmək. LEFT JOIN sayəsində heç bir
-- sevimlisi və ya rezervasiyası olmayan elanlar da 0 ilə görünür.
SELECT l.id,
       l.title,
       COUNT(DISTINCT f.id) AS sevimli_sayi,
       COUNT(DISTINCT b.id) AS rezervasiya_sayi
FROM listings l
LEFT JOIN favorites f ON f.listing_id = l.id
LEFT JOIN bookings  b ON b.listing_id = l.id
GROUP BY l.id, l.title
ORDER BY sevimli_sayi DESC, rezervasiya_sayi DESC, l.id;

-- Q1.3  LEFT JOIN ... IS NULL (anti-join)
-- Məqsəd: hələ heç bir rəyi olmayan elanları tapmaq — ev sahiblərinə
-- "ilk rəyi toplayın" bildirişi göndərmək üçün.
SELECT l.id, l.title, l.status
FROM listings l
LEFT JOIN bookings b ON b.listing_id = l.id
LEFT JOIN reviews  r ON r.booking_id = b.id
GROUP BY l.id, l.title, l.status
HAVING COUNT(r.id) = 0
ORDER BY l.id;

-- Q1.4  Mürəkkəb JOIN (7 cədvəl, INNER + LEFT)
-- Məqsəd: maliyyə hesabatı — rezervasiya → elan → kənd → rayon → qonaq →
-- ödəniş → ev sahibinə köçürmə zəncirini bir sətirdə göstərmək.
-- Ödənişi/köçürməsi olmayan rezervasiyalar da LEFT JOIN ilə qalır.
SELECT b.id                                 AS rezervasiya,
       l.title                              AS elan,
       r.name                               AS rayon,
       g.first_name || ' ' || g.last_name   AS qonaq,
       b.status                             AS rezervasiya_statusu,
       p.amount                             AS odenis,
       p.commission_amount                  AS komissiya,
       p.status                             AS odenis_statusu,
       po.amount                            AS ev_sahibine,
       po.status                            AS kocurme_statusu
FROM bookings b
JOIN users    g ON g.id = b.guest_id
JOIN listings l ON l.id = b.listing_id
JOIN villages v ON v.id = l.village_id
JOIN regions  r ON r.id = v.region_id
LEFT JOIN payments p  ON p.booking_id = b.id
LEFT JOIN payouts  po ON po.payment_id = p.id
ORDER BY b.id;

-- Q1.5  M:N JOIN + STRING_AGG
-- Məqsəd: elan kartında şəraitlərin siyahısını vergüllə göstərmək
-- (listings ↔ listing_amenities ↔ amenities).
SELECT l.title,
       STRING_AGG(a.name, ', ' ORDER BY a.name) AS seraitler
FROM listings l
JOIN listing_amenities la ON la.listing_id = l.id
JOIN amenities a          ON a.id = la.amenity_id
GROUP BY l.id, l.title
ORDER BY l.id;


-- #####################################################################
-- 2. AQREQAT SORĞULAR (COUNT, SUM, AVG, MIN, MAX + GROUP BY / HAVING)
-- #####################################################################

-- Q2.1  Rayonlar üzrə gəlir
-- Məqsəd: hansı rayonların platformaya ən çox gəlir gətirdiyini görmək.
-- Yalnız real ödənilmiş (geri qaytarılmamış) ödənişlər sayılır;
-- HAVING ilə ümumi dövriyyəsi 200 AZN-dən çox olan rayonlar qalır.
SELECT r.name                          AS rayon,
       COUNT(p.id)                     AS odenis_sayi,
       SUM(p.amount)                   AS dovriyye,
       SUM(p.commission_amount)        AS platforma_komissiyasi,
       ROUND(AVG(p.amount), 2)         AS orta_odenis
FROM regions r
JOIN villages v ON v.region_id = r.id
JOIN listings l ON l.village_id = v.id
JOIN bookings b ON b.listing_id = l.id
JOIN payments p ON p.booking_id = b.id
WHERE p.status <> 'refunded'
GROUP BY r.name
HAVING SUM(p.amount) > 200
ORDER BY dovriyye DESC;

-- Q2.2  Ev sahibləri üzrə elan statistikası
-- Məqsəd: ən azı 2 elanı olan ev sahiblərinin elan sayı, minimum,
-- maksimum və orta gecəlik qiyməti.
SELECT u.id,
       u.first_name || ' ' || u.last_name AS ev_sahibi,
       COUNT(l.id)                        AS elan_sayi,
       MIN(l.price_per_night)             AS min_qiymet,
       MAX(l.price_per_night)             AS max_qiymet,
       ROUND(AVG(l.price_per_night), 2)   AS orta_qiymet,
       SUM(l.view_count)                  AS umumi_baxis
FROM users u
JOIN listings l ON l.owner_id = u.id
GROUP BY u.id, u.first_name, u.last_name
HAVING COUNT(l.id) >= 2
ORDER BY elan_sayi DESC, orta_qiymet DESC;

-- Q2.3  Elanların reytinqi
-- Məqsəd: görünən rəylərə görə orta reytinqi 4-dən yuxarı olan elanlar
-- ("Ən yaxşı evlər" bölməsi). Gizlədilmiş rəylər nəzərə alınmır.
SELECT l.title,
       COUNT(rv.id)             AS rey_sayi,
       ROUND(AVG(rv.rating), 2) AS orta_reytinq,
       MIN(rv.rating)           AS en_asagi,
       MAX(rv.rating)           AS en_yuksek
FROM listings l
JOIN bookings b ON b.listing_id = l.id
JOIN reviews rv ON rv.booking_id = b.id
WHERE rv.status = 'visible'
GROUP BY l.id, l.title
HAVING AVG(rv.rating) >= 4
ORDER BY orta_reytinq DESC, rey_sayi DESC;

-- Q2.4  Rezervasiya statuslarının paylanması
-- Məqsəd: admin paneli üçün ən azı 2 rezervasiyası olan statusları,
-- onların ümumi gecə sayını və məbləğini göstərmək.
SELECT b.status,
       COUNT(*)                            AS say,
       SUM(b.check_out - b.check_in)       AS gece_sayi,
       SUM((b.check_out - b.check_in) * b.price_per_night) AS mebleg
FROM bookings b
GROUP BY b.status
HAVING COUNT(*) >= 2
ORDER BY say DESC, b.status;


-- #####################################################################
-- 3. ALT SORĞULAR (SUBQUERIES)
-- #####################################################################

-- Q3.1  WHERE ... IN (iç-içə alt sorğu + skalyar müqayisə)
-- Məqsəd: gecəlik qiyməti platformanın orta qiymətindən yüksək olan
-- elanlarda qalmış qonaqlar — "premium" seqmentə xüsusi təklif üçün.
SELECT u.id, u.first_name || ' ' || u.last_name AS qonaq, u.email
FROM users u
WHERE u.id IN (
    SELECT b.guest_id
    FROM bookings b
    WHERE b.listing_id IN (
        SELECT id FROM listings
        WHERE price_per_night > (SELECT AVG(price_per_night) FROM listings)
    )
)
ORDER BY u.id;

-- Q3.2  NOT EXISTS
-- Məqsəd: qeydiyyatdan keçib, amma heç bir rezervasiya etməmiş və
-- heç bir elanı olmayan istifadəçilər (marketinq üçün "passiv" seqment).
SELECT u.id, u.first_name || ' ' || u.last_name AS istifadeci, u.status
FROM users u
WHERE u.role = 'user'
  AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.guest_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM listings l WHERE l.owner_id = u.id)
ORDER BY u.id;

-- Q3.3  SELECT daxilində korrelyasiyalı skalyar alt sorğu
-- Məqsəd: hər elanın qiymətini öz rayonundakı orta qiymətlə müqayisə
-- etmək (ev sahibinə qiymət tövsiyəsi).
SELECT l.title,
       r.name AS rayon,
       l.price_per_night,
       (SELECT ROUND(AVG(l2.price_per_night), 2)
          FROM listings l2
          JOIN villages v2 ON v2.id = l2.village_id
         WHERE v2.region_id = r.id)             AS rayon_orta,
       ROUND(l.price_per_night - (SELECT AVG(l2.price_per_night)
                                    FROM listings l2
                                    JOIN villages v2 ON v2.id = l2.village_id
                                   WHERE v2.region_id = r.id), 2) AS ferq
FROM listings l
JOIN villages v ON v.id = l.village_id
JOIN regions  r ON r.id = v.region_id
ORDER BY r.name, l.price_per_night DESC;

-- Q3.4  FROM daxilində alt sorğu (derived table)
-- Məqsəd: hər qonağın ümumi xərcini hesablayıb, xərci orta qonaq
-- xərcindən çox olanları göstərmək.
SELECT t.qonaq, t.rezervasiya_sayi, t.umumi_xerc
FROM (
    SELECT u.first_name || ' ' || u.last_name AS qonaq,
           COUNT(p.id)                        AS rezervasiya_sayi,
           SUM(p.amount - p.refund_amount)    AS umumi_xerc
    FROM users u
    JOIN bookings b ON b.guest_id = u.id
    JOIN payments p ON p.booking_id = b.id
    GROUP BY u.id, u.first_name, u.last_name
) AS t
WHERE t.umumi_xerc > (
    SELECT AVG(x.cem) FROM (
        SELECT SUM(p.amount - p.refund_amount) AS cem
        FROM payments p JOIN bookings b ON b.id = p.booking_id
        GROUP BY b.guest_id
    ) AS x
)
ORDER BY t.umumi_xerc DESC;


-- #####################################################################
-- 4. CTE (WITH) VƏ PƏNCƏRƏ FUNKSİYALARI
-- #####################################################################

-- Q4.1  CTE + RANK()
-- Məqsəd: ev sahiblərini xalis qazanclarına (ödəniş − komissiya −
-- geri qaytarma) görə reytinqləmək — "ayın ev sahibi" seçimi üçün.
WITH host_revenue AS (
    SELECT l.owner_id,
           SUM(p.amount - p.commission_amount - p.refund_amount) AS xalis_qazanc,
           COUNT(DISTINCT b.id)                                 AS rezervasiya
    FROM payments p
    JOIN bookings b ON b.id = p.booking_id
    JOIN listings l ON l.id = b.listing_id
    GROUP BY l.owner_id
)
SELECT RANK() OVER (ORDER BY hr.xalis_qazanc DESC) AS yer,
       u.first_name || ' ' || u.last_name          AS ev_sahibi,
       hr.rezervasiya,
       hr.xalis_qazanc
FROM host_revenue hr
JOIN users u ON u.id = hr.owner_id
ORDER BY yer;

-- Q4.2  ROW_NUMBER() OVER (PARTITION BY ...)
-- Məqsəd: hər rayonda ən bahalı elanı tapmaq (rayon səhifəsində
-- "premium təklif" bloku).
WITH ranked AS (
    SELECT r.name AS rayon, l.title, l.price_per_night,
           ROW_NUMBER() OVER (PARTITION BY r.id ORDER BY l.price_per_night DESC, l.id) AS rn
    FROM listings l
    JOIN villages v ON v.id = l.village_id
    JOIN regions  r ON r.id = v.region_id
    WHERE l.status = 'active'
)
SELECT rayon, title, price_per_night
FROM ranked
WHERE rn = 1
ORDER BY price_per_night DESC;

-- Q4.3  Aylıq gəlir + kumulyativ cəm (SUM OVER) + LAG
-- Məqsəd: platformanın komissiya gəlirinin aylar üzrə dinamikası,
-- ilin əvvəlindən yığılan cəm və əvvəlki aya görə dəyişmə.
WITH monthly AS (
    SELECT date_trunc('month', p.paid_at)::date AS ay,
           SUM(p.commission_amount)              AS komissiya
    FROM payments p
    WHERE p.status <> 'refunded'
    GROUP BY 1
)
SELECT to_char(ay, 'YYYY-MM')                         AS ay,
       komissiya,
       SUM(komissiya) OVER (ORDER BY ay)              AS kumulyativ,
       komissiya - LAG(komissiya) OVER (ORDER BY ay)  AS evvelki_aya_gore
FROM monthly
ORDER BY ay;

-- Q4.4  Rekursiv olmayan çox addımlı CTE + DENSE_RANK + NTILE
-- Məqsəd: elanları baxış sayına görə 3 populyarlıq qrupuna bölmək və
-- baxışdan rezervasiyaya çevrilmə faizini hesablamaq.
WITH stats AS (
    SELECT l.id, l.title, l.view_count,
           COUNT(b.id) FILTER (WHERE b.status NOT IN ('rejected', 'cancelled')) AS ugurlu_rezerv
    FROM listings l
    LEFT JOIN bookings b ON b.listing_id = l.id
    GROUP BY l.id
), scored AS (
    SELECT *,
           ROUND(100.0 * ugurlu_rezerv / NULLIF(view_count, 0), 2) AS cevrilme_faizi
    FROM stats
)
SELECT title, view_count, ugurlu_rezerv, cevrilme_faizi,
       DENSE_RANK() OVER (ORDER BY view_count DESC) AS populyarliq_yeri,
       NTILE(3)     OVER (ORDER BY view_count DESC) AS qrup
FROM scored
ORDER BY populyarliq_yeri;


-- #####################################################################
-- 5. EXPLAIN ANALYZE — sorğu planlarının təhlili
-- (İndeksin yaradılmasından əvvəl/sonra müqayisəsi böyük həcmli test
--  məlumatı ilə programmability_security.sql faylının 6-cı bölməsindədir.)
-- #####################################################################

-- Statistikanı yeniləyirik ki, planlayıcı real sətir sayını bilsin.
ANALYZE listings; ANALYZE bookings; ANALYZE payments; ANALYZE villages; ANALYZE regions;

-- Q5.1  Axtarış sorğusunun planı: status + qiymət filtri
-- Məqsəd: ix_listings_status_price index-i olsa da, planlayıcının nə
-- seçdiyini görmək. Cədvəl kiçik (12 sətir, 1 səhifə) olduğu üçün
-- Seq Scan seçilir — bu normaldır: kiçik cədvəldə bütün səhifəni oxumaq
-- index-ə müraciətdən ucuzdur. Böyük həcmdə fərq 6-cı bölmədə göstərilib.
EXPLAIN ANALYZE
SELECT id, title, price_per_night
FROM listings
WHERE status = 'active' AND price_per_night BETWEEN 50 AND 90;

-- Q5.2  Çoxcədvəlli JOIN + aqreqatın planı (Q2.1)
-- Məqsəd: Hash Join / HashAggregate addımlarını və icra müddətini görmək.
EXPLAIN (ANALYZE, BUFFERS)
SELECT r.name, SUM(p.amount)
FROM regions r
JOIN villages v ON v.region_id = r.id
JOIN listings l ON l.village_id = v.id
JOIN bookings b ON b.listing_id = l.id
JOIN payments p ON p.booking_id = b.id
WHERE p.status <> 'refunded'
GROUP BY r.name;
