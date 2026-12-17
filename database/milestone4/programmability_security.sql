-- =====================================================================
-- Kəndim — Milestone 4: programmability_security.sql
-- VIEW, MATERIALIZED VIEW, FUNCTION / PROCEDURE, TRIGGER, TRANSACTION,
-- INDEX (EXPLAIN ANALYZE), ROLE / GRANT / REVOKE və Row-Level Security.
--
-- İcra (schema.sql və insert.sql-dən sonra):
--   psql -U postgres -d kendim -f programmability_security.sql
-- Skript təkrar icra oluna bilər (CREATE OR REPLACE / IF EXISTS), lakin
-- nəticələrin hesabatdakı kimi olması üçün təmiz baza üzərində işə salın.
-- Bəzi əmrlər QƏSDƏN xəta verir (ROLLBACK və PERMISSION DENIED
-- nümayişi) — onlar "GÖZLƏNİLƏN XƏTA" kimi işarələnib.
-- =====================================================================
SET search_path TO kendim, public;
SET timezone TO 'Asia/Baku';
\pset null '∅'


-- #####################################################################
-- 3. VIEW-LAR
-- #####################################################################

-- V1. Analitik hesabat: rayonlar üzrə performans
-- Admin və marketinq komandası üçün: hər rayonda kənd və aktiv elan
-- sayı, uğurlu rezervasiyalar, dövriyyə, komissiya və orta reytinq.
CREATE OR REPLACE VIEW vw_region_performance AS
WITH lst AS (
    SELECT v.region_id,
           COUNT(DISTINCT v.id)                                 AS village_count,
           COUNT(DISTINCT l.id) FILTER (WHERE l.status = 'active') AS active_listings
    FROM villages v
    LEFT JOIN listings l ON l.village_id = v.id
    GROUP BY v.region_id
), fin AS (
    SELECT v.region_id,
           COUNT(DISTINCT b.id) FILTER (WHERE b.status IN ('paid','in_progress','completed','paid_out','disputed')) AS successful_bookings,
           COALESCE(SUM(p.amount - p.refund_amount), 0)     AS turnover,
           COALESCE(SUM(p.commission_amount), 0)            AS commission,
           ROUND(AVG(rv.rating) FILTER (WHERE rv.status = 'visible'), 2) AS avg_rating
    FROM villages v
    JOIN listings l      ON l.village_id = v.id
    JOIN bookings b      ON b.listing_id = l.id
    LEFT JOIN payments p ON p.booking_id = b.id
    LEFT JOIN reviews rv ON rv.booking_id = b.id
    GROUP BY v.region_id
)
SELECT r.id AS region_id, r.name AS region,
       lst.village_count, lst.active_listings,
       COALESCE(fin.successful_bookings, 0) AS successful_bookings,
       COALESCE(fin.turnover, 0)            AS turnover,
       COALESCE(fin.commission, 0)          AS commission,
       fin.avg_rating
FROM regions r
LEFT JOIN lst ON lst.region_id = r.id
LEFT JOIN fin ON fin.region_id = r.id;

SELECT * FROM vw_region_performance ORDER BY turnover DESC;

-- V2. Məlumat təhlükəsizliyi: ictimai elan kataloqu
-- Qonaq (qeydiyyatsız) istifadəçiyə göstərilən elan kartı. Ev sahibinin
-- email-i, telefonu, dəqiq ünvanı və dəqiq koordinatları GİZLƏDİLİB:
-- koordinat 2 onluq rəqəmə (~1 km) yuvarlaqlaşdırılır, yalnız aktiv
-- elanlar görünür. Telefon yalnız təsdiqlənmiş rezervasiyadan sonra
-- v_booking_host_contact view-u ilə açılır (BR-24).
CREATE OR REPLACE VIEW vw_public_listings AS
SELECT l.id,
       l.title,
       v.name                       AS village,
       r.name                       AS region,
       h.first_name                 AS host_first_name,   -- soyad, email, telefon yoxdur
       l.price_per_night,
       l.max_guests,
       l.rooms,
       ROUND(l.latitude, 2)         AS approx_latitude,
       ROUND(l.longitude, 2)        AS approx_longitude,
       s.avg_rating,
       s.review_count
FROM listings l
JOIN villages v ON v.id = l.village_id
JOIN regions  r ON r.id = v.region_id
JOIN users    h ON h.id = l.owner_id
JOIN v_listing_summary s ON s.id = l.id
WHERE l.status = 'active';

SELECT * FROM vw_public_listings ORDER BY avg_rating DESC NULLS LAST, price_per_night;

-- V3. Məhdud görünüş: istifadəçi kataloqu (password_hash, email, telefon yoxdur)
CREATE OR REPLACE VIEW vw_public_user_directory AS
SELECT u.id,
       u.first_name,
       LEFT(u.last_name, 1) || '.'                AS last_initial,
       u.role,
       u.status,
       (u.email_verified_at IS NOT NULL OR u.phone_verified_at IS NOT NULL) AS is_verified,
       EXISTS (SELECT 1 FROM listings l WHERE l.owner_id = u.id)            AS is_host,
       date_trunc('month', u.created_at)::date    AS member_since
FROM users u;

SELECT * FROM vw_public_user_directory ORDER BY id;

-- V4 (BONUS). MATERIALIZED VIEW + yenilənmə mexanizmi
-- Ağır aylıq statistikanı hər dəfə hesablamamaq üçün nəticə diskdə
-- saxlanılır. UNIQUE index REFRESH ... CONCURRENTLY üçün lazımdır
-- (yenilənmə zamanı oxuyanlar bloklanmır).
DROP MATERIALIZED VIEW IF EXISTS mv_monthly_listing_stats;
CREATE MATERIALIZED VIEW mv_monthly_listing_stats AS
SELECT l.id                                        AS listing_id,
       l.title,
       date_trunc('month', b.check_in)::date       AS month,
       COUNT(b.id)                                 AS bookings,
       SUM(b.check_out - b.check_in)               AS nights,
       SUM((b.check_out - b.check_in) * b.price_per_night) AS revenue
FROM listings l
JOIN bookings b ON b.listing_id = l.id
WHERE b.status IN ('paid', 'in_progress', 'completed', 'paid_out', 'disputed')
GROUP BY l.id, l.title, date_trunc('month', b.check_in)
WITH DATA;

CREATE UNIQUE INDEX ux_mv_monthly_listing_stats ON mv_monthly_listing_stats(listing_id, month);

SELECT * FROM mv_monthly_listing_stats ORDER BY month, listing_id;


-- #####################################################################
-- 4. FUNCTION / PROCEDURE VƏ TRIGGER
-- #####################################################################

-- F1. Parametrli funksiya: rezervasiyanın qiymət hesablaması
-- Elan, tarixlər əsasında gecə sayını, ümumi məbləği, hazırda qüvvədə olan
-- komissiya faizini, komissiyanı və ev sahibinə çatacaq məbləği qaytarır.
CREATE OR REPLACE FUNCTION fn_calculate_booking_price(
    p_listing_id BIGINT,
    p_check_in   DATE,
    p_check_out  DATE
) RETURNS TABLE (
    nights          INT,
    price_per_night NUMERIC(10,2),
    total_amount    NUMERIC(12,2),
    commission_rate NUMERIC(5,2),
    commission      NUMERIC(12,2),
    host_earning    NUMERIC(12,2)
) LANGUAGE plpgsql STABLE AS $$
DECLARE
    v_price NUMERIC(10,2);
    v_rate  NUMERIC(5,2);
BEGIN
    IF p_check_out <= p_check_in THEN
        RAISE EXCEPTION 'Çıxış tarixi (%) giriş tarixindən (%) sonra olmalıdır', p_check_out, p_check_in;
    END IF;

    SELECT l.price_per_night INTO v_price FROM listings l WHERE l.id = p_listing_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Elan tapılmadı: %', p_listing_id;
    END IF;

    -- Hazırda qüvvədə olan komissiya faizi (BR-17)
    SELECT cs.rate_percent INTO v_rate
    FROM commission_settings cs
    WHERE cs.effective_from <= now()
    ORDER BY cs.effective_from DESC
    LIMIT 1;

    nights          := p_check_out - p_check_in;
    price_per_night := v_price;
    total_amount    := nights * v_price;
    commission_rate := v_rate;
    commission      := ROUND(total_amount * v_rate / 100, 2);
    host_earning    := total_amount - commission;
    RETURN NEXT;
END;
$$;

-- Funksiyanın çağırılması: Kişdə meşə evi, 3 gecə
SELECT * FROM fn_calculate_booking_price(5, DATE '2027-01-20', DATE '2027-01-23');

-- F2. Köməkçi funksiya: elan seçilmiş tarixlərdə boşdurmu?
CREATE OR REPLACE FUNCTION fn_is_listing_available(
    p_listing_id BIGINT, p_check_in DATE, p_check_out DATE
) RETURNS BOOLEAN LANGUAGE sql STABLE AS $$
    SELECT NOT EXISTS (
        SELECT 1 FROM bookings b
        WHERE b.listing_id = p_listing_id
          AND b.status IN ('confirmed', 'paid', 'in_progress', 'completed', 'paid_out', 'disputed')
          AND daterange(b.check_in, b.check_out, '[)') && daterange(p_check_in, p_check_out, '[)'))
    AND NOT EXISTS (
        SELECT 1 FROM availability_blocks a
        WHERE a.listing_id = p_listing_id
          AND daterange(a.start_date, a.end_date, '[)') && daterange(p_check_in, p_check_out, '[)'));
$$;

SELECT fn_is_listing_available(1, DATE '2027-01-11', DATE '2027-01-12') AS xinaliq_11_yanvar,   -- false: təsdiqlənmiş rezervasiya var
       fn_is_listing_available(5, DATE '2027-01-20', DATE '2027-01-23') AS kis_20_yanvar;        -- true

-- P1. Stored Procedure: yeni rezervasiya sorğusu yaratmaq
-- Bir çağırışla: boşluğu yoxlayır, qiyməti snapshot kimi götürür,
-- rezervasiyanı 'pending' statusu ilə yaradır və ev sahibinə bildiriş
-- yazır. Qalan qaydaları (BR-03/04/11/12) trg_booking_check yoxlayır.
-- SECURITY DEFINER: tətbiq istifadəçisi (kendim_app_user) bildiriş
-- cədvəlinə birbaşa yaza bilməsə də, prosedur vasitəsilə yaza bilir.
CREATE OR REPLACE PROCEDURE sp_create_booking(
    p_listing_id   BIGINT,
    p_guest_id     BIGINT,
    p_check_in     DATE,
    p_check_out    DATE,
    p_guests_count SMALLINT,
    INOUT p_booking_id BIGINT DEFAULT NULL
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = kendim, public
AS $$
DECLARE
    v_owner_id BIGINT;
    v_title    VARCHAR(150);
    v_price    NUMERIC(10,2);
BEGIN
    SELECT owner_id, title, price_per_night INTO v_owner_id, v_title, v_price
    FROM listings WHERE id = p_listing_id AND status = 'active';
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Elan (id=%) aktiv deyil və ya mövcud deyil', p_listing_id;
    END IF;

    IF NOT fn_is_listing_available(p_listing_id, p_check_in, p_check_out) THEN
        RAISE EXCEPTION 'Elan (id=%) % – % tarixlərində boş deyil', p_listing_id, p_check_in, p_check_out;
    END IF;

    INSERT INTO bookings (listing_id, guest_id, check_in, check_out, guests_count, price_per_night, status)
    VALUES (p_listing_id, p_guest_id, p_check_in, p_check_out, p_guests_count, v_price, 'pending')
    RETURNING id INTO p_booking_id;

    INSERT INTO notifications (user_id, booking_id, type, channel, title, body)
    VALUES (v_owner_id, p_booking_id, 'booking_request', 'in_app', 'Yeni sorğu',
            format('%s üçün %s – %s tarixlərinə yeni sorğu (#%s).', v_title, p_check_in, p_check_out, p_booking_id));

    RAISE NOTICE 'Rezervasiya #% yaradıldı (elan: %, % gecə × % AZN)',
        p_booking_id, v_title, p_check_out - p_check_in, v_price;
END;
$$;

-- Prosedurun çağırılması: Günay (id=9) Kişdə meşə evini 3 gecəlik sorğu edir
CALL sp_create_booking(5, 9, DATE '2027-01-20', DATE '2027-01-23', 3::SMALLINT);

SELECT b.id, b.listing_id, b.guest_id, b.check_in, b.check_out, b.price_per_night, b.status
FROM bookings b ORDER BY b.id DESC LIMIT 1;
SELECT user_id, type, title, body FROM notifications ORDER BY id DESC LIMIT 1;

-- Uğursuz çağırış (GÖZLƏNİLƏN XƏTA): eyni tarixlərdə Xınalıq evi artıq təsdiqlənib
CALL sp_create_booking(1, 9, DATE '2027-01-11', DATE '2027-01-12', 2::SMALLINT);

-- T1. Audit TRIGGER: rezervasiya statusu və elan qiyməti dəyişəndə
-- audit_logs cədvəlinə "nə, kim, köhnə → yeni dəyər" yazılır (BR-28).
-- Funksiya ümumidir: TG_TABLE_NAME, OLD və NEW-dan istifadə edir.
-- SECURITY DEFINER: tətbiq istifadəçisinin audit_logs-a birbaşa yazma
-- hüququ yoxdur, amma onun etdiyi dəyişiklik yenə də jurnala düşür.
CREATE OR REPLACE FUNCTION fn_audit_row_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = kendim, public
AS $$
DECLARE
    v_actor BIGINT := NULLIF(current_setting('kendim.current_user_id', true), '')::BIGINT;
    v_diff  JSONB  := '{}'::jsonb;
    v_key   TEXT;
BEGIN
    -- yalnız dəyişən sütunları jurnala yazırıq
    FOR v_key IN SELECT jsonb_object_keys(to_jsonb(NEW)) LOOP
        IF to_jsonb(NEW) -> v_key IS DISTINCT FROM to_jsonb(OLD) -> v_key THEN
            v_diff := v_diff || jsonb_build_object(v_key,
                        jsonb_build_object('old', to_jsonb(OLD) -> v_key, 'new', to_jsonb(NEW) -> v_key));
        END IF;
    END LOOP;

    INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details)
    VALUES (v_actor, lower(TG_OP) || '_' || TG_TABLE_NAME, rtrim(TG_TABLE_NAME, 's'), NEW.id,
            jsonb_build_object('changes', v_diff, 'db_session_user', session_user));
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_bookings_status_audit ON bookings;
CREATE TRIGGER trg_bookings_status_audit
AFTER UPDATE OF status ON bookings
FOR EACH ROW
WHEN (OLD.status IS DISTINCT FROM NEW.status)
EXECUTE FUNCTION fn_audit_row_change();

DROP TRIGGER IF EXISTS trg_listings_price_audit ON listings;
CREATE TRIGGER trg_listings_price_audit
AFTER UPDATE OF price_per_night, status ON listings
FOR EACH ROW
WHEN (OLD.price_per_night IS DISTINCT FROM NEW.price_per_night OR OLD.status IS DISTINCT FROM NEW.status)
EXECUTE FUNCTION fn_audit_row_change();

-- T2. Avtomatik bildiriş TRIGGER-i: rezervasiya təsdiqlənəndə və ya rədd
-- ediləndə qonağa bildiriş göndərilir; təsdiqdə ödəniş müddəti (BR-15,
-- 24 saat) avtomatik təyin olunur (BEFORE UPDATE → NEW dəyişdirilir).
CREATE OR REPLACE FUNCTION fn_booking_status_notify()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = kendim, public
AS $$
BEGIN
    IF NEW.status = 'confirmed' AND OLD.status = 'pending' THEN
        NEW.payment_deadline := now() + INTERVAL '24 hours';
        INSERT INTO notifications (user_id, booking_id, type, channel, title, body)
        VALUES (NEW.guest_id, NEW.id, 'booking_confirmed', 'in_app', 'Sorğu təsdiqləndi',
                format('Rezervasiya #%s təsdiqləndi. Ödəniş müddəti: %s', NEW.id,
                       to_char(NEW.payment_deadline, 'DD.MM.YYYY HH24:MI')));
    ELSIF NEW.status = 'rejected' AND OLD.status = 'pending' THEN
        INSERT INTO notifications (user_id, booking_id, type, channel, title, body)
        VALUES (NEW.guest_id, NEW.id, 'booking_rejected', 'in_app', 'Sorğu rədd edildi',
                format('Rezervasiya #%s ev sahibi tərəfindən rədd edildi.', NEW.id));
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_booking_status_notify ON bookings;
CREATE TRIGGER trg_booking_status_notify
BEFORE UPDATE OF status ON bookings
FOR EACH ROW
EXECUTE FUNCTION fn_booking_status_notify();

-- Trigger-lərin nümayişi:
-- (a) Ev sahibi Kamran (id=4) yeni sorğunu (#22) təsdiqləyir
SET kendim.current_user_id = '4';
UPDATE bookings SET status = 'confirmed' WHERE id = 22;
-- (b) Lalə (id=5) Çay bağı evinin qiymətini 55 → 60 AZN edir
SET kendim.current_user_id = '5';
UPDATE listings SET price_per_night = 60.00 WHERE id = 7;
RESET kendim.current_user_id;

SELECT id, actor_id, action, entity_id, details -> 'changes' AS changes
FROM audit_logs ORDER BY id DESC LIMIT 2;
SELECT id, status, payment_deadline IS NOT NULL AS odenis_muddeti_teyin_olunub FROM bookings WHERE id = 22;
SELECT user_id, booking_id, type, title FROM notifications ORDER BY id DESC LIMIT 1;


-- #####################################################################
-- 5. TRANZAKSİYA İDARƏETMƏSİ (ACID)
-- #####################################################################

-- Ssenari A — UĞURLU: Leyla (id=11) təsdiqlənmiş #11 rezervasiyanı ödəyir.
-- Bir məntiqi blok: ödəniş yaradılır (pul platformada saxlanılır, BR-16),
-- rezervasiya 'paid' olur, qonağa bildiriş gedir. SAVEPOINT-dən sonra
-- səhvən ev sahibinə vaxtından əvvəl köçürmə cəhdi edilir — trigger
-- (BR-16) bunu bloklayır və yalnız həmin addım geri qaytarılır.

-- Əvvəlki vəziyyət:
SELECT b.id, b.status, p.id AS payment_id FROM bookings b LEFT JOIN payments p ON p.booking_id = b.id WHERE b.id = 11;

BEGIN;
    INSERT INTO payments (booking_id, commission_setting_id, amount, commission_amount, status)
    SELECT b.id, cs.id,
           (b.check_out - b.check_in) * b.price_per_night,
           ROUND((b.check_out - b.check_in) * b.price_per_night * cs.rate_percent / 100, 2),
           'held'
    FROM bookings b
    CROSS JOIN LATERAL (SELECT id, rate_percent FROM commission_settings
                        WHERE effective_from <= now() ORDER BY effective_from DESC LIMIT 1) cs
    WHERE b.id = 11;

    UPDATE bookings SET status = 'paid' WHERE id = 11;

    INSERT INTO notifications (user_id, booking_id, type, channel, title, body)
    VALUES (11, 11, 'payment_received', 'sms', 'Ödəniş qəbul olundu', 'Rezervasiya #11 üçün ödəniş qəbul olundu.');

    SAVEPOINT after_payment;

    -- GÖZLƏNİLƏN XƏTA: ödəniş hələ 'held' statusundadır, köçürmə olmaz (BR-16)
    INSERT INTO payouts (payment_id, payout_account_id, amount)
    SELECT p.id, 2, p.amount - p.commission_amount FROM payments p WHERE p.booking_id = 11;

    ROLLBACK TO SAVEPOINT after_payment;   -- yalnız uğursuz köçürmə geri qaytarılır
COMMIT;

-- Sonrakı vəziyyət: ödəniş var, status 'paid', köçürmə yoxdur
SELECT b.id, b.status, p.amount, p.commission_amount, p.status AS payment_status,
       (SELECT COUNT(*) FROM payouts po WHERE po.payment_id = p.id) AS payout_count
FROM bookings b JOIN payments p ON p.booking_id = b.id WHERE b.id = 11;

-- Ssenari B — UĞURSUZ (Atomicity): #22 rezervasiyanın ödənişi zamanı
-- səhv komissiya məbləği (komissiya > ödəniş) daxil olunur. CHECK
-- (chk_payments_total) xəta verir, tranzaksiya pozulur və ROLLBACK bütün
-- addımları — artıq icra olunmuş UPDATE də daxil olmaqla — ləğv edir.

-- Əvvəlki vəziyyət:
SELECT id, status FROM bookings WHERE id = 22;
SELECT COUNT(*) AS payments_before FROM payments;

BEGIN;
    UPDATE bookings SET status = 'paid' WHERE id = 22;           -- uğurla icra olunur
    SELECT id, status FROM bookings WHERE id = 22;               -- tranzaksiya daxilində 'paid' görünür
    -- GÖZLƏNİLƏN XƏTA: komissiya (999) ödənişdən (270) böyükdür
    INSERT INTO payments (booking_id, commission_setting_id, amount, commission_amount)
    VALUES (22, 3, 270.00, 999.00);
ROLLBACK;

-- Sonrakı vəziyyət: baza əvvəlki sabit vəziyyətdədir
SELECT id, status FROM bookings WHERE id = 22;                    -- yenə 'confirmed'
SELECT COUNT(*) AS payments_after FROM payments;                  -- say dəyişməyib

-- BONUS: MATERIALIZED VIEW-un yenilənməsi
-- Ssenari A-da #11 rezervasiya ödənildi ('paid'), amma materialized view
-- köhnə nəticəni saxlayır. REFRESH ... CONCURRENTLY onu yeniləyir və bu
-- müddətdə view-u oxuyanları bloklamır (unikal index sayəsində).
SELECT listing_id, title, month, bookings, revenue
FROM mv_monthly_listing_stats WHERE month = DATE '2027-01-01';   -- yenilənmədən əvvəl: boş
REFRESH MATERIALIZED VIEW CONCURRENTLY mv_monthly_listing_stats;
SELECT listing_id, title, month, bookings, revenue
FROM mv_monthly_listing_stats WHERE month = DATE '2027-01-01';   -- yenilənmədən sonra: #11 görünür


-- #####################################################################
-- 6. İNDEKSLƏŞDİRMƏ VƏ EXPLAIN ANALYZE
-- #####################################################################
-- Ssenari: admin panelində "bu obyektin tarixçəsi" düyməsi audit_logs
-- cədvəlində entity_type + entity_id üzrə axtarış edir. Real platformada
-- audit jurnalı ən sürətlə böyüyən cədvəldir. Fərqi görmək üçün
-- 200 000 test sətri generasiya edirik (sonda silinir).

SELECT setseed(0.42);
INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details, created_at)
SELECT NULL,
       'load_test',
       (ARRAY['booking', 'listing', 'payment', 'user'])[1 + floor(random() * 4)::int],
       1 + floor(random() * 20000)::int,
       jsonb_build_object('seq', g),
       TIMESTAMPTZ '2026-01-01 00:00+04' + random() * INTERVAL '340 days'
FROM generate_series(1, 200000) AS g;
ANALYZE audit_logs;

SELECT COUNT(*) AS audit_rows FROM audit_logs;

-- 6.1 İNDEKSDƏN ƏVVƏL: Seq Scan — bütün 200 000+ sətir oxunur
-- Sorğu: #22 rezervasiyasının bütün tarixçəsi
EXPLAIN ANALYZE
SELECT id, action, created_at
FROM audit_logs
WHERE entity_type = 'booking' AND entity_id = 22
ORDER BY created_at DESC;

-- 6.2 İndeksin yaradılması (WHERE-dəki iki sütun + ORDER BY sütunu)
CREATE INDEX ix_audit_logs_entity ON audit_logs (entity_type, entity_id, created_at DESC);
ANALYZE audit_logs;

-- 6.3 İNDEKSDƏN SONRA: Index Scan — yalnız lazım olan bir neçə sətir
EXPLAIN ANALYZE
SELECT id, action, created_at
FROM audit_logs
WHERE entity_type = 'booking' AND entity_id = 22
ORDER BY created_at DESC;

-- 6.4 İndeksin ölçüsü
SELECT pg_size_pretty(pg_relation_size('ix_audit_logs_entity')) AS index_size,
       pg_size_pretty(pg_relation_size('audit_logs'))           AS table_size;

-- Test sətirlərini silirik (index qalır)
DELETE FROM audit_logs WHERE action = 'load_test';
ANALYZE audit_logs;


-- #####################################################################
-- 7. TƏHLÜKƏSİZLİK: ROLLAR VƏ GİRİŞ HÜQUQLARI (Least Privilege)
-- #####################################################################
-- kendim_report_viewer — yalnız hesabat VIEW-larını oxuyur (analitik, menecer)
-- kendim_app_user      — veb tətbiqin backend-i: məhdud CRUD, DELETE yoxdur,
--                        maliyyə və audit cədvəllərinə birbaşa giriş yoxdur
-- report_user / app_backend — bu rollara üzv olan LOGIN istifadəçiləri

-- Əvvəlki icradan qalan rolları təmizləyirik
DO $$
DECLARE r TEXT;
BEGIN
    FOREACH r IN ARRAY ARRAY['report_user', 'app_backend', 'kendim_report_viewer', 'kendim_app_user'] LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
            EXECUTE format('DROP OWNED BY %I', r);
            EXECUTE format('DROP ROLE %I', r);
        END IF;
    END LOOP;
END $$;

-- Qrup rolları (NOLOGIN) və LOGIN istifadəçiləri
CREATE ROLE kendim_report_viewer NOLOGIN;
CREATE ROLE kendim_app_user      NOLOGIN;
-- Qeyd: demo şifrələri yalnız lokal test üçündür; real mühitdə dəyişdirilməlidir.
CREATE USER report_user PASSWORD 'report_demo_2026' IN ROLE kendim_report_viewer;
CREATE USER app_backend PASSWORD 'app_demo_2026'    IN ROLE kendim_app_user;

-- Əsas qayda: heç kimə susmaya görə hüquq verilmir
REVOKE ALL ON SCHEMA kendim FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA kendim FROM PUBLIC;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;

-- report_viewer: yalnız VIEW-lar (cədvəllərə birbaşa giriş yoxdur)
GRANT USAGE ON SCHEMA kendim TO kendim_report_viewer;
GRANT SELECT ON vw_region_performance, vw_public_listings, vw_public_user_directory,
                mv_monthly_listing_stats, v_listing_summary
      TO kendim_report_viewer;

-- app_user: kataloq cədvəllərini oxuyur, istifadəçi əməliyyatlarını yazır
GRANT USAGE ON SCHEMA kendim TO kendim_app_user;
GRANT SELECT ON regions, villages, village_highlights, village_photos, amenities,
                listings, listing_photos, listing_amenities, listing_nearby_places,
                availability_blocks, commission_settings,
                v_listing_summary, vw_public_listings, vw_public_user_directory
      TO kendim_app_user;
GRANT SELECT, INSERT, UPDATE ON bookings, favorites, conversations, messages, reviews
      TO kendim_app_user;
GRANT SELECT, UPDATE (is_read) ON notifications TO kendim_app_user;
-- users cədvəlində sütun səviyyəsində hüquq: password_hash, email, telefon GÖRÜNMÜR
GRANT SELECT (id, first_name, last_name, role, status, email_verified_at, phone_verified_at)
      ON users TO kendim_app_user;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA kendim TO kendim_app_user;
GRANT EXECUTE ON PROCEDURE sp_create_booking(BIGINT, BIGINT, DATE, DATE, SMALLINT, BIGINT) TO kendim_app_user;
GRANT EXECUTE ON FUNCTION fn_calculate_booking_price(BIGINT, DATE, DATE) TO kendim_app_user;
-- Favoritlərdən çıxarma tətbiqin əsas funksiyasıdır — yalnız bu cədvəldə DELETE
GRANT DELETE ON favorites TO kendim_app_user;

-- REVOKE nümunəsi: tətbiq rəyləri yalnız yaza bilər, sonradan dəyişə bilməz
REVOKE UPDATE ON reviews FROM kendim_app_user;

-- Hüquq matrisi (sistem kataloqundan)
SELECT t.tbl AS obyekt,
       has_table_privilege('kendim_report_viewer', 'kendim.' || t.tbl, 'SELECT') AS report_select,
       has_table_privilege('kendim_app_user', 'kendim.' || t.tbl, 'SELECT')      AS app_select,
       has_table_privilege('kendim_app_user', 'kendim.' || t.tbl, 'INSERT')      AS app_insert,
       has_table_privilege('kendim_app_user', 'kendim.' || t.tbl, 'UPDATE')      AS app_update,
       has_table_privilege('kendim_app_user', 'kendim.' || t.tbl, 'DELETE')      AS app_delete
FROM (VALUES ('vw_region_performance'), ('vw_public_listings'), ('listings'), ('bookings'),
             ('favorites'), ('reviews'), ('payments'), ('payout_accounts'), ('audit_logs')) AS t(tbl);

-- 7.1 report_user kimi test
SET ROLE report_user;
SELECT current_user;
SELECT region, active_listings, turnover FROM vw_region_performance ORDER BY turnover DESC LIMIT 3;  -- icazə var
SELECT id, email FROM users LIMIT 1;                         -- GÖZLƏNİLƏN XƏTA: permission denied
UPDATE listings SET price_per_night = 1 WHERE id = 1;        -- GÖZLƏNİLƏN XƏTA: permission denied
RESET ROLE;

-- 7.2 app_backend kimi test
SET ROLE app_backend;
SELECT current_user;
SELECT id, first_name, status FROM users WHERE id = 7;       -- icazə var (icazəli sütunlar)
INSERT INTO favorites (user_id, listing_id) VALUES (8, 10);  -- icazə var
SELECT password_hash FROM users WHERE id = 7;                -- GÖZLƏNİLƏN XƏTA: sütun gizlidir
SELECT * FROM payout_accounts;                               -- GÖZLƏNİLƏN XƏTA: maliyyə cədvəli
DELETE FROM bookings WHERE id = 15;                          -- GÖZLƏNİLƏN XƏTA: DELETE hüququ yoxdur
UPDATE reviews SET rating = 5 WHERE id = 8;                  -- GÖZLƏNİLƏN XƏTA: REVOKE edilib
INSERT INTO audit_logs (action, entity_type, entity_id) VALUES ('fake', 'user', 1);  -- GÖZLƏNİLƏN XƏTA
RESET ROLE;


-- #####################################################################
-- 8. BONUS: ROW-LEVEL SECURITY (RLS)
-- #####################################################################
-- Tətbiq hər sorğudan əvvəl daxil olmuş istifadəçinin id-sini sessiya
-- parametrinə yazır:  SET kendim.current_user_id = '<id>';
-- Siyasət: istifadəçi yalnız öz rezervasiyalarını (qonaq kimi) və öz
-- elanlarına gələn rezervasiyaları (ev sahibi kimi) görür; yeni
-- rezervasiyanı yalnız öz adına yarada bilər.

ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS pol_bookings_select ON bookings;
CREATE POLICY pol_bookings_select ON bookings
    FOR SELECT TO kendim_app_user
    USING (
        guest_id = NULLIF(current_setting('kendim.current_user_id', true), '')::BIGINT
        OR listing_id IN (SELECT id FROM listings
                          WHERE owner_id = NULLIF(current_setting('kendim.current_user_id', true), '')::BIGINT)
    );

DROP POLICY IF EXISTS pol_bookings_insert ON bookings;
CREATE POLICY pol_bookings_insert ON bookings
    FOR INSERT TO kendim_app_user
    WITH CHECK (guest_id = NULLIF(current_setting('kendim.current_user_id', true), '')::BIGINT);

DROP POLICY IF EXISTS pol_bookings_update ON bookings;
CREATE POLICY pol_bookings_update ON bookings
    FOR UPDATE TO kendim_app_user
    USING (listing_id IN (SELECT id FROM listings
                          WHERE owner_id = NULLIF(current_setting('kendim.current_user_id', true), '')::BIGINT));

-- Nümayiş: eyni sorğu, fərqli istifadəçi → fərqli nəticə
SET ROLE app_backend;
SET kendim.current_user_id = '7';          -- Aynur (səyahətçi)
SELECT id, listing_id, guest_id, status FROM bookings ORDER BY id;
SET kendim.current_user_id = '6';          -- Tural (ev sahibi: elan 8 və 10)
SELECT id, listing_id, guest_id, status FROM bookings ORDER BY id;
-- GÖZLƏNİLƏN XƏTA: Tural başqasının (id=7) adına rezervasiya yarada bilməz
INSERT INTO bookings (listing_id, guest_id, check_in, check_out, guests_count, price_per_night)
VALUES (1, 7, '2027-04-01', '2027-04-03', 2, 80.00);
RESET kendim.current_user_id;
RESET ROLE;

-- Admin (postgres, cədvəlin sahibi) RLS-dən təsirlənmir:
SELECT COUNT(*) AS admin_gorur FROM bookings;
