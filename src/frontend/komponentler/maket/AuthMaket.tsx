// Giriş və Qeydiyyat səhifələri üçün ortaq maket.
// Hər iki səhifə eyni quruluşdadır: solda şəkil paneli, sağda forma.
// Belə ki, səhifələr arasında keçəndə forma yerindən tərpənmir.

import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Mountain } from "lucide-react";
import xinaliqDag from "@/frontend/medialar/banner/xinaliq-mountains.jpg";
import { useMetn } from "@/frontend/dil/metn";

type Props = {
  nisan: string;
  panelBasliq: ReactNode;
  panelMetn: string;
  formaBasliq: ReactNode;
  formaAlt: string;
  children: ReactNode;
  alt: ReactNode;
};

export const AuthMaket = ({
  nisan,
  panelBasliq,
  panelMetn,
  formaBasliq,
  formaAlt,
  children,
  alt,
}: Props) => {
  const { t } = useTranslation();
  const { m } = useMetn();

  return (
    <div className="min-h-screen w-full grid lg:grid-cols-[1fr_minmax(480px,1fr)] bg-background">
      {/* SOL — şəkil paneli (yalnız böyük ekranda) */}
      <aside className="hidden lg:flex relative overflow-hidden items-end p-12">
        <img
          src={xinaliqDag}
          alt={m("Xınalıq dağları")}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[hsl(152_22%_10%/0.85)] via-[hsl(152_22%_10%/0.35)] to-transparent" />

        <div className="relative z-10 max-w-md space-y-4 text-[hsl(40_33%_96%)]">
          <span className="inline-block rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium tracking-wide backdrop-blur-sm">
            {nisan}
          </span>
          <h2 className="text-4xl xl:text-[2.75rem] font-semibold">{panelBasliq}</h2>
          <p className="text-base leading-relaxed text-white/80">{panelMetn}</p>
        </div>
      </aside>

      {/* SAĞ — forma */}
      <main className="flex flex-col px-6 py-6 sm:px-10 lg:px-16">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("auth.back")}
          </Link>
          <Link to="/" className="inline-flex items-center gap-2 text-foreground">
            <Mountain className="h-5 w-5 text-gold" />
            <span className="text-lg font-semibold">Kəndim</span>
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[400px]">
            <div className="mb-8">
              <h1 className="text-3xl font-semibold text-foreground">{formaBasliq}</h1>
              <p className="mt-2 text-sm text-muted-foreground">{formaAlt}</p>
            </div>

            {children}

            <div className="mt-8 border-t border-border pt-6 text-sm text-muted-foreground">
              {alt}
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground/80">{t("auth.terms")}</p>
      </main>
    </div>
  );
};

// Formalarda ortaq stillər — hər iki səhifədə eyni görünüş üçün.
export const authInput =
  "h-11 pl-10 bg-card border-input text-foreground placeholder:text-muted-foreground/60 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-0 focus-visible:border-ring transition-[border-color,box-shadow] duration-150";
export const authIkon =
  "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary";
export const authLabel = "text-sm font-medium text-foreground";
export const authDuyme =
  "w-full h-11 rounded-lg bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-[background-color,transform] duration-150 active:scale-[0.98]";
export const authLink =
  "font-semibold text-primary underline-offset-4 hover:underline";
