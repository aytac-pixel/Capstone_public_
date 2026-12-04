// Birinci 3D Səhifə — açılışdakı immersive Hero ekran.
// Editlər:
//  - "Kəndim" yazısı bir az yuxarıda
//  - Alt ağ yazı silindi
//  - Karusel kartları daha kiçik və mausla saga-sola sürüklənə bilir (drag-scroll)
//  - Arxa fon mausla dəyişmir (Sehne3D-də ləğv edildi)
//  - Şəklin üstündə tünd örtük: "Kəndim" ağ və aydın oxunur
//  - Yazının altında əsas göstəricilər: kənd, region, reytinq, qonaq

import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, MapPin, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Sehne3D } from "./Sehne3D";
import kendDag from "@/frontend/medialar/banner/kend-dag.jpg";
import { useElanlar } from "@/backend/api";
import { useMetn } from "@/frontend/dil/metn";

const HERFLER = ["K", "ə", "n", "d", "i", "m"];

// Əsas göstəricilər (etiketlər tərcümə faylındadır: hero.stats.*)
const GOSTERICILER = [
  { reqem: "120+", acar: "villages" },
  { reqem: "26", acar: "regions" },
  { reqem: "4.9", acar: "rating", ulduz: true },
  { reqem: "2 400+", acar: "guests" },
];

// 3D səhnə yüklənmədikdə (məs. bulud teksturu açılmasa) bütün səhifə ağ qalmasın.
class SehneQoruyucu extends Component<{ children: ReactNode }, { xeta: boolean }> {
  state = { xeta: false };
  static getDerivedStateFromError() {
    return { xeta: true };
  }
  render() {
    return this.state.xeta ? null : this.props.children;
  }
}

export const Birinci3DSehife = () => {
  const { t } = useTranslation();
  const [hazir, setHazir] = useState(false);
  const { m } = useMetn();

  useEffect(() => {
    const t = setTimeout(() => setHazir(true), 150);
    return () => clearTimeout(t);
  }, []);

  const { elanlar } = useElanlar();
  const karuselElanlari = elanlar.slice(0, 8);

  // Sürükləmə (drag-to-scroll) məntiqi
  const trackRef = useRef<HTMLDivElement>(null);
  const drag = useRef({ aktiv: false, startX: 0, scrollX: 0 });

  const dragBasla = (clientX: number) => {
    if (!trackRef.current) return;
    drag.current = {
      aktiv: true,
      startX: clientX,
      scrollX: trackRef.current.scrollLeft,
    };
  };
  const dragHerek = (clientX: number) => {
    if (!drag.current.aktiv || !trackRef.current) return;
    trackRef.current.scrollLeft =
      drag.current.scrollX - (clientX - drag.current.startX);
  };
  const dragBitir = () => {
    drag.current.aktiv = false;
  };

  const ikinciyeKes = () => {
    document.getElementById("ikinci-sehife")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      className="relative w-full h-screen overflow-hidden bg-cover bg-center"
      // 3D səhnə yüklənməsə də şəkil görünsün
      style={{ backgroundImage: `url(${kendDag})` }}
    >
      {/* 3D arxa plan */}
      <div className="absolute inset-0">
        <SehneQoruyucu>
          <Sehne3D />
        </SehneQoruyucu>
      </div>

      {/* Tünd örtük — yazı fonla qarışmasın */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(to bottom, rgba(10,25,18,0.35) 0%, rgba(10,25,18,0.55) 45%, rgba(10,25,18,0.7) 100%)",
        }}
      />


      {/* "Kəndim" yazısı — mərkəzdə */}
      <div className="relative z-10 h-full flex flex-col items-center justify-center px-6 pb-48 md:pb-56">
        <h1
          className="font-semibold text-white select-none"
          style={{
            perspective: "800px",
            transformStyle: "preserve-3d",
            textShadow: "0 4px 24px rgba(0,0,0,0.45)",
          }}
        >
          <span className="flex items-end gap-0.5 md:gap-1 text-7xl md:text-9xl tracking-tight">
            {HERFLER.map((h, i) => (
              <span
                key={i}
                className="inline-block transition-all duration-700 ease-out"
                style={{
                  transform: hazir
                    ? "translateY(0) translateZ(0) scale(1)"
                    : "translateY(80px) translateZ(-200px) scale(0.4)",
                  opacity: hazir ? 1 : 0,
                  transitionDelay: `${i * 130}ms`,
                }}
              >
                {h}
              </span>
            ))}
          </span>
        </h1>

        {/* Əsas göstəricilər — reytinq birbaşa ilk ekranda */}
        <dl
          className="mt-6 md:mt-8 grid grid-cols-2 md:flex md:items-stretch gap-3 md:gap-0 rounded-2xl bg-black/30 ring-1 ring-white/20 backdrop-blur-sm px-4 py-4 md:px-2 md:py-5 text-white transition-opacity duration-700"
          style={{ opacity: hazir ? 1 : 0, transitionDelay: "900ms" }}
        >
          {GOSTERICILER.map(({ reqem, acar, ulduz }, i) => (
            <div
              key={acar}
              className={`flex flex-col items-center md:px-8 ${i > 0 ? "md:border-l md:border-white/25" : ""}`}
            >
              <dt className="order-2 mt-1 text-sm md:text-base tracking-wide text-white/85">
                {t(`hero.stats.${acar}`)}
              </dt>
              <dd className="order-1 inline-flex items-center gap-1.5 text-3xl md:text-4xl font-semibold leading-none">
                {ulduz && <Star className="h-6 w-6 md:h-7 md:w-7 fill-current text-white" aria-hidden="true" />}
                {reqem}
              </dd>
            </div>
          ))}
        </dl>

        {/* Karusel — daha kiçik kartlar, mausla sürüklənir */}
        <div
          className="absolute bottom-24 left-0 right-0"
          style={{ perspective: "1200px" }}
        >
          <div
            ref={trackRef}
            onMouseDown={(e) => dragBasla(e.clientX)}
            onMouseMove={(e) => dragHerek(e.clientX)}
            onMouseUp={dragBitir}
            onMouseLeave={dragBitir}
            onTouchStart={(e) => dragBasla(e.touches[0].clientX)}
            onTouchMove={(e) => dragHerek(e.touches[0].clientX)}
            onTouchEnd={dragBitir}
            className="flex gap-4 overflow-x-auto scrollbar-hide cursor-grab active:cursor-grabbing px-8 pb-4 mask-fade scroll-smooth select-none"
            style={{ transformStyle: "preserve-3d" }}
          >
            {karuselElanlari.map((e, i) => (
              <Link
                key={`${e.id}-${i}`}
                to={`/elan/${e.slug}`}
                draggable={false}
                onClick={(ev) => {
                  // əgər sürükləmə baş veribsə klik baş vermir
                  if (Math.abs(ev.clientX - drag.current.startX) > 5) ev.preventDefault();
                }}
                className="block w-52 shrink-0 rounded-xl overflow-hidden bg-card shadow-soft ring-1 ring-border hover:ring-primary transition-all duration-300"
              >
                <div className="relative h-32">
                  <img
                    src={e.sekiller[0]}
                    alt={e.baslq}
                    draggable={false}
                    className="w-full h-full object-cover pointer-events-none"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-foreground/85 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-2 text-background">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-2.5 w-2.5" />
                        {e.rayon}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-2.5 w-2.5 fill-current" />
                        {e.reyting}
                      </span>
                    </div>
                    <h3 className="text-xs font-semibold mt-0.5 truncate">
                      {e.baslq}
                    </h3>
                    <div className="text-[11px] font-semibold">
                      {Math.round(e.qiymet * 1.03)}₼/{m("gecə")}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <button
          onClick={ikinciyeKes}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 text-white/75 hover:text-white transition-colors"
        >
          <span className="text-[11px] uppercase tracking-widest font-semibold">
            {t("hero.scrollHint")}
          </span>
          <ChevronDown className="h-5 w-5" />
        </button>
      </div>

      <style>{`
        .mask-fade {
          mask-image: linear-gradient(to right, transparent 0, black 80px, black calc(100% - 80px), transparent 100%);
          -webkit-mask-image: linear-gradient(to right, transparent 0, black 80px, black calc(100% - 80px), transparent 100%);
        }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </section>
  );
};