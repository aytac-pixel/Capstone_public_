// Daxil olma səhifəsi. Maket Qeydiyyat ilə eynidir (AuthMaket):
// solda şəkil paneli, sağda forma.

import { useEffect, useState, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/backend/supabase";
import { girisSxemi, type GirisDeyerleri } from "@/backend/sxemler/auth";
import {
  AuthMaket,
  authDuyme,
  authIkon,
  authInput,
  authLabel,
  authLink,
} from "@/frontend/komponentler/maket/AuthMaket";
import { useMetn, serverXetasi } from "@/frontend/dil/metn";

const Giris = () => {
  const { t } = useTranslation();
  const { m } = useMetn();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // Auth bitdikdən sonra geri qayıtmaq üçün hədəf URL.
  const redirectRef = useRef(params.get("redirect") || "/");
  const [yuklenir, setYuklenir] = useState(false);
  const [parolGoster, setParolGoster] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<GirisDeyerleri>({ resolver: zodResolver(girisSxemi) });

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      if (s) navigate(redirectRef.current, { replace: true });
    });
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) navigate(redirectRef.current, { replace: true });
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate]);

  const onSubmit = async (d: GirisDeyerleri) => {
    setYuklenir(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: d.email,
      password: d.parol,
    });
    setYuklenir(false);
    if (error) toast.error(serverXetasi(error.message));
    else toast.success(t("auth.successSignin"));
  };

  return (
    <AuthMaket
      nisan={m("Xoş gəldin")}
      panelBasliq={<>{m("Kəndin nəfəsini yaşa")}</>}
      panelMetn={m("Xınalıqdan Lahıca, dağ sularından üzüm bağlarına — hesabına daxil ol və yarımçıq qalan səyahətini davam etdir.")}
      formaBasliq={m("Yenidən salam")}
      formaAlt={m("Hesabına daxil ol və səyahətə davam et")}
      alt={
        <>
          {t("auth.noAccount")}{" "}
          <Link to="/qeydiyyat" className={authLink}>
            {t("nav.signup")}
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <div className="space-y-2">
          <Label htmlFor="email" className={authLabel}>
            {t("auth.email")}
          </Label>
          <div className="relative group">
            <Mail className={authIkon} />
            <Input
              id="email"
              type="email"
              autoComplete="email"
              {...register("email")}
              className={authInput}
              placeholder={m("sen@example.com")}
              aria-invalid={!!errors.email}
            />
          </div>
          {errors.email && (
            <p className="text-xs text-destructive">{m(errors.email.message ?? "")}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="parol" className={authLabel}>
            {t("auth.password")}
          </Label>
          <div className="relative group">
            <Lock className={authIkon} />
            <Input
              id="parol"
              type={parolGoster ? "text" : "password"}
              autoComplete="current-password"
              {...register("parol")}
              className={`${authInput} pr-10`}
              placeholder="••••••••"
              aria-invalid={!!errors.parol}
            />
            <button
              type="button"
              onClick={() => setParolGoster((p) => !p)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded text-muted-foreground transition-colors hover:text-foreground"
              aria-label={parolGoster ? m("Parolu gizlət") : m("Parolu göstər")}
              aria-pressed={parolGoster}
            >
              {parolGoster ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.parol && (
            <p className="text-xs text-destructive">{m(errors.parol.message ?? "")}</p>
          )}
        </div>

        <div className="text-right -mt-2">
          <Link to="/sifre-berpa" className={authLink}>{m("Şifrəni unutmusan?")}</Link>
        </div>

        <Button type="submit" disabled={yuklenir} className={authDuyme}>
          {yuklenir ? t("auth.loading") : t("auth.signin")}
        </Button>
      </form>
    </AuthMaket>
  );
};

export default Giris;
