// Banner — Ana səhifənin 2-ci ekranı: başlıq, alt başlıq və axtarış paneli.
// Sadə krem fon, tünd mətn, yaşıl aksent.
import { useTranslation } from "react-i18next";
import { MapPin, Star, Sparkles } from "lucide-react";
import { AxtarisPaneli } from "./AxtarisPaneli";
import { useMetn } from "@/frontend/dil/metn";

export const Banner = () => {
  const { t } = useTranslation();
  const { m } = useMetn();

  return (
    <section className="relative w-full bg-secondary">

      <div className="container mx-auto px-6 relative z-10 flex flex-col justify-center py-24">
        <div className="max-w-3xl space-y-7">

          {/* Tagline badge */}
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent text-primary"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              {t("hero.tagline")}
            </span>
          </div>

          {/* Hero başlıq */}
          <h1
            className="text-4xl md:text-5xl lg:text-6xl font-semibold leading-[1.1] text-foreground"
          >
            <span className="block">
              {t("hero.title")}
            </span>
            <span className="block text-primary">
              {t("hero.titleAccent")}
            </span>
          </h1>

          {/* Alt başlıq */}
          <p className="text-lg max-w-2xl leading-relaxed text-muted-foreground">
            {t("hero.subtitle")}
          </p>

          {/* Axtarış paneli */}
          <div className="pt-4">
            <AxtarisPaneli />
          </div>

          {/* Etibarlılıq göstəriciləri */}
          <div
            className="flex flex-wrap items-center gap-5 pt-2 text-sm text-muted-foreground"
          >
            <div className="inline-flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary" />
              <span>{m("120+ kənd · 26 region")}</span>
            </div>
            <div className="inline-flex items-center gap-1.5">
              <Star className="h-4 w-4 text-primary fill-current" />
              <span className="font-semibold text-foreground">4.9</span>
              <span>· {m("2,400+ qonaq")}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
