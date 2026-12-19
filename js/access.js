// Lógica pura de acesso do Organizador Econômico.
// Sem dependência de DOM ou Supabase, para ser testada em Node
// (tests/access.test.mjs) e usada no navegador (js/app.js).
//
// Regra do produto: NÃO há teste grátis. Só entra quem pagou
// (access_status = 'paid', liberado pelo webhook da Cakto no e-mail da compra).
// Reembolso/chargeback revoga ('revoked'). Qualquer outro estado —
// 'pending', ausente, desconhecido ou até um eventual 'trial' — NÃO libera.

export const PRICE_BRL = 27.9;
export const PRICE_INSTALLMENTS = 3;
export const BUMP_NEGOTIATION_BRL = 9.9; // Kit Negociação com Fornecedores
export const BUMP_MENU_BRL = 12.9; // Cardápio Econômico de Festa
export const GUARANTEE_DAYS = 7;

/**
 * profile: { access_status: 'pending'|'paid'|'revoked' } | null
 * Retorna { state: 'paid'|'pending'|'revoked'|'unknown', hasAccess }
 */
export function getAccessState(profile) {
  if (!profile || typeof profile !== "object") {
    return { state: "unknown", hasAccess: false };
  }
  if (profile.access_status === "paid") {
    return { state: "paid", hasAccess: true };
  }
  if (profile.access_status === "revoked") {
    return { state: "revoked", hasAccess: false };
  }
  if (profile.access_status === "pending") {
    return { state: "pending", hasAccess: false };
  }
  // Estado desconhecido (incl. 'trial', que este produto não tem): não libera.
  return { state: "unknown", hasAccess: false };
}

/**
 * O que um evento do webhook da Cakto faz com o acesso do produto principal.
 * Retorna o novo status, ou null se o evento não mexe no acesso.
 * A Edge Function (supabase/functions/cakto-webhook-economico) aplica a mesma regra
 * no banco, com a ressalva de outra compra paga ainda válida do mesmo e-mail.
 */
export function nextAccessStatus(event) {
  if (event === "purchase_approved") return "paid";
  if (event === "refund" || event === "chargeback") return "revoked";
  return null;
}

/** O app só funciona (login + verificação de acesso) com o Supabase ligado. */
export function isConfigured(config) {
  return Boolean(config && config.supabaseUrl && config.supabaseAnonKey);
}

export function formatBRL(value) {
  const n = Number(value) || 0;
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
