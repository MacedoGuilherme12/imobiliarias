// Painel de anúncios: login, lista, cadastro/edição de imóveis e envio de fotos.
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  const numero = (s) => Number(String(s).replace(/\D/g, '')) || 0;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // Página bônus do corretor (alto padrão ou Minha Casa, Minha Vida): campo extra no formulário.
  const BONUS = [].concat(window.BONUS || []);
  let estado = { imoveis: [], etag: null, aba: 'ativo', editando: -1, fotos: [] };

  // ---------- util ----------
  async function api(url, opcoes = {}) {
    const r = await fetch(url, { credentials: 'same-origin', ...opcoes, headers: { 'x-painel': '1', ...(opcoes.headers || {}) } });
    const dados = await r.json().catch(() => ({}));
    if (r.status === 401 && !url.endsWith('/login')) { mostrar('login'); throw new Error(dados.erro || 'Faça login de novo.'); }
    if (!r.ok) throw new Error(dados.erro || 'Algo deu errado. Tente de novo.');
    return dados;
  }
  let timerAviso;
  function avisar(texto, tipo = '') {
    const a = $('[data-aviso]');
    a.textContent = texto; a.className = `aviso ${tipo}`; a.hidden = false;
    clearTimeout(timerAviso); timerAviso = setTimeout(() => (a.hidden = true), 6000);
  }
  function mostrar(tela) {
    $$('[data-tela]').forEach((s) => (s.hidden = s.dataset.tela !== tela));
    $('[data-logado]').hidden = tela === 'login';
    window.scrollTo(0, 0);
  }
  // Foto local (dados de exemplo) aparece pela versão já publicada no site.
  const miniatura = (f) => (/^(https:\/\/|\/)/.test(f) ? f : `/img/${f.replace(/\.[^.]+$/, '')}-480.webp`);

  // ---------- login ----------
  $('[data-form-login]').addEventListener('submit', async (e) => {
    e.preventDefault();
    const erro = $('[data-erro-login]'); erro.hidden = true;
    const btn = e.target.querySelector('button'); btn.disabled = true;
    try {
      await api('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ senha: e.target.senha.value }) });
      e.target.reset();
      await carregar();
    } catch (err) { erro.textContent = err.message; erro.hidden = false; }
    btn.disabled = false;
  });
  $('[data-sair]').addEventListener('click', async () => { await fetch('/api/login', { method: 'DELETE' }); mostrar('login'); });

  // ---------- lista ----------
  async function carregar() {
    const d = await api('/api/imoveis');
    estado.imoveis = d.imoveis; estado.etag = d.etag;
    desenharLista(); mostrar('lista');
  }
  function desenharLista() {
    const st = (im) => im.status || 'ativo';
    ['ativo', 'pausado', 'vendido'].forEach((s) => ($(`[data-conta="${s}"]`).textContent = estado.imoveis.filter((i) => st(i) === s).length));
    $$('[data-aba]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.aba === estado.aba)));
    const itens = estado.imoveis.map((im, i) => ({ im, i })).filter(({ im }) => st(im) === estado.aba);
    $('[data-lista]').innerHTML = itens.map(({ im, i }) => `<li><button type="button" class="item" data-editar="${i}">
      ${im.fotos?.[0] ? `<img src="${esc(miniatura(im.fotos[0]))}" alt="" loading="lazy">` : '<span class="sem"></span>'}
      <span><p class="item__t">${esc(im.titulo)}</p><p class="item__s">${esc(im.bairro)}, ${esc(im.cidade)}</p>
      <p class="item__v">${moeda.format(im.valor || 0)} ${im.destaque ? '<span class="estrela">★ Destaque</span>' : ''}</p></span></button></li>`).join('');
    $('[data-vazio]').hidden = itens.length > 0;
  }
  $$('[data-aba]').forEach((b) => b.addEventListener('click', () => { estado.aba = b.dataset.aba; desenharLista(); }));
  $('[data-lista]').addEventListener('click', (e) => { const b = e.target.closest('[data-editar]'); if (b) abrirEditor(Number(b.dataset.editar)); });
  $('[data-novo]').addEventListener('click', () => abrirEditor(-1));

  // ---------- editor ----------
  const form = $('[data-form-editor]');
  const CAMPOS = ['titulo', 'tipo', 'bairro', 'cidade', 'quartos', 'suites', 'banheiros', 'vagas', 'area', 'selo', 'descricao'];
  let confirmarExclusao = false;

  function abrirEditor(i) {
    estado.editando = i;
    const im = i >= 0 ? estado.imoveis[i] : { cidade: 'Palhoça', status: 'ativo', fotos: [] };
    form.reset();
    CAMPOS.forEach((c) => (form[c].value = im[c] ?? (c === 'cidade' ? 'Palhoça' : '')));
    form.valor.value = im.valor ? moeda.format(im.valor) : '';
    form.querySelector(`[name=status][value="${im.status || 'ativo'}"]`).checked = true;
    form.destaque.checked = Boolean(im.destaque);
    BONUS.forEach((b) => { const c = form.querySelector(`[name="bonus-${b.campo}"]`); if (c) c.checked = Boolean(im[b.campo]); });
    estado.fotos = [...(im.fotos || [])];
    desenharFotos();
    $('[data-titulo-editor]').textContent = i >= 0 ? 'Editar imóvel' : 'Novo imóvel';
    $('[data-excluir]').hidden = i < 0; $('[data-excluir]').textContent = 'Excluir imóvel'; confirmarExclusao = false;
    $('[data-erro-editor]').hidden = true;
    mostrar('editor');
  }
  form.valor.addEventListener('input', () => { const v = numero(form.valor.value); form.valor.value = v ? moeda.format(v) : ''; });
  $('[data-voltar]').addEventListener('click', () => { desenharLista(); mostrar('lista'); });

  function desenharFotos() {
    const n = estado.fotos.length;
    $('[data-fotos]').innerHTML = estado.fotos.map((f, i) => `<li class="foto">
      <img src="${esc(miniatura(f))}" alt="Foto ${i + 1}">
      ${i === 0 ? '<span class="foto__capa">Capa</span>' : ''}
      <div class="foto__ctrl">
        <button type="button" data-mover="${i}" data-dir="-1" aria-label="Mover para a esquerda" ${i === 0 ? 'disabled' : ''}>←</button>
        <button type="button" data-remover="${i}" aria-label="Remover foto">✕</button>
        <button type="button" data-mover="${i}" data-dir="1" aria-label="Mover para a direita" ${i === n - 1 ? 'disabled' : ''}>→</button>
      </div></li>`).join('');
  }
  $('[data-fotos]').addEventListener('click', (e) => {
    const m = e.target.closest('[data-mover]'); const r = e.target.closest('[data-remover]');
    if (m) { const i = Number(m.dataset.mover), j = i + Number(m.dataset.dir); [estado.fotos[i], estado.fotos[j]] = [estado.fotos[j], estado.fotos[i]]; desenharFotos(); }
    if (r) { estado.fotos.splice(Number(r.dataset.remover), 1); desenharFotos(); }
  });

  // Reduz a foto no próprio celular antes de enviar (máx. 2000 px, JPEG).
  async function reduzir(arquivo) {
    const bmp = await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
    const escala = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * escala); c.height = Math.round(bmp.height * escala);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close?.();
    return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85));
  }
  $('[data-input-fotos]').addEventListener('change', async (e) => {
    const arquivos = [...e.target.files]; e.target.value = '';
    const prog = $('[data-progresso]'); prog.hidden = false;
    const salvar = $('[data-salvar]'); salvar.disabled = true;
    let falhas = 0;
    for (const [k, arq] of arquivos.entries()) {
      prog.textContent = `Enviando foto ${k + 1} de ${arquivos.length}…`;
      try {
        const blob = await reduzir(arq);
        const { url } = await api('/api/foto', { method: 'POST', headers: { 'content-type': 'image/jpeg' }, body: blob });
        estado.fotos.push(url); desenharFotos();
      } catch (err) { falhas++; console.error(err); }
    }
    prog.textContent = falhas ? `${falhas} foto(s) não foram enviadas. Tente de novo.` : 'Fotos enviadas. Lembre de salvar.';
    salvar.disabled = false;
  });

  async function gravar(lista, msgOk) {
    const d = await api('/api/imoveis', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ imoveis: lista, etag: estado.etag }) });
    estado.imoveis = d.imoveis; estado.etag = d.etag;
    avisar(d.publicando ? `${msgOk} O site atualiza em uns 2 minutos.` : `${msgOk}`, 'ok');
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const erro = $('[data-erro-editor]'); erro.hidden = true;
    const faltando = ['titulo', 'tipo', 'bairro', 'cidade'].filter((c) => !form[c].value.trim());
    if (faltando.length || !numero(form.valor.value)) { erro.textContent = 'Preencha título, tipo, valor, bairro e cidade.'; erro.hidden = false; return; }
    const antigo = estado.editando >= 0 ? estado.imoveis[estado.editando] : {};
    const im = { ...antigo };
    CAMPOS.forEach((c) => (im[c] = ['quartos', 'suites', 'banheiros', 'vagas', 'area'].includes(c) ? Number(form[c].value) || 0 : form[c].value.trim()));
    im.valor = numero(form.valor.value);
    im.status = form.querySelector('[name=status]:checked').value;
    im.destaque = form.destaque.checked;
    BONUS.forEach((b) => { const c = form.querySelector(`[name="bonus-${b.campo}"]`); if (c) im[b.campo] = c.checked; });
    im.fotos = [...estado.fotos];
    const lista = [...estado.imoveis];
    if (estado.editando >= 0) lista[estado.editando] = im; else lista.unshift(im);
    const btn = $('[data-salvar]'); btn.disabled = true; btn.textContent = 'Salvando…';
    try {
      await gravar(lista, 'Imóvel salvo.');
      estado.aba = im.status; desenharLista(); mostrar('lista');
    } catch (err) { erro.textContent = err.message; erro.hidden = false; }
    btn.disabled = false; btn.textContent = 'Salvar';
  });

  $('[data-excluir]').addEventListener('click', async (e) => {
    if (!confirmarExclusao) { confirmarExclusao = true; e.target.textContent = 'Toque de novo para excluir'; return; }
    const lista = estado.imoveis.filter((_, i) => i !== estado.editando);
    try { await gravar(lista, 'Imóvel excluído.'); desenharLista(); mostrar('lista'); }
    catch (err) { avisar(err.message, 'ruim'); }
  });

  // ---------- início ----------
  $('[data-bonus-campos]').innerHTML = BONUS.map((b) => `<label class="check"><input type="checkbox" name="bonus-${esc(b.campo)}"> <span>${esc(b.rotulo)}</span></label>`).join('');
  $('#bairros').innerHTML = (window.BAIRROS || []).map((b) => `<option>${esc(b)}</option>`).join('');
  fetch('/api/login').then((r) => r.json()).then((d) => (d.logado ? carregar() : mostrar('login'))).catch(() => mostrar('login'));
})();
