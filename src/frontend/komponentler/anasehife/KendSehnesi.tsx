// Kənd səhnəsi — ilk ekranın fonu: real dağ-kənd şəkli, yavaş hərəkətlə canlandırılıb.
//  - Şəkil çox yavaş yaxınlaşır və sürüşür (Ken Burns)
//  - Üstündən yüngül duman keçir
//  - Bir-iki quş uçur
// "prefers-reduced-motion" açıqdırsa hamısı dayanır, şəkil sabit qalır.

import kendDag from "@/frontend/medialar/banner/kend-dag.jpg";

export const KendSehnesi = () => (
  <div className="absolute inset-0 overflow-hidden bg-[hsl(152_30%_14%)]" aria-hidden="true">
    {/* Real şəkil */}
    <div
      className="ks-sekil absolute -inset-[4%] bg-cover bg-center"
      style={{ backgroundImage: `url(${kendDag})` }}
    />

    {/* Duman qatları */}
    <div className="ks-duman ks-duman-1" />
    <div className="ks-duman ks-duman-2" />

    {/* Quşlar */}
    <svg className="ks-quslar absolute left-0 top-[22%] h-10 w-24" viewBox="0 0 96 40">
      <g fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="2" strokeLinecap="round">
        <path className="ks-qanad" d="M4 20 q7 -7 14 0 q7 -7 14 0" />
        <path className="ks-qanad ks-qanad-2" d="M44 8 q5 -5 10 0 q5 -5 10 0" />
        <path className="ks-qanad" d="M36 32 q4 -4 8 0 q4 -4 8 0" />
      </g>
    </svg>

    <style>{`
      .ks-sekil {
        will-change: transform;
        animation: ks-kenburns 38s ease-in-out infinite alternate;
      }
      @keyframes ks-kenburns {
        0%   { transform: scale(1.02) translate(0, 0); }
        100% { transform: scale(1.12) translate(-2%, -1.5%); }
      }

      .ks-duman {
        position: absolute;
        left: -50%;
        width: 200%;
        pointer-events: none;
        filter: blur(30px);
        will-change: transform;
      }
      .ks-duman-1 {
        top: 18%;
        height: 28%;
        background:
          radial-gradient(40% 50% at 20% 50%, rgba(255,255,255,0.32), transparent 70%),
          radial-gradient(30% 45% at 60% 40%, rgba(255,255,255,0.24), transparent 70%),
          radial-gradient(35% 50% at 90% 60%, rgba(255,255,255,0.28), transparent 70%);
        animation: ks-axin 70s linear infinite;
      }
      .ks-duman-2 {
        top: 52%;
        height: 26%;
        background:
          radial-gradient(35% 50% at 10% 50%, rgba(240,248,242,0.26), transparent 70%),
          radial-gradient(40% 50% at 55% 55%, rgba(240,248,242,0.2), transparent 70%),
          radial-gradient(30% 45% at 85% 45%, rgba(240,248,242,0.24), transparent 70%);
        animation: ks-axin 95s linear infinite reverse;
      }
      @keyframes ks-axin {
        from { transform: translateX(0); }
        to   { transform: translateX(25%); }
      }

      .ks-quslar { animation: ks-qus 42s linear infinite; animation-delay: -8s; }
      @keyframes ks-qus {
        0%   { transform: translate(-10vw, 4vh); }
        50%  { transform: translate(50vw, -2vh); }
        100% { transform: translate(110vw, 3vh); }
      }
      .ks-qanad { transform-box: fill-box; transform-origin: center; animation: ks-qanad 1.6s ease-in-out infinite alternate; }
      .ks-qanad-2 { animation-delay: .5s; }
      @keyframes ks-qanad { from { transform: scaleY(1); } to { transform: scaleY(.55); } }

      @media (prefers-reduced-motion: reduce) {
        .ks-sekil, .ks-duman, .ks-qanad { animation: none !important; }
        .ks-quslar { display: none; }
      }
    `}</style>
  </div>
);
