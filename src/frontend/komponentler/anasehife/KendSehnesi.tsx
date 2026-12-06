// Kənd səhnəsi — ilk ekranın animasiyalı fonu (şəkil yoxdur, yalnız SVG).
// Dağ qatları, günəş, sürünən buludlar, duman, kiçik kənd evləri və baca tüstüsü.
// Hərəkətlər çox yavaş və sakitdir; "prefers-reduced-motion" açıqdırsa hamısı dayanır.

const Agac = ({ x, y, s = 1, reng }: { x: number; y: number; s?: number; reng: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 -46 L-14 -14 L-7 -14 L-18 6 L18 6 L7 -14 L14 -14 Z" fill={reng} />
    <rect x="-2" y="6" width="4" height="7" fill={reng} />
  </g>
);

const Ev = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-20" y="-22" width="40" height="22" fill="#fbf8f1" />
    <path d="M-25 -21 L0 -40 L25 -21 Z" fill="hsl(152 40% 26%)" />
    <rect x="-6" y="-13" width="9" height="13" fill="hsl(150 30% 34%)" />
    <rect x="8" y="-16" width="7" height="6" rx="1" fill="hsl(42 80% 78%)" className="ks-pencere" />
    <rect x="11" y="-40" width="5" height="10" fill="#efe9dc" />
  </g>
);

const Bulud = ({ className, y, s = 1 }: { className: string; y: number; s?: number }) => (
  <g className={className}>
    <g transform={`translate(0 ${y}) scale(${s})`} fill="#ffffff">
      <ellipse cx="0" cy="0" rx="70" ry="22" />
      <ellipse cx="-34" cy="-10" rx="34" ry="24" />
      <ellipse cx="18" cy="-20" rx="40" ry="30" />
      <ellipse cx="56" cy="-4" rx="30" ry="18" />
    </g>
  </g>
);

export const KendSehnesi = () => (
  <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
    <svg
      className="h-full w-full"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMax slice"
    >
      <defs>
        <linearGradient id="ks-goy" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#eef5ee" />
          <stop offset="0.55" stopColor="#f8f4ea" />
          <stop offset="1" stopColor="#f3eee2" />
        </linearGradient>
        <radialGradient id="ks-gunes-isiq">
          <stop offset="0" stopColor="#fffaf0" stopOpacity="1" />
          <stop offset="0.35" stopColor="#fff6e4" stopOpacity="0.7" />
          <stop offset="1" stopColor="#fff6e4" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ks-on" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="hsl(152 42% 24%)" />
          <stop offset="1" stopColor="hsl(154 46% 14%)" />
        </linearGradient>
        <filter id="ks-yumsaq" x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="18" />
        </filter>
      </defs>

      {/* Səma */}
      <rect width="1440" height="900" fill="url(#ks-goy)" />

      {/* Günəş */}
      <g className="ks-gunes">
        <circle cx="1120" cy="210" r="190" fill="url(#ks-gunes-isiq)" />
        <circle cx="1120" cy="210" r="54" fill="#fffdf7" />
      </g>

      {/* Buludlar */}
      <Bulud className="ks-bulud ks-bulud-1" y={150} s={1.1} />
      <Bulud className="ks-bulud ks-bulud-2" y={250} s={0.7} />
      <Bulud className="ks-bulud ks-bulud-3" y={110} s={0.55} />

      {/* Quşlar */}
      <g className="ks-quslar" fill="none" stroke="hsl(152 30% 30%)" strokeWidth="2.2" strokeLinecap="round">
        <path d="M0 0 q8 -8 16 0 q8 -8 16 0" />
        <path d="M44 -18 q6 -6 12 0 q6 -6 12 0" />
        <path d="M30 22 q5 -5 10 0 q5 -5 10 0" />
      </g>

      {/* Uzaq qarlı dağlar */}
      <g className="ks-qat ks-qat-1">
        <path
          d="M-130 520 L80 380 L210 450 L380 300 L520 420 L640 350 L800 250 L960 390 L1090 320 L1240 410 L1380 290 L1570 440 L1570 900 L-130 900 Z"
          fill="hsl(150 22% 80%)"
        />
        <g fill="#ffffff" opacity="0.9">
          <path d="M800 250 L744 285 L770 280 L790 292 L808 281 L825 290 L840 285 Z" />
          <path d="M380 300 L346 330 L362 326 L376 336 L392 325 L405 333 L415 330 Z" />
          <path d="M1380 290 L1343 322 L1360 318 L1372 328 L1390 317 L1405 326 L1421 322 Z" />
        </g>
      </g>

      {/* Duman zolağı */}
      <ellipse className="ks-duman" cx="720" cy="520" rx="760" ry="38" fill="#ffffff" opacity="0.55" filter="url(#ks-yumsaq)" />

      {/* Orta təpələr */}
      <g className="ks-qat ks-qat-2">
        <path
          d="M-130 600 Q100 470 260 540 T600 500 T950 560 T1300 480 T1700 560 V900 H-130 Z"
          fill="hsl(148 26% 64%)"
        />
      </g>

      {/* Yaxın təpələr + kənd */}
      <g className="ks-qat ks-qat-3">
        <path
          d="M-130 690 Q200 590 450 650 T900 640 T1350 590 T1700 660 V900 H-130 Z"
          fill="hsl(150 32% 46%)"
        />
        {/* Kənd evləri */}
        <g>
          <g className="ks-tustu">
            <circle cx="1105" cy="568" r="5" />
            <circle cx="1105" cy="568" r="5" />
            <circle cx="1105" cy="568" r="5" />
          </g>
          <Ev x={1090} y={612} s={0.9} />
          <Ev x={1160} y={606} s={0.75} />
          <Ev x={1225} y={604} s={0.62} />
          <Agac x={1040} y={615} s={0.8} reng="hsl(152 40% 30%)" />
          <Agac x={1272} y={602} s={0.65} reng="hsl(152 40% 30%)" />
        </g>
        <Agac x={240} y={630} s={0.9} reng="hsl(152 40% 32%)" />
        <Agac x={275} y={636} s={0.7} reng="hsl(152 40% 32%)" />
        <Agac x={640} y={652} s={0.75} reng="hsl(152 40% 32%)" />
      </g>

      {/* Ön plan — tünd yaşıl təpə və ağaclar */}
      <g className="ks-qat ks-qat-4">
        <path
          d="M-130 770 Q300 690 650 740 T1350 720 T1700 740 V900 H-130 Z"
          fill="url(#ks-on)"
        />
        <Agac x={120} y={748} s={1.3} reng="hsl(154 46% 16%)" />
        <Agac x={170} y={758} s={1} reng="hsl(154 46% 16%)" />
        <Agac x={1330} y={722} s={1.4} reng="hsl(154 46% 16%)" />
        <Agac x={1385} y={732} s={1.05} reng="hsl(154 46% 16%)" />
      </g>
    </svg>

    <style>{`
      .ks-qat { transform-box: view-box; will-change: transform; }
      .ks-qat-1 { animation: ks-yelle 46s ease-in-out infinite alternate; }
      .ks-qat-2 { animation: ks-yelle 34s ease-in-out infinite alternate-reverse; }
      .ks-qat-3 { animation: ks-yelle 28s ease-in-out infinite alternate; }
      .ks-qat-4 { animation: ks-yelle-on 22s ease-in-out infinite alternate-reverse; }
      @keyframes ks-yelle { from { transform: translateX(-14px); } to { transform: translateX(14px); } }
      @keyframes ks-yelle-on { from { transform: translateX(-24px); } to { transform: translateX(24px); } }

      .ks-gunes { transform-box: fill-box; transform-origin: center; animation: ks-nefes 9s ease-in-out infinite alternate; }
      @keyframes ks-nefes { from { opacity: .85; transform: scale(.97); } to { opacity: 1; transform: scale(1.03); } }

      .ks-bulud { opacity: .9; }
      .ks-bulud-1 { animation: ks-bulud 95s linear infinite; animation-delay: -30s; }
      .ks-bulud-2 { animation: ks-bulud 130s linear infinite; animation-delay: -95s; opacity: .75; }
      .ks-bulud-3 { animation: ks-bulud 160s linear infinite; animation-delay: -10s; opacity: .7; }
      @keyframes ks-bulud { from { transform: translateX(-260px); } to { transform: translateX(1700px); } }

      .ks-quslar { animation: ks-qus 48s linear infinite; animation-delay: -12s; }
      @keyframes ks-qus {
        0%   { transform: translate(-120px, 330px); }
        50%  { transform: translate(720px, 280px); }
        100% { transform: translate(1600px, 320px); }
      }

      .ks-duman { animation: ks-duman 26s ease-in-out infinite alternate; }
      @keyframes ks-duman { from { transform: translateX(-60px); opacity: .4; } to { transform: translateX(60px); opacity: .65; } }

      .ks-tustu { fill: #ffffff; }
      .ks-tustu circle { transform-box: fill-box; transform-origin: center; opacity: 0; animation: ks-tustu 7.5s ease-out infinite; }
      .ks-tustu circle:nth-child(2) { animation-delay: 2.5s; }
      .ks-tustu circle:nth-child(3) { animation-delay: 5s; }
      @keyframes ks-tustu {
        0%   { transform: translate(0, 0) scale(.6); opacity: 0; }
        15%  { opacity: .75; }
        100% { transform: translate(18px, -70px) scale(2.4); opacity: 0; }
      }

      .ks-pencere { animation: ks-pencere 6s ease-in-out infinite alternate; }
      @keyframes ks-pencere { from { opacity: .7; } to { opacity: 1; } }

      @media (prefers-reduced-motion: reduce) {
        .ks-qat, .ks-gunes, .ks-bulud, .ks-quslar, .ks-duman, .ks-tustu circle, .ks-pencere { animation: none !important; }
        .ks-quslar, .ks-tustu { display: none; }
        .ks-bulud-1 { transform: translateX(380px); }
        .ks-bulud-2 { transform: translateX(1250px); }
        .ks-bulud-3 { transform: translateX(800px); }
      }
    `}</style>
  </div>
);
