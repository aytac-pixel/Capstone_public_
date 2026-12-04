// Yol dəyişəndə səhifəni yuxarı qaldırır, "#bolme" varsa həmin bölməyə enir
// (məs. footerdəki /haqqimizda#komanda, /faq#komissiya, /#populyar-kendler).
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export const HashScroll = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    const id = decodeURIComponent(hash.slice(1));
    const en = () => document.getElementById(id)?.scrollIntoView({ block: "start" });
    // Şəkillər yüklənəndə səhifə uzanır, ona görə bir də gecikmə ilə yoxlayırıq.
    const t1 = setTimeout(en, 0);
    const t2 = setTimeout(en, 400);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [pathname, hash]);

  return null;
};
