import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search, Heart } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { GiftCard } from "@/components/gift/GiftCard";
import { ReserveDialog } from "@/components/gift/ReserveDialog";
import { CancelReservation } from "@/components/gift/CancelReservation";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { publicRegistryQuery } from "@/lib/registry/queries";
import { reserveGift, cancelGift } from "@/lib/registry/gifts.functions";
import { useAuth } from "@/lib/auth";
import { useAutoScrollTo } from "@/hooks/use-auto-scroll";
import type { PublicGift } from "@/lib/gift-types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Chá de Panela — Josué e Cristhiane" },
      {
        name: "description",
        content: "Lista de presentes do Chá de Panela de Josué e Cristhiane.",
      },
      { property: "og:title", content: "Chá de Panela — Josué e Cristhiane" },
      { property: "og:description", content: "Escolha e reserve um presente para o casal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(publicRegistryQuery),
  component: Index,
});

function Index() {
  const { data } = useSuspenseQuery({ ...publicRegistryQuery, refetchInterval: 20000 });
  const gifts = data.gifts;
  const queryClient = useQueryClient();
  const reserve = useServerFn(reserveGift);
  const cancel = useServerFn(cancelGift);
  const { user, signOut } = useAuth();
  useAutoScrollTo("presentes");
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["registry"] });
  const store = {
    categories: data.categories.map((c) => c.name),
    async reserve(id: string, name: string) {
      try {
        return await reserve({ data: { id, name } });
      } finally {
        await refresh();
      }
    },
    async cancel(token: string) {
      await cancel({ data: { token } });
      await refresh();
    },
  };
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const [selected, setSelected] = useState<PublicGift | null>(null);
  const shown = gifts.filter(
    (g) => (!cat || g.category === cat) && g.name.toLowerCase().includes(q.trim().toLowerCase()),
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="h-2 bg-linear-to-r from-butter via-rose to-peach" aria-hidden />
      <header className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-16 md:grid-cols-2 md:py-24">
        <div className="order-2 space-y-6 md:order-1">
          <div className="font-display text-5xl text-ink" aria-hidden>
            J &amp; C
          </div>
          <p className="inline-block rounded-full bg-butter px-4 py-1 text-xs uppercase tracking-[0.35em] text-foreground">
            Chá de Panela
          </p>
          <h1 className="font-display text-5xl leading-[1.05] text-foreground md:text-7xl">
            Josué <span className="italic text-ink">&amp;</span> Cristhiane
          </h1>
          <p className="max-w-md text-lg text-muted-foreground">
            Que alegria ter você com a gente! Preparamos esta lista com carinho para começar nosso
            lar. Escolha um presente e reserve em poucos segundos.
          </p>
          <Button asChild size="lg">
            <a href="#presentes">Ver presentes</a>
          </Button>
        </div>
        <div className="order-1 md:order-2">
          {/* Reserved slot for the couple's photo */}
          <div className="flex aspect-[4/5] items-center justify-center rounded-[2rem] border-2 border-dashed border-rose bg-linear-to-br from-butter/60 via-background to-peach/60 text-center text-muted-foreground">
            <div>
              <Heart className="mx-auto mb-3 h-8 w-8" aria-hidden />
              <p className="text-sm">Foto do casal em breve</p>
            </div>
          </div>
        </div>
      </header>

      <main id="presentes" className="mx-auto max-w-6xl space-y-8 px-6 pb-20">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <h2 className="font-display text-4xl">Lista de presentes</h2>
          {gifts.length > 0 && (
            <div className="relative md:w-72">
              <Search
                className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                aria-label="Buscar presente"
                placeholder="Buscar por nome"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className="pl-9"
              />
            </div>
          )}
        </div>
        {gifts.length > 0 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoria">
            {[null, ...store.categories].map((c) => (
              <Button
                key={c ?? "all"}
                size="sm"
                variant={cat === c ? "default" : "outline"}
                aria-pressed={cat === c}
                onClick={() => setCat(c)}
                className="rounded-full"
              >
                {c ?? "Todas"}
              </Button>
            ))}
          </div>
        )}
        {shown.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-16 text-center text-muted-foreground">
            {gifts.length === 0 ? (
              <>
                <Heart className="mx-auto mb-4 h-8 w-8 text-ink" aria-hidden />
                <p className="font-display text-2xl text-foreground">
                  A lista está sendo preparada com carinho
                </p>
                <p className="mt-2">Os presentes serão publicados em breve. Volte daqui a pouco!</p>
              </>
            ) : (
              "Nenhum presente encontrado com esses filtros."
            )}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((g) => (
              <GiftCard key={g.id} gift={g} onReserve={setSelected} />
            ))}
          </div>
        )}
        <div className="pt-10">
          <CancelReservation cancel={store.cancel} />
        </div>
      </main>
      <footer className="border-t py-8 text-center text-xs text-muted-foreground">
        J &amp; C ·{" "}
        <Link to="/admin" className="underline-offset-4 hover:underline">
          {user ? "Painel dos noivos" : "Área dos noivos"}
        </Link>
        {user && (
          <Button variant="link" size="sm" onClick={() => void signOut()}>
            Sair
          </Button>
        )}
      </footer>
      <ReserveDialog gift={selected} onClose={() => setSelected(null)} reserve={store.reserve} />
    </div>
  );
}
