// Kəndim: ödəniş kodunu ev sahibinin email-inə göndərir.
// Qonaq "Hər şey tamdır" / "Tam deyil" seçəndə sayt bu funksiyanı çağırır.
// Lazım olan secret: RESEND_API_KEY (resend.com). İstəyə görə: EMAIL_FROM ("Kəndim <noreply@sizin-domen.az>").
// Secret yoxdursa və ya email getmirsə, kod ev sahibinə saytdakı bildirişlə çatdırılır.
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const { rezervasiya_id } = await req.json();
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    });
    const { data, error } = await db.rpc("odenis_kodu_email_melumati", { _rez: rezervasiya_id });
    if (error) return json({ xeta: error.message }, 400);
    const m = (data ?? [])[0];
    if (!m) return json({ email: false, sebeb: "artiq_gonderilib" });

    let gonderildi = false;
    const acar = Deno.env.get("RESEND_API_KEY");
    if (acar && m.email) {
      const netice = m.netice === "tam"
        ? "Qonaq evdə hər şeyin qaydasında olduğunu təsdiqlədi."
        : `Qonaq hər şeyin tam olmadığını bildirdi (yarı ödəniş). Səbəb: ${m.sebeb ?? ""}`;
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${acar}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: Deno.env.get("EMAIL_FROM") ?? "Kəndim <onboarding@resend.dev>",
          to: [m.email],
          subject: `Kəndim: ödənişi əldə etmək üçün kod — ${m.elan}`,
          html: `<p>Salam!</p><p>"${m.elan}" (${m.giris} – ${m.cixis}). ${netice}</p>
                 <p>Ödənişi əldə etmək üçün kodu sayta daxil olaraq doldurun:</p>
                 <p style="font-size:28px;font-weight:bold;letter-spacing:4px">${m.kod}</p>
                 <p>Sayt → Rezervasiyalarım → "Evlərimə gələn sorğular" → kodu daxil et.</p>`,
        }),
      });
      gonderildi = r.ok;
    }
    await db.rpc("odenis_kodu_gonderildi", { _rez: rezervasiya_id, _email_ile: gonderildi });
    return json({ email: gonderildi });
  } catch (e) {
    return json({ xeta: String(e) }, 500);
  }
});
