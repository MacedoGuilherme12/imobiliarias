// Site do Rafa. Dados provisórios até o material chegar (marcados com TODO).
export default {
  id: 'rafa',
  urlPadrao: 'https://rafael-sa-corretor.vercel.app', // TODO: domínio final
  nome: 'Rafael Barros',
  primeiroNome: 'Rafael',
  monograma: 'RB',
  // Logo: monograma RB com casinha (petróleo, azul-marinho e dourado), vetorizado da arte que ele mandou em 15/12
  logo: { marca: 'rafael-rb-marca', completa: 'rafael-rb-completa' },
  slogan: '',
  // Cores da logo RB: petróleo, azul-marinho e dourado
  cores: { serra: '#0f4b51', 'serra-escura': '#113142', grafite: '#13222b', cobre: '#c6a462', 'cobre-claro': '#e2c88f', 'cobre-texto': '#7a5f2c', areia: '#f3f6f6', 'areia-2': '#e4ecec', papel: '#fbfcfc', linha: '#d3dfe0', suave: '#4d5f66' },
  creci: 'CRECI 71729-F',
  whatsapp: '5548991162397', // WhatsApp do contrato
  whatsappExibicao: '(48) 99116-2397',
  instagram: 'https://www.instagram.com/rafael.barros.corretor/',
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
    foto: 'rafael-perfil-2026-12.jpg',
    avatar: 'rafael-avatar-2026-12.jpg',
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
