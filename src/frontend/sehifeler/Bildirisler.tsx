// Bildirişlər — rezervasiya və mesaj hadisələri (BR-27)
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sehife, Kart } from "@/frontend/komponentler/maket/Sehife";
import { useSessiya, useBildirisler } from "@/backend/api";
import { useMetn, yerliKod, bildirisMetni } from "@/frontend/dil/metn";

const Bildirisler = () => {
  const { istifadeci } = useSessiya();
  const { m, dil } = useMetn();
  const { bildirisler, oxunmamis, hamisiniOxu } = useBildirisler(istifadeci?.id);
  return (
    <Sehife basliq={m("Bildirişlər")} girisLazim>
      {oxunmamis > 0 && <Button variant="outline" size="sm" className="mb-4" onClick={hamisiniOxu}>{m("Hamısını oxunmuş et")}</Button>}
      {bildirisler.length === 0 ? <p className="text-muted-foreground">{m("Bildiriş yoxdur.")}</p> : (
        <div className="grid gap-2">
          {bildirisler.map((b) => (
            <Kart key={b.id} className={b.oxunub ? "opacity-60" : ""}>
              <Link to={b.novu === "mesaj" ? "/mesajlar" : "/rezervasiyalar"} className="flex-1 hover:text-primary">{bildirisMetni(b.metn)}</Link>
              <span className="text-xs text-muted-foreground">{new Date(b.yaradilma_tarixi).toLocaleString(yerliKod(dil))}</span>
            </Kart>
          ))}
        </div>
      )}
    </Sehife>
  );
};

export default Bildirisler;
