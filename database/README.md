# Kəndim — verilənlər bazası (VBİS Capstone)

Kənd turizmi və kirayə ev platforması "Kəndim" üçün PostgreSQL bazası, Milestone 4 skriptləri,
MongoDB komponenti və sadə API prototipi.

Komanda: Aysu Babalı, Aytac Mirzəyeva, Səidə Həsənli, Təhminə Ələsgərova (KOM24B).

![ER diaqramı](docs/er_diagram.png)

## Qovluqlar

| Yol | Məzmun |
|---|---|
| `milestone3/schema.sql` | Baza, `kendim` sxemi, 24 cədvəl, constraint-lər, 7 trigger, 3 view, index-lər |
| `milestone3/insert.sql` | 296 test qeydi (bir tranzaksiyada) |
| `milestone4/queries.sql` | JOIN, aqreqat, alt sorğu, CTE / pəncərə funksiyaları, EXPLAIN ANALYZE |
| `milestone4/programmability_security.sql` | VIEW, MATERIALIZED VIEW, funksiya, prosedur, trigger, tranzaksiya, index, rol / GRANT / REVOKE, RLS |
| `milestone4/mongodb_part.js` | MongoDB `activity_logs` kolleksiyası və sorğular |
| `milestone4/results/` | Bütün skriptlərin real icra çıxışı |
| `api/` | Node.js REST API prototipi (parametrli sorğular / prepared statements) |
| `docs/` | Yekun hesabat (PDF), təqdimat (PPTX), ER diaqramı |

## İşə salma

Tələblər: PostgreSQL 16 (`btree_gist` genişlənməsi), MongoDB 7 + `mongosh`, Node.js 18+.

```bash
cd database
psql -U postgres -f milestone3/schema.sql
psql -U postgres -d kendim -f milestone3/insert.sql
psql -U postgres -d kendim -f milestone4/queries.sql
psql -U postgres -d kendim -f milestone4/programmability_security.sql
mongosh "mongodb://localhost:27017" milestone4/mongodb_part.js
```

`programmability_security.sql` bəzi əmrləri qəsdən xəta ilə bitirir (ROLLBACK, `permission denied`,
RLS nümayişi). Onlar faylda `GÖZLƏNİLƏN XƏTA` kimi işarələnib; cəmi 11 belə xəta olmalıdır.
Nəticələrin hesabatdakı kimi olması üçün skriptləri təmiz baza üzərində, yuxarıdakı ardıcıllıqla icra edin.

### API prototipi

```bash
cd database/api
npm install
PGPASSWORD=app_demo_2026 npm start     # http://localhost:3000
bash demo.sh                           # nümunə sorğular
```

API bazaya `programmability_security.sql`-in yaratdığı ən az səlahiyyətli `app_backend` istifadəçisi
ilə qoşulur. Şifrələr (`app_demo_2026`, `report_demo_2026`) yalnız lokal demo üçündür.

| Endpoint | Təsvir |
|---|---|
| `GET /api/listings?region=&maxPrice=&guests=` | Elan axtarışı (`vw_public_listings`) |
| `GET /api/listings/:id/price?check_in=&check_out=` | `fn_calculate_booking_price` |
| `POST /api/bookings` (başlıq `X-User-Id`) | `sp_create_booking` proseduru |
| `GET /api/my-bookings` (başlıq `X-User-Id`) | Row-Level Security ilə yalnız öz rezervasiyaları |

## Milestone 4 tələblərinin xəritəsi

| Tapşırıq | Harada |
|---|---|
| 1. JOIN və aqreqat sorğular | `queries.sql` Q1.1–Q2.4 |
| 2. Alt sorğu, CTE, pəncərə funksiyaları | `queries.sql` Q3.1–Q4.4 |
| 3. VIEW | `programmability_security.sql` bölmə 3 |
| 4. Funksiya / prosedur / trigger | bölmə 4 |
| 5. Tranzaksiya (BEGIN, SAVEPOINT, ROLLBACK, COMMIT) | bölmə 5 |
| 6. Index + EXPLAIN ANALYZE | bölmə 6 (və `queries.sql` Q5.x) |
| 7. Rollar, GRANT / REVOKE | bölmə 7 |
| 8. MongoDB | `mongodb_part.js` |
| Bonus | Materialized view (bölmə 3), RLS (bölmə 8), `api/`, bu repozitoriya |
