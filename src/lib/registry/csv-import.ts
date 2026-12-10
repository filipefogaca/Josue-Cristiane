import { giftInputSchema } from "./schema";

// Client-side preview only; every saved row still goes through the server-validated admin upsert.
export const CSV_HEADERS = {
  nome: "name",
  categoria: "category",
  descricao: "description",
  preco: "price",
  url: "storeUrl",
  foto: "imagePath",
} as const;
type Field = (typeof CSV_HEADERS)[keyof typeof CSV_HEADERS];
export interface ImportRow {
  line: number;
  name: string;
  category: string;
  description?: string;
  priceCents?: number;
  storeUrl?: string;
  imagePath?: string;
  errors: string[];
  newCategory: boolean;
}

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
export const dedupeKey = (name: string, url?: string) =>
  `${norm(name)}|${(url ?? "").trim().toLowerCase().replace(/\/+$/, "")}`;

export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, "");
  const firstLine = src.split(/\r?\n/, 1)[0] ?? "";
  const sep =
    (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === sep) {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

export function parsePrice(raw: string): number | null | undefined {
  const v = raw.replace(/r\$|\s/gi, "");
  if (!v) return undefined;
  const m =
    v.match(/^(\d{1,3}(?:\.\d{3})*|\d+)(?:,(\d{1,2}))?$/) ?? v.match(/^(\d+)(?:\.(\d{1,2}))$/);
  if (!m) return null;
  return Number(m[1]!.replace(/\./g, "")) * 100 + Number((m[2] ?? "0").padEnd(2, "0"));
}

export function validateCsv(
  text: string,
  existing: { name: string; storeUrl?: string }[],
  categories: string[],
): { rows: ImportRow[]; headerError?: string } {
  const table = parseCsv(text);
  if (table.length === 0)
    return { rows: [], headerError: "Cole ou envie um CSV com cabeçalho e pelo menos uma linha." };
  const header = table[0]!.map(
    (h) => CSV_HEADERS[norm(h).replace(/[^a-z]/g, "") as keyof typeof CSV_HEADERS],
  );
  if (!header.includes("name") || !header.includes("category"))
    return { rows: [], headerError: 'O cabeçalho precisa ter as colunas "nome" e "categoria".' };
  const unknown = table[0]!.filter((_, i) => !header[i]);
  if (unknown.length)
    return { rows: [], headerError: `Colunas não reconhecidas: ${unknown.join(", ")}.` };
  const seen = new Set(existing.map((g) => dedupeKey(g.name, g.storeUrl)));
  const catKeys = new Map(categories.map((c) => [norm(c), c]));
  const rows = table.slice(1).map((cells, i): ImportRow => {
    const get = (f: Field) => (cells[header.indexOf(f)] ?? "").trim();
    const errors: string[] = [];
    if (cells.length > header.length)
      errors.push("Mais colunas que o cabeçalho (use aspas em textos com vírgula).");
    const rawCat = get("category");
    const category = catKeys.get(norm(rawCat)) ?? rawCat;
    const price = parsePrice(get("price"));
    if (price === null) errors.push("Preço inválido (ex.: 89,90).");
    const row: ImportRow = {
      line: i + 2,
      name: get("name"),
      category,
      errors,
      newCategory: !!rawCat && !catKeys.has(norm(rawCat)),
      ...(get("description") ? { description: get("description") } : {}),
      ...(price != null ? { priceCents: price } : {}),
      ...(get("storeUrl") ? { storeUrl: get("storeUrl") } : {}),
      ...(get("imagePath") ? { imagePath: get("imagePath") } : {}),
    };
    const check = giftInputSchema.safeParse({
      id: "00000000-0000-4000-8000-000000000000",
      sortOrder: 0,
      ...row,
    });
    if (!row.name) errors.push("Nome obrigatório.");
    if (!rawCat) errors.push("Categoria obrigatória.");
    if (!check.success)
      for (const iss of check.error.issues) {
        const f = String(iss.path[0]);
        if ((f === "name" && !row.name) || (f === "category" && !rawCat)) continue;
        errors.push(
          {
            name: "Nome com mais de 120 caracteres.",
            category: "Categoria com mais de 40 caracteres.",
            description: "Descrição com mais de 500 caracteres.",
            storeUrl: "URL da loja inválida (use http ou https).",
            imagePath: "Caminho da foto inválido (use um caminho já enviado ao armazenamento).",
            priceCents: "Preço inválido.",
          }[f] ?? "Dado inválido.",
        );
      }
    const key = dedupeKey(row.name, row.storeUrl);
    if (row.name && seen.has(key))
      errors.push("Duplicado: já existe um presente com este nome e URL.");
    else if (row.name) seen.add(key);
    return row;
  });
  return { rows };
}

// Only error-free rows are saved; rows with new categories need explicit confirmation.
export function planImport(rows: ImportRow[], allowNewCategories: boolean) {
  const valid = rows.filter((r) => r.errors.length === 0);
  const first = new Map<string, string>();
  for (const r of valid)
    if (r.newCategory && !first.has(norm(r.category))) first.set(norm(r.category), r.category);
  const newCategories = [...first.values()];
  // Same spelling for every row of a new category, so all rows match the one created.
  const toSave = valid
    .filter((r) => allowNewCategories || !r.newCategory)
    .map((r) => (r.newCategory ? { ...r, category: first.get(norm(r.category))! } : r));
  return {
    valid: valid.length,
    invalid: rows.length - valid.length,
    toSave,
    newCategories,
    willCreate: allowNewCategories ? newCategories : [],
  };
}
