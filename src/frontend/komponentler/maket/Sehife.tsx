// Daxili səhifələr üçün ortaq maket: başlıq, geri linki və (lazım olsa) giriş tələbi.
import { useEffect, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { YuxariPanel } from "@/frontend/komponentler/maket/YuxariPanel";
import { AltPanel } from "@/frontend/komponentler/maket/AltPanel";
import { useSessiya } from "@/backend/api";
import { useMetn } from "@/frontend/dil/metn";

export const Sehife = ({ basliq, girisLazim, children }: { basliq: string; girisLazim?: boolean; children: ReactNode }) => {
  const navigate = useNavigate();
  const { m } = useMetn();
  const { pathname } = useLocation();
  const { istifadeci, yuklenir } = useSessiya();

  useEffect(() => {
    if (girisLazim && !yuklenir && !istifadeci) navigate(`/giris?redirect=${pathname}`, { replace: true });
  }, [girisLazim, yuklenir, istifadeci, navigate, pathname]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <YuxariPanel />
      <main className="flex-1 pt-28 pb-20">
        <div className="container mx-auto px-6 max-w-5xl">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-6 transition-colors">
            <ArrowLeft className="h-4 w-4" /> {m("Ana səhifəyə qayıt")}
          </Link>
          <h1 className="text-4xl font-semibold text-foreground mb-8">{basliq}</h1>
          {girisLazim && (yuklenir || !istifadeci) ? <p className="text-muted-foreground">{m("Yüklənir...")}</p> : children}
        </div>
      </main>
      <AltPanel />
    </div>
  );
};

export const Kart = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`bg-card rounded-2xl p-5 ring-1 ring-border flex flex-wrap items-center gap-3 ${className}`}>{children}</div>
);

export const Nisan = ({ children }: { children: ReactNode }) => (
  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-muted">{children}</span>
);
