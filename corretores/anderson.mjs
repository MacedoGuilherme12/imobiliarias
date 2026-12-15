// Dados do site do Anderson. Textos de bairro são rascunho: revisar com ele.
export default {
  id: 'anderson',
  urlPadrao: 'https://imobiliarias-omega.vercel.app',
  nome: 'Anderson Zanelatto',
  monograma: 'AZ',
  // Logo oficial (arte AZ prateada), em versão clara e escura com fundo transparente
  logo: { marca: 'anderson-marca', completa: 'anderson-completa' },
  slogan: 'Realizando sonhos, construindo histórias',
  // Petróleo e prata, como a marca que ele já usa
  cores: { serra: '#0d3b40', 'serra-escura': '#082a2e', cobre: '#b9c5c8', 'cobre-claro': '#dfe6e8', 'cobre-texto': '#2f6168', areia: '#f3f1ec', 'areia-2': '#e7e4dc', papel: '#fbfaf7', linha: '#d7d3c9', suave: '#4f5f61' },
  primeiroNome: 'Anderson',
  creci: 'CRECI 38199-F',
  whatsapp: '5548991731156',
  whatsappExibicao: '(48) 99173-1156',
  instagram: 'https://www.instagram.com/andersonvzanelatto/',
  endereco: 'Av. Hilza Terezinha Pagani, 222, sala 02',
  bairroCidade: 'Pagani, Palhoça (SC)',
  rua: 'Av. Hilza Terezinha Pagani, 222, sala 02',
  bairro: 'Pagani',
  cidade: 'Palhoça',
  uf: 'SC',
  cep: '',
  mapa: 'https://www.google.com/maps/search/?api=1&query=Av.+Hilza+Terezinha+Pagani,+222,+Palho%C3%A7a+SC',
  // Ilustrativos: trocar pelos dados reais do Google e marcar reputacaoConfirmada: true.
  reputacaoConfirmada: false,
  nota: '5,0',
  avaliacoes: 50,
  depoimentos: [
    'Respondia minhas mensagens em minutos, até no fim de semana. Isso fez diferença na hora de fechar.',
    'Conhece cada rua do Pagani e da Pedra Branca. Mostrou o que valia a pena e também o que não valia.',
    'Tudo explicado com calma, documentação conferida e nenhuma surpresa na assinatura. Me senti seguro do início ao fim.',
  ],
  home: {
    titulo: 'Anderson Zanelatto, corretor de imóveis em Palhoça',
    descricao: 'Imóveis em Palhoça: apartamentos no Pagani e na Pedra Branca, casas em condomínio e sítios de alto padrão. Fale direto com o corretor no WhatsApp.',
    h1: 'Seu próximo endereço em Palhoça, entre o Pagani e a serra.',
    intro: 'Sou o Anderson, corretor em Palhoça. Trabalho com apartamentos na planta e prontos no Pagani e na Pedra Branca, casas em condomínio em Santo Amaro, sítios de alto padrão e imóveis pelo Minha Casa, Minha Vida.',
    heroFoto: 'casa-piscina.jpg',
    heroAlt: 'Casa com piscina e vista para o céu do fim de tarde',
  },
  sobre: {
    foto: 'anderson-perfil.jpg',
    alt: 'Anderson Zanelatto no escritório',
    titulo: 'Prazer, eu sou o Anderson',
    paragrafos: [
      'Trabalho em Palhoça e região, e é aqui que eu conheço cada detalhe: qual prédio do Pagani tem a melhor planta, qual lado da Pedra Branca pega o sol da manhã, quanto tempo leva de Santo Amaro até a BR-101 no horário de pico.',
      'Respondo rápido, explico cada etapa da compra e só indico o que eu compraria no seu lugar. Do primeiro contato à entrega das chaves, você fala direto comigo.',
    ],
  },
  // Página principal de SEO local
  cidadeFoco: {
    nome: 'Palhoça',
    slug: 'imoveis-em-palhoca',
    titulo: 'Imóveis à venda em Palhoça (SC)',
    paragrafos: [
      'Palhoça cresceu rápido nos últimos anos e hoje tem opção para cada momento: apartamento perto do comércio no Pagani, bairro planejado na Pedra Branca, casa com quintal ou terreno para construir.',
      'Aqui estão os imóveis que eu tenho à venda na cidade. Se não encontrar o que procura, me chame no WhatsApp: eu busco para você, inclusive imóveis que ainda não foram anunciados.',
    ],
  },
  // Bairros e regiões com página própria (só é gerada se houver imóvel nela)
  regioes: [
    { nome: 'Pagani', slug: 'pagani', cidade: 'Palhoça', linha: 'Lançamentos e prontos, perto de tudo',
      paragrafos: ['O Pagani é um dos bairros mais procurados de Palhoça: tem comércio, escolas e serviços perto, e acesso rápido à BR-101 para quem trabalha em São José ou Florianópolis.', 'Tenho opções na planta e prontas para morar, de dois e três quartos.'] },
    { nome: 'Pedra Branca', slug: 'pedra-branca', cidade: 'Palhoça', linha: 'Bairro planejado, dá para viver a pé',
      paragrafos: ['A Pedra Branca é um bairro planejado de Palhoça, com calçadas largas, praças e comércio de rua. Dá para resolver muita coisa a pé.', 'É uma boa escolha para famílias e para quem quer apartamento com vista para a serra.'] },
    { nome: 'Jardim Eldorado', slug: 'jardim-eldorado', cidade: 'Palhoça', linha: 'Prédios novos perto da BR-101',
      paragrafos: ['O Jardim Eldorado fica colado à BR-101 e ao Pagani, com prédios novos, comércio de bairro e acesso rápido a São José e Florianópolis.', 'Tenho apartamentos de dois e três quartos com suíte e sacada com churrasqueira.'] },
    { nome: 'Centro', slug: 'centro', cidade: 'Palhoça', linha: 'Casas e salas perto de tudo',
      paragrafos: ['O Centro de Palhoça reúne comércio, bancos, escolas e serviços públicos. É bom para morar perto de tudo e para quem procura sala comercial.', 'Tenho casa ampla e sala comercial na região.'] },
    { nome: 'Madri', slug: 'madri', cidade: 'Palhoça', linha: 'Casas com quintal em bairro tranquilo',
      paragrafos: ['O Madri é um bairro residencial de Palhoça, com ruas calmas e casas com quintal, perto do Centro e da BR-101.', 'Tenho casas prontas para morar, inclusive com piscina.'] },
    { nome: 'Quinta dos Guimarães', slug: 'quinta-dos-guimaraes', cidade: 'Santo Amaro da Imperatriz', linha: 'Casas em condomínio em Santo Amaro',
      paragrafos: ['Casas em condomínio fechado em Santo Amaro da Imperatriz, para quem quer espaço, segurança e a serra por perto, a poucos minutos de Palhoça.'] },
    { nome: 'Sítios', slug: 'sitios', tipo: 'Sítio', cidade: '', linha: 'Alto padrão entre a mata e o rio',
      paragrafos: ['Sítios e chácaras de alto padrão na região de Palhoça e Santo Amaro da Imperatriz, com mata nativa, água e acesso asfaltado.'] },
  ],
  // Valores iniciais do simulador (contrato, item 5). A SistemFlow atualiza a taxa aqui
  // quando os bancos mudarem; o visitante ajusta tudo na página.
  simulador: { entrada: 20, prazo: 30, juros: 11 },
  // Rastreamento (contrato, item 10): IDs das contas do cliente. Também dá para usar as
  // variáveis GTM_ID, GA4_ID e META_PIXEL_ID na Vercel. Vazio = nada é carregado.
  rastreamento: { gtm: '', ga4: '', metaPixel: '' },
  // Páginas de seleção pela faixa de valor: Minha Casa, Minha Vida (até R$ 600 mil, pedido de 15/12/2026)
  // e alto padrão (acima de R$ 700 mil). Entram sozinhos pelo valor cadastrado.
  bonus: [{
    slug: 'minha-casa-minha-vida',
    campo: 'mcmv',
    porValor: true,
    // Teto do Minha Casa, Minha Vida (faixa 4: R$ 600 mil, aprovado pelo Conselho do FGTS em 24/03/2026).
    // Terrenos e salas comerciais não entram no programa.
    valorMaximo: 600000,
    excluirTipos: ['Terreno', 'Sala comercial'],
    rotuloPainel: 'Minha Casa, Minha Vida (até R$ 600 mil)',
    chamada: 'Ver imóveis do Minha Casa, Minha Vida',
    menu: 'Minha Casa, Minha Vida',
    titulo: 'Minha Casa, Minha Vida em Palhoça e região',
    h1: 'Minha Casa, Minha Vida em Palhoça e região',
    nomeLocal: 'para o Minha Casa, Minha Vida em Palhoça e região',
    paragrafos: [
      'O Minha Casa, Minha Vida é o programa do governo federal que ajuda famílias a comprar a casa própria com juros menores e, conforme a renda, com subsídio. Aqui estão os imóveis no valor que o programa aceita.',
      'Eu te ajudo a ver em qual faixa você se encaixa, simular a parcela e reunir a documentação para o banco. As faixas de renda e as condições são definidas pelo governo e pela Caixa e podem mudar.',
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
