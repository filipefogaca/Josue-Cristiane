import { describe, expect, it } from "vitest";
import { parsePrice, validateCsv } from "@/lib/registry/csv-import";

describe("CSV import validation", () => {
  it("parses Brazilian prices", () => {
    expect(parsePrice("R$ 1.234,56")).toBe(123456);
    expect(parsePrice("89,9")).toBe(8990);
    expect(parsePrice("")).toBeUndefined();
    expect(parsePrice("abc")).toBeNull();
  });
  it("accepts valid rows with quoted commas and semicolon separator", () => {
    const { rows } = validateCsv(
      'nome;categoria;descrição;preço;url\n"Jogo, panelas";Cozinha;Inox;199,90;https://loja.example/p',
      [],
      ["Cozinha"],
    );
    expect(rows[0]).toMatchObject({
      name: "Jogo, panelas",
      category: "Cozinha",
      priceCents: 19990,
      errors: [],
      newCategory: false,
    });
  });
  it("flags invalid rows instead of dropping them", () => {
    const { rows } = validateCsv("nome,categoria,preco,url\n,Cozinha,10,ftp://x\nItem,,x,", [], []);
    expect(rows).toHaveLength(2);
    expect(rows[0]!.errors.join()).toMatch(/Nome obrigatório.*URL/);
    expect(rows[1]!.errors.join()).toMatch(/Preço.*Categoria obrigatória/);
  });
  it("rejects duplicates by name + URL against existing gifts and within the file", () => {
    const { rows } = validateCsv(
      "nome,categoria,url\nPanela,Cozinha,https://a.example/x\nTaça,Mesa,\ntaça ,Mesa,",
      [{ name: "panela", storeUrl: "https://a.example/x/" }],
      [],
    );
    expect(rows[0]!.errors[0]).toMatch(/Duplicado/);
    expect(rows[1]!.errors).toEqual([]);
    expect(rows[2]!.errors[0]).toMatch(/Duplicado/);
  });
  it("requires nome and categoria headers and rejects unknown columns", () => {
    expect(validateCsv("nome\nX", [], []).headerError).toBeTruthy();
    expect(validateCsv("nome,categoria,cor\nX,Y,Z", [], []).headerError).toMatch(/cor/);
  });
});

import { planImport } from "@/lib/registry/csv-import";
describe("CSV import plan", () => {
  const { rows } = validateCsv(
    "nome,categoria\nA,Cozinha\nB,Banho\nC,banho\n,Cozinha",
    [],
    ["Cozinha"],
  );
  it("skips invalid rows and rows with unconfirmed new categories", () => {
    const p = planImport(rows, false);
    expect(p.toSave.map((r) => r.name)).toEqual(["A"]);
    expect(p.invalid).toBe(1);
    expect(p.willCreate).toEqual([]);
  });
  it("creates each new category once when confirmed", () => {
    const p = planImport(rows, true);
    expect(p.toSave.map((r) => r.name)).toEqual(["A", "B", "C"]);
    expect(p.willCreate).toEqual(["Banho"]);
  });
});
