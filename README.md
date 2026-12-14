# Sites de corretor (Anderson Zanelatto e Rafa)

Um repositório, um site por corretor. Site estático gerado por `build.mjs` (Node, sem framework), com painel de anúncios em `/painel/` e API em `api/` (Vercel Functions).

## Como funciona
- `CORRETOR` (env) escolhe o corretor: `corretores/anderson.mjs` ou `corretores/rafa.mjs` (nome, CRECI, WhatsApp, textos, bairros de SEO).
- Imóveis: com `BLOB_READ_WRITE_TOKEN` (Vercel Blob) a lista fica em `<corretor>/imoveis.json` e as fotos em `<corretor>/fotos/`. Sem o token, usa `data/<corretor>.json` e `fotos/`.
- Painel: o corretor entra com a senha, cadastra/edita/pausa/marca como vendido e envia fotos pelo celular (o navegador reduz para 2000 px antes de enviar). Ao salvar, a API grava no Blob, guarda uma cópia em `<corretor>/backup/` e chama a Deploy Hook, que gera o site de novo (1 a 2 minutos). Na lista: busca, ordem, contadores, e ações rápidas (destacar, mudar a situação, duplicar, ver no site) com "Desfazer". No editor: prévia do card como aparece no site, fotos arrastáveis (ou setas no celular), soltar arquivos para enviar, aviso de alterações não salvas e Ctrl+S para salvar.
- SEO local: `/imoveis-em-palhoca/` e `/imoveis/<bairro>/` para cada região de `corretores/<id>.mjs` que tenha imóvel. Dados estruturados (RealEstateAgent, RealEstateListing, BreadcrumbList, ItemList), sitemap e robots.
- Seleções na home: cada página bônus ganha um item no menu (atalho no celular) e um bloco com foto logo abaixo da abertura, com quantos imóveis tem e o menor valor.
- Página bônus (`bonus` em `corretores/<id>.mjs`): Anderson em `/imoveis-alto-padrao/` (imóveis marcados como alto padrão no painel e, sem marcação, os de R$ 1,5 milhão para cima, ajustável em `valorMinimo`); Rafa em `/minha-casa-minha-vida/` (imóveis marcados no painel).
- Simulador SAC e Price: valores iniciais (entrada, prazo e taxa de juros) em `simulador` no arquivo do corretor; é ali que a SistemFlow atualiza a taxa.
- Privacidade (LGPD): `/politica-de-privacidade/` (modelo para o corretor revisar) e aviso de cookies com Aceitar, Recusar e Personalizar (necessários, estatística, marketing). O Consent Mode do Google começa negado; GTM, GA4 e Meta Pixel só carregam depois do aceite da categoria, e o link "Gerenciar cookies" no rodapé reabre a escolha. Sem nenhum ID configurado, o site final não mostra o aviso (no rascunho ele aparece sempre, para revisão).
- Conversões: todo clique que abre o WhatsApp (botões, botão flutuante, simulador e formulário) envia `whatsapp_click` ao dataLayer (com `origem`), `generate_lead` ao GA4 e `Contact` ao Meta Pixel, se aceitos. Se o GA4 e o Pixel forem configurados dentro do GTM, deixe `GA4_ID` e `META_PIXEL_ID` vazios para não contar em dobro.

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
| `GTM_ID` | contêiner do Google Tag Manager do cliente, ex. `GTM-ABC1234` (opcional) |
| `GA4_ID` | ID de medição do GA4 do cliente, ex. `G-ABC123DEF4` (opcional) |
| `META_PIXEL_ID` | ID do Meta Pixel do cliente, só números (opcional) |
| `USAR_SEMENTE` | `1` numa prévia para mostrar `data/<corretor>.json` sem ler nem gravar no Blob (opcional) |
| `IMPORTAR_SEMENTE` | `1` em produção para trocar a lista do Blob por `data/<corretor>.json` uma única vez por versão da semente, com cópia da lista anterior em `backup/`. Tirar depois da importação (opcional) |

## Comandos
- `npm install` e `npm run build` (`CORRETOR=rafa npm run build` para o outro site): gera `dist/`.
- `npm run serve`: abre `dist/` em http://localhost:4173.
- `npm run painel`: painel + API locais em http://localhost:4180/painel/ (senha `teste`, dados em `.painel-local/`).
- `npm run check:mobile`: confere em 375px e 412px que nenhuma página (sitemap + painel + 404) fica mais larga que a tela.
