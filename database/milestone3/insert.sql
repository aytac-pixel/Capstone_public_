-- =====================================================================
-- Kəndim — test məlumatları (Milestone 3)
-- İcra: psql -U postgres -d kendim -f insert.sql
-- Bütün INSERT-lər bir tranzaksiyadadır: xəta olsa, yarımçıq məlumat qalmır.
-- =====================================================================
SET search_path TO kendim, public;
SET timezone TO 'Asia/Baku';

BEGIN;

-- 1. users (13): 1 admin, 5 ev sahibi, 6 səyahətçi, 1 bloklanmış.
--    3 nömrəli istifadəçi həm ev sahibi, həm səyahətçidir (BR-02).
INSERT INTO users (first_name, last_name, email, phone, password_hash, role, status,
                   email_verified_at, phone_verified_at, consent_accepted_at, created_at) VALUES
('Elvin',  'Mahmudov',  'admin@kendim.az',          '+994501112233', '$2b$12$adminhashadminhashadminhash', 'admin', 'active', '2026-01-05 10:00+04', '2026-01-05 10:05+04', '2026-01-05 09:55+04', '2026-01-05 09:55+04'),
('Rauf',   'Həsənov',   'rauf.hasanov@mail.az',     '+994502223344', '$2b$12$raufhashraufhashraufhash000', 'user',  'active', '2026-02-01 12:00+04', '2026-02-01 12:10+04', '2026-02-01 11:50+04', '2026-02-01 11:50+04'),
('Səbinə', 'Quliyeva',  'sabina.quliyeva@mail.az',  '+994503334455', '$2b$12$sabinahashsabinahashsabin0', 'user',  'active', '2026-02-03 09:00+04', NULL,                  '2026-02-03 08:55+04', '2026-02-03 08:55+04'),
('Kamran', 'Əliyev',    'kamran.aliyev@mail.az',    '+994554445566', '$2b$12$kamranhashkamranhashkamra0', 'user',  'active', NULL,                  '2026-02-10 15:00+04', '2026-02-10 14:58+04', '2026-02-10 14:58+04'),
('Lalə',   'Məmmədova', 'lala.mammadova@mail.az',   '+994555556677', '$2b$12$lalahashlalahashlalahash000', 'user',  'active', '2026-03-01 10:00+04', '2026-03-01 10:02+04', '2026-03-01 09:59+04', '2026-03-01 09:59+04'),
('Tural',  'Nəsirov',   'tural.nasirov@mail.az',    '+994706667788', '$2b$12$turalhashturalhashturalhas0', 'user',  'active', '2026-03-12 18:00+04', NULL,                  '2026-03-12 17:58+04', '2026-03-12 17:58+04'),
('Aynur',  'Rzayeva',   'aynur.rzayeva@gmail.com',  '+994707778899', '$2b$12$aynurhashaynurhashaynurhas0', 'user',  'active', '2026-04-02 20:00+04', NULL,                  '2026-04-02 19:59+04', '2026-04-02 19:59+04'),
('Murad',  'Kərimov',   'murad.kerimov@gmail.com',  '+994508889900', '$2b$12$muradhashmuradhashmuradhas0', 'user',  'active', '2026-04-10 11:00+04', '2026-04-10 11:01+04', '2026-04-10 10:58+04', '2026-04-10 10:58+04'),
('Günay',  'İsmayılova','gunay.ismayilova@mail.ru', '+994519990011', '$2b$12$gunayhashgunayhashgunayhas0', 'user',  'active', '2026-04-18 13:00+04', NULL,                  '2026-04-18 12:57+04', '2026-04-18 12:57+04'),
('Orxan',  'Babayev',   'orxan.babayev@gmail.com',  '+994771234567', '$2b$12$orxanhashorxanhashorxanhas0', 'user',  'active', NULL,                  '2026-05-02 09:30+04', '2026-05-02 09:28+04', '2026-05-02 09:28+04'),
('Leyla',  'Hüseynova', 'leyla.huseynova@mail.az',  '+994502345678', '$2b$12$leylahashleylahashleylahas0', 'user',  'active', '2026-05-20 16:00+04', NULL,                  '2026-05-20 15:58+04', '2026-05-20 15:58+04'),
('Fərid',  'Cəfərov',   'farid.jafarov@gmail.com',  '+994553456789', '$2b$12$faridhashfaridhashfaridhas0', 'user',  'active', '2026-06-01 08:00+04', '2026-06-01 08:01+04', '2026-06-01 07:59+04', '2026-06-01 07:59+04'),
('Samir',  'Vəliyev',   'samir.valiyev@mail.az',    '+994704567890', '$2b$12$samirhashsamirhashsamirhas0', 'user',  'blocked','2026-06-15 12:00+04', NULL,                  '2026-06-15 11:58+04', '2026-06-15 11:58+04');

-- 2. regions (10)
INSERT INTO regions (name) VALUES
('Quba'), ('Qusar'), ('İsmayıllı'), ('Şəki'), ('Lənkəran'),
('Zaqatala'), ('Qəbələ'), ('Lerik'), ('Qax'), ('Şuşa');

-- 3. amenities (10)
INSERT INTO amenities (name) VALUES
('Wi-Fi'), ('Mətbəx'), ('Parkinq'), ('Manqal'), ('Hovuz'),
('Kamin'), ('Kondisioner'), ('Paltaryuyan'), ('Uşaq meydançası'), ('Bağ');

-- 4. villages (11) — hər rayonda ən azı 1 kənd
INSERT INTO villages (region_id, name, description, how_to_get) VALUES
(1,  'Xınalıq', 'Dəniz səviyyəsindən 2350 m hündürlükdə qədim dağ kəndi.', 'Quba şəhərindən 55 km, dağ yolu ilə.'),
(1,  'Qrız',    'Daş evləri və yaylaları ilə tanınan dağ kəndi.',          'Qubadan Xınalıq yolu ilə, sonra 10 km.'),
(2,  'Laza',    'Şahdağın ətəyində şəlalələr kəndi.',                      'Qusardan 35 km.'),
(3,  'Lahıc',   'Misgərlik sənəti ilə məşhur tarixi kənd.',                'İsmayıllıdan 20 km cənub-qərbə.'),
(4,  'Kiş',     'Qədim alban məbədi olan meşəli kənd.',                    'Şəki şəhərindən 5 km şimala.'),
(5,  'Haftoni', 'Çay plantasiyaları və subtropik bağlar.',                 'Lənkərandan 12 km.'),
(6,  'Car',     'Qoz və fındıq bağları ilə əhatələnmiş kənd.',             'Zaqatala şəhərindən 8 km.'),
(7,  'Nic',     'Udin icmasının yaşadığı tarixi kənd.',                    'Qəbələdən 20 km cənuba.'),
(8,  'Zuvand',  'Talış dağlarında yüksək dağ kəndi.',                      'Lerikdən 40 km.'),
(9,  'İlisu',   'Qala qalıqları və dağ çayı olan kənd.',                   'Qax şəhərindən 15 km.'),
(10, 'Daşaltı', 'Qayalar arasında yerləşən mənzərəli kənd.',               'Şuşadan 6 km.');

-- 5. village_highlights (14)
INSERT INTO village_highlights (village_id, type, name, description) VALUES
(1,  'attraction', 'Xınalıq Etnoqrafiya Muzeyi', 'Kəndin tarixi və məişət əşyaları.'),
(1,  'food',       'Xınalıq pendiri',            'Yerli qoyun pendiri.'),
(2,  'attraction', 'Qrız yaylası',               'Yay otlaqları və mənzərə.'),
(3,  'attraction', 'Laza şəlaləsi',              '30 m hündürlükdə şəlalə.'),
(4,  'attraction', 'Misgərlər küçəsi',           'Mis qab ustaxanaları.'),
(4,  'food',       'Lahıc kətəsi',               'Ənənəvi xəmir yeməyi.'),
(5,  'attraction', 'Kiş alban məbədi',           'Qafqaz Albaniyası dövrünə aid məbəd.'),
(5,  'food',       'Şəki pitisi',                'Saxsı qabda bişirilən şorba.'),
(6,  'attraction', 'Çay plantasiyası turu',      'Çay yığımı və dequstasiya.'),
(6,  'food',       'Ləvəngi',                    'Qoz və alça ilə doldurulmuş toyuq.'),
(7,  'food',       'Car qozu',                   'Yerli qoz bağları.'),
(8,  'attraction', 'Nic Çotari kilsəsi',         'Udin kilsəsi.'),
(9,  'attraction', 'Zuvand dağ yaylası',         'Talış dağlarının mənzərəsi.'),
(10, 'attraction', 'Sumuq qala',                 'İlisu yaxınlığında orta əsr qalası.');

-- 6. village_photos (11)
INSERT INTO village_photos (village_id, url, sort_order)
SELECT id, 'https://cdn.kendim.az/villages/' || id || '/1.jpg', 1 FROM villages ORDER BY id;

-- 7. commission_settings (3): 12% → 10% → 8%
INSERT INTO commission_settings (rate_percent, effective_from, created_by, created_at) VALUES
(12.00, '2025-01-01 00:00+04', 1, '2025-01-01 00:00+04'),
(10.00, '2026-01-01 00:00+04', 1, '2025-12-20 10:00+04'),
( 8.00, '2026-12-01 00:00+04', 1, '2026-11-25 10:00+04');

-- 8. payout_accounts (6): 5 aktiv + 1 deaktiv
INSERT INTO payout_accounts (user_id, account_holder, account_number, is_active) VALUES
(2, 'Rauf Həsənov',     'AZ21NABZ00000000137010001944', false),
(2, 'Rauf Həsənov',     'AZ77AIIB40060019440012345678', true),
(3, 'Səbinə Quliyeva',  'AZ35PAHA40060AZNHCA200123456', true),
(4, 'Kamran Əliyev',    'AZ96KAPI00000000000001234567', true),
(5, 'Lalə Məmmədova',   'AZ12RZBA00000000000098765432', true),
(6, 'Tural Nəsirov',    'AZ44UBAZ04001234567891234567', true);

-- 9. verification_tokens (10)
INSERT INTO verification_tokens (user_id, purpose, token_hash, expires_at, used_at, created_at) VALUES
(2,  'email_verify',   'tok_a1', '2026-02-02 12:00+04', '2026-02-01 12:00+04', '2026-02-01 11:50+04'),
(3,  'email_verify',   'tok_a2', '2026-02-04 09:00+04', '2026-02-03 09:00+04', '2026-02-03 08:55+04'),
(4,  'phone_verify',   'tok_a3', '2026-02-10 15:10+04', '2026-02-10 15:00+04', '2026-02-10 14:58+04'),
(5,  'email_verify',   'tok_a4', '2026-03-02 10:00+04', '2026-03-01 10:00+04', '2026-03-01 09:59+04'),
(7,  'email_verify',   'tok_a5', '2026-04-03 20:00+04', '2026-04-02 20:00+04', '2026-04-02 19:59+04'),
(8,  'phone_verify',   'tok_a6', '2026-04-10 11:10+04', '2026-04-10 11:01+04', '2026-04-10 10:58+04'),
(10, 'phone_verify',   'tok_a7', '2026-05-02 09:40+04', '2026-05-02 09:30+04', '2026-05-02 09:28+04'),
(11, 'password_reset', 'tok_a8', '2026-09-01 13:00+04', NULL,                  '2026-09-01 12:00+04'),
(9,  'password_reset', 'tok_a9', '2026-10-05 18:00+04', '2026-10-05 17:20+04', '2026-10-05 17:00+04'),
(13, 'phone_verify',   'tok_b0', '2026-06-15 12:10+04', NULL,                  '2026-06-15 12:00+04');

-- 10. listings (12) — 5 ev sahibi, 11 kənd
INSERT INTO listings (owner_id, village_id, title, description, price_per_night, max_guests, rooms,
                      utilities_included, guide_service, address, latitude, longitude, view_count, created_at) VALUES
(2, 1,  'Xınalıqda dağ evi',  'Dağ mənzərəli 3 otaqlı ev.',          80.00, 6, 3, true,  true,  'Xınalıq kəndi, 12',       41.180200, 48.125600, 540, '2026-02-05 10:00+04'),
(2, 2,  'Qrızda daş ev',      'Ənənəvi daş ev, kamin.',              60.00, 4, 2, true,  false, 'Qrız kəndi, 3',           41.210300, 48.201100, 210, '2026-02-06 10:00+04'),
(3, 4,  'Lahıcda bağ evi',    'Meyvə bağı içində ev.',               60.00, 5, 2, false, true,  'Lahıc, Ağa Ələsgər küç. 7', 40.849500, 48.389800, 380, '2026-02-10 10:00+04'),
(3, 4,  'Misgər evi',         'Misgər ustaxanasının yanında ev.',    70.00, 4, 2, true,  false, 'Lahıc, Misgərlər küç. 2',  40.850100, 48.391200, 190, '2026-02-12 10:00+04'),
(4, 5,  'Kişdə meşə evi',     'Meşənin kənarında taxta ev.',         90.00, 6, 3, true,  true,  'Kiş kəndi, 45',           41.243600, 47.190400, 610, '2026-02-15 10:00+04'),
(2, 3,  'Laza şəlalə evi',    'Şəlaləyə 500 m, hovuzlu ev.',        100.00, 8, 4, true,  true,  'Laza kəndi, 1',           41.164400, 48.130800, 720, '2026-02-20 10:00+04'),
(5, 6,  'Çay bağı evi',       'Çay plantasiyasının içində.',         55.00, 3, 1, false, false, 'Haftoni kəndi, 9',        38.711200, 48.808700, 150, '2026-03-05 10:00+04'),
(6, 7,  'Car qoz bağı evi',   'Qoz bağında geniş həyət.',            75.00, 5, 2, true,  false, 'Car kəndi, 21',           41.687500, 46.665100, 260, '2026-03-15 10:00+04'),
(4, 8,  'Nicdə bağ evi',      'Udin kəndində sakit ev.',             75.00, 6, 3, false, true,  'Nic kəndi, 5',            40.936000, 47.663500, 140, '2026-03-20 10:00+04'),
(6, 10, 'İlisu qala evi',     'Dağ çayının sahilində böyük ev.',     95.00, 8, 4, true,  true,  'İlisu kəndi, 17',         41.457300, 46.951400, 430, '2026-03-25 10:00+04'),
(5, 9,  'Lerikdə dağ evi',    'Talış dağlarında kiçik ev.',          45.00, 4, 2, false, false, 'Zuvand kəndi, 2',         38.669400, 48.343800,  95, '2026-04-01 10:00+04'),
(3, 11, 'Daşaltı qaya evi',   'Qaya mənzərəli daş ev.',              85.00, 6, 3, true,  true,  'Daşaltı kəndi, 4',        39.737800, 46.761200, 300, '2026-04-10 10:00+04');

-- 11. listing_photos (17) — hər elanın ən azı 1 şəkli
INSERT INTO listing_photos (listing_id, url, sort_order)
SELECT id, 'https://cdn.kendim.az/listings/' || id || '/1.jpg', 1 FROM listings ORDER BY id;
INSERT INTO listing_photos (listing_id, url, sort_order) VALUES
(1, 'https://cdn.kendim.az/listings/1/2.jpg', 2),
(1, 'https://cdn.kendim.az/listings/1/3.jpg', 3),
(5, 'https://cdn.kendim.az/listings/5/2.jpg', 2),
(6, 'https://cdn.kendim.az/listings/6/2.jpg', 2),
(10,'https://cdn.kendim.az/listings/10/2.jpg', 2);

-- 12. listing_nearby_places (10)
INSERT INTO listing_nearby_places (listing_id, place_type, name, distance_km) VALUES
(1,  'mountain', 'Şahdağ',              12.00),
(2,  'river',    'Qudyalçay',            2.50),
(3,  'river',    'Girdimançay',          0.80),
(5,  'forest',   'Kiş meşəsi',           0.30),
(6,  'waterfall','Laza şəlaləsi',        0.50),
(7,  'lake',     'Xanbulan gölü',        9.00),
(8,  'forest',   'Car qoz meşəsi',       0.20),
(9,  'lake',     'Nohur gölü',           6.00),
(10, 'river',    'Kürmükçay',            0.10),
(11, 'mountain', 'Kömürgöy dağı',        5.00);

-- 13. listing_amenities (26)
INSERT INTO listing_amenities (listing_id, amenity_id) VALUES
(1,1),(1,2),(1,6),
(2,2),(2,6),
(3,1),(3,2),(3,10),
(4,1),(4,2),
(5,1),(5,4),(5,3),
(6,1),(6,2),(6,3),(6,4),(6,5),
(7,10),
(8,3),(8,4),
(9,2),(9,9),
(10,1),(10,5),
(12,6);

-- 14. availability_blocks (10) — ev sahibinin bağladığı tarixlər
INSERT INTO availability_blocks (listing_id, start_date, end_date, reason) VALUES
(1,  '2027-03-01', '2027-03-10', 'Təmir'),
(2,  '2027-01-20', '2027-01-25', 'Ailə istifadəsi'),
(3,  '2027-04-01', '2027-04-05', 'Bayram'),
(4,  '2027-01-05', '2027-01-08', 'Şəxsi'),
(5,  '2027-02-10', '2027-02-14', 'Təmir'),
(6,  '2027-05-01', '2027-05-10', 'Mövsüm hazırlığı'),
(7,  '2027-01-15', '2027-01-18', 'Çay yığımı'),
(8,  '2027-06-01', '2027-06-05', 'Şəxsi'),
(9,  '2027-02-20', '2027-02-23', 'Ailə istifadəsi'),
(10, '2027-03-15', '2027-03-20', 'Təmir');

-- 15. bookings (21) — 10 statusun hamısı
INSERT INTO bookings (listing_id, guest_id, check_in, check_out, guests_count, price_per_night, status,
                      response_deadline, payment_deadline, cancelled_by, cancel_reason, created_at) VALUES
(1,  7,  '2026-09-05', '2026-09-09', 2, 80.00,  'paid_out',    '2026-08-02 10:00+04', '2026-08-03 10:00+04', NULL, NULL, '2026-08-01 10:00+04'),
(5,  8,  '2026-07-10', '2026-07-13', 4, 90.00,  'paid_out',    '2026-06-21 10:00+04', '2026-06-22 10:00+04', NULL, NULL, '2026-06-20 10:00+04'),
(3,  9,  '2026-10-02', '2026-10-04', 2, 60.00,  'completed',   '2026-09-16 10:00+04', '2026-09-17 10:00+04', NULL, NULL, '2026-09-15 10:00+04'),
(6,  10, '2026-08-01', '2026-08-04', 6, 100.00, 'paid_out',    '2026-07-02 10:00+04', '2026-07-03 10:00+04', NULL, NULL, '2026-07-01 10:00+04'),
(7,  11, '2026-06-12', '2026-06-15', 2, 55.00,  'paid_out',    '2026-05-26 10:00+04', '2026-05-27 10:00+04', NULL, NULL, '2026-05-25 10:00+04'),
(7,  12, '2026-08-20', '2026-08-22', 3, 55.00,  'cancelled',   '2026-08-02 10:00+04', '2026-08-03 10:00+04', 'system', 'BR-15: ödəniş müddəti keçdi', '2026-08-01 10:00+04'),
(8,  7,  '2026-11-01', '2026-11-04', 4, 75.00,  'disputed',    '2026-10-11 10:00+04', '2026-10-12 10:00+04', NULL, NULL, '2026-10-10 10:00+04'),
(10, 3,  '2026-07-20', '2026-07-24', 5, 95.00,  'paid_out',    '2026-07-02 10:00+04', '2026-07-03 10:00+04', NULL, NULL, '2026-07-01 10:00+04'),
(2,  8,  '2026-05-01', '2026-05-03', 2, 60.00,  'paid_out',    '2026-04-16 10:00+04', '2026-04-17 10:00+04', NULL, NULL, '2026-04-15 10:00+04'),
(9,  9,  '2026-09-12', '2026-09-15', 4, 75.00,  'completed',   '2026-08-26 10:00+04', '2026-08-27 10:00+04', NULL, NULL, '2026-08-25 10:00+04'),
(1,  11, '2027-01-10', '2027-01-13', 3, 80.00,  'confirmed',   '2026-12-11 10:00+04', '2026-12-20 10:00+04', NULL, NULL, '2026-12-10 10:00+04'),
(4,  12, '2026-10-15', '2026-10-18', 2, 70.00,  'completed',   '2026-09-21 10:00+04', '2026-09-22 10:00+04', NULL, NULL, '2026-09-20 10:00+04'),
(11, 10, '2026-11-05', '2026-11-07', 2, 45.00,  'completed',   '2026-10-21 10:00+04', '2026-10-22 10:00+04', NULL, NULL, '2026-10-20 10:00+04'),
(6,  12, '2026-10-10', '2026-10-12', 2, 100.00, 'refunded',    '2026-09-02 10:00+04', '2026-09-03 10:00+04', 'host', 'Ev sahibi təmir səbəbindən ləğv etdi', '2026-09-01 10:00+04'),
(3,  7,  '2027-02-01', '2027-02-03', 2, 60.00,  'pending',     '2026-12-18 12:00+04', NULL,                   NULL, NULL, '2026-12-17 12:00+04'),
(5,  11, '2026-12-01', '2026-12-03', 2, 90.00,  'rejected',    '2026-11-16 10:00+04', NULL,                   NULL, NULL, '2026-11-15 10:00+04'),
(9,  8,  '2026-12-27', '2026-12-30', 3, 75.00,  'paid',        '2026-12-04 10:00+04', '2026-12-05 10:00+04', NULL, NULL, '2026-12-03 10:00+04'),
(10, 9,  '2026-12-15', '2026-12-19', 5, 95.00,  'in_progress', '2026-12-02 10:00+04', '2026-12-03 10:00+04', NULL, NULL, '2026-12-01 10:00+04'),
(2,  10, '2026-11-20', '2026-11-22', 2, 60.00,  'cancelled',   '2026-11-02 10:00+04', '2026-11-03 10:00+04', 'guest', 'Planlar dəyişdi', '2026-11-01 10:00+04'),
(11, 12, '2026-08-10', '2026-08-12', 2, 45.00,  'paid_out',    '2026-07-21 10:00+04', '2026-07-22 10:00+04', NULL, NULL, '2026-07-20 10:00+04'),
(12, 7,  '2026-09-25', '2026-09-28', 3, 85.00,  'paid_out',    '2026-09-02 10:00+04', '2026-09-03 10:00+04', NULL, NULL, '2026-09-01 10:00+04');

-- 16. payments (16): held / released / refunded
INSERT INTO payments (booking_id, commission_setting_id, amount, commission_amount, refund_amount, status, paid_at) VALUES
(1,  2, 320.00, 32.00,  0,      'released', '2026-08-02 15:00+04'),
(2,  2, 270.00, 27.00,  0,      'released', '2026-06-21 15:00+04'),
(3,  2, 120.00, 12.00,  0,      'held',     '2026-09-16 15:00+04'),
(4,  2, 300.00, 30.00,  0,      'released', '2026-07-02 15:00+04'),
(5,  2, 165.00, 16.50,  0,      'released', '2026-05-26 15:00+04'),
(7,  2, 225.00, 22.50,  0,      'held',     '2026-10-11 15:00+04'),
(8,  2, 380.00, 38.00,  0,      'released', '2026-07-02 15:00+04'),
(9,  2, 120.00, 12.00,  0,      'released', '2026-04-16 15:00+04'),
(10, 2, 225.00, 22.50,  0,      'released', '2026-08-26 15:00+04'),
(12, 2, 210.00, 21.00,  0,      'released', '2026-09-21 15:00+04'),
(13, 2,  90.00,  9.00,  0,      'held',     '2026-10-21 15:00+04'),
(14, 2, 200.00,  0.00, 200.00,  'refunded', '2026-09-02 15:00+04'),
(17, 3, 225.00, 18.00,  0,      'held',     '2026-12-04 15:00+04'),
(18, 3, 380.00, 30.40,  0,      'held',     '2026-12-02 15:00+04'),
(20, 2,  90.00,  9.00,  0,      'released', '2026-07-21 15:00+04'),
(21, 2, 255.00, 25.50,  0,      'released', '2026-09-02 15:00+04');

-- 17. payouts (10): payout = amount − commission
INSERT INTO payouts (payment_id, payout_account_id, amount, status, paid_at) VALUES
(1,  2, 288.00, 'completed', '2026-09-11 12:00+04'),
(2,  4, 243.00, 'completed', '2026-07-15 12:00+04'),
(4,  2, 270.00, 'completed', '2026-08-06 12:00+04'),
(5,  5, 148.50, 'completed', '2026-06-17 12:00+04'),
(7,  6, 342.00, 'completed', '2026-07-26 12:00+04'),
(8,  2, 108.00, 'completed', '2026-05-05 12:00+04'),
(9,  4, 202.50, 'pending',   NULL),
(10, 3, 189.00, 'pending',   NULL),
(15, 5,  81.00, 'failed',    NULL),
(16, 3, 229.50, 'completed', '2026-09-30 12:00+04');

-- 18. reviews (12) — yalnız tamamlanmış rezervasiyalara; 1 gizlədilmiş
INSERT INTO reviews (booking_id, rating, comment, status, created_at) VALUES
(1,  5, 'Mənzərə möhtəşəm idi, ev çox təmiz.',           'visible', '2026-09-10 18:00+04'),
(2,  4, 'Meşə havası əla, yol bir az çətindir.',          'visible', '2026-07-14 18:00+04'),
(3,  4, 'Bağ çox gözəl, ev sahibi qonaqpərvər.',         'visible', '2026-10-05 18:00+04'),
(4,  5, 'Şəlaləyə yaxın, hovuz böyük plus.',             'visible', '2026-08-05 18:00+04'),
(5,  3, 'Ev kiçikdir, amma çay turu maraqlı idi.',        'visible', '2026-06-16 18:00+04'),
(8,  5, 'Çayın səsi ilə yatmaq əvəzsizdir.',              'visible', '2026-07-25 18:00+04'),
(9,  4, 'Daş ev isti və rahat idi.',                      'visible', '2026-05-04 18:00+04'),
(10, 2, 'İnternet yox idi, elanda yazılmamışdı.',         'visible', '2026-09-16 18:00+04'),
(12, 5, 'Misgər ustaxanasına baxmaq çox maraqlı idi.',    'visible', '2026-10-19 18:00+04'),
(13, 4, 'Sakit yer, dağ havası.',                         'visible', '2026-11-08 18:00+04'),
(20, 1, 'Təhqiramiz ifadələr (admin tərəfindən gizlədilib)', 'hidden', '2026-08-13 18:00+04'),
(21, 3, 'Mənzərə gözəl, amma isitmə zəif idi.',           'visible', '2026-09-29 18:00+04');

-- 19. favorites (10)
INSERT INTO favorites (user_id, listing_id, created_at) VALUES
(7, 1, '2026-07-20 10:00+04'), (7, 6, '2026-07-21 10:00+04'), (8, 5, '2026-06-01 10:00+04'),
(9, 3, '2026-09-01 10:00+04'), (9, 10,'2026-11-20 10:00+04'), (10, 6, '2026-06-25 10:00+04'),
(11, 1, '2026-12-01 10:00+04'), (11, 7,'2026-05-20 10:00+04'), (12, 4, '2026-09-10 10:00+04'),
(3, 10, '2026-06-28 10:00+04');

-- 20. conversations (10)
INSERT INTO conversations (listing_id, guest_id, created_at) VALUES
(1, 7,  '2026-07-30 10:00+04'), (5, 8,  '2026-06-19 10:00+04'), (3, 9,  '2026-09-14 10:00+04'),
(6, 10, '2026-06-30 10:00+04'), (7, 11, '2026-05-24 10:00+04'), (8, 7,  '2026-10-09 10:00+04'),
(10, 3, '2026-06-30 11:00+04'), (1, 11, '2026-12-09 10:00+04'), (4, 12, '2026-09-19 10:00+04'),
(12, 7, '2026-08-31 10:00+04');

-- 21. messages (20) — hər söhbətdə ≥ 1 mesaj; göndərən yalnız iştirakçı
INSERT INTO messages (conversation_id, sender_id, body, sent_at, read_at) VALUES
(1, 7,  'Salam, sentyabrın 5-i boşdur?',                 '2026-07-30 10:05+04', '2026-07-30 11:00+04'),
(1, 2,  'Salam, bəli, boşdur.',                           '2026-07-30 11:05+04', '2026-07-30 12:00+04'),
(2, 8,  'Uşaqla gəlmək olar?',                            '2026-06-19 10:05+04', '2026-06-19 13:00+04'),
(2, 4,  'Əlbəttə, uşaq çarpayısı var.',                   '2026-06-19 13:05+04', '2026-06-19 14:00+04'),
(3, 9,  'Bağda manqal etmək olar?',                       '2026-09-14 10:05+04', '2026-09-14 10:30+04'),
(3, 3,  'Bəli, manqal hazırdır.',                         '2026-09-14 10:35+04', NULL),
(4, 10, '6 nəfər üçün yataq var?',                        '2026-06-30 10:05+04', '2026-06-30 12:00+04'),
(4, 2,  'Bəli, 4 otaq var.',                              '2026-06-30 12:05+04', '2026-06-30 12:30+04'),
(5, 11, 'Çay turu qiymətə daxildir?',                     '2026-05-24 10:05+04', '2026-05-24 18:00+04'),
(5, 5,  'Bəli, bir tur pulsuzdur.',                       '2026-05-24 18:05+04', '2026-05-24 19:00+04'),
(6, 7,  'Evdə isitmə işləmir.',                           '2026-11-02 09:00+04', '2026-11-02 12:00+04'),
(6, 6,  'Ustanı göndərirəm.',                              '2026-11-02 12:05+04', '2026-11-02 12:10+04'),
(6, 7,  'Usta gəlmədi, şikayət edəcəyəm.',                '2026-11-03 09:00+04', NULL),
(7, 3,  'Çayın sahilinə yol varmı?',                      '2026-06-30 11:05+04', '2026-06-30 13:00+04'),
(7, 6,  'Var, 100 metrdir.',                               '2026-06-30 13:05+04', '2026-06-30 14:00+04'),
(8, 11, 'Yanvarda yol açıqdır?',                          '2026-12-09 10:05+04', '2026-12-09 15:00+04'),
(8, 2,  'Bəli, qar təmizlənir.',                          '2026-12-09 15:05+04', NULL),
(9, 12, 'Misgər ustaxanasına ekskursiya olur?',           '2026-09-19 10:05+04', '2026-09-19 11:00+04'),
(9, 3,  'Bəli, qonşumuz ustadır.',                         '2026-09-19 11:05+04', '2026-09-19 12:00+04'),
(10, 3, 'Şikayət etsəniz, peşman olacaqsınız!',           '2026-08-31 10:05+04', NULL);

-- 22. complaints (11) — 4 hədəf növünün hamısı.
--     Son 3 şikayət 12 nömrəli elana aiddir → trigger elanı gizlədir (BR-26).
INSERT INTO complaints (complainant_id, listing_id, review_id, message_id, booking_id, reason, description,
                        status, resolution, resolved_by, resolved_at, created_at) VALUES
(8,  1,    NULL, NULL, NULL, 'wrong_info',    'Şəkillər köhnədir.',           'rejected',  'Şəkillər aktualdır.', 1, '2026-07-05 10:00+04', '2026-07-01 10:00+04'),
(9,  10,   NULL, NULL, NULL, 'wrong_info',    'Ünvan dəqiq deyil.',           'resolved',  'Ünvan düzəldildi.',   1, '2026-11-25 10:00+04', '2026-11-21 10:00+04'),
(11, 5,    NULL, NULL, NULL, 'price',         'Qiymət şişirdilib.',           'in_review', NULL,                  NULL, NULL,                 '2026-12-02 10:00+04'),
(3,  NULL, 11,   NULL, NULL, 'offensive',     'Rəydə təhqir var.',            'resolved',  'Rəy gizlədildi.',     1, '2026-08-15 10:00+04', '2026-08-14 10:00+04'),
(9,  NULL, 8,    NULL, NULL, 'fake_review',   'Rəy yalandır.',                'rejected',  'Rəy realdır.',        1, '2026-09-20 10:00+04', '2026-09-17 10:00+04'),
(7,  NULL, NULL, 20,   NULL, 'harassment',    'Mesajda kobudluq.',            'open',      NULL,                  NULL, NULL,                 '2026-08-31 11:00+04'),
(6,  NULL, NULL, 13,   NULL, 'spam',          'Hədə xarakterli mesaj.',       'rejected',  'Hədə yoxdur.',        1, '2026-11-05 10:00+04', '2026-11-03 10:00+04'),
(7,  NULL, NULL, NULL, 7,    'dispute',       'İsitmə işləmədi, pul geri.',   'in_review', NULL,                  NULL, NULL,                 '2026-11-04 10:00+04'),
(7,  12,   NULL, NULL, NULL, 'unsafe',        'Pilləkən təhlükəlidir.',       'open',      NULL,                  NULL, NULL,                 '2026-10-01 10:00+04'),
(10, 12,   NULL, NULL, NULL, 'wrong_info',    'Ev şəkildəki kimi deyil.',     'open',      NULL,                  NULL, NULL,                 '2026-10-05 10:00+04'),
(11, 12,   NULL, NULL, NULL, 'fraud',         'Ev sahibi əlavə pul istədi.',  'open',      NULL,                  NULL, NULL,                 '2026-10-08 10:00+04');

-- 23. notifications (12) — 4 kanalın hamısı
INSERT INTO notifications (user_id, booking_id, type, channel, title, body, is_read, created_at) VALUES
(2,  1,  'booking_request',   'in_app',   'Yeni sorğu',              'Xınalıqda dağ evi üçün yeni sorğu.', true,  '2026-08-01 10:01+04'),
(7,  1,  'booking_confirmed', 'email',    'Sorğu təsdiqləndi',       'Rezervasiyanız təsdiqləndi.',        true,  '2026-08-01 12:00+04'),
(7,  1,  'payment_received',  'sms',      'Ödəniş qəbul olundu',     '320 AZN ödəniş qəbul olundu.',       true,  '2026-08-02 15:01+04'),
(2,  1,  'payout_completed',  'whatsapp', 'Köçürmə edildi',          '288 AZN hesabınıza köçürüldü.',      true,  '2026-09-11 12:01+04'),
(11, 11, 'booking_confirmed', 'in_app',   'Sorğu təsdiqləndi',       'Xınalıq: 10–13 yanvar.',             false, '2026-12-10 18:00+04'),
(11, 11, 'payment_reminder',  'sms',      'Ödəniş xatırlatması',     'Ödəniş müddəti 20 dekabrdır.',       false, '2026-12-15 10:00+04'),
(3,  15, 'booking_request',   'in_app',   'Yeni sorğu',              'Lahıcda bağ evi üçün yeni sorğu.',   false, '2026-12-17 12:01+04'),
(12, 14, 'booking_refunded',  'email',    'Pul geri qaytarıldı',     '200 AZN geri qaytarıldı.',           true,  '2026-09-05 10:00+04'),
(6,  7,  'dispute_opened',    'email',    'Mübahisə açıldı',         'Rezervasiya #7 üzrə şikayət var.',   false, '2026-11-04 10:01+04'),
(9,  18, 'checkin_reminder',  'whatsapp', 'Giriş xatırlatması',      'Sabah İlisu qala evinə giriş.',      true,  '2026-12-14 10:00+04'),
(10, NULL,'promo',            'email',    'Qış endirimi',            'Dağ evlərində 15% endirim.',         false, '2026-12-01 09:00+04'),
(3,  12, 'review_received',   'in_app',   'Yeni rəy',                'Misgər evi 5 ulduz aldı.',           true,  '2026-10-19 18:01+04');

-- 24. audit_logs (10 əl ilə; 11-ci qeydi trigger yazıb)
INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details, created_at) VALUES
(1,    'block_user',          'user',       13, '{"reason": "saxta elanlar"}',               '2026-06-20 10:00+04'),
(1,    'set_commission',      'commission', 2,  '{"old": 12, "new": 10}',                    '2025-12-20 10:00+04'),
(1,    'set_commission',      'commission', 3,  '{"old": 10, "new": 8}',                     '2026-11-25 10:00+04'),
(1,    'hide_review',         'review',     11, '{"complaint_id": 4}',                       '2026-08-15 10:00+04'),
(1,    'reject_complaint',    'complaint',  1,  '{"note": "şəkillər aktual"}',               '2026-07-05 10:00+04'),
(1,    'resolve_complaint',   'complaint',  2,  '{"note": "ünvan düzəldildi"}',              '2026-11-25 10:00+04'),
(NULL, 'release_payment',     'payment',    1,  '{"rule": "BR-16"}',                          '2026-09-10 10:00+04'),
(NULL, 'auto_cancel_booking', 'booking',    6,  '{"rule": "BR-15"}',                          '2026-08-03 10:01+04'),
(1,    'refund_payment',      'payment',    12, '{"refund": 200}',                            '2026-09-02 16:00+04'),
(NULL, 'payout_failed',       'payout',     9,  '{"error": "bank rejected"}',                 '2026-08-16 10:00+04');

COMMIT;
