import { z } from "zod";
import type { PublicGift } from "@/lib/gift-types";

export const guestNameSchema = z
  .string()
  .trim()
  .min(2, "Informe seu nome")
  .max(80, "Nome muito longo");
export const cancelTokenSchema = z
  .string()
  .trim()
  .regex(/^[a-f0-9]{64}$/, "Código de cancelamento inválido.");
export const giftInputSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(120),
  description: z.string().max(500).optional(),
  category: z.string().min(1).max(40),
  priceCents: z.number().int().nonnegative().optional(),
  storeUrl: z
    .string()
    .url()
    .refine((v) => /^https?:\/\//.test(v), "Use um link http ou https.")
    .optional(),
  imagePath: z
    .string()
    .regex(/^[a-f0-9-]+\/[a-f0-9-]+\.(jpg|png|webp)$/)
    .optional(),
  sortOrder: z.number().int().nonnegative(),
});
export const adminActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("upsert"), gift: giftInputSchema }),
  z.object({ action: z.literal("remove"), id: z.string().uuid() }),
  z.object({ action: z.literal("release"), id: z.string().uuid() }),
  z.object({
    action: z.literal("move"),
    id: z.string().uuid(),
    direction: z.union([z.literal(-1), z.literal(1)]),
  }),
  z.object({ action: z.literal("addCategory"), name: z.string().trim().min(1).max(40) }),
  z.object({ action: z.literal("removeCategory"), name: z.string().trim().min(1).max(40) }),
]);
export type AdminAction = z.infer<typeof adminActionSchema>;
const rpcGift = z.object({
  id: z.string().uuid(),
  name: z.string(),
  description: z.string().nullable(),
  category: z.string(),
  category_id: z.string().uuid(),
  price_cents: z.number().nullable(),
  store_url: z.string().nullable(),
  image_path: z.string().nullable(),
  sort_order: z.number(),
  is_reserved: z.boolean(),
});
const registrySchema = z.object({
  categories: z.array(
    z.object({ id: z.string().uuid(), name: z.string(), sort_order: z.number() }),
  ),
  gifts: z.array(rpcGift),
});
// Explicit allowlist: additional RPC properties can never reach the public UI.
export function parsePublicRegistry(raw: unknown) {
  const parsed = registrySchema.parse(raw);
  const gifts: PublicGift[] = parsed.gifts.map((g) => ({
    id: g.id,
    name: g.name,
    category: g.category,
    sortOrder: g.sort_order,
    status: g.is_reserved ? "reserved" : "available",
    ...(g.description ? { description: g.description } : {}),
    ...(g.price_cents != null ? { priceCents: g.price_cents } : {}),
    ...(g.store_url ? { storeUrl: g.store_url } : {}),
    ...(g.image_path ? { imagePath: g.image_path } : {}),
  }));
  return { gifts, categories: parsed.categories };
}
