// Public shape of a gift: never contains guest names or cancellation tokens.
export type GiftStatus = "available" | "reserved";
export interface PublicGift {
  id: string;
  name: string;
  description?: string;
  category: string;
  priceCents?: number;
  storeUrl?: string;
  imageUrl?: string;
  imagePath?: string;
  status: GiftStatus;
  sortOrder: number;
}
// Admin-only view adds reservation details.
export interface AdminGift extends PublicGift {
  reservedBy?: string;
  reservedAt?: string;
}
export const formatPrice = (cents?: number) =>
  cents == null
    ? null
    : (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
