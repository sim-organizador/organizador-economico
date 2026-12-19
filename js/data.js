// Conteúdo do Organizador Econômico: categorias, plano-exemplo,
// alternativas econômicas, frases de negociação e checklist.
// Valores do plano-exemplo são uma SIMULAÇÃO ilustrativa (meta de referência,
// não garantia): preços reais variam por cidade, data, nº de convidados
// e fornecedor. As somas são conferidas em tests/budget.test.mjs.

// Divisão sugerida do orçamento (percentuais somam 100).
export const CATEGORIES = [
  { id: "local", label: "Local e estrutura", pct: 18 },
  { id: "comida_bebida", label: "Comida e bebida", pct: 32 },
  { id: "roupa_beleza", label: "Roupas e beleza", pct: 10 },
  { id: "foto_video", label: "Foto e vídeo", pct: 10 },
  { id: "musica", label: "Música e som", pct: 6 },
  { id: "decoracao", label: "Decoração e flores", pct: 10 },
  { id: "bolo_doces", label: "Bolo e doces", pct: 5 },
  { id: "papelaria", label: "Convites e lembranças", pct: 3 },
  { id: "transporte_extras", label: "Cartório, alianças e transporte", pct: 3 },
  { id: "reserva", label: "Reserva para imprevistos", pct: 3 },
];

export const CATEGORY_LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label]));

// Plano-exemplo: como um casamento orçado em R$ 20.000 no caminho tradicional
// pode mirar perto de R$ 7.000 no caminho econômico. Premissas da simulação:
// cerca de 60 convidados, festa simples em horário fora do pico, casal
// disposto a fazer parte das coisas e a cortar o que não faz falta.
// É uma meta para planejar, NÃO uma garantia de preço.
export const EXAMPLE_PLAN = [
  {
    item: "Local e estrutura",
    conventional: 3200,
    economical: 800,
    how: "Trocar o salão de festas por salão comunitário, espaço de igreja, sítio de conhecido ou restaurante em horário de pouco movimento (almoço de domingo, por exemplo).",
  },
  {
    item: "Comida",
    conventional: 5500,
    economical: 2100,
    how: "Em vez de buffet completo com jantar empratado: coquetel com salgados, escondidinho/strogonoff ou feijoada encomendada de cozinheira local, calculando por pessoa com margem enxuta.",
  },
  {
    item: "Bebidas",
    conventional: 1300,
    economical: 450,
    how: "Comprar cerveja, refrigerante e suco em atacadista (sem open bar de destilados) e negociar consignação do que não abrir.",
  },
  {
    item: "Roupas do casal",
    conventional: 1800,
    economical: 650,
    how: "Vestido simples comprado (ou de segunda mão em bom estado) em vez de aluguel premium; terno que já tem com ajuste de costureira, ou aluguel básico.",
  },
  {
    item: "Beleza",
    conventional: 500,
    economical: 180,
    how: "Maquiagem e penteado com profissional autônoma em casa, sem pacote de 'dia da noiva' em salão.",
  },
  {
    item: "Foto e vídeo",
    conventional: 2300,
    economical: 750,
    how: "Fotógrafo em início de carreira montando portfólio, só foto (sem filme): vídeo com celular em tripé e um amigo responsável por gravar os momentos-chave.",
  },
  {
    item: "Música e som",
    conventional: 1000,
    economical: 180,
    how: "Playlist montada pelo casal + caixa de som alugada, com um amigo de mestre de cerimônias. DJ só se sobrar orçamento.",
  },
  {
    item: "Decoração e flores",
    conventional: 1600,
    economical: 380,
    how: "Flores da estação compradas no mercado/ceasa na véspera, garrafas e potes reaproveitados, tecido e luzinhas emprestados. Um ponto bonito para foto em vez de decorar tudo.",
  },
  {
    item: "Bolo e doces",
    conventional: 800,
    economical: 280,
    how: "Bolo de confeiteira de bairro (um andar de verdade + andares falsos se quiser altura) e doces simples em quantidade calculada, sem mesa de doces finos.",
  },
  {
    item: "Convites e lembranças",
    conventional: 500,
    economical: 80,
    how: "Convite digital com confirmação por WhatsApp e lembrança comestível feita em casa (bem-casado simples, biscoito ou suculenta).",
  },
  {
    item: "Cartório, alianças e transporte",
    conventional: 900,
    economical: 550,
    how: "Alianças simples e mais finas (ou de prata banhada no início), cerimônia civil enxuta e carro de aplicativo/familiar em vez de carro de luxo alugado. Taxas de cartório variam por estado.",
  },
  {
    item: "Reserva para imprevistos",
    conventional: 600,
    economical: 600,
    how: "Não corte a reserva: é ela que evita o casamento barato virar dívida. Se não usar, vira o começo da reserva do casal.",
  },
];

// Alternativas econômicas por categoria.
export const ALTERNATIVES = [
  {
    category: "local",
    swap: "Salão de festas → salão comunitário, espaço de igreja, quintal/sítio de familiar ou restaurante fora do pico. Domingo no almoço e sexta à noite costumam sair bem mais baratos que sábado à noite.",
    diy: "Montar mesas e cadeiras alugadas só do que falta; pedir emprestado o que a família já tem (caixas térmicas, panelas, extensão).",
    dontCut: "Não economize a ponto de faltar banheiro, cobertura para chuva ou tomada para o som. Confira o que o espaço já inclui antes de fechar.",
  },
  {
    category: "comida_bebida",
    swap: "Jantar empratado → coquetel, brunch, feijoada ou massas. Comida boa e farta em formato simples custa uma fração do buffet tradicional.",
    diy: "Doces, antepastos e a mesa de café podem ser feitos em casa com ajuda da família. Bebidas compradas em atacadista, com consignação.",
    dontCut: "Não corte a quantidade de comida e água: convidado com fome lembra disso para sempre. Corte variedade, não quantidade.",
  },
  {
    category: "roupa_beleza",
    swap: "Aluguel premium → vestido simples comprado, de segunda mão ou aluguel de linha básica; terno já existente com bom ajuste.",
    diy: "Véu, grinalda e acessórios feitos à mão ou comprados em loja popular; teste de maquiagem feito em casa com tutorial.",
    dontCut: "Não economize no ajuste da roupa: um vestido simples bem ajustado parece caro; um caro mal ajustado parece barato.",
  },
  {
    category: "foto_video",
    swap: "Equipe completa foto+filme → fotógrafo iniciante com portfólio que você gostou, pacote só da cerimônia e festa (menos horas).",
    diy: "Vídeo com celular em tripé, câmera instantânea emprestada e um QR code para os convidados enviarem as fotos que tiraram.",
    dontCut: "É o item que fica depois da festa: não feche sem ver trabalho completo de um casamento real e sem contrato com prazo de entrega.",
  },
  {
    category: "musica",
    swap: "Banda + DJ → playlist do casal com caixa de som alugada, ou DJ apenas para a pista (poucas horas).",
    diy: "Montar a playlist com antecedência, testar no local e deixar um amigo responsável por dar o play e anunciar os momentos.",
    dontCut: "Não economize no microfone da cerimônia: se ninguém ouve os votos, perdeu o momento. Teste o som antes.",
  },
  {
    category: "decoracao",
    swap: "Decorador completo → um ponto focal bonito (mesa do bolo/painel) e o resto simples: flores da estação, folhagem e luzinhas.",
    diy: "Garrafas, potes, tecidos e quadros reaproveitados; arranjos montados na véspera com a família seguindo referências salvas.",
    dontCut: "Não compre flor fora de estação nem decoração que só serve para um dia e não pode ser revendida ou reaproveitada.",
  },
  {
    category: "bolo_doces",
    swap: "Bolo de pasta americana de vários andares → bolo simples de confeiteira local, com andares falsos se quiser o visual alto.",
    diy: "Docinhos enrolados em casa em mutirão (brigadeiro, beijinho) e bolo de corte na cozinha para servir mais barato.",
    dontCut: "Não corte a degustação: prove antes de fechar quantidade grande. E calcule doces por pessoa sem exagero (sobra é dinheiro jogado fora).",
  },
  {
    category: "papelaria",
    swap: "Convite impresso + lembrancinha comprada → convite digital bonito com RSVP por WhatsApp e lembrança comestível.",
    diy: "Etiquetas, plaquinhas e o quadro de boas-vindas feitos em casa ou impressos em gráfica rápida.",
    dontCut: "Não economize na organização da lista: confirme presença de verdade, porque cada convidado a mais mexe em comida, bebida e cadeira.",
  },
  {
    category: "transporte_extras",
    swap: "Carro de luxo e alianças grossas → carro de familiar/aplicativo decorado de forma simples e alianças mais finas para começar.",
    diy: "Buquê montado com flores do mercado na manhã do casamento (com uma reserva, caso murche).",
    dontCut: "Não deixe o cartório para a última hora: prazos e documentos têm validade e taxa extra por urgência sai caro.",
  },
  {
    category: "reserva",
    swap: "Em vez de gastar a reserva em upgrade de última hora, trate-a como intocável até a semana do casamento.",
    diy: "Se sobrar, a reserva vira o primeiro dinheiro guardado do casal — ou paga a lua de mel simples sem cartão.",
    dontCut: "Não zere a reserva para caber um item de luxo. Imprevisto sem reserva vira parcelamento com juros.",
  },
];

// Roteiro de negociação: frases prontas para copiar e adaptar.
export const NEGOTIATION_SCRIPTS = [
  {
    title: "Primeiro contato (pedir orçamento enxuto)",
    when: "Ao chamar um fornecedor pela primeira vez",
    text: "Oi! Vamos casar em [data], para cerca de [nº] convidados, e estamos montando um casamento simples, com orçamento bem controlado. Você consegue me passar o pacote mais enxuto que você oferece para essa data, e o que exatamente está incluído? Se tiver opção fora do sábado à noite, aceitamos também.",
  },
  {
    title: "Ancorar no orçamento máximo",
    when: "Quando o preço vem acima do que você pode pagar",
    text: "Obrigado pelo orçamento! Sendo bem transparente: nosso teto para [categoria] é R$ [valor], porque o orçamento total do casamento é fechado. O que você consegue montar dentro desse valor, cortando o que for menos importante? Prefiro um pacote menor com você do que procurar outro fornecedor.",
  },
  {
    title: "Pedir desconto à vista / no Pix",
    when: "Na hora de fechar",
    text: "Se a gente fechar hoje e pagar à vista no Pix, você consegue melhorar o valor? Quanto ficaria? Também aceito pagar uma parte agora para reservar a data e o restante até [data], se isso ajudar.",
  },
  {
    title: "Usar outro orçamento (sem blefar)",
    when: "Quando você tem uma proposta mais barata de verdade",
    text: "Recebi uma proposta de R$ [valor] de outro fornecedor para algo parecido, mas gostei mais do seu trabalho. Você consegue chegar perto desse valor, nem que seja ajustando o pacote? Se conseguir, fecho com você.",
  },
  {
    title: "Trocar itens em vez de só pedir desconto",
    when: "Quando o fornecedor não baixa o preço",
    text: "Entendo que o preço é esse. Se não der para baixar, o que você consegue incluir a mais pelo mesmo valor — por exemplo [hora extra / entrega / montagem / item extra]? Isso já ajuda bastante a gente.",
  },
  {
    title: "Data fora do pico",
    when: "Para local, foto, música e buffet",
    text: "Nossa data ainda é flexível: se fizermos em [sexta/domingo/almoço], o valor muda? Estamos dispostos a trocar o dia da semana para caber no orçamento.",
  },
  {
    title: "Fechar com segurança",
    when: "Antes de pagar qualquer sinal",
    text: "Perfeito, vamos fechar! Você me manda por escrito o que está incluído, o valor total, as datas de pagamento e o que acontece se precisarmos remarcar? Com isso confirmado, faço o Pix do sinal hoje.",
  },
  {
    title: "Agradecer e manter a porta aberta",
    when: "Quando não couber no orçamento",
    text: "Obrigado pela atenção e pelo orçamento! Hoje não cabe no nosso orçamento, mas guardei seu contato. Se aparecer alguma promoção ou data vaga com valor menor, me avisa? E se eu conhecer alguém procurando, indico você.",
  },
];

// Checklist focado em economia, por fase.
const task = (id, phase, text) => ({ id, phase, text });

export const CHECKLIST = [
  task("orcamento-teto", "Começo (12 a 6 meses antes)", "Definir o teto total do casamento e quanto dá para guardar por mês até a data"),
  task("lista-convidados", "Começo (12 a 6 meses antes)", "Fechar a lista de convidados enxuta: cada pessoa a mais mexe em comida, bebida e cadeira"),
  task("data-fora-pico", "Começo (12 a 6 meses antes)", "Considerar data fora do pico (sexta, domingo ou almoço) e comparar preços"),
  task("prioridades-casal", "Começo (12 a 6 meses antes)", "Escolher 2 ou 3 prioridades do casal e aceitar cortar o resto sem culpa"),
  task("simulador", "Começo (12 a 6 meses antes)", "Rodar o simulador de orçamento e anotar o teto de cada categoria"),
  task("tres-orcamentos", "Cotações (6 a 3 meses antes)", "Pedir pelo menos 3 orçamentos por categoria e registrar no comparador"),
  task("local-inclusoes", "Cotações (6 a 3 meses antes)", "Confirmar o que o local já inclui (mesas, cadeiras, som, cozinha) antes de alugar qualquer coisa"),
  task("comida-formato", "Cotações (6 a 3 meses antes)", "Testar formato econômico de comida (coquetel, feijoada, massas) e degustar antes de fechar"),
  task("roupa-segunda-mao", "Cotações (6 a 3 meses antes)", "Pesquisar vestido/terno de segunda mão, aluguel básico e costureira para ajuste"),
  task("foto-portfolio", "Cotações (6 a 3 meses antes)", "Ver trabalho completo de fotógrafos iniciantes e fechar só as horas essenciais, com contrato"),
  task("negociar-pix", "Cotações (6 a 3 meses antes)", "Negociar cada fechamento: Pix à vista, pacote menor ou item extra pelo mesmo valor"),
  task("contratos-escrito", "Cotações (6 a 3 meses antes)", "Deixar tudo por escrito: o que está incluído, valor total, prazos e regra de remarcação"),
  task("convite-digital", "Detalhes (3 a 1 mês antes)", "Enviar convite digital com confirmação por WhatsApp e controlar o RSVP de verdade"),
  task("decoracao-reaproveitar", "Detalhes (3 a 1 mês antes)", "Separar garrafas, tecidos e itens reaproveitáveis; encomendar flores da estação"),
  task("bebida-atacado", "Detalhes (3 a 1 mês antes)", "Comprar bebidas em atacadista e negociar consignação do que não abrir"),
  task("playlist-teste", "Detalhes (3 a 1 mês antes)", "Montar a playlist, alugar/testar a caixa de som e o microfone no local"),
  task("cartorio-prazos", "Detalhes (3 a 1 mês antes)", "Conferir documentos, prazos e taxas do cartório (validade da habilitação)"),
  task("aliancas-simples", "Detalhes (3 a 1 mês antes)", "Escolher alianças dentro do teto, sem parcelar além do que cabe no mês"),
  task("confirmar-fornecedores", "Última semana", "Reconfirmar horário, endereço e o que cada fornecedor leva no dia"),
  task("quantidades-finais", "Última semana", "Ajustar comida e bebida pelo número confirmado de convidados (sem sobra exagerada)"),
  task("reserva-intocada", "Última semana", "Manter a reserva para imprevistos intocada até o dia; nada de upgrade de última hora"),
  task("pagamentos-finais", "Última semana", "Separar os pagamentos finais e conferir os comprovantes dos sinais já pagos"),
  task("kit-emergencia", "Última semana", "Montar kit simples de emergência (agulha, fita, remédio, carregador) em vez de comprar no dia"),
  task("sobra-destino", "Depois da festa", "Decidir o destino do que sobrou da reserva: guardar, quitar algo ou lua de mel simples"),
];

export const STYLES = [
  { id: "simples", label: "Simples e intimista" },
  { id: "rustico", label: "Rústico / sítio" },
  { id: "classico", label: "Clássico" },
  { id: "praia", label: "Praia / ar livre" },
  { id: "festa", label: "Festa animada" },
  { id: "ainda_nao_sei", label: "Ainda não sei" },
];
