// Painel de anúncios: login, lista com busca e ações rápidas, cadastro/edição de imóveis
// com prévia do card, envio e ordenação de fotos.
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  const numero = (s) => Number(String(s).replace(/\D/g, '')) || 0;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const normal = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

  // Páginas de seleção do corretor: por marcação no formulário ou, com porValor, só pela faixa de valor.
  const BONUS = [].concat(window.BONUS || []);
  const naFaixa = (b, v) => v > 0 && (!b.valorMinimo || v > b.valorMinimo) && (!b.valorMaximo || v <= b.valorMaximo);
  const noBonus = (b, im) => !(b.excluirTipos || []).includes(im.tipo) && (b.porValor ? naFaixa(b, im.valor || 0) : Boolean(im[b.campo]) || Boolean(b.valorMinimo && (im.valor || 0) >= b.valorMinimo));
  const STATUS = { ativo: 'No site', pausado: 'Pausado', vendido: 'Vendido' };
  const st = (im) => im.status || 'ativo';

  const estado = { imoveis: [], etag: null, aba: 'ativo', busca: '', ordem: 'destaque', editando: -1, fotos: [], original: '', ocupado: false, realce: null };

  // ---------- util ----------
  async function api(url, opcoes = {}) {
    const r = await fetch(url, { credentials: 'same-origin', ...opcoes, headers: { 'x-painel': '1', ...(opcoes.headers || {}) } });
    const dados = await r.json().catch(() => ({}));
    if (r.status === 401 && !url.endsWith('/login')) { mostrar('login'); throw new Error(dados.erro || 'Faça login de novo.'); }
    if (!r.ok) throw new Error(dados.erro || 'Algo deu errado. Tente de novo.');
    return dados;
  }

  let timerAviso;
  function avisar(texto, tipo = '', acao = null) {
    const a = $('[data-aviso]');
    const b = $('[data-aviso-acao]');
    $('[data-aviso-texto]').textContent = texto;
    a.className = `aviso ${tipo}`;
    b.hidden = !acao;
    b.onclick = acao ? () => { a.hidden = true; acao.fn(); } : null;
    if (acao) b.textContent = acao.rotulo;
    a.hidden = false;
    a.classList.remove('aviso--entra'); void a.offsetWidth; a.classList.add('aviso--entra');
    clearTimeout(timerAviso); timerAviso = setTimeout(() => (a.hidden = true), acao ? 9000 : 6000);
  }

  function mostrar(tela) {
    $$('main [data-tela]').forEach((s) => (s.hidden = s.dataset.tela !== tela));
    $('[data-logado]').hidden = tela === 'login' || tela === 'carregando';
    document.body.dataset.painel = tela;
    window.scrollTo(0, 0);
  }

  // Foto local (dados de exemplo) aparece pela versão já publicada no site.
  const miniatura = (f) => (/^(https:\/\/|\/)/.test(f) ? f : `/img/${f.replace(/\.[^.]+$/, '')}-480.webp`);

  const ICONE = {
    estrela: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>',
    copia: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
    abrir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg>',
  };

  // ---------- login ----------
  $('[data-form-login]').addEventListener('submit', async (e) => {
    e.preventDefault();
    const erro = $('[data-erro-login]'); erro.hidden = true;
    const btn = e.target.querySelector('button'); btn.disabled = true; btn.textContent = 'Entrando…';
    try {
      await api('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ senha: e.target.senha.value }) });
      e.target.reset();
      await carregar();
    } catch (err) { erro.textContent = err.message; erro.hidden = false; }
    btn.disabled = false; btn.textContent = 'Entrar';
  });
  $('[data-sair]').addEventListener('click', async () => {
    if (!podeSair()) return;
    await fetch('/api/login', { method: 'DELETE' });
    mostrar('login');
  });

  // ---------- lista ----------
  async function carregar() {
    mostrar('carregando');
    try {
      const d = await api('/api/imoveis');
      estado.imoveis = d.imoveis || []; estado.etag = d.etag;
      desenharLista(); mostrar('lista');
    } catch (err) {
      // Nunca deixa o painel preso na tela de carregamento: volta ao login com o motivo.
      mostrar('login');
      throw err;
    }
  }

  function desenharNumeros() {
    const ativos = estado.imoveis.filter((im) => st(im) === 'ativo');
    const numeros = [
      { n: ativos.length, t: 'no site' },
      { n: ativos.filter((im) => im.destaque).length, t: 'em destaque' },
      ...BONUS.map((b) => ({ n: ativos.filter((im) => noBonus(b, im)).length, t: `em ${b.menu || b.rotulo}`, url: b.url })),
    ];
    const semFoto = ativos.filter((im) => !im.fotos?.length).length;
    if (semFoto) numeros.push({ n: semFoto, t: semFoto === 1 ? 'sem foto' : 'sem foto', alerta: true });
    $('[data-numeros]').innerHTML = numeros.map((x) => `<div class="numero${x.alerta ? ' numero--alerta' : ''}"><strong>${x.n}</strong><span>${esc(x.t)}</span>${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">ver página</a>` : ''}</div>`).join('');
    const total = estado.imoveis.length;
    $('[data-resumo]').textContent = total ? `${plural(total, 'imóvel cadastrado', 'imóveis cadastrados')}. Toque em um imóvel para editar.` : 'Cadastre o primeiro imóvel para ele aparecer no site.';
  }

  function visiveis() {
    const termo = normal(estado.busca.trim());
    const itens = estado.imoveis.map((im, i) => ({ im, i }))
      .filter(({ im }) => estado.aba === 'todos' || st(im) === estado.aba)
      .filter(({ im }) => !termo || normal(`${im.titulo} ${im.bairro} ${im.cidade} ${im.tipo}`).includes(termo));
    const ordem = {
      destaque: (a, b) => Number(Boolean(b.im.destaque)) - Number(Boolean(a.im.destaque)) || a.i - b.i,
      maior: (a, b) => (b.im.valor || 0) - (a.im.valor || 0),
      menor: (a, b) => (a.im.valor || 0) - (b.im.valor || 0),
      az: (a, b) => String(a.im.titulo).localeCompare(String(b.im.titulo), 'pt-BR'),
    }[estado.ordem];
    return itens.sort(ordem);
  }

  function itemHtml({ im, i }, k) {
    const s = st(im);
    const selos = [
      im.principal ? '<span class="selo selo--destaque">Topo do site</span>' : im.destaque ? '<span class="selo selo--destaque">Destaque</span>' : '',
      ...BONUS.filter((b) => noBonus(b, im)).map((b) => `<span class="selo">${esc(b.menu || b.rotulo)}</span>`),
      estado.aba === 'todos' && s !== 'ativo' ? `<span class="selo selo--apagado">${STATUS[s]}</span>` : '',
      im.fotos?.length ? '' : '<span class="selo selo--alerta">Sem foto</span>',
    ].join('');
    return `<li class="item${estado.realce === i ? ' item--salvo' : ''}" style="--i:${Math.min(k, 12)}">
      <button type="button" class="item__abrir" data-editar="${i}">
        <span class="item__foto">${im.fotos?.[0] ? `<img src="${esc(miniatura(im.fotos[0]))}" alt="" loading="lazy">` : '<span class="sem">sem foto</span>'}${im.fotos?.length > 1 ? `<span class="item__qtd">${im.fotos.length}</span>` : ''}</span>
        <span class="item__texto">
          <span class="item__t">${esc(im.titulo)}</span>
          <span class="item__s">${esc([im.tipo, im.bairro].filter(Boolean).join(' · '))}</span>
          <span class="item__v">${moeda.format(im.valor || 0)}</span>
          ${selos ? `<span class="item__selos">${selos}</span>` : ''}
        </span>
      </button>
      <div class="item__acoes">
        <button type="button" class="icone${im.destaque ? ' icone--ligado' : ''}" data-acao="destaque" data-i="${i}" aria-pressed="${Boolean(im.destaque)}" title="${im.destaque ? 'Tirar do destaque' : 'Destacar no site'}">${ICONE.estrela}<span class="sr">${im.destaque ? 'Tirar do destaque' : 'Destacar no site'}</span></button>
        <select class="situacao situacao--${s}" data-acao="status" data-i="${i}" aria-label="Situação de ${esc(im.titulo)}">
          ${Object.entries(STATUS).map(([v, t]) => `<option value="${v}"${v === s ? ' selected' : ''}>${t}</option>`).join('')}
        </select>
        <button type="button" class="icone" data-acao="duplicar" data-i="${i}" title="Duplicar">${ICONE.copia}<span class="sr">Duplicar</span></button>
        ${s === 'ativo' && im.slug ? `<a class="icone" href="/imovel/${encodeURIComponent(im.slug)}/" target="_blank" rel="noopener" title="Ver no site">${ICONE.abrir}<span class="sr">Ver no site</span></a>` : ''}
      </div>
    </li>`;
  }

  function desenharLista() {
    ['ativo', 'pausado', 'vendido'].forEach((s) => ($(`[data-conta="${s}"]`).textContent = estado.imoveis.filter((i) => st(i) === s).length));
    $('[data-conta="todos"]').textContent = estado.imoveis.length;
    $$('[data-aba]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.aba === estado.aba)));
    desenharNumeros();
    const itens = visiveis();
    $('[data-lista]').innerHTML = itens.map(itemHtml).join('');
    const vazio = $('[data-vazio]');
    vazio.hidden = itens.length > 0;
    vazio.textContent = estado.busca ? 'Nenhum imóvel encontrado com essa busca.' : estado.aba === 'ativo' ? 'Nenhum imóvel no site ainda. Toque em "Novo imóvel" para começar.' : 'Nenhum imóvel aqui.';
    estado.realce = null;
  }

  $$('[data-aba]').forEach((b) => b.addEventListener('click', () => { estado.aba = b.dataset.aba; desenharLista(); }));
  $('[data-busca]').addEventListener('input', (e) => { estado.busca = e.target.value; desenharLista(); });
  $('[data-ordem]').addEventListener('change', (e) => { estado.ordem = e.target.value; desenharLista(); });
  $('[data-novo]').addEventListener('click', () => abrirEditor(-1));

  const lista = $('[data-lista]');
  lista.addEventListener('click', (e) => {
    const abrir = e.target.closest('[data-editar]');
    if (abrir) return abrirEditor(Number(abrir.dataset.editar));
    const acao = e.target.closest('button[data-acao]');
    if (!acao) return;
    const i = Number(acao.dataset.i);
    if (acao.dataset.acao === 'destaque') {
      const ligar = !estado.imoveis[i].destaque;
      alterarRapido(i, (im) => ({ ...im, destaque: ligar, ...(ligar ? {} : { principal: false }) }), ligar ? 'Imóvel destacado.' : 'Destaque removido.');
    }
    if (acao.dataset.acao === 'duplicar') duplicar(estado.imoveis[i]);
  });
  lista.addEventListener('change', (e) => {
    const sel = e.target.closest('select[data-acao="status"]');
    if (!sel) return;
    const i = Number(sel.dataset.i);
    const novo = sel.value;
    alterarRapido(i, (im) => ({ ...im, status: novo }), novo === 'ativo' ? 'Imóvel de volta no site.' : `Imóvel marcado como ${STATUS[novo].toLowerCase()}. Ele sai do site.`);
  });

  // Ações rápidas da lista: grava na hora e oferece desfazer.
  async function alterarRapido(i, mudar, msg) {
    if (estado.ocupado) return;
    estado.ocupado = true; lista.classList.add('lista--salvando');
    const anterior = estado.imoveis.map((im) => ({ ...im }));
    const nova = estado.imoveis.map((im, k) => (k === i ? mudar({ ...im }) : im));
    try {
      await gravar(nova, msg, { desfazer: anterior });
      estado.realce = i; desenharLista();
    } catch (err) { avisar(err.message, 'ruim'); desenharLista(); }
    estado.ocupado = false; lista.classList.remove('lista--salvando');
  }

  async function gravar(listaNova, msgOk, { desfazer = null } = {}) {
    const d = await api('/api/imoveis', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ imoveis: listaNova, etag: estado.etag }) });
    estado.imoveis = d.imoveis; estado.etag = d.etag;
    const texto = d.publicando ? `${msgOk} O site atualiza em uns 2 minutos.` : msgOk;
    avisar(texto, 'ok', desfazer ? { rotulo: 'Desfazer', fn: () => voltarPara(desfazer) } : null);
  }
  async function voltarPara(anterior) {
    try { await gravar(anterior, 'Alteração desfeita.'); desenharLista(); }
    catch (err) { avisar(err.message, 'ruim'); }
  }

  // ---------- editor ----------
  const form = $('[data-form-editor]');
  const CAMPOS = ['titulo', 'tipo', 'bairro', 'cidade', 'quartos', 'suites', 'banheiros', 'vagas', 'area', 'selo', 'descricao'];
  const NUMEROS = ['quartos', 'suites', 'banheiros', 'vagas', 'area'];
  let confirmarExclusao = false;
  let confirmarSaida = false;

  function abrirEditor(i, base = null) {
    estado.editando = i;
    const im = base || (i >= 0 ? estado.imoveis[i] : { cidade: 'Palhoça', status: 'ativo', fotos: [] });
    form.reset();
    CAMPOS.forEach((c) => (form[c].value = im[c] ?? (c === 'cidade' ? 'Palhoça' : '')));
    NUMEROS.forEach((c) => { if (!im[c]) form[c].value = ''; });
    form.valor.value = im.valor ? moeda.format(im.valor) : '';
    form.querySelector(`[name=status][value="${im.status || 'ativo'}"]`).checked = true;
    form.destaque.checked = Boolean(im.destaque);
    form.principal.checked = Boolean(im.principal);
    BONUS.forEach((b) => { const c = form.querySelector(`[name="bonus-${b.campo}"]`); if (c) c.checked = Boolean(im[b.campo]); });
    estado.fotos = [...(im.fotos || [])];
    desenharFotos();
    $('[data-titulo-editor]').textContent = base ? 'Cópia do imóvel' : i >= 0 ? 'Editar imóvel' : 'Novo imóvel';
    $('[data-excluir]').hidden = i < 0; $('[data-excluir]').textContent = 'Excluir'; confirmarExclusao = false;
    $('[data-duplicar]').hidden = i < 0;
    const ver = $('[data-ver-site]');
    ver.hidden = !(i >= 0 && im.slug && st(im) === 'ativo');
    if (!ver.hidden) ver.href = `/imovel/${encodeURIComponent(im.slug)}/`;
    $('[data-erro-editor]').hidden = true;
    $$('[aria-invalid]', form).forEach((c) => c.removeAttribute('aria-invalid'));
    $('[data-progresso]').hidden = true;
    estado.original = base ? '' : retrato();
    confirmarSaida = false; $('[data-voltar]').lastChild.textContent = ' Voltar';
    atualizar();
    mostrar('editor');
  }

  function duplicar(im) {
    const { slug, ...resto } = im;
    abrirEditor(-1, { ...resto, titulo: `${im.titulo} (cópia)`.slice(0, 90), status: 'pausado', destaque: false, principal: false });
    avisar('Cópia aberta como pausada. Ajuste o que mudar e salve.');
  }
  $('[data-duplicar]').addEventListener('click', () => {
    if (!podeSair()) return;
    duplicar(estado.imoveis[estado.editando]);
  });

  // Retrato do formulário, para saber se há alterações não salvas.
  const retrato = () => JSON.stringify([...new FormData(form).entries(), estado.fotos]);
  const sujo = () => $('[data-tela="editor"]').hidden === false && retrato() !== estado.original;
  function podeSair() {
    if (!sujo() || confirmarSaida) return true;
    confirmarSaida = true;
    $('[data-voltar]').lastChild.textContent = ' Sair sem salvar?';
    avisar('Você tem alterações não salvas. Toque de novo para sair sem salvar.', 'atencao');
    return false;
  }
  window.addEventListener('beforeunload', (e) => { if (sujo()) { e.preventDefault(); e.returnValue = ''; } });

  $('[data-voltar]').addEventListener('click', () => { if (podeSair()) { desenharLista(); mostrar('lista'); } });

  // valor formatado enquanto digita
  form.valor.addEventListener('input', () => { const v = numero(form.valor.value); form.valor.value = v ? moeda.format(v) : ''; });
  form.addEventListener('input', atualizar);
  form.addEventListener('change', atualizar);
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && !$('[data-tela="editor"]').hidden) { e.preventDefault(); form.requestSubmit(); }
  });

  function atualizar() {
    const v = numero(form.valor.value);
    BONUS.forEach((b) => {
      const dica = form.querySelector(`[data-bonus-dica="${b.campo}"]`);
      if (dica) dica.hidden = b.porValor ? !naFaixa(b, v) : !(b.valorMinimo && v >= b.valorMinimo);
    });
    const n = form.descricao.value.length;
    $('[data-conta-desc]').textContent = n ? `(${n} de 3000)` : '';
    $('[data-pendente]').hidden = !sujo();
    if (confirmarSaida && !sujo()) { confirmarSaida = false; $('[data-voltar]').lastChild.textContent = ' Voltar'; }
    desenharPrevia();
  }

  function desenharPrevia() {
    const f = (c) => form[c].value.trim();
    const status = form.querySelector('[name=status]:checked').value;
    const specs = [
      Number(f('quartos')) ? plural(Number(f('quartos')), 'quarto', 'quartos') : '',
      Number(f('vagas')) ? plural(Number(f('vagas')), 'vaga', 'vagas') : '',
      Number(f('area')) ? `${Number(f('area'))} m²` : '',
    ].filter(Boolean);
    const capa = estado.fotos[0];
    $('[data-previa]').innerHTML = `
      <div class="previa__foto">${capa ? `<img src="${esc(miniatura(capa))}" alt="">` : '<span class="sem">A capa aparece aqui</span>'}
        ${f('selo') ? `<span class="previa__tag">${esc(f('selo'))}</span>` : ''}
        ${form.destaque.checked ? '<span class="previa__destaque">★ Destaque</span>' : ''}
      </div>
      <div class="previa__corpo">
        <p class="previa__local">${esc([f('bairro'), f('cidade')].filter(Boolean).join(', ') || 'Bairro, cidade')}</p>
        <p class="previa__titulo">${esc(f('titulo') || 'Título do anúncio')}</p>
        <p class="previa__valor">${numero(form.valor.value) ? moeda.format(numero(form.valor.value)) : 'R$ 0'}</p>
        ${specs.length ? `<p class="previa__specs">${specs.map((s) => `<span>${esc(s)}</span>`).join('')}</p>` : ''}
      </div>
      ${status !== 'ativo' ? `<p class="previa__fora">${STATUS[status]}: não aparece no site.</p>` : ''}`;
  }

  // ---------- fotos ----------
  function desenharFotos() {
    const n = estado.fotos.length;
    $('[data-fotos]').innerHTML = estado.fotos.map((f, i) => `<li class="foto" draggable="true" data-foto="${i}">
      <img src="${esc(miniatura(f))}" alt="Foto ${i + 1}" draggable="false">
      ${i === 0 ? '<span class="foto__capa">Capa</span>' : `<button type="button" class="foto__usar" data-capa="${i}">Usar como capa</button>`}
      <div class="foto__ctrl">
        <button type="button" data-mover="${i}" data-dir="-1" aria-label="Mover foto ${i + 1} para a esquerda" ${i === 0 ? 'disabled' : ''}>←</button>
        <button type="button" data-remover="${i}" aria-label="Remover foto ${i + 1}">✕</button>
        <button type="button" data-mover="${i}" data-dir="1" aria-label="Mover foto ${i + 1} para a direita" ${i === n - 1 ? 'disabled' : ''}>→</button>
      </div></li>`).join('');
    atualizar();
  }
  const fotosEl = $('[data-fotos]');
  fotosEl.addEventListener('click', (e) => {
    const m = e.target.closest('[data-mover]'); const r = e.target.closest('[data-remover]'); const c = e.target.closest('[data-capa]');
    if (m) { const i = Number(m.dataset.mover), j = i + Number(m.dataset.dir); [estado.fotos[i], estado.fotos[j]] = [estado.fotos[j], estado.fotos[i]]; desenharFotos(); }
    if (r) { estado.fotos.splice(Number(r.dataset.remover), 1); desenharFotos(); }
    if (c) { const [f] = estado.fotos.splice(Number(c.dataset.capa), 1); estado.fotos.unshift(f); desenharFotos(); }
  });

  // arrastar para reordenar (computador)
  let arrastando = null;
  fotosEl.addEventListener('dragstart', (e) => {
    const li = e.target.closest('[data-foto]'); if (!li) return;
    arrastando = Number(li.dataset.foto);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/x-foto', String(arrastando));
    li.classList.add('foto--arrastando');
  });
  fotosEl.addEventListener('dragend', () => { arrastando = null; $$('.foto', fotosEl).forEach((l) => l.classList.remove('foto--arrastando', 'foto--alvo')); });
  fotosEl.addEventListener('dragover', (e) => {
    if (arrastando === null) return;
    const li = e.target.closest('[data-foto]'); if (!li) return;
    e.preventDefault();
    $$('.foto', fotosEl).forEach((l) => l.classList.toggle('foto--alvo', l === li && Number(l.dataset.foto) !== arrastando));
  });
  fotosEl.addEventListener('drop', (e) => {
    if (arrastando === null) return;
    const li = e.target.closest('[data-foto]'); if (!li) return;
    e.preventDefault(); e.stopPropagation();
    const para = Number(li.dataset.foto);
    const [f] = estado.fotos.splice(arrastando, 1);
    estado.fotos.splice(para, 0, f);
    arrastando = null; desenharFotos();
  });

  // soltar arquivos do computador na área de fotos
  const zona = $('[data-zona-fotos]');
  const temArquivos = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
  zona.addEventListener('dragover', (e) => { if (temArquivos(e)) { e.preventDefault(); zona.classList.add('zona--ativa'); } });
  zona.addEventListener('dragleave', (e) => { if (!zona.contains(e.relatedTarget)) zona.classList.remove('zona--ativa'); });
  zona.addEventListener('drop', (e) => {
    if (!temArquivos(e)) return;
    e.preventDefault(); zona.classList.remove('zona--ativa');
    enviarFotos([...e.dataTransfer.files]);
  });

  // Reduz a foto no próprio aparelho antes de enviar (máx. 2000 px, JPEG).
  async function reduzir(arquivo) {
    const bmp = await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
    const escala = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * escala); c.height = Math.round(bmp.height * escala);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close?.();
    return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85));
  }
  $('[data-input-fotos]').addEventListener('change', (e) => { const arquivos = [...e.target.files]; e.target.value = ''; enviarFotos(arquivos); });

  async function enviarFotos(todos) {
    const arquivos = todos.filter((a) => a.type.startsWith('image/'));
    if (!arquivos.length) { avisar('Escolha arquivos de imagem (JPG, PNG ou WEBP).', 'ruim'); return; }
    const prog = $('[data-progresso]'); const barra = $('[data-progresso-barra]'); const texto = $('[data-progresso-texto]');
    prog.hidden = false; prog.classList.remove('progresso--feito');
    const salvar = $('[data-salvar]'); salvar.disabled = true;
    let falhas = 0;
    for (const [k, arq] of arquivos.entries()) {
      texto.textContent = `Enviando foto ${k + 1} de ${arquivos.length}…`;
      barra.style.width = `${(k / arquivos.length) * 100}%`;
      try {
        const blob = await reduzir(arq);
        const { url } = await api('/api/foto', { method: 'POST', headers: { 'content-type': 'image/jpeg' }, body: blob });
        estado.fotos.push(url); desenharFotos();
      } catch (err) { falhas++; console.error(err); }
    }
    barra.style.width = '100%'; prog.classList.add('progresso--feito');
    texto.textContent = falhas ? `${plural(falhas, 'foto não foi enviada', 'fotos não foram enviadas')}. Tente de novo.` : 'Fotos enviadas. Lembre de salvar.';
    salvar.disabled = false;
  }

  // ---------- salvar e excluir ----------
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const erro = $('[data-erro-editor]'); erro.hidden = true;
    const faltando = ['titulo', 'tipo', 'valor', 'bairro', 'cidade'].filter((c) => (c === 'valor' ? !numero(form.valor.value) : !form[c].value.trim()));
    $$('[aria-invalid]', form).forEach((c) => c.removeAttribute('aria-invalid'));
    if (faltando.length) {
      faltando.forEach((c) => form[c].setAttribute('aria-invalid', 'true'));
      erro.textContent = 'Preencha título, tipo, valor, bairro e cidade.'; erro.hidden = false;
      form[faltando[0]].focus();
      return;
    }
    const antigo = estado.editando >= 0 ? estado.imoveis[estado.editando] : {};
    const im = { ...antigo };
    CAMPOS.forEach((c) => (im[c] = NUMEROS.includes(c) ? Number(form[c].value) || 0 : form[c].value.trim()));
    im.valor = numero(form.valor.value);
    im.status = form.querySelector('[name=status]:checked').value;
    im.principal = form.principal.checked;
    im.destaque = form.destaque.checked || im.principal;
    BONUS.forEach((b) => { const c = form.querySelector(`[name="bonus-${b.campo}"]`); if (c) im[b.campo] = c.checked; });
    im.fotos = [...estado.fotos];
    // só um destaque principal: marcar este tira a marca dos outros
    const nova = im.principal ? estado.imoveis.map((x) => (x.principal ? { ...x, principal: false } : x)) : [...estado.imoveis];
    if (estado.editando >= 0) nova[estado.editando] = im; else nova.unshift(im);
    const btn = $('[data-salvar]'); btn.disabled = true; btn.textContent = 'Salvando…';
    try {
      await gravar(nova, im.fotos.length ? 'Imóvel salvo.' : 'Imóvel salvo, mas ainda sem foto.');
      estado.original = retrato();
      if (estado.aba !== 'todos') estado.aba = im.status;
      estado.realce = estado.editando >= 0 ? estado.editando : 0;
      desenharLista(); mostrar('lista');
    } catch (err) { erro.textContent = err.message; erro.hidden = false; }
    btn.disabled = false; btn.textContent = 'Salvar';
  });

  $('[data-excluir]').addEventListener('click', async (e) => {
    if (!confirmarExclusao) { confirmarExclusao = true; e.target.textContent = 'Toque de novo para excluir'; return; }
    const anterior = estado.imoveis.map((im) => ({ ...im }));
    const nova = estado.imoveis.filter((_, i) => i !== estado.editando);
    try { await gravar(nova, 'Imóvel excluído.', { desfazer: anterior }); estado.original = retrato(); desenharLista(); mostrar('lista'); }
    catch (err) { avisar(err.message, 'ruim'); }
  });

  // ---------- início ----------
  $('[data-bonus-campos]').innerHTML = BONUS.map((b) => b.porValor
    ? `<div class="chave chave--auto"><span><strong>${esc(b.menu || b.rotulo)}</strong><small>${esc(b.rotulo)}</small><small class="chave__nota" data-bonus-dica="${esc(b.campo)}" hidden>Pelo valor, este imóvel entra nesta página.</small></span></div>`
    : `<label class="chave"><input type="checkbox" name="bonus-${esc(b.campo)}"><span class="chave__trilho" aria-hidden="true"></span><span><strong>${esc(b.menu || b.rotulo)}</strong><small>${esc(b.rotulo)}</small><small class="chave__nota" data-bonus-dica="${esc(b.campo)}" hidden>Pelo valor, este imóvel já entra nesta página.</small></span></label>`).join('');
  $('#bairros').innerHTML = (window.BAIRROS || []).map((b) => `<option>${esc(b)}</option>`).join('');
  fetch('/api/login').then((r) => r.json()).then((d) => (d.logado ? carregar() : mostrar('login'))).catch((err) => {
    mostrar('login');
    if (err?.message) { const e = $('[data-erro-login]'); e.textContent = err.message; e.hidden = false; }
  });
})();
