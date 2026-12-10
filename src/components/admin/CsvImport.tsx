import { useState } from "react";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { validateCsv, planImport, type ImportRow } from "@/lib/registry/csv-import";
import { formatPrice, type AdminGift } from "@/lib/gift-types";

interface Props {
  gifts: AdminGift[];
  categories: string[];
  upsert: (g: AdminGift) => Promise<void>;
  setCategories: (names: string[]) => Promise<void>;
}

export function CsvImport({ gifts, categories, upsert, setCategories }: Props) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [result, setResult] = useState<{ rows: ImportRow[]; headerError?: string } | null>(null);
  const [allowNewCats, setAllowNewCats] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);

  const reset = () => {
    setText("");
    setResult(null);
    setAllowNewCats(false);
    setProgress(0);
  };
  const preview = (t: string) => {
    setResult(validateCsv(t, gifts, categories));
    setAllowNewCats(false);
  };
  const plan = result && !result.headerError ? planImport(result.rows, allowNewCats) : null;

  const runImport = async () => {
    if (!plan || plan.toSave.length === 0 || busy) return;
    setBusy(true);
    setProgress(0);
    let saved = 0;
    try {
      if (plan.willCreate.length) await setCategories([...categories, ...plan.willCreate]);
      for (const [i, r] of plan.toSave.entries()) {
        await upsert({
          id: crypto.randomUUID(),
          name: r.name,
          category: r.category,
          status: "available",
          sortOrder: gifts.length + i + 1,
          ...(r.description ? { description: r.description } : {}),
          ...(r.priceCents != null ? { priceCents: r.priceCents } : {}),
          ...(r.storeUrl ? { storeUrl: r.storeUrl } : {}),
          ...(r.imagePath ? { imagePath: r.imagePath } : {}),
        });
        saved++;
        setProgress(saved);
      }
      toast.success(`${saved} presente(s) importado(s).`);
      reset();
      setOpen(false);
    } catch (err) {
      toast.error(
        `Importação interrompida após ${saved} presente(s). ${err instanceof Error ? err.message : ""}`.trim(),
      );
      setResult(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Upload className="h-4 w-4" /> Importar CSV
      </Button>
      <Dialog
        open={open}
        onOpenChange={(o) => {
          if (!busy) {
            setOpen(o);
            if (!o) reset();
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="font-display text-3xl">Importar presentes por CSV</DialogTitle>
            <DialogDescription>
              Colunas: nome e categoria (obrigatórias), descricao, preco, url, foto. Separador
              vírgula ou ponto e vírgula.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="csv-file">Arquivo CSV</Label>
            <input
              id="csv-file"
              type="file"
              accept=".csv,text/csv,text/plain"
              className="block w-full text-sm"
              disabled={busy}
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const t = await f.text();
                setText(t);
                preview(t);
              }}
            />
            <Label htmlFor="csv-text">Ou cole o conteúdo</Label>
            <Textarea
              id="csv-text"
              rows={5}
              className="font-mono text-xs"
              value={text}
              disabled={busy}
              placeholder="nome;categoria;descricao;preco;url;foto"
              onChange={(e) => {
                setText(e.target.value);
                setResult(null);
              }}
            />
            <Button
              type="button"
              variant="secondary"
              disabled={!text.trim() || busy}
              onClick={() => preview(text)}
            >
              Ver prévia
            </Button>
          </div>

          {result?.headerError && (
            <p role="alert" className="text-sm text-destructive">
              {result.headerError}
            </p>
          )}
          {result && plan && (
            <div className="space-y-3">
              <p className="text-sm" aria-live="polite">
                {plan.valid} válida(s) · {plan.invalid} com erro · {result.rows.length} no total
              </p>
              {plan.newCategories.length > 0 && (
                <label className="flex items-start gap-2 rounded-lg border p-3 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={allowNewCats}
                    disabled={busy}
                    onChange={(e) => setAllowNewCats(e.target.checked)}
                  />
                  <span>
                    Criar as categorias novas: <strong>{plan.newCategories.join(", ")}</strong>. Sem
                    marcar, as linhas dessas categorias não serão importadas.
                  </span>
                </label>
              )}
              <ul className="divide-y rounded-lg border text-sm">
                {result.rows.map((r) => {
                  const blocked = r.errors.length === 0 && r.newCategory && !allowNewCats;
                  return (
                    <li
                      key={r.line}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 p-2"
                    >
                      <div className="min-w-0">
                        <span className="text-xs text-muted-foreground">Linha {r.line} · </span>
                        <span className="break-words font-medium">{r.name || "(sem nome)"}</span>
                        <span className="text-xs text-muted-foreground">
                          {" "}
                          · {r.category || "—"}
                          {formatPrice(r.priceCents) ? ` · ${formatPrice(r.priceCents)}` : ""}
                        </span>
                        {r.errors.length > 0 && (
                          <ul className="mt-1 list-disc pl-5 text-xs text-destructive">
                            {r.errors.map((e) => (
                              <li key={e}>{e}</li>
                            ))}
                          </ul>
                        )}
                        {blocked && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            Aguardando confirmação da categoria nova.
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        {r.newCategory && <Badge variant="secondary">categoria nova</Badge>}
                        <Badge variant={r.errors.length ? "destructive" : "outline"}>
                          {r.errors.length ? "Erro" : blocked ? "Pendente" : "Válida"}
                        </Badge>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => {
                setOpen(false);
                reset();
              }}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={!plan || plan.toSave.length === 0 || busy}
              onClick={() => void runImport()}
            >
              {busy
                ? `Salvando ${progress}/${plan?.toSave.length ?? 0}…`
                : `Importar só as válidas (${plan?.toSave.length ?? 0})`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
