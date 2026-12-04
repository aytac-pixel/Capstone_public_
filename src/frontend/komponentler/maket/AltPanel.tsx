// Səhifənin alt paneli (footer).
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Mountain } from "lucide-react";

const basliq = "text-sm font-semibold uppercase tracking-wider mb-4 text-white";
const link = "hover:text-white transition-colors";

export const AltPanel = () => {
  const { t } = useTranslation();

  return (
    <footer className="mt-20" style={{ background: 'hsl(150 38% 20%)', color: 'hsl(0 0% 100%)' }}>
      <div className="container mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          <div>
            <Link to="/" className="flex items-center gap-2 mb-4">
              <Mountain className="h-6 w-6" />
              <span className="text-xl font-semibold">Kəndim</span>
            </Link>
            <p className="text-white/60 text-sm leading-relaxed">{t("footer.tagline")}</p>
          </div>

          <div>
            <h4 className={basliq}>{t("footer.about")}</h4>
            <ul className="space-y-2 text-sm text-white/70">
              <li><Link to="/missiyamiz" className={link}>{t("footer.mission")}</Link></li>
              <li><Link to="/haqqimizda#komanda" className={link}>{t("footer.team")}</Link></li>
            </ul>
          </div>

          <div>
            <h4 className={basliq}>{t("footer.discover")}</h4>
            <ul className="space-y-2 text-sm text-white/70">
              <li><Link to="/elanlar" className={link}>{t("nav.find")}</Link></li>
              <li><Link to="/#populyar-kendler" className={link}>{t("footer.popularVillages")}</Link></li>
            </ul>
          </div>

          <div>
            <h4 className={basliq}>{t("footer.forHosts")}</h4>
            <ul className="space-y-2 text-sm text-white/70">
              <li><Link to="/evini-yerlesdir" className={link}>{t("nav.host")}</Link></li>
              <li><Link to="/faq#komissiya" className={link}>{t("footer.commission")}</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-background/10 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-white/50">
            © {new Date().getFullYear()} Kəndim. {t("footer.rights")}.
          </p>
        </div>
      </div>
    </footer>
  );
};
