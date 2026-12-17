// Evini yerləşdir səhifəsi — elan admin təsdiqi olmadan dərhal dərc olunur (BR).
// /elan/:slug/redakte ünvanında eyni forma elanın redaktəsi üçün işləyir.

import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Home, ImagePlus, ArrowRight, Plus, Trash2, X, Wallet } from "lucide-react";
import { YuxariPanel } from "@/frontend/komponentler/maket/YuxariPanel";
import { AltPanel } from "@/frontend/komponentler/maket/AltPanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BolgeSecici } from "@/frontend/komponentler/forma/BolgeSecici";
import { XidmetSecici } from "@/frontend/komponentler/forma/XidmetSecici";
import { toast } from "sonner";
import { BOLGELER, type Bolge } from "@/backend/melumat/bolgeler";
import { useSessiya, elanYarat, elanYenile, sekilYukle, useElan, useAktivHesab, odenisHesabiYaz,
  otaqlariOxu, OTAQ_NOVLERI, type Otaq } from "@/backend/api";
import { useQueryClient } from "@tanstack/react-query";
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
  const qc = useQueryClient();
  const { m } = useMetn();
  const { slug: redakteSlug } = useParams();
  const redakte = !!redakteSlug;
  const { elan: kohne, yuklenir: elanYuklenir } = useElan(redakteSlug);
  const { istifadeci, profil, yuklenir: sessiyaYuklenir } = useSessiya();
  const { hesab: aktivHesab } = useAktivHesab(istifadeci?.id);

  // Auth gate — daxil olmayan istifadəçini girişə yönləndir,
  // sonra avtomatik bu səhifəyə qayıtsın.
  useEffect(() => {
    if (!sessiyaYuklenir && !istifadeci) {
      navigate(`/giris?redirect=${redakte ? `/elan/${redakteSlug}/redakte` : "/evini-yerlesdir"}`, { replace: true });
    }
  }, [sessiyaYuklenir, istifadeci, navigate, redakte, redakteSlug]);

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
  const [kohneSekiller, setKohneSekiller] = useState<string[]>([]);
  const [metr, setMetr] = useState("");
  const [otaqlar, setOtaqlar] = useState<Otaq[]>([{ nov: "Yataq otağı", kvadrat: 0 }]);
  const [hesabSahibi, setHesabSahibi] = useState("");
  const [hesabNomresi, setHesabNomresi] = useState("");
  const [yuklenir, setYuklenir] = useState(false);

  // Telefon profildən gəlir
  useEffect(() => { if (profil?.telefon && !telefon) setTelefon(profil.telefon); }, [profil?.telefon]); // eslint-disable-line react-hooks/exhaustive-deps

  // Redaktə: köhnə elanın məlumatları formaya doldurulur
  useEffect(() => {
    if (!kohne) return;
    setAd(kohne.baslq); setTip(kohne.tip); setQiymet(String(kohne.qiymet)); setTesvir(kohne.tesvir);
    setUnvan(kohne.unvan); setQonaq(String(kohne.qonaq)); setOtaq(String(kohne.yatag));
    setMetr(kohne.metr ? String(kohne.metr) : ""); setXidmetler(kohne.xidmetler);
    setKohneSekiller(kohne.sekiller);
    const o = otaqlariOxu(kohne);
    if (o.length) setOtaqlar(o);
    setBolge(BOLGELER.find((b) => b.ad === kohne.region && b.rayon === kohne.rayon)
      ?? { ad: kohne.region, rayon: kohne.rayon, qrup: "Mərkəz" });
  }, [kohne?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const otaqDeyis = (i: number, d: Partial<Otaq>) => setOtaqlar((s) => s.map((o, j) => (j === i ? { ...o, ...d } : o)));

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
    const cemiSekil = kohneSekiller.length + sekiller.length;
    if (cemiSekil < 1 || cemiSekil > 10) return toast.error(m("1-dən 10-a qədər şəkil seçin."));
    if (!(+metr > 0)) return toast.error(m("Evin ümumi sahəsini (m²) yazın."));
    const doluOtaqlar = otaqlar.filter((o) => o.nov);
    if (doluOtaqlar.length === 0) return toast.error(m("Ən azı bir otaq əlavə edin."));
    if (doluOtaqlar.some((o) => !(o.kvadrat > 0))) return toast.error(m("Hər otağın sahəsini (m²) yazın."));
    if (!aktivHesab && (!hesabSahibi.trim() || hesabNomresi.replace(/\s/g, "").length < 8))
      return toast.error(m("Ödəniş almaq üçün hesab sahibini və hesab nömrəsini (IBAN / kart) yazın."));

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
      const urller = [...kohneSekiller, ...await Promise.all(sekiller.map((f) => sekilYukle(istifadeci.id, f)))];
      // Telefon profildə saxlanılır, qonağa yalnız təsdiqlənmiş rezervasiyadan sonra görünür (BR-24)
      await supabase.from("profiller").update({ telefon: telefon.replace(/\s/g, "") }).eq("istifadeci_id", istifadeci.id);
      if (!aktivHesab) await odenisHesabiYaz(istifadeci.id, hesabSahibi.trim(), hesabNomresi.replace(/\s/g, ""));
      const melumat = {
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
        metr: Math.round(+metr),
        otaqlar: doluOtaqlar.map((o) => ({ nov: o.nov, kvadrat: +o.kvadrat })),
        sekiller: urller,
      };
      const { slug } = redakte && kohne ? await elanYenile(kohne.id, melumat) : await elanYarat(istifadeci.id, melumat);
      ["elan", "elanlar", "elanlarim", "hesab"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
      toast.success(m(redakte ? "Elan yeniləndi" : "Elanın dərc olundu!"));
      navigate(`/elan/${slug}`);
    } catch (err) {
      toast.error(m((err as Error).message));
    } finally {
      setYuklenir(false);
    }
  };

  const sahibDeyil = redakte && kohne && istifadeci && kohne.sahib_id !== istifadeci.id;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <YuxariPanel />

      <main className="flex-1 pt-28 pb-20">
        <div id="elan-hero" className="container mx-auto px-6 max-w-3xl">
          <div className="text-center mb-10">
            <h1 className="text-4xl font-semibold text-foreground">
              {redakte ? m("Elanı redaktə et") : m("Evini yerləşdir")}
            </h1>
            <p className="text-muted-foreground mt-2">
              {m("Elan yerləşdirmək pulsuzdur, hər rezervasiyadan 10% komissiya tutulur. Hər rezervasiyaya sən təsdiq verirsən.")}
            </p>
          </div>

          {redakte && (elanYuklenir || !kohne || sahibDeyil) ? (
            <p className="text-center text-muted-foreground">
              {elanYuklenir ? m("Yüklənir...") : sahibDeyil ? m("Bu elanı yalnız sahibi redaktə edə bilər.") : m("Elan tapılmadı")}
            </p>
          ) : (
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
              <div className="rounded-xl bg-primary/5 ring-1 ring-primary/20 p-3 text-sm text-foreground">
                {m("Zəhmət olmasa evin bütün otaqlarının şəklini yerləşdirin: mətbəx, uşaq otağı, böyük otaq, yataq otaqları, vanna otağı və s. Qonaqlar evi otaq-otaq görmək istəyir.")}
              </div>
              {kohneSekiller.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {kohneSekiller.map((u) => (
                    <div key={u} className="relative">
                      <img src={u} alt="" className="h-20 w-28 object-cover rounded-lg ring-1 ring-border" />
                      <button type="button" aria-label={m("Şəkli sil")}
                        onClick={() => setKohneSekiller((s) => s.filter((x) => x !== u))}
                        className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-background ring-1 ring-border flex items-center justify-center hover:text-destructive">
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <label className="w-full h-32 rounded-xl border-2 border-dashed border-border hover:border-primary transition-colors flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-primary cursor-pointer">
                <ImagePlus className="h-6 w-6" />
                <span className="text-sm">{sekiller.length ? m("{{n}} şəkil seçilib", { n: sekiller.length })
                  : redakte ? m("Yeni şəkil əlavə et") : m("Şəkilləri yüklə (1–10)")}</span>
                <input type="file" accept="image/*" multiple className="hidden"
                  onChange={(e) => setSekiller(Array.from(e.target.files ?? []).slice(0, Math.max(0, 10 - kohneSekiller.length)))} />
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
                  <Label>{m("Yataq otağı sayı")}</Label>
                  <Input type="number" min={1} value={otaq} onChange={(e) => setOtaq(e.target.value)} />
                </div>
              </div>
              <div>
                <Label>{m("Evin ümumi sahəsi (m²)")}</Label>
                <Input type="number" min={1} value={metr} onChange={(e) => setMetr(e.target.value)} placeholder={m("məs. 120")} />
              </div>
              <div className="space-y-2">
                <Label>{m("Otaqlar (növü və sahəsi)")}</Label>
                <p className="text-[11px] text-muted-foreground">
                  {m("Hər otağı ayrıca əlavə edin. Məsələn, evdə 2 vanna otağı varsa, ikisini də yazın.")}
                </p>
                {otaqlar.map((o, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <select value={o.nov} onChange={(e) => otaqDeyis(i, { nov: e.target.value })}
                      className="flex-1 h-10 rounded-md border border-input bg-background px-3 text-sm">
                      {OTAQ_NOVLERI.map((n) => <option key={n} value={n}>{m(n)}</option>)}
                    </select>
                    <Input type="number" min={1} className="w-28" placeholder="m²" value={o.kvadrat || ""}
                      onChange={(e) => otaqDeyis(i, { kvadrat: +e.target.value })} />
                    <span className="text-sm text-muted-foreground">m²</span>
                    <Button type="button" variant="ghost" size="icon" aria-label={m("Otağı sil")} disabled={otaqlar.length === 1}
                      onClick={() => setOtaqlar((s) => s.filter((_, j) => j !== i))}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button type="button" variant="outline" size="sm"
                  onClick={() => setOtaqlar((s) => [...s, { nov: "Yataq otağı", kvadrat: 0 }])}>
                  <Plus className="h-4 w-4 mr-1" /> {m("Otaq əlavə et")}
                </Button>
              </div>
            </section>

            {/* Addım 4: ödəniş hesabı */}
            <section className="space-y-3 border-t border-border pt-6">
              <h2 className="text-xl flex items-center gap-2">
                <Wallet className="h-5 w-5 text-primary" />
                {m("Ödəniş hesabı")}
              </h2>
              {aktivHesab ? (
                <p className="text-sm text-muted-foreground">
                  {m("Qazanc bu hesaba köçürüləcək:")} <b className="text-foreground">{aktivHesab.hesab_sahibi}</b>,{" "}
                  •••• {aktivHesab.hesab_nomresi.slice(-4)}. {m("Dəyişmək üçün: Elanlarım → Ödəniş hesabı.")}
                </p>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground">
                    {m("Qonaq ödədikdən sonra pul saytda saxlanılır, sonra komissiya çıxılmaqla bu hesaba köçürülür.")}
                  </p>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <Label>{m("Hesab sahibi")}</Label>
                      <Input value={hesabSahibi} onChange={(e) => setHesabSahibi(e.target.value)} placeholder={m("Ad Soyad")} />
                    </div>
                    <div>
                      <Label>{m("Hesab nömrəsi (IBAN / kart)")}</Label>
                      <Input value={hesabNomresi} onChange={(e) => setHesabNomresi(e.target.value)} placeholder="AZ00 XXXX ..." />
                    </div>
                  </div>
                </>
              )}
            </section>

            <Button
              type="submit"
              disabled={yuklenir}
              className="w-full bg-gradient-warm text-primary-foreground hover:shadow-gold"
            >
              {yuklenir ? m("Göndərilir...") : redakte ? m("Dəyişiklikləri yadda saxla") : m("Elanı göndər")}
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </form>
          )}
        </div>
      </main>

      <AltPanel />
    </div>
  );
};

export default EviniYerleshdir;
