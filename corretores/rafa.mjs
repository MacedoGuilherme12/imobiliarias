// Site do Rafa. Dados provisórios até o material chegar (marcados com TODO).
export default {
  id: 'rafa',
  urlPadrao: 'https://rafael-sa-corretor.vercel.app', // TODO: domínio final
  nome: 'Rafael Barros',
  primeiroNome: 'Rafael',
  monograma: 'RB',
  // Logo: selo R (verde e dourado) que ele criou, redesenhado em vetor
  logo: { marca: 'rafael-marca', completa: 'rafael-completa' },
  slogan: '',
  // Grafite e bronze, para não confundir com o Anderson
  // Verde e dourado do selo
  cores: { serra: '#14532d', 'serra-escura': '#0c3a1d', cobre: '#c9a043', 'cobre-claro': '#e6c878', 'cobre-texto': '#7a5a1e', areia: '#f5f1e6', 'areia-2': '#ebe4d2', papel: '#fcfaf3', linha: '#ddd5c0', suave: '#566052' },
  creci: 'CRECI 71729-F',
  whatsapp: '5548991162397', // WhatsApp do contrato
  whatsappExibicao: '(48) 99116-2397',
  instagram: '',
  endereco: 'Palhoça (SC)',
  bairroCidade: 'Palhoça (SC)',
  rua: '',
  bairro: '',
  cidade: 'Palhoça',
  uf: 'SC',
  cep: '',
  mapa: 'https://www.google.com/maps/search/?api=1&query=Palho%C3%A7a+SC',
  nota: '',
  avaliacoes: 0,
  depoimentos: [],
  // Nota e depoimentos só aparecem no site final com reputacaoConfirmada: true.
  reputacaoConfirmada: false,
  home: {
    titulo: 'Rafael Barros, corretor de imóveis em Palhoça',
    descricao: 'Imóveis à venda em Palhoça e região. Fale direto com o corretor no WhatsApp.',
    h1: 'Imóveis em Palhoça, com atendimento de perto.',
    intro: 'Sou o Rafael, corretor em Palhoça. Me conte o que você procura e eu te mostro as melhores opções da região.',
    heroFoto: 'apto-living-vista.jpg',
    heroAlt: 'Sala de apartamento com vista',
  },
  sobre: {
    foto: 'rafael-perfil.jpg',
    alt: 'Rafael Barros, corretor de imóveis em Palhoça',
    titulo: 'Prazer, eu sou o Rafael',
    // Rascunho: revisar com ele
    paragrafos: [
      'Sou corretor em Palhoça e trabalho com imóveis para morar e para investir na cidade e na região. Meu trabalho é entender o que você precisa e mostrar só o que faz sentido para você.',
      'Cuido de cada etapa com você, da primeira visita à assinatura, com transparência na negociação e atenção à documentação. Você fala direto comigo, sem intermediários.',
    ],
  },
  cidadeFoco: {
    nome: 'Palhoça',
    slug: 'imoveis-em-palhoca',
    titulo: 'Imóveis à venda em Palhoça (SC)',
    paragrafos: ['Os imóveis que eu tenho à venda em Palhoça. Se não encontrar o que procura, me chame no WhatsApp que eu busco para você.'],
  },
  regioes: [],
  // Valores iniciais do simulador (contrato, item 5). A SistemFlow atualiza a taxa aqui
  // quando os bancos mudarem; o visitante ajusta tudo na página.
  simulador: { entrada: 20, prazo: 30, juros: 11 },
  // Rastreamento (contrato, item 10): IDs das contas do cliente. Também dá para usar as
  // variáveis GTM_ID, GA4_ID e META_PIXEL_ID na Vercel. Vazio = nada é carregado.
  rastreamento: { gtm: '', ga4: '', metaPixel: '' },
  // Páginas de seleção pela faixa de valor (pedido do Anderson em 14/12/2026): até R$ 700 mil
  // numa página e acima de R$ 700 mil em alto padrão. Entram sozinhos pelo valor cadastrado.
  bonus: [{
    slug: 'imoveis-ate-700-mil',
    campo: 'ate700',
    porValor: true,
    valorMaximo: 700000,
    rotuloPainel: 'Imóveis de até R$ 700 mil',
    chamada: 'Ver imóveis até R$ 700 mil',
    menu: 'Até R$ 700 mil',
    titulo: 'Imóveis até R$ 700 mil em Palhoça e região',
    h1: 'Imóveis até R$ 700 mil em Palhoça e região',
    nomeLocal: 'até R$ 700 mil em Palhoça e região',
    paragrafos: [
      'Apartamentos, casas, salas e terrenos de até R$ 700 mil em Palhoça e nos bairros vizinhos, para o primeiro imóvel, para investir ou para trocar de endereço.',
      'Muitos aceitam financiamento, e alguns se encaixam no Minha Casa, Minha Vida. Eu te ajudo a simular a parcela e a reunir a documentação para o banco.',
    ],
  }, {
    slug: 'imoveis-alto-padrao',
    campo: 'altoPadrao',
    porValor: true,
    valorMinimo: 700000,
    rotuloPainel: 'Imóveis acima de R$ 700 mil',
    chamada: 'Ver imóveis de alto padrão',
    menu: 'Alto padrão',
    titulo: 'Imóveis de alto padrão em Palhoça e região',
    h1: 'Imóveis de alto padrão em Palhoça e região',
    nomeLocal: 'de alto padrão em Palhoça e região',
    paragrafos: [
      'Casas em condomínio, apartamentos com vista, coberturas e terrenos amplos acima de R$ 700 mil em Palhoça e nos bairros vizinhos.',
      'Cuido de cada visita e da negociação com discrição. Se o imóvel que você procura ainda não está anunciado, me conte que eu busco para você.',
    ],
  }],
};
