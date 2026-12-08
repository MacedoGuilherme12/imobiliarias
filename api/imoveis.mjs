import { json, exigir } from './_auth.mjs';
import { lerImoveis, salvarImoveis, validarLista } from '../lib/dados.mjs';

const id = () => process.env.CORRETOR || 'anderson';

export async function GET(request) {
  const negado = exigir(request);
  if (negado) return negado;
  const { imoveis, etag } = await lerImoveis(id());
  return json({ imoveis, etag });
}

export async function PUT(request) {
  const negado = exigir(request, { alteracao: true });
  if (negado) return negado;
  let corpo;
  try { corpo = await request.json(); } catch { return json({ erro: 'Dados inválidos.' }, 400); }
  let lista;
  try { lista = validarLista(corpo.imoveis); } catch (e) { return json({ erro: e.message }, 400); }

  let etag;
  try {
    etag = await salvarImoveis(id(), lista, corpo.etag || null);
  } catch (e) {
    if (e?.name === 'BlobPreconditionFailedError' || /precondition/i.test(e?.message)) {
      return json({ erro: 'Os imóveis foram alterados em outra tela. Recarregue o painel e tente de novo.' }, 409);
    }
    console.error('salvar', e);
    return json({ erro: 'Não consegui salvar agora. Tente de novo em instantes.' }, 500);
  }

  // Atualiza o site: dispara um novo build pela Deploy Hook da Vercel.
  let publicando = false;
  if (process.env.DEPLOY_HOOK_URL) {
    try { publicando = (await fetch(process.env.DEPLOY_HOOK_URL, { method: 'POST' })).ok; }
    catch (e) { console.error('deploy hook', e); }
  }
  return json({ ok: true, etag, imoveis: lista, publicando });
}
