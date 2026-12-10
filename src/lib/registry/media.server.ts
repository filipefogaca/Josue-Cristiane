import { supabaseAdmin } from "@/integrations/supabase/client.server";

// Short-lived signed URLs keep the bucket private: only paths already referenced by a gift are signed, server-side.
export const SIGNED_IMAGE_TTL_SECONDS = 60 * 60;
export async function signGiftImages<T extends { imagePath?: string }>(
  gifts: T[],
): Promise<(T & { imageUrl?: string })[]> {
  const paths = [...new Set(gifts.map((g) => g.imagePath).filter((p): p is string => !!p))];
  if (paths.length === 0) return gifts;
  const { data, error } = await supabaseAdmin.storage
    .from("gift-images")
    .createSignedUrls(paths, SIGNED_IMAGE_TTL_SECONDS);
  if (error || !data) {
    console.error("Gift image signing failed");
    return gifts;
  }
  const urls = new Map(
    data.filter((d) => d.signedUrl && d.path).map((d) => [d.path as string, d.signedUrl]),
  );
  return gifts.map((g) => {
    const url = g.imagePath ? urls.get(g.imagePath) : undefined;
    return url ? { ...g, imageUrl: url } : g;
  });
}
