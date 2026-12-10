import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Definir senha — Chá de Panela Josué e Cristhiane" },
      { name: "description", content: "Defina sua senha de acesso à área dos noivos." },
      { property: "og:title", content: "Definir senha — Área dos noivos" },
      { property: "og:description", content: "Recuperação segura de acesso ao Chá de Panela." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ResetPassword,
});
function ResetPassword() {
  const [valid, setValid] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const { signOut } = useAuth();
  useEffect(() => {
    const type = new URLSearchParams(window.location.hash.slice(1)).get("type");
    setValid(type === "recovery" || type === "invite");
    // This listener only observes recovery; identity/cache handling belongs to AuthProvider.
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setValid(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <main className="mx-auto max-w-md space-y-6 px-6 py-16">
      <h1 className="font-display text-4xl">Definir senha</h1>
      {!valid ? (
        <>
          <p>Abra o link recebido por e-mail para definir sua senha.</p>
          <Button asChild variant="outline">
            <Link to="/auth">Voltar para entrar</Link>
          </Button>
        </>
      ) : (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (password !== confirmation) {
              setMessage("As senhas precisam ser iguais.");
              return;
            }
            setBusy(true);
            setMessage("");
            try {
              const { error } = await supabase.auth.updateUser({ password });
              if (error)
                setMessage(
                  "Não foi possível definir a senha. Solicite um novo link ou use uma senha mais forte.",
                );
              else await signOut();
            } catch {
              setMessage("Não foi possível definir a senha. Tente novamente.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="new-password">Nova senha</Label>
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-password">Confirmar senha</Label>
            <Input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              required
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={busy}>
            {busy ? "Salvando…" : "Salvar senha"}
          </Button>
        </form>
      )}
      {message && (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      )}
    </main>
  );
}
