// Evini yerləşdir səhifəsi — elan admin təsdiqi olmadan dərhal dərc olunur (BR).

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Home, MapPin, ImagePlus, Sparkles, ArrowRight } from "lucide-react";
import { YuxariPanel } from "@/frontend/komponentler/maket/YuxariPanel";
import { AltPanel } from "@/frontend/komponentler/maket/AltPanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BolgeSecici } from "@/frontend/komponentler/forma/BolgeSecici";
import { XidmetSecici } from "@/frontend/komponentler/forma/XidmetSecici";
import { toast } from "sonner";
import type { Bolge } from "@/backend/melumat/bolgeler";
import { useSessiya, elanYarat, sekilYukle } from "@/backend/api";
import { supabase } from "@/backend/supabase";
import { z } from "zod";
import { useMetn } from "@/frontend/dil/metn";

// Ev yerləşdirmə forması üçün validation sxemi
const evYerlesdirSxemi = z.object({
  ad: z.string().trim().min(3, "Ev adı ən azı 3 simvol olmalıdır").max(100, "Ev adı maksimum 100 simvol ola bilər"),
  tesvir: z.string().trim().max(2000, "Təsvir maksimum 2000 simvol ola bilər"),
  telefon: z.string().trim().regex(/^\+994\s?\d{2}\s?\d{3}\s?\d{2}\s?\d{2}$/, {
    message: "Telefon nömrəsi düzgün formatda deyil (+994 XX XXX XX XX)"
  }),
  qiymet: z.number().min(1, "Qiymət ən azı 1 AZN olmalıdır").max(10000, "Qiymət maksimum 10000 AZN ola bilər"),
});

const EviniYerleshdir = () => {
  const navigate = useNavigate();
  const { m } = useMetn();
  const { istifadeci, profil, yuklenir: sessiyaYuklenir } = useSessiya();

  // Auth gate — daxil olmayan istifadəçini girişə yönləndir,
  // sonra avtomatik bu səhifəyə qayıtsın.
  useEffect(() => {
    if (!sessiyaYuklenir && !istifadeci) {
      navigate("/giris?redirect=/evini-yerlesdir", { replace: true });
    }
  }, [sessiyaYuklenir, istifadeci, navigate]);

  const [bolge, setBolge] = useState<Bolge | null>(null);
  const [xidmetler, setXidmetler] = useState<string[]>([]);
  const [ad, setAd] = useState("");
  const [tip, setTip] = useState("butov_ev");
  const [qiymet, setQiymet] = useState("");
  const [tesvir, setTesvir] = useState("");
  const [telefon, setTelefon] = useState("");
  const [unvan, setUnvan] = useState("");
  const [qonaq, setQonaq] = useState("2");
  const [otaq, setOtaq] = useState("1");
  const [sekiller, setSekiller] = useState<File[]>([]);
  const [yuklenir, setYuklenir] = useState(false);

  const gonder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!istifadeci) {
      toast.error(m("Elan göndərmək üçün daxil ol."));
      navigate("/giris");
      return;
    }

    if (!bolge) {
      toast.error(m("Bölgə seçilməlidir."));
      return;
    }

    // BR-06, BR-07
    if (!unvan.trim()) return toast.error(m("Ünvan məcburidir."));
    if (+qonaq < 1 || +otaq < 1) return toast.error(m("Qonaq və otaq sayı ən azı 1 olmalıdır."));
    if (sekiller.length < 1 || sekiller.length > 10) return toast.error(m("1-dən 10-a qədər şəkil seçin."));

    // Validation
    const validation = evYerlesdirSxemi.safeParse({
      ad,
      tesvir,
      telefon,
      qiymet: Number(qiymet),
    });

    if (!validation.success) {
      toast.error(m(validation.error.errors[0].message));
      return;
    }

    setYuklenir(true);
    try {
      const urller = await Promise.all(sekiller.map((f) => sekilYukle(istifadeci.id, f)));
      // Telefon profildə saxlanılır, qonağa yalnız təsdiqlənmiş rezervasiyadan sonra görünür (BR-24)
      await supabase.from("profiller").update({ telefon: telefon.replace(/\s/g, "") }).eq("istifadeci_id", istifadeci.id);
      const { slug } = await elanYarat(istifadeci.id, {
        baslq: ad,
        tesvir,
        region: bolge.ad,
        rayon: bolge.rayon,
        tip,
        qiymet: Number(qiymet),
        xidmetler,
        ev_sahibi: profil?.ad_soyad ?? "",
        unvan: unvan.trim(),
        qonaq: +qonaq,
        yatag: +otaq,
        sekiller: urller,
      });
      toast.success(m("Elanın dərc olundu!"));
      navigate(`/elan/${slug}`);
    } catch (err) {
      toast.error(m((err as Error).message));
    } finally {
      setYuklenir(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <YuxariPanel />

      <main className="flex-1 pt-28 pb-20">
        <div id="elan-hero" className="container mx-auto px-6 max-w-3xl">
          <div className="text-center mb-10">
            <h1 className="text-4xl font-semibold text-foreground">
              {m("Evini yerləşdir")}
            </h1>
            <p className="text-muted-foreground mt-2">
              {m("Yalnız 3% komissiya. Hər rezervasiyaya sən təsdiq verirsən.")}
            </p>
          </div>

          <form
            id="elan-form"
            onSubmit={gonder}
            className="bg-card rounded-2xl p-8 ring-1 ring-border shadow-soft space-y-6"
          >
            {/* Addım 1: əsas məlumatlar */}
            <section className="space-y-4">
              <h2 className="text-xl flex items-center gap-2">
                <Home className="h-5 w-5 text-primary" />
                {m("Əsas məlumatlar")}
              </h2>
              <div>
                <Label>{m("Evin adı")}</Label>
                <Input
                  value={ad}
                  onChange={(e) => setAd(e.target.value)}
                  placeholder={m("məs. Xınalıq Daş Evi")}
                />
              </div>
              <div>
                <Label>{m("Yerləşmə növü")}</Label>
                <select
                  value={tip}
                  onChange={(e) => setTip(e.target.value)}
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="butov_ev">{m("Bütöv ev")}</option>
                  <option value="xususi_otaq">{m("Xüsusi otaq")}</option>
                  <option value="daxma">{m("Daxma")}</option>
                  <option value="daw_ev">{m("Daş ev")}</option>
                </select>
              </div>
              <div>
                <Label>{m("Bölgə")}</Label>
                <div className="rounded-xl ring-1 ring-input">
                  <BolgeSecici deyer={bolge} deyisdi={setBolge} />
                </div>
              </div>
            </section>

            {/* Addım 2: media + xidmətlər */}
            <section className="space-y-4 border-t border-border pt-6">
              <h2 className="text-xl flex items-center gap-2">
                <ImagePlus className="h-5 w-5 text-primary" />
                {m("Şəkillər və xidmətlər")}
              </h2>
              <label className="w-full h-32 rounded-xl border-2 border-dashed border-border hover:border-primary transition-colors flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-primary cursor-pointer">
                <ImagePlus className="h-6 w-6" />
                <span className="text-sm">{sekiller.length ? m("{{n}} şəkil seçilib", { n: sekiller.length }) : m("Şəkilləri yüklə (1–10)")}</span>
                <input type="file" accept="image/*" multiple className="hidden"
                  onChange={(e) => setSekiller(Array.from(e.target.files ?? []).slice(0, 10))} />
              </label>
              <div>
                <Label>{m("Təklif etdiyin fəaliyyətlər")}</Label>
                <div className="rounded-xl ring-1 ring-input">
                  <XidmetSecici secilmisler={xidmetler} deyisdi={setXidmetler} />
                </div>
              </div>
            </section>

            {/* Addım 3: qiymət + təsvir */}
            <section className="space-y-4 border-t border-border pt-6">
              <h2 className="text-xl flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                {m("Qiymət və təsvir")}
              </h2>
              <div>
                <Label>{m("Gecəlik qiymət (AZN)")}</Label>
                <Input
                  type="number"
                  value={qiymet}
                  onChange={(e) => setQiymet(e.target.value)}
                  placeholder={m("məs. 65")}
                />
                <p className="text-[11px] text-muted-foreground mt-1">
                  {m("Platforma komissiyası (hazırda 10%) qazancından çıxılır.")}
                </p>
              </div>
              <div>
                <Label>{m("Təsvir")}</Label>
                <Textarea
                  rows={4}
                  value={tesvir}
                  onChange={(e) => setTesvir(e.target.value)}
                  placeholder={m("Evini, mühitini və qonağa təklif etdiklərini yaz...")}
                />
              </div>
              <div>
                <Label>{m("Əlaqə telefonu")}</Label>
                <Input
                  value={telefon}
                  onChange={(e) => setTelefon(e.target.value)}
                  placeholder="+994 ..."
                />
              </div>
              <div>
                <Label>{m("Ünvan")}</Label>
                <Input value={unvan} onChange={(e) => setUnvan(e.target.value)} placeholder={m("Kənd, küçə, ev")} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>{m("Maksimum qonaq")}</Label>
                  <Input type="number" min={1} value={qonaq} onChange={(e) => setQonaq(e.target.value)} />
                </div>
                <div>
                  <Label>{m("Otaq sayı")}</Label>
                  <Input type="number" min={1} value={otaq} onChange={(e) => setOtaq(e.target.value)} />
                </div>
              </div>
            </section>

            <Button
              type="submit"
              disabled={yuklenir}
              className="w-full bg-gradient-warm text-primary-foreground hover:shadow-gold"
            >
              {yuklenir ? m("Göndərilir...") : m("Elanı göndər")}
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </form>
        </div>
      </main>

      <AltPanel />
    </div>
  );
};

export default EviniYerleshdir;
