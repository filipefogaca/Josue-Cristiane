import { useState } from "react";
import { z } from "zod";
import { CheckCircle2, Copy } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PublicGift } from "@/lib/gift-types";

const nameSchema = z.string().trim().min(2, "Informe seu nome").max(80, "Nome muito longo");

export function ReserveDialog({
  gift,
  onClose,
  reserve,
}: {
  gift: PublicGift | null;
  onClose: () => void;
  reserve: (id: string, name: string) => Promise<{ token: string }>;
}) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState<string | null>(null);

  const close = () => {
    setName("");
    setError(null);
    setToken(null);
    onClose();
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = nameSchema.safeParse(name);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Nome inválido");
    if (!gift) return;
    setBusy(true);
    setError(null);
    try {
      setToken((await reserve(gift.id, parsed.data)).token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível reservar. Tente novamente.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={!!gift} onOpenChange={(o) => !o && close()}>
      <DialogContent>
        {token ? (
          <>
            <DialogHeader>
              <CheckCircle2 className="h-10 w-10 text-ink" aria-hidden />
              <DialogTitle className="font-display text-3xl">Obrigado!</DialogTitle>
              <DialogDescription>
                “{gift?.name}” está reservado para você. Guarde o código abaixo: ele é a única forma
                de cancelar sua reserva.
              </DialogDescription>
            </DialogHeader>
            <div className="flex items-center gap-2 rounded-lg border bg-muted p-3">
              <code className="min-w-0 flex-1 break-all text-sm">{token}</code>
              <Button
                size="icon"
                variant="ghost"
                aria-label="Copiar código"
                onClick={() =>
                  navigator.clipboard.writeText(token).then(() => toast.success("Código copiado"))
                }
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            <DialogFooter>
              <Button onClick={close}>Concluir</Button>
            </DialogFooter>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <DialogHeader>
              <DialogTitle className="font-display text-3xl">Reservar presente</DialogTitle>
              <DialogDescription>
                {gift?.name}. Só precisamos do seu nome — ele fica visível apenas para os noivos.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="guest-name">Seu nome</Label>
              <Input
                id="guest-name"
                value={name}
                maxLength={80}
                autoFocus
                onChange={(e) => setName(e.target.value)}
                aria-invalid={!!error}
              />
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={close}>
                Voltar
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? "Reservando…" : "Confirmar reserva"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
