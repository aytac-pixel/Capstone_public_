// Elanlarım — ev sahibinin elanları: redaktə et, gizlət, sil, tarix bağla, ödəniş hesabı (BR-09, 10, 29)
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sehife, Kart, Nisan } from "@/frontend/komponentler/maket/Sehife";
import { useSessiya, useElanlarim, elanStatus, tarixBagla, odenisHesabiYaz, type Elan } from "@/backend/api";
import { useMetn } from "@/frontend/dil/metn";

const STATUS = { aktiv: "Dərc olunub", gizli: "Gizlədilib", silinib: "Silinib" } as Record<string, string>;

const Elanlarim = () => {
  const qc = useQueryClient();
  const { m } = useMetn();
  const { istifadeci } = useSessiya();
  const { elanlar, yuklenir } = useElanlarim(istifadeci?.id);
  const [hesab, setHesab] = useState({ sahib: "", nomre: "" });

  const et = async (fn: () => Promise<unknown>, ugur: string) => {
    try {
      await fn();
      toast.success(m(ugur));
      qc.invalidateQueries({ queryKey: ["elanlarim"] });
      qc.invalidateQueries({ queryKey: ["elanlar"] });
    } catch (e) {
      toast.error(m((e as Error).message));
    }
  };

  const ElanKarti = ({ e }: { e: Elan }) => {
    const [t, setT] = useState({ bas: "", son: "" });
    return (
      <Kart>
        <div className="flex-1 min-w-[200px]">
          <Link to={`/elan/${e.slug}`} className="text-2xl font-semibold hover:text-primary">{e.baslq}</Link>
          <p className="text-sm text-muted-foreground">{e.region}, {e.rayon} · {e.qiymet} ₼ / {m("gecə")}</p>
        </div>
        <Nisan>{m(STATUS[e.status] ?? e.status)}</Nisan>
        <Link to={`/elan/${e.slug}/redakte`}><Button variant="outline" size="sm">{m("Redaktə et")}</Button></Link>
        <Button variant="outline" size="sm" onClick={() => et(() => elanStatus(e.id, e.status === "aktiv" ? "gizli" : "aktiv"), "Yeniləndi")}>
          {e.status === "aktiv" ? m("Gizlət") : m("Dərc et")}
        </Button>
        <Button variant="outline" size="sm" onClick={() => et(() => elanStatus(e.id, "silinib"), "Elan silindi")}>{m("Sil")}</Button>
        <div className="w-full flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">{m("Tarixləri bağla:")}</span>
          <Input type="date" className="w-40" value={t.bas} onChange={(x) => setT({ ...t, bas: x.target.value })} />
          <Input type="date" className="w-40" value={t.son} onChange={(x) => setT({ ...t, son: x.target.value })} />
          <Button size="sm" variant="secondary" disabled={!t.bas || !t.son}
            onClick={() => et(() => tarixBagla(e.id, t.bas, t.son), "Tarixlər bağlandı")}>{m("Bağla")}</Button>
        </div>
      </Kart>
    );
  };

  return (
    <Sehife basliq={m("Elanlarım")} girisLazim>
      <div className="flex justify-end mb-6">
        <Link to="/evini-yerlesdir"><Button className="rounded-full">{m("Yeni elan")}</Button></Link>
      </div>
      {yuklenir ? <p className="text-muted-foreground">{m("Yüklənir...")}</p>
        : elanlar.length === 0 ? <p className="text-muted-foreground">{m("Hələ elanınız yoxdur.")}</p>
        : <div className="grid gap-4">{elanlar.map((e) => <ElanKarti key={e.id} e={e} />)}</div>}

      <section className="mt-12">
        <h2 className="text-2xl mb-2">{m("Ödəniş hesabı")}</h2>
        <p className="text-sm text-muted-foreground mb-4">{m("Qazancınız (komissiya çıxılmaqla) bu hesaba köçürülür.")}</p>
        <Kart>
          <Input placeholder={m("Hesab sahibi")} className="w-56" value={hesab.sahib} onChange={(x) => setHesab({ ...hesab, sahib: x.target.value })} />
          <Input placeholder={m("IBAN / kart nömrəsi")} className="w-64" value={hesab.nomre} onChange={(x) => setHesab({ ...hesab, nomre: x.target.value })} />
          <Button disabled={!hesab.sahib || hesab.nomre.length < 8}
            onClick={() => et(() => odenisHesabiYaz(istifadeci!.id, hesab.sahib, hesab.nomre), "Hesab yadda saxlanıldı")}>{m("Yadda saxla")}</Button>
        </Kart>
      </section>
    </Sehife>
  );
};

export default Elanlarim;
