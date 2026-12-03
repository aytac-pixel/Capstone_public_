// Admin paneli — statistika, şikayətlər, istifadəçilər, komissiya, audit (BR-04, 17, 25, 28)
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sehife, Kart, Nisan } from "@/frontend/komponentler/maket/Sehife";
import { useSessiya, useAdmin } from "@/backend/api";

const Admin = () => {
  const { admindir, profil } = useSessiya();
  const a = useAdmin(admindir);
  const [faiz, setFaiz] = useState("");
  const et = (p: Promise<unknown>) => p.then(() => toast.success("Yeniləndi")).catch((e) => toast.error(e.message));

  if (profil && !admindir) return <Sehife basliq="Admin paneli" girisLazim><p>Bu səhifə yalnız admin üçündür.</p></Sehife>;

  const hedef = (s: (typeof a.sikayetler)[number]) =>
    s.elan_id ? <>elan · <Button size="sm" variant="link" onClick={() => et(a.elanStatus(s.elan_id!, "aktiv"))}>elanı aç</Button>
                  <Button size="sm" variant="link" onClick={() => et(a.elanStatus(s.elan_id!, "gizli"))}>gizlət</Button></>
    : s.rey_id ? <>rəy · <Button size="sm" variant="link" onClick={() => et(a.reyStatus(s.rey_id!, "gizli"))}>rəyi gizlət</Button></>
    : s.mesaj_id ? "mesaj" : "rezervasiya";

  return (
    <Sehife basliq="Admin paneli" girisLazim>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-10">
        {Object.entries({ istifadeci: "İstifadəçi", elan: "Aktiv elan", rezervasiya: "Rezervasiya", aciq_sikayet: "Açıq şikayət", komissiya_geliri: "Komissiya, ₼" })
          .map(([k, ad]) => (
            <div key={k} className="bg-card rounded-2xl ring-1 ring-border p-4">
              <p className="text-xs text-muted-foreground">{ad}</p>
              <p className="font-serif text-3xl">{a.statistika?.[k] ?? "–"}</p>
            </div>
          ))}
      </div>

      <h2 className="font-serif text-2xl mb-3">Şikayətlər</h2>
      <div className="grid gap-2 mb-10">
        {a.sikayetler.map((s) => (
          <Kart key={s.id}>
            <div className="flex-1 min-w-[220px] text-sm"><b>{s.sebeb}</b><div className="text-muted-foreground">{hedef(s)}</div></div>
            <Nisan>{s.status}</Nisan>
            {["aciq", "baxilir"].includes(s.status) && <>
              <Button size="sm" onClick={() => et(a.sikayetHellEt(s.id, "helledildi", "Həll edildi"))}>Həll edildi</Button>
              <Button size="sm" variant="outline" onClick={() => et(a.sikayetHellEt(s.id, "redd", "Əsassızdır"))}>Rədd et</Button>
            </>}
          </Kart>
        ))}
      </div>

      <h2 className="font-serif text-2xl mb-3">İstifadəçilər</h2>
      <div className="grid gap-2 mb-10">
        {a.istifadeciler.map((u) => (
          <Kart key={u.id}>
            <div className="flex-1 text-sm"><b>{u.ad_soyad || "—"}</b> · {u.email} {u.rol === "admin" && "· admin"}</div>
            <Nisan>{u.status}</Nisan>
            {u.rol !== "admin" && <Button size="sm" variant="outline"
              onClick={() => et(a.istifadeciStatus(u.id, u.status === "aktiv" ? "bloklanib" : "aktiv"))}>
              {u.status === "aktiv" ? "Blokla" : "Aktivləşdir"}</Button>}
          </Kart>
        ))}
      </div>

      <h2 className="font-serif text-2xl mb-3">Komissiya faizi</h2>
      <Kart className="mb-2">
        <span className="text-sm">Cari: <b>{a.komissiya[0]?.faiz ?? "–"}%</b></span>
        <Input type="number" className="w-28" placeholder="Yeni %" value={faiz} onChange={(e) => setFaiz(e.target.value)} />
        <Button size="sm" disabled={!faiz} onClick={() => et(a.komissiyaYaz(+faiz)).then(() => setFaiz(""))}>Tətbiq et</Button>
      </Kart>
      <p className="text-xs text-muted-foreground mb-10">Köhnə faizlər dəyişmir, hər dəyişiklik tarixçədə yeni sətirdir.</p>

      <h2 className="font-serif text-2xl mb-3">Audit jurnalı</h2>
      <div className="text-sm grid gap-1">
        {a.audit.map((l) => (
          <div key={l.id} className="flex gap-3 border-b border-border py-1">
            <span className="text-muted-foreground w-40">{new Date(l.tarix).toLocaleString("az-AZ")}</span>
            <span>{l.emeliyyat}</span><span>{l.cedvel}</span>
            <span className="text-muted-foreground">{l.icraci_id ? "istifadəçi" : "sistem"}</span>
          </div>
        ))}
      </div>
      <p className="mt-8 text-sm"><Link to="/" className="text-primary underline">Sayta qayıt</Link></p>
    </Sehife>
  );
};

export default Admin;
