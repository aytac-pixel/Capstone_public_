// Missiyamız — Kəndim platformasının məqsədi və necə işlədiyi.
// Sadə yaşıl + ağ + krem palitra, tək şrift.

import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  Leaf,
  HeartHandshake,
  MountainSnow,
  Sprout,
  ArrowRight,
  Search,
  Home,
  ShieldCheck,
  BookOpen,
} from "lucide-react";
import { YuxariPanel } from "@/frontend/komponentler/maket/YuxariPanel";
import { AltPanel } from "@/frontend/komponentler/maket/AltPanel";
import { Button } from "@/components/ui/button";
import { supabase } from "@/backend/supabase";
import home1 from "@/frontend/medialar/evler/home1.jpg";
import home4 from "@/frontend/medialar/evler/home4.jpg";
import home6 from "@/frontend/medialar/evler/home6.jpg";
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

// Hekayələr (əvvəl ayrıca /hekayeler səhifəsi idi): Supabase hekayeler cədvəlindən oxunur,
// cədvəl boşdursa nümunə hekayələr göstərilir.
const FON_SEKILLERI = [home1, home4, home6];

type Hekaye = {
  id: string;
  ad_soyad: string;
  seher: string;
  metn: string;
};

const NUMUNE_HEKAYELER: Hekaye[] = [
  {
    id: "n1",
    ad_soyad: "Aysel Məmmədova",
    seher: "Bakı",
    metn: "Xınalıqdakı 3 gün ömürlük xatirə oldu. Ev sahibəsi Səkinə xala bizi ailə kimi qarşıladı, yerli yeməklər inanılmaz idi.",
  },
  {
    id: "n2",
    ad_soyad: "Markus Weber",
    seher: "Berlin",
    metn: "Almaniyadan gəlmişdim və bu, həyatımın ən səmimi səyahəti oldu. Dağlar, yemək, insanlar: hər şey əsl idi.",
  },
  {
    id: "n3",
    ad_soyad: "Anna Sokolova",
    seher: "Moskva",
    metn: "Lahıc gözləntilərimi aşdı. Yerli ustanın yanında mis qab ustad dərsi ayrıca bir zövq idi.",
  },
];

const Missiyamiz = () => {
  const { m } = useMetn();
  const [hekayeler, setHekayeler] = useState<Hekaye[]>([]);

  useEffect(() => {
    supabase
      .from("hekayeler")
      .select("*")
      .order("yaradilma_tarixi", { ascending: false })
      .then(({ data }) => setHekayeler((data ?? []) as Hekaye[]));
  }, []);

  useEffect(() => {
    if (window.location.hash === "#hekayeler") {
      document.getElementById("hekayeler")?.scrollIntoView({ block: "start" });
    }
  }, []);

  const gosterilen = hekayeler.length ? hekayeler : NUMUNE_HEKAYELER;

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

        {/* Hekayələr */}
        <section id="hekayeler" className="py-20 bg-secondary scroll-mt-24">
          <div className="container mx-auto px-6">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <BookOpen className="h-8 w-8 text-primary mx-auto mb-3" strokeWidth={1.5} />
              <h2 className="text-3xl md:text-4xl text-foreground">{m("Hekayələr")}</h2>
              <p className="text-muted-foreground mt-2">
                {m("Missiyamızın nəticəsi: Kəndim qonaqlarının paylaşdığı təcrübələr")}
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {gosterilen.map((h, i) => (
                <article key={h.id} className="bg-background rounded-2xl overflow-hidden ring-1 ring-border">
                  <div className="aspect-[4/3] overflow-hidden">
                    <img
                      src={FON_SEKILLERI[i % FON_SEKILLERI.length]}
                      alt={h.ad_soyad}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5">
                    <h3 className="text-lg font-semibold text-foreground">{m(h.ad_soyad)}</h3>
                    <p className="text-xs text-muted-foreground">{m(h.seher)}</p>
                    <p className="text-sm text-foreground/80 mt-3 line-clamp-4">"{m(h.metn)}"</p>
                  </div>
                </article>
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
