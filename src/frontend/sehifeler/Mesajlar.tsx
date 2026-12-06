// Mesajlar — elan üzrə qonaq və ev sahibi arasında iki tərəfli söhbət (BR-23)
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, MessageCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Sehife } from "@/frontend/komponentler/maket/Sehife";
import { SikayetDuymesi } from "@/frontend/komponentler/forma/SikayetDuymesi";
import { useSessiya, useSohbetler, useMesajlar, type Sohbet } from "@/backend/api";
import { serverXetasi, useMetn, yerliKod } from "@/frontend/dil/metn";

const basHerf = (ad: string | null) => (ad?.trim()?.[0] ?? "?").toLocaleUpperCase("az-AZ");

const Mesajlar = () => {
  const [params, setParams] = useSearchParams();
  const { m, dil } = useMetn();
  const { istifadeci } = useSessiya();
  const { sohbetler, yuklenir } = useSohbetler(istifadeci?.id);
  const secilmisId = params.get("s");
  const secilmis = sohbetler.find((s) => s.id === secilmisId) ?? null;
  const { mesajlar, gonder } = useMesajlar(secilmis?.id, istifadeci?.id);
  const [metn, setMetn] = useState("");
  const [gonderilir, setGonderilir] = useState(false);
  const sonRef = useRef<HTMLDivElement>(null);

  // Kompüterdə ilk söhbəti avtomatik aç
  useEffect(() => {
    if (!secilmisId && sohbetler.length && window.matchMedia("(min-width: 768px)").matches) {
      setParams({ s: sohbetler[0].id }, { replace: true });
    }
  }, [secilmisId, sohbetler, setParams]);

  useEffect(() => { sonRef.current?.scrollIntoView({ block: "end" }); }, [mesajlar.length, secilmis?.id]);

  const terefAdi = (s: Sohbet) => s.qarsiTerefAdi ?? (s.menimElanim ? m("Qonaq") : m("Ev sahibi"));
  const vaxt = (t: string) => {
    const d = new Date(t);
    const bugun = d.toDateString() === new Date().toDateString();
    return bugun
      ? d.toLocaleTimeString(yerliKod(dil), { hour: "2-digit", minute: "2-digit" })
      : d.toLocaleDateString(yerliKod(dil), { day: "numeric", month: "short" });
  };

  const gonderMesaj = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const t = metn.trim();
    if (!t || !istifadeci || gonderilir) return;
    setGonderilir(true);
    try { await gonder(istifadeci.id, t); setMetn(""); }
    catch (x) { toast.error(serverXetasi((x as Error).message)); }
    finally { setGonderilir(false); }
  };

  if (yuklenir) return <Sehife basliq={m("Mesajlar")} girisLazim><p className="text-muted-foreground">{m("Yüklənir...")}</p></Sehife>;

  return (
    <Sehife basliq={m("Mesajlar")} girisLazim>
      {sohbetler.length === 0 ? (
        <div className="bg-card rounded-2xl ring-1 ring-border p-10 text-center flex flex-col items-center gap-3">
          <MessageCircle className="h-10 w-10 text-primary/60" />
          <p className="font-medium text-foreground">{m("Hələ söhbət yoxdur")}</p>
          <p className="text-sm text-muted-foreground max-w-md">
            {m("Bəyəndiyiniz elanın səhifəsində \"Ev sahibinə yaz\" düyməsini basın. Sizin elanlarınıza yazılan mesajlar da burada görünəcək.")}
          </p>
          <Link to="/elanlar"><Button className="rounded-full mt-2">{m("Elanlara bax")}</Button></Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-[300px_1fr] bg-card rounded-2xl ring-1 ring-border overflow-hidden h-[70vh] min-h-[460px]">
          {/* Söhbət siyahısı */}
          <aside className={`border-r border-border overflow-y-auto ${secilmis ? "hidden md:block" : ""}`}>
            {sohbetler.map((s) => (
              <button key={s.id} onClick={() => setParams({ s: s.id })}
                className={`w-full text-left px-4 py-3 flex gap-3 items-center border-b border-border/60 transition-colors ${s.id === secilmis?.id ? "bg-primary/10" : "hover:bg-muted"}`}>
                <div className="h-10 w-10 shrink-0 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-semibold">
                  {basHerf(terefAdi(s))}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`truncate text-sm ${s.oxunmamis ? "font-semibold text-foreground" : "font-medium text-foreground/90"}`}>{terefAdi(s)}</span>
                    {s.sonMesaj && <span className="ml-auto text-[11px] text-muted-foreground shrink-0">{vaxt(s.sonMesaj.gonderilme_tarixi)}</span>}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {s.menimElanim ? m("Sizin elanınız") : m("Ev sahibi")} · {s.elan?.baslq}
                  </p>
                  <div className="flex items-center gap-2">
                    <p className={`truncate text-xs flex-1 ${s.oxunmamis ? "text-foreground font-medium" : "text-muted-foreground"}`}>
                      {s.sonMesaj ? `${s.sonMesaj.gonderen_id === istifadeci?.id ? m("Siz") + ": " : ""}${s.sonMesaj.metn}` : m("Hələ mesaj yoxdur")}
                    </p>
                    {s.oxunmamis > 0 && (
                      <span className="shrink-0 min-w-5 h-5 px-1.5 rounded-full bg-primary text-primary-foreground text-[11px] font-semibold flex items-center justify-center">{s.oxunmamis}</span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </aside>

          {/* Söhbət pəncərəsi */}
          {secilmis ? (
            <section className="flex flex-col min-h-0">
              <header className="flex items-center gap-3 px-4 py-3 border-b border-border">
                <button className="md:hidden p-1 -ml-1 text-muted-foreground" onClick={() => setParams({})} aria-label={m("Geri")}>
                  <ArrowLeft className="h-5 w-5" />
                </button>
                {secilmis.elan?.sekiller?.[0] && (
                  <img src={secilmis.elan.sekiller[0]} alt="" className="h-10 w-10 rounded-lg object-cover" />
                )}
                <div className="min-w-0">
                  <p className="font-semibold text-foreground truncate">{terefAdi(secilmis)}</p>
                  <Link to={`/elan/${secilmis.elan?.slug}`} className="text-xs text-muted-foreground hover:text-primary truncate block">
                    {secilmis.menimElanim ? m("Sizin elanınız") : m("Elan")}: {secilmis.elan?.baslq}
                  </Link>
                </div>
              </header>

              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2 bg-secondary/30">
                {mesajlar.length === 0 && (
                  <p className="m-auto text-sm text-muted-foreground text-center max-w-xs">
                    {m("Ev sahibinə ilk mesajınızı yazın: tarixlər, qonaq sayı və ya suallarınız.")}
                  </p>
                )}
                {mesajlar.map((msj) => {
                  const menim = msj.gonderen_id === istifadeci?.id;
                  return (
                    <div key={msj.id} className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-sm shadow-sm ${menim ? "self-end bg-primary text-primary-foreground rounded-br-md" : "self-start bg-card ring-1 ring-border rounded-bl-md"}`}>
                      <p className="whitespace-pre-wrap break-words">{msj.metn}</p>
                      <div className={`flex items-center gap-2 mt-0.5 text-[10px] ${menim ? "justify-end opacity-75" : "text-muted-foreground"}`}>
                        <span>{vaxt(msj.gonderilme_tarixi)}</span>
                        {menim && <span>{msj.oxunma_tarixi ? m("Oxundu") : m("Göndərildi")}</span>}
                        {!menim && <SikayetDuymesi hedef={{ mesaj_id: msj.id }} metn={m("Şikayət")} />}
                      </div>
                    </div>
                  );
                })}
                <div ref={sonRef} />
              </div>

              <form onSubmit={gonderMesaj} className="flex gap-2 p-3 border-t border-border items-end">
                <Textarea value={metn} rows={1} maxLength={2000}
                  onChange={(e) => setMetn(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); gonderMesaj(); } }}
                  placeholder={m("Mesaj yazın")} className="min-h-[42px] max-h-32 resize-none" />
                <Button type="submit" disabled={!metn.trim() || gonderilir} className="rounded-full h-[42px]">
                  <Send className="h-4 w-4 sm:mr-1" /><span className="hidden sm:inline">{m("Göndər")}</span>
                </Button>
              </form>
            </section>
          ) : (
            <div className="hidden md:flex items-center justify-center text-sm text-muted-foreground">{m("Söhbət seçin")}</div>
          )}
        </div>
      )}
    </Sehife>
  );
};

export default Mesajlar;
