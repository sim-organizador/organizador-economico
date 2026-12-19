# Organizador Econômico

Aplicativo (pt-BR) para planejar um casamento gastando o mínimo possível:
simulador de orçamento por categoria, plano-exemplo de R$ 20 mil → ~R$ 7 mil
(meta/simulação, nunca garantia), comparador de fornecedores, alternativas
econômicas, frases de negociação, checklist e contador de economia acumulada.

Oferta aprovada: **R$ 27,90 em pagamento único**, acesso vitalício, Pix e
cartão em até 3x, **sem teste grátis**, garantia de 7 dias. Acesso liberado
pelo e-mail de quem pagar na Cakto (webhook), revogado em reembolso/chargeback.
**Bônus incluso (decisão do Ian em 2026-12-19): quem comprar o Organizador
Econômico também ganha acesso ao Sim Organizador** (produto de entrada, que
será vendido a R$ 9,90). Não é recíproco: comprar só o Sim NÃO dá acesso ao
Econômico. A página de vendas e a área logada do app anunciam o bônus; o botão
de acesso lê `simOrganizadorUrl` de `js/config.js` (vazio = app mostra "link
de acesso enviado no e-mail de compra", sem link falso; quem não pagou fica no
paywall e não vê link nenhum).

Order bumps: **os 4 bumps dos dois organizadores aparecem, desmarcados, nos
DOIS checkouts** (Econômico e Sim): Kit de Mensagens (R$ 9,90) e Roteiro do
Dia (R$ 14,90), do Sim, + Kit Negociação com Fornecedores (R$ 9,90) e
Cardápio Econômico de Festa (R$ 12,90), do Econômico.

> **Backend compartilhado (decisão do Ian em 2026-12-19):** o Econômico usa
> o **mesmo projeto Supabase do app de calistenia** (ref
> `kowqpnnaxougadnekbrv`, https://kowqpnnaxougadnekbrv.supabase.co), porque o
> plano grátis já tem os 2 projetos ativos permitidos. Separação interna
> total: tabelas/funções/triggers/policies com prefixo `eco_`, Edge Function
> `cakto-webhook-economico` e secrets `CAKTO_ECO_*`. A conta de login
> (`auth.users`) é a mesma nos dois apps, mas o acesso é separado: comprar o
> Econômico não libera a calistenia e vice-versa. O `supabase/schema.sql`
> só cria objetos `eco_*` (incl. backfill de `eco_profiles` para usuários
> que já existiam no projeto) e não altera nada do app de calistenia.
>
> **Estado atual:** produtos criados na Cakto em 2026-12-19 — Organizador
> Econômico R$ 27,90 ainda **inativo** (checkout
> https://pay.cakto.com.br/3abtoh3_1504994, já em `js/config.js`), bumps
> novos ativos com entrega em PDF. Falta rodar o schema `eco_*` no projeto
> compartilhado, preencher `supabaseAnonKey` com a chave publicável desse
> projeto, hospedar o app e só então ativar o produto. Enquanto a chave
> estiver vazia, o app mostra "não configurado" e não libera acesso para
> ninguém (não existe modo demo que destrave). A página de vendas oficial é
> do Ian; a `index.html` local não é a página dele.

## Estrutura

- `index.html` — página de vendas (botão de checkout lido de `js/config.js`)
- `app.html` + `js/app.js` — aplicativo (login, paywall, onboarding, abas)
- `js/access.js` — lógica pura de acesso (só `paid` libera; sem trial)
- `js/budget.js` — lógica pura de orçamento/comparador/contador
- `js/data.js` — categorias, plano-exemplo, alternativas, frases, checklist
- `js/config.js` / `js/config.example.js` — configuração pública (sem segredos)
- `css/styles.css` — estilos
- `supabase/schema.sql` — tabelas `eco_*` + RLS no projeto compartilhado
  (eco_entitlements/eco_webhook_events fechadas ao cliente)
- `supabase/functions/cakto-webhook-economico/` — Edge Function própria
  (HMAC, idempotente; não confundir com a `cakto-webhook` da calistenia)
- `tests/` — testes locais (`node --test "tests/*.test.mjs"`)

Dados do plano (orçamentos, checklist, economias) ficam no Supabase quando
configurado; o navegador guarda só uma cópia local desses dados como
fallback de leitura. Essa cópia **nunca** libera acesso: a liberação vem
sempre do `access_status` do backend.

## Testes locais

```sh
node --test "tests/*.test.mjs"
```

Cobrem: sem entitlement não libera (incl. status `trial`, que não existe
neste produto), refund/chargeback revoga, assinatura HMAC da Cakto, divisão
por categoria somando o total, plano-exemplo somando R$ 20.000 → R$ 7.000 e
comparador escolhendo o mais barato com a economia certa.

Para olhar as telas localmente: `python3 -m http.server 8000` nesta pasta e
abrir `http://localhost:8000/` (vendas) e `http://localhost:8000/app.html`
(estado "não configurado", como deve ser antes de publicar).

## Checklist do que falta para publicar

1. **Repositório/hospedagem** — criar o repo, subir estes arquivos e publicar
   o app (ex.: GitHub Pages), conferindo a URL final do `app.html`.
2. **Supabase (projeto compartilhado)** — NÃO criar projeto novo: rodar
   `supabase/schema.sql` no projeto existente `kowqpnnaxougadnekbrv` (só
   objetos `eco_*`; conferir que nada da calistenia mudou), adicionar a URL
   do app publicado às **Redirect URLs** do Auth **sem trocar a Site URL**
   (que é do app de calistenia) e preencher `supabaseAnonKey` em
   `js/config.js` com a chave publicável desse projeto (`supabaseUrl` já
   está preenchida). Confirmação de e-mail no cadastro já está desligada
   nesse projeto (comprador entra direto com o e-mail da compra).
3. **Cakto** — produto principal já criado a R$ 27,90 e checkout já em
   `js/config.js`, mas ainda **inativo**: só ativar depois que a entrega do
   app hospedado estiver funcionando. Na entrega do Econômico, incluir o acesso ao Sim
   Organizador como bônus — mecanismo a confirmar na Cakto (bônus/combo,
   e-mail de entrega com o acesso, ou área de membros) — e preencher
   `simOrganizadorUrl` em `js/config.js` se houver um link de acesso direto.
   Ligar os **4 order bumps desmarcados nos dois produtos** (Econômico e
   Sim): Kit de Mensagens (R$ 9,90), Roteiro do Dia (R$ 14,90), Kit
   Negociação com Fornecedores (R$ 9,90) e Cardápio Econômico de Festa
   (R$ 12,90), cada um com a entrega dele. Ao mudar o Sim Organizador para
   R$ 9,90, revisar os preços dos bumps dele (Kit de Mensagens R$ 9,90 fica
   do mesmo preço do produto principal e Roteiro do Dia R$ 14,90 fica mais
   caro que ele).
4. **Webhook** — deploy da Edge Function `cakto-webhook-economico` no
   projeto compartilhado (com `verify_jwt = false`, já em
   `supabase/config.toml`; não sobrescrever a `cakto-webhook` da calistenia),
   cadastrar os secrets próprios no Supabase (`CAKTO_ECO_WEBHOOK_SECRET`,
   `CAKTO_ECO_MAIN_PRODUCT_ID` — nunca no código nem no chat), criar o
   webhook na Cakto apontando para ela e testar compra aprovada, reembolso
   e chargeback de ponta a ponta.
5. **Pixel/anúncios** — se for anunciar: criar/conectar o dataset/pixel no
   Meta, ligar na Cakto (pixel + API de Conversões) e conferir os eventos
   de compra antes de subir campanha.
6. **Conferência final** — compra real de teste do Econômico com e-mail novo
   liberando **os dois acessos** (Econômico + bônus Sim Organizador);
   compra só do Sim Organizador **NÃO** liberando o Econômico; compra do
   Econômico **NÃO** liberando a calistenia e compra da calistenia **NÃO**
   liberando o Econômico (mesmo login, acessos separados); usuário antigo
   da calistenia entrando no Econômico cai no paywall até pagar; os 4 bumps
   aparecendo desmarcados nos dois checkouts, sem somar ao preço principal;
   reembolso revogando o acesso; e revisão dos textos/preços exibidos.
