import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { publicClient, assertAdmin, checkResult } from "./client.server";
import {
  adminActionSchema,
  cancelTokenSchema,
  guestNameSchema,
  parsePublicRegistry,
} from "./schema";
import type { AdminGift } from "@/lib/gift-types";

export const getPublicRegistry = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await publicClient().rpc("list_public_gifts");
  if (error) throw new Error("Não foi possível carregar a lista. Tente novamente.");
  const registry = parsePublicRegistry(data);
  return {
    ...registry,
    gifts: await (await import("./media.server")).signGiftImages(registry.gifts),
  };
});
export const reserveGift = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z.object({ id: z.string().uuid(), name: guestNameSchema }).parse(data),
  )
  .handler(async ({ data }) => {
    const result = await publicClient().rpc("reserve_gift", {
      _gift_id: data.id,
      _guest_name: data.name,
    });
    if (result.error || !result.data)
      throw new Error("Este presente não está disponível. Atualize a lista e tente novamente.");
    return { token: result.data };
  });
export const cancelGift = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ token: cancelTokenSchema }).parse(data))
  .handler(async ({ data }) => {
    const result = await publicClient().rpc("cancel_reservation", { _token: data.token });
    if (result.error) throw new Error("Código de cancelamento inválido ou já utilizado.");
    return { ok: true };
  });
export const getAdminRegistry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const [list, reservations] = await Promise.all([
      context.supabase.rpc("list_public_gifts"),
      context.supabase.from("reservations").select("gift_id,guest_name,created_at"),
    ]);
    checkResult(list.error);
    checkResult(reservations.error);
    const registry = parsePublicRegistry(list.data);
    const gifts: AdminGift[] = registry.gifts.map((g) => {
      const r = reservations.data?.find((r) => r.gift_id === g.id);
      return r ? { ...g, reservedBy: r.guest_name, reservedAt: r.created_at } : g;
    });
    return { ...registry, gifts: await (await import("./media.server")).signGiftImages(gifts) };
  });
export const adminMutation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => adminActionSchema.parse(data))
  .handler(async ({ data, context }) => {
    const client = context.supabase;
    await assertAdmin(client, context.userId);
    switch (data.action) {
      case "upsert": {
        const g = data.gift;
        const category = await client
          .from("categories")
          .select("id")
          .eq("name", g.category)
          .single();
        checkResult(category.error);
        if (!category.data) throw new Error("Selecione uma categoria existente.");
        const result = await client.from("gifts").upsert({
          id: g.id,
          name: g.name,
          category_id: category.data.id,
          description: g.description || null,
          price_cents: g.priceCents ?? null,
          store_url: g.storeUrl || null,
          image_path: g.imagePath || null,
          sort_order: g.sortOrder,
          updated_at: new Date().toISOString(),
        });
        checkResult(result.error);
        break;
      }
      case "remove":
        checkResult((await client.from("gifts").delete().eq("id", data.id)).error);
        break;
      case "release":
        checkResult((await client.from("reservations").delete().eq("gift_id", data.id)).error);
        break;
      case "move":
        checkResult(
          (await client.rpc("admin_move_gift", { _gift_id: data.id, _direction: data.direction }))
            .error,
        );
        break;
      case "addCategory":
        checkResult((await client.from("categories").insert({ name: data.name })).error);
        break;
      case "removeCategory":
        checkResult((await client.from("categories").delete().eq("name", data.name)).error);
        break;
    }
    return { ok: true };
  });
