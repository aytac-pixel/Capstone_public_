// Kəndim loqosu — yaşıl nişan (dağ + günəş) və rəngli yazı.
// tonu="acig"  → ağ fonda (header, giriş səhifəsi)
// tonu="tund"  → tünd yaşıl fonda (footer)

type Props = {
  tonu?: "acig" | "tund";
  olcu?: "kicik" | "orta";
  className?: string;
};

export const KendimNisan = ({ tonu = "acig", olcu = "orta" }: Omit<Props, "className">) => {
  const kutu = olcu === "kicik" ? "h-8 w-8 rounded-lg" : "h-9 w-9 rounded-xl";
  const fon =
    tonu === "acig"
      ? "bg-gradient-to-br from-[hsl(150_42%_40%)] to-[hsl(152_48%_22%)] shadow-[0_6px_16px_-6px_hsl(150_45%_25%/0.6)]"
      : "bg-white";
  const dag = tonu === "acig" ? "#ffffff" : "hsl(150 42% 28%)";
  const dagArxa = tonu === "acig" ? "rgba(255,255,255,0.55)" : "hsl(150 30% 60%)";
  const gunes = tonu === "acig" ? "hsl(40 70% 92%)" : "hsl(150 38% 40%)";

  return (
    <span className={`inline-flex shrink-0 items-center justify-center ${kutu} ${fon}`}>
      <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" aria-hidden="true">
        <circle cx="17" cy="6.5" r="2.6" fill={gunes} />
        <path d="M1.5 20 L9 9.5 L13 15 L15.5 12 L22.5 20 Z" fill={dagArxa} />
        <path d="M1.5 20 L9 9.5 L16.5 20 Z" fill={dag} />
        <path d="M9 9.5 L7.2 12 L8.3 11.6 L9 12.4 L9.8 11.6 L10.8 12 Z" fill={tonu === "acig" ? "hsl(150 40% 30%)" : "#fff"} opacity="0.35" />
      </svg>
    </span>
  );
};

export const KendimLogo = ({ tonu = "acig", olcu = "orta", className = "" }: Props) => {
  const yazi =
    tonu === "acig"
      ? "bg-gradient-to-r from-[hsl(152_48%_22%)] to-[hsl(148_40%_38%)] bg-clip-text text-transparent"
      : "text-white";
  const yaziOlcu = olcu === "kicik" ? "text-lg" : "text-xl";

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <KendimNisan tonu={tonu} olcu={olcu} />
      <span className={`${yaziOlcu} font-bold tracking-tight ${yazi}`}>Kəndim</span>
    </span>
  );
};
