// Onde ficam os imóveis. Com BLOB_READ_WRITE_TOKEN (Vercel Blob), a lista é
// lida e gravada em <corretor>/imoveis.json; sem ele, usa data/<corretor>.json.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import path from 'node:path';

const RAIZ = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
export const blobAtivo = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const caminho = (id) => `${id}/imoveis.json`;

async function semente(id) {
  try { return JSON.parse(await readFile(path.join(RAIZ, 'data', `${id}.json`), 'utf8')); }
  catch { return []; }
}

// Só para testes locais (scripts/painel-local.mjs): grava numa pasta em vez do Blob.
const LOCAL = () => process.env.DADOS_LOCAL_DIR;

export async function lerImoveis(id) {
  // Prévia de uma branch: USAR_SEMENTE=1 mostra data/<corretor>.json sem tocar no Blob.
  if (process.env.USAR_SEMENTE === '1') return { imoveis: await semente(id), etag: null, origem: 'semente' };
  if (LOCAL()) {
    try { return { imoveis: JSON.parse(await readFile(path.join(LOCAL(), `${id}.json`), 'utf8')), etag: 'local', origem: 'teste' }; }
    catch { return { imoveis: await semente(id), etag: null, origem: 'semente' }; }
  }
  if (!blobAtivo()) return { imoveis: await semente(id), etag: null, origem: 'local' };
  const { get } = await import('@vercel/blob');
  const r = await get(caminho(id), { access: 'public', useCache: false });
  if (!r || r.statusCode !== 200) return { imoveis: await semente(id), etag: null, origem: 'semente' };
  const texto = await new Response(r.stream).text();
  return { imoveis: JSON.parse(texto), etag: r.blob.etag, origem: 'blob' };
}

export async function salvarImoveis(id, imoveis, etag) {
  if (LOCAL()) { await mkdir(LOCAL(), { recursive: true }); await writeFile(path.join(LOCAL(), `${id}.json`), JSON.stringify(imoveis, null, 2)); return 'local'; }
  const { put } = await import('@vercel/blob');
  const corpo = JSON.stringify(imoveis, null, 2);
  const res = await put(caminho(id), corpo, {
    access: 'public', addRandomSuffix: false, allowOverwrite: true,
    contentType: 'application/json', cacheControlMaxAge: 60,
    ...(etag ? { ifMatch: etag } : {}),
  });
  // cópia de segurança de cada versão salva
  const carimbo = new Date().toISOString().replace(/[:.]/g, '-');
  await put(`${id}/backup/imoveis-${carimbo}.json`, corpo, { access: 'public', addRandomSuffix: true, contentType: 'application/json' });
  return res.etag;
}

export async function salvarFoto(id, buffer, tipo) {
  if (LOCAL()) {
    const nome = `${randomBytes(6).toString('hex')}.jpg`;
    await mkdir(path.join(LOCAL(), 'fotos'), { recursive: true });
    await writeFile(path.join(LOCAL(), 'fotos', nome), buffer);
    return `/local-fotos/${nome}`;
  }
  const { put } = await import('@vercel/blob');
  const ext = tipo === 'image/png' ? 'png' : tipo === 'image/webp' ? 'webp' : 'jpg';
  const r = await put(`${id}/fotos/foto.${ext}`, buffer, { access: 'public', addRandomSuffix: true, contentType: tipo, cacheControlMaxAge: 31536000 });
  return r.url;
}

// ---------- validação ----------

export const slugify = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70) || 'imovel';

const texto = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const inteiro = (v, max = 1e9) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)));
const STATUS = ['ativo', 'pausado', 'vendido'];

export function limparImovel(im) {
  const fotos = Array.isArray(im.fotos) ? im.fotos.map((f) => String(f)).filter((f) => /^https:\/\/[a-z0-9.-]+\.blob\.vercel-storage\.com\//.test(f) || /^https:\/\/cdn\.imobisoft\.com\.br\/[\w./%?=-]+$/.test(f) || (LOCAL() && f.startsWith('/local-fotos/')) || /^[\w.-]+\.(jpe?g|png|webp)$/i.test(f)).slice(0, 40) : [];
  return {
    slug: slugify(im.slug || im.titulo),
    titulo: texto(im.titulo, 90),
    tipo: texto(im.tipo, 40) || 'Imóvel',
    bairro: texto(im.bairro, 60),
    cidade: texto(im.cidade, 60) || 'Palhoça',
    quartos: inteiro(im.quartos, 50),
    suites: inteiro(im.suites, 50),
    banheiros: inteiro(im.banheiros, 50),
    vagas: inteiro(im.vagas, 50),
    area: inteiro(im.area, 1e8),
    valor: inteiro(im.valor),
    selo: texto(im.selo, 24),
    descricao: String(im.descricao ?? '').replace(/\r/g, '').trim().slice(0, 3000),
    fotos,
    status: STATUS.includes(im.status) ? im.status : 'ativo',
    destaque: Boolean(im.destaque) || Boolean(im.principal),
    // destaque principal: o imóvel do cartão grande no topo da home (só um por lista)
    principal: Boolean(im.principal),
    // páginas bônus: alto padrão (Anderson) e Minha Casa, Minha Vida (Rafa)
    altoPadrao: Boolean(im.altoPadrao),
    mcmv: Boolean(im.mcmv),
  };
}

export function validarLista(lista) {
  if (!Array.isArray(lista)) throw new Error('Lista inválida');
  if (lista.length > 500) throw new Error('Limite de 500 imóveis');
  const usados = new Set();
  let temPrincipal = false;
  return lista.map((bruto) => {
    const im = limparImovel(bruto);
    if (im.principal) { if (temPrincipal) im.principal = false; temPrincipal = true; }
    if (!im.titulo) throw new Error('Todo imóvel precisa de um título');
    let s = im.slug, n = 2;
    while (usados.has(s)) s = `${im.slug}-${n++}`;
    usados.add(s);
    return { ...im, slug: s };
  });
}

// Importação única da semente para o Blob (produção). Com IMPORTAR_SEMENTE=1, troca a lista
// do Blob por data/<corretor>.json uma vez só por versão da semente: guarda antes uma cópia
// da lista atual e deixa uma marca em <corretor>/importacoes/, para não repetir nos próximos builds
// (o painel continua mandando depois disso).
export async function importarSemente(id) {
  if (process.env.IMPORTAR_SEMENTE !== '1' || !blobAtivo() || LOCAL()) return false;
  const lista = await semente(id);
  if (!lista.length) return false;
  const { createHash } = await import('node:crypto');
  const { get, put } = await import('@vercel/blob');
  const marca = `${id}/importacoes/${createHash('sha1').update(JSON.stringify(lista)).digest('hex').slice(0, 12)}.json`;
  const ja = await get(marca, { access: 'public', useCache: false }).catch(() => null);
  if (ja && ja.statusCode === 200) return false;
  const atual = await get(caminho(id), { access: 'public', useCache: false }).catch(() => null);
  const carimbo = new Date().toISOString().replace(/[:.]/g, '-');
  if (atual && atual.statusCode === 200) {
    await put(`${id}/backup/antes-da-importacao-${carimbo}.json`, await new Response(atual.stream).text(), { access: 'public', addRandomSuffix: true, contentType: 'application/json' });
  }
  const validada = validarLista(lista);
  await salvarImoveis(id, validada);
  await put(marca, JSON.stringify({ em: carimbo, imoveis: lista.length }), { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
  return validada;
}
