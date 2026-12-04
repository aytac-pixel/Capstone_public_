// Haqqımızda — Kəndim layihəsinin missiya və hekayəsi.
// Missiya ayrıca /missiyamiz səhifəsindədir; burada hekayə, rəqəmlər, dəyərlər və komanda.

import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { YuxariPanel } from "@/frontend/komponentler/maket/YuxariPanel";
import { AltPanel } from "@/frontend/komponentler/maket/AltPanel";
import { Button } from "@/components/ui/button";
import xinaliq from "@/frontend/medialar/banner/xinaliq-mountains.jpg";
import { useMetn } from "@/frontend/dil/metn";

const KOMANDA = [
  {
    ad: "Aytac Mirzəyeva",
    rol: "Developer",
    metn: "Saytı qurub: React və TypeScript ilə interfeys, Supabase ilə backend, giriş, elanlar, rezervasiya və tərcümə sistemi.",
  },
  {
    ad: "Təhminə Ələsgərova",
    rol: "Biznes analitik",
    metn: "Problemi araşdırıb, istifadəçi rollarını (qonaq, ev sahibi, admin) və platformanın biznes qaydalarını müəyyənləşdirib.",
  },
  {
    ad: "Səidə Həsənli",
    rol: "Verilənlər bazası dizayneri",
    metn: "ER modelini və məntiqi dizaynı hazırlayıb, PostgreSQL sxemini, triggerləri və yoxlama sorğularını yazıb.",
  },
  {
    ad: "Aysu Babalı",
    rol: "UI/UX dizayner",
    metn: "Saytın ilk dizaynını, səhifə quruluşunu və mətnlərini hazırlayıb, istifadəçi yolunu sadə saxlayıb.",
  },
];

const Haqqimizda = () => {
  const { m } = useMetn();
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <YuxariPanel />

      <main className="flex-1">
        {/* Hero */}
        <section id="haqqimizda-hero" className="relative h-[70vh] min-h-[480px] w-full overflow-hidden">
          <img
            src={xinaliq}
            alt={m("Azərbaycan kənd mənzərəsi")}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-foreground/50" />
          <div className="container mx-auto px-6 relative z-10 h-full flex flex-col justify-end pb-16">
            <h1 className="text-4xl md:text-6xl font-semibold text-background max-w-3xl leading-tight">
              {m("Biz Azərbaycan kəndlərinin")}
              <span className="block">{m("ruhuna inanırıq")}</span>
            </h1>
          </div>
        </section>

        {/* Hekayəmiz */}
        <section className="py-20">
          <div className="container mx-auto px-6 max-w-3xl">
            <h2 className="text-3xl md:text-4xl text-foreground mb-6">
              {m("Hekayəmiz")}
            </h2>
            <div className="space-y-4 text-foreground/80 leading-relaxed text-lg">
              <p>
                {m("Bir tərəfdə Xınalıqda evi olan Səkinə xala vardı — qonaq qəbul etmək istəyirdi, amma necə tapacağını bilmirdi. Digər tərəfdə Bakıdan gələn ailə vardı — əsl kənd həyatını axtarırdı, otel deyil, ailə.")}
              </p>
              <p>
                <span className="font-semibold text-primary">{m("Kəndim")}</span> {m("bu iki ehtiyacın arasında körpü olaraq doğuldu. Biz nə otel platformasıyıq, nə də turizm agentliyi. Biz Azərbaycan kəndlərinin qapısıyıq.")}
              </p>
            </div>
          </div>
        </section>

        {/* Rəqəmlərlə biz */}
        <section className="py-20">
          <div className="container mx-auto px-6">
            <h2 className="text-3xl md:text-4xl text-foreground text-center mb-12">
              {m("Rəqəmlərlə biz")}
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
              {[
                { reqem: "120+", ad: "Qoşulan kənd" },
                { reqem: "240+", ad: "Xoşbəxt ev sahibi" },
                { reqem: "2 400+", ad: "Uğurlu rezervasiya" },
                { reqem: "26", ad: "Region" },
              ].map((r, i) => (
                <div
                  key={i}
                  className="text-center p-6 rounded-2xl bg-secondary/40 ring-1 ring-border"
                >
                  <div className="text-4xl md:text-5xl text-primary font-semibold whitespace-nowrap">
                    {r.reqem}
                  </div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground mt-2">
                    {m(r.ad)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Dəyərlərimiz */}
        <section className="py-20 bg-secondary/30">
          <div className="container mx-auto px-6 max-w-4xl">
            <h2 className="text-3xl md:text-4xl text-foreground mb-10">
              {m("Dəyərlərimiz")}
            </h2>
            <div className="space-y-5">
              {[
                ["Şəffaflıq", "Elanda gördüyün qiymət yekundur. Platforma ev sahibinin qazancından 10% komissiya alır, gizli ödəniş yoxdur."],
                ["Yerli icmaya dəstək", "Hər rezervasiyanın 90%-i birbaşa ev sahibinə köçürülür."],
                ["Təbiətin qorunması", "Mövcud evlər, yerli ərzaq, davamlı turizm."],
                ["Səmimiyyət", "Stok şəkillər yox — real evlər, real insanlar."],
              ].map(([ad, metn], i) => (
                <div key={i} className="flex gap-4 items-baseline">
                  <span className="text-2xl text-gold w-10 shrink-0">
                    0{i + 1}
                  </span>
                  <div>
                    <h3 className="text-xl text-foreground">{m(ad)}</h3>
                    <p className="text-muted-foreground">{m(metn)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Komanda */}
        <section id="komanda" className="py-20 scroll-mt-24">
          <div className="container mx-auto px-6 max-w-4xl">
            <h2 className="text-3xl md:text-4xl text-foreground mb-3">
              {m("Komanda")}
            </h2>
            <p className="text-muted-foreground mb-10 max-w-2xl">
              {m("Kəndim Qarabağ Universitetində VBİS fənni üzrə capstone layihəsi kimi hazırlanıb: problem analizindən verilənlər bazasına və işlək sayta qədər.")}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {KOMANDA.map((u) => (
                <div key={u.ad} className="flex gap-4 items-start p-6 rounded-2xl bg-secondary/40 ring-1 ring-border">
                  <div className="h-14 w-14 shrink-0 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-lg font-semibold">
                    {u.ad.split(" ").map((s) => s[0]).join("")}
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">{u.ad}</h3>
                    <p className="text-sm text-primary font-medium">{m(u.rol)}</p>
                    <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{m(u.metn)}</p>
                  </div>
                </div>
              ))}
            </div>
            <p className="text-sm text-muted-foreground mt-8">
              {m("Elmi rəhbər")}: <span className="font-medium text-foreground">Şamil Hümbətov</span>
            </p>
          </div>
        </section>

        {/* CTA */}
        <section className="py-24 bg-primary text-primary-foreground relative overflow-hidden">
          <div className="container mx-auto px-6 relative text-center max-w-2xl">
            <h2 className="text-3xl md:text-5xl mb-4">
              {m("Sən də bizə qoşul")}
            </h2>
            <p className="text-background/70 mb-8">
              {m("İstər qonaq, istər ev sahibi ol — Kəndim sənin də hekayənə yer açır.")}
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              <Link to="/elanlar">
                <Button className="rounded-full bg-white text-primary hover:bg-white/90 px-7 h-12">
                  {m("Ev tap")}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link to="/evini-yerlesdir">
                <Button
                  variant="outline"
                  className="rounded-full border-background/40 text-background bg-transparent hover:bg-background/10 px-7 h-12"
                >
                  {m("Elan yerləşdir")}
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <AltPanel />
    </div>
  );
};

export default Haqqimizda;