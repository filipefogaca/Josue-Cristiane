import { createMiddleware } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
// Only attaches a token. Every protected server function validates it independently.
export const attachBearer = createMiddleware({ type: "function" }).client(async ({ next }) => {
  const { data } = await supabase.auth.getSession();
  return next({
    headers: data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {},
  });
});
