// Mesajlar — elan üzrə qonaq və ev sahibi arasında söhbət (BR-23)
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sehife } from "@/frontend/komponentler/maket/Sehife";
import { SikayetDuymesi } from "@/frontend/komponentler/forma/SikayetDuymesi";
import { useSessiya, useSohbetler, useMesajlar } from "@/backend/api";

const Mesajlar = () => {
  const [params, setParams] = useSearchParams();
  const { istifadeci } = useSessiya();
  const { sohbetler } = useSohbetler(istifadeci?.id);
  const secilmis = params.get("s") ?? sohbetler[0]?.id;
  const { mesajlar, gonder } = useMesajlar(secilmis);
  const [metn, setMetn] = useState("");

  const gonderMesaj = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await gonder(istifadeci!.id, metn.trim()); setMetn(""); }
    catch (x) { toast.error((x as Error).message); }
  };

  return (
    <Sehife basliq="Mesajlar" girisLazim>
      {sohbetler.length === 0 ? <p className="text-muted-foreground">Hələ söhbət yoxdur. Elan səhifəsindən ev sahibinə yaza bilərsiniz.</p> : (
        <div className="grid md:grid-cols-[240px_1fr] gap-4">
          <aside className="flex flex-col gap-1">
            {sohbetler.map((s) => (
              <button key={s.id} onClick={() => setParams({ s: s.id })}
                className={`text-left px-3 py-2 rounded-lg text-sm ${s.id === secilmis ? "bg-primary/10 text-primary" : "hover:bg-muted"}`}>
                {s.elan?.baslq}
                <span className="block text-xs text-muted-foreground">{s.elan?.sahib_id === istifadeci?.id ? "Qonaq ilə" : "Ev sahibi ilə"}</span>
              </button>
            ))}
          </aside>
          <section className="bg-card rounded-2xl ring-1 ring-border p-4 flex flex-col gap-2 min-h-[360px]">
            <div className="flex-1 flex flex-col gap-2">
              {mesajlar.map((m) => (
                <div key={m.id} className={`group max-w-[75%] rounded-xl px-3 py-2 text-sm ${m.gonderen_id === istifadeci?.id ? "self-end bg-primary text-primary-foreground" : "self-start bg-muted"}`}>
                  {m.metn}
                  <span className="block text-[10px] opacity-70">{new Date(m.gonderilme_tarixi).toLocaleString("az-AZ")}</span>
                  {m.gonderen_id !== istifadeci?.id && <SikayetDuymesi hedef={{ mesaj_id: m.id }} metn="Şikayət" />}
                </div>
              ))}
            </div>
            <form onSubmit={gonderMesaj} className="flex gap-2">
              <Input value={metn} onChange={(e) => setMetn(e.target.value)} placeholder="Mesaj yazın" />
              <Button type="submit" disabled={!metn.trim()}>Göndər</Button>
            </form>
          </section>
        </div>
      )}
    </Sehife>
  );
};

export default Mesajlar;
