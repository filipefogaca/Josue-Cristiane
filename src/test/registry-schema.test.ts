import { describe, expect, it } from "vitest";

import { cancelTokenSchema, guestNameSchema, parsePublicRegistry } from "@/lib/registry/schema";

const gift = {
  id: "7f0b59e4-8748-47f0-a49f-1b46f0a0f711",
  name: "Presente reservado",
  description: null,
  category: "Cozinha",
  category_id: "643fc6bf-67dc-4f9a-93b5-e63cc1f16ddc",
  price_cents: null,
  store_url: null,
  image_path: null,
  sort_order: 1,
  is_reserved: true,
};

describe("registry privacy and reservation rules", () => {
  it("never exposes guest names or cancellation token hashes in public gift data", () => {
    const result = parsePublicRegistry({
      categories: [],
      gifts: [
        {
          ...gift,
          guest_name: "Nome privado",
          cancel_token_hash: "a".repeat(64),
          cancel_token: "b".repeat(64),
        },
      ],
    });

    expect(result.gifts).toEqual([
      {
        id: gift.id,
        name: gift.name,
        category: gift.category,
        sortOrder: 1,
        status: "reserved",
      },
    ]);
    expect(JSON.stringify(result)).not.toContain("Nome privado");
    expect(JSON.stringify(result)).not.toContain("cancel_token");
  });

  it("accepts only a 64-character lowercase hexadecimal cancellation token", () => {
    expect(cancelTokenSchema.safeParse("a".repeat(64)).success).toBe(true);
    expect(cancelTokenSchema.safeParse("A".repeat(64)).success).toBe(false);
    expect(cancelTokenSchema.safeParse("a".repeat(63)).success).toBe(false);
    expect(cancelTokenSchema.safeParse("g".repeat(64)).success).toBe(false);
  });

  it("requires a trimmed guest name between 2 and 80 characters", () => {
    expect(guestNameSchema.parse("  Ana  ")).toBe("Ana");
    expect(guestNameSchema.safeParse(" A ").success).toBe(false);
    expect(guestNameSchema.safeParse("a".repeat(81)).success).toBe(false);
  });
});
