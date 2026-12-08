// Login do painel: senha única por site (PAINEL_SENHA) e cookie assinado com
// PAINEL_SEGREDO. Rotas que alteram dados exigem o cabeçalho x-painel (CSRF).
import { createHmac, timingSafeEqual } from 'node:crypto';

const COOKIE = 'sf_painel';
const DIAS = 30;

const segredo = () => {
  const s = process.env.PAINEL_SEGREDO;
  if (!s || s.length < 16) throw new Error('PAINEL_SEGREDO não configurado');
  return s;
};
const assinar = (v) => createHmac('sha256', segredo()).update(v).digest('base64url');
const iguais = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};

export const json = (dados, status = 200, headers = {}) =>
  new Response(JSON.stringify(dados), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });

export function senhaConfere(senha) {
  const certa = process.env.PAINEL_SENHA;
  return Boolean(certa) && iguais(senha || '', certa);
}

export function cookieLogin() {
  const exp = String(Date.now() + DIAS * 864e5);
  const valor = `${exp}.${assinar(exp)}`;
  return `${COOKIE}=${valor}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${DIAS * 86400}`;
}
export const cookieLogout = () => `${COOKIE}=; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

export function logado(request) {
  const m = (request.headers.get('cookie') || '').match(new RegExp(`(?:^|; )${COOKIE}=([^;]+)`));
  if (!m) return false;
  const [exp, sig] = m[1].split('.');
  return Boolean(exp && sig) && iguais(sig, assinar(exp)) && Number(exp) > Date.now();
}

// Para GET basta o cookie; para alterar dados, também o cabeçalho do painel.
export function exigir(request, { alteracao = false } = {}) {
  if (!logado(request)) return json({ erro: 'Faça login de novo.' }, 401);
  if (alteracao && request.headers.get('x-painel') !== '1') return json({ erro: 'Pedido recusado.' }, 403);
  return null;
}
