# Kəndim: yeni kompüterdə quraşdırma

## 1. Lazım olan proqramlar

- [Git](https://git-scm.com/downloads)
- [Node.js](https://nodejs.org/) 20 və ya daha yeni (npm onunla gəlir)
- Kod redaktoru (məs. VS Code)

## 2. Layihəni götürmək

```bash
git clone https://github.com/aytac-pixel/Capstone_public_.git
cd Capstone_public_
npm install
```

## 3. `.env`

`.env` faylı repodadır, ayrıca yaratmaq lazım deyil. İçində yalnız açıq (publishable) açar var:

```
VITE_SUPABASE_PROJECT_ID="peexihzjpjjtwctouxzc"
VITE_SUPABASE_URL="https://peexihzjpjjtwctouxzc.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="sb_publishable_..."
```

`service_role` (gizli) açarını heç vaxt bu fayla və ya repoya yazma: repo hamıya açıqdır.

## 4. Lokal işə salmaq

```bash
npm run dev      # http://localhost:8080 (və ya terminalda göstərilən ünvan)
npm run build    # yoxlama üçün tam build
npm run lint
```

## 5. Supabase (verilənlər bazası)

- Layihə: `peexihzjpjjtwctouxzc` (supabase.com → Dashboard).
- Bütün SQL fayllarını **SQL Editor**-da işə salırıq (Supabase CLI istifadə olunmur).

| Fayl | Nə vaxt |
|------|---------|
| `supabase/kendim_tam_sxem.sql` | Boş, yeni Supabase layihəsi üçün: bütün cədvəllər, RLS, trigger-lər (BR-01..BR-30) bir faylda. |
| `supabase/migrations/20261206120000_mesajlasma.sql` | Tam sxemdən sonra: mesajlaşma (oxunmamış mesajlar, `sohbet_adlari()`). Təkrar işə salmaq olar. |
| `supabase/migrations/20261206220000_mesajlasma_duzelis.sql` | Ondan sonra: söhbət açılarkən RLS xətasının düzəlişi. |
| `supabase/migrations/20261217120000_elan_redakte_odenis_kodu.sql` | Ondan sonra: elan redaktəsi, otaqlar (növ + m²), giriş günü yoxlaması, kodla ödəniş, qarşılıqlı reytinq. Təkrar işə salmaq olar. |
| `supabase/seed/demo_elanlar.sql` | İstəyə görə: 5 demo elan (Şəki, Qəbələ, Lahıc, Xınalıq, Quba). Sahibi bazadakı ilk qeydiyyatlı istifadəçidir, ona görə əvvəlcə saytda qeydiyyatdan keç. |

Hazırkı layihədə bunların hamısı artıq işə salınıb; yeni kompüterdə bazaya heç nə etmək lazım deyil.
`supabase/migrations/` qovluğu dəyişikliklərin tarixçəsidir, `kendim_tam_sxem.sql` isə onların (mesajlaşmadan əvvəlki) birləşməsidir.

### Ödəniş kodu email-i (Edge Function)

Qonaq evi yoxlayanda ev sahibinə 6 rəqəmli kod gedir. Email üçün `supabase/functions/odenis-kodu-email/index.ts`:

1. Supabase → Edge Functions → Deploy a new function → adı `odenis-kodu-email`, faylın məzmununu yapışdır.
2. [resend.com](https://resend.com)-da pulsuz hesab aç, API açarı al.
3. Supabase → Edge Functions → Secrets: `RESEND_API_KEY` = açar (istəyə görə `EMAIL_FROM`).

Funksiya qurulmayıbsa və ya email getmirsə, kod ev sahibinə saytdakı **Bildirişlər** bölməsində göstərilir, axın dayanmır.
Qeyd: Resend-in test göndəricisi (`onboarding@resend.dev`) yalnız Resend hesabının öz email-inə göndərir; hamıya getməsi üçün Resend-də öz domenini təsdiqlə.

## 6. Deploy

`main` branch-ına hər push GitHub Actions (`.github/workflows/deploy.yml`) ilə avtomatik olaraq
https://aytac-pixel.github.io/Capstone_public_/ ünvanına çıxır. Əl ilə heç nə etmək lazım deyil;
nəticəni repoda **Actions** bölməsində görmək olar.

İş qaydası: dəyişikliklər birbaşa `main`-ə push olunur.

## 7. Kodun quruluşu (qısa)

- `src/backend/api.ts` — Supabase ilə bütün əlaqə bir yerdədir.
- `src/frontend/dil/` — üç dil (AZ / EN / RU).
- Səhifələr: `/elanlar`, `/evini-yerlesdir`, `/missiyamiz`, `/haqqimizda`, `/faq`, `/mesajlar`, `/bildirisler`, `/admin`, `/sifre-berpa`.

### Dil (tərcümə) mexanizmi

Yeni mətn əlavə edəndə:

```tsx
const { m } = useMetn();
<h1>{m("Elanlarım")}</h1>
```

Sonra eyni azərbaycanca mətni açar kimi hər iki lüğətə yaz:

- `src/frontend/dil/dilleri/metnler.en.json` → `"Elanlarım": "My listings"`
- `src/frontend/dil/dilleri/metnler.ru.json` → `"Elanlarım": "Мои объявления"`

Lüğətdə olmayan mətn olduğu kimi (azərbaycanca) göstərilir. Köhnə `t("...")` açarları (`az/en/ru.json`) də işləyir.

## 8. Qeydlər

- Komissiya 10%-dir, ev sahibinin qazancından çıxılır; qonaq elandakı qiyməti ödəyir.
- FAQ-dakı WhatsApp/telefon nömrəsi (`+994500000000`) hələ nümunədir.
