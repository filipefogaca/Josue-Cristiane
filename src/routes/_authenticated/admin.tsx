import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { adminRegistryQuery } from "@/lib/registry/queries";
import { imageExtension, GIFT_IMAGE_MAX_BYTES } from "@/lib/registry/media";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { CsvImport } from "@/components/admin/CsvImport";
import { useAdminStore } from "@/lib/registry/use-store";
import { formatPrice, type AdminGift } from "@/lib/gift-types";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Painel dos noivos — Chá de Panela" },
      { name: "description", content: "Área privada de gerenciamento da lista de presentes." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Painel dos noivos" },
      { property: "og:description", content: "Área privada." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(adminRegistryQuery),
  component: Admin,
});

function Confirm({
  trigger,
  title,
  desc,
  onOk,
}: {
  trigger: ReactNode;
  title: string;
  desc: string;
  onOk: () => Promise<void>;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{desc}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Voltar</AlertDialogCancel>
          <AlertDialogAction onClick={() => void onOk().catch(showError)}>
            Confirmar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function showError(error: unknown) {
  toast.error(error instanceof Error ? error.message : "Não foi possível salvar.");
}

function Admin() {
  const s = useAdminStore();
  const { signOut } = useAuth();
  const [editing, setEditing] = useState<AdminGift | null>(null);
  const [newCat, setNewCat] = useState("");
  const reserved = s.gifts.filter((g) => g.status === "reserved").length;
  const removeGift = async (gift: AdminGift) => {
    await s.remove(gift.id);
    if (gift.imagePath) {
      const { error } = await supabase.storage.from("gift-images").remove([gift.imagePath]);
      if (error) throw new Error("Presente excluído, mas não foi possível remover a foto privada.");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-5xl space-y-8 px-6 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link to="/" className="text-sm text-muted-foreground hover:underline">
              ← Ver site
            </Link>
            <h1 className="font-display text-5xl">Painel dos noivos</h1>
            <p className="text-sm text-muted-foreground">
              {s.gifts.length} presentes · {reserved} reservados
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => void signOut()}>
              Sair
            </Button>
            <CsvImport
              gifts={s.gifts}
              categories={s.categories}
              upsert={s.upsert}
              setCategories={s.setCategories}
            />
            <Button
              disabled={s.categories.length === 0}
              onClick={() =>
                setEditing({
                  id: crypto.randomUUID(),
                  name: "",
                  category: s.categories[0] ?? "Geral",
                  status: "available",
                  sortOrder: s.gifts.length + 1,
                })
              }
            >
              <Plus className="h-4 w-4" /> Novo presente
            </Button>
          </div>
        </div>
        {s.categories.length === 0 && (
          <p className="text-sm text-muted-foreground">Nenhuma categoria cadastrada.</p>
        )}
        <p className="text-sm text-muted-foreground">
          As fotos ficam em armazenamento privado e aparecem na lista por links temporários seguros.
        </p>

        <ul className="divide-y rounded-2xl border bg-card">
          {s.gifts.map((g, i) => (
            <li key={g.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate font-medium">{g.name}</span>
                  <Badge variant={g.status === "reserved" ? "default" : "outline"}>
                    {g.status === "reserved" ? "Reservado" : "Disponível"}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {g.category}
                  {formatPrice(g.priceCents) ? ` · ${formatPrice(g.priceCents)}` : ""}
                  {g.reservedBy && (
                    <>
                      {" "}
                      · Reservado por <strong className="text-foreground">{g.reservedBy}</strong>
                    </>
                  )}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Subir"
                  disabled={i === 0}
                  onClick={() => void s.move(g.id, -1).catch(showError)}
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Descer"
                  disabled={i === s.gifts.length - 1}
                  onClick={() => void s.move(g.id, 1).catch(showError)}
                >
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Editar"
                  onClick={() => setEditing(g)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                {g.status === "reserved" && (
                  <Confirm
                    trigger={
                      <Button size="sm" variant="outline">
                        Liberar
                      </Button>
                    }
                    title="Liberar reserva?"
                    desc={`O presente "${g.name}" voltará a ficar disponível.`}
                    onOk={() => s.release(g.id)}
                  />
                )}
                <Confirm
                  trigger={
                    <Button size="icon" variant="ghost" aria-label="Excluir">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  }
                  title="Excluir presente?"
                  desc="Esta ação não pode ser desfeita."
                  onOk={() => removeGift(g)}
                />
              </div>
            </li>
          ))}
        </ul>

        <section className="space-y-3 rounded-2xl border bg-card p-6">
          <h2 className="font-display text-3xl">Categorias</h2>
          <div className="flex flex-wrap gap-2">
            {s.categories.map((c) => (
              <Badge key={c} variant="secondary" className="gap-2">
                {c}
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Remover ${c}`}
                  onClick={() =>
                    void s.setCategories(s.categories.filter((x) => x !== c)).catch(showError)
                  }
                  className="h-5 w-5"
                >
                  ×
                </Button>
              </Badge>
            ))}
          </div>
          <form
            className="flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const c = newCat.trim();
              try {
                if (c && !s.categories.includes(c)) await s.setCategories([...s.categories, c]);
                setNewCat("");
              } catch (err) {
                showError(err);
              }
            }}
          >
            <Input
              aria-label="Nova categoria"
              placeholder="Nova categoria"
              value={newCat}
              maxLength={40}
              onChange={(e) => setNewCat(e.target.value)}
            />
            <Button type="submit" variant="outline">
              Adicionar
            </Button>
          </form>
        </section>
      </div>
      {editing && (
        <GiftForm
          gift={editing}
          categories={s.categories}
          onClose={() => setEditing(null)}
          onSave={async (g) => {
            await s.upsert(g);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function GiftForm({
  gift,
  categories,
  onClose,
  onSave,
}: {
  gift: AdminGift;
  categories: string[];
  onClose: () => void;
  onSave: (g: AdminGift) => Promise<void>;
}) {
  const [g, setG] = useState(gift);
  const [price, setPrice] = useState(gift.priceCents != null ? String(gift.priceCents / 100) : "");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!g.name.trim() || busy) return;
            const { priceCents: _p, imageUrl: _url, storeUrl: _store, ...rest } = g;
            const n = Number(price.replace(",", "."));
            if (price && (!Number.isFinite(n) || n < 0)) {
              toast.error("Informe um preço válido.");
              return;
            }
            setBusy(true);
            let uploaded: string | null = null;
            try {
              let imagePath = g.imagePath;
              if (file) {
                const ext = imageExtension(file.type);
                if (!ext || file.size > GIFT_IMAGE_MAX_BYTES)
                  throw new Error("Use JPG, PNG ou WebP de até 5 MB.");
                uploaded = `${g.id}/${crypto.randomUUID()}.${ext}`;
                const { error } = await supabase.storage
                  .from("gift-images")
                  .upload(uploaded, file, { upsert: false });
                if (error) throw new Error("Não foi possível salvar a foto.");
                imagePath = uploaded;
              }
              await onSave({
                ...rest,
                ...(price ? { priceCents: Math.round(n * 100) } : {}),
                ...(g.storeUrl?.trim() ? { storeUrl: g.storeUrl.trim() } : {}),
                ...(imagePath ? { imagePath } : {}),
              });
              if (uploaded && g.imagePath)
                await supabase.storage.from("gift-images").remove([g.imagePath]);
              toast.success("Presente salvo.");
            } catch (err) {
              if (uploaded) await supabase.storage.from("gift-images").remove([uploaded]);
              showError(err);
            } finally {
              setBusy(false);
            }
          }}
        >
          <DialogHeader>
            <DialogTitle className="font-display text-3xl">
              {gift.name ? "Editar presente" : "Novo presente"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-1">
            <Label htmlFor="f-name">Nome</Label>
            <Input
              id="f-name"
              required
              maxLength={120}
              value={g.name}
              onChange={(e) => setG({ ...g, name: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="f-desc">Descrição (opcional)</Label>
            <Textarea
              id="f-desc"
              maxLength={500}
              value={g.description ?? ""}
              onChange={(e) => setG({ ...g, description: e.target.value })}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="f-cat">Categoria</Label>
              <select
                id="f-cat"
                className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                value={g.category}
                onChange={(e) => setG({ ...g, category: e.target.value })}
              >
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="f-price">Preço em R$ (opcional)</Label>
              <Input
                id="f-price"
                inputMode="decimal"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="f-url">Link da loja</Label>
            <Input
              id="f-url"
              type="url"
              value={g.storeUrl ?? ""}
              onChange={(e) => setG({ ...g, storeUrl: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="f-img">Foto</Label>
            <Input
              id="f-img"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            <p className="text-xs text-muted-foreground">JPG, PNG ou WebP · até 5 MB.</p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
              Cancelar
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Salvando…" : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
