// Elan detal səhifəsi — şəkillər qrid, sticky sifariş kartı, xidmətlər, Google Maps iframe.

import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  MapPin,
  Star,
  Bed,
  Home as HomeIcon,
  Wifi,
  Coffee,
  Car,
  Tv,
  Flame,
  Trees,
  Phone,
  MessageCircle,
} from "lucide-react";
import { YuxariPanel } from "@/frontend/komponentler/maket/YuxariPanel";
import { AltPanel } from "@/frontend/komponentler/maket/AltPanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useElan, useSessiya, useReyler, rezervasiyaEt, sohbetAc, evSahibiTelefonu, otaqlariOxu, useIstifadeciReytinqi } from "@/backend/api";
import { SikayetDuymesi } from "@/frontend/komponentler/forma/SikayetDuymesi";
import { XIDMETLER } from "@/backend/melumat/xidmetler";
import { toast } from "sonner";
import { serverXetasi, useMetn } from "@/frontend/dil/metn";

// İmkan adı → ikon uyğunlaşdırması
const IKONLAR: Record<string, typeof Wifi> = {
  "Wi-Fi": Wifi,
  "Parkinq": Car,
  "Mətbəx": Coffee,
  "Televizor": Tv,
  "İstilik": Flame,
  "Bağça": Trees,
  "Səhər yeməyi": Coffee,
  "Hovuz": Trees,
};

// Koordinatları təsdiqləyən funksiya
const validateCoordinates = (lat: number | null, lng: number | null): { lat: number; lng: number } => {
  const defaultLat = 40.4; // Bakı
  const defaultLng = 49.85;

  const validLat = lat && !isNaN(lat) && lat >= -90 && lat <= 90 ? lat : defaultLat;
  const validLng = lng && !isNaN(lng) && lng >= -180 && lng <= 180 ? lng : defaultLng;

  return { lat: validLat, lng: validLng };
};

const ElanDetal = () => {
  const { id = "" } = useParams();
  const { m } = useMetn();
  const navigate = useNavigate();
  const { elan, yuklenir } = useElan(id);
  const { istifadeci } = useSessiya();
  const { reyler } = useReyler(elan?.id);
  const sahibReytinqi = useIstifadeciReytinqi(elan?.sahib_id);
  const [gonderilir, setGonderilir] = useState(false);

  const [giris, setGiris] = useState("");
  const [cixis, setCixis] = useState("");
  const [qonaq, setQonaq] = useState(2);

  if (yuklenir) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <YuxariPanel />
        <main className="flex-1 flex items-center justify-center pt-32 pb-20">
          <p className="text-muted-foreground">{m("Yüklənir...")}</p>
        </main>
        <AltPanel />
      </div>
    );
  }

  if (!elan) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <YuxariPanel />
        <main className="flex-1 flex items-center justify-center pt-32 pb-20">
          <div className="text-center">
            <h1 className="text-3xl">{m("Elan tapılmadı")}</h1>
            <Link to="/elanlar" className="text-primary underline mt-3 inline-block">
              {m("Bütün elanlara qayıt")}
            </Link>
          </div>
        </main>
        <AltPanel />
      </div>
    );
  }

  const yekunQiymet = elan.qiymet;

  // BR-24: telefon yalnız təsdiqlənmiş rezervasiyadan sonra
  const zeng = async () => {
    if (!istifadeci) return navigate(`/giris?redirect=/elan/${elan.slug}`);
    const tel = await evSahibiTelefonu(elan.id).catch(() => null);
    if (tel) window.location.href = `tel:${tel}`;
    else toast.info(m("Telefon nömrəsi rezervasiyanız təsdiqləndikdən sonra görünür. Hələlik mesaj yaza bilərsiniz."));
  };
  const mesaj = async () => {
    if (!istifadeci) return navigate(`/giris?redirect=/elan/${elan.slug}`);
    if (istifadeci.id === elan.sahib_id) {
      toast.info(m("Bu sizin öz elanınızdır. Qonaqların yazdığı mesajlar \"Mesajlar\" bölməsində görünəcək."));
      return navigate("/mesajlar");
    }
    try { navigate(`/mesajlar?s=${await sohbetAc(elan.id, istifadeci.id)}`); }
    catch (e) { toast.error(serverXetasi((e as Error).message)); }
  };
  const gece = giris && cixis
    ? Math.max(1, Math.round((+new Date(cixis) - +new Date(giris)) / 86400000))
    : 0;

  const sifaris = async () => {
    if (!giris || !cixis || cixis <= giris) {
      toast.error(m("Düzgün giriş və çıxış tarixlərini seç."));
      return;
    }
    if (!istifadeci) {
      navigate(`/giris?redirect=/elan/${elan.slug}`);
      return;
    }
    setGonderilir(true);
    try {
      await rezervasiyaEt({ elan_id: elan.id, qonaq_id: istifadeci.id, giris, cixis, qonaq_sayi: qonaq });
      toast.success(m("Sorğu göndərildi. Ev sahibi 24 saat ərzində cavab verəcək."));
      navigate("/rezervasiyalar");
    } catch (e) {
      toast.error(m((e as Error).message));
    } finally {
      setGonderilir(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <YuxariPanel />

      <main className="flex-1 pt-28 pb-20">
        <div className="container mx-auto px-6">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-6 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            {m("Axtarışa davam et")}
          </button>

          {/* Şəkillər qriddi */}
          <div className="grid grid-cols-4 grid-rows-2 gap-2 rounded-2xl overflow-hidden mb-8 aspect-[16/8]">
            <img
              src={elan.sekiller[0]}
              alt={elan.baslq}
              className="col-span-2 row-span-2 w-full h-full object-cover"
            />
            {elan.sekiller.slice(1, 5).map((s, i) => (
              <img
                key={i}
                src={s}
                alt={`${elan.baslq} ${i + 2}`}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-10">
            {/* SOL: Detallar */}
            <div>
              <div>
                <h1 className="text-3xl md:text-4xl font-semibold text-foreground">
                  {elan.baslq}
                </h1>
                {istifadeci?.id === elan.sahib_id && (
                  <Link to={`/elan/${elan.slug}/redakte`} className="text-sm text-primary underline">{m("Elanı redaktə et")}</Link>
                )}
                <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {elan.rayon}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-4 w-4 fill-gold text-gold" />
                    {elan.reyting} ({m("{{n}} rəy", { n: elan.rey_sayi })})
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  {elan.metr} m² · {m("{{n}} qonaq", { n: elan.qonaq })} · {m("{{n}} yataq otağı", { n: elan.yatag })}
                </p>
              </div>

              <div className="border-t border-border mt-6 pt-6">
                <h2 className="text-2xl mb-3">{m("Bu məkan haqqında")}</h2>
                <p className="text-foreground/80 leading-relaxed">{elan.tesvir}</p>
              </div>

              {/* Mövcud xidmətlər (imkanlar) */}
              <div className="border-t border-border mt-6 pt-6">
                <h2 className="text-2xl mb-4">{m("Mövcud xidmətlər")}</h2>
                <div className="grid grid-cols-2 gap-3">
                  {elan.imkanlar.map((im) => {
                    const I = IKONLAR[im] || HomeIcon;
                    return (
                      <div
                        key={im}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-secondary/60"
                      >
                        <I className="h-4 w-4 text-primary" />
                        <span className="text-sm">{m(im)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Fəaliyyətlər */}
              <div className="border-t border-border mt-6 pt-6">
                <h2 className="text-2xl mb-4">{m("Təklif olunan fəaliyyətlər")}</h2>
                <div className="flex flex-wrap gap-2">
                  {elan.xidmetler.map((acar) => {
                    const x = XIDMETLER.find((y) => y.acar === acar);
                    if (!x) return null;
                    const I = x.ikon;
                    return (
                      <span
                        key={acar}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary text-primary-foreground text-xs font-medium"
                      >
                        <I className="h-3 w-3" />
                        {m(x.ad)}
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Otaqlar: elanda yazılıbsa növ və sahə ilə, yoxdursa köhnə görünüş */}
              <div className="border-t border-border mt-6 pt-6">
                <h2 className="text-2xl mb-4">{m("Otaqlar")}</h2>
                {otaqlariOxu(elan).length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {otaqlariOxu(elan).map((o, i) => (
                      <div key={i} className="p-4 rounded-xl ring-1 ring-border">
                        {/yataq|uşaq/i.test(o.nov) ? <Bed className="h-5 w-5 text-primary" /> : <HomeIcon className="h-5 w-5 text-primary" />}
                        <p className="font-medium mt-2">{m(o.nov)}</p>
                        <p className="text-sm text-muted-foreground">{o.kvadrat} m²</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl ring-1 ring-border">
                      <Bed className="h-5 w-5 text-primary" />
                      <p className="font-medium mt-2">{m("Yataq otağı")}</p>
                      <p className="text-sm text-muted-foreground">{m("{{n}} yataq", { n: elan.yatag })}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Google Maps */}
              <div className="border-t border-border mt-6 pt-6">
                <h2 className="text-2xl mb-4">{m("Yerləşmə xəritədə")}</h2>
                <div className="rounded-2xl overflow-hidden ring-1 ring-border shadow-soft aspect-video">
                  {(() => {
                    const { lat, lng } = validateCoordinates(elan.enlik, elan.uzunluq);
                    const mapUrl = `https://www.google.com/maps?q=${encodeURIComponent(lat)},${encodeURIComponent(lng)}&z=12&output=embed`;
                    return (
                      <iframe
                        title={`${elan.baslq} — ${m("xəritə")}`}
                        src={mapUrl}
                        width="100%"
                        height="100%"
                        style={{ border: 0 }}
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        sandbox="allow-scripts allow-same-origin"
                      />
                    );
                  })()}
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  📍 {elan.rayon} · {m("Dəqiq ünvan rezervasiya təsdiqindən sonra paylaşılır")}
                </p>
              </div>

              {/* Rəylər (BR-21) */}
              <div className="border-t border-border mt-6 pt-6">
                <h2 className="text-2xl mb-4">{m("Rəylər")}</h2>
                {reyler.length === 0 ? <p className="text-sm text-muted-foreground">{m("Hələ rəy yoxdur.")}</p> : (
                  <div className="grid gap-3">
                    {reyler.map((r) => (
                      <div key={r.id} className="p-4 rounded-xl ring-1 ring-border">
                        <p className="text-sm font-medium">{r.ad_soyad || m("Qonaq")} · <span className="text-gold">{"★".repeat(r.ulduz)}</span></p>
                        <p className="text-sm text-foreground/80 mt-1">{r.metn}</p>
                        <SikayetDuymesi hedef={{ rey_id: r.id }} metn={m("Rəyə şikayət")} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Ev sahibi əlaqəsi */}
              <div className="border-t border-border mt-6 pt-6">
                <h2 className="text-2xl mb-4">{m("Ev sahibi ilə əlaqə")}</h2>
                <div className="flex items-center gap-4 p-4 rounded-xl bg-secondary/40">
                  <div className="h-14 w-14 rounded-full bg-gradient-warm text-background flex items-center justify-center text-xl font-semibold">
                    {elan.ev_sahibi[0]}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{elan.ev_sahibi}</p>
                    <p className="text-xs text-muted-foreground">
                      {m("Ev sahibi")}
                      {sahibReytinqi && sahibReytinqi.say > 0
                        ? <> · <span className="text-gold">★</span> {sahibReytinqi.reyting} ({m("{{n}} qiymət", { n: sahibReytinqi.say })})</>
                        : <> · {m("Hələ qiymətləndirilməyib")}</>}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" className="rounded-full" onClick={zeng}>
                    <Phone className="h-3 w-3 mr-1" />
                    {m("Zəng")}
                  </Button>
                  <Button size="sm" className="rounded-full" onClick={mesaj}>
                    <MessageCircle className="h-3 w-3 mr-1" />
                    {m("Ev sahibinə yaz")}
                  </Button>
                  <SikayetDuymesi hedef={{ elan_id: elan.id }} metn={m("Elana şikayət")} />
                </div>
              </div>
            </div>

            {/* SAĞ: Sticky sifariş kartı */}
            <aside className="lg:sticky lg:top-28 self-start">
              <div className="bg-card rounded-2xl p-5 ring-1 ring-border shadow-elegant">
                <div className="flex items-baseline gap-2 mb-4">
                  <span className="text-3xl font-semibold text-foreground">
                    {yekunQiymet}₼
                  </span>
                  <span className="text-sm text-muted-foreground">{m("/ gecə")}</span>
                </div>

                <div className="grid grid-cols-2 gap-2 mb-3">
                  <div>
                    <Label className="text-[10px] uppercase">{m("Giriş")}</Label>
                    <Input
                      type="date"
                      value={giris}
                      onChange={(e) => setGiris(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label className="text-[10px] uppercase">{m("Çıxış")}</Label>
                    <Input
                      type="date"
                      value={cixis}
                      onChange={(e) => setCixis(e.target.value)}
                    />
                  </div>
                </div>

                <div className="mb-4">
                  <Label className="text-[10px] uppercase">{m("Qonaqlar")}</Label>
                  <Input
                    type="number"
                    min={1}
                    max={elan.qonaq}
                    value={qonaq}
                    onChange={(e) => setQonaq(+e.target.value)}
                  />
                </div>

                <Button
                  onClick={sifaris}
                  disabled={gonderilir}
                  className="w-full bg-gradient-warm text-primary-foreground hover:shadow-gold"
                >
                  {m("Sifariş et")}
                </Button>

                <p className="text-[11px] text-muted-foreground text-center mt-2">
                  {m("Ödəniş ev sahibi təsdiqlədikdən sonra edilir")}
                </p>

                {gece > 0 && (
                  <div className="border-t border-border mt-4 pt-3 text-sm">
                    <div className="flex justify-between">
                      <span>
                        {yekunQiymet}₼ × {m("{{n}} gecə", { n: gece })}
                      </span>
                      <span>{yekunQiymet * gece}₼</span>
                    </div>
                    <div className="flex justify-between font-semibold mt-2">
                      <span>{m("Cəmi")}</span>
                      <span>{yekunQiymet * gece}₼</span>
                    </div>
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>
      </main>

      <AltPanel />
    </div>
  );
};

export default ElanDetal;