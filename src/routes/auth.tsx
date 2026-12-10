import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { denied?: boolean } => ({
    denied: s["denied"] === true || s["denied"] === "true",
  }),
  head: () => ({
    meta: [
      { title: "Entrar — Chá de Panela Josué e Cristhiane" },
      { name: "description", content: "Acesso autorizado dos noivos à lista de presentes." },
      { property: "og:title", content: "Entrar — Área dos noivos" },
      {
        property: "og:description",
        content: "Acesso reservado aos administradores do Chá de Panela.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AuthPage,
});
function AuthPage() {
  const { user, loading, signOut } = useAuth();
  const { denied } = Route.useSearch();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <main className="mx-auto max-w-md space-y-6 px-6 py-16">
      <Link to="/" className="text-sm text-muted-foreground hover:underline">
        ← Ver site
      </Link>
      <h1 className="font-display text-5xl">Área dos noivos</h1>
      {loading ? (
        <p>Verificando acesso…</p>
      ) : user ? (
        <div className="space-y-4">
          <p>
            {denied
              ? "Esta conta não está autorizada a acessar o painel."
              : `Você entrou como ${user.email ?? "administrador"}.`}
          </p>
          {!denied && (
            <Button asChild>
              <Link to="/admin">Abrir painel</Link>
            </Button>
          )}
          <Button variant="outline" onClick={() => void signOut()}>
            Sair
          </Button>
        </div>
      ) : (
        <>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setMessage("");
              try {
                if (forgot) {
                  const result = await supabase.auth.resetPasswordForEmail(email.trim(), {
                    redirectTo: `${window.location.origin}/reset-password`,
                  });
                  setMessage(
                    result.error
                      ? "Não foi possível enviar o e-mail. Tente novamente."
                      : "Se a conta existir, você receberá um e-mail para redefinir a senha.",
                  );
                } else {
                  const result = await supabase.auth.signInWithPassword({
                    email: email.trim(),
                    password,
                  });
                  if (result.error)
                    setMessage("E-mail ou senha inválidos. Use sua conta autorizada.");
                  else await navigate({ to: "/admin" });
                }
              } catch {
                setMessage("Não foi possível entrar. Tente novamente.");
              } finally {
                setBusy(false);
              }
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="admin-email">E-mail</Label>
              <Input
                id="admin-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            {!forgot && (
              <div className="space-y-2">
                <Label htmlFor="admin-password">Senha</Label>
                <Input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            )}
            <Button type="submit" disabled={busy} className="w-full">
              <LogIn className="h-4 w-4" />
              {busy ? "Aguarde…" : forgot ? "Enviar e-mail" : "Entrar"}
            </Button>
            <Button
              type="button"
              variant="link"
              onClick={() => {
                setForgot(!forgot);
                setMessage("");
              }}
            >
              {forgot ? "Voltar para entrar" : "Esqueci minha senha"}
            </Button>
          </form>
        </>
      )}
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
    </main>
  );
}
