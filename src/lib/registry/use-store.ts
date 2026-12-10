import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { adminMutation } from "./gifts.functions";
import { adminRegistryQuery } from "./queries";
import type { AdminGift } from "@/lib/gift-types";
import type { AdminAction } from "./schema";
export function useAdminStore() {
  const { data } = useSuspenseQuery(adminRegistryQuery);
  const client = useQueryClient();
  const mutate = useServerFn(adminMutation);
  const run = async (action: AdminAction) => {
    await mutate({ data: action });
    await client.invalidateQueries({ queryKey: ["registry"] });
  };
  return {
    gifts: data.gifts,
    categories: data.categories.map((c) => c.name),
    upsert: (gift: AdminGift) => run({ action: "upsert", gift }),
    remove: (id: string) => run({ action: "remove", id }),
    release: (id: string) => run({ action: "release", id }),
    move: (id: string, direction: -1 | 1) => run({ action: "move", id, direction }),
    async setCategories(names: string[]) {
      for (const c of data.categories)
        if (!names.includes(c.name)) await run({ action: "removeCategory", name: c.name });
      for (const name of names)
        if (!data.categories.some((c) => c.name === name))
          await run({ action: "addCategory", name });
    },
  };
}
