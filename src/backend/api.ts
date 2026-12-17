// Kəndim backend qatı: bütün Supabase oxu/yazı əməliyyatları bir yerdə.
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session, User } from "@supabase/supabase-js";
import { supabase, type Database } from "@/backend/supabase";
import home1 from "@/frontend/medialar/evler/home1.jpg";
import home2 from "@/frontend/medialar/evler/home2.jpg";
import home3 from "@/frontend/medialar/evler/home3.jpg";
import home4 from "@/frontend/medialar/evler/home4.jpg";
import home5 from "@/frontend/medialar/evler/home5.jpg";
import home6 from "@/frontend/medialar/evler/home6.jpg";

type Sxem = Database["public"];
type Cedvel<T extends keyof Sxem["Tables"]> = Sxem["Tables"][T]["Row"];
export type Profil = Pick<Cedvel<"profiller">, "id" | "istifadeci_id" | "ad_soyad" | "email" | "telefon" | "rol" | "status">;
export type RegionXerite = Cedvel<"regionlar">;
export type Rezervasiya = Sxem["Views"]["rezervasiya_detallari"]["Row"];
export type Elan = Cedvel<"elanlar">;
export type Rey = Cedvel<"reyler">;
export type Mesaj = Cedvel<"mesajlar">;
export type Sikayet = Cedvel<"sikayetler">;
export type Bildiris = Cedvel<"bildirisler">;

// Server xətasını istifadəçi dilinə çevir
export const xetaMetni = (e: { message: string } | null) =>
  !e ? "" : /exclusion|excl/i.test(e.message) ? "Bu tarixlər artıq tutulub." : e.message;

const bax = <T,>({ data, error }: { data: T; error: { message: string } | null }) => {
  if (error) throw new Error(xetaMetni(error));
  return data;
};

// Mutasiyadan sonra bu açarlarla başlayan sorğular yenilənir
const useYenile = () => {
  const qc = useQueryClient();
  return (...acarlar: string[]) => acarlar.forEach((a) => qc.invalidateQueries({ queryKey: [a] }));
};

// ===== Şəkillər: DB-də açar ("home1") və ya tam URL saxlanılır =====
const SEKILLER: Record<string, string> = { home1, home2, home3, home4, home5, home6 };
export const sekilHelli = (a: string) => (/^(https?:|\/)/.test(a) ? a : SEKILLER[a] ?? home1);
const elanHelli = (r: Elan): Elan => ({ ...r, sekiller: r.sekiller.map(sekilHelli) });

export async function sekilYukle(istifadeciId: string, fayl: File) {
  const yol = `${istifadeciId}/${Date.now()}-${fayl.name.replace(/[^\w.-]/g, "_")}`;
  bax(await supabase.storage.from("ev-sekilleri").upload(yol, fayl));
  return supabase.storage.from("ev-sekilleri").getPublicUrl(yol).data.publicUrl;
}

// ===== Sessiya =====
export function useSessiya() {
  const [sessiya, setSessiya] = useState<Session | null>(null);
  const [yuklenir, setYuklenir] = useState(true);
  const [profil, setProfil] = useState<Profil | null>(null);
  const istifadeci: User | null = sessiya?.user ?? null;

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSessiya(s));
    supabase.auth.getSession().then(({ data }) => { setSessiya(data.session); setYuklenir(false); });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!istifadeci) return setProfil(null);
    supabase.from("profiller").select("id, istifadeci_id, ad_soyad, email, telefon, rol, status")
      .eq("istifadeci_id", istifadeci.id).maybeSingle().then(({ data }) => setProfil(data));
  }, [istifadeci?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  return { sessiya, istifadeci, profil, setProfil, yuklenir, admindir: profil?.rol === "admin" };
}

// ===== Elanlar və regionlar =====
export function useElanlar(regionSlug?: string) {
  const q = useQuery({
    queryKey: ["elanlar", regionSlug ?? ""],
    queryFn: async () => {
      let s = supabase.from("elanlar").select("*").eq("status", "aktiv");
      if (regionSlug) s = s.eq("region_slug", regionSlug);
      return bax(await s.order("reyting", { ascending: false })).map(elanHelli);
    },
  });
  return { elanlar: q.data ?? [], yuklenir: q.isLoading, xeta: q.error?.message ?? null };
}

export function useElan(slug?: string) {
  const q = useQuery({
    queryKey: ["elan", slug],
    enabled: !!slug,
    queryFn: async () => {
      const r = bax(await supabase.from("elanlar").select("*").eq("slug", slug!).maybeSingle());
      return r ? elanHelli(r) : null;
    },
  });
  return { elan: q.data ?? null, yuklenir: !!slug && q.isLoading };
}

export function useElanlarim(sahibId?: string) {
  const q = useQuery({
    queryKey: ["elanlarim", sahibId],
    enabled: !!sahibId,
    queryFn: async () => bax(await supabase.from("elanlar").select("*").eq("sahib_id", sahibId!)
      .neq("status", "silinib").order("yaradilma_tarixi", { ascending: false })).map(elanHelli),
  });
  return { elanlar: q.data ?? [], yuklenir: q.isLoading };
}

export function useRegionlar() {
  const q = useQuery({
    queryKey: ["regionlar"],
    queryFn: async () => bax(await supabase.from("regionlar").select("*").order("sira")),
  });
  return { regionlar: q.data ?? [], yuklenir: q.isLoading };
}

const LATIN: Record<string, string> = { ə: "e", ı: "i", ö: "o", ü: "u", ş: "s", ç: "c", ğ: "g" };
export const slugla = (m: string) =>
  m.toLocaleLowerCase("az").replace(/[əıöüşçğ]/g, (h) => LATIN[h]).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// BR-09: elan admin təsdiqi olmadan dərhal dərc olunur
export type YeniElan = Pick<Elan, "baslq" | "tesvir" | "region" | "rayon" | "tip" | "qiymet" | "qonaq" | "yatag"
  | "unvan" | "xidmetler" | "sekiller" | "ev_sahibi" | "metr"> & { otaqlar: Otaq[] };

// Evin otaqları: növü və sahəsi (m²)
export type Otaq = { nov: string; kvadrat: number };
export const OTAQ_NOVLERI = ["Yataq otağı", "Uşaq otağı", "Böyük otaq (qonaq otağı)", "Mətbəx", "Vanna otağı",
  "Tualet", "Eyvan / veranda", "Zal", "Digər"];
export const otaqlariOxu = (e: Pick<Elan, "otaqlar">): Otaq[] =>
  Array.isArray(e.otaqlar) ? (e.otaqlar as unknown as Otaq[]).filter((o) => o && typeof o.nov === "string") : [];
export async function elanYarat(sahibId: string, e: YeniElan) {
  return bax(await supabase.from("elanlar").insert({
    ...e, sahib_id: sahibId, region_slug: slugla(e.rayon), slug: `${slugla(e.baslq)}-${Date.now().toString(36)}`,
  }).select("slug").single());
}

// Elanın redaktəsi (yalnız sahibi; reytinq və s. serverdə qorunur)
export async function elanYenile(id: string, e: YeniElan) {
  return bax(await supabase.from("elanlar").update({
    ...e, region_slug: slugla(e.rayon),
  }).eq("id", id).select("slug").single());
}

export async function elanStatus(id: string, status: "aktiv" | "gizli" | "silinib") {
  return bax(await supabase.from("elanlar").update({ status }).eq("id", id));
}

export async function tarixBagla(elanId: string, baslama: string, bitme: string) {
  return bax(await supabase.from("elan_bloklari").insert({ elan_id: elanId, baslama, bitme }));
}

// ===== Sevimlilər =====
export function useSevimliler() {
  const { istifadeci } = useSessiya();
  const yenile = useYenile();
  const q = useQuery({
    queryKey: ["sevimliler", istifadeci?.id],
    enabled: !!istifadeci,
    queryFn: async () => new Set(bax(await supabase.from("sevimliler")
      .select("elan_id").eq("istifadeci_id", istifadeci!.id)).map((r) => r.elan_id)),
  });
  const idler = q.data ?? new Set<string>();

  const deyis = async (elanId: string, elave: boolean) => {
    if (!istifadeci) return false;
    const t = supabase.from("sevimliler");
    bax(await (elave
      ? t.insert({ istifadeci_id: istifadeci.id, elan_id: elanId })
      : t.delete().eq("istifadeci_id", istifadeci.id).eq("elan_id", elanId)));
    yenile("sevimliler");
    return true;
  };

  return {
    idler,
    yuklenir: q.isLoading,
    elaveEt: (id: string) => deyis(id, true),
    cixar: (id: string) => deyis(id, false),
    dey: (id: string) => deyis(id, !idler.has(id)),
  };
}

// ===== Rezervasiyalar və ödəniş =====
// Qiymət, komissiya, tarix və tutum yoxlaması serverdədir.
export async function rezervasiyaEt(r: { elan_id: string; qonaq_id: string; giris: string; cixis: string; qonaq_sayi: number }) {
  return bax(await supabase.from("rezervasiyalar").insert(r).select("id").single());
}

export function useRezervasiyalar(istifadeciId?: string) {
  const yenile = useYenile();
  const q = useQuery({
    queryKey: ["rezervasiyalar", istifadeciId],
    enabled: !!istifadeciId,
    queryFn: async () => {
      await supabase.rpc("rezervasiyalari_yenile"); // vaxtı keçmiş statusları yenilə (BR-14..16)
      return bax(await supabase.from("rezervasiya_detallari").select("*").order("giris", { ascending: false }));
    },
  });
  const emeliyyat = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "tesdiqlendi" | "redd" | "legv" | "ode" }) =>
      status === "ode"
        ? bax(await supabase.rpc("rezervasiyani_ode", { _rez: id }))
        : bax(await supabase.from("rezervasiyalar").update({ status }).eq("id", id)),
    onSettled: () => yenile("rezervasiyalar", "bildirisler", "istifadeci-reytinqi"),
  });
  const hamisi = q.data ?? [];
  return {
    menim: hamisi.filter((r) => r.qonaq_id === istifadeciId),
    gelen: hamisi.filter((r) => r.sahib_id === istifadeciId),
    yuklenir: q.isLoading,
    emeliyyat,
  };
}

export async function evSahibiTelefonu(elanId: string) {
  return bax(await supabase.rpc("ev_sahibi_telefonu", { _elan: elanId }));
}

export async function odenisHesabiYaz(istifadeciId: string, hesab_sahibi: string, hesab_nomresi: string) {
  bax(await supabase.from("odenis_hesablari").update({ aktivdir: false }).eq("istifadeci_id", istifadeciId));
  return bax(await supabase.from("odenis_hesablari").insert({ istifadeci_id: istifadeciId, hesab_sahibi, hesab_nomresi }));
}

export function useAktivHesab(istifadeciId?: string) {
  const q = useQuery({
    queryKey: ["hesab", istifadeciId],
    enabled: !!istifadeciId,
    queryFn: async () => bax(await supabase.from("odenis_hesablari").select("hesab_sahibi, hesab_nomresi")
      .eq("istifadeci_id", istifadeciId!).eq("aktivdir", true).maybeSingle()),
  });
  return { hesab: q.data ?? null, yuklenir: q.isLoading };
}

// ===== Giriş günü yoxlaması və kodla ödəniş =====
// Qonaq evi yoxlayır: "tam" (hər şey qaydasındadır) və ya "yari" (səbəblə).
// Kod ev sahibinin email-inə Edge Function ilə gedir; email işləməsə saytda bildirişlə çatdırılır.
export async function qonaqCavabi(rez: string, netice: "tam" | "yari", sebeb?: string) {
  bax(await supabase.rpc("qonaq_cavabi", { _rez: rez, _netice: netice, _sebeb: sebeb ?? undefined }));
  const { data, error } = await supabase.functions.invoke("odenis-kodu-email", { body: { rezervasiya_id: rez } });
  if (error || !data || data.xeta) {
    await supabase.rpc("odenis_kodu_gonderildi", { _rez: rez, _email_ile: false });
    return { email: false };
  }
  return { email: !!data.email };
}

export async function odenisKodunuTesdiqle(rez: string, kod: string) {
  return bax(await supabase.rpc("odenis_kodunu_tesdiqle", { _rez: rez, _kod: kod }));
}

// ===== Qarşılıqlı qiymətləndirmə (qonaq ↔ ev sahibi) =====
export async function qarsiTerefiQiymetlendir(rez: string, ulduz: number, serh: string) {
  return bax(await supabase.rpc("qarsi_terefi_qiymetlendir", { _rez: rez, _ulduz: ulduz, _serh: serh }));
}

export function useIstifadeciReytinqi(id?: string | null) {
  const q = useQuery({
    queryKey: ["istifadeci-reytinqi", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("istifadeci_reytinqi", { _id: id! });
      return error ? null : (data?.[0] ?? null);
    },
  });
  return q.data ?? null;
}

// ===== Rəylər (BR-21) =====
export function useReyler(elanId?: string) {
  const q = useQuery({
    queryKey: ["reyler", elanId ?? ""],
    queryFn: async () => {
      let s = supabase.from("reyler").select("*").eq("status", "gorunur");
      if (elanId) s = s.eq("elan_id", elanId);
      return bax(await s.order("yaradilma_tarixi", { ascending: false }).limit(elanId ? 50 : 6));
    },
  });
  return { reyler: q.data ?? [], yuklenir: q.isLoading };
}

export async function reyYaz(r: { rezervasiya_id: string; elan_id: string; istifadeci_id: string; ad_soyad: string; ulduz: number; metn: string }) {
  return bax(await supabase.from("reyler").insert(r));
}

// ===== Şikayət (BR-20, 25, 26) =====
export type SikayetHedefi = Partial<Pick<Sikayet, "elan_id" | "rey_id" | "mesaj_id" | "rezervasiya_id">>;
export async function sikayetEt(sikayetciId: string, hedef: SikayetHedefi, sebeb: string) {
  return bax(await supabase.from("sikayetler").insert({ sikayetci_id: sikayetciId, sebeb, ...hedef }));
}

// ===== Söhbət (BR-23) =====
export async function sohbetAc(elanId: string, qonaqId: string) {
  const movcud = bax(await supabase.from("sohbetler").select("id").eq("elan_id", elanId).eq("qonaq_id", qonaqId).maybeSingle());
  return movcud?.id ?? bax(await supabase.from("sohbetler").insert({ elan_id: elanId, qonaq_id: qonaqId }).select("id").single()).id;
}

type SohbetSetri = Cedvel<"sohbetler"> & {
  elan: Pick<Elan, "baslq" | "slug" | "sahib_id" | "ev_sahibi" | "sekiller"> | null;
  mesajlar: Pick<Mesaj, "metn" | "gonderilme_tarixi" | "gonderen_id" | "oxunma_tarixi">[];
};
export type Sohbet = SohbetSetri & {
  menimElanim: boolean;          // mən ev sahibiyəm
  qarsiTerefAdi: string | null;  // qarşı tərəfin adı (bilinmirsə null)
  sonMesaj: SohbetSetri["mesajlar"][number] | null;
  oxunmamis: number;
};

// Söhbət siyahısı: hər söhbət üçün son mesaj, oxunmamış sayı və qarşı tərəfin adı
export function useSohbetler(istifadeciId?: string) {
  const q = useQuery({
    queryKey: ["sohbetler", istifadeciId],
    enabled: !!istifadeciId,
    refetchInterval: 15000,
    queryFn: async (): Promise<Sohbet[]> => {
      const setirler = bax(await supabase.from("sohbetler")
        .select("*, elan:elanlar(baslq, slug, sahib_id, ev_sahibi, sekiller), mesajlar(metn, gonderilme_tarixi, gonderen_id, oxunma_tarixi)")
      ) as unknown as SohbetSetri[];
      // Adlar üçün SQL funksiyası (mesajlasma.sql); yoxdursa adsız davam edirik
      const adlar = new Map<string, { qonaq_adi: string | null; ev_sahibi_adi: string | null }>();
      const { data } = await supabase.rpc("sohbet_adlari" as never);
      for (const r of (data as { sohbet_id: string; qonaq_adi: string | null; ev_sahibi_adi: string | null }[] | null) ?? []) adlar.set(r.sohbet_id, r);
      return setirler.map((s) => {
        const menimElanim = s.elan?.sahib_id === istifadeciId;
        const siralanmis = [...(s.mesajlar ?? [])].sort((a, b) => a.gonderilme_tarixi.localeCompare(b.gonderilme_tarixi));
        const ad = adlar.get(s.id);
        return {
          ...s,
          elan: s.elan ? { ...s.elan, sekiller: (s.elan.sekiller ?? []).map(sekilHelli) } : null,
          menimElanim,
          qarsiTerefAdi: menimElanim ? ad?.qonaq_adi ?? null : ad?.ev_sahibi_adi ?? s.elan?.ev_sahibi ?? null,
          sonMesaj: siralanmis.at(-1) ?? null,
          oxunmamis: siralanmis.filter((m) => m.gonderen_id !== istifadeciId && !m.oxunma_tarixi).length,
        };
      })
        // Ev sahibi boş söhbəti görmür (qonaq hələ heç nə yazmayıb)
        .filter((s) => !s.menimElanim || s.sonMesaj)
        .sort((a, b) => (b.sonMesaj?.gonderilme_tarixi ?? b.yaradilma_tarixi).localeCompare(a.sonMesaj?.gonderilme_tarixi ?? a.yaradilma_tarixi));
    },
  });
  return { sohbetler: q.data ?? [], yuklenir: q.isLoading };
}

// Bütün söhbətlərdə oxunmamış mesaj sayı (menyu və profil üçün)
export function useOxunmamisMesajlar(istifadeciId?: string) {
  const q = useQuery({
    queryKey: ["mesajlar", "oxunmamis", istifadeciId],
    enabled: !!istifadeciId,
    refetchInterval: 30000,
    queryFn: async () => {
      const { count, error } = await supabase.from("mesajlar").select("id", { count: "exact", head: true })
        .neq("gonderen_id", istifadeciId!).is("oxunma_tarixi", null);
      return error ? 0 : count ?? 0;
    },
  });
  return q.data ?? 0;
}

export function useMesajlar(sohbetId?: string, istifadeciId?: string) {
  const yenile = useYenile();
  const q = useQuery({
    queryKey: ["mesajlar", sohbetId],
    enabled: !!sohbetId,
    refetchInterval: 5000,
    queryFn: async () => bax(await supabase.from("mesajlar").select("*").eq("sohbet_id", sohbetId!).order("gonderilme_tarixi")),
  });
  const gonder = async (gonderenId: string, metn: string) => {
    bax(await supabase.from("mesajlar").insert({ sohbet_id: sohbetId!, gonderen_id: gonderenId, metn }));
    yenile("mesajlar", "sohbetler");
  };
  // Açıq söhbətdə qarşı tərəfin mesajları oxundu sayılır
  const oxunmamisVar = (q.data ?? []).some((x) => x.gonderen_id !== istifadeciId && !x.oxunma_tarixi);
  useEffect(() => {
    if (!sohbetId || !istifadeciId || !oxunmamisVar) return;
    supabase.from("mesajlar").update({ oxunma_tarixi: new Date().toISOString() })
      .eq("sohbet_id", sohbetId).neq("gonderen_id", istifadeciId).is("oxunma_tarixi", null)
      .then(({ error }) => { if (!error) yenile("mesajlar", "sohbetler"); });
  }, [sohbetId, istifadeciId, oxunmamisVar]); // eslint-disable-line react-hooks/exhaustive-deps
  return { mesajlar: q.data ?? [], gonder, yuklenir: q.isLoading };
}

// ===== Bildirişlər (BR-27) =====
export function useBildirisler(istifadeciId?: string) {
  const yenile = useYenile();
  const q = useQuery({
    queryKey: ["bildirisler", istifadeciId],
    enabled: !!istifadeciId,
    refetchInterval: 30000,
    queryFn: async () => bax(await supabase.from("bildirisler").select("*").order("yaradilma_tarixi", { ascending: false }).limit(50)),
  });
  const hamisiniOxu = async () => {
    bax(await supabase.from("bildirisler").update({ oxunub: true }).eq("istifadeci_id", istifadeciId!).eq("oxunub", false));
    yenile("bildirisler");
  };
  const bildirisler = q.data ?? [];
  return { bildirisler, oxunmamis: bildirisler.filter((b) => !b.oxunub).length, hamisiniOxu };
}

// ===== Admin (BR-04, 17, 21, 25, 28) =====
type Cavab = PromiseLike<{ data: unknown; error: { message: string } | null }>;
export function useAdmin(aktiv: boolean) {
  const yenile = useYenile();
  const sorgu = <T,>(acar: string, fn: () => Promise<T>) => ({ queryKey: ["admin", acar], enabled: aktiv, queryFn: fn });
  const statistika = useQuery(sorgu("statistika", async () => bax(await supabase.rpc("admin_statistika")) as Record<string, number>));
  const sikayetler = useQuery(sorgu("sikayetler", async () => bax(await supabase.from("sikayetler").select("*").order("yaradilma_tarixi", { ascending: false }))));
  const istifadeciler = useQuery(sorgu("istifadeciler", async () => bax(await supabase.from("profiller").select("*").order("yaradilma_tarixi", { ascending: false }))));
  const audit = useQuery(sorgu("audit", async () => bax(await supabase.from("audit_jurnali").select("*").order("id", { ascending: false }).limit(30))));
  const komissiya = useQuery(sorgu("komissiya", async () => bax(await supabase.from("komissiya_ayarlari").select("*").order("quvvede_tarixi", { ascending: false }))));

  const et = async (p: Cavab) => { bax(await p); yenile("admin", "elanlar", "reyler"); };
  return {
    statistika: statistika.data, sikayetler: sikayetler.data ?? [], istifadeciler: istifadeciler.data ?? [],
    audit: audit.data ?? [], komissiya: komissiya.data ?? [],
    sikayetHellEt: (id: string, status: "helledildi" | "redd", qerar: string) =>
      et(supabase.from("sikayetler").update({ status, qerar }).eq("id", id)),
    istifadeciStatus: (id: string, status: "aktiv" | "bloklanib") => et(supabase.from("profiller").update({ status }).eq("id", id)),
    elanStatus: (id: string, status: "aktiv" | "gizli") => et(supabase.from("elanlar").update({ status }).eq("id", id)),
    reyStatus: (id: string, status: "gorunur" | "gizli") => et(supabase.from("reyler").update({ status }).eq("id", id)),
    komissiyaYaz: (faiz: number) => et(supabase.from("komissiya_ayarlari").insert({ faiz })),
  };
}
