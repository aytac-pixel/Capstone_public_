// Kəndli çağırışı (Host CTA) bölməsi.
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMetn } from "@/frontend/dil/metn";

export const KendliCagirisi = () => {
  const { t } = useTranslation();
  const { m } = useMetn();

  return (
    <section id="kendli-cagirisi" className="py-24 bg-background">
      <div className="container mx-auto px-6">
        <div className="relative overflow-hidden rounded-3xl bg-primary">

          <div className="relative grid grid-cols-1 gap-8 p-10 md:p-16 lg:p-20 items-center">
            <div className="text-primary-foreground space-y-6">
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
          </div>
        </div>
      </div>
    </section>
  );
};

