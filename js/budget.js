// Lógica pura de orçamento do Organizador Econômico.
// Sem DOM/Supabase: testada em tests/budget.test.mjs e usada em js/app.js.
// Valores monetários em reais (number); as somas são feitas em centavos
// para não vazar centavo por arredondamento.

const toCents = (v) => Math.round((Number(v) || 0) * 100);
const fromCents = (c) => c / 100;

/**
 * Divide o orçamento total pelas categorias segundo os percentuais.
 * categories: [{ id, label, pct }] com pct somando 100.
 * Retorna [{ id, label, pct, amount }] cuja soma é EXATAMENTE o total
 * (a última categoria absorve a diferença de arredondamento).
 */
export function splitBudget(total, categories) {
  const totalCents = Math.max(0, toCents(total));
  let allocated = 0;
  return categories.map((cat, i) => {
    let cents;
    if (i === categories.length - 1) {
      cents = totalCents - allocated;
    } else {
      cents = Math.round((totalCents * cat.pct) / 100);
      allocated += cents;
    }
    return { id: cat.id, label: cat.label, pct: cat.pct, amount: fromCents(cents) };
  });
}

export function sumAmounts(items, key = "amount") {
  return fromCents(items.reduce((acc, item) => acc + toCents(item[key]), 0));
}

/**
 * Totais do plano-exemplo: itens com { conventional, economical }.
 * Retorna { conventionalTotal, economicalTotal, savings, savingsPct }.
 */
export function examplePlanTotals(items) {
  const conventionalTotal = sumAmounts(items, "conventional");
  const economicalTotal = sumAmounts(items, "economical");
  const savings = fromCents(toCents(conventionalTotal) - toCents(economicalTotal));
  const savingsPct = conventionalTotal > 0
    ? Math.round((savings / conventionalTotal) * 1000) / 10
    : 0;
  return { conventionalTotal, economicalTotal, savings, savingsPct };
}

/**
 * Agrupa orçamentos de fornecedores por categoria.
 * quotes: [{ id, category, vendor, price, notes?, chosen? }]
 * Retorna [{ category, quotes (ordenados do mais barato ao mais caro),
 *            cheapest, mostExpensive, savingsVsMostExpensive, chosen }]
 * savingsVsMostExpensive = mais caro − mais barato (0 com menos de 2 orçamentos).
 */
export function groupQuotesByCategory(quotes) {
  const byCategory = new Map();
  for (const q of quotes || []) {
    if (!q || !q.category || !(Number(q.price) >= 0)) continue;
    if (!byCategory.has(q.category)) byCategory.set(q.category, []);
    byCategory.get(q.category).push(q);
  }
  return [...byCategory.entries()].map(([category, list]) => {
    const sorted = [...list].sort((a, b) => Number(a.price) - Number(b.price));
    const cheapest = sorted[0];
    const mostExpensive = sorted[sorted.length - 1];
    const savingsVsMostExpensive = sorted.length >= 2
      ? fromCents(toCents(mostExpensive.price) - toCents(cheapest.price))
      : 0;
    return {
      category,
      quotes: sorted,
      cheapest,
      mostExpensive,
      savingsVsMostExpensive,
      chosen: sorted.find((q) => q.chosen) || null,
    };
  });
}

/** Economia potencial do comparador: soma, por categoria, (mais caro − mais barato). */
export function comparatorSavings(quotes) {
  return fromCents(
    groupQuotesByCategory(quotes).reduce(
      (acc, g) => acc + toCents(g.savingsVsMostExpensive),
      0,
    ),
  );
}

/** Total já comprometido: soma dos orçamentos marcados como escolhidos. */
export function chosenTotal(quotes) {
  return fromCents(
    (quotes || []).filter((q) => q.chosen).reduce((acc, q) => acc + toCents(q.price), 0),
  );
}

/**
 * Contador de economia acumulada:
 * economia potencial do comparador + economias registradas manualmente
 * (ex.: desconto negociado). Mostra as parcelas para não confundir.
 */
export function savingsCounter(quotes, manualEntries) {
  const fromComparator = comparatorSavings(quotes);
  const fromManual = fromCents(
    (manualEntries || []).reduce((acc, e) => acc + toCents(e.amount), 0),
  );
  return {
    fromComparator,
    fromManual,
    total: fromCents(toCents(fromComparator) + toCents(fromManual)),
  };
}

/** Progresso do checklist: { done, total, pct } (pct inteiro 0–100). */
export function checklistProgress(tasks, doneMap) {
  const total = (tasks || []).length;
  const done = (tasks || []).filter((t) => doneMap && doneMap[t.id]).length;
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
}

/** Dias até a data do casamento (negativo se já passou); null se inválida. */
export function daysUntil(dateStr, now = new Date()) {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / 86400000);
}

/**
 * Lê valor digitado em pt-BR ("1.234,56", "1234,56") ou simples ("1234.56").
 * Retorna number ou NaN.
 */
export function parseMoney(raw) {
  if (typeof raw === "number") return raw;
  const s = String(raw ?? "").trim().replace(/[R$\s]/g, "");
  if (!s) return NaN;
  const normalized = s.includes(",")
    ? s.replace(/\./g, "").replace(",", ".")
    : s;
  return Number(normalized);
}
