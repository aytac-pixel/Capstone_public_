// Şikayət düyməsi: elan, rəy, mesaj və ya rezervasiya üzrə (BR-25)
import { useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useSessiya, sikayetEt, type SikayetHedefi } from "@/backend/api";
import { useMetn } from "@/frontend/dil/metn";

export const SikayetDuymesi = ({ hedef, metn }: { hedef: SikayetHedefi; metn?: string }) => {
  const qc = useQueryClient();
  const { m } = useMetn();
  const yazi = metn ?? m("Şikayət et");
  const { istifadeci } = useSessiya();
  const [acik, setAcik] = useState(false);
  const [sebeb, setSebeb] = useState("");
  if (!istifadeci) return null;

  const gonder = async () => {
    try {
      await sikayetEt(istifadeci.id, hedef, sebeb.trim());
      toast.success(m("Şikayətiniz admin-ə göndərildi"));
      qc.invalidateQueries({ queryKey: ["rezervasiyalar"] });
      setAcik(false); setSebeb("");
    } catch (e) {
      toast.error(m((e as Error).message));
    }
  };

  return (
    <Dialog open={acik} onOpenChange={setAcik}>
      <DialogTrigger asChild><Button size="sm" variant="ghost">{yazi}</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>{yazi}</DialogTitle></DialogHeader>
        <Textarea placeholder={m("Problemi qısa təsvir edin")} value={sebeb} onChange={(e) => setSebeb(e.target.value)} />
        <Button disabled={sebeb.trim().length < 3} onClick={gonder}>{m("Göndər")}</Button>
      </DialogContent>
    </Dialog>
  );
};
