import { getAccessState, isConfigured, formatBRL, PRICE_BRL } from "./access.js";
import {
  splitBudget, examplePlanTotals, groupQuotesByCategory, chosenTotal,
  savingsCounter, checklistProgress, daysUntil, parseMoney,
} from "./budget.js";
import {
  CATEGORIES, CATEGORY_LABEL, EXAMPLE_PLAN, ALTERNATIVES,
  NEGOTIATION_SCRIPTS, CHECKLIST, STYLES,
} from "./data.js";

const config = window.APP_CONFIG || {};
const configured = isConfigured(config);
const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const STYLE_LABEL = Object.fromEntries(STYLES.map((s) => [s.id, s.label]));

let supabase = null;
let user = null;            // { id, email } — só existe via Supabase Auth
let profile = null;         // linha de eco_profiles; access_status vem do backend
let quotes = [];            // orçamentos de fornecedores (dados do plano)
let checklistDone = {};     // { taskId: true } (dados do plano)
let savingsEntries = [];    // economias registradas manualmente (dados do plano)
let simBudget = null;       // valor do simulador (começa no orçamento do perfil)
let simGuests = null;

/* ---------- Cópia local APENAS dos dados do plano ----------
   O localStorage guarda uma cópia dos dados do plano (orçamentos,
   checklist, economias) do usuário já autenticado e pago, para o caso
   de a leitura do Supabase falhar. Ele NUNCA libera acesso: sem
   Supabase configurado ou sem access_status='paid' vindo do backend,
   o app fica no paywall, mesmo que exista cópia local. */
function cacheKey() { return user ? `organizador_economico_plano_v1:${user.id}` : null; }
function cacheSave() {
  const key = cacheKey();
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify({ quotes, checklistDone, savingsEntries }));
  } catch { /* armazenamento cheio/indisponível: segue só com o remoto */ }
}
function cacheLoad() {
  const key = cacheKey();
  if (!key) return false;
  try {
    const raw = JSON.parse(localStorage.getItem(key));
    if (!raw) return false;
    quotes = Array.isArray(raw.quotes) ? raw.quotes : [];
    checklistDone = raw.checklistDone && typeof raw.checklistDone === "object" ? raw.checklistDone : {};
    savingsEntries = Array.isArray(raw.savingsEntries) ? raw.savingsEntries : [];
    return true;
  } catch { return false; }
}

/* ---------------- Inicialização ---------------- */
async function init() {
  if (!configured) {
    // Sem backend não há login nem liberação: estado "não configurado".
    renderCheckout($("#nc-checkout-area"));
    show("#not-configured-view");
    return;
  }
  const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
  supabase = createClient(config.supabaseUrl, config.supabaseAnonKey);
  const { data } = await supabase.auth.getSession();
  await handleSession(data.session);
  supabase.auth.onAuthStateChange(async (_event, session) => {
    if (session?.user && user?.id === session.user.id && profile) return;
    await handleSession(session);
  });
}

async function handleSession(session) {
  if (!session?.user) {
    user = null; profile = null; quotes = []; checklistDone = {}; savingsEntries = [];
    route();
    return;
  }
  user = { id: session.user.id, email: session.user.email };
  await loadRemote();
  route();
}

async function loadRemote() {
  // O trigger eco_handle_new_user cria o perfil no cadastro; pode levar um instante.
  profile = null;
  for (let i = 0; i < 5; i++) {
    const { data } = await supabase.from("eco_profiles").select("*").eq("id", user.id).maybeSingle();
    if (data) { profile = data; break; }
    await new Promise((r) => setTimeout(r, 600));
  }
  if (!profile || !getAccessState(profile).hasAccess) return;

  const [q, c, s] = await Promise.all([
    supabase.from("eco_vendor_quotes").select("*").order("created_at"),
    supabase.from("eco_checklist_progress").select("*"),
    supabase.from("eco_savings_entries").select("*").order("created_at"),
  ]);
  if (q.error || c.error || s.error) {
    // Fallback: cópia local dos dados do plano (acesso já veio do backend).
    if (cacheLoad()) {
      banner("Não consegui ler seus dados do servidor agora; mostrando a cópia salva neste navegador.", "warn");
    }
    return;
  }
  quotes = (q.data || []).map((r) => ({
    id: r.id, category: r.category, vendor: r.vendor_name,
    price: Number(r.price), notes: r.notes || "", chosen: Boolean(r.is_chosen),
  }));
  checklistDone = Object.fromEntries((c.data || []).filter((r) => r.done).map((r) => [r.task_id, true]));
  savingsEntries = (s.data || []).map((r) => ({ id: r.id, label: r.label, amount: Number(r.amount) }));
  cacheSave();
}

function banner(text, kind = "warn") {
  const el = $("#status-banner");
  if (!text) { el.classList.add("hidden"); return; }
  el.textContent = text;
  el.className = `banner ${kind}`;
}

/* ---------------- Roteamento de telas ---------------- */
function show(id) {
  for (const v of ["#not-configured-view", "#auth-view", "#paywall-view", "#onboarding-view", "#main-view", "#tabs"]) {
    $(v).classList.toggle("hidden", v !== id && !(id === "#main-view" && v === "#tabs"));
  }
}

function route() {
  $("#account-email").textContent = user ? user.email : "";
  if (!configured) { show("#not-configured-view"); return; }
  if (!user) { banner(""); show("#auth-view"); return; }
  if (!profile) {
    banner("Sua conta foi criada, mas o perfil ainda não apareceu. Aguarde alguns segundos e recarregue a página.");
    show("#auth-view");
    return;
  }
  const access = getAccessState(profile);
  if (!access.hasAccess) { banner(""); renderPaywall(access); show("#paywall-view"); return; }
  if (!profile.guests || !profile.budget_max) { banner(""); show("#onboarding-view"); return; }
  show("#main-view");
  renderAll();
}

function renderCheckout(area) {
  if (!area) return;
  if (config.caktoCheckoutUrl) {
    area.innerHTML = `<a class="btn" href="${esc(config.caktoCheckoutUrl)}" target="_blank" rel="noopener noreferrer">Pagar ${formatBRL(PRICE_BRL)} e liberar acesso vitalício</a>`;
  } else {
    area.innerHTML = `<button class="btn" disabled>Checkout ainda não configurado</button>
      <p class="small muted">O link de pagamento da Cakto ainda não foi ligado nesta versão. Nenhuma cobrança é feita aqui.</p>`;
  }
}

function renderPaywall(access) {
  $("#paywall-text").textContent = access.state === "revoked"
    ? "Seu acesso foi revogado após reembolso ou chargeback da compra. Seus dados continuam salvos. Para voltar a usar, faça uma nova compra com este mesmo e-mail."
    : "Não encontramos um pagamento aprovado para o e-mail desta conta. Este aplicativo não tem teste grátis: o acesso é liberado após o pagamento, no e-mail da compra.";
  renderCheckout($("#checkout-area"));
}

/* ---------------- Autenticação ---------------- */
function authError(msg) { $("#auth-error").textContent = msg || ""; }

$("#btn-login").addEventListener("click", async (e) => { e.preventDefault(); await signIn(); });
$("#auth-form").addEventListener("submit", async (e) => { e.preventDefault(); await signIn(); });
$("#btn-signup").addEventListener("click", async () => { await signUp(); });
$("#btn-reset").addEventListener("click", async () => {
  const email = $("#auth-email").value.trim();
  if (!email) { authError("Informe seu e-mail para receber o link de redefinição."); return; }
  if (!configured) { authError("O aplicativo ainda não foi configurado."); return; }
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.href });
  authError(error ? "Não foi possível enviar o e-mail de redefinição." : "Se o e-mail tiver conta, o link de redefinição foi enviado.");
});

function readCredentials() {
  return {
    email: $("#auth-email").value.trim().toLowerCase(),
    password: $("#auth-password").value,
  };
}

async function signUp() {
  if (!configured) { authError("O aplicativo ainda não foi configurado."); return; }
  const { email, password } = readCredentials();
  if (!email || password.length < 6) { authError("Informe um e-mail válido e uma senha com pelo menos 6 caracteres."); return; }
  authError("");
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) { authError(traduzErro(error.message)); return; }
  if (!data.session) {
    authError("Conta criada. Confirme seu e-mail pelo link enviado e depois entre. Lembrete: o acesso só é liberado se houver pagamento aprovado neste e-mail.");
  }
}

async function signIn() {
  if (!configured) { authError("O aplicativo ainda não foi configurado."); return; }
  const { email, password } = readCredentials();
  if (!email || !password) { authError("Informe e-mail e senha."); return; }
  authError("");
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) authError(traduzErro(error.message));
}

async function logout() {
  if (configured && supabase) await supabase.auth.signOut();
  user = null; profile = null; quotes = []; checklistDone = {}; savingsEntries = [];
  route();
}

function traduzErro(msg = "") {
  if (/invalid login/i.test(msg)) return "E-mail ou senha incorretos.";
  if (/already registered/i.test(msg)) return "Este e-mail já tem conta. Use “Entrar”.";
  if (/email not confirmed/i.test(msg)) return "Confirme seu e-mail pelo link enviado antes de entrar.";
  return "Algo deu errado. Confira os dados e tente de novo.";
}

$("#btn-refresh-access").addEventListener("click", async () => {
  if (configured && user) await loadRemote();
  route();
});
$("#btn-logout-paywall").addEventListener("click", logout);

/* ---------------- Onboarding / perfil ---------------- */
$("#onboarding-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const err = $("#onboarding-error");
  const guests = parseInt($("#ob-guests").value, 10);
  const budget = parseMoney($("#ob-budget").value);
  const date = $("#ob-date").value || null;
  if (!(guests >= 2 && guests <= 2000)) { err.textContent = "Informe o número de convidados (2 a 2000)."; return; }
  if (!(budget > 0)) { err.textContent = "Informe o orçamento máximo em reais. Ex.: 7.000,00"; return; }
  if (date && Number.isNaN(new Date(`${date}T00:00:00`).getTime())) { err.textContent = "Confira a data do casamento."; return; }
  err.textContent = "";
  const fields = {
    wedding_date: date,
    guests,
    budget_max: budget,
    city: $("#ob-city").value.trim() || null,
    style: $("#ob-style").value,
  };
  const { data, error } = await supabase.from("eco_profiles").update(fields).eq("id", user.id).select().single();
  if (error) { err.textContent = "Não foi possível salvar. Tente de novo."; return; }
  profile = data;
  simBudget = null; simGuests = null;
  route();
});

/* ---------------- Abas ---------------- */
$("#tabs").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-tab]");
  if (!btn) return;
  for (const b of $("#tabs").querySelectorAll("button")) b.setAttribute("aria-selected", String(b === btn));
  for (const p of document.querySelectorAll(".tab-panel")) p.classList.add("hidden");
  $(`#tab-${btn.dataset.tab}`).classList.remove("hidden");
});

function renderAll() {
  renderInicio(); renderOrcamento(); renderFornecedores(); renderEconomizar(); renderChecklist();
}

/* ---------------- Início ---------------- */
function renderInicio() {
  const days = daysUntil(profile.wedding_date);
  const budget = Number(profile.budget_max) || 0;
  const chosen = chosenTotal(quotes);
  const remaining = budget - chosen;
  const counter = savingsCounter(quotes, savingsEntries);
  const progress = checklistProgress(CHECKLIST, checklistDone);
  const perGuest = profile.guests ? budget / profile.guests : 0;
  const daysText = days == null ? "data não definida"
    : days > 0 ? `faltam ${days} ${days === 1 ? "dia" : "dias"}`
    : days === 0 ? "é hoje!"
    : "data já passou";
  $("#tab-inicio").innerHTML = `
    <h2>Seu casamento econômico</h2>
    <p class="muted">${esc(profile.city || "Cidade não informada")} · ${esc(STYLE_LABEL[profile.style] || "")} ·
      ${profile.guests} convidados · ${esc(daysText)}${profile.wedding_date ? ` (${esc(profile.wedding_date.split("-").reverse().join("/"))})` : ""}</p>
    <div class="stat-grid">
      <div class="stat"><span class="muted small">Orçamento máximo</span><b>${formatBRL(budget)}</b>
        <span class="small muted">${formatBRL(perGuest)} por convidado</span></div>
      <div class="stat"><span class="muted small">Já comprometido (escolhidos)</span><b>${formatBRL(chosen)}</b>
        <span class="small muted">${remaining >= 0 ? `restam ${formatBRL(remaining)}` : `${formatBRL(-remaining)} acima do teto`}</span></div>
      <div class="stat"><span class="muted small">Economia acumulada</span><b>${formatBRL(counter.total)}</b>
        <span class="small muted">comparador ${formatBRL(counter.fromComparator)} + registrada ${formatBRL(counter.fromManual)}</span></div>
      <div class="stat"><span class="muted small">Checklist</span><b>${progress.done}/${progress.total}</b>
        <span class="small muted">${progress.pct}% concluído</span></div>
    </div>
    <div class="card">
      <h3>Como baixar o custo, em ordem</h3>
      <ul class="clean">
        <li>Confira no <strong>Orçamento</strong> quanto cabe em cada categoria e o plano-exemplo item a item.</li>
        <li>Peça 3 orçamentos por categoria e registre em <strong>Fornecedores</strong>: o mais barato fica em destaque.</li>
        <li>Use as alternativas e as frases de <strong>Economizar</strong> antes de fechar qualquer contrato.</li>
        <li>Siga o <strong>Checklist</strong> e registre cada economia conseguida para o contador subir.</li>
      </ul>
      <p class="small muted">A meta de sair de R$ 20 mil para perto de R$ 7 mil é uma simulação de planejamento, não uma garantia: o mínimo possível depende da sua cidade, data e convidados.</p>
    </div>
    <div class="card" style="margin-top:18px">
      <h3>Bônus: Sim Organizador</h3>
      <p>Seu acesso ao <strong>Sim Organizador</strong> está incluso na compra do Organizador Econômico — orçamento, convidados e tarefas do casamento em um painel só, sem custo extra.</p>
      ${config.simOrganizadorUrl
        ? `<p><a class="btn" href="${esc(config.simOrganizadorUrl)}" target="_blank" rel="noopener noreferrer">Acessar o Sim Organizador</a></p>`
        : `<p class="small muted">Link de acesso enviado no e-mail de compra. Se não encontrar, confira a caixa de spam ou fale com o suporte.</p>`}
    </div>
    <div class="card" style="margin-top:18px">
      <h3>Conta</h3>
      <p><strong>E-mail:</strong> ${esc(user.email)}<br>
      <strong>Status:</strong> acesso vitalício liberado.</p>
      ${config.supportEmail ? `<p><strong>Suporte:</strong> <a href="mailto:${esc(config.supportEmail)}">${esc(config.supportEmail)}</a></p>` : ""}
      <p><button class="btn secondary" id="btn-edit-profile" type="button">Editar dados do casamento</button>
         <button class="btn secondary" id="btn-logout" type="button">Sair</button></p>
    </div>`;
  $("#btn-logout").addEventListener("click", logout);
  $("#btn-edit-profile").addEventListener("click", () => {
    $("#ob-date").value = profile.wedding_date || "";
    $("#ob-guests").value = profile.guests || "";
    $("#ob-budget").value = profile.budget_max ? String(profile.budget_max).replace(".", ",") : "";
    $("#ob-city").value = profile.city || "";
    $("#ob-style").value = profile.style || "simples";
    show("#onboarding-view");
  });
}

/* ---------------- Orçamento ---------------- */
function renderOrcamento() {
  if (simBudget == null) simBudget = Number(profile.budget_max) || 7000;
  if (simGuests == null) simGuests = Number(profile.guests) || 60;
  const totals = examplePlanTotals(EXAMPLE_PLAN);
  $("#tab-orcamento").innerHTML = `
    <h2>Simulador de orçamento econômico</h2>
    <p class="muted">Informe o total que vocês podem gastar e veja a divisão sugerida por categoria. Ajuste os percentuais na prática conforme as prioridades do casal — o importante é a soma não passar do teto.</p>
    <form id="sim-form" class="card">
      <div class="field-row">
        <div>
          <label for="sim-budget">Orçamento total (R$)</label>
          <input id="sim-budget" type="text" inputmode="decimal" value="${esc(String(simBudget).replace(".", ","))}">
        </div>
        <div>
          <label for="sim-guests">Convidados</label>
          <input id="sim-guests" type="number" inputmode="numeric" min="2" max="2000" value="${esc(simGuests)}">
        </div>
      </div>
      <div id="sim-result" style="margin-top:14px"></div>
    </form>

    <h2 style="margin-top:40px">Plano-exemplo: ${formatBRL(totals.conventionalTotal)} → ${formatBRL(totals.economicalTotal)}</h2>
    <p class="muted">Simulação para um casamento simples, com cerca de 60 convidados: quanto cada item custa no caminho tradicional e quanto pode custar no caminho econômico. É uma <strong>meta para planejar, não uma garantia</strong> — preços variam por cidade, data e fornecedor.</p>
    <div class="card table-scroll">
      <table>
        <thead><tr><th>Item</th><th class="num">Tradicional</th><th class="num">Econômico</th><th>Como baixar</th></tr></thead>
        <tbody>
          ${EXAMPLE_PLAN.map((i) => `<tr>
            <td><strong>${esc(i.item)}</strong></td>
            <td class="num">${formatBRL(i.conventional)}</td>
            <td class="num"><strong>${formatBRL(i.economical)}</strong></td>
            <td class="muted">${esc(i.how)}</td>
          </tr>`).join("")}
          <tr class="total"><td>Total da simulação</td>
            <td class="num">${formatBRL(totals.conventionalTotal)}</td>
            <td class="num">${formatBRL(totals.economicalTotal)}</td>
            <td>Economia de ${formatBRL(totals.savings)} (${String(totals.savingsPct).replace(".", ",")}%)</td></tr>
        </tbody>
      </table>
    </div>`;
  const update = () => {
    const budget = parseMoney($("#sim-budget").value);
    const guests = parseInt($("#sim-guests").value, 10);
    const box = $("#sim-result");
    if (!(budget > 0)) { box.innerHTML = `<p class="error">Informe um orçamento válido. Ex.: 7.000,00</p>`; return; }
    simBudget = budget;
    if (guests >= 2) simGuests = guests;
    const split = splitBudget(budget, CATEGORIES);
    box.innerHTML = `
      <p><strong>${formatBRL(budget)}</strong> no total${guests >= 2 ? ` · <strong>${formatBRL(budget / guests)}</strong> por convidado (${guests} convidados)` : ""}</p>
      <div class="table-scroll"><table>
        <thead><tr><th>Categoria</th><th class="num">%</th><th class="num">Cabe gastar</th></tr></thead>
        <tbody>
          ${split.map((s) => `<tr><td>${esc(s.label)}</td><td class="num">${s.pct}%</td><td class="num"><strong>${formatBRL(s.amount)}</strong></td></tr>`).join("")}
          <tr class="total"><td>Total</td><td class="num">100%</td><td class="num">${formatBRL(budget)}</td></tr>
        </tbody>
      </table></div>
      <p class="small muted">Use esses tetos ao pedir orçamentos: se um fornecedor passar do teto da categoria, negocie, troque o formato ou corte de outra categoria — nunca estoure o total.</p>`;
  };
  $("#sim-form").addEventListener("input", update);
  $("#sim-form").addEventListener("submit", (e) => e.preventDefault());
  update();
}

/* ---------------- Fornecedores ---------------- */
function renderFornecedores() {
  const groups = groupQuotesByCategory(quotes);
  const counter = savingsCounter(quotes, savingsEntries);
  const budget = Number(profile.budget_max) || 0;
  const chosen = chosenTotal(quotes);
  $("#tab-fornecedores").innerHTML = `
    <h2>Comparador de fornecedores</h2>
    <p class="muted">Registre os orçamentos que receber. Em cada categoria, o mais barato fica em destaque e você vê quanto economiza em relação ao mais caro. Marque o escolhido para acompanhar quanto do orçamento já está comprometido.</p>
    <div class="stat-grid">
      <div class="stat"><span class="muted small">Economia acumulada</span><b>${formatBRL(counter.total)}</b>
        <span class="small muted">comparador ${formatBRL(counter.fromComparator)} + registrada ${formatBRL(counter.fromManual)}</span></div>
      <div class="stat"><span class="muted small">Escolhidos</span><b>${formatBRL(chosen)}</b>
        <span class="small muted">de ${formatBRL(budget)} de teto</span></div>
    </div>

    <form id="quote-form" class="card">
      <h3>Adicionar orçamento</h3>
      <div class="field-row">
        <div>
          <label for="q-category">Categoria</label>
          <select id="q-category">${CATEGORIES.map((c) => `<option value="${esc(c.id)}">${esc(c.label)}</option>`).join("")}</select>
        </div>
        <div>
          <label for="q-price">Preço (R$)</label>
          <input id="q-price" type="text" inputmode="decimal" required placeholder="Ex.: 1.200,00">
        </div>
      </div>
      <label for="q-vendor">Fornecedor</label>
      <input id="q-vendor" type="text" required placeholder="Nome do fornecedor">
      <label for="q-notes">Observações (o que está incluído)</label>
      <input id="q-notes" type="text" placeholder="Ex.: inclui mesas e cadeiras; sinal de 30%">
      <p id="quote-error" class="error" role="alert"></p>
      <button class="btn" type="submit">Adicionar ao comparador</button>
    </form>

    <div id="quote-groups" style="margin-top:18px">
      ${groups.length ? groups.map((g) => `
        <div class="card" style="margin-bottom:18px">
          <h3>${esc(CATEGORY_LABEL[g.category] || g.category)}</h3>
          ${g.quotes.length >= 2
            ? `<p class="small"><span class="tag gold">Economia de ${formatBRL(g.savingsVsMostExpensive)}</span>
               <span class="muted">escolhendo o mais barato em vez do mais caro (${formatBRL(g.mostExpensive.price)})</span></p>`
            : `<p class="small muted">Peça pelo menos mais um orçamento nesta categoria para comparar.</p>`}
          ${g.quotes.map((q) => `
            <div class="list-item ${q.id === g.cheapest.id ? "quote-cheapest" : ""}">
              <div>
                <strong>${esc(q.vendor)}</strong>
                ${q.id === g.cheapest.id ? `<span class="tag">mais barato</span>` : ""}
                ${q.chosen ? `<span class="tag gold">escolhido</span>` : ""}
                ${q.notes ? `<div class="muted small">${esc(q.notes)}</div>` : ""}
              </div>
              <div style="text-align:right">
                <strong>${formatBRL(q.price)}</strong>
                <div>
                  ${q.chosen ? "" : `<button class="chip" type="button" data-choose-quote="${esc(q.id)}">Escolher</button>`}
                  <button class="chip" type="button" data-del-quote="${esc(q.id)}">Remover</button>
                </div>
              </div>
            </div>`).join("")}
        </div>`).join("")
      : `<div class="card"><p class="muted">Nenhum orçamento registrado ainda. Comece pelo local e pela comida, que são os itens mais caros.</p></div>`}
    </div>

    <form id="saving-form" class="card">
      <h3>Registrar uma economia conseguida</h3>
      <p class="muted small">Negociou um desconto, trocou um item ou fez em casa? Registre aqui para o contador de economia acumulada subir.</p>
      <div class="field-row">
        <div>
          <label for="s-label">O que foi</label>
          <input id="s-label" type="text" required placeholder="Ex.: desconto no Pix do buffet">
        </div>
        <div>
          <label for="s-amount">Valor economizado (R$)</label>
          <input id="s-amount" type="text" inputmode="decimal" required placeholder="Ex.: 300,00">
        </div>
      </div>
      <p id="saving-error" class="error" role="alert"></p>
      <button class="btn secondary" type="submit">Registrar economia</button>
      ${savingsEntries.length ? savingsEntries.map((s) => `
        <div class="list-item"><span>${esc(s.label)}</span>
          <span><strong>${formatBRL(s.amount)}</strong>
          <button class="chip" type="button" data-del-saving="${esc(s.id)}">Remover</button></span></div>`).join("") : ""}
    </form>`;

  $("#quote-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const vendor = $("#q-vendor").value.trim();
    const price = parseMoney($("#q-price").value);
    const err = $("#quote-error");
    if (!vendor || !(price >= 0)) { err.textContent = "Informe o fornecedor e um preço válido. Ex.: 1.200,00"; return; }
    const entry = {
      id: crypto.randomUUID(), category: $("#q-category").value,
      vendor, price, notes: $("#q-notes").value.trim(), chosen: false,
    };
    const { data, error } = await supabase.from("eco_vendor_quotes").insert({
      user_id: user.id, category: entry.category, vendor_name: entry.vendor,
      price: entry.price, notes: entry.notes || null, is_chosen: false,
    }).select().single();
    if (!error && data) entry.id = data.id;
    else banner("Orçamento salvo só neste navegador por enquanto (o servidor não respondeu).", "warn");
    quotes.push(entry);
    cacheSave(); renderFornecedores(); renderInicio();
  });

  $("#tab-fornecedores").querySelectorAll("[data-choose-quote]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const target = quotes.find((q) => String(q.id) === btn.dataset.chooseQuote);
      if (!target) return;
      for (const q of quotes) if (q.category === target.category) q.chosen = q.id === target.id;
      await supabase.from("eco_vendor_quotes").update({ is_chosen: false })
        .eq("user_id", user.id).eq("category", target.category);
      await supabase.from("eco_vendor_quotes").update({ is_chosen: true }).eq("id", target.id);
      cacheSave(); renderFornecedores(); renderInicio();
    });
  });
  $("#tab-fornecedores").querySelectorAll("[data-del-quote]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.delQuote;
      await supabase.from("eco_vendor_quotes").delete().eq("id", id);
      quotes = quotes.filter((q) => String(q.id) !== String(id));
      cacheSave(); renderFornecedores(); renderInicio();
    });
  });

  $("#saving-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const label = $("#s-label").value.trim();
    const amount = parseMoney($("#s-amount").value);
    const err = $("#saving-error");
    if (!label || !(amount > 0)) { err.textContent = "Informe o que foi e um valor maior que zero."; return; }
    const entry = { id: crypto.randomUUID(), label, amount };
    const { data, error } = await supabase.from("eco_savings_entries").insert({
      user_id: user.id, label: entry.label, amount: entry.amount,
    }).select().single();
    if (!error && data) entry.id = data.id;
    else banner("Economia salva só neste navegador por enquanto (o servidor não respondeu).", "warn");
    savingsEntries.push(entry);
    cacheSave(); renderFornecedores(); renderInicio();
  });
  $("#tab-fornecedores").querySelectorAll("[data-del-saving]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.delSaving;
      await supabase.from("eco_savings_entries").delete().eq("id", id);
      savingsEntries = savingsEntries.filter((s) => String(s.id) !== String(id));
      cacheSave(); renderFornecedores(); renderInicio();
    });
  });
}

/* ---------------- Economizar ---------------- */
function renderEconomizar() {
  $("#tab-economizar").innerHTML = `
    <h2>Alternativas econômicas por categoria</h2>
    <p class="muted">Para cada categoria: o que trocar, o que dá para fazer em casa e onde não vale economizar.</p>
    <div class="grid">
      ${ALTERNATIVES.map((a) => `
        <details class="card">
          <summary>${esc(CATEGORY_LABEL[a.category] || a.category)}</summary>
          <p><strong>Trocar:</strong> ${esc(a.swap)}</p>
          <p><strong>Fazer em casa / reaproveitar:</strong> ${esc(a.diy)}</p>
          <p><strong>Onde não economizar:</strong> ${esc(a.dontCut)}</p>
        </details>`).join("")}
    </div>

    <h2 style="margin-top:40px">Roteiro de negociação</h2>
    <p class="muted">Frases prontas para copiar, trocar os trechos entre [colchetes] e mandar no WhatsApp do fornecedor. Negocie sempre com respeito e sem inventar orçamento que você não tem.</p>
    <div class="grid">
      ${NEGOTIATION_SCRIPTS.map((s, i) => `
        <article class="card">
          <h3>${esc(s.title)}</h3>
          <p class="small muted">${esc(s.when)}</p>
          <p class="script-text" id="script-${i}">${esc(s.text)}</p>
          <p><button class="btn secondary" type="button" data-copy-script="${i}">Copiar frase</button>
             <span class="small muted" id="script-feedback-${i}" role="status"></span></p>
        </article>`).join("")}
    </div>`;
  $("#tab-economizar").querySelectorAll("[data-copy-script]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const i = btn.dataset.copyScript;
      const text = NEGOTIATION_SCRIPTS[Number(i)].text;
      const feedback = $(`#script-feedback-${i}`);
      try {
        await navigator.clipboard.writeText(text);
        feedback.textContent = "Copiado ✓";
      } catch {
        const ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand && document.execCommand("copy");
        ta.remove();
        feedback.textContent = ok ? "Copiado ✓" : "Selecione o texto e copie manualmente.";
      }
    });
  });
}

/* ---------------- Checklist ---------------- */
function renderChecklist() {
  const progress = checklistProgress(CHECKLIST, checklistDone);
  const phases = [...new Set(CHECKLIST.map((t) => t.phase))];
  $("#tab-checklist").innerHTML = `
    <h2>Checklist de economia</h2>
    <p><strong>${progress.done} de ${progress.total}</strong> tarefas concluídas (${progress.pct}%)</p>
    <div class="progressbar" aria-label="Progresso do checklist"><i style="width:${progress.pct}%"></i></div>
    ${phases.map((phase) => `
      <div class="card" style="margin-top:18px">
        <h3>${esc(phase)}</h3>
        ${CHECKLIST.filter((t) => t.phase === phase).map((t) => `
          <label class="check-item" style="margin:0;font-weight:400">
            <input type="checkbox" data-task="${esc(t.id)}" ${checklistDone[t.id] ? "checked" : ""}>
            <span class="${checklistDone[t.id] ? "done" : ""}">${esc(t.text)}</span>
          </label>`).join("")}
      </div>`).join("")}`;
  $("#tab-checklist").querySelectorAll("[data-task]").forEach((box) => {
    box.addEventListener("change", async () => {
      const taskId = box.dataset.task;
      if (box.checked) checklistDone[taskId] = true;
      else delete checklistDone[taskId];
      const { error } = await supabase.from("eco_checklist_progress").upsert(
        { user_id: user.id, task_id: taskId, done: box.checked, updated_at: new Date().toISOString() },
        { onConflict: "user_id,task_id" },
      );
      if (error) banner("Checklist salvo só neste navegador por enquanto (o servidor não respondeu).", "warn");
      cacheSave(); renderChecklist(); renderInicio();
    });
  });
}

init().catch((err) => {
  console.error(err);
  banner("Não foi possível carregar o aplicativo. Recarregue a página e tente de novo.");
  if (!configured) show("#not-configured-view");
});
