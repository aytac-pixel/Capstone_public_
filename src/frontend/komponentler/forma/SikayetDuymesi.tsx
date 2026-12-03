// Şikayət düyməsi: elan, rəy, mesaj və ya rezervasiya üzrə (BR-25)
import { useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useSessiya, sikayetEt, type SikayetHedefi } from "@/backend/api";

export const SikayetDuymesi = ({ hedef, metn = "Şikayət et" }: { hedef: SikayetHedefi; metn?: string }) => {
  const qc = useQueryClient();
  const { istifadeci } = useSessiya();
  const [acik, setAcik] = useState(false);
  const [sebeb, setSebeb] = useState("");
  if (!istifadeci) return null;

  const gonder = async () => {
    try {
      await sikayetEt(istifadeci.id, hedef, sebeb.trim());
      toast.success("Şikayətiniz admin-ə göndərildi");
      qc.invalidateQueries({ queryKey: ["rezervasiyalar"] });
      setAcik(false); setSebeb("");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <Dialog open={acik} onOpenChange={setAcik}>
      <DialogTrigger asChild><Button size="sm" variant="ghost">{metn}</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>{metn}</DialogTitle></DialogHeader>
        <Textarea placeholder="Problemi qısa təsvir edin" value={sebeb} onChange={(e) => setSebeb(e.target.value)} />
        <Button disabled={sebeb.trim().length < 3} onClick={gonder}>Göndər</Button>
      </DialogContent>
    </Dialog>
  );
};
