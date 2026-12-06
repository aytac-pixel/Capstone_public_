// Saytdakı mətnlərin tərcüməsi (AZ / EN / RU).
// Azərbaycanca mətnin özü açar kimi işlənir: m("Elanlarım") → EN-də "My listings", RU-da "Мои объявления".
// Lüğətdə olmayan mətn (məs. istifadəçinin yazdığı elan) olduğu kimi göstərilir.
import { useTranslation } from "react-i18next";
import i18n from "./config";
import en from "./dilleri/metnler.en.json";
import ru from "./dilleri/metnler.ru.json";

type Lugat = Record<string, string>;
type Deyisenler = Record<string, string | number>;

const lugetler: Record<string, Lugat> = { en, ru };

// Serverdən gələn dəyişkən hissəli mesajlar (açar + rəqəm/söz).
const QELIBLER: { re: RegExp; acar: string; ad: string }[] = [
  { re: /^Qonaq sayı maksimum (\d+)$/, acar: "Qonaq sayı maksimum {{n}}", ad: "n" },
  { re: /^Bron statusu dəyişdi: (\w+)$/, acar: "Bron statusu dəyişdi: {{s}}", ad: "s" },
];

// Supabase Auth ingiliscə xəta qaytarır: əvvəlcə azərbaycanca açara çeviririk.
const AUTH_XETALARI: [RegExp, string][] = [
  [/invalid login credentials/i, "Email və ya parol yanlışdır."],
  [/already registered|already exists/i, "Bu email artıq qeydiyyatdadır. Daxil ol bölməsinə keç."],
  [/email not confirmed/i, "Email ünvanınızı təsdiqləyin. Təsdiq linki poçtunuza göndərilib."],
  [/password should be at least/i, "Parol ən azı 8 simvol olmalıdır"],
  [/rate limit|too many requests|security purposes/i, "Çox sayda cəhd edildi. Bir az sonra yenidən yoxlayın."],
  [/new password should be different/i, "Yeni parol köhnə paroldan fərqli olmalıdır."],
  [/unable to validate email|invalid email/i, "Düzgün email daxil edin"],
  [/failed to fetch|network/i, "Serverə qoşulmaq olmadı. İnternet bağlantısını yoxlayın."],
  [/exclusion|excl/i, "Bu tarixlər artıq tutulub."],
  [/row-level security|permission denied/i, "Bu əməliyyat alınmadı. Səhifəni yeniləyib yenidən daxil olun, problem qalsa bizə yazın."],
];

const doldur = (metn: string, d?: Deyisenler) =>
  d ? metn.replace(/\{\{(\w+)\}\}/g, (_, k) => (k in d ? String(d[k]) : `{{${k}}}`)) : metn;

const tercumeEt = (dil: string, az: string, d?: Deyisenler): string => {
  if (!az) return az;
  const lugat = lugetler[dil];
  if (lugat?.[az] !== undefined || dil === "az") return doldur(lugat?.[az] ?? az, d);
  for (const q of QELIBLER) {
    const t = az.match(q.re);
    if (t) {
      const deyer = lugat?.[t[1]] ?? t[1];
      return doldur(lugat?.[q.acar] ?? q.acar, { [q.ad]: deyer });
    }
  }
  return doldur(az, d);
};

export const cariDil = () => (i18n.resolvedLanguage || i18n.language || "az").slice(0, 2);

/** Komponentdən kənarda istifadə üçün. */
export const metn = (az: string, d?: Deyisenler) => tercumeEt(cariDil(), az, d);

/** Server/Auth xətasını seçilmiş dilə çevirir. */
export const serverXetasi = (mesaj: string) => {
  const az = AUTH_XETALARI.find(([re]) => re.test(mesaj))?.[1] ?? mesaj;
  return metn(az);
};

/** Bildiriş mətnləri (bazada azərbaycanca saxlanılır). */
export const bildirisMetni = (mesaj: string) => metn(mesaj);

/** Komponent daxilində: dil dəyişəndə yenidən render olunur. */
export const useMetn = () => {
  const { i18n: inst } = useTranslation();
  const dil = (inst.resolvedLanguage || inst.language || "az").slice(0, 2);
  const m = (az: string, d?: Deyisenler) => tercumeEt(dil, az, d);
  return { m, dil };
};

/** Tarix və rəqəm formatı üçün locale. */
export const yerliKod = (dil: string) => (dil === "en" ? "en-GB" : dil === "ru" ? "ru-RU" : "az-AZ");
