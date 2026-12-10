import { ExternalLink, Gift } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatPrice, type PublicGift } from "@/lib/gift-types";

export function GiftCard({
  gift,
  onReserve,
}: {
  gift: PublicGift;
  onReserve: (g: PublicGift) => void;
}) {
  const reserved = gift.status === "reserved";
  const price = formatPrice(gift.priceCents);
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border bg-card shadow-soft transition hover:shadow-lift">
      <div className="relative aspect-[4/3] bg-muted">
        {gift.imageUrl ? (
          <img
            src={gift.imageUrl}
            alt={gift.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <Gift className="h-10 w-10" aria-hidden />
          </div>
        )}
        <Badge
          className={`absolute right-3 top-3 ${reserved ? "bg-muted-foreground text-background" : "bg-butter text-foreground"}`}
        >
          {reserved ? "Reservado" : "Disponível"}
        </Badge>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="w-fit rounded-full bg-peach/60 px-2.5 py-0.5 text-xs uppercase tracking-[0.2em] text-foreground">
          {gift.category}
        </p>
        <h3 className="font-display text-2xl leading-tight text-foreground">{gift.name}</h3>
        {gift.description && <p className="text-sm text-muted-foreground">{gift.description}</p>}
        {price && <p className="text-sm font-medium text-foreground">{price}</p>}
        <div className="mt-auto flex flex-wrap gap-2 pt-3">
          <Button disabled={reserved} onClick={() => onReserve(gift)} className="flex-1">
            {reserved ? "Já reservado" : "Reservar"}
          </Button>
          {gift.storeUrl && (
            <Button variant="outline" asChild>
              <a href={gift.storeUrl} target="_blank" rel="noopener noreferrer">
                Loja <ExternalLink className="h-4 w-4" aria-hidden />
              </a>
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
