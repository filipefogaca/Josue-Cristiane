import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export function publicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("A conexão com o Cloud não está disponível.");
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
          headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}
export async function assertAdmin(client: SupabaseClient<Database>, userId: string) {
  const { data, error } = await client.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || data !== true) throw new Error("Esta conta não está autorizada a acessar o painel.");
}
export function checkResult(error: { code?: string; message: string } | null) {
  if (!error) return;
  console.error("Registry operation failed", error.code);
  if (error.code === "23503") throw new Error("Esta categoria está sendo usada por um presente.");
  if (error.code === "23505") throw new Error("Este registro já existe.");
  throw new Error("Não foi possível salvar a alteração. Verifique os dados e tente novamente.");
}
