// YuxariPanel — sadə ağ navbar, yaşıl mətn və düymələr.
import { useEffect, useState } from "react";
import { Link, NavLink as RNavLink, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Mountain, Menu, X, LogOut } from "lucide-react";
import { DilSecici } from "./DilSecici";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useSessiya, useBildirisler } from "@/backend/api";
import { useMetn } from "@/frontend/dil/metn";

export const YuxariPanel = () => {
  const { t } = useTranslation();
  const { m } = useMetn();
  const navigate = useNavigate();
  const { istifadeci, profil, admindir } = useSessiya();
  const { oxunmamis } = useBildirisler(istifadeci?.id);
  const hesabLinkleri = [
    { to: "/elanlarim", ad: m("Elanlarım") },
    { to: "/rezervasiyalar", ad: m("Rezervasiyalarım") },
    { to: "/mesajlar", ad: m("Mesajlar") },
    { to: "/bildirisler", ad: oxunmamis ? `${m("Bildirişlər")} (${oxunmamis})` : m("Bildirişlər") },
    { to: "/sevimliler", ad: m("Sevimlilər") },
    { to: "/profil", ad: m("Profil") },
    ...(admindir ? [{ to: "/admin", ad: m("Admin paneli") }] : []),
  ];
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const fokuslan = (id: string, route?: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen(false);

    if (route && window.location.pathname !== route) {
      navigate(`${route}#${id}`);
      return;
    }

    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.location.hash = `#${id}`;
    }
  };

  // Menyu sırası: Elanlara bax, Elan yerləşdir, Yardım, Haqqımızda, Missiyamız, Hekayələr
  const navItems: { label: string; to?: string; onClick?: (e: React.MouseEvent) => void; vurgu?: boolean }[] = [
    { label: m("Elanlara bax"), to: "/elanlar" },
    { label: m("Elan yerləşdir"), to: "/evini-yerlesdir", vurgu: true },
    { label: m("Yardım"), to: "/faq" },
    { label: m("Haqqımızda"), to: "/haqqimizda" },
    { label: m("Missiyamız"), to: "/missiyamiz" },
    { label: m("Hekayələr"), onClick: fokuslan("qonaq-reyleri", "/") },
  ];

  const basHerfleri = (() => {
    const ad = profil?.ad_soyad?.trim() || istifadeci?.email || "";
    const sozler = ad.split(/\s+/).filter(Boolean);
    if (sozler.length === 0) return "?";
    if (sozler.length === 1) return sozler[0].charAt(0).toLocaleUpperCase("az-AZ");
    return (sozler[0].charAt(0) + sozler[1].charAt(0)).toLocaleUpperCase("az-AZ");
  })();

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-400 ${
        scrolled ? "navbar-solid py-3" : "navbar-transparent py-5"
      }`}
    >
      <div className="container mx-auto px-6 flex items-center justify-between">
        {/* ── Logo ── */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <Mountain className="h-6 w-6 text-primary" />
          <span className="text-xl font-semibold tracking-tight text-primary">
            Kəndim
          </span>
        </Link>

        {/* ── Desktop Nav ── */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item, i) =>
            item.to ? (
              <RNavLink
                key={i}
                to={item.to}
                className={({ isActive }) =>
                  `px-3 lg:px-4 py-2 text-sm transition-colors duration-200 hover:text-primary ${
                    item.vurgu ? "font-semibold text-primary" : "font-medium"
                  } ${isActive ? "text-primary" : item.vurgu ? "" : "text-foreground/75"}`
                }
              >
                {item.label}
              </RNavLink>
            ) : (
              <a
                key={i}
                href="#"
                onClick={item.onClick}
                className="px-3 lg:px-4 py-2 text-sm font-medium text-foreground/75 hover:text-primary transition-colors duration-200 cursor-pointer"
              >
                {item.label}
              </a>
            )
          )}

        </nav>

        {/* ── Right actions ── */}
        <div className="flex items-center gap-2">
          {/* Language selector */}
          <div>
            <DilSecici />
          </div>

          {istifadeci ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  aria-label={m("Profil")}
                  className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full font-semibold text-sm bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  {basHerfleri}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-2 py-1.5 text-sm">
                  <p className="font-semibold text-foreground">{profil?.ad_soyad}</p>
                </div>
                <DropdownMenuSeparator />
                {hesabLinkleri.map((l) => (
                  <DropdownMenuItem key={l.to} asChild>
                    <Link to={l.to} className="cursor-pointer">{l.ad}</Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link to="/giris" className="hidden sm:block">
              <Button
                className="rounded-full px-5 font-semibold text-sm"
              >
                {t("nav.login")}
              </Button>
            </Link>
          )}

          {/* Mobile menu toggle */}
          <button
            onClick={() => setOpen(!open)}
            className="md:hidden p-2 rounded-lg text-foreground hover:bg-muted transition-colors"
            aria-label={m("Menyu")}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* ── Mobile menu ── */}
      {open && (
        <div
          className="md:hidden border-t border-border mt-3 bg-background"
        >
          <div className="container mx-auto px-6 py-4 flex flex-col gap-1">
            {navItems.map((item, i) =>
              item.to ? (
                <Link
                  key={i}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className={`py-2.5 hover:text-primary transition-colors text-sm ${
                    item.vurgu ? "font-semibold text-primary" : "font-medium text-foreground/80"
                  }`}
                  style={{ borderBottom: "1px solid hsl(var(--border))" }}
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={i}
                  href="#"
                  onClick={item.onClick}
                  className="py-2.5 text-foreground/80 hover:text-primary transition-colors text-sm font-medium cursor-pointer"
                  style={{ borderBottom: "1px solid hsl(var(--border))" }}
                >
                  {item.label}
                </a>
              )
            )}
            {istifadeci && hesabLinkleri.map((l) => (
              <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className="py-2 text-foreground/80 hover:text-primary text-sm">
                {l.ad}
              </Link>
            ))}
            {istifadeci ? (
              <Link to="/profil" onClick={() => setOpen(false)}>
                <Button
                  className="w-full rounded-full mt-2 font-semibold"
                >
                  {t("profile.title")}
                </Button>
              </Link>
            ) : (
              <Link to="/giris" onClick={() => setOpen(false)}>
                <Button
                  className="w-full rounded-full mt-2 font-semibold"
                >
                  {t("nav.login")}
                </Button>
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
