// Rezervasiyalarım — etdiyim bronlar və evlərimə gələn sorğular
import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { YuxariPanel } from "@/frontend/komponentler/maket/YuxariPanel";
import { AltPanel } from "@/frontend/komponentler/maket/AltPanel";
import { Button } from "@/components/ui/button";
import { useSessiya, useRezervasiyalar, type Rezervasiya } from "@/backend/api";

const STATUS: Record<string, string> = {
  gozleyir: "Gözləyir", tesdiqlendi: "Təsdiqlənib", redd: "Rədd edilib", legv: "Ləğv edilib", bitdi: "Bitib",
};

const Rezervasiyalar = () => {
  const navigate = useNavigate();
  const { istifadeci, yuklenir: sessiyaYuklenir } = useSessiya();
  const { menim, gelen, yuklenir, statusDeyis } = useRezervasiyalar(istifadeci?.id);

  useEffect(() => {
    if (!sessiyaYuklenir && !istifadeci) navigate("/giris?redirect=/rezervasiyalar", { replace: true });
  }, [sessiyaYuklenir, istifadeci, navigate]);

  const deyis = (id: string, status: "tesdiqlendi" | "redd" | "legv") =>
    statusDeyis.mutate({ id, status }, { onError: (e) => toast.error(e.message) });

  const Kart = ({ r, sahibem }: { r: Rezervasiya; sahibem: boolean }) => (
    <div className="bg-card rounded-2xl p-5 ring-1 ring-border flex flex-wrap items-center gap-4">
      <div className="flex-1 min-w-[200px]">
        <Link to={`/elan/${r.elan?.slug}`} className="font-serif text-xl hover:text-primary">{r.elan?.baslq}</Link>
        <p className="text-sm text-muted-foreground">
          {r.giris} → {r.cixis} · {r.qonaq_sayi} qonaq · {r.cem} ₼ (komissiya {r.komissiya} ₼)
        </p>
      </div>
      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-muted">{STATUS[r.status] ?? r.status}</span>
      {sahibem && r.status === "gozleyir" && (
        <>
          <Button size="sm" onClick={() => deyis(r.id, "tesdiqlendi")}>Təsdiqlə</Button>
          <Button size="sm" variant="outline" onClick={() => deyis(r.id, "redd")}>Rədd et</Button>
        </>
      )}
      {!sahibem && ["gozleyir", "tesdiqlendi"].includes(r.status) && (
        <Button size="sm" variant="outline" onClick={() => deyis(r.id, "legv")}>Ləğv et</Button>
      )}
    </div>
  );

  const Bolme = ({ basliq, siyahi, sahibem }: { basliq: string; siyahi: Rezervasiya[]; sahibem: boolean }) => (
    <section className="mb-12">
      <h2 className="font-serif text-2xl mb-4">{basliq}</h2>
      {siyahi.length === 0
        ? <p className="text-muted-foreground">Hələ heç nə yoxdur.</p>
        : <div className="grid gap-3">{siyahi.map((r) => <Kart key={r.id} r={r} sahibem={sahibem} />)}</div>}
    </section>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <YuxariPanel />
      <main className="flex-1 pt-28 pb-20">
        <div className="container mx-auto px-6 max-w-5xl">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-6 transition-colors">
            <ArrowLeft className="h-4 w-4" /> Ana səhifəyə qayıt
          </Link>
          <h1 className="font-serif text-4xl font-medium text-foreground mb-10">Rezervasiyalarım</h1>
          {yuklenir ? <p className="text-muted-foreground">Yüklənir...</p> : (
            <>
              <Bolme basliq="Mənim bronlarım" siyahi={menim} sahibem={false} />
              <Bolme basliq="Evlərimə gələn sorğular" siyahi={gelen} sahibem />
            </>
          )}
        </div>
      </main>
      <AltPanel />
    </div>
  );
};

export default Rezervasiyalar;
