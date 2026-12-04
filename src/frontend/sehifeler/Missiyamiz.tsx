// Missiyamız — Kəndim platformasının məqsədi və necə işlədiyi.
// Sadə yaşıl + ağ + krem palitra, tək şrift.

import { Link } from "react-router-dom";
import {
  Leaf,
  HeartHandshake,
  MountainSnow,
  Sprout,
  ArrowRight,
  Search,
  Home,
  ShieldCheck,
} from "lucide-react";
import { YuxariPanel } from "@/frontend/komponentler/maket/YuxariPanel";
import { AltPanel } from "@/frontend/komponentler/maket/AltPanel";
import { Button } from "@/components/ui/button";
import kendSekli from "@/frontend/medialar/banner/xinaliq-mountains.jpg";
import { useMetn } from "@/frontend/dil/metn";

const hedefler = [
  {
    icon: Sprout,
    ad: "Kənd sakinlərinə gəlir",
    metn: "Kənddə evi olan ailələrə boş otaqlarını və evlərini qonaqlara açaraq əlavə gəlir qazanmaq imkanı yaratmaq.",
  },
  {
    icon: MountainSnow,
    ad: "Kənd turizminin inkişafı",
    metn: "Azərbaycanın az tanınan kəndlərini ölkə daxilində və xaricdən gələn səyahətçilər üçün açmaq.",
  },
  {
    icon: HeartHandshake,
    ad: "Səmimi qonaqpərvərlik",
    metn: "Otel sterilliyi yox, ailə hərarəti: qonaq kənd evinin, süfrənin və gündəlik həyatın bir hissəsi olur.",
  },
  {
    icon: Leaf,
    ad: "Davamlı turizm",
    metn: "Yeni tikinti yox, mövcud evlər və yerli məhsullar. Təbiəti və kəndin həyat tərzini qoruyuruq.",
  },
];

const addimlar = [
  {
    icon: Search,
    ad: "Səyahətçi üçün",
    metn: "Regiona, qiymətə və tarixə görə kənd evi tap, ev sahibi ilə yazış və rezervasiya et.",
  },
  {
    icon: Home,
    ad: "Ev sahibi üçün",
    metn: "Eyni hesabla evini bir neçə addımda yerləşdir, şəkillərini yüklə və qonaq qəbul etməyə başla.",
  },
  {
    icon: ShieldCheck,
    ad: "Etibar üçün",
    metn: "Real rəylər, şəffaf qiymətlər və şikayət imkanı ilə hər iki tərəf üçün təhlükəsiz platforma.",
  },
];

const Missiyamiz = () => {
  const { m } = useMetn();
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <YuxariPanel />

      <main className="flex-1">
        {/* Hero */}
        <section id="missiya-hero" className="relative h-[60vh] min-h-[420px] w-full overflow-hidden">
          <img
            src={kendSekli}
            alt={m("Azərbaycan kəndi")}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-foreground/50" />
          <div className="container mx-auto px-6 relative z-10 h-full flex flex-col justify-end pb-16">
            <p className="text-white/80 text-xs uppercase tracking-[0.3em] font-semibold mb-3">
              {m("Missiyamız")}
            </p>
            <h1 className="text-4xl md:text-6xl font-semibold text-white max-w-3xl leading-tight">
              {m("Kəndləri səyahətçilərlə, səyahətçiləri kəndlərlə birləşdiririk")}
            </h1>
          </div>
        </section>

        {/* Missiya bəyanatı */}
        <section className="py-20">
          <div className="container mx-auto px-6 max-w-3xl text-center">
            <p className="text-xl md:text-2xl text-foreground/85 leading-relaxed">
              <span className="font-semibold text-primary">{m("Kəndim")}</span> {m("Azərbaycanda kənd turizmi və kirayə ev platformasıdır. Məqsədimiz kənd evlərini tapmağı, yerləşdirməyi və rezervasiya etməyi hamı üçün sadə, şəffaf və etibarlı etməkdir.")}
            </p>
          </div>
        </section>

        {/* Hədəflər */}
        <section className="py-20 bg-secondary">
          <div className="container mx-auto px-6">
            <h2 className="text-3xl md:text-4xl text-foreground mb-12 text-center">
              {m("Nəyə çalışırıq")}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
              {hedefler.map(({ icon: Icon, ad, metn }) => (
                <div key={ad} className="rounded-2xl p-7 bg-background ring-1 ring-border">
                  <Icon className="h-8 w-8 text-primary mb-4" strokeWidth={1.5} />
                  <h3 className="text-xl text-foreground mb-2">{m(ad)}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{m(metn)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Necə işləyir */}
        <section className="py-20">
          <div className="container mx-auto px-6 max-w-5xl">
            <h2 className="text-3xl md:text-4xl text-foreground mb-12 text-center">
              {m("Bunu necə edirik")}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {addimlar.map(({ icon: Icon, ad, metn }) => (
                <div key={ad} className="text-center p-6">
                  <div className="mx-auto mb-4 h-14 w-14 rounded-full bg-secondary flex items-center justify-center">
                    <Icon className="h-6 w-6 text-primary" strokeWidth={1.6} />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">{m(ad)}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{m(metn)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-24 bg-primary text-primary-foreground">
          <div className="container mx-auto px-6 text-center max-w-2xl">
            <h2 className="text-3xl md:text-5xl mb-4">{m("Bu yolda bizə qoşul")}</h2>
            <p className="text-primary-foreground/75 mb-8">
              {m("Kənd evi axtarırsan, ya da evinin qapısını qonaqlara açmaq istəyirsən: hər ikisi buradan başlayır.")}
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              <Link to="/elanlar">
                <Button className="rounded-full bg-white text-primary hover:bg-white/90 px-7 h-12">
                  {m("Elanlara bax")}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link to="/evini-yerlesdir">
                <Button
                  variant="outline"
                  className="rounded-full border-white/40 text-white bg-transparent hover:bg-white/10 px-7 h-12"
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

export default Missiyamiz;
