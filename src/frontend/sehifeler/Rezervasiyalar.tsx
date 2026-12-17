// Rezervasiyalarım — öz bronlarım və evlərimə gələn sorğular (BR-11..21)
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sehife, Kart, Nisan } from "@/frontend/komponentler/maket/Sehife";
import { useSessiya, useRezervasiyalar, reyYaz, qonaqCavabi, odenisKodunuTesdiqle, qarsiTerefiQiymetlendir,
  useIstifadeciReytinqi, type Rezervasiya } from "@/backend/api";
import { Textarea } from "@/components/ui/textarea";
import { SikayetDuymesi } from "@/frontend/komponentler/forma/SikayetDuymesi";
import { useQueryClient } from "@tanstack/react-query";
import { useMetn } from "@/frontend/dil/metn";

const REZ_STATUS: Record<string, string> = {
  gozleyir: "Ev sahibinin cavabını gözləyir", tesdiqlendi: "Təsdiqlənib, ödəniş gözlənilir", odenildi: "Ödənilib (pul saytda dondurulub)",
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
    const [yariPanel, setYariPanel] = useState(false);
    const [sebeb, setSebeb] = useState("");
    const [kod, setKod] = useState("");
    const [qiymet, setQiymet] = useState({ ulduz: 5, serh: "" });
    const [isleyir, setIsleyir] = useState(false);
    const qonaqReytinqi = useIstifadeciReytinqi(sahibem ? r.qonaq_id : null);
    const yenile = () => ["rezervasiyalar", "bildirisler", "istifadeci-reytinqi"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
    const icra = async (fn: () => Promise<string | void>) => {
      setIsleyir(true);
      try { const msj = await fn(); if (msj) toast.success(m(msj)); yenile(); }
      catch (e) { toast.error(m((e as Error).message)); }
      finally { setIsleyir(false); }
    };
    // Qonaq evi yoxladı: "tam" və ya "yari" → ev sahibinə kod gedir
    const cavabVer = (netice: "tam" | "yari") => icra(async () => {
      const { email } = await qonaqCavabi(r.id, netice, netice === "yari" ? sebeb : undefined);
      return email ? "Cavabınız qeydə alındı. Ev sahibinə email ilə kod göndərildi."
        : "Cavabınız qeydə alındı. Kod ev sahibinə saytdakı bildirişlə göndərildi.";
    });
    const kodGonder = () => icra(async () => {
      const n = await odenisKodunuTesdiqle(r.id, kod);
      return n === "hesab_yoxdur" ? "Kod təsdiqləndi. Pulu almaq üçün Elanlarım bölməsində ödəniş hesabınızı əlavə edin."
        : "Kod təsdiqləndi. Ödəniş hesabınıza köçürüldü.";
    });
    const qiymetGonder = () => icra(async () => {
      await qarsiTerefiQiymetlendir(r.id, qiymet.ulduz, qiymet.serh);
      return "Qiymətiniz qeydə alındı";
    });
    const qaldiBitib = ["tamamlandi", "kocuruldu"].includes(r.status ?? "")
      || (["davam_edir", "mubahise"].includes(r.status ?? "") && !!r.cixis && r.cixis <= new Date().toISOString().slice(0, 10));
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
          {sahibem && (
            <p className="text-sm">
              {m("Qonaq")}: <b>{r.qonaq_adi || m("Qonaq")}</b>{" "}
              {qonaqReytinqi && qonaqReytinqi.say > 0
                ? <span className="text-muted-foreground">· <span className="text-gold">★</span> {qonaqReytinqi.reyting} ({m("{{n}} qiymət", { n: qonaqReytinqi.say })})</span>
                : <span className="text-muted-foreground">· {m("Hələ qiymətləndirilməyib")}</span>}
            </p>
          )}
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
        {/* Giriş günü: qonaq evi yoxlayır */}
        {!sahibem && ["davam_edir", "tamamlandi"].includes(r.status ?? "") && !r.qonaq_cavabi && (
          <div className="w-full rounded-xl bg-primary/5 ring-1 ring-primary/20 p-4 space-y-3">
            <p className="text-sm">
              {m("Evə daxil ola bilərsiniz. Evin elanda yazılmış imkanlarını (elektrik, su təchizatı və s.) yoxlayın və nəticəni bildirin. Seçiminizdən sonra ev sahibinə ödənişi almaq üçün kod göndəriləcək.")}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={isleyir} onClick={() => cavabVer("tam")}>{m("Hər şey tamdır, pul ödənsin")}</Button>
              <Button size="sm" variant="outline" disabled={isleyir} onClick={() => setYariPanel(!yariPanel)}>
                {m("Hər şey tam deyil (yarı ödəniş)")}
              </Button>
            </div>
            {yariPanel && (
              <div className="space-y-2">
                <Textarea rows={3} placeholder={m("Səbəbi yazın: nə işləmir və ya elanda yazılandan fərqlidir?")}
                  value={sebeb} onChange={(e) => setSebeb(e.target.value)} />
                <Button size="sm" variant="destructive" disabled={isleyir || sebeb.trim().length < 3} onClick={() => cavabVer("yari")}>
                  {m("Səbəbi göndər")}
                </Button>
              </div>
            )}
          </div>
        )}
        {!sahibem && r.qonaq_cavabi && r.status !== "kocuruldu" && (
          <p className="w-full text-sm text-muted-foreground">
            {r.qonaq_cavabi === "tam" ? m("Siz hər şeyin tam olduğunu təsdiqlədiniz.") : m("Siz yarı ödəniş seçdiniz.")}{" "}
            {m("Ev sahibi kodu daxil edəndə ödəniş ona köçürüləcək.")}
          </p>
        )}

        {/* Ev sahibi: giriş günü və kod */}
        {sahibem && r.status === "davam_edir" && !r.qonaq_cavabi && (
          <p className="w-full text-sm rounded-xl bg-muted p-3">
            {m("Bu gün qonaq gəlir. Qonaq evi yoxladıqdan sonra email-inizə kod gələcək: ödənişi əldə etmək üçün kodu burada daxil edin.")}
          </p>
        )}
        {sahibem && r.qonaq_cavabi && !r.kod_istifade_olunub && (
          <div className="w-full rounded-xl bg-primary/5 ring-1 ring-primary/20 p-4 space-y-2">
            <p className="text-sm">
              {r.qonaq_cavabi === "tam"
                ? m("Qonaq hər şeyin qaydasında olduğunu təsdiqlədi.")
                : <>{m("Qonaq hər şeyin tam olmadığını bildirdi (yarı ödəniş).")} {m("Səbəb")}: <i>{r.qonaq_sebebi}</i></>}
            </p>
            <p className="text-sm text-muted-foreground">{m("Ödənişi əldə etmək üçün email-inizə gələn kodu daxil edin.")}</p>
            <div className="flex flex-wrap gap-2">
              <Input className="w-40 tracking-widest" inputMode="numeric" maxLength={6} placeholder="000000"
                value={kod} onChange={(e) => setKod(e.target.value.replace(/\D/g, ""))} />
              <Button size="sm" disabled={isleyir || kod.length !== 6} onClick={kodGonder}>{m("Təsdiqlə və ödənişi al")}</Button>
            </div>
          </div>
        )}
        {sahibem && r.status === "kocuruldu" && r.qonaq_cavabi === "yari" && (
          <p className="w-full text-sm text-muted-foreground">{m("Yarı ödəniş edildi, bu reytinqinizi aşağı saldı.")}</p>
        )}

        {/* Qalma bitəndən sonra qarşılıqlı qiymətləndirmə */}
        {qaldiBitib && !r.menim_qiymetim_var && (
          <div className="w-full flex flex-wrap items-center gap-2">
            <span className="text-sm">{sahibem ? m("Qonağı qiymətləndir:") : m("Ev sahibini qiymətləndir:")}</span>
            <select className="h-10 rounded-md border px-2" value={qiymet.ulduz} onChange={(e) => setQiymet({ ...qiymet, ulduz: +e.target.value })}>
              {[5, 4, 3, 2, 1].map((u) => <option key={u} value={u}>{"★".repeat(u)}</option>)}
            </select>
            <Input className="flex-1 min-w-[200px]" placeholder={m("Şərh (istəyə görə)")} value={qiymet.serh}
              onChange={(e) => setQiymet({ ...qiymet, serh: e.target.value })} />
            <Button size="sm" disabled={isleyir} onClick={qiymetGonder}>{m("Qiymətləndir")}</Button>
          </div>
        )}
        {!sahibem && ["tamamlandi", "kocuruldu"].includes(r.status) && !r.rey_yazilib && (
          <div className="w-full flex flex-wrap items-center gap-2">
            <select className="h-10 rounded-md border px-2" value={rey.ulduz} onChange={(e) => setRey({ ...rey, ulduz: +e.target.value })}>
              {[5, 4, 3, 2, 1].map((u) => <option key={u} value={u}>{"★".repeat(u)}</option>)}
            </select>
            <Input className="flex-1 min-w-[200px]" placeholder={m("Rəyiniz")} value={rey.metn} onChange={(e) => setRey({ ...rey, metn: e.target.value })} />
            <Button size="sm" disabled={!rey.metn.trim()} onClick={reyGonder}>{m("Evə rəy yaz")}</Button>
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
        {m("Ev sahibi sorğuya 24 saat ərzində cavab verməlidir. Təsdiqdən sonra ödəniş 24 saat ərzində edilir. Pul saytda dondurulur: giriş günü qonaq evi yoxlayır, ev sahibi email-inə gələn kodu daxil edəndə pul onun hesabına köçürülür.")}
      </p>
      {yuklenir ? <p className="text-muted-foreground">{m("Yüklənir...")}</p> : <>
        <Bolme basliq={m("Mənim bronlarım")} siyahi={menim} sahibem={false} />
        <Bolme basliq={m("Evlərimə gələn sorğular")} siyahi={gelen} sahibem />
      </>}
    </Sehife>
  );
};

export default Rezervasiyalar;
