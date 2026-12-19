// Configuração pública do frontend do Organizador Econômico.
// Backend: MESMO projeto Supabase do app de calistenia (ref
// kowqpnnaxougadnekbrv), com separação interna total via tabelas eco_*
// (decisão do Ian em 2026-12-19; ver supabase/schema.sql). A conta de
// login é a mesma nos dois apps, mas o acesso é separado.
// Sem segredos neste arquivo:
// - supabaseAnonKey é a chave publicável (publishable/anon) do projeto
//   existente, feita para o frontend. Ainda vazia: preencher com a chave
//   pública desse projeto antes de publicar o app.
// - Nunca coloque service_role/secret key, nem o secret do webhook, aqui.
// Enquanto supabaseAnonKey estiver vazia, o app mostra o estado
// "não configurado" e NÃO libera acesso para ninguém.
window.APP_CONFIG = {
  supabaseUrl: "https://kowqpnnaxougadnekbrv.supabase.co", // projeto compartilhado com o app de calistenia
  supabaseAnonKey: "sb_publishable_JBkLGDsXM1va6uoJcKtJ3g_F94hL7mf", // chave publishable pública do projeto compartilhado
  caktoCheckoutUrl: "https://pay.cakto.com.br/3abtoh3_1504994", // checkout do Organizador Econômico (R$ 27,90); produto ainda INATIVO na Cakto até a entrega funcionar
  simOrganizadorUrl: "",  // link de acesso ao Sim Organizador (bônus incluso na compra do Econômico); vazio = app mostra "link enviado no e-mail de compra", sem link falso
  supportEmail: "",       // e-mail de suporte exibido no app (opcional)
};
