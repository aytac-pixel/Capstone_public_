// Elanlarım — istifadəçinin dərc etdiyi elanlar (aktiv/deaktiv etmək olar)
import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ListPlus } from "lucide-react";
import { toast } from "sonner";
import { YuxariPanel } from "@/frontend/komponentler/maket/YuxariPanel";
import { AltPanel } from "@/frontend/komponentler/maket/AltPanel";
import { Button } from "@/components/ui/button";
import { useSessiya, useElanlarim, elanAktivlik } from "@/backend/api";

const Elanlarim = () => {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { istifadeci, yuklenir: sessiyaYuklenir } = useSessiya();
  const { elanlar, yuklenir } = useElanlarim(istifadeci?.id);

  useEffect(() => {
    if (!sessiyaYuklenir && !istifadeci) navigate("/giris?redirect=/elanlarim", { replace: true });
  }, [sessiyaYuklenir, istifadeci, navigate]);

  const deyis = async (id: string, aktiv: boolean) => {
    try {
      await elanAktivlik(id, aktiv);
      qc.invalidateQueries({ queryKey: ["elanlarim"] });
      qc.invalidateQueries({ queryKey: ["elanlar"] });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <YuxariPanel />
      <main className="flex-1 pt-28 pb-20">
        <div className="container mx-auto px-6 max-w-6xl">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-6 transition-colors">
            <ArrowLeft className="h-4 w-4" /> Ana səhifəyə qayıt
          </Link>
          <h1 className="font-serif text-4xl font-medium text-foreground mb-2">Elanlarım</h1>
          <p className="text-muted-foreground mb-10">Dərc etdiyiniz evlər</p>

          {yuklenir ? (
            <p className="text-muted-foreground">Yüklənir...</p>
          ) : elanlar.length === 0 ? (
            <div className="text-center py-20">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-warm shadow-gold mb-8">
                <ListPlus className="h-9 w-9 text-primary-foreground" />
              </div>
              <h2 className="font-serif text-3xl font-medium text-foreground mb-6">Hələ elanınız yoxdur</h2>
              <Link to="/evini-yerlesdir">
                <Button size="lg" className="rounded-full">Evini yerləşdir</Button>
              </Link>
            </div>
          ) : (
            <div className="grid gap-4">
              {elanlar.map((e) => (
                <div key={e.id} className="bg-card rounded-2xl p-6 ring-1 ring-border shadow-soft flex flex-wrap items-center gap-4">
                  <div className="flex-1 min-w-[200px]">
                    <Link to={`/elan/${e.slug}`} className="font-serif text-2xl font-medium hover:text-primary">{e.baslq}</Link>
                    <p className="text-sm text-muted-foreground">{e.region}, {e.rayon} · {e.qiymet} ₼ / gecə</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${e.aktivdir ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                    {e.aktivdir ? "Dərc olunub" : "Deaktiv"}
                  </span>
                  <Button variant="outline" size="sm" onClick={() => deyis(e.id, !e.aktivdir)}>
                    {e.aktivdir ? "Gizlət" : "Yenidən dərc et"}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
      <AltPanel />
    </div>
  );
};

export default Elanlarim;
