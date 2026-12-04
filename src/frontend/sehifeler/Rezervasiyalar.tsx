// Rezervasiyalarım — öz bronlarım və evlərimə gələn sorğular (BR-11..21)
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sehife, Kart, Nisan } from "@/frontend/komponentler/maket/Sehife";
import { useSessiya, useRezervasiyalar, reyYaz, type Rezervasiya } from "@/backend/api";
import { SikayetDuymesi } from "@/frontend/komponentler/forma/SikayetDuymesi";
import { useQueryClient } from "@tanstack/react-query";
import { useMetn } from "@/frontend/dil/metn";

const REZ_STATUS: Record<string, string> = {
  gozleyir: "Ev sahibinin cavabını gözləyir", tesdiqlendi: "Təsdiqlənib, ödəniş gözlənilir", odenildi: "Ödənilib",
  davam_edir: "Qalma davam edir", tamamlandi: "Tamamlanıb", kocuruldu: "Bağlanıb", mubahise: "Şikayət baxılır",
  legv: "Ləğv edilib", redd: "Rədd edilib", vaxti_kecdi: "Vaxtı keçib",
};

const Rezervasiyalar = () => {
  const qc = useQueryClient();
  const { m } = useMetn();
  const { istifadeci, profil } = useSessiya();
  const { menim, gelen, yuklenir, emeliyyat } = useRezervasiyalar(istifadeci?.id);

  const et = (id: string, status: "tesdiqlendi" | "redd" | "legv" | "ode") =>
    emeliyyat.mutate({ id, status }, { onError: (e) => toast.error(m(e.message)), onSuccess: () => toast.success(m("Yeniləndi")) });

  const RezKarti = ({ r, sahibem }: { r: Rezervasiya; sahibem: boolean }) => {
    const [rey, setRey] = useState({ ulduz: 5, metn: "" });
    const reyGonder = async () => {
      try {
        await reyYaz({ rezervasiya_id: r.id, elan_id: r.elan_id, istifadeci_id: istifadeci!.id,
          ad_soyad: profil?.ad_soyad ?? "", ulduz: rey.ulduz, metn: rey.metn });
        toast.success(m("Rəyiniz dərc olundu"));
        qc.invalidateQueries({ queryKey: ["rezervasiyalar"] });
      } catch (e) { toast.error(m((e as Error).message)); }
    };
    return (
      <Kart>
        <div className="flex-1 min-w-[220px]">
          <Link to={`/elan/${r.elan_slug}`} className="text-xl hover:text-primary">{r.elan_basliq}</Link>
          <p className="text-sm text-muted-foreground">
            {r.giris} → {r.cixis} · {m("{{n}} gecə", { n: r.gece ?? 0 })} · {m("{{n}} qonaq", { n: r.qonaq_sayi ?? 0 })} · {r.mebleg} ₼
            {sahibem && r.komissiya != null && ` (${m("komissiya")} ${r.komissiya} ₼)`}
          </p>
        </div>
        <Nisan>{m(REZ_STATUS[r.status ?? ""] ?? r.status ?? "")}</Nisan>
        {sahibem && r.status === "gozleyir" && <>
          <Button size="sm" onClick={() => et(r.id, "tesdiqlendi")}>{m("Təsdiqlə")}</Button>
          <Button size="sm" variant="outline" onClick={() => et(r.id, "redd")}>{m("Rədd et")}</Button>
        </>}
        {!sahibem && r.status === "tesdiqlendi" && <Button size="sm" onClick={() => et(r.id, "ode")}>{m("Ödə")} ({r.mebleg} ₼)</Button>}
        {["gozleyir", "tesdiqlendi", "odenildi"].includes(r.status) && (sahibem ? r.status !== "gozleyir" : true) &&
          <Button size="sm" variant="outline" onClick={() => et(r.id, "legv")}>{m("Ləğv et")}</Button>}
        {!sahibem && ["odenildi", "davam_edir", "tamamlandi"].includes(r.status) &&
          <SikayetDuymesi hedef={{ rezervasiya_id: r.id }} metn={m("Problem bildir")} />}
        {!sahibem && ["tamamlandi", "kocuruldu"].includes(r.status) && !r.rey_yazilib && (
          <div className="w-full flex flex-wrap items-center gap-2">
            <select className="h-10 rounded-md border px-2" value={rey.ulduz} onChange={(e) => setRey({ ...rey, ulduz: +e.target.value })}>
              {[5, 4, 3, 2, 1].map((u) => <option key={u} value={u}>{"★".repeat(u)}</option>)}
            </select>
            <Input className="flex-1 min-w-[200px]" placeholder={m("Rəyiniz")} value={rey.metn} onChange={(e) => setRey({ ...rey, metn: e.target.value })} />
            <Button size="sm" disabled={!rey.metn.trim()} onClick={reyGonder}>{m("Rəy yaz")}</Button>
          </div>
        )}
      </Kart>
    );
  };

  const Bolme = ({ basliq, siyahi, sahibem }: { basliq: string; siyahi: Rezervasiya[]; sahibem: boolean }) => (
    <section className="mb-12">
      <h2 className="text-2xl mb-4">{basliq}</h2>
      {siyahi.length === 0 ? <p className="text-muted-foreground">{m("Hələ heç nə yoxdur.")}</p>
        : <div className="grid gap-3">{siyahi.map((r) => <RezKarti key={r.id} r={r} sahibem={sahibem} />)}</div>}
    </section>
  );

  return (
    <Sehife basliq={m("Rezervasiyalarım")} girisLazim>
      <p className="text-sm text-muted-foreground mb-8">
        {m("Ev sahibi sorğuya 24 saat ərzində cavab verməlidir. Təsdiqdən sonra ödəniş 24 saat ərzində edilir. Pul qalma bitənə qədər platformada saxlanılır.")}
      </p>
      {yuklenir ? <p className="text-muted-foreground">{m("Yüklənir...")}</p> : <>
        <Bolme basliq={m("Mənim bronlarım")} siyahi={menim} sahibem={false} />
        <Bolme basliq={m("Evlərimə gələn sorğular")} siyahi={gelen} sahibem />
      </>}
    </Sehife>
  );
};

export default Rezervasiyalar;
