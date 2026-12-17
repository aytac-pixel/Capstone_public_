-- =====================================================================
-- Kəndim — Kənd Turizmi və Kirayə Ev İdarəetmə Platforması
-- Milestone 3: fiziki sxem (PostgreSQL 16)
--
-- Qeyd: bu fayl Milestone 3 hesabatındakı Data Dictionary (24 cədvəl,
-- constraint, 7 trigger, 3 view, index) əsasında bərpa olunub ki,
-- Milestone 4 skriptləri eyni struktur üzərində işləsin.
--
-- İcra:  psql -U postgres -f schema.sql
-- =====================================================================

DROP DATABASE IF EXISTS kendim;
CREATE DATABASE kendim ENCODING 'UTF8' TEMPLATE template0;
\connect kendim

ALTER DATABASE kendim SET timezone TO 'Asia/Baku';
SET timezone TO 'Asia/Baku';

CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE SCHEMA kendim;
ALTER DATABASE kendim SET search_path TO kendim, public;
SET search_path TO kendim, public;

-- ---------------------------------------------------------------------
-- Səviyyə 1 — müstəqil cədvəllər
-- ---------------------------------------------------------------------
CREATE TABLE users (
    id                  BIGSERIAL PRIMARY KEY,
    first_name          VARCHAR(50)  NOT NULL,
    last_name           VARCHAR(50)  NOT NULL,
    email               VARCHAR(255) NOT NULL,
    phone               VARCHAR(20)  NOT NULL,
    password_hash       VARCHAR(255) NOT NULL,
    role                VARCHAR(10)  NOT NULL DEFAULT 'user',
    status              VARCHAR(10)  NOT NULL DEFAULT 'active',
    email_verified_at   TIMESTAMPTZ,
    phone_verified_at   TIMESTAMPTZ,
    consent_accepted_at TIMESTAMPTZ  NOT NULL,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT uq_users_phone UNIQUE (phone),
    CONSTRAINT chk_users_email_format CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
    CONSTRAINT chk_users_phone_format CHECK (phone ~ '^\+994[0-9]{9}$'),
    CONSTRAINT chk_users_role   CHECK (role IN ('user', 'admin')),
    CONSTRAINT chk_users_status CHECK (status IN ('active', 'blocked'))
);

CREATE TABLE regions (
    id   BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    CONSTRAINT uq_regions_name UNIQUE (name)
);

CREATE TABLE amenities (
    id   BIGSERIAL PRIMARY KEY,
    name VARCHAR(80) NOT NULL,
    CONSTRAINT uq_amenities_name UNIQUE (name)
);

-- ---------------------------------------------------------------------
-- Səviyyə 2
-- ---------------------------------------------------------------------
CREATE TABLE villages (
    id          BIGSERIAL PRIMARY KEY,
    region_id   BIGINT NOT NULL REFERENCES regions(id) ON DELETE RESTRICT,
    name        VARCHAR(100) NOT NULL,
    description TEXT,
    how_to_get  TEXT,
    CONSTRAINT uq_villages_region_name UNIQUE (region_id, name)
);

CREATE TABLE commission_settings (
    id             BIGSERIAL PRIMARY KEY,
    rate_percent   NUMERIC(5,2) NOT NULL,
    effective_from TIMESTAMPTZ  NOT NULL,
    created_by     BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_commission_effective_from UNIQUE (effective_from),
    CONSTRAINT chk_commission_rate CHECK (rate_percent BETWEEN 0 AND 100)
);

CREATE TABLE payout_accounts (
    id             BIGSERIAL PRIMARY KEY,
    user_id        BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    account_holder VARCHAR(100) NOT NULL,
    account_number VARCHAR(34)  NOT NULL,
    is_active      BOOLEAN      NOT NULL DEFAULT true,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_payout_accounts_user_number UNIQUE (user_id, account_number),
    CONSTRAINT chk_payout_iban CHECK (account_number ~ '^AZ[0-9]{2}[A-Z]{4}[0-9A-Z]{20}$')
);
-- BR-29: istifadəçinin yalnız bir aktiv ödəniş hesabı ola bilər
CREATE UNIQUE INDEX ux_payout_active ON payout_accounts(user_id) WHERE is_active;

CREATE TABLE verification_tokens (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    purpose    VARCHAR(20)  NOT NULL,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMPTZ  NOT NULL,
    used_at    TIMESTAMPTZ,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_tokens_hash UNIQUE (token_hash),
    CONSTRAINT chk_tokens_purpose CHECK (purpose IN ('email_verify', 'phone_verify', 'password_reset')),
    CONSTRAINT chk_tokens_expiry  CHECK (expires_at > created_at)
);

-- ---------------------------------------------------------------------
-- Səviyyə 3
-- ---------------------------------------------------------------------
CREATE TABLE village_highlights (
    id          BIGSERIAL PRIMARY KEY,
    village_id  BIGINT NOT NULL REFERENCES villages(id) ON DELETE CASCADE,
    type        VARCHAR(20)  NOT NULL,
    name        VARCHAR(150) NOT NULL,
    description TEXT,
    CONSTRAINT uq_highlights UNIQUE (village_id, type, name),
    CONSTRAINT chk_highlights_type CHECK (type IN ('attraction', 'food'))
);

CREATE TABLE village_photos (
    id         BIGSERIAL PRIMARY KEY,
    village_id BIGINT NOT NULL REFERENCES villages(id) ON DELETE CASCADE,
    url        VARCHAR(500) NOT NULL,
    sort_order SMALLINT NOT NULL DEFAULT 1,
    CONSTRAINT uq_village_photos_order UNIQUE (village_id, sort_order),
    CONSTRAINT chk_village_photos_order CHECK (sort_order >= 1)
);

CREATE TABLE listings (
    id                 BIGSERIAL PRIMARY KEY,
    owner_id           BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    village_id         BIGINT NOT NULL REFERENCES villages(id) ON DELETE RESTRICT,
    title              VARCHAR(150)  NOT NULL,
    description        TEXT,
    price_per_night    NUMERIC(10,2) NOT NULL,
    max_guests         SMALLINT      NOT NULL,
    rooms              SMALLINT      NOT NULL,
    utilities_included BOOLEAN       NOT NULL DEFAULT false,
    guide_service      BOOLEAN       NOT NULL DEFAULT false,
    address            VARCHAR(255)  NOT NULL,
    latitude           NUMERIC(9,6)  NOT NULL,
    longitude          NUMERIC(9,6)  NOT NULL,
    view_count         INTEGER       NOT NULL DEFAULT 0,
    status             VARCHAR(10)   NOT NULL DEFAULT 'active',
    created_at         TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CONSTRAINT chk_listings_price  CHECK (price_per_night > 0),
    CONSTRAINT chk_listings_guests CHECK (max_guests >= 1),
    CONSTRAINT chk_listings_rooms  CHECK (rooms >= 1),
    CONSTRAINT chk_listings_lat    CHECK (latitude BETWEEN -90 AND 90),
    CONSTRAINT chk_listings_lng    CHECK (longitude BETWEEN -180 AND 180),
    CONSTRAINT chk_listings_views  CHECK (view_count >= 0),
    CONSTRAINT chk_listings_status CHECK (status IN ('active', 'hidden', 'deleted'))
);

-- ---------------------------------------------------------------------
-- Səviyyə 4
-- ---------------------------------------------------------------------
CREATE TABLE listing_photos (
    id         BIGSERIAL PRIMARY KEY,
    listing_id BIGINT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    url        VARCHAR(500) NOT NULL,
    sort_order SMALLINT NOT NULL,
    CONSTRAINT uq_listing_photos_order UNIQUE (listing_id, sort_order),
    CONSTRAINT chk_listing_photos_order CHECK (sort_order BETWEEN 1 AND 10)
);

CREATE TABLE listing_nearby_places (
    id          BIGSERIAL PRIMARY KEY,
    listing_id  BIGINT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    place_type  VARCHAR(30)  NOT NULL,
    name        VARCHAR(150) NOT NULL,
    distance_km NUMERIC(5,2),
    CONSTRAINT uq_nearby UNIQUE (listing_id, place_type, name),
    CONSTRAINT chk_nearby_distance CHECK (distance_km >= 0)
);

CREATE TABLE listing_amenities (
    id         BIGSERIAL PRIMARY KEY,
    listing_id BIGINT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    amenity_id BIGINT NOT NULL REFERENCES amenities(id) ON DELETE RESTRICT,
    CONSTRAINT uq_listing_amenities UNIQUE (listing_id, amenity_id)
);

CREATE TABLE availability_blocks (
    id         BIGSERIAL PRIMARY KEY,
    listing_id BIGINT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    start_date DATE NOT NULL,
    end_date   DATE NOT NULL,
    reason     VARCHAR(255),
    CONSTRAINT chk_blocks_dates CHECK (end_date > start_date),
    CONSTRAINT ex_blocks_no_overlap EXCLUDE USING gist (
        listing_id WITH =, daterange(start_date, end_date, '[)') WITH &&
    )
);

CREATE TABLE favorites (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    listing_id BIGINT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_favorites UNIQUE (user_id, listing_id)
);

CREATE TABLE conversations (
    id         BIGSERIAL PRIMARY KEY,
    listing_id BIGINT NOT NULL REFERENCES listings(id) ON DELETE RESTRICT,
    guest_id   BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_conversations UNIQUE (listing_id, guest_id)
);

CREATE TABLE bookings (
    id                BIGSERIAL PRIMARY KEY,
    listing_id        BIGINT NOT NULL REFERENCES listings(id) ON DELETE RESTRICT,
    guest_id          BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    check_in          DATE NOT NULL,
    check_out         DATE NOT NULL,
    guests_count      SMALLINT NOT NULL,
    price_per_night   NUMERIC(10,2) NOT NULL,
    status            VARCHAR(20) NOT NULL DEFAULT 'pending',
    response_deadline TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '24 hours'),
    payment_deadline  TIMESTAMPTZ,
    cancelled_by      VARCHAR(10),
    cancel_reason     TEXT,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_bookings_dates  CHECK (check_out > check_in),
    CONSTRAINT chk_bookings_guests CHECK (guests_count >= 1),
    CONSTRAINT chk_bookings_price  CHECK (price_per_night > 0),
    CONSTRAINT chk_bookings_status CHECK (status IN ('pending', 'rejected', 'confirmed', 'paid',
        'in_progress', 'completed', 'paid_out', 'cancelled', 'disputed', 'refunded')),
    CONSTRAINT chk_bookings_cancelled_by CHECK (cancelled_by IN ('guest', 'host', 'system')),
    CONSTRAINT chk_bookings_cancel CHECK (status <> 'cancelled' OR cancelled_by IS NOT NULL),
    -- BR-13: eyni elan üçün aktiv rezervasiyaların tarixləri kəsişmir
    CONSTRAINT ex_bookings_no_overlap EXCLUDE USING gist (
        listing_id WITH =, daterange(check_in, check_out, '[)') WITH &&
    ) WHERE (status IN ('confirmed', 'paid', 'in_progress', 'completed', 'paid_out', 'disputed'))
);

-- ---------------------------------------------------------------------
-- Səviyyə 5
-- ---------------------------------------------------------------------
CREATE TABLE payments (
    id                    BIGSERIAL PRIMARY KEY,
    booking_id            BIGINT NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
    commission_setting_id BIGINT NOT NULL REFERENCES commission_settings(id) ON DELETE RESTRICT,
    amount                NUMERIC(12,2) NOT NULL,
    commission_amount     NUMERIC(12,2) NOT NULL,
    refund_amount         NUMERIC(12,2) NOT NULL DEFAULT 0,
    status                VARCHAR(10)   NOT NULL DEFAULT 'held',
    paid_at               TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CONSTRAINT uq_payments_booking UNIQUE (booking_id),
    CONSTRAINT chk_payments_amount     CHECK (amount > 0),
    CONSTRAINT chk_payments_commission CHECK (commission_amount >= 0),
    CONSTRAINT chk_payments_refund     CHECK (refund_amount >= 0),
    CONSTRAINT chk_payments_total      CHECK (refund_amount + commission_amount <= amount),
    CONSTRAINT chk_payments_status     CHECK (status IN ('held', 'released', 'refunded'))
);

CREATE TABLE reviews (
    id         BIGSERIAL PRIMARY KEY,
    booking_id BIGINT NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
    rating     SMALLINT NOT NULL,
    comment    TEXT,
    status     VARCHAR(10) NOT NULL DEFAULT 'visible',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_reviews_booking UNIQUE (booking_id),
    CONSTRAINT chk_reviews_rating CHECK (rating BETWEEN 1 AND 5),
    CONSTRAINT chk_reviews_status CHECK (status IN ('visible', 'hidden'))
);

CREATE TABLE messages (
    id              BIGSERIAL PRIMARY KEY,
    conversation_id BIGINT NOT NULL REFERENCES conversations(id) ON DELETE RESTRICT,
    sender_id       BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    body            TEXT NOT NULL,
    sent_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    read_at         TIMESTAMPTZ,
    CONSTRAINT chk_messages_body CHECK (length(btrim(body)) > 0),
    CONSTRAINT chk_messages_read CHECK (read_at IS NULL OR read_at >= sent_at)
);

CREATE TABLE notifications (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    booking_id BIGINT REFERENCES bookings(id) ON DELETE SET NULL,
    type       VARCHAR(40)  NOT NULL,
    channel    VARCHAR(10)  NOT NULL DEFAULT 'in_app',
    title      VARCHAR(150) NOT NULL,
    body       TEXT NOT NULL,
    is_read    BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_notifications_channel CHECK (channel IN ('in_app', 'email', 'sms', 'whatsapp'))
);

-- ---------------------------------------------------------------------
-- Səviyyə 6
-- ---------------------------------------------------------------------
CREATE TABLE payouts (
    id                BIGSERIAL PRIMARY KEY,
    payment_id        BIGINT NOT NULL REFERENCES payments(id) ON DELETE RESTRICT,
    payout_account_id BIGINT NOT NULL REFERENCES payout_accounts(id) ON DELETE RESTRICT,
    amount            NUMERIC(12,2) NOT NULL,
    status            VARCHAR(10) NOT NULL DEFAULT 'pending',
    paid_at           TIMESTAMPTZ,
    CONSTRAINT uq_payouts_payment UNIQUE (payment_id),
    CONSTRAINT chk_payouts_amount CHECK (amount > 0),
    CONSTRAINT chk_payouts_status CHECK (status IN ('pending', 'completed', 'failed')),
    CONSTRAINT chk_payouts_paid   CHECK (status <> 'completed' OR paid_at IS NOT NULL)
);

CREATE TABLE complaints (
    id             BIGSERIAL PRIMARY KEY,
    complainant_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    listing_id     BIGINT REFERENCES listings(id) ON DELETE RESTRICT,
    review_id      BIGINT REFERENCES reviews(id)  ON DELETE RESTRICT,
    message_id     BIGINT REFERENCES messages(id) ON DELETE RESTRICT,
    booking_id     BIGINT REFERENCES bookings(id) ON DELETE RESTRICT,
    reason         VARCHAR(50) NOT NULL,
    description    TEXT,
    status         VARCHAR(12) NOT NULL DEFAULT 'open',
    resolution     TEXT,
    resolved_by    BIGINT REFERENCES users(id) ON DELETE SET NULL,
    resolved_at    TIMESTAMPTZ,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_complaints_one_target CHECK (num_nonnulls(listing_id, review_id, message_id, booking_id) = 1),
    CONSTRAINT chk_complaints_status CHECK (status IN ('open', 'in_review', 'resolved', 'rejected')),
    CONSTRAINT chk_complaints_resolved CHECK (status NOT IN ('resolved', 'rejected') OR resolved_at IS NOT NULL)
);

CREATE TABLE audit_logs (
    id          BIGSERIAL PRIMARY KEY,
    actor_id    BIGINT REFERENCES users(id) ON DELETE SET NULL,
    action      VARCHAR(50) NOT NULL,
    entity_type VARCHAR(40) NOT NULL,
    entity_id   BIGINT NOT NULL,
    details     JSONB,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- Index-lər (FK və tez-tez filtrlənən sütunlar)
-- ---------------------------------------------------------------------
CREATE INDEX ix_villages_region        ON villages(region_id);
CREATE INDEX ix_listings_owner         ON listings(owner_id);
CREATE INDEX ix_listings_village       ON listings(village_id);
CREATE INDEX ix_listings_status_price  ON listings(status, price_per_night);
CREATE INDEX ix_bookings_listing       ON bookings(listing_id);
CREATE INDEX ix_bookings_guest         ON bookings(guest_id);
CREATE INDEX ix_messages_conversation  ON messages(conversation_id, sent_at);
CREATE INDEX ix_notifications_user     ON notifications(user_id) WHERE NOT is_read;
CREATE INDEX ix_complaints_listing_open ON complaints(listing_id) WHERE status = 'open';

-- ---------------------------------------------------------------------
-- Trigger-lər (bir neçə cədvələ baxan biznes qaydaları)
-- ---------------------------------------------------------------------

-- BR-03, BR-04: elan sahibi təsdiqlənmiş və bloklanmamış olmalıdır
CREATE OR REPLACE FUNCTION fn_check_listing_owner() RETURNS TRIGGER AS $$
DECLARE u RECORD;
BEGIN
    SELECT status, email_verified_at, phone_verified_at INTO u FROM users WHERE id = NEW.owner_id;
    IF u.status = 'blocked' THEN
        RAISE EXCEPTION 'BR-04: bloklanmış istifadəçi elan yerləşdirə bilməz';
    END IF;
    IF u.email_verified_at IS NULL AND u.phone_verified_at IS NULL THEN
        RAISE EXCEPTION 'BR-03: elan üçün email və ya telefon təsdiqlənməlidir';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_listing_owner
BEFORE INSERT ON listings
FOR EACH ROW EXECUTE FUNCTION fn_check_listing_owner();

-- BR-09: aktiv rezervasiyası olan elan silinə bilməz (soft delete)
CREATE OR REPLACE FUNCTION fn_check_listing_delete() RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'deleted' AND OLD.status <> 'deleted' AND EXISTS (
        SELECT 1 FROM bookings
        WHERE listing_id = NEW.id
          AND status IN ('pending', 'confirmed', 'paid', 'in_progress', 'disputed')) THEN
        RAISE EXCEPTION 'BR-09: elanın (id=%) aktiv rezervasiyası var, silinə bilməz', NEW.id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_listing_delete
BEFORE UPDATE OF status ON listings
FOR EACH ROW EXECUTE FUNCTION fn_check_listing_delete();

-- BR-03, 04, 10, 11, 12: rezervasiya yoxlamaları
CREATE OR REPLACE FUNCTION fn_check_booking() RETURNS TRIGGER AS $$
DECLARE l RECORD; g RECORD;
BEGIN
    -- Tarixlər səhvdirsə, CHECK constraint (chk_bookings_dates) xəta versin
    IF NEW.check_out <= NEW.check_in THEN
        RETURN NEW;
    END IF;
    -- Yalnız yeni sorğuda və ya tarix/qonaq sayı dəyişəndə yoxla
    IF TG_OP = 'UPDATE' AND NEW.check_in = OLD.check_in AND NEW.check_out = OLD.check_out
       AND NEW.guests_count = OLD.guests_count THEN
        RETURN NEW;
    END IF;

    SELECT owner_id, max_guests INTO l FROM listings WHERE id = NEW.listing_id;
    SELECT status, email_verified_at, phone_verified_at INTO g FROM users WHERE id = NEW.guest_id;

    IF NEW.guest_id = l.owner_id THEN
        RAISE EXCEPTION 'BR-12: istifadəçi öz elanını rezerv edə bilməz';
    END IF;
    IF TG_OP = 'INSERT' AND g.status = 'blocked' THEN
        RAISE EXCEPTION 'BR-04: bloklanmış istifadəçi rezervasiya edə bilməz';
    END IF;
    IF TG_OP = 'INSERT' AND g.email_verified_at IS NULL AND g.phone_verified_at IS NULL THEN
        RAISE EXCEPTION 'BR-03: rezervasiya üçün email və ya telefon təsdiqlənməlidir';
    END IF;
    IF NEW.guests_count > l.max_guests THEN
        RAISE EXCEPTION 'BR-11: qonaq sayı (%) elanın tutumunu (%) keçir', NEW.guests_count, l.max_guests;
    END IF;
    IF EXISTS (SELECT 1 FROM availability_blocks b
               WHERE b.listing_id = NEW.listing_id
                 AND daterange(b.start_date, b.end_date, '[)') && daterange(NEW.check_in, NEW.check_out, '[)')) THEN
        RAISE EXCEPTION 'BR-10: seçilmiş tarixlər ev sahibi tərəfindən bağlanıb';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_booking_check
BEFORE INSERT OR UPDATE ON bookings
FOR EACH ROW EXECUTE FUNCTION fn_check_booking();

-- BR-21: rəy yalnız tamamlanmış rezervasiyaya yazıla bilər
CREATE OR REPLACE FUNCTION fn_check_review() RETURNS TRIGGER AS $$
DECLARE s VARCHAR(20);
BEGIN
    SELECT status INTO s FROM bookings WHERE id = NEW.booking_id;
    IF s NOT IN ('completed', 'paid_out') THEN
        RAISE EXCEPTION 'BR-21: rəy yalnız tamamlanmış rezervasiyaya yazıla bilər (status=%)', s;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_review_check
BEFORE INSERT ON reviews
FOR EACH ROW EXECUTE FUNCTION fn_check_review();

-- BR-23: mesajı yalnız söhbətin iştirakçısı (səyahətçi və ya ev sahibi) yaza bilər
CREATE OR REPLACE FUNCTION fn_check_message_sender() RETURNS TRIGGER AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM conversations c JOIN listings l ON l.id = c.listing_id
        WHERE c.id = NEW.conversation_id AND NEW.sender_id IN (c.guest_id, l.owner_id)) THEN
        RAISE EXCEPTION 'BR-23: istifadəçi (id=%) bu söhbətin iştirakçısı deyil', NEW.sender_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_message_sender
BEFORE INSERT ON messages
FOR EACH ROW EXECUTE FUNCTION fn_check_message_sender();

-- BR-16, BR-18: köçürmə yalnız buraxılmış ödənişə və ev sahibinin aktiv hesabına
CREATE OR REPLACE FUNCTION fn_check_payout() RETURNS TRIGGER AS $$
DECLARE v_owner BIGINT; v_pay_status VARCHAR(10); v_acc payout_accounts%ROWTYPE;
BEGIN
    SELECT p.status, l.owner_id INTO v_pay_status, v_owner
    FROM payments p JOIN bookings b ON b.id = p.booking_id JOIN listings l ON l.id = b.listing_id
    WHERE p.id = NEW.payment_id;
    SELECT * INTO v_acc FROM payout_accounts WHERE id = NEW.payout_account_id;

    IF v_pay_status <> 'released' THEN
        RAISE EXCEPTION 'BR-16: köçürmə yalnız buraxılmış (released) ödəniş üçün mümkündür';
    END IF;
    IF v_acc.user_id <> v_owner OR NOT v_acc.is_active THEN
        RAISE EXCEPTION 'BR-18: köçürmə yalnız ev sahibinin aktiv hesabına edilə bilər';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_payout_check
BEFORE INSERT ON payouts
FOR EACH ROW EXECUTE FUNCTION fn_check_payout();

-- BR-26, BR-28: elan üzrə 3 açıq şikayət → elan gizlədilir və audit qeydi yazılır
CREATE OR REPLACE FUNCTION fn_complaint_threshold() RETURNS TRIGGER AS $$
DECLARE v_open INT;
BEGIN
    IF NEW.listing_id IS NULL THEN
        RETURN NEW;
    END IF;
    SELECT count(*) INTO v_open FROM complaints WHERE listing_id = NEW.listing_id AND status = 'open';
    IF v_open >= 3 THEN
        UPDATE listings SET status = 'hidden' WHERE id = NEW.listing_id AND status = 'active';
        IF FOUND THEN
            INSERT INTO audit_logs(actor_id, action, entity_type, entity_id, details)
            VALUES (NULL, 'auto_hide_listing', 'listing', NEW.listing_id,
                    jsonb_build_object('rule', 'BR-26', 'open_complaints', v_open));
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_complaint_threshold
AFTER INSERT ON complaints
FOR EACH ROW EXECUTE FUNCTION fn_complaint_threshold();

-- ---------------------------------------------------------------------
-- View-lar (törəmə atributlar)
-- ---------------------------------------------------------------------
CREATE VIEW v_listing_summary AS
SELECT l.id, l.title, l.price_per_night, l.status,
       ROUND(AVG(r.rating) FILTER (WHERE r.status = 'visible'), 2) AS avg_rating,
       COUNT(r.id) FILTER (WHERE r.status = 'visible')            AS review_count
FROM listings l
LEFT JOIN bookings b ON b.listing_id = l.id
LEFT JOIN reviews  r ON r.booking_id = b.id
GROUP BY l.id;

CREATE VIEW v_booking_details AS
SELECT b.id, b.listing_id, b.guest_id, b.check_in, b.check_out, b.status,
       (b.check_out - b.check_in)                     AS nights,
       (b.check_out - b.check_in) * b.price_per_night AS total_amount
FROM bookings b;

-- BR-24: ev sahibinin telefonu yalnız təsdiqlənmiş rezervasiyadan sonra görünür
CREATE VIEW v_booking_host_contact AS
SELECT b.id AS booking_id, b.guest_id, l.title,
       h.first_name || ' ' || h.last_name AS host_name,
       CASE WHEN b.status IN ('confirmed', 'paid', 'in_progress', 'completed', 'paid_out')
            THEN h.phone ELSE NULL END AS host_phone
FROM bookings b
JOIN listings l ON l.id = b.listing_id
JOIN users    h ON h.id = l.owner_id;
