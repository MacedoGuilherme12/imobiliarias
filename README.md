# Sites de corretor (Anderson Zanelatto e Rafa)

Um repositório, um site por corretor. Site estático gerado por `build.mjs` (Node, sem framework), com painel de anúncios em `/painel/` e API em `api/` (Vercel Functions).

## Como funciona
- `CORRETOR` (env) escolhe o corretor: `corretores/anderson.mjs` ou `corretores/rafa.mjs` (nome, CRECI, WhatsApp, textos, bairros de SEO).
- Imóveis: com `BLOB_READ_WRITE_TOKEN` (Vercel Blob) a lista fica em `<corretor>/imoveis.json` e as fotos em `<corretor>/fotos/`. Sem o token, usa `data/<corretor>.json` e `fotos/`.
- Painel: o corretor entra com a senha, cadastra/edita/pausa/marca como vendido e envia fotos pelo celular (o navegador reduz para 2000 px antes de enviar). Ao salvar, a API grava no Blob, guarda uma cópia em `<corretor>/backup/` e chama a Deploy Hook, que gera o site de novo (1 a 2 minutos).
- SEO local: `/imoveis-em-palhoca/` e `/imoveis/<bairro>/` para cada região de `corretores/<id>.mjs` que tenha imóvel. Dados estruturados (RealEstateAgent, RealEstateListing, BreadcrumbList, ItemList), sitemap e robots.

## Variáveis de ambiente (por projeto na Vercel)
| Nome | Para quê |
|---|---|
| `CORRETOR` | `anderson` ou `rafa` |
| `SITE_URL` | domínio final, ex. `https://andersonzanelatto.com.br` (canonical e og:image absolutos) |
| `INDEXAR` | `1` só depois da aprovação (antes disso, `noindex` e faixa de rascunho) |
| `BLOB_READ_WRITE_TOKEN` | criado ao ligar um Blob store ao projeto |
| `PAINEL_SENHA` | senha do corretor no painel |
| `PAINEL_SEGREDO` | texto aleatório com 32+ caracteres (assina o login) |
| `DEPLOY_HOOK_URL` | Settings → Git → Deploy Hooks (branch de produção) |

## Comandos
- `npm install` e `npm run build` (`CORRETOR=rafa npm run build` para o outro site): gera `dist/`.
- `npm run serve`: abre `dist/` em http://localhost:4173.
- `npm run painel`: painel + API locais em http://localhost:4180/painel/ (senha `teste`, dados em `.painel-local/`).
- `npm run check:mobile`: confere em 375px e 412px que nenhuma página (sitemap + painel + 404) fica mais larga que a tela.
