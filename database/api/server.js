// =====================================================================
// Kəndim — verilənlər bazasına qoşulan sadə REST API prototipi (bonus)
//
// * Bazaya ən az səlahiyyətli app_backend istifadəçisi ilə qoşulur
//   (programmability_security.sql, bölmə 7).
// * Bütün sorğular parametrlidir: istifadəçi dəyərləri SQL mətninə
//   yapışdırılmır, $1, $2 ... kimi ayrıca göndərilir. "name" sahəsi
//   olan sorğular serverdə PREPARED STATEMENT kimi bir dəfə hazırlanır
//   və təkrar istifadə olunur. Bu, SQL injection-un qarşısını alır.
// * RLS (bölmə 8) üçün hər sorğuda daxil olmuş istifadəçinin id-si
//   tranzaksiya daxilində set_config ilə ötürülür.
//
// İşə salma:
//   cd database/api && npm install
//   PGPASSWORD=app_demo_2026 npm start         # http://localhost:3000
// =====================================================================
const http = require("http");
const { Pool, types } = require("pg");

// DATE sütunlarını saat qurşağı çevrilməsi olmadan "YYYY-MM-DD" kimi qaytar
types.setTypeParser(1082, (v) => v);

const pool = new Pool({
  host: process.env.PGHOST || "localhost",
  port: Number(process.env.PGPORT || 5432),
  database: process.env.PGDATABASE || "kendim",
  user: process.env.PGUSER || "app_backend",
  password: process.env.PGPASSWORD,
  options: "-c search_path=kendim,public -c timezone=Asia/Baku",
});

// Daxil olmuş istifadəçi adından (RLS üçün) tranzaksiya daxilində sorğu icra edir
async function asUser(userId, fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query({ name: "set-user", text: "SELECT set_config('kendim.current_user_id', $1, true)", values: [String(userId)] });
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

// GET /api/listings?region=Quba&maxPrice=90&guests=2
async function searchListings(q) {
  const { rows } = await pool.query({
    name: "search-listings",
    text: `SELECT id, title, village, region, price_per_night, max_guests, avg_rating
             FROM vw_public_listings
            WHERE ($1::text    IS NULL OR region = $1)
              AND ($2::numeric IS NULL OR price_per_night <= $2)
              AND ($3::int     IS NULL OR max_guests >= $3)
            ORDER BY price_per_night`,
    values: [q.get("region"), q.get("maxPrice"), q.get("guests")],
  });
  return rows;
}

// GET /api/listings/:id/price?check_in=2027-01-20&check_out=2027-01-23
async function quote(id, q) {
  const { rows } = await pool.query({
    name: "quote",
    text: "SELECT * FROM fn_calculate_booking_price($1, $2, $3)",
    values: [id, q.get("check_in"), q.get("check_out")],
  });
  return rows[0];
}

// POST /api/bookings   (başlıq: X-User-Id)  gövdə: {listing_id, check_in, check_out, guests}
async function createBooking(userId, body) {
  return asUser(userId, async (c) => {
    const { rows } = await c.query({
      name: "create-booking",
      text: "CALL sp_create_booking($1, $2, $3, $4, $5::smallint, NULL)",
      values: [body.listing_id, userId, body.check_in, body.check_out, body.guests],
    });
    return { booking_id: rows[0].p_booking_id };
  });
}

// GET /api/my-bookings  (başlıq: X-User-Id) — RLS yalnız öz sətirlərini qaytarır
async function myBookings(userId) {
  return asUser(userId, async (c) => {
    const { rows } = await c.query({
      name: "my-bookings",
      text: "SELECT id, listing_id, guest_id, check_in, check_out, status FROM bookings ORDER BY id",
    });
    return rows;
  });
}

function send(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(Array.isArray(data) && data.length ? "[\n" + data.map((r) => "  " + JSON.stringify(r)).join(",\n") + "\n]" : JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch (e) { reject(e); }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const userId = Number(req.headers["x-user-id"]) || null;
  try {
    let m;
    if (req.method === "GET" && url.pathname === "/api/listings") {
      return send(res, 200, await searchListings(url.searchParams));
    }
    if (req.method === "GET" && (m = url.pathname.match(/^\/api\/listings\/(\d+)\/price$/))) {
      return send(res, 200, await quote(Number(m[1]), url.searchParams));
    }
    if (req.method === "POST" && url.pathname === "/api/bookings") {
      if (!userId) return send(res, 401, { error: "X-User-Id başlığı tələb olunur" });
      return send(res, 201, await createBooking(userId, await readBody(req)));
    }
    if (req.method === "GET" && url.pathname === "/api/my-bookings") {
      if (!userId) return send(res, 401, { error: "X-User-Id başlığı tələb olunur" });
      return send(res, 200, await myBookings(userId));
    }
    return send(res, 404, { error: "Tapılmadı" });
  } catch (err) {
    // Bazanın biznes qaydası xətaları (BR-xx, permission denied) 400 kimi qaytarılır
    return send(res, 400, { error: err.message });
  }
});

const PORT = Number(process.env.PORT || 3000);
server.listen(PORT, () => console.log(`Kəndim API: http://localhost:${PORT}`));
