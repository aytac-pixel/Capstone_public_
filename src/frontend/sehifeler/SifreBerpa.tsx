// Şifrə bərpası — email-ə link göndərilir, linklə qayıdanda yeni şifrə qoyulur (BR-30)
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sehife } from "@/frontend/komponentler/maket/Sehife";
import { supabase } from "@/backend/supabase";

const SifreBerpa = () => {
  const navigate = useNavigate();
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
    if (error) toast.error(error.message);
    else toast.success("Bərpa linki email-inizə göndərildi. Link müddətlidir və bir dəfə işləyir.");
  };

  const yeniParol = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ password: parol });
    if (error) return toast.error(error.message);
    toast.success("Şifrə yeniləndi");
    navigate("/profil");
  };

  return (
    <Sehife basliq="Şifrə bərpası">
      {berpa ? (
        <form onSubmit={yeniParol} className="flex flex-col gap-3 max-w-sm">
          <Input type="password" placeholder="Yeni şifrə (ən azı 8 simvol)" value={parol} onChange={(e) => setParol(e.target.value)} />
          <Button type="submit" disabled={parol.length < 8}>Şifrəni yenilə</Button>
        </form>
      ) : (
        <form onSubmit={linkGonder} className="flex flex-col gap-3 max-w-sm">
          <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit" disabled={!email.includes("@")}>Bərpa linki göndər</Button>
        </form>
      )}
    </Sehife>
  );
};

export default SifreBerpa;
