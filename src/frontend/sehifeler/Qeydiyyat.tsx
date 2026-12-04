// Qeydiyyat səhifəsi. Maket Giriş ilə eynidir (AuthMaket):
// solda şəkil paneli, sağda forma.

import { useEffect, useState, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Lock, User, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/backend/supabase";
import { qeydiyyatSxemi, type QeydiyyatDeyerleri } from "@/backend/sxemler/auth";
import {
  AuthMaket,
  authDuyme,
  authIkon,
  authInput,
  authLabel,
  authLink,
} from "@/frontend/komponentler/maket/AuthMaket";
import { useMetn, serverXetasi } from "@/frontend/dil/metn";

const Qeydiyyat = () => {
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
  } = useForm<QeydiyyatDeyerleri>({ resolver: zodResolver(qeydiyyatSxemi) });

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      if (s) navigate(redirectRef.current, { replace: true });
    });
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) navigate(redirectRef.current, { replace: true });
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate]);

  const onSubmit = async (d: QeydiyyatDeyerleri) => {
    setYuklenir(true);
    const { error } = await supabase.auth.signUp({
      email: d.email,
      password: d.parol,
      options: {
        emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}`,
        data: { ad_soyad: d.adSoyad, telefon: d.telefon.replace(/\s/g, ""), razilik: d.razilik },
      },
    });

    setYuklenir(false);
    if (error) {
      if (error.message.includes("already")) {
        toast.error(m("Bu email artıq qeydiyyatdadır. Daxil ol bölməsinə keç."));
      } else {
        toast.error(serverXetasi(error.message));
      }
    } else {
      toast.success(t("auth.successSignup"));
    }
  };

  return (
    <AuthMaket
      nisan={m("Xoş gəlmisən")}
      panelBasliq={<>{m("Yeni macəra başlayır")}</>}
      panelMetn={m("120+ kənddə yerli ailələrin evində unudulmaz təcrübələri kəşf et — sadəcə bir hesabla.")}
      formaBasliq={m("Bizə qoşul")}
      formaAlt={m("Hesab yarat və kəndin nəfəsini yaşa")}
      alt={
        <>
          {t("auth.haveAccount")}{" "}
          <Link to="/giris" className={authLink}>
            {t("nav.login")}
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <div className="space-y-2">
          <Label htmlFor="adSoyad" className={authLabel}>
            {t("auth.fullName")}
          </Label>
          <div className="relative group">
            <User className={authIkon} />
            <Input
              id="adSoyad"
              autoComplete="name"
              {...register("adSoyad")}
              className={authInput}
              placeholder={m("Adın Soyadın")}
              aria-invalid={!!errors.adSoyad}
            />
          </div>
          {errors.adSoyad && (
            <p className="text-xs text-destructive">{m(errors.adSoyad.message ?? "")}</p>
          )}
        </div>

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
              autoComplete="new-password"
              {...register("parol")}
              className={`${authInput} pr-10`}
              placeholder={m("ən az 8 simvol")}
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

        <div className="space-y-2">
          <Label htmlFor="parolTesdiqi" className={authLabel}>
            {t("auth.passwordConfirm")}
          </Label>
          <div className="relative group">
            <Lock className={authIkon} />
            <Input
              id="parolTesdiqi"
              type={parolGoster ? "text" : "password"}
              autoComplete="new-password"
              {...register("parolTesdiqi")}
              className={authInput}
              placeholder={m("parolu təkrar yaz")}
              aria-invalid={!!errors.parolTesdiqi}
            />
          </div>
          {errors.parolTesdiqi && (
            <p className="text-xs text-destructive">{m(errors.parolTesdiqi.message ?? "")}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="telefon" className={authLabel}>{m("Telefon")}</Label>
          <Input id="telefon" type="tel" autoComplete="tel" {...register("telefon")} className={authInput}
            placeholder="+994 50 123 45 67" aria-invalid={!!errors.telefon} />
          {errors.telefon && <p className="text-xs text-destructive">{m(errors.telefon.message ?? "")}</p>}
        </div>

        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" {...register("razilik")} className="mt-1" />
          <span>{m("İstifadə şərtləri və şəxsi məlumatların emalı ilə razıyam")}</span>
        </label>
        {errors.razilik && <p className="text-xs text-destructive">{m(errors.razilik.message ?? "")}</p>}

        <Button type="submit" disabled={yuklenir} className={authDuyme}>
          {yuklenir ? t("auth.loading") : t("auth.signup")}
        </Button>
      </form>
    </AuthMaket>
  );
};

export default Qeydiyyat;
