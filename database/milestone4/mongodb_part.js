// =====================================================================
// Kəndim — Milestone 4: MongoDB (NoSQL) komponenti
// Kolleksiya: activity_logs — istifadəçilərin platformadakı fəaliyyət
// jurnalı (axtarış, elana baxış, sevimlilərə əlavə, rezervasiya sorğusu,
// mesaj, rəy). Bu məlumat analitika və tövsiyə sistemi üçün istifadə olunur.
//
// İcra:  mongosh "mongodb://localhost:27017" mongodb_part.js
//
// Niyə sənəd-yönümlü model?
//  * Hər hadisə növünün atributları fərqlidir: axtarışda filtr obyekti
//    (rayon, qiymət aralığı, şəraitlər massivi), baxışda müddət və cihaz,
//    rezervasiyada tarixlər. Relyasiya modelində bu ya onlarla NULL
//    sütun, ya da EAV cədvəli tələb edərdi; MongoDB-də hər sənəd öz
//    quruluşunu saxlayır.
//  * Filtrlər, cihaz məlumatı kimi iç-içə (nested) obyektlər və massivlər
//    JOIN olmadan bir sənəddə oxunur.
//  * Jurnal çox yazılır, az dəyişdirilir və tranzaksiya / FK bütövlüyü
//    tələb etmir — üfüqi miqyaslanan NoSQL üçün tipik yükdür.
//  * Pul, rezervasiya, istifadəçi kimi ACID və bütövlük tələb edən
//    məlumatlar PostgreSQL-də qalır; MongoDB-də yalnız onların id-lərinə
//    istinad (user_id, listing_id) saxlanılır.
// =====================================================================

db = db.getSiblingDB("kendim");
db.activity_logs.drop();

// 1. Kolleksiyanın yaradılması — minimal sxem yoxlaması ($jsonSchema):
//    hər sənəddə user_id, type və ts olmalıdır; type yalnız icazəli dəyərlərdən biridir.
db.createCollection("activity_logs", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["user_id", "type", "ts"],
      properties: {
        user_id: { bsonType: "int", minimum: 1, description: "PostgreSQL users.id" },
        type: {
          enum: ["search", "view_listing", "favorite_add", "booking_request", "message_sent", "review_posted"]
        },
        ts: { bsonType: "date" },
        device: {
          bsonType: "object",
          properties: { os: { bsonType: "string" }, app: { enum: ["web", "android", "ios"] } }
        }
      }
    }
  },
  validationAction: "error"
});

// 2. Sənədlərin daxil edilməsi (insertMany) — 12 sənəd, quruluşları fərqlidir
const res = db.activity_logs.insertMany([
  { user_id: 7,  type: "search", ts: ISODate("2026-07-28T09:15:00+04:00"),
    filters: { region: "Quba", guests: 2, price: { min: 50, max: 100 }, amenities: ["Wi-Fi", "Kamin"] },
    results_count: 2, device: { os: "Android 14", app: "android" } },
  { user_id: 7,  type: "view_listing", ts: ISODate("2026-07-28T09:17:30+04:00"),
    listing_id: 1, duration_sec: 145, photos_viewed: [1, 2, 3], device: { os: "Android 14", app: "android" } },
  { user_id: 7,  type: "favorite_add", ts: ISODate("2026-07-28T09:20:00+04:00"), listing_id: 1 },
  { user_id: 7,  type: "booking_request", ts: ISODate("2026-08-01T10:00:00+04:00"),
    listing_id: 1, booking_id: 1, dates: { check_in: "2026-09-05", check_out: "2026-09-09" }, guests: 2,
    device: { os: "Windows 11", app: "web", browser: "Chrome" } },
  { user_id: 8,  type: "search", ts: ISODate("2026-06-15T21:40:00+04:00"),
    filters: { region: "Şəki", guests: 4, amenities: ["Manqal", "Parkinq"] },
    results_count: 1, device: { os: "iOS 18", app: "ios" } },
  { user_id: 8,  type: "view_listing", ts: ISODate("2026-06-15T21:42:10+04:00"),
    listing_id: 5, duration_sec: 320, device: { os: "iOS 18", app: "ios" }, source: "search" },
  { user_id: 9,  type: "search", ts: ISODate("2026-08-20T14:05:00+04:00"),
    filters: { region: "Qəbələ", guests: 4, price: { max: 80 }, amenities: ["Uşaq meydançası", "Wi-Fi"], guide_service: true },
    results_count: 1, device: { os: "macOS 15", app: "web", browser: "Safari" } },
  { user_id: 10, type: "search", ts: ISODate("2026-06-25T11:00:00+04:00"),
    filters: { region: "Qusar", guests: 6, amenities: ["Hovuz", "Wi-Fi", "Manqal"] },
    results_count: 1, device: { os: "Android 13", app: "android" } },
  { user_id: 10, type: "message_sent", ts: ISODate("2026-06-30T10:05:00+04:00"),
    conversation_id: 4, listing_id: 6, chars: 23, has_attachment: false },
  { user_id: 11, type: "view_listing", ts: ISODate("2026-12-01T19:30:00+04:00"),
    listing_id: 1, duration_sec: 95, device: { os: "iOS 18", app: "ios" }, source: "favorites" },
  { user_id: 11, type: "search", ts: ISODate("2026-12-01T19:25:00+04:00"),
    filters: { region: "Quba", guests: 3, dates: { from: "2027-01-10", to: "2027-01-13" }, amenities: ["Wi-Fi"] },
    results_count: 2, device: { os: "iOS 18", app: "ios" } },
  { user_id: 12, type: "review_posted", ts: ISODate("2026-10-19T18:00:00+04:00"),
    listing_id: 4, booking_id: 12, rating: 5, tags: ["təmiz", "qonaqpərvər", "mənzərə"],
    photos: [{ url: "https://cdn.kendim.az/reviews/12/1.jpg", w: 1280, h: 960 }] }
]);
print("Daxil edilən sənəd sayı: " + Object.keys(res.insertedIds).length);

// Sxem yoxlamasının işləməsi: icazəsiz "type" dəyəri rədd olunur
try {
  db.activity_logs.insertOne({ user_id: 7, type: "hack_attempt", ts: new Date() });
} catch (e) {
  print("GÖZLƏNİLƏN XƏTA (validator): " + e.errmsg);
}

// Tez-tez istifadə olunan sorğu üçün index: istifadəçinin son fəaliyyətləri
db.activity_logs.createIndex({ user_id: 1, ts: -1 });

// 3. SORĞU 1 — find(): filtrasiya + sıralama + proyeksiya
// Məqsəd: Quba rayonunda ən azı 2 nəfərlik və Wi-Fi şəraiti ilə edilən
// axtarışları ən yenidən köhnəyə doğru göstərmək (tələb analitikası).
print("\n--- Sorğu 1: Quba + Wi-Fi axtarışları (ən yenisi birinci) ---");
db.activity_logs.find(
  { type: "search", "filters.region": "Quba", "filters.guests": { $gte: 2 }, "filters.amenities": "Wi-Fi" },
  { _id: 0, user_id: 1, ts: 1, "filters.guests": 1, "filters.amenities": 1, results_count: 1 }
).sort({ ts: -1 }).forEach((d) => print(EJSON.stringify(d)));

// 4. SORĞU 2 — aggregate(): ən çox axtarılan şəraitlər
// Məqsəd: istifadəçilərin axtarışda ən çox seçdiyi şəraitləri tapmaq —
// ev sahiblərinə "hansı şəraiti əlavə etsəniz, daha çox görünərsiniz"
// tövsiyəsi üçün. $unwind massivi ayrı sənədlərə bölür.
print("\n--- Sorğu 2: Axtarışda ən çox istənilən şəraitlər ---");
db.activity_logs.aggregate([
  { $match: { type: "search" } },
  { $unwind: "$filters.amenities" },
  { $group: { _id: "$filters.amenities", axtaris_sayi: { $sum: 1 }, rayonlar: { $addToSet: "$filters.region" } } },
  { $sort: { axtaris_sayi: -1, _id: 1 } },
  { $project: { _id: 0, serait: "$_id", axtaris_sayi: 1, rayonlar: 1 } }
]).forEach((d) => print(EJSON.stringify(d)));

// 5. SORĞU 3 — aggregate(): platforma (cihaz) üzrə fəaliyyət və orta baxış müddəti
print("\n--- Sorğu 3: Platformalar üzrə fəaliyyət ---");
db.activity_logs.aggregate([
  { $match: { "device.app": { $exists: true } } },
  { $group: {
      _id: "$device.app",
      hadise_sayi: { $sum: 1 },
      istifadeciler: { $addToSet: "$user_id" },
      orta_baxis_san: { $avg: "$duration_sec" }
  } },
  { $project: { _id: 0, platforma: "$_id", hadise_sayi: 1,
                istifadeci_sayi: { $size: "$istifadeciler" },
                orta_baxis_san: { $round: ["$orta_baxis_san", 1] } } },
  { $sort: { hadise_sayi: -1 } }
]).forEach((d) => print(EJSON.stringify(d)));
