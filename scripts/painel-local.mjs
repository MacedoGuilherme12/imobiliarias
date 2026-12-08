// Testa o painel localmente: serve dist/ e as funções de api/ (dados em .painel-local/).
// Uso: npm run build && PAINEL_SENHA=teste PAINEL_SEGREDO=segredo-local-123456 node scripts/painel-local.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { servir } from './serve.mjs';

const RAIZ = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
process.env.DADOS_LOCAL_DIR ||= path.join(RAIZ, '.painel-local');
process.env.PAINEL_SENHA ||= 'teste';
process.env.PAINEL_SEGREDO ||= 'segredo-local-123456';

export async function servirPainel(porta = 4180) {
  const estatico = await servir(0);
  const portaEstatico = estatico.address().port;
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${porta}`);
    if (url.pathname.startsWith('/api/')) {
      const mod = await import(path.join(RAIZ, 'api', `${url.pathname.slice(5).replace(/\W/g, '')}.mjs`)).catch(() => null);
      const fn = mod?.[req.method];
      if (!fn) { res.writeHead(405).end(); return; }
      const chunks = []; for await (const c of req) chunks.push(c);
      const request = new Request(url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) });
      const r = await fn(request);
      res.writeHead(r.status, Object.fromEntries(r.headers));
      res.end(Buffer.from(await r.arrayBuffer()));
      return;
    }
    if (url.pathname.startsWith('/local-fotos/')) {
      try { res.writeHead(200, { 'content-type': 'image/jpeg' }); res.end(await readFile(path.join(process.env.DADOS_LOCAL_DIR, 'fotos', path.basename(url.pathname)))); }
      catch { res.writeHead(404).end(); }
      return;
    }
    const r = await fetch(`http://localhost:${portaEstatico}${url.pathname}${url.search}`, { redirect: 'manual' });
    res.writeHead(r.status, Object.fromEntries(r.headers));
    res.end(Buffer.from(await r.arrayBuffer()));
  });
  await new Promise((ok) => server.listen(porta, ok));
  return { close: () => { server.close(); estatico.close(); } };
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  await servirPainel(Number(process.env.PORT) || 4180);
  console.log('Painel em http://localhost:4180/painel/ (senha: teste)');
}
