// Şifrə bərpası — email-ə link göndərilir, linklə qayıdanda yeni şifrə qoyulur (BR-30)
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sehife } from "@/frontend/komponentler/maket/Sehife";
import { supabase } from "@/backend/supabase";
import { useMetn, serverXetasi } from "@/frontend/dil/metn";

const SifreBerpa = () => {
  const navigate = useNavigate();
  const { m } = useMetn();
  const [berpa, setBerpa] = useState(false);
  const [email, setEmail] = useState("");
  const [parol, setParol] = useState("");

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((e) => e === "PASSWORD_RECOVERY" && setBerpa(true));
    return () => data.subscription.unsubscribe();
  }, []);

  const linkGonder = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}${import.meta.env.BASE_URL}sifre-berpa`,
    });
    if (error) toast.error(serverXetasi(error.message));
    else toast.success(m("Bərpa linki email-inizə göndərildi. Link müddətlidir və bir dəfə işləyir."));
  };

  const yeniParol = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ password: parol });
    if (error) return toast.error(serverXetasi(error.message));
    toast.success(m("Şifrə yeniləndi"));
    navigate("/profil");
  };

  return (
    <Sehife basliq={m("Şifrə bərpası")}>
      {berpa ? (
        <form onSubmit={yeniParol} className="flex flex-col gap-3 max-w-sm">
          <Input type="password" placeholder={m("Yeni şifrə (ən azı 8 simvol)")} value={parol} onChange={(e) => setParol(e.target.value)} />
          <Button type="submit" disabled={parol.length < 8}>{m("Şifrəni yenilə")}</Button>
        </form>
      ) : (
        <form onSubmit={linkGonder} className="flex flex-col gap-3 max-w-sm">
          <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit" disabled={!email.includes("@")}>{m("Bərpa linki göndər")}</Button>
        </form>
      )}
    </Sehife>
  );
};

export default SifreBerpa;
