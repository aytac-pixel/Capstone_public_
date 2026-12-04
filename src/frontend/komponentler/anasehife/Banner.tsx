// Banner — Ana səhifənin 2-ci ekranı: axtarış paneli.
// Əsas göstəricilər (kənd, region, reytinq, qonaq) ilk ekrandadır (Birinci3DSehife).
// Sadə krem fon, yaşıl aksent.
import { AxtarisPaneli } from "./AxtarisPaneli";

export const Banner = () => (
  <section className="relative w-full bg-secondary">
    <div className="container mx-auto px-6 relative z-10 py-16 md:py-20">
      <div className="max-w-4xl">
        <AxtarisPaneli />
      </div>
    </div>
  </section>
);
