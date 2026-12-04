// Admin paneli — statistika, şikayətlər, istifadəçilər, komissiya, audit (BR-04, 17, 25, 28)
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sehife, Kart, Nisan } from "@/frontend/komponentler/maket/Sehife";
import { useSessiya, useAdmin } from "@/backend/api";
import { useMetn, yerliKod } from "@/frontend/dil/metn";

const Admin = () => {
  const { admindir, profil } = useSessiya();
  const { m, dil } = useMetn();
  const a = useAdmin(admindir);
  const [faiz, setFaiz] = useState("");
  const et = (p: Promise<unknown>) => p.then(() => toast.success(m("Yeniləndi"))).catch((e) => toast.error(m(e.message)));

  if (profil && !admindir) return <Sehife basliq={m("Admin paneli")} girisLazim><p>{m("Bu səhifə yalnız admin üçündür.")}</p></Sehife>;

  const hedef = (s: (typeof a.sikayetler)[number]) =>
    s.elan_id ? <>{m("elan")} · <Button size="sm" variant="link" onClick={() => et(a.elanStatus(s.elan_id!, "aktiv"))}>{m("elanı aç")}</Button>
                  <Button size="sm" variant="link" onClick={() => et(a.elanStatus(s.elan_id!, "gizli"))}>{m("gizlət")}</Button></>
    : s.rey_id ? <>{m("rəy")} · <Button size="sm" variant="link" onClick={() => et(a.reyStatus(s.rey_id!, "gizli"))}>{m("rəyi gizlət")}</Button></>
    : s.mesaj_id ? m("mesaj") : m("rezervasiya");

  return (
    <Sehife basliq={m("Admin paneli")} girisLazim>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-10">
        {Object.entries({ istifadeci: "İstifadəçi", elan: "Aktiv elan", rezervasiya: "Rezervasiya", aciq_sikayet: "Açıq şikayət", komissiya_geliri: "Komissiya, ₼" })
          .map(([k, ad]) => (
            <div key={k} className="bg-card rounded-2xl ring-1 ring-border p-4">
              <p className="text-xs text-muted-foreground">{m(ad)}</p>
              <p className="text-3xl">{a.statistika?.[k] ?? "–"}</p>
            </div>
          ))}
      </div>

      <h2 className="text-2xl mb-3">{m("Şikayətlər")}</h2>
      <div className="grid gap-2 mb-10">
        {a.sikayetler.map((s) => (
          <Kart key={s.id}>
            <div className="flex-1 min-w-[220px] text-sm"><b>{s.sebeb}</b><div className="text-muted-foreground">{hedef(s)}</div></div>
            <Nisan>{m(s.status)}</Nisan>
            {["aciq", "baxilir"].includes(s.status) && <>
              <Button size="sm" onClick={() => et(a.sikayetHellEt(s.id, "helledildi", "Həll edildi"))}>{m("Həll edildi")}</Button>
              <Button size="sm" variant="outline" onClick={() => et(a.sikayetHellEt(s.id, "redd", "Əsassızdır"))}>{m("Rədd et")}</Button>
            </>}
          </Kart>
        ))}
      </div>

      <h2 className="text-2xl mb-3">{m("İstifadəçilər")}</h2>
      <div className="grid gap-2 mb-10">
        {a.istifadeciler.map((u) => (
          <Kart key={u.id}>
            <div className="flex-1 text-sm"><b>{u.ad_soyad || "—"}</b> · {u.email} {u.rol === "admin" && "· admin"}</div>
            <Nisan>{m(u.status)}</Nisan>
            {u.rol !== "admin" && <Button size="sm" variant="outline"
              onClick={() => et(a.istifadeciStatus(u.id, u.status === "aktiv" ? "bloklanib" : "aktiv"))}>
              {u.status === "aktiv" ? m("Blokla") : m("Aktivləşdir")}</Button>}
          </Kart>
        ))}
      </div>

      <h2 className="text-2xl mb-3">{m("Komissiya faizi")}</h2>
      <Kart className="mb-2">
        <span className="text-sm">{m("Cari")}: <b>{a.komissiya[0]?.faiz ?? "–"}%</b></span>
        <Input type="number" className="w-28" placeholder={m("Yeni %")} value={faiz} onChange={(e) => setFaiz(e.target.value)} />
        <Button size="sm" disabled={!faiz} onClick={() => et(a.komissiyaYaz(+faiz)).then(() => setFaiz(""))}>{m("Tətbiq et")}</Button>
      </Kart>
      <p className="text-xs text-muted-foreground mb-10">{m("Köhnə faizlər dəyişmir, hər dəyişiklik tarixçədə yeni sətirdir.")}</p>

      <h2 className="text-2xl mb-3">{m("Audit jurnalı")}</h2>
      <div className="text-sm grid gap-1">
        {a.audit.map((l) => (
          <div key={l.id} className="flex gap-3 border-b border-border py-1">
            <span className="text-muted-foreground w-40">{new Date(l.tarix).toLocaleString(yerliKod(dil))}</span>
            <span>{l.emeliyyat}</span><span>{l.cedvel}</span>
            <span className="text-muted-foreground">{l.icraci_id ? m("istifadəçi") : m("sistem")}</span>
          </div>
        ))}
      </div>
      <p className="mt-8 text-sm"><Link to="/" className="text-primary underline">{m("Sayta qayıt")}</Link></p>
    </Sehife>
  );
};

export default Admin;
