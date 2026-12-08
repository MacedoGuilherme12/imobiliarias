import { json, senhaConfere, cookieLogin, cookieLogout, logado } from './_auth.mjs';

export async function GET(request) {
  return json({ logado: logado(request) });
}

export async function POST(request) {
  if (request.headers.get('x-painel') !== '1') return json({ erro: 'Pedido recusado.' }, 403);
  const { senha } = await request.json().catch(() => ({}));
  if (!senhaConfere(senha)) {
    await new Promise((r) => setTimeout(r, 800)); // freia tentativas
    return json({ erro: 'Senha incorreta.' }, 401);
  }
  return json({ ok: true }, 200, { 'set-cookie': cookieLogin() });
}

export async function DELETE() {
  return json({ ok: true }, 200, { 'set-cookie': cookieLogout() });
}
