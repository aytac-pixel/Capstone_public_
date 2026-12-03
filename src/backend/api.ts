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

type Cedvel<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];
export type Profil = Pick<Cedvel<"profiller">, "id" | "istifadeci_id" | "ad_soyad" | "email" | "rol">;
export type RegionXerite = Cedvel<"regionlar">;
export type Rezervasiya = Cedvel<"rezervasiyalar"> & { elan: Pick<Elan, "baslq" | "slug" | "sahib_id"> | null };
export type Elan = Omit<Cedvel<"elanlar">, "sekiller"> & { sekiller: string[] };

// Xəta mətnini istifadəçi dilinə çevir
export const xetaMetni = (e: { message: string } | null) =>
  !e ? "" : /exclusion|excl/i.test(e.message) ? "Bu tarixlər artıq tutulub." : e.message;

const bax = <T,>({ data, error }: { data: T; error: { message: string } | null }) => {
  if (error) throw new Error(xetaMetni(error));
  return data;
};

// ===== Şəkillər: DB-də açar ("home1") və ya tam URL saxlanılır =====
const SEKILLER: Record<string, string> = { home1, home2, home3, home4, home5, home6 };
export const sekilHelli = (a: string) => (/^(https?:|\/)/.test(a) ? a : SEKILLER[a] ?? home1);
const elanHelli = (r: Cedvel<"elanlar">): Elan => ({ ...r, sekiller: r.sekiller.map(sekilHelli) });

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
    supabase.from("profiller").select("id, istifadeci_id, ad_soyad, email, rol")
      .eq("istifadeci_id", istifadeci.id).maybeSingle().then(({ data }) => setProfil(data));
  }, [istifadeci?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  return { sessiya, istifadeci, profil, setProfil, yuklenir, admindir: profil?.rol === "admin" };
}

// ===== Elanlar və regionlar =====
export function useElanlar(regionSlug?: string) {
  const q = useQuery({
    queryKey: ["elanlar", regionSlug ?? ""],
    queryFn: async () => {
      let s = supabase.from("elanlar").select("*").eq("aktivdir", true);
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
    queryFn: async () => bax(await supabase.from("elanlar").select("*")
      .eq("sahib_id", sahibId!).order("yaradilma_tarixi", { ascending: false })).map(elanHelli),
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

// Elan admin təsdiqi olmadan dərhal dərc olunur (BR)
export type YeniElan = Pick<Elan, "baslq" | "tesvir" | "region" | "rayon" | "tip" | "qiymet" | "xidmetler" | "ev_sahibi"> &
  Partial<Pick<Elan, "bos_gun_baslama" | "bos_gun_bitme" | "elaqe_telefon">>;
const LATIN: Record<string, string> = { ə: "e", ı: "i", ö: "o", ü: "u", ş: "s", ç: "c", ğ: "g" };
export const slugla = (m: string) =>
  m.toLocaleLowerCase("az").replace(/[əıöüşçğ]/g, (h) => LATIN[h]).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export async function elanYarat(sahibId: string, e: YeniElan) {
  return bax(await supabase.from("elanlar").insert({
    ...e, sahib_id: sahibId, region_slug: slugla(e.rayon),
    slug: `${slugla(e.baslq)}-${Date.now().toString(36)}`, sekiller: ["home1"],
  }).select("slug").single());
}

// ===== Sevimlilər =====
export function useSevimliler() {
  const { istifadeci } = useSessiya();
  const qc = useQueryClient();
  const acar = ["sevimliler", istifadeci?.id];
  const q = useQuery({
    queryKey: acar,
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
    qc.invalidateQueries({ queryKey: acar });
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

// ===== Rezervasiyalar =====
// Məbləğ, komissiya (10%) və tarix üst-üstə düşməsi serverdə yoxlanılır.
export async function rezervasiyaEt(r: { elan_id: string; qonaq_id: string; giris: string; cixis: string; qonaq_sayi: number }) {
  return bax(await supabase.from("rezervasiyalar").insert(r).select("cem").single());
}

export function useRezervasiyalar(istifadeciId?: string) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["rezervasiyalar", istifadeciId],
    enabled: !!istifadeciId,
    queryFn: async () => bax(await supabase.from("rezervasiyalar")
      .select("*, elan:elanlar(baslq, slug, sahib_id)")
      .order("giris", { ascending: false })) as unknown as Rezervasiya[],
  });
  const statusDeyis = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "tesdiqlendi" | "redd" | "legv" }) =>
      bax(await supabase.from("rezervasiyalar").update({ status }).eq("id", id)),
    onSettled: () => qc.invalidateQueries({ queryKey: ["rezervasiyalar"] }),
  });
  const hamisi = q.data ?? [];
  return {
    menim: hamisi.filter((r) => r.qonaq_id === istifadeciId),
    gelen: hamisi.filter((r) => r.elan?.sahib_id === istifadeciId),
    yuklenir: q.isLoading,
    statusDeyis,
  };
}

export async function elanAktivlik(id: string, aktivdir: boolean) {
  return bax(await supabase.from("elanlar").update({ aktivdir }).eq("id", id));
}
