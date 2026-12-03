// Səhifənin alt paneli (footer).
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Mountain } from "lucide-react";

export const AltPanel = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const hostClick = (e: React.MouseEvent) => {
    e.preventDefault();
    navigate("/#kendli-cagirisi");
  };

  return (
    <footer className="mt-20" style={{ background: 'hsl(152 20% 13%)', color: 'hsl(42 28% 94%)' }}>
      <div className="container mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          <div>
            <Link to="/" className="flex items-center gap-2 mb-4">
              <Mountain className="h-7 w-7" style={{ color: 'hsl(38 50% 64%)' }} />
              <span className="font-serif text-2xl font-semibold">Kəndim</span>
            </Link>
            <p className="text-background/60 text-sm leading-relaxed">{t("footer.tagline")}</p>
          </div>

          <div>
            <h4 className="font-serif text-lg mb-4" style={{ color: 'hsl(38 50% 64%)' }}>{t("footer.about")}</h4>
            <ul className="space-y-2 text-sm text-background/70">
              <li><Link to="/" className="hover:text-gold transition-colors">Misiya</Link></li>
              <li><Link to="/" className="hover:text-gold transition-colors">Komanda</Link></li>
              <li><Link to="/" className="hover:text-gold transition-colors">Karyera</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-serif text-lg mb-4" style={{ color: 'hsl(38 50% 64%)' }}>{t("footer.discover")}</h4>
            <ul className="space-y-2 text-sm text-background/70">
              <li><Link to="/elanlar" className="hover:text-gold transition-colors">{t("nav.find")}</Link></li>
              <li><Link to="/elanlar" className="hover:text-gold transition-colors">{t("nav.villages")}</Link></li>
              <li><Link to="/elanlar" className="hover:text-gold transition-colors">{t("nav.activities")}</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-serif text-lg mb-4" style={{ color: 'hsl(38 50% 64%)' }}>{t("footer.forHosts")}</h4>
            <ul className="space-y-2 text-sm text-background/70">
              <li><a href="#" onClick={hostClick} className="hover:text-gold transition-colors cursor-pointer">{t("nav.host")}</a></li>
              <li><Link to="/faq" className="hover:text-gold transition-colors">Komissiya və ödəniş</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-background/10 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-background/50">
            © {new Date().getFullYear()} Kəndim. {t("footer.rights")}.
          </p>
        </div>
      </div>
    </footer>
  );
};
