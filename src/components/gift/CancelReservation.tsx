import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CancelReservation({ cancel }: { cancel: (token: string) => Promise<void> }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="mx-auto max-w-xl space-y-3 rounded-2xl border bg-card p-6 shadow-soft"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!code.trim()) return;
        setBusy(true);
        setError(null);
        try {
          await cancel(code);
          setCode("");
          toast.success("Reserva cancelada. O presente voltou a ficar disponível.");
        } catch (err) {
          setError(err instanceof Error ? err.message : "Não foi possível cancelar.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2 className="font-display text-3xl">Precisa cancelar?</h2>
      <Label htmlFor="cancel-code">Código de cancelamento recebido na reserva</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="cancel-code"
          value={code}
          maxLength={64}
          onChange={(e) => setCode(e.target.value)}
        />
        <Button type="submit" variant="outline" disabled={busy}>
          {busy ? "Cancelando…" : "Cancelar reserva"}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
