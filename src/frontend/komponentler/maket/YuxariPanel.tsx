// YuxariPanel — sadə ağ navbar, yaşıl mətn və düymələr.
import { useEffect, useState } from "react";
import { Link, NavLink as RNavLink } from "react-router-dom";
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
import { useSessiya, useBildirisler, useOxunmamisMesajlar } from "@/backend/api";
import { useMetn } from "@/frontend/dil/metn";

export const YuxariPanel = () => {
  const { t } = useTranslation();
  const { m } = useMetn();
  const { istifadeci, profil, admindir } = useSessiya();
  const { oxunmamis } = useBildirisler(istifadeci?.id);
  const yeniMesaj = useOxunmamisMesajlar(istifadeci?.id);
  const hesabLinkleri: { to: string; ad: string; say?: number }[] = [
    { to: "/elanlarim", ad: m("Elanlarım") },
    { to: "/rezervasiyalar", ad: m("Rezervasiyalarım") },
    { to: "/mesajlar", ad: m("Mesajlar"), say: yeniMesaj },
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

  // Menyu sırası: Elanlara bax, Elan yerləşdir, Yardım, Haqqımızda, Missiyamız
  const navItems: { label: string; to: string; vurgu?: boolean }[] = [
    { label: m("Elanlara bax"), to: "/elanlar" },
    { label: m("Elan yerləşdir"), to: "/evini-yerlesdir", vurgu: true },
    { label: m("Yardım"), to: "/faq" },
    { label: m("Haqqımızda"), to: "/haqqimizda" },
    { label: m("Missiyamız"), to: "/missiyamiz" },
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
          {navItems.map((item, i) => (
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
          ))}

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
                  className="relative hidden sm:flex h-10 w-10 items-center justify-center rounded-full font-semibold text-sm bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  {basHerfleri}
                  {yeniMesaj > 0 && <SayNisani say={yeniMesaj} className="absolute -top-1 -right-1 ring-2 ring-background bg-destructive text-destructive-foreground" />}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-2 py-1.5 text-sm">
                  <p className="font-semibold text-foreground">{profil?.ad_soyad}</p>
                </div>
                <DropdownMenuSeparator />
                {hesabLinkleri.map((l) => (
                  <DropdownMenuItem key={l.to} asChild>
                    <Link to={l.to} className="cursor-pointer flex items-center justify-between">
                      {l.ad}
                      {!!l.say && <SayNisani say={l.say} />}
                    </Link>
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
            className="relative md:hidden p-2 rounded-lg text-foreground hover:bg-muted transition-colors"
            aria-label={m("Menyu")}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            {!open && yeniMesaj > 0 && <span className="absolute top-1 right-1 h-2.5 w-2.5 rounded-full bg-destructive" />}
          </button>
        </div>
      </div>

      {/* ── Mobile menu ── */}
      {open && (
        <div
          className="md:hidden border-t border-border mt-3 bg-background"
        >
          <div className="container mx-auto px-6 py-4 flex flex-col gap-1">
            {navItems.map((item, i) => (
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
            ))}
            {istifadeci && hesabLinkleri.map((l) => (
              <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className="py-2 text-foreground/80 hover:text-primary text-sm flex items-center gap-2">
                {l.ad}
                {!!l.say && <SayNisani say={l.say} />}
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

// Oxunmamış mesaj sayı nişanı
const SayNisani = ({ say, className = "bg-primary text-primary-foreground" }: { say: number; className?: string }) => (
  <span className={`min-w-5 h-5 px-1.5 rounded-full text-[11px] font-semibold flex items-center justify-center ${className}`}>
    {say > 99 ? "99+" : say}
  </span>
);
