import { json, exigir } from './_auth.mjs';
import { salvarFoto } from '../lib/dados.mjs';

const TIPOS = ['image/jpeg', 'image/png', 'image/webp'];
const MAX = 4 * 1024 * 1024; // o painel reduz a foto antes de enviar

export async function POST(request) {
  const negado = exigir(request, { alteracao: true });
  if (negado) return negado;
  const tipo = (request.headers.get('content-type') || '').split(';')[0];
  if (!TIPOS.includes(tipo)) return json({ erro: 'Envie fotos em JPG, PNG ou WebP.' }, 415);
  const buffer = Buffer.from(await request.arrayBuffer());
  if (!buffer.length) return json({ erro: 'Foto vazia.' }, 400);
  if (buffer.length > MAX) return json({ erro: 'Foto grande demais.' }, 413);
  try {
    const url = await salvarFoto(process.env.CORRETOR || 'anderson', buffer, tipo);
    return json({ url });
  } catch (e) {
    console.error('foto', e);
    return json({ erro: 'Não consegui enviar a foto. Tente de novo.' }, 500);
  }
}
