// Kəndli çağırışı (Host CTA) bölməsi.
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMetn } from "@/frontend/dil/metn";

export const KendliCagirisi = () => {
  const { t } = useTranslation();
  const { m } = useMetn();

  return (
    <section id="kendli-cagirisi" className="py-24 bg-background">
      <div className="container mx-auto px-6">
        <div className="relative overflow-hidden rounded-3xl bg-primary">

          <div className="relative grid grid-cols-1 lg:grid-cols-2 gap-8 p-10 md:p-16 lg:p-20 items-center">
            <div className="text-primary-foreground space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15">
                <Sparkles className="h-3.5 w-3.5" />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  {t("hostCta.tagline")}
                </span>
              </div>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-semibold leading-tight">
                {t("hostCta.title")}
              </h2>
              <p className="text-lg text-primary-foreground/85 leading-relaxed max-w-lg">
                {t("hostCta.subtitle")}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link to="/evini-yerlesdir">
                  <Button
                    size="lg"
                    className="rounded-full px-7 py-6 text-base font-semibold group bg-white text-primary hover:bg-white/90"
                  >
                    {t("hostCta.button")}
                    <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
                  </Button>
                </Link>
                <span className="text-sm text-primary-foreground/75">✓ {t("hostCta.note")}</span>
              </div>
            </div>

            <div className="hidden lg:block">
              <div className="relative ml-auto max-w-sm">
                <div className="rounded-2xl p-6 bg-white text-foreground">
                  <div className="text-muted-foreground text-xs uppercase tracking-widest mb-2">
                    {m("Bu ay qazanc")}
                  </div>
                  <div className="text-5xl font-semibold text-primary mb-1">2,840₼</div>
                  <div className="text-muted-foreground text-sm">↗ {m("18 rezervasiya")}</div>
                  <div className="mt-4 pt-4 border-t border-border text-muted-foreground text-xs">
                    {m("Yalnız 3% komissiya · Aylıq ödəniş")}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

