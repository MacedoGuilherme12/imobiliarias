// Build estático: lê data/imoveis.json e gera dist/ com a home,
// uma página por imóvel, fotos em WebP e imagens de prévia (og:image).
import { readFile, writeFile, mkdir, rm, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import sharp from 'sharp';
import { BASE_URL, INDEXAR, CORRETOR } from './site.config.mjs';
import { lerImoveis, importarSemente } from './lib/dados.mjs';

const RAIZ = path.dirname(new URL(import.meta.url).pathname);
const DIST = path.join(RAIZ, 'dist');
const FOTOS = path.join(RAIZ, 'fotos');
const LARGURAS = [480, 960, 1600];
const HERO = CORRETOR.home.heroFoto;
const FOTO_SOBRE = CORRETOR.sobre.foto;
// Recorte do rosto para o cartão pequeno do topo (opcional; sem ele usa a foto do Sobre).
const FOTO_AVATAR = CORRETOR.sobre.avatar || FOTO_SOBRE;
// Nota e depoimentos do rascunho são ilustrativos: no site final só aparecem com reputacaoConfirmada: true.
const REPUTACAO_OK = !INDEXAR || CORRETOR.reputacaoConfirmada === true;
const DEPOIMENTOS = REPUTACAO_OK ? CORRETOR.depoimentos || [] : [];
const NOME = CORRETOR.nome;
const PRIMEIRO = CORRETOR.primeiroNome;

const importada = await importarSemente(CORRETOR.id);
if (importada) console.log('Semente importada para o Blob (lista anterior guardada em backup).');
// Logo depois de gravar, o Blob ainda pode devolver a lista antiga: usa a lista recém-importada.
const dados = importada ? { imoveis: importada, etag: null, origem: 'blob' } : await lerImoveis(CORRETOR.id);
// Rascunho sem imóveis cadastrados: mostra os imóveis de exemplo para dar para ver o layout.
if (!INDEXAR && !dados.imoveis.length && CORRETOR.id !== 'anderson') {
  dados.imoveis = JSON.parse(await readFile(path.join(path.dirname(new URL(import.meta.url).pathname), 'data', 'anderson.json'), 'utf8'));
  dados.origem = 'exemplo';
}
// Só entram no site os imóveis ativos; o destaque principal vem primeiro, depois os outros destaques.
const peso = (i) => (i.principal ? 2 : 0) + (i.destaque ? 1 : 0);
const imoveis = dados.imoveis.filter((i) => (i.status || 'ativo') === 'ativo')
  .sort((a, b) => peso(b) - peso(a));
const regioesComImoveis = (CORRETOR.regioes || []).map((r) => ({ ...r, imoveis: imoveis.filter((i) => noLocal(i, r)) })).filter((r) => r.imoveis.length);
function noLocal(i, r) { return (!r.tipo || i.tipo === r.tipo) && (r.tipo ? true : i.bairro === r.nome); }
const ENDERECO = [CORRETOR.endereco, CORRETOR.bairroCidade].filter((x, i, a) => x && a.indexOf(x) === i).join(', ');
const urlRegiao = (r) => `/imoveis/${r.slug}/`;
const urlCidade = () => `/${CORRETOR.cidadeFoco.slug}/`;
const LAYOUT = ['1', '2', '3'].includes(process.env.LAYOUT) ? process.env.LAYOUT : '1';
const LAYOUTS = { 1: 'Clássico', 2: 'Moderno', 3: 'Editorial' };
// No rascunho entram os três layouts (o CSS mostra só o ativo); no site final, só o escolhido.
const ATIVOS = INDEXAR ? [LAYOUT] : ['1', '2', '3'];
const v = (ns, html) => { const lista = String(ns).split(''); return lista.some((n) => ATIVOS.includes(n)) ? `<div class="v ${lista.map((n) => 'v' + n).join(' ')}">${html}</div>` : ''; };
const FONTES = {
  1: 'family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Jost:wght@300..600',
  2: 'family=Plus+Jakarta+Sans:wght@400..800',
  3: 'family=Archivo:wdth,wght@100..125,500..800&family=Manrope:wght@300..700',
};
// Monograma da marca (mesmo desenho das opções de logo), em currentColor.
const MONOGRAMAS = {
  AZ: '<path d="M14 96 L56 8 L98 96"/><path d="M56 8 L132 8 L62 96 L138 96" stroke-width="3.3"/>',
  RB: '<path d="M18 96 L18 8 L62 8 Q86 8 86 30 Q86 52 62 52 L18 52 M50 52 L92 96"/><path d="M100 8 L100 96 L126 96 Q146 96 146 74 Q146 52 124 52 L100 52 M100 8 L122 8 Q140 8 140 29 Q140 50 120 52" stroke-width="3.3"/>',
  RS: '<path d="M18 96 L18 8 L62 8 Q86 8 86 30 Q86 52 62 52 L18 52 M50 52 L92 96"/><path d="M138 16 Q130 8 112 8 Q92 8 92 28 Q92 46 114 50 Q138 54 138 74 Q138 96 112 96 Q94 96 86 86" stroke-width="3.3"/>',
};
const LOGO = CORRETOR.logo;
const logoImg = (tipo, cls, alt = '') => ['clara', 'escura'].map((v) => `<img class="${cls} ${cls}--${v}" src="/marca/${LOGO[tipo]}-${v}.png" alt="${v === 'clara' ? esc(alt) : ''}"${v === 'clara' ? '' : ' aria-hidden="true"'} decoding="async">`).join('');
const simbolo = () => LOGO ? logoImg('marca', 'marca__logo') : (MONOGRAMAS[CORRETOR.monograma] ? `<svg class="marca__simbolo" viewBox="0 0 152 104" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="square">${MONOGRAMAS[CORRETOR.monograma]}</g></svg>` : '');
// No painel só entram as cores escuras da marca (barra e botões); o resto segue o padrão do painel.
const coresPainel = ['serra', 'serra-escura'].filter((k) => CORRETOR.cores?.[k]).length ? `<style>:root{${['serra', 'serra-escura'].filter((k) => CORRETOR.cores?.[k]).map((k) => `--${k}:${CORRETOR.cores[k]}`).join(';')}}</style>` : '';
const coresCss = Object.entries(CORRETOR.cores || {}).map(([k, v]) => `--${k}:${v}`).join(';');
const naCidade = imoveis.filter((i) => i.cidade === CORRETOR.cidadeFoco.nome);

// Página bônus do contrato (alto padrão no Anderson, Minha Casa, Minha Vida no Rafa):
// entram os imóveis marcados no painel e, se o corretor tiver valorMinimo, os acima dele.
// Aceita uma página (objeto) ou várias (lista), cada uma separada, com o seu campo no painel.
const BONUS = [].concat(CORRETOR.bonus || []);
// porValor: a página é montada só pela faixa de valor (acima de valorMinimo e até valorMaximo),
// sem marcação no painel. Sem porValor, vale a marcação ou o valorMinimo.
const naFaixa = (b, v) => v > 0 && (!b.valorMinimo || v > b.valorMinimo) && (!b.valorMaximo || v <= b.valorMaximo);
const noBonus = (b, i) => !(b.excluirTipos || []).includes(i.tipo) && (b.porValor ? naFaixa(b, i.valor || 0) : Boolean(i[b.campo]) || Boolean(b.valorMinimo && i.valor >= b.valorMinimo));
const listaBonus = (b) => imoveis.filter((i) => noBonus(b, i));
const urlBonus = (b) => `/${b.slug}/`;
const URL_PRIVACIDADE = '/politica-de-privacidade/';

// Rastreamento (GTM, GA4, Meta Pixel), só com consentimento. IDs das contas do cliente,
// pela Vercel (GTM_ID, GA4_ID, META_PIXEL_ID) ou no arquivo do corretor.
const idValido = (nome, valor, re) => {
  if (!valor) return '';
  if (re.test(valor)) return valor;
  console.warn(`${nome} ignorado: formato inválido (${valor})`);
  return '';
};
const RASTREIO = {
  gtm: idValido('GTM_ID', process.env.GTM_ID || CORRETOR.rastreamento?.gtm, /^GTM-[A-Z0-9]{4,12}$/),
  ga4: idValido('GA4_ID', process.env.GA4_ID || CORRETOR.rastreamento?.ga4, /^G-[A-Z0-9]{4,15}$/),
  metaPixel: idValido('META_PIXEL_ID', process.env.META_PIXEL_ID || CORRETOR.rastreamento?.metaPixel, /^\d{6,20}$/),
};
const TEM_RASTREIO = Boolean(RASTREIO.gtm || RASTREIO.ga4 || RASTREIO.metaPixel);
// O aviso de cookies aparece quando há rastreamento; no rascunho aparece sempre, para revisão.
const MOSTRAR_COOKIES = TEM_RASTREIO || !INDEXAR;
const usaEstatistica = Boolean(RASTREIO.gtm || RASTREIO.ga4) || !INDEXAR;
const usaMarketing = Boolean(RASTREIO.gtm || RASTREIO.metaPixel) || !INDEXAR;

// Valores iniciais do simulador (a taxa fica no arquivo do corretor).
const SIM = { entrada: 20, prazo: 30, juros: 11, ...(CORRETOR.simulador || {}) };

// ---------- utilidades ----------

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const abs = (p) => BASE_URL.replace(/\/$/, '') + p;
const brl = (n) => 'R$ ' + Math.round(n).toLocaleString('pt-BR');
const area = (m2) => (m2 >= 10000 ? (m2 / 10000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' ha' : m2.toLocaleString('pt-BR') + ' m²');
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const base = (arquivo) => arquivo.replace(/\.[^.]+$/, '');
const urlImovel = (im) => `/imovel/${im.slug}/`;
const wa = (msg) => `https://wa.me/${CORRETOR.whatsapp}?text=${encodeURIComponent(msg)}`;

// ---------- imagens ----------

const metaFotos = {};

const ehUrl = (f) => /^https:\/\//.test(f);
const nomeBase = (f) => (ehUrl(f) ? 'f-' + createHash('sha1').update(f).digest('hex').slice(0, 12) : base(f));
const buffers = {};

async function lerFoto(arquivo) {
  if (!arquivo) return null;
  if (arquivo in buffers) return buffers[arquivo];
  if (ehUrl(arquivo)) {
    try {
      const r = await fetch(arquivo);
      buffers[arquivo] = r.ok ? Buffer.from(await r.arrayBuffer()) : null;
    } catch { buffers[arquivo] = null; }
  } else {
    const origem = path.join(FOTOS, arquivo);
    buffers[arquivo] = existsSync(origem) ? await readFile(origem) : null;
  }
  return buffers[arquivo];
}

async function processarFoto(arquivo) {
  if (metaFotos[arquivo]) return metaFotos[arquivo];
  const origem = await lerFoto(arquivo);
  if (!origem) return (metaFotos[arquivo] = null);
  const { width: larguraOriginal } = await sharp(origem).rotate().metadata();
  const larguras = LARGURAS.filter((w) => w <= larguraOriginal);
  if (!larguras.length || larguras.at(-1) < Math.min(larguraOriginal, 1600)) larguras.push(Math.min(larguraOriginal, 1600));
  const variantes = [];
  for (const w of larguras) {
    const nome = `${nomeBase(arquivo)}-${w}.webp`;
    const destino = path.join(DIST, 'img', nome);
    const info = await sharp(origem).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 74, effort: 5 }).toFile(destino);
    variantes.push({ w: info.width, h: info.height, src: `/img/${nome}` });
  }
  return (metaFotos[arquivo] = variantes);
}

async function imagemOg(arquivo, nome) {
  const destino = path.join(DIST, 'og', `${nome}.jpg`);
  await sharp(await lerFoto(arquivo)).rotate().resize(1200, 630, { fit: 'cover', position: 'attention' }).jpeg({ quality: 78, mozjpeg: true }).toFile(destino);
  return `/og/${nome}.jpg`;
}

function img(arquivo, { alt, sizes = '100vw', eager = false, cls = '' }) {
  const v = metaFotos[arquivo];
  if (!v) return `<div class="foto-vazia ${cls}" role="img" aria-label="Espaço reservado para foto"><span>Foto em breve</span></div>`;
  const media = v.find((x) => x.w >= 960) || v.at(-1);
  const srcset = v.map((x) => `${x.src} ${x.w}w`).join(', ');
  const carregamento = eager ? 'fetchpriority="high"' : 'loading="lazy"';
  return `<img class="${cls}" src="${media.src}" srcset="${srcset}" sizes="${sizes}" width="${media.w}" height="${media.h}" alt="${esc(alt)}" decoding="async" ${carregamento}>`;
}

// ---------- pedaços de HTML ----------

const ICONES = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
<symbol id="i-cama" viewBox="0 0 24 24"><path d="M3 19v-8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8M3 15h18M6 9V6.5A1.5 1.5 0 0 1 7.5 5h9A1.5 1.5 0 0 1 18 6.5V9"/></symbol>
<symbol id="i-carro" viewBox="0 0 24 24"><path d="M4 16v-4l2.2-5h11.6L20 12v4H4zM4 12h16M6 16v2.5M18 16v2.5"/><circle cx="8" cy="14" r=".6"/><circle cx="16" cy="14" r=".6"/></symbol>
<symbol id="i-area" viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></symbol>
<symbol id="i-banho" viewBox="0 0 24 24"><path d="M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5v-2zM6 12V6a2 2 0 0 1 4 0M7 19l-1 2M17 19l1 2"/></symbol>
<symbol id="i-suite" viewBox="0 0 24 24"><path d="M6 21V4h12v17M4 21h16M14.5 12.5h.01"/></symbol>
<symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></symbol>
<symbol id="i-casa" viewBox="0 0 24 24"><path d="M3 11l9-7 9 7M5 9.5V20h14V9.5M10 20v-6h4v6"/></symbol>
<symbol id="i-anterior" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></symbol>
<symbol id="i-proximo" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></symbol>
<symbol id="i-estrela" viewBox="0 0 24 24"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></symbol>
<symbol id="i-whats" viewBox="0 0 24 24"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.8 14.13c-.24.69-1.42 1.32-1.96 1.37-.5.05-1.13.07-1.83-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.17-4.94-4.36-.14-.19-1.18-1.57-1.18-3s.75-2.13 1.02-2.42c.26-.29.58-.36.77-.36h.55c.18 0 .42-.07.65.5.24.58.82 2 .89 2.15.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.5-.14.14-.29.3-.13.59.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.42.29.14.46.12.62-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.65-.14.26.1 1.69.8 1.98.94.29.14.48.22.55.34.07.12.07.69-.17 1.36z"/></symbol>
</svg>`;

const estrelas = (cls = '') => `<span class="estrelas ${cls}" aria-hidden="true">${'<svg><use href="#i-estrela"/></svg>'.repeat(5)}</span>`;

// Contorno da serra que separa a foto de abertura do conteúdo.
const SERRA_PATH = 'M0 120 L0 92 L70 84 L130 66 L190 74 L260 44 L310 54 L380 24 L430 34 L480 16 L540 46 L600 40 L670 70 L740 58 L810 78 L880 52 L940 60 L1010 30 L1070 38 L1130 66 L1210 58 L1290 80 L1360 72 L1440 86 L1440 120 Z';
const serra = (cls) => `<svg class="serra ${cls}" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path class="serra__massa" d="${SERRA_PATH}"/><path class="serra__linha" d="${SERRA_PATH.replace(/ L1440 120 Z$/, '').replace(/^M0 120 L/, 'M')}"/></svg>`;

const selo = () => `<a class="selo-nota" href="/#sobre" aria-label="Nota ${CORRETOR.nota} no Google, ${CORRETOR.avaliacoes} avaliações. Ver depoimentos">
  <span class="selo-nota__numero">${CORRETOR.nota}</span>${estrelas()}<span class="selo-nota__texto">${CORRETOR.avaliacoes} avaliações no Google</span></a>`;

// O contador da Vercel (Web Analytics) não usa cookies, por isso carrega sem depender do aviso.
function head({ titulo, descricao, caminho, ogImagem, ogAlt, css, jsonld = null }) {
  return `<!doctype html>
<html lang="pt-BR" data-layout="${LAYOUT}">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)}</script>
<script defer src="/_vercel/insights/script.js"></script>
${MOSTRAR_COOKIES ? `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500});window.RASTREIO=${JSON.stringify(RASTREIO)};</script>\n` : ''}${INDEXAR ? '' : `<script>try{var l=new URLSearchParams(location.search).get('layout')||localStorage.getItem('layout');if(/^[123]$/.test(l)){document.documentElement.dataset.layout=l;localStorage.setItem('layout',l)}}catch(e){}</script>`}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descricao)}">
${INDEXAR ? '' : '<meta name="robots" content="noindex">\n'}<link rel="canonical" href="${abs(caminho)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="${esc(NOME)}">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descricao)}">
<meta property="og:url" content="${abs(caminho)}">
<meta property="og:image" content="${abs(ogImagem)}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(ogAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${CORRETOR.cores?.serra || '#1F3B34'}">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" href="/icone-192.png" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${ATIVOS.map((n) => FONTES[n]).join('&')}&display=swap">
<link rel="stylesheet" href="${css}">
${coresCss ? `<style>:root{${coresCss}}</style>` : ''}
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>\n` : ''}</head>`;
}

const faixa = () => (INDEXAR ? '' : `<div class="faixa"><span>Rascunho: imóveis e valores ilustrativos.</span> <span class="faixa__layouts">Ver layout: ${Object.entries(LAYOUTS).map(([n, nome]) => `<a href="?layout=${n}" data-layout-link="${n}">${n}. ${nome}</a>`).join(' ')}</span></div>`);

function topo({ prefixo = '' } = {}) {
  return `<header class="topo">
  <div class="wrap topo__inner">
    <a class="marca" href="/">${simbolo()}<span class="marca__textos"><span class="marca__nome">${esc(NOME)}</span><span class="marca__creci"><span class="so-largo">Corretor de imóveis, </span>${CORRETOR.creci}</span></span></a>
    <nav class="topo__nav" aria-label="Principal">
      <a class="topo__link" href="${prefixo}#imoveis">Imóveis</a>${BONUS.map((b) => `<a class="topo__link topo__link--bonus" href="${urlBonus(b)}">${esc(b.menu)}</a>`).join('')}<a class="topo__link topo__link--extra" href="${prefixo}#simular">Simular</a><a class="topo__link topo__link--extra" href="${prefixo}#sobre">Sobre</a>
      <a class="topo__link topo__link--destaque" href="${prefixo}#contato">Fale comigo</a>
    </nav>
  </div>
  ${BONUS.length ? `<nav class="wrap topo__atalhos" aria-label="Seleções">${BONUS.map((b) => `<a href="${urlBonus(b)}">${esc(b.menu)}<span aria-hidden="true">→</span></a>`).join('')}</nav>` : ''}
</header>`;
}

function rodape() {
  const prefixo = '/';
  const locais = regioesComImoveis.slice(0, 6);
  return `<footer class="rodape">
  ${v(3, `<div class="wrap"><p class="rodape__gigante" aria-hidden="true">${esc(NOME)}</p></div>`)}
  <div class="wrap rodape__inner">
    <div class="rodape__marca">
      ${LOGO ? `<p class="rodape__logo">${logoImg('completa', 'rodape__logo-img', `Logo ${NOME}, corretor de imóveis, ${CORRETOR.creci}`)}</p>` : `<p class="rodape__nome">${esc(NOME)}</p>`}
      <p>Corretor de imóveis em ${esc(CORRETOR.cidadeFoco.nome)}. Atendimento direto comigo, da primeira visita à assinatura.</p>
    </div>
    <nav class="rodape__col" aria-label="Rodapé">
      <h2 class="rodape__titulo">Site</h2>
      <ul><li><a href="${prefixo}#imoveis">Imóveis à venda</a></li><li><a href="${prefixo}#simular">Simular parcela</a></li><li><a href="${prefixo}#sobre">Sobre mim</a></li><li><a href="${prefixo}#contato">Contato</a></li>${BONUS.map((b) => `<li><a href="${urlBonus(b)}">${esc(b.menu)}</a></li>`).join('')}</ul>
    </nav>
    <div class="rodape__col">
      <h2 class="rodape__titulo">Onde atendo</h2>
      <ul>${naCidade.length ? `<li><a href="${urlCidade()}">Imóveis em ${esc(CORRETOR.cidadeFoco.nome)}</a></li>` : ''}${locais.map((r) => `<li><a href="${urlRegiao(r)}">${esc(r.nome)}</a></li>`).join('')}</ul>
    </div>
    <div class="rodape__col">
      <h2 class="rodape__titulo">Contato</h2>
      <ul>
        <li><a href="${wa(`Olá, ${PRIMEIRO}! Vim pelo seu site.`)}" target="_blank" rel="noopener">WhatsApp ${CORRETOR.whatsappExibicao}</a></li>
        ${CORRETOR.instagram ? `<li><a href="${esc(CORRETOR.instagram)}" target="_blank" rel="noopener">Instagram</a></li>` : ''}
        <li><span>${ENDERECO}</span></li>
      </ul>
    </div>
  </div>
  <div class="wrap rodape__base">
    <p>© ${new Date().getFullYear()} ${esc(NOME)}. ${CORRETOR.creci}.</p>
    <p class="rodape__legal"><a href="${URL_PRIVACIDADE}">Política de privacidade</a>${MOSTRAR_COOKIES ? '<button type="button" class="rodape__cookies" data-cookies-abrir>Gerenciar cookies</button>' : ''}</p>
    ${INDEXAR ? '' : '<p class="rodape__aviso">Site em rascunho. Imóveis e valores ilustrativos.</p>'}
  </div>
</footer>`;
}

const flutuante = (msg) => `<a class="whats-flutuante" href="${wa(msg)}" target="_blank" rel="noopener" aria-label="Conversar com ${esc(PRIMEIRO)} no WhatsApp"><svg aria-hidden="true"><use href="#i-whats"/></svg></a>`;

function specs(im, completo = false) {
  const itens = [
    im.quartos ? ['i-cama', plural(im.quartos, 'quarto', 'quartos')] : null,
    im.vagas ? ['i-carro', plural(im.vagas, 'vaga', 'vagas')] : null,
    im.area ? ['i-area', area(im.area)] : null,
  ].filter(Boolean); // terreno e sala não mostram "0 quartos"
  if (!itens.length) return '';
  return `<ul class="specs${completo ? ' specs--grande' : ''}">${itens.map(([i, t]) => `<li><svg aria-hidden="true"><use href="#${i}"/></svg>${t}</li>`).join('')}</ul>`;
}

function card(im, { eager = false } = {}) {
  return `<article class="card${im.destaque ? ' card--destaque' : ''}" data-revelar data-tipo="${esc(im.tipo)}" data-bairro="${esc(im.bairro)}" data-valor="${im.valor}">
  <a class="card__link" href="${urlImovel(im)}">
    <div class="card__foto">
      ${img(im.fotos[0], { alt: im.titulo, sizes: '(min-width: 1080px) 340px, (min-width: 680px) 50vw, 100vw', eager })}
      ${im.selo ? `<span class="tag">${esc(im.selo)}</span>` : ''}
      ${im.destaque ? '<span class="card__destaque"><svg aria-hidden="true"><use href="#i-estrela"/></svg>Destaque</span>' : ''}
    </div>
    <div class="card__corpo">
      <p class="card__local"><svg aria-hidden="true"><use href="#i-pin"/></svg>${esc(im.bairro)}, ${esc(im.cidade)}</p>
      <h3 class="card__titulo">${esc(im.titulo)}</h3>
      <p class="card__valor">${brl(im.valor)}</p>
      ${specs(im)}
    </div>
  </a>
</article>`;
}

function simulador({ valor, imovel = '', link = '' }) {
  return `<section class="sim" id="simular" aria-labelledby="sim-titulo" data-sim data-imovel="${esc(imovel)}" data-link="${esc(link)}">
  <div class="wrap">
    <div class="sim__cabeca">
      <h2 id="sim-titulo">Simule a parcela</h2>
      <p>Mexa nos valores e veja na hora quanto fica por mês. Depois me mande a simulação, que eu confiro as condições com o banco.</p>
    </div>
    <div class="sim__grid">
      <form class="sim__controles" novalidate>
        <div class="campo">
          <label for="sim-valor">Valor do imóvel</label>
          <input id="sim-valor" name="valor" type="text" inputmode="numeric" autocomplete="off" value="${brl(valor)}" data-sim-valor>
        </div>
        <div class="campo campo--faixa">
          <div class="campo__linha"><label for="sim-entrada">Entrada</label><output for="sim-entrada" data-sim-out="entrada"></output></div>
          <input id="sim-entrada" type="range" min="5" max="80" step="1" value="${SIM.entrada}" data-sim-entrada>
        </div>
        <div class="campo campo--faixa">
          <div class="campo__linha"><label for="sim-prazo">Prazo</label><output for="sim-prazo" data-sim-out="prazo"></output></div>
          <input id="sim-prazo" type="range" min="5" max="35" step="1" value="${SIM.prazo}" data-sim-prazo>
        </div>
        <div class="campo campo--faixa">
          <div class="campo__linha"><label for="sim-juros">Juros ao ano</label><output for="sim-juros" data-sim-out="juros"></output></div>
          <input id="sim-juros" type="range" min="4" max="15" step="0.1" value="${SIM.juros}" data-sim-juros>
        </div>
      </form>
      <div class="sim__resultado" aria-live="polite">
        <p class="sim__rotulo">Primeira parcela (SAC)</p>
        <p class="sim__destaque" data-sim-r="sac1">-</p>
        <p class="sim__aviso" data-sim-aviso hidden>Com menos de 20% de entrada poucos bancos aprovam o financiamento. Me chame que eu vejo as opções com você.</p>
        <dl class="sim__lista">
          <div><dt>Parcela fixa (Price)</dt><dd data-sim-r="price">-</dd></div>
          <div><dt>Valor financiado</dt><dd data-sim-r="financiado">-</dd></div>
          <div><dt>Renda mínima sugerida</dt><dd data-sim-r="renda">-</dd></div>
          <div><dt>Última parcela (SAC)</dt><dd data-sim-r="sacN">-</dd></div>
        </dl>
        <button type="button" class="btn btn--whats" data-sim-enviar><svg aria-hidden="true"><use href="#i-whats"/></svg>Enviar simulação no WhatsApp</button>
        <p class="sim__nota">Os valores são estimativos e dependem da aprovação do banco. O cálculo não inclui seguros e taxas, e a renda mínima considera a parcela em até 30% da renda.</p>
      </div>
    </div>
  </div>
</section>`;
}

function reputacao({ titulo = 'O que dizem os clientes', id = 'reputacao' } = {}) {
  return `<div class="reputacao" id="${id}">
  <div class="reputacao__nota">
    <p class="reputacao__numero">${CORRETOR.nota}</p>
    <div>${estrelas('estrelas--grande')}<p class="reputacao__total">${CORRETOR.avaliacoes} avaliações no Google</p></div>
  </div>
  <h3 class="reputacao__titulo">${titulo}</h3>
  <ul class="depoimentos">
    ${DEPOIMENTOS.map((d) => `<li><figure><blockquote><p>${esc(d)}</p></blockquote><figcaption>Resumo de avaliação no Google</figcaption></figure></li>`).join('\n    ')}
  </ul>
</div>`;
}

// Aviso de cookies (LGPD): aceitar, recusar ou escolher por categoria. Nada de estatística
// ou marketing carrega antes da escolha (ver src/app.js).
function avisoCookies() {
  if (!MOSTRAR_COOKIES) return '';
  const usos = [usaEstatistica && 'de estatística, para entender as visitas', usaMarketing && 'de marketing, para medir anúncios'].filter(Boolean).join(', e ');
  return `<div class="cookies" data-cookies hidden role="region" aria-label="Aviso de cookies">
  <div class="cookies__caixa">
    <p class="cookies__titulo">Cookies neste site</p>
    <p class="cookies__texto">Uso cookies ${usos}. Eles só são ativados se você aceitar, e você pode mudar a escolha quando quiser. <a href="${URL_PRIVACIDADE}">Política de privacidade</a></p>
    <form class="cookies__opcoes" data-cookies-opcoes hidden>
      <label><input type="checkbox" checked disabled> Necessários <small>(sempre ativos: guardam esta escolha)</small></label>
      ${usaEstatistica ? '<label><input type="checkbox" name="estatistica"> Estatística <small>(Google Analytics)</small></label>' : ''}
      ${usaMarketing ? '<label><input type="checkbox" name="marketing"> Marketing <small>(Meta Pixel, do Instagram e Facebook)</small></label>' : ''}
    </form>
    <div class="cookies__acoes">
      <button type="button" class="btn btn--linha" data-cookies-acao="recusar">Recusar</button>
      <button type="button" class="btn btn--linha" data-cookies-acao="personalizar">Personalizar</button>
      <button type="button" class="btn btn--primario" data-cookies-acao="aceitar">Aceitar</button>
    </div>
  </div>
</div>`;
}

// Fim de toda página: aviso de cookies e o script do site.
const scriptTag = (js) => `${avisoCookies()}\n<script src="${js}" defer></script>`;

const temNota = REPUTACAO_OK && Boolean(CORRETOR.avaliacoes);

// ---------- dados estruturados (schema.org) ----------

function jsonldCorretor() {
  return {
    '@context': 'https://schema.org',
    '@type': 'RealEstateAgent',
    '@id': abs('/#corretor'),
    name: NOME,
    url: abs('/'),
    telephone: '+' + CORRETOR.whatsapp,
    image: FOTO_SOBRE && metaFotos[FOTO_SOBRE] ? abs(metaFotos[FOTO_SOBRE].at(-1).src) : undefined,
    description: CORRETOR.home.descricao,
    address: { '@type': 'PostalAddress', streetAddress: CORRETOR.rua || undefined, addressLocality: CORRETOR.cidade, addressRegion: CORRETOR.uf, postalCode: CORRETOR.cep || undefined, addressCountry: 'BR' },
    areaServed: [CORRETOR.cidade, ...new Set((CORRETOR.regioes || []).map((r) => r.cidade).filter(Boolean))].filter((v, i, a) => a.indexOf(v) === i).map((c) => ({ '@type': 'City', name: c })),
    sameAs: CORRETOR.instagram ? [CORRETOR.instagram] : undefined,
  };
}

function jsonldImovel(im, caminho) {
  return [{
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: im.titulo,
    url: abs(caminho),
    description: im.descricao,
    image: im.fotos.filter((f) => metaFotos[f]).slice(0, 6).map((f) => abs(metaFotos[f].at(-1).src)),
    offers: { '@type': 'Offer', price: im.valor, priceCurrency: 'BRL', availability: 'https://schema.org/InStock', seller: { '@id': abs('/#corretor') } },
    about: {
      '@type': im.tipo === 'Apartamento' ? 'Apartment' : 'House',
      numberOfRooms: im.quartos || undefined,
      numberOfBathroomsTotal: im.banheiros || undefined,
      floorSize: im.area ? { '@type': 'QuantitativeValue', value: im.area, unitCode: 'MTK' } : undefined,
      address: { '@type': 'PostalAddress', addressLocality: im.cidade, addressRegion: CORRETOR.uf, addressCountry: 'BR' },
    },
  }, {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Início', item: abs('/') },
      { '@type': 'ListItem', position: 2, name: im.titulo, item: abs(caminho) },
    ],
  }];
}

// ---------- aberturas dos layouts 2 e 3 ----------

const nBairros = new Set(imoveis.map((i) => i.bairro)).size;
// Cartão grande do topo: o destaque principal escolhido no painel (ou o 1º destaque).
// A foto é a do próprio imóvel, para foto e preço nunca falarem de imóveis diferentes.
const destaque = imoveis[0];
const fotoTopo = () => (destaque?.fotos?.[0] && metaFotos[destaque.fotos[0]] ? destaque.fotos[0] : HERO);
const altTopo = () => (fotoTopo() === HERO ? CORRETOR.home.heroAlt : destaque.titulo);

function heroModerno() {
  return `<section class="hero2" aria-labelledby="hero2-titulo">
    <div class="wrap hero2__grid">
      <div class="hero2__texto">
        ${temNota ? `<a class="hero2__chip" href="#reputacao">${estrelas()}<span><strong>${CORRETOR.nota}</strong> no Google, ${CORRETOR.avaliacoes} avaliações</span></a>` : ''}
        <h1 id="hero2-titulo">${esc(CORRETOR.home.h1)}</h1>
        <p class="hero2__intro">${esc(CORRETOR.home.intro)}</p>
        <div class="hero2__acoes">
          <a class="btn btn--primario" href="#imoveis">Ver imóveis</a>
          <a class="btn btn--linha" href="${wa(`Olá, ${PRIMEIRO}! Vim pelo seu site.`)}" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-whats"/></svg>WhatsApp</a>
        </div>
        ${imoveis.length || temNota ? `<ul class="hero2__numeros">
          ${imoveis.length ? `<li><strong>${imoveis.length}</strong><span>imóveis à venda</span></li>
          <li><strong>${nBairros}</strong><span>${nBairros === 1 ? 'bairro' : 'bairros'}</span></li>` : ''}
          ${temNota ? `<li><strong>${CORRETOR.nota}</strong><span>nota no Google</span></li>` : ''}
        </ul>` : ''}
      </div>
      <div class="hero2__visual">
        ${img(fotoTopo(), { alt: altTopo(), eager: true, cls: 'hero2__foto', sizes: '(min-width: 900px) 560px, 100vw' })}
        <div class="hero2__corretor">
          ${metaFotos[FOTO_AVATAR] ? img(FOTO_AVATAR, { alt: '', cls: 'hero2__avatar', sizes: '64px' }) : `<span class="hero2__inicial" aria-hidden="true">${esc(CORRETOR.monograma || PRIMEIRO[0])}</span>`}
          <div><strong>${esc(NOME)}</strong><span>${CORRETOR.creci}</span></div>
        </div>
        ${destaque ? `<a class="hero2__destaque" href="${urlImovel(destaque)}"><span>Destaque em ${esc(destaque.bairro)}</span><strong>${brl(destaque.valor)}</strong></a>` : ''}
      </div>
    </div>
  </section>`;
}

function heroEditorial() {
  const regs = (CORRETOR.regioes || []).map((r) => r.nome);
  const nomes = [...new Set([CORRETOR.cidadeFoco.nome, ...(regs.length ? regs : imoveis.map((i) => i.bairro))].filter(Boolean))];
  const fita = nomes.map((n) => `<span>${esc(n)}</span>`).join('<i>✦</i>');
  return `<section class="hero3" aria-labelledby="hero3-titulo">
    ${img(HERO, { alt: CORRETOR.home.heroAlt, eager: true, cls: 'hero3__foto' })}
    <div class="wrap hero3__conteudo">
      <p class="hero3__rotulo"><span>${esc(NOME)}</span><span>Corretor em ${esc(CORRETOR.cidadeFoco.nome)}</span></p>
      <h1 id="hero3-titulo" class="hero3__titulo">${esc(CORRETOR.home.h1)}</h1>
      <div class="hero3__base">
        <p>${esc(CORRETOR.home.intro)}</p>
        <a class="hero3__seta" href="#imoveis">Ver imóveis <span aria-hidden="true">↓</span></a>
      </div>
    </div>
  </section>
  <div class="letreiro" aria-hidden="true"><div class="letreiro__trilho"><div>${fita}<i>✦</i></div><div>${fita}<i>✦</i></div></div></div>`;
}

// ---------- páginas ----------

// Vitrine: as páginas de seleção (alto padrão, Minha Casa, Minha Vida) logo abaixo da abertura,
// com a foto do primeiro imóvel da seleção, quantos são e o menor valor.
function vitrine() {
  if (!BONUS.length) return '';
  const itens = BONUS.map((b) => {
    const lista = listaBonus(b);
    const capa = lista.find((i) => metaFotos[i.fotos?.[0]])?.fotos[0] || HERO;
    const menor = lista.length ? Math.min(...lista.map((i) => i.valor || Infinity)) : 0;
    const meta = lista.length
      ? `<span class="vitrine__meta"><strong>${plural(lista.length, 'imóvel', 'imóveis')}</strong>${Number.isFinite(menor) && menor > 0 ? `<span>a partir de ${brl(menor)}</span>` : ''}</span>`
      : '<span class="vitrine__meta"><strong>Novidades em breve</strong><span>me conte o que você procura</span></span>';
    return `<a class="vitrine__item" href="${urlBonus(b)}" data-revelar>
        ${img(capa, { alt: '', cls: 'vitrine__foto', sizes: BONUS.length > 1 ? '(min-width: 900px) 560px, 100vw' : '(min-width: 1120px) 1120px, 100vw' })}
        <span class="vitrine__corpo">
          <span class="vitrine__rotulo">${esc(b.menu)}</span>
          <h3 class="vitrine__titulo">${esc(b.h1)}</h3>
          ${b.paragrafos?.[0] ? `<span class="vitrine__texto">${esc(b.paragrafos[0])}</span>` : ''}
          ${meta}
          <span class="vitrine__cta">${esc(b.chamada || 'Ver a seleção')}<svg aria-hidden="true"><use href="#i-proximo"/></svg></span>
        </span>
      </a>`;
  });
  return `<section class="vitrine" aria-labelledby="vitrine-titulo">
    <div class="wrap">
      <h2 id="vitrine-titulo" class="vitrine__cabeca" data-revelar>${BONUS.length > 1 ? 'Seleções especiais' : 'Seleção especial'}</h2>
      <div class="vitrine__grade vitrine__grade--${BONUS.length > 1 ? 'dupla' : 'unica'}">
      ${itens.join('\n      ')}
      </div>
    </div>
  </section>`;
}

// Em destaque: os imóveis marcados como destaque no painel ganham uma seção própria e grande
// logo no começo da página, com foto, valor e chamada. Some quando nenhum está marcado.
function emDestaque() {
  const lista = imoveis.filter((i) => i.destaque).slice(0, 3);
  if (!lista.length) return '';
  const item = (im, principal) => `<a class="emdest__item${principal ? ' emdest__item--principal' : ''}" href="${urlImovel(im)}" data-revelar>
        ${img(im.fotos?.[0], { alt: im.titulo, cls: 'emdest__foto', sizes: principal && lista.length > 1 ? '(min-width: 900px) 720px, 100vw' : principal ? '(min-width: 1120px) 1120px, 100vw' : '(min-width: 900px) 400px, 100vw' })}
        <span class="emdest__selo"><svg aria-hidden="true"><use href="#i-estrela"/></svg>Destaque</span>
        <span class="emdest__corpo">
          <span class="emdest__local">${esc(im.bairro)}, ${esc(im.cidade)}</span>
          <span class="emdest__titulo">${esc(im.titulo)}</span>
          <span class="emdest__linha"><strong class="emdest__valor">${brl(im.valor)}</strong>${principal ? `<span class="emdest__specs">${[plural(im.quartos, 'quarto', 'quartos'), plural(im.vagas, 'vaga', 'vagas'), (im.area ? area(im.area) : "")].filter((t) => t && !/^0 /.test(t)).map(esc).join(' · ')}</span>` : ''}</span>
          ${principal ? '<span class="emdest__cta">Ver o imóvel<svg aria-hidden="true"><use href="#i-proximo"/></svg></span>' : ''}
        </span>
      </a>`;
  return `<section class="emdest" aria-labelledby="emdest-titulo">
    <div class="wrap">
      <div class="emdest__cabeca" data-revelar>
        <h2 id="emdest-titulo"><svg aria-hidden="true"><use href="#i-estrela"/></svg>Em destaque</h2>
        <a href="#imoveis">Ver todos os imóveis</a>
      </div>
      <div class="emdest__grade emdest__grade--${lista.length}">
      ${lista.map((im, i) => item(im, i === 0)).join('\n      ')}
      </div>
    </div>
  </section>`;
}

function paginaHome({ css, js, og }) {
  const tipos = [...new Set(imoveis.map((i) => i.tipo))];
  const bairros = [...new Set(imoveis.map((i) => i.bairro))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  return `${head({
    titulo: CORRETOR.home.titulo,
    descricao: CORRETOR.home.descricao,
    caminho: '/',
    ogImagem: og,
    ogAlt: `${NOME}, corretor de imóveis em ${CORRETOR.cidade}`,
    jsonld: jsonldCorretor(),
    css,
  })}
<body class="pagina-home" data-whats="${CORRETOR.whatsapp}" data-nome="${esc(PRIMEIRO)}">
${ICONES}
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
${faixa()}
${topo()}
<main id="conteudo">
  ${v(1, `<section class="abertura" aria-labelledby="abertura-titulo">
    ${img(HERO, { alt: CORRETOR.home.heroAlt, eager: true, cls: 'abertura__foto' })}
    <div class="wrap abertura__texto">
      <h1 id="abertura-titulo">${esc(CORRETOR.home.h1)}</h1>
      <p>${esc(CORRETOR.home.intro)}</p>
    </div>
    <div class="abertura__base">${serra('serra--abertura')}</div>
    ${temNota ? `<div class="wrap abertura__selo">${selo()}</div>` : ''}
  </section>`)}
  ${v(2, heroModerno())}
  ${v(3, heroEditorial())}
  ${emDestaque()}
  ${vitrine()}

  <section class="busca" id="buscar" aria-labelledby="busca-titulo"${imoveis.length ? '' : ' hidden'}>
    <div class="wrap">
      <h2 id="busca-titulo" class="busca__titulo">O que você procura?</h2>
      <form class="busca__form" data-busca>
        <div class="campo">
          <label for="f-tipo">Tipo</label>
          <select id="f-tipo" name="tipo"><option value="">Todos os tipos</option>${tipos.map((t) => `<option>${esc(t)}</option>`).join('')}</select>
        </div>
        <div class="campo">
          <label for="f-bairro">Bairro</label>
          <select id="f-bairro" name="bairro"><option value="">Todos os bairros</option>${bairros.map((b) => `<option>${esc(b)}</option>`).join('')}</select>
        </div>
        <div class="campo">
          <label for="f-valor">Valor</label>
          <select id="f-valor" name="valor">
            <option value="">Qualquer valor</option>
            <option value="0-700000">Até R$ 700 mil</option>
            <option value="700000-1500000">R$ 700 mil a R$ 1,5 milhão</option>
            <option value="1500000-2500000">R$ 1,5 a R$ 2,5 milhões</option>
            <option value="2500000-">Acima de R$ 2,5 milhões</option>
          </select>
        </div>
        <button class="btn btn--primario busca__botao" type="submit">Ver imóveis</button>
      </form>
    </div>
  </section>

  ${regioesComImoveis.length ? `<section class="regioes" aria-labelledby="regioes-titulo">
    <div class="wrap">
      <h2 id="regioes-titulo">Onde eu trabalho</h2>
      <ul class="regioes__lista">
        ${regioesComImoveis.map((r) => `<li><a class="regiao" href="${urlRegiao(r)}">
          <span class="regiao__nome">${esc(r.nome)}</span><span class="regiao__linha">${esc(r.linha)}</span><span class="regiao__conta">${plural(r.imoveis.length, 'imóvel', 'imóveis')}</span>
        </a></li>`).join('\n        ')}
      </ul>
      ${naCidade.length ? `<p class="regioes__mais"><a href="${urlCidade()}">Ver todos os imóveis em ${esc(CORRETOR.cidadeFoco.nome)}</a></p>` : ''}
    </div>
  </section>` : ''}

  <section class="imoveis" id="imoveis" aria-labelledby="imoveis-titulo">
    <div class="wrap">
      <div class="imoveis__cabeca" data-revelar>
        <h2 id="imoveis-titulo">Imóveis</h2>
        <p class="imoveis__conta" data-conta aria-live="polite">${plural(imoveis.length, 'imóvel', 'imóveis')}</p>
        <button type="button" class="btn btn--linha" data-limpar hidden>Limpar filtros</button>
      </div>
      <div class="grade-cards" data-lista>
        ${imoveis.map((im) => card(im)).join('\n')}
      </div>
      ${BONUS.length && imoveis.length ? `<p class="imoveis__bonus">Veja também: ${BONUS.map((b) => `<a href="${urlBonus(b)}">${esc(b.menu)}</a>`).join(' <span aria-hidden="true">·</span> ')}</p>` : ''}
      ${imoveis.length ? '' : `<div class="vazio">
        <p>Estou cadastrando os imóveis aqui no site. Me conte o que você procura que eu te mando as opções no WhatsApp.</p>
        <a class="btn btn--whats" href="${wa(`Olá, ${PRIMEIRO}! Vim pelo seu site e quero ver opções de imóveis.`)}" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-whats"/></svg>Falar no WhatsApp</a>
      </div>`}
      <div class="vazio" data-vazio hidden>
        <p>Nenhum imóvel com esses filtros por aqui. Mude o bairro ou a faixa de valor, ou me conte o que você procura que eu busco para você.</p>
        <button type="button" class="btn btn--linha" data-limpar>Limpar filtros</button>
      </div>
    </div>
  </section>

  ${simulador({ valor: imoveis[0]?.valor || 500000 })}

  <section class="sobre" id="sobre" aria-labelledby="sobre-titulo">
    <div class="wrap sobre__grid">
      <div class="sobre__foto" data-revelar>${img(FOTO_SOBRE, { alt: CORRETOR.sobre.alt, sizes: '(min-width: 900px) 420px, 100vw' })}</div>
      <div class="sobre__texto" data-revelar>
        <h2 id="sobre-titulo">${esc(CORRETOR.sobre.titulo)}</h2>
        ${CORRETOR.sobre.paragrafos.map((t) => `<p>${esc(t)}</p>`).join('\n        ')}
      </div>
    </div>
    ${temNota ? `<div class="wrap">${reputacao({ id: 'reputacao' })}</div>` : ''}
  </section>

  <section class="contato" id="contato" aria-labelledby="contato-titulo">
    <div class="wrap contato__grid" data-revelar>
      <div class="contato__info">
        <h2 id="contato-titulo">Vamos conversar</h2>
        <p>Conte o que você procura. A mensagem chega direto no meu WhatsApp e eu respondo no mesmo dia.</p>
        <dl class="contato__dados">
          <div><dt>Escritório</dt><dd><a href="${CORRETOR.mapa}" target="_blank" rel="noopener">${ENDERECO}</a></dd></div>
          <div><dt>WhatsApp</dt><dd><a href="${wa(`Olá, ${PRIMEIRO}! Vim pelo seu site.`)}" target="_blank" rel="noopener">${CORRETOR.whatsappExibicao}</a></dd></div>
          ${CORRETOR.instagram ? `<div><dt>Instagram</dt><dd><a href="${esc(CORRETOR.instagram)}" target="_blank" rel="noopener">${esc(CORRETOR.instagram.replace(/^https?:\/\/(www\.)?instagram\.com\//, '@').replace(/\/$/, ''))}</a></dd></div>` : ''}
          <div><dt>Registro</dt><dd>${CORRETOR.creci}</dd></div>
        </dl>
      </div>
      <form class="contato__form" data-contato novalidate>
        <div class="campo">
          <label for="c-nome">Seu nome</label>
          <input id="c-nome" name="nome" type="text" autocomplete="name" aria-describedby="c-nome-erro">
          <p class="campo__erro" id="c-nome-erro" hidden></p>
        </div>
        <div class="campo">
          <label for="c-tel">WhatsApp com DDD</label>
          <input id="c-tel" name="telefone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(48) 99999-0000" aria-describedby="c-tel-erro">
          <p class="campo__erro" id="c-tel-erro" hidden></p>
        </div>
        <div class="campo">
          <label for="c-interesse">Você quer</label>
          <select id="c-interesse" name="interesse">
            <option>Comprar um imóvel</option>
            <option>Vender meu imóvel</option>
            <option>Investir</option>
            <option>Outro assunto</option>
          </select>
        </div>
        <div class="campo">
          <label for="c-msg">Mensagem <span class="campo__opcional">(opcional)</span></label>
          <textarea id="c-msg" name="mensagem" rows="4" placeholder="Ex.: apartamento de 3 quartos no Pagani até R$ 900 mil"></textarea>
        </div>
        <button class="btn btn--whats" type="submit"><svg aria-hidden="true"><use href="#i-whats"/></svg>Enviar pelo WhatsApp</button>
      </form>
    </div>
  </section>
</main>
${rodape()}
${flutuante(`Olá, ${PRIMEIRO}! Vim pelo seu site e quero conversar sobre imóveis.`)}
${scriptTag(js)}
</body>
</html>`;
}

function paginaImovel(im, { css, js, og }) {
  const caminho = urlImovel(im);
  const fotos = [...im.fotos];
  const vazios = Math.max(0, 2 - fotos.length);
  const slides = [
    ...fotos.map((f, i) => `<figure class="galeria__slide">${img(f, { alt: `${im.titulo}, foto ${i + 1}`, sizes: '(min-width: 1080px) 1040px, 100vw', eager: i === 0 })}</figure>`),
    ...Array.from({ length: vazios }, () => `<div class="galeria__slide galeria__vazio" role="img" aria-label="Espaço reservado para mais fotos"><span>Espaço para mais fotos deste imóvel</span></div>`),
  ];
  const total = slides.length;
  const outros = imoveis.filter((o) => o.slug !== im.slug).sort((a, b) => Math.abs(a.valor - im.valor) - Math.abs(b.valor - im.valor)).slice(0, 2);
  const msgVisita = `Olá, ${PRIMEIRO}! Vi o imóvel "${im.titulo}" (${im.bairro}, ${brl(im.valor)}) no seu site e quero agendar uma visita.\n${abs(caminho)}`;
  const descricao = `${im.tipo} em ${im.bairro}, ${im.cidade}. ${[im.quartos ? plural(im.quartos, 'quarto', 'quartos') : '', im.area ? area(im.area) : '', brl(im.valor)].filter(Boolean).join(', ')}.`;
  const ficha = [
    ['i-casa', 'Tipo', im.tipo],
    ['i-cama', 'Quartos', im.quartos],
    ['i-suite', 'Suítes', im.suites],
    ['i-banho', 'Banheiros', im.banheiros],
    ['i-carro', 'Vagas', im.vagas],
    ['i-area', 'Área', im.area ? area(im.area) : 0],
  ].filter(([, , v]) => v); // sem linhas zeradas (terreno, sala)
  return `${head({ titulo: `${im.titulo} em ${im.bairro}, ${im.cidade} | ${NOME}`, descricao, caminho, ogImagem: og, ogAlt: im.titulo, css, jsonld: jsonldImovel(im, caminho) })}
<body class="pagina-imovel" data-whats="${CORRETOR.whatsapp}" data-nome="${esc(PRIMEIRO)}">
${ICONES}
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
${faixa()}
${topo({ prefixo: '/' })}
<main id="conteudo">
  <div class="wrap imovel__topo">
    <a class="voltar" href="/#imoveis"><svg aria-hidden="true"><use href="#i-anterior"/></svg>Todos os imóveis</a>
    <div class="galeria" data-galeria>
      <div class="galeria__trilho" tabindex="0" role="region" aria-label="Fotos do imóvel, deslize para ver mais">
        ${slides.join('\n        ')}
      </div>
      ${total > 1 ? `<div class="galeria__ctrl">
        <button type="button" class="galeria__btn" data-anterior aria-label="Foto anterior"><svg aria-hidden="true"><use href="#i-anterior"/></svg></button>
        <span class="galeria__contador" data-contador aria-live="polite">1 de ${total}</span>
        <button type="button" class="galeria__btn" data-proximo aria-label="Próxima foto"><svg aria-hidden="true"><use href="#i-proximo"/></svg></button>
      </div>` : ''}
      <span class="tag tag--galeria">${esc(im.selo)}</span>
    </div>

    <div class="imovel__info">
      <p class="card__local"><svg aria-hidden="true"><use href="#i-pin"/></svg>${esc(im.bairro)}, ${esc(im.cidade)}</p>
      <h1 class="imovel__titulo">${esc(im.titulo)}</h1>
      <p class="imovel__valor">${brl(im.valor)}</p>
      <dl class="ficha">
        ${ficha.map(([i, k, v]) => `<div><dt><svg aria-hidden="true"><use href="#${i}"/></svg>${k}</dt><dd>${esc(v)}</dd></div>`).join('\n        ')}
      </dl>
      <p class="imovel__descricao">${esc(im.descricao)}</p>
      <a class="btn btn--whats btn--largo" href="${wa(msgVisita)}" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-whats"/></svg>Agendar visita</a>
      <a class="btn btn--linha btn--largo" href="#simular">Simular financiamento</a>
    </div>
  </div>

  ${simulador({ valor: im.valor, imovel: im.titulo, link: abs(caminho) })}

  ${temNota ? `<section class="sobre sobre--compacto" aria-label="Avaliações de ${esc(PRIMEIRO)}">
    <div class="wrap">${reputacao({ titulo: 'Quem já comprou comigo', id: 'reputacao' })}</div>
  </section>` : ''}

  ${outros.length ? `<section class="imoveis imoveis--relacionados" aria-labelledby="outros-titulo">
    <div class="wrap">
      <h2 id="outros-titulo">Veja também</h2>
      <div class="grade-cards grade-cards--dois">
        ${outros.map((o) => card(o)).join('\n')}
      </div>
    </div>
  </section>` : ''}
</main>
${rodape()}
${flutuante(`Olá, ${PRIMEIRO}! Tenho interesse no imóvel "${im.titulo}".\n${abs(caminho)}`)}
${scriptTag(js)}
</body>
</html>`;
}

// Página de SEO local: a cidade foco (Palhoça) ou um bairro/região.
function paginaLista({ caminho, titulo, h1, paragrafos, lista, nomeLocal, css, js, og, descricao: desc = '', cta = '', rotulo = '' }) {
  const outras = regioesComImoveis.filter((r) => urlRegiao(r) !== caminho);
  const msg = `Olá, ${PRIMEIRO}! Vi os imóveis ${nomeLocal} no seu site e quero conversar.`;
  const descricao = (desc || `${plural(lista.length, 'imóvel', 'imóveis')} à venda ${nomeLocal}. ${paragrafos[0] || ''}`).slice(0, 160);
  const jsonld = [{
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Início', item: abs('/') },
      { '@type': 'ListItem', position: 2, name: h1, item: abs(caminho) },
    ],
  }, {
    '@context': 'https://schema.org', '@type': 'ItemList',
    itemListElement: lista.map((im, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(urlImovel(im)), name: im.titulo })),
  }];
  return `${head({ titulo: `${titulo} | ${NOME}`, descricao, caminho, ogImagem: og, ogAlt: h1, css, jsonld })}
<body data-whats="${CORRETOR.whatsapp}" data-nome="${esc(PRIMEIRO)}">
${ICONES}
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
${faixa()}
${topo({ prefixo: '/' })}
<main id="conteudo">
  <section class="imoveis local" aria-labelledby="local-titulo">
    <div class="wrap">
      <nav class="migalhas" aria-label="Você está em"><a href="/">Início</a> <span aria-hidden="true">/</span> <span>${esc(h1)}</span></nav>
      ${rotulo ? `<p class="local__rotulo">${esc(rotulo)}</p>` : ''}
      <h1 id="local-titulo" class="local__titulo">${esc(h1)}</h1>
      <div class="local__texto">${paragrafos.map((t) => `<p>${esc(t)}</p>`).join('')}</div>
      ${lista.length ? `<p class="imoveis__conta">${plural(lista.length, 'imóvel', 'imóveis')}</p>
      <div class="grade-cards">
        ${lista.map((im) => card(im)).join('\n')}
      </div>` : ''}
      <div class="local__cta">
        <p>${esc(cta || `Não achou o que procura ${nomeLocal}? Me conte o que você precisa que eu busco para você.`)}</p>
        <a class="btn btn--whats" href="${wa(msg)}" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-whats"/></svg>Falar no WhatsApp</a>
      </div>
      ${outras.length || caminho !== urlCidade() ? `<nav class="local__outras" aria-label="Outras regiões">
        <h2>Outras regiões</h2>
        <ul>${caminho !== urlCidade() && naCidade.length ? `<li><a href="${urlCidade()}">Todos em ${esc(CORRETOR.cidadeFoco.nome)}</a></li>` : ''}${outras.map((r) => `<li><a href="${urlRegiao(r)}">${esc(r.nome)}</a></li>`).join('')}</ul>
      </nav>` : ''}
    </div>
  </section>
</main>
${rodape()}
${flutuante(msg)}
${scriptTag(js)}
</body>
</html>`;
}

const preposicao = (r) => (r.tipo ? '' : /^(Pagani|Centro|Aririú|Rio Grande|Jardim|Madri|Passa Vinte|São Sebastião)/.test(r.nome) ? 'no' : 'na');
const localRegiao = (r) => (r.tipo ? `(${r.nome.toLowerCase()})` : `${preposicao(r)} ${r.nome}${r.cidade ? `, ${r.cidade}` : ''}`);

function pagina404({ css, js, og }) {
  return `${head({ titulo: `Página não encontrada | ${NOME}`, descricao: 'Esta página não existe mais.', caminho: '/404', ogImagem: og, ogAlt: NOME, css })}
<body data-whats="${CORRETOR.whatsapp}" data-nome="${esc(PRIMEIRO)}">
${ICONES}
${faixa()}
${topo({ prefixo: '/' })}
<main id="conteudo" class="wrap nao-encontrada">
  <h1>Este imóvel não está mais aqui</h1>
  <p>Ele pode ter sido vendido ou o link mudou. Veja os imóveis disponíveis ou me chame no WhatsApp.</p>
  <a class="btn btn--primario" href="/#imoveis">Ver imóveis disponíveis</a>
</main>
${rodape()}
${flutuante(`Olá, ${PRIMEIRO}! Vim pelo seu site.`)}
${scriptTag(js)}
</body>
</html>`;
}

// Política de privacidade (contrato, item 11): modelo para o corretor revisar antes de publicar.
function paginaPrivacidade({ css, js, og }) {
  const ferramentas = [
    usaEstatistica && 'Estatística: Google Analytics, do Google, para contar visitas e ver quais páginas e imóveis interessam mais (páginas vistas, tempo na página, tipo de aparelho e região aproximada)',
    usaMarketing && 'Marketing: Meta Pixel, da Meta (Instagram e Facebook), para medir os resultados de anúncios e mostrar anúncios a quem já visitou o site',
  ].filter(Boolean);
  const secoes = [
    ['Quem cuida dos seus dados', [`${NOME}, corretor de imóveis, ${CORRETOR.creci}, ${ENDERECO}. Para qualquer assunto sobre os seus dados, fale comigo pelo WhatsApp ${CORRETOR.whatsappExibicao}.`]],
    ['Quais dados eu recebo', [
      'O formulário de contato e o simulador não guardam nada neste site. Quando você envia, a mensagem abre no seu WhatsApp, e eu recebo o que você escreveu: nome, telefone, o que procura e, se for o caso, a simulação.',
      'O site conta quantas visitas recebe e quantos cliques levam ao WhatsApp, sem cookies e sem saber quem você é, pelo serviço de estatística da Vercel, que hospeda o site.',
      ferramentas.length ? 'Se você aceitar os cookies, as ferramentas abaixo registram dados de navegação, sem o seu nome.' : 'Este site não usa cookies de estatística nem de marketing.',
    ]],
    ...(ferramentas.length ? [['Cookies e ferramentas', [
      'Necessários: guardam no seu navegador a sua escolha sobre cookies. Ficam sempre ativos.',
      ...ferramentas.map((f) => `${f}. Só é ativado se você aceitar.`),
      'Você pode aceitar, recusar ou escolher por categoria, e mudar a escolha a qualquer momento no link “Gerenciar cookies”, no rodapé.',
    ]]] : []),
    ['Para que eu uso', [`Para responder o seu contato, enviar opções de imóveis e acompanhar o seu atendimento.${ferramentas.length ? ' Os dados de navegação servem para melhorar o site e os anúncios.' : ''}`]],
    ['Base legal', [`Trato os seus dados conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018): para atender ao contato que você pediu${ferramentas.length ? ' e, no caso dos cookies de estatística e de marketing, com o seu consentimento' : ''}.`]],
    ['Com quem os dados são compartilhados', [
      `Não vendo os seus dados. Eles passam pelos serviços necessários para o site funcionar: a hospedagem do site (Vercel)${ferramentas.length ? ', o WhatsApp e, se você aceitar, o Google e a Meta' : ' e o WhatsApp'}. Quando você decide comprar, os dados necessários vão para quem participa do negócio, como o banco e o cartório.`,
    ]],
    ['Por quanto tempo', [`Guardo as conversas enquanto durar o seu atendimento e pelo tempo que a lei exigir.${ferramentas.length ? ' Os dados de navegação ficam pelo prazo configurado em cada ferramenta.' : ''}`]],
    ['Seus direitos', [`Você pode pedir para confirmar se tenho dados seus, ver, corrigir ou apagar esses dados${ferramentas.length ? ', e retirar o seu consentimento' : ''}. É só me chamar no WhatsApp. Você também pode reclamar na Autoridade Nacional de Proteção de Dados (ANPD).`]],
  ];
  return `${head({ titulo: `Política de privacidade | ${NOME}`, descricao: `Como ${NOME} trata os seus dados e usa cookies neste site.`, caminho: URL_PRIVACIDADE, ogImagem: og, ogAlt: NOME, css })}
<body data-whats="${CORRETOR.whatsapp}" data-nome="${esc(PRIMEIRO)}">
${ICONES}
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
${faixa()}
${topo({ prefixo: '/' })}
<main id="conteudo" class="wrap legal">
  <nav class="migalhas" aria-label="Você está em"><a href="/">Início</a> <span aria-hidden="true">/</span> <span>Política de privacidade</span></nav>
  <h1 class="local__titulo">Política de privacidade</h1>
  <p class="legal__data">Atualizada em ${esc(CORRETOR.privacidadeAtualizada || 'dezembro de 2026')}.</p>
  ${secoes.map(([t, ps]) => `<h2>${esc(t)}</h2>\n  ${ps.map((x) => `<p>${esc(x)}</p>`).join('\n  ')}`).join('\n  ')}
  ${MOSTRAR_COOKIES ? '<p><button type="button" class="btn btn--linha" data-cookies-abrir>Gerenciar cookies</button></p>' : ''}
</main>
${rodape()}
${flutuante(`Olá, ${PRIMEIRO}! Vim pelo seu site.`)}
${scriptTag(js)}
</body>
</html>`;
}

// ---------- execução ----------

async function asset(origem, nome, ext) {
  const conteudo = await readFile(path.join(RAIZ, origem));
  const hash = createHash('sha1').update(conteudo).digest('hex').slice(0, 8);
  const arquivo = `/assets/${nome}.${hash}.${ext}`;
  await writeFile(path.join(DIST, arquivo), conteudo);
  return arquivo;
}

async function gravar(caminho, html) {
  const destino = path.join(DIST, caminho, caminho.endsWith('.html') ? '' : 'index.html');
  await mkdir(path.dirname(destino), { recursive: true });
  await writeFile(destino, html);
}

const inicio = Date.now();
await rm(DIST, { recursive: true, force: true });
for (const d of ['img', 'og', 'assets']) await mkdir(path.join(DIST, d), { recursive: true });

const usadas = new Set([HERO, FOTO_SOBRE, FOTO_AVATAR, ...imoveis.flatMap((i) => i.fotos)].filter(Boolean));
await Promise.all([...usadas].map(processarFoto));
const faltando = [...usadas].filter((f) => !metaFotos[f]);
if (faltando.length) console.warn('Fotos não encontradas (espaço reservado no lugar):', faltando.join(', '));

const css = await asset('src/styles.css', 'styles', 'css');
const js = await asset('src/app.js', 'app', 'js');
const ogHome = await imagemOg(HERO, 'home');

await gravar('/', paginaHome({ css, js, og: ogHome }));
for (const im of imoveis) {
  const og = metaFotos[im.fotos[0]] ? await imagemOg(im.fotos[0], im.slug) : ogHome;
  await gravar(urlImovel(im), paginaImovel(im, { css, js, og }));
}
const paginasLocais = [];
if (naCidade.length) {
  const c = CORRETOR.cidadeFoco;
  paginasLocais.push(urlCidade());
  await gravar(urlCidade(), paginaLista({ caminho: urlCidade(), titulo: c.titulo, h1: c.titulo, paragrafos: c.paragrafos, lista: naCidade, nomeLocal: `em ${c.nome}`, css, js, og: ogHome }));
}
for (const r of regioesComImoveis) {
  const h1 = r.tipo ? `${r.nome} à venda` : `Imóveis à venda ${preposicao(r)} ${r.nome}${r.cidade ? `, ${r.cidade}` : ''}`;
  const og = metaFotos[r.imoveis[0].fotos[0]] ? `/og/${r.imoveis[0].slug}.jpg` : ogHome;
  paginasLocais.push(urlRegiao(r));
  await gravar(urlRegiao(r), paginaLista({ caminho: urlRegiao(r), titulo: h1, h1, paragrafos: r.paragrafos || [], lista: r.imoveis, nomeLocal: localRegiao(r), css, js, og }));
}
for (const b of BONUS) {
  const lista = listaBonus(b);
  const og = lista[0] && metaFotos[lista[0].fotos[0]] ? `/og/${lista[0].slug}.jpg` : ogHome;
  paginasLocais.push(urlBonus(b));
  await gravar(urlBonus(b), paginaLista({
    caminho: urlBonus(b), titulo: b.titulo, h1: b.h1, paragrafos: b.paragrafos || [], lista, nomeLocal: b.nomeLocal, css, js, og, rotulo: 'Seleção especial',
    descricao: b.descricao || `${b.h1}. ${(b.paragrafos || [])[0] || ''}`,
    cta: lista.length ? '' : `Os imóveis desta página estão sendo cadastrados. Me conte o que você procura que eu te mostro as opções.`,
  }));
}
await gravar(URL_PRIVACIDADE, paginaPrivacidade({ css, js, og: ogHome }));
await gravar('/404.html', pagina404({ css, js, og: ogHome }));
// painel de anúncios (estático; a API fica em /api)
await mkdir(path.join(DIST, 'painel'), { recursive: true });
for (const f of ['index.html', 'painel.css', 'painel.js']) {
  const conteudo = (await readFile(path.join(RAIZ, 'src/painel', f), 'utf8')).replaceAll('{{NOME}}', esc(NOME)).replaceAll('{{COR}}', CORRETOR.cores?.serra || '#1f3b34').replaceAll('{{CORES}}', coresPainel).replaceAll('{{LOGO}}', LOGO ? `<img class="barra__logo" src="/marca/${LOGO.marca}-clara.png" alt="" decoding="async">` : '').replaceAll('{{BAIRROS}}', JSON.stringify((CORRETOR.regioes || []).filter((r) => !r.tipo).map((r) => r.nome)))
    .replaceAll('{{BONUS}}', JSON.stringify(BONUS.map((b) => ({ campo: b.campo, rotulo: b.rotuloPainel, menu: b.menu, url: urlBonus(b), valorMinimo: b.valorMinimo || 0, valorMaximo: b.valorMaximo || 0, porValor: Boolean(b.porValor), excluirTipos: b.excluirTipos || [] }))).replace(/</g, '\\u003c'));
  await writeFile(path.join(DIST, 'painel', f), conteudo);
}
// ícone da aba: cada corretor tem o seu, gerado da própria marca (src/favicon/<id>)
for (const f of ['favicon.ico', 'icone-192.png', 'icone-512.png', 'apple-touch-icon.png']) await copyFile(path.join(RAIZ, 'src/favicon', CORRETOR.id, f), path.join(DIST, f));
if (LOGO) {
  await mkdir(path.join(DIST, 'marca'), { recursive: true });
  for (const t of Object.values(LOGO)) for (const v of ['clara', 'escura']) await copyFile(path.join(RAIZ, 'src/marca', `${t}-${v}.png`), path.join(DIST, 'marca', `${t}-${v}.png`));
}
await writeFile(path.join(DIST, 'robots.txt'), INDEXAR ? `User-agent: *\nAllow: /\nDisallow: /painel/\nDisallow: /api/\nSitemap: ${abs('/sitemap.xml')}\n` : 'User-agent: *\nDisallow:\n');
await writeFile(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', ...paginasLocais, ...imoveis.map(urlImovel)].map((u) => `  <url><loc>${abs(u)}</loc></url>`).join('\n')}\n</urlset>\n`);

console.log(`Build pronto em ${((Date.now() - inicio) / 1000).toFixed(1)}s: ${CORRETOR.id}, ${imoveis.length} imóveis (${dados.origem}), ${usadas.size} fotos, ${paginasLocais.length} páginas locais. BASE_URL = ${BASE_URL}`);
