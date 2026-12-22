{
const root = document.getElementById('app');
const PARAMS = new URLSearchParams(location.search);
const API = (window.CONFIG && window.CONFIG.API_URL || '').trim();
const DEMO = !API;

/* ---------- Site ou aplicativo? ---------- */
const INSTALADO = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const PREVIA = !INSTALADO && PARAMS.get('app') === '1';
const APP = INSTALADO || PREVIA;
document.body.classList.toggle('app', APP);
document.body.classList.toggle('previa', PREVIA);

/* ---------- Qual painel e quem está logado ---------- */
const PAINEL = document.body.dataset.painel === 'equipe' ? 'equipe' : 'menina';
const SESSAO_KEY = 'sEDS_sessao_' + PAINEL + (DEMO ? '_demo' : '');
let CHAVE = '';  // código da sessão, recebido no login
try { CHAVE = localStorage.getItem(SESSAO_KEY) || ''; } catch (e) {}
let MODO = 'nada';
function definirSessao(sessao) {
  CHAVE = sessao || '';
  MODO = CHAVE ? (PAINEL === 'equipe' ? 'admin' : 'influ') : 'nada';
  try { if (CHAVE) localStorage.setItem(SESSAO_KEY, CHAVE); else localStorage.removeItem(SESSAO_KEY); } catch (e) {}
}
definirSessao(CHAVE);
const PAINEL_KEY = 'sEDS_painel' + (DEMO ? '_demo' : '');
const chaveDe = painel => 'sEDS_sessao_' + painel + (DEMO ? '_demo' : '');
const paginaDe = painel => (painel === 'equipe' ? 'equipe.html' : 'index.html') + location.search;
function lembrarPainel(painel) { try { localStorage.setItem(PAINEL_KEY, painel); } catch (e) {} }
function irPainel(painel) { lembrarPainel(painel); location.href = paginaDe(painel); }
let redirecionando = false;
try {
  if (PAINEL === 'menina' && !CHAVE && localStorage.getItem(PAINEL_KEY) === 'equipe' && localStorage.getItem(chaveDe('equipe'))) {
    redirecionando = true; location.replace(paginaDe('equipe'));
  }
} catch (e) {}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
/* ---------- Constantes ---------- */
const GRUPOS = ['SuperEDS Reality Maxton', 'SuperEDS'];
const GRUPO_ICONE = ['brilho', 'gota'];
const I = nome => window.ICONE(nome);
// datas guardadas como AAAA-MM-DD aparecem como DD/MM/AAAA
const dataBR = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v.split('-').reverse().join('/') : (v || '');
const selo = e => e.atraso > 0 ? h('span', {class: 'atraso'}, I('alerta'), ' Atrasado ' + e.atraso + (e.atraso === 1 ? ' dia' : ' dias')) : null;
const ORDEM = ['Reels 1', 'Reels 2', 'TikTok 1', 'TikTok 2'];
const CURTO = {'Reels 1':'R1', 'Reels 2':'R2', 'TikTok 1':'T1', 'TikTok 2':'T2'};
const STATUS = ['Aguardando envio', 'Em análise', 'Ajustes', 'Aprovado', 'Publicado'];
const CLS = {'Aguardando envio':'cinza','Em análise':'amarelo','Ajustes':'laranja','Aprovado':'verde','Publicado':'azul'};
const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const TXT_INFLU = {
  'Aguardando envio': 'Suba o vídeo na pasta do Drive, com o arquivo nomeado conforme o canal, e cole o link abaixo.',
  'Em análise': 'A equipe está analisando. O retorno chega aqui em até 5 dias úteis. Avise no grupo oficial do time que você enviou.',
  'Ajustes': 'A equipe pediu ajustes. Faça as alterações e envie o novo link.',
  'Aprovado': 'Aprovado! Pode postar. Depois, cole aqui o link da postagem.',
  'Publicado': 'Publicado. Obrigada!'
};

/* ---------- Estado ---------- */
let mes = mesAtual(), aba = 0, filtro = '', busca = '', dados = null, sujo = false, ocupado = false;
let tela = 'painel';  // equipe: painel | revisar | adicionar | equipe — menina: painel | briefing
let ficha = null;     // token da menina aberta no painel lateral
let abertos = {};     // id da entrega com caixa de ajuste aberta
let editando = {};    // id da entrega com edição de links aberta
let toggles = {};     // (menina) entregas abertas/fechadas
let verTodos = false; // (equipe) mostrar todos os envios, não só os pendentes
let acessos = null;   // senhas recém-criadas (só aparecem uma vez)
let login = '';
function mesAtual() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
function nomeMes(m) { const p = m.split('-'); return MESES[+p[1] - 1] + ' ' + p[0]; }
function listaMeses() {
  const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 3);
  const out = [];
  for (let i = 0; i < 16; i++) { out.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')); d.setMonth(d.getMonth() + 1); }
  return out;
}
function h(tag, props) {
  const e = document.createElement(tag);
  if (props) for (const k in props) {
    const v = props[k];
    if (v === null || v === undefined || v === false) continue;
    if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'value') e.value = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (let i = 2; i < arguments.length; i++) add(e, arguments[i]);
  return e;
}
function add(e, c) {
  if (c === null || c === undefined || c === false) return;
  if (Array.isArray(c)) { c.forEach(x => add(e, x)); return; }
  e.append(c instanceof Node ? c : document.createTextNode(String(c)));
}
const ehLink = u => /^https?:\/\//i.test(u || '');
function lnk(u, t) { return ehLink(u) ? h('a', {class: 'link', href: u, target: '_blank', rel: 'noopener'}, I('abrir'), t) : null; }
function tag(s, texto) { return h('span', {class: 'tag ' + (CLS[s] || 'cinza'), title: s}, texto || s); }
function ordenar(es) { return es.slice().sort((a, b) => ORDEM.indexOf(a.entrega) - ORDEM.indexOf(b.entrega)); }
function progresso(es) {
  const pub = es.filter(e => e.status === 'Publicado').length;
  return h('span', {class: 'progresso'}, h('span', {class: 'trilho'}, h('i', {style: 'width:' + (pub / 4 * 100) + '%'})), pub + '/4');
}
function prop(icone, nome, valor) {
  return h('div', {class: 'prop'}, h('span', {class: 'prop-nome'}, I(icone), nome), h('div', {class: 'prop-valor'}, valor));
}
function callout(icone, classe) {
  return h('div', {class: 'callout ' + (classe || '')}, I(icone),
    h('div', null, Array.prototype.slice.call(arguments, 2)));
}

/* ---------- Widgets do painel ---------- */
function anel(valor, total) {
  const pct = total ? Math.round(valor / total * 100) : 0;
  return h('div', {class: 'anel', style: '--pct:' + pct, role: 'img', 'aria-label': pct + '% publicado'}, h('span', null, pct + '%'));
}
function widget(classe, rotulo, valor, detalhe, ir) {
  return h(ir ? 'button' : 'div', {class: 'widget ' + classe, onclick: ir},
    h('span', {class: 'widget-rotulo'}, rotulo),
    h('span', {class: 'widget-valor'}, valor),
    h('span', {class: 'widget-detalhe'}, detalhe));
}

/* ---------- Comunicação com o Google Apps Script ---------- */
const SEM_SINCRONIA = ['dadosEquipe', 'dadosInflu', 'entrar', 'sair', 'lerAvisos', 'sincronizar', 'baixarPdf'];
let pendentes = 0;
function ocupando(n) { pendentes += n; document.body.classList.toggle('carregando', pendentes > 0); }
async function pedir(fn, args) {
  let r;
  try {
    // text/plain evita a checagem prévia (CORS) que o Apps Script não aceita
    const resp = await fetch(API, { method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify({ fn: fn, args: args }), keepalive: fn === 'sincronizar' });
    r = await resp.json();
  } catch (e) {
    throw new Error('Sem conexão com o servidor. Verifique a internet e tente de novo.');
  }
  if (!r.ok) throw new Error(r.erro);
  return r.dados;
}
// atualiza as abas da planilha por fora, sem fazer a pessoa esperar
function sincronizar(sessao) { if (!DEMO) pedir('sincronizar', [sessao]).catch(() => {}); }
async function chamar(fn) {
  const args = Array.prototype.slice.call(arguments, 1);
  if (DEMO) return window.DEMO.chamar(fn, args);
  ocupando(1);
  try {
    const d = await pedir(fn, args);
    if (SEM_SINCRONIA.indexOf(fn) < 0) sincronizar(args[0]);
    return d;
  } finally { ocupando(-1); }
}

/* ---------- Última tela guardada no aparelho (abre na hora) ---------- */
const DADOS_KEY = 'sEDS_dados_' + PAINEL + (DEMO ? '_demo' : '');
function guardar(d, m, sessao) { try { localStorage.setItem(DADOS_KEY, JSON.stringify({s: sessao.slice(-24), mes: m, d: d})); } catch (e) {} }
function guardado() {
  try { const g = JSON.parse(localStorage.getItem(DADOS_KEY)); return g && g.s === CHAVE.slice(-24) && g.mes === mes ? g.d : null; } catch (e) { return null; }
}
function esquecer() { try { localStorage.removeItem(DADOS_KEY); } catch (e) {} }
let versao = 0, ultimaCarga = 0, sincronizou = false;
function toast(msg, erro) {
  const t = h('div', {class: 'toast' + (erro ? ' err' : ''), role: 'status'}, msg);
  document.body.append(t);
  setTimeout(() => t.remove(), erro ? 6000 : 2800);
}
function msgErro(e) { return (e && e.message ? e.message : String(e)).replace(/^Error:\s*/, '').replace(/^Exception:\s*/, ''); }
function marcarSujo() { sujo = true; }
function avatar(f, classe) {
  return /^data:image\/jpeg;base64,/.test(f.foto || '')
    ? h('img', {class: 'avatar ' + (classe || ''), src: f.foto, alt: ''})
    : h('span', {class: 'avatar ' + (classe || ''), 'aria-hidden': 'true'}, f.nome.charAt(0).toUpperCase());
}

async function carregar(silencioso) {
  if (ocupado) return;
  if (MODO === 'nada') { render(); return; }
  const pedido = mes, sessao = CHAVE, minha = versao;
  if (!dados) {
    const antes = guardado();
    if (antes) { dados = antes; render(); silencioso = 'auto'; }
  }  try {
    const d = MODO === 'admin' ? await chamar('dadosEquipe', sessao, pedido) : await chamar('dadosInflu', sessao, pedido);
    if (pedido !== mes || sessao !== CHAVE || minha !== versao) return;
    ultimaCarga = Date.now();
    guardar(d, pedido, sessao);
    if (!sincronizou) { sincronizou = true; if (MODO === 'admin') sincronizar(sessao); }    // atualização automática não apaga o que a pessoa começou a digitar
    if (silencioso === 'auto' && (sujo || digitando())) return;
    dados = d;
    sujo = false;
    render();
    if (window.TUTORIAL && !(d.eu && d.eu.semNome)) window.TUTORIAL.primeiraVez(PAINEL);
  } catch (e) {
    if (/Sessão expirada/.test(msgErro(e))) { encerrar(msgErro(e)); return; }
    if (!silencioso || !dados) telaErro(msgErro(e));
  }
}
function encerrar(aviso) {
  definirSessao('');
  esquecer();
  dados = null; ficha = null; tela = 'painel';
  render();
  if (aviso) toast(aviso, true);
}
function sairDaConta() {
  try { localStorage.setItem('sEDS_saiu', '1'); } catch (e) {}
  acessos = null;
  chamar('sair', CHAVE).catch(() => {});
  encerrar();
}
async function acao(btn, fn, args, ok) {
  if (ocupado) return;
  ocupado = true; versao++;
  if (btn) btn.disabled = true;
  try {
    await chamar.apply(null, [fn].concat(args));
    if (ok) toast(ok);
    sujo = false;
    ocupado = false;
    if (DEMO) await carregar(true); else carregar(true);
    return true;
  } catch (e) {
    toast(msgErro(e), true);
    return false;
  } finally {
    ocupado = false;
    if (btn && btn.isConnected) btn.disabled = false;
  }
}
function digitando() { const a = document.activeElement; return !!a && /INPUT|TEXTAREA|SELECT/.test(a.tagName); }
function atualizarSozinho() {
  if (!sujo && !ocupado && !digitando() && !document.hidden && !pendentes && dados) carregar('auto');
}
setInterval(atualizarSozinho, 90000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - ultimaCarga > 30000) atualizarSozinho(); });

/* ---------- Estrutura da página ---------- */
function irPara(t, grupo) {
  tela = t; ficha = null; sujo = false;
  if (grupo !== undefined) { aba = grupo; filtro = ''; busca = ''; }
  render(); window.scrollTo(0, 0);
}
function fecharFicha() { ficha = null; abertos = {}; sujo = false; render(); }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && ficha && !document.querySelector('.tutorial')) fecharFicha(); });

function seletorMes() {
  return h('select', {class: 'discreto', 'aria-label': 'Mês', onchange: e => { mes = e.target.value; dados = null; abertos = {}; toggles = {}; ficha = null; telaCarregando(); carregar(); }},
    listaMeses().map(m => h('option', {value: m, selected: m === mes}, APP ? nomeMes(m).slice(0, 3) + ' ' + m.slice(0, 4) : nomeMes(m))));
}
function faixaDemo() {
  if (!DEMO) return null;
  const q = PREVIA ? '?app=1' : '';
  return h('div', {class: 'demo'}, h('span', null, 'Demonstração'),
    h('a', {href: 'equipe.html' + q}, 'Painel da equipe'),
    h('a', {href: 'index.html' + q}, 'Painel das meninas'),
    h('a', {href: location.pathname + (PREVIA ? '' : '?app=1')}, PREVIA ? 'Ver como site' : 'Ver como app'));
}
function itemNav(it) {
  return h('button', {class: 'nav-item' + (it.on ? ' on' : ''), 'aria-current': it.on ? 'page' : null, onclick: it.ir},
    h('span', {class: 'nav-icone'}, I(it.icone)),
    h('span', {class: 'nav-texto'}, APP ? (it.curto || it.nome) : it.nome),
    it.n ? h('span', {class: 'contador'}, it.n) : null);
}
/* pagina: { trilha, icone, titulo, sub, conteudo, secoes: [[rótulo, itens]], rodape, painel } */
function montar(p) {
  const anterior = root.querySelector('.ficha-corpo');
  const rolagem = anterior ? anterior.scrollTop : 0;

  const topo = h('div', {class: 'topo'},
    h('span', {class: 'trilha'}, APP ? [I('raio'), ' We'] : ['SuperEDS  /  ', p.trilha]),
    MODO === 'nada' ? null : h('div', {class: 'topo-acoes'}, seletorMes(),
      h('button', {class: 'fantasma quadrado', 'aria-label': 'Atualizar', title: 'Atualizar', onclick: () => { sujo = false; carregar().then(() => toast('Atualizado')); }}, I('atualizar')),
      h('button', {class: 'fantasma quadrado', 'aria-label': 'Tutorial', title: 'Como usar', onclick: () => window.TUTORIAL.abrir(PAINEL)}, I('ajuda')),
      h('button', {class: 'fantasma quadrado', 'aria-label': 'Sair da conta', title: 'Sair', onclick: sairDaConta}, I('sair'))));

  const pagina = h('main', null,
    h('div', {class: 'pagina'},
      p.cabeca || [h('h1', null, p.titulo), p.sub ? h('p', {class: 'sub'}, p.sub) : null],
      p.conteudo));

  const itens = [].concat.apply([], (p.secoes || []).map(s => s[1]));
  const lateral = APP || !p.secoes ? null : h('aside', {class: 'lateral'},
    h('div', {class: 'marca'}, h('span', {class: 'selo'}, I('raio')), h('div', null, h('strong', null, 'We Aprovações'), h('small', null, 'SuperEDS · Embelleze'))),
    p.secoes.map(s => h('nav', null, h('div', {class: 'rotulo'}, s[0]), s[1].map(itemNav))),
    p.rodape ? h('div', {class: 'lateral-rodape'}, p.rodape) : null);
  const barra = APP && itens.length ? h('nav', {class: 'barra'}, itens.map(itemNav)) : null;

  root.replaceChildren(...[
    faixaDemo(),
    h('div', {class: 'casca' + (lateral ? ' com-lateral' : '')}, lateral, h('div', {class: 'centro'}, topo, pagina)),
    barra, p.painel
  ].filter(Boolean));

  const corpo = root.querySelector('.ficha-corpo');
  if (corpo) corpo.scrollTop = rolagem;
}
function telaCarregando() {
  const m = root.querySelector('.pagina');
  if (m) m.replaceChildren(h('p', {class: 'vazio'}, 'Carregando…'));
}
function telaErro(msg) {
  montar({trilha: 'Ops', icone: 'alerta', titulo: 'Não deu para carregar', sub: msg,
    conteudo: h('button', {class: 'primario', onclick: () => { telaCarregando(); carregar(); }}, 'Tentar de novo')});
}
function campoForm(tipo, nome, extra) { return h('input', Object.assign({type: tipo, placeholder: nome, 'aria-label': nome}, extra)); }
function cartaoEntrada(titulo, sub, conteudo) {
  root.replaceChildren(...[
    faixaDemo(),
    h('main', {class: 'entrada'},
      h('div', {class: 'vidro-login'},
        h('img', {class: 'icone', src: 'icon-192.png', alt: ''}),
        h('h1', null, titulo), h('p', {class: 'sub'}, sub), conteudo))
  ].filter(Boolean));
}
function telaLogin() {
  const equipe = PAINEL === 'equipe';
  const usuario = campoForm('text', equipe ? 'Login (ex.: we.equipe01)' : 'Login (ex.: we.nome.sobrenome)',
    {value: login, autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', oninput: e => { login = e.target.value; }});
  const senha = campoForm('password', 'Senha', {autocomplete: 'current-password'});
  const logar = sessao => { try { localStorage.removeItem('sEDS_saiu'); } catch (e) {} lembrarPainel(PAINEL); definirSessao(sessao); telaCarregando(); return carregar(); };
  const enviar = async ev => {
    ev.preventDefault();
    const b = ev.target.querySelector('button[type=submit]');
    b.disabled = true; b.textContent = 'Entrando…';
    try { await logar(await chamar('entrar', PAINEL, usuario.value, senha.value)); }
    catch (e) {
      // login da equipe digitado na tela das SuperEDS: entra no painel certo
      let sessaoEquipe = '';
      if (!equipe && /incorretos/.test(msgErro(e))) sessaoEquipe = await chamar('entrar', 'equipe', usuario.value, senha.value).catch(() => '');
      if (sessaoEquipe) { try { localStorage.setItem(chaveDe('equipe'), sessaoEquipe); } catch (x) {} irPainel('equipe'); return; }
      toast(msgErro(e), true);
    }
    if (b.isConnected) { b.disabled = false; b.textContent = 'Entrar'; }
  };
  cartaoEntrada(equipe ? 'We Aprovações · Equipe' : 'We Aprovações', equipe ? 'Painel interno para acompanhar e aprovar.' : 'Entre com o login e a senha que você recebeu.', [
    h('div', {class: 'seg', role: 'group', 'aria-label': 'Quem vai entrar'},
      h('button', {type: 'button', class: equipe ? '' : 'on', onclick: () => { if (equipe) irPainel('menina'); }}, 'SuperEDS'),
      h('button', {type: 'button', class: equipe ? 'on' : '', onclick: () => { if (!equipe) irPainel('equipe'); }}, 'Equipe')),
    h('form', {onsubmit: enviar}, usuario, senha, h('button', {class: 'primario largo', type: 'submit'}, 'Entrar')),
    h('p', {class: 'fraco'}, 'Esqueceu a senha? Peça uma nova para a equipe.'),
    DEMO && !window.DEMO.semeada() ? h('button', {class: 'secundario largo', onclick: async () => logar(await window.DEMO.contaExemplo(PAINEL))}, 'Entrar com a conta de exemplo') : null,
    h('button', {class: 'fantasma', onclick: () => window.TUTORIAL.abrir(PAINEL)}, I('play'), ' Como funciona'),
    h('button', {class: 'fantasma', onclick: () => window.INTRO.abrir()}, I('raio'), ' O que é o We Aprovações')
  ]);
}
// primeiro acesso da equipe: cada pessoa diz quem é
function telaNome() {
  const nome = campoForm('text', 'Nome', {autocomplete: 'given-name', oninput: marcarSujo});
  const sobrenome = campoForm('text', 'Sobrenome', {autocomplete: 'family-name', oninput: marcarSujo});
  cartaoEntrada('Como você se chama?', 'Seu nome aparece nas aprovações e nos ajustes.', [
    h('form', {onsubmit: ev => {
      ev.preventDefault();
      acao(ev.target.querySelector('button'), 'salvarNome', [CHAVE, nome.value + ' ' + sobrenome.value], 'Tudo certo!');
    }}, nome, sobrenome, h('button', {class: 'primario largo', type: 'submit'}, 'Continuar')),
    h('button', {class: 'texto', onclick: sairDaConta}, 'Sair')
  ]);
}
function render() {
  if (MODO === 'nada') telaLogin();
  else if (!dados) return;
  else if (MODO === 'admin') { if (dados.eu.semNome) telaNome(); else renderEquipe(); }
  else renderInflu();
}

/* ================= EQUIPE ================= */
function porMenina() {
  const por = {};
  dados.ent.forEach(e => { (por[e.token] = por[e.token] || []).push(e); });
  Object.keys(por).forEach(k => { por[k] = ordenar(por[k]); });
  return por;
}

function renderEquipe() {
  const por = porMenina();
  const nomes = {};
  dados.infs.forEach(f => { nomes[f.token] = f; });
  const revisar = ordenar(dados.ent.filter(e => e.status === 'Em análise' && nomes[e.token]));

  const nRevisar = revisar.length || 0;
  const itemBriefings = {nome: 'Briefings', icone: 'documento', on: tela === 'briefings', ir: () => irPara('briefings')};
  const itemRevisar = {nome: 'Para revisar', curto: 'Revisar', icone: 'olho', n: nRevisar, on: tela === 'revisar', ir: () => irPara('revisar')};
  const itemAdd = {nome: 'Importar e adicionar', curto: 'Importar', icone: 'importar', on: tela === 'adicionar', ir: () => irPara('adicionar')};
  const itemEquipe = {nome: 'Acessos da equipe', curto: 'Equipe', icone: 'cadeado', on: tela === 'equipe', ir: () => irPara('equipe')};
  const itensGrupos = GRUPOS.map((g, i) => ({nome: g.replace('SuperEDS ', ''), icone: GRUPO_ICONE[i],
    n: dados.infs.filter(f => f.grupo === g).length, on: tela === 'painel' && aba === i, ir: () => irPara('painel', i)}));
  const secoes = APP
    ? [['', [{nome: 'Meninas', icone: 'pessoas', on: tela === 'painel', ir: () => irPara('painel')}, itemRevisar, itemBriefings].concat(dados.eu.master ? [itemAdd] : [], [itemEquipe])]]
    : [['Trabalho', [itemRevisar, itemBriefings]], ['Grupos', itensGrupos], ['', dados.eu.master ? [itemAdd, itemEquipe] : [itemEquipe]]];

  let p;
  if (tela === 'revisar') {
    const enviados = ordenar(dados.ent.filter(e => e.link && nomes[e.token]));
    const lista = verTodos ? enviados : revisar;
    const porPessoa = {};
    lista.forEach(e => { (porPessoa[e.token] = porPessoa[e.token] || []).push(e); });
    const tokens = Object.keys(porPessoa).sort((a, b) => nomes[a].nome.localeCompare(nomes[b].nome, 'pt-BR'));
    p = {trilha: 'Para revisar', icone: 'olho', titulo: verTodos ? 'Todos os envios' : 'Para revisar',
      sub: verTodos ? 'Tudo o que cada uma já mandou neste mês.' : (revisar.length ? 'Assista ao conteúdo e aprove ou peça ajuste.' : null),
      conteudo: [
        h('div', {class: 'seg'},
          h('button', {class: verTodos ? '' : 'on', onclick: () => { verTodos = false; render(); }}, 'Pendentes (' + revisar.length + ')'),
          h('button', {class: verTodos ? 'on' : '', onclick: () => { verTodos = true; render(); }}, 'Todos os envios (' + enviados.length + ')')),
        tokens.length
          ? tokens.map(token => h('section', {class: 'envios'},
              h('button', {class: 'autora', onclick: () => { ficha = token; render(); }}, avatar(nomes[token], 'media'),
                h('span', null, h('strong', null, nomes[token].nome), h('small', null, nomes[token].grupo))),
              porPessoa[token].map(e => h('article', {class: 'bloco'},
                h('div', {class: 'bloco-topo'}, h('strong', null, e.entrega), tag(e.status)),
                h('div', {class: 'fraco'}, e.plataforma),
                conteudoEntrega(e), acoesEntrega(e)))))
          : h('div', {class: 'vazio'}, h('div', {class: 'vazio-icone'}, I('check')), h('p', null, verTodos ? 'Ninguém enviou nada neste mês ainda.' : 'Tudo em dia. Nada esperando análise.'))
      ]};  } else if (tela === 'equipe') {
    p = {trilha: 'Acessos da equipe', icone: 'cadeado', titulo: 'Acessos da equipe', sub: 'Quem tem login para entrar no painel interno.', conteudo: telaEquipe()};
  } else if (tela === 'adicionar' && dados.eu.master) {
    p = {trilha: 'Importar e adicionar', icone: 'importar', titulo: 'Importar e adicionar', sub: 'Um nome por linha (ou nome, login, grupo). Quem vier sem login ganha we.nome.sobrenome e uma senha.', conteudo: formAdicionar()};
  } else if (tela === 'briefings') {
    p = {trilha: 'Briefings', icone: 'documento', titulo: 'Briefings', sub: 'Envie o briefing de ' + nomeMes(mes) + ' para uma pessoa ou para um grupo. Quem recebe ganha um aviso.', conteudo: telaBriefings()};
  } else {
    const g = GRUPOS[aba];
    p = {trilha: g, icone: GRUPO_ICONE[aba], titulo: g, sub: 'Entregas de ' + nomeMes(mes) + '. Toque em um nome para abrir a ficha.',
      conteudo: tabela(g, por, nRevisar)};
  }
  p.secoes = secoes;
  p.rodape = [h('div', {class: 'rotulo'}, 'Conectado como'), h('div', {class: 'conectado'}, h('strong', null, dados.eu.nome), h('small', null, dados.eu.email + (dados.eu.master ? ' · Master' : '')))];

  const aberta = ficha && nomes[ficha];
  if (aberta) p.painel = painelFicha(aberta, por[aberta.token] || []);
  montar(p);
}

function tabela(g, por, nRevisar) {
  const infs = dados.infs.filter(f => f.grupo === g).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const doGrupo = [].concat.apply([], infs.map(f => por[f.token] || []));
  const cont = {}; STATUS.forEach(s => cont[s] = 0); doGrupo.forEach(e => cont[e.status]++);

  const corpo = h('div');
  const preencher = () => {
    const termo = busca.trim().toLowerCase();
    const visiveis = infs.filter(f => (!termo || f.nome.toLowerCase().indexOf(termo) >= 0) &&
      (!filtro || (por[f.token] || []).some(e => e.status === filtro)));
    corpo.replaceChildren(...(visiveis.length
      ? visiveis.map(f => linhaTabela(f, por[f.token] || []))
      : [h('div', {class: 'vazio'}, infs.length ? 'Ninguém encontrado com esse filtro.' : 'Ainda não há meninas neste grupo.')]));
  };
  preencher();

  return [
    APP ? h('div', {class: 'seg'}, GRUPOS.map((nome, i) => h('button', {class: i === aba ? 'on' : '', onclick: () => irPara('painel', i)}, nome.replace('SuperEDS ', '')))) : null,
    h('div', {class: 'widgets'},
      h('div', {class: 'widget w-progresso'}, anel(cont['Publicado'], doGrupo.length),
        h('div', null, h('span', {class: 'widget-rotulo'}, 'Publicados'), h('span', {class: 'widget-detalhe'}, cont['Publicado'] + ' de ' + doGrupo.length + ' no grupo'))),
      widget('w-revisar', 'Para revisar', nRevisar, 'nos dois grupos →', () => irPara('revisar')),
      widget('w-ajustes', 'Em ajuste', cont['Ajustes'], 'aguardando nova versão', () => { filtro = 'Ajustes'; render(); }),
      widget('w-aprovados', 'Aprovados', cont['Aprovado'], 'prontos para postar', () => { filtro = 'Aprovado'; render(); })),
    h('div', {class: 'painel-vidro'},
    h('div', {class: 'ferramentas'},
      h('div', {class: 'filtros'},
        h('button', {class: 'filtro' + (!filtro ? ' on' : ''), onclick: () => { filtro = ''; render(); }}, 'Todas'),
        STATUS.map(s => h('button', {class: 'filtro' + (filtro === s ? ' on' : ''), onclick: () => { filtro = filtro === s ? '' : s; render(); }},
          h('i', {class: 'ponto ' + CLS[s]}), s, h('b', null, cont[s])))),
      h('input', {class: 'busca', type: 'search', value: busca, placeholder: 'Buscar nome', 'aria-label': 'Buscar nome',
        oninput: e => { busca = e.target.value; preencher(); }})),
    h('div', {class: 'tabela'},
      h('div', {class: 'linha cabeca', 'aria-hidden': 'true'}, h('span', null, 'Nome'), ORDEM.map(n => h('span', null, n)), h('span', null, 'Publicados')),
      corpo))
  ];
}

function linhaTabela(f, es) {
  return h('button', {class: 'linha' + (ficha === f.token ? ' on' : ''), onclick: () => { ficha = f.token; abertos = {}; render(); }},
    h('span', {class: 'celula-nome'}, avatar(f), f.nome),
    es.map(e => h('span', {class: 'celula'}, h('span', {class: 'so-largo'}, tag(e.status)), h('span', {class: 'so-estreito'}, tag(e.status, CURTO[e.entrega])))),
    h('span', {class: 'celula-prog'}, progresso(es)));
}

function painelFicha(f, es) {
  const base = location.href.split(/[?#]/)[0].replace(/equipe(\.html)?$/, '');
  const inNome = h('input', {class: 'discreto', value: f.nome, 'aria-label': 'Nome', oninput: marcarSujo});
  const inEmail = h('input', {class: 'discreto', autocapitalize: 'none', value: f.email || '', placeholder: 'Vazio', 'aria-label': 'Login', oninput: marcarSujo});
  const inGrupo = h('select', {class: 'discreto', 'aria-label': 'Grupo', onchange: marcarSujo}, GRUPOS.map(g => h('option', {value: g, selected: g === f.grupo}, g)));
  const convite = base + 'index.html';
  const b0 = es[0] || {};
  const inPrazo = h('input', {class: 'discreto', type: 'date', value: b0.prazo || '', 'aria-label': 'Data de entrega', oninput: marcarSujo});
  const caixaLink = h('div');
  const btCopiar = h('button', {class: 'secundario', onclick: async () => {
    try { await navigator.clipboard.writeText(convite); toast('Link de acesso copiado'); }
    catch (e) {
      const i = h('input', {value: convite, readonly: true, 'aria-label': 'Link de acesso'});
      caixaLink.replaceChildren(i); i.focus(); i.select(); toast('Selecione e copie o link abaixo');
    }
  }}, I('link'), ' Link de acesso');
  const caixaSenha = h('div');
  const btSenha = h('button', {class: 'secundario', onclick: async ev => {
    const b = ev.currentTarget; b.disabled = true;
    try {
      const c = await chamar('novaSenha', CHAVE, f.token);
      caixaSenha.replaceChildren(callout('chave', 'alerta', 'Login: ' + c.email + '\nSenha: ' + c.senha + '\nCopie agora: ela não aparece de novo.'));
      sujo = true;
    } catch (e) { toast(msgErro(e), true); }
    b.disabled = false;
  }}, f.conta ? 'Gerar nova senha' : 'Criar login e senha');
  let conf = false;
  const btRem = h('button', {class: 'texto perigo', onclick: e => {
    if (!conf) { conf = true; e.currentTarget.textContent = 'Clique de novo para remover'; return; }
    ficha = null;
    acao(e.currentTarget, 'removerInfluenciadora', [CHAVE, f.token], f.nome + ' removida');
  }}, 'Remover do projeto');

  const master = dados.eu.master;
  if (!master) [inNome, inEmail, inGrupo].forEach(c => { c.disabled = true; });
  return h('div', {class: 'fundo', onclick: e => { if (e.target === e.currentTarget) fecharFicha(); }},
    h('section', {class: 'ficha', role: 'dialog', 'aria-label': f.nome},
      h('div', {class: 'ficha-topo'}, h('button', {class: 'fantasma', onclick: fecharFicha}, APP ? '‹ Voltar' : '» Fechar'), btCopiar),
      h('div', {class: 'ficha-corpo'},
        avatar(f, 'grande'),
        h('h2', null, f.nome),
        caixaLink,
        prop('lapis', 'Nome', inNome),
        prop('email', 'Login', inEmail),
        prop('pessoas', 'Grupo', inGrupo),
        prop('chave', 'Acesso', h('span', {class: 'tag ' + (f.conta ? 'verde' : 'cinza')}, f.conta ? 'Login criado' : 'Sem login')),
        master && h('button', {class: 'secundario', onclick: e => acao(e.currentTarget, 'editarInfluenciadora', [CHAVE, f.token, inNome.value, inGrupo.value, inEmail.value], 'Dados salvos')}, 'Salvar dados'),
        master && btSenha, caixaSenha,
        prop('grafico', 'Publicados', progresso(es)),
        h('button', {class: 'primario', onclick: () => { briefingPara = f.token; fecharFicha(); irPara('briefings'); }}, I('documento'), ' Enviar briefing para esta pessoa'),
        prop('calendario', 'Entrega até', inPrazo),
        h('button', {class: 'secundario', onclick: e => acao(e.currentTarget, 'salvarBriefing', [CHAVE, f.token, mes, '', inPrazo.value], 'Prazo salvo')}, 'Salvar prazo desta pessoa'),
        h('h3', null, 'Entregas'),
        es.map(e => h('article', {class: 'bloco'},
          h('div', {class: 'bloco-topo'}, h('strong', null, e.entrega), tag(e.status)),
          h('div', {class: 'fraco'}, e.plataforma),
          conteudoEntrega(e), acoesEntrega(e))),
        master && h('div', {class: 'ficha-fim'}, btRem))));
}

function conteudoEntrega(e) {
  return [
    selo(e),
    h('div', {class: 'links'},
      e.link ? lnk(e.link, 'Ver conteúdo') : h('span', {class: 'fraco'}, 'Conteúdo ainda não enviado'),
      lnk(e.post, e.repost === 'sim' ? 'Post no Instagram' : 'Postagem'),
      lnk(e.repost_link, 'Repost no TikTok')),
    e.ajustes && e.status === 'Ajustes' ? callout('lapis', 'alerta', 'Ajuste pedido: ' + e.ajustes) : null,
    e.por ? h('div', {class: 'por'}, 'Último status por ' + e.por) : null
  ];
}

// ação que apaga algo: só vale no segundo toque
function botaoConfirmar(texto, confirmacao, fazer) {
  let conf = false;
  return h('button', {class: 'texto perigo', onclick: ev => {
    if (!conf) { conf = true; ev.currentTarget.textContent = confirmacao; return; }
    fazer(ev.currentTarget);
  }}, texto);
}

function acoesEntrega(e) {
  const area = h('textarea', {placeholder: 'O que precisa ajustar?', 'aria-label': 'Ajustes', oninput: marcarSujo});
  const acoes = h('div', {class: 'acoes'});
  if (e.link && e.status !== 'Publicado') {
    if (e.status !== 'Aprovado') acoes.append(h('button', {class: 'primario', onclick: ev => acao(ev.currentTarget, 'definirStatus', [CHAVE, e.id, 'Aprovado', ''], 'Aprovado')}, I('check'), ' Aprovar'));
    acoes.append(h('button', {class: 'secundario', onclick: () => { abertos[e.id] = !abertos[e.id]; render(); }}, abertos[e.id] ? 'Cancelar' : 'Pedir ajuste'));
  }
  acoes.append(h('select', {class: 'discreto mudar', 'aria-label': 'Mudar status', onchange: ev => {
    const s = ev.target.value; if (!s) return;
    ev.target.blur();
    if (s === 'Ajustes') { abertos[e.id] = true; render(); return; }
    acao(null, 'definirStatus', [CHAVE, e.id, s, ''], 'Status: ' + s);
  }}, h('option', {value: ''}, 'Mudar status'), STATUS.filter(s => s !== e.status).map(s => h('option', {value: s}, s))));

  acoes.append(h('button', {class: 'fantasma', onclick: () => { editando[e.id] = !editando[e.id]; render(); }}, I('lapis'), editando[e.id] ? ' Fechar edição' : ' Editar links'));
  if (dados.eu.master && (e.link || e.status !== 'Aguardando envio'))
    acoes.append(botaoConfirmar('Cancelar envio', 'Toque de novo para cancelar', b => acao(b, 'cancelarEnvio', [CHAVE, e.id], 'Envio cancelado')));
  let edicao = null;
  if (editando[e.id]) {
    const campo = (nome, valor) => h('input', {type: 'url', value: valor || '', placeholder: nome, 'aria-label': nome, oninput: marcarSujo});
    const l = campo('Link do conteúdo', e.link), po = campo('Link da postagem', e.post), re = campo('Link do repost', e.repost_link);
    edicao = h('div', {class: 'ajuste cheio'}, l, po, e.repost === 'sim' ? re : null,
      h('button', {class: 'primario', onclick: async ev => { if (await acao(ev.currentTarget, 'editarMaterial', [CHAVE, e.id, l.value, po.value, re.value], 'Links salvos')) { editando[e.id] = false; render(); } }}, 'Salvar links'));
  }

  const caixa = abertos[e.id] ? h('div', {class: 'ajuste'}, area,
    h('button', {class: 'primario', onclick: async ev => { if (await acao(ev.currentTarget, 'definirStatus', [CHAVE, e.id, 'Ajustes', area.value], 'Ajuste enviado')) { abertos[e.id] = false; render(); } }}, 'Enviar ajuste')) : null;

  return [acoes, caixa, edicao];
}

// lê linhas "nome, e-mail, grupo" (coladas do Excel ou de um CSV)
function lerLista(texto, grupoPadrao) {
  return texto.split(/\r?\n/).map(l => l.split(/[\t;,]/).map(c => c.trim().replace(/^"|"$/g, ''))).filter(c => c[0] && !/^nome$/i.test(c[0])).map(c => {
    const g = c.slice(1).find(x => /reality|maxton|super\s*eds/i.test(x) && !x.includes('@'));
    return { nome: c[0], email: c.slice(1).find(x => x.includes('@') || /^we\./i.test(x)) || '', grupo: !g ? grupoPadrao : GRUPOS[/reality|maxton/i.test(g) ? 0 : 1] };
  });
}
function formAdicionar() {
  const area = h('textarea', {rows: '8', placeholder: 'Maria Silva', 'aria-label': 'Lista', oninput: marcarSujo});
  const arquivo = h('input', {type: 'file', accept: '.csv,.txt,text/csv', 'aria-label': 'Arquivo CSV', onchange: async e => {
    const f = e.target.files[0]; if (!f) return;
    const buf = await f.arrayBuffer();
    let texto;
    try { texto = new TextDecoder('utf-8', {fatal: true}).decode(buf); } catch (x) { texto = new TextDecoder('windows-1252').decode(buf); }
    area.value = texto; marcarSujo();
  }});
  let grupo = aba;
  const botoes = GRUPOS.map((g, i) => h('button', {class: i === grupo ? 'on' : '', onclick: () => {
    grupo = aba = i;
    botoes.forEach((b, j) => b.classList.toggle('on', j === i));
  }}, g.replace('SuperEDS ', '')));
  const importar = async ev => {
    const b = ev.currentTarget, lista = lerLista(area.value, GRUPOS[grupo]);
    if (!lista.length) { toast('Cole a lista ou escolha um arquivo.', true); return; }
    b.disabled = true; ocupado = true;
    const criados = [];
    try {
      for (let i = 0; i < lista.length; i += 50) criados.push(...await chamar('importarMeninas', CHAVE, lista.slice(i, i + 50)));
      toast(lista.length + ' na lista');
      area.value = '';
    } catch (e) { toast(msgErro(e), true); }
    acessos = criados.length ? criados : acessos;
    b.disabled = false; ocupado = false; sujo = false; b.blur();
    carregar(true);
  };
  return [
    h('p', {class: 'fraco'}, 'Grupo de quem vier sem grupo na linha:'),
    h('div', {class: 'seg'}, botoes), arquivo, area,
    h('div', {class: 'acoes'}, h('button', {class: 'primario', onclick: importar}, I('importar'), ' Importar')),
    acessos ? resultadoAcessos() : null
  ];
}
function resultadoAcessos() {
  const comSenha = acessos.filter(a => a.senha);
  const csv = 'nome;login;senha\n' + comSenha.map(a => [a.nome, a.email, a.senha].join(';')).join('\n');
  return h('section', {class: 'bloco'},
    h('h3', null, comSenha.length === 1 ? '1 login criado' : comSenha.length + ' logins criados'),
    comSenha.length ? [
      callout('alerta', 'alerta', 'As senhas só aparecem agora. Baixe ou copie antes de sair.'),
      comSenha.map(a => h('div', {class: 'credencial'}, h('strong', null, a.nome), h('span', null, a.email), h('code', null, a.senha))),
      h('div', {class: 'acoes'},
        h('a', {class: 'botao primario', download: 'acessos-supereds.csv', href: 'data:text/csv;charset=utf-8,' + encodeURIComponent('\ufeff' + csv)}, I('importar'), ' Baixar acessos'),
        h('button', {class: 'secundario', onclick: () => navigator.clipboard.writeText(csv).then(() => toast('Copiado')).catch(() => toast('Não deu para copiar.', true))}, 'Copiar'))
    ] : null);
}

// lê o PDF escolhido como base64 para enviar ao servidor
function lerPdf(arquivo) {
  return new Promise((ok, erro) => {
    if (!/\.pdf$/i.test(arquivo.name) && arquivo.type !== 'application/pdf') return erro(new Error('Escolha um arquivo PDF.'));
    if (arquivo.size > 5 * 1024 * 1024) return erro(new Error('O PDF precisa ter no máximo 5 MB.'));
    const leitor = new FileReader();
    leitor.onload = () => ok({ nome: arquivo.name, dados: String(leitor.result).split(',')[1] });
    leitor.onerror = () => erro(new Error('Não consegui ler o arquivo.'));
    leitor.readAsDataURL(arquivo);
  });
}
const pdfsProntos = {};  // PDFs já baixados, para abrir de novo na hora
let briefingPara = '';   // destinatário escolhido na tela de briefings (grupo ou token)
// um briefing é de um grupo ou de uma pessoa; devolve o nome para mostrar
const nomeAlvo = alvo => GRUPOS.includes(alvo) ? 'Grupo ' + alvo : ((dados.infs.find(f => f.token === alvo) || {}).nome || 'Pessoa removida');
function botaoPdf(grupo, nome) {
  const caixa = h('div', {class: 'acoes'});
  const chave = grupo + '|' + mes + '|' + nome;
  const pronto = () => caixa.replaceChildren(
    h('a', {class: 'botao primario', href: pdfsProntos[chave], target: '_blank', rel: 'noopener', download: nome}, I('documento'), ' Abrir PDF'));
  if (pdfsProntos[chave]) pronto();
  else caixa.append(h('button', {class: 'primario', onclick: async ev => {
    const b = ev.currentTarget; b.disabled = true; b.textContent = 'Carregando…';
    try {
      const a = await chamar('baixarPdf', CHAVE, mes, grupo);
      const bytes = Uint8Array.from(atob(a.dados), c => c.charCodeAt(0));
      pdfsProntos[chave] = URL.createObjectURL(new Blob([bytes], {type: 'application/pdf'}));
      pronto();
    } catch (e) { toast(msgErro(e), true); b.disabled = false; b.textContent = 'Baixar briefing'; }
  }}, I('importar'), ' Baixar briefing (PDF)'));
  return caixa;
}

function telaBriefings() {
  const grupo = h('select', {'aria-label': 'Para quem', onchange: ev => { briefingPara = ev.target.value; marcarSujo(); }},
    h('option', {value: ''}, 'Escolha quem vai receber'),
    GRUPOS.map(g => h('optgroup', {label: g}, dados.infs.filter(f => f.grupo === g)
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).map(f => h('option', {value: f.token}, f.nome)))),
    h('optgroup', {label: 'Grupo inteiro'}, GRUPOS.map(g => h('option', {value: g}, 'Todo o grupo ' + g)), h('option', {value: 'Todos'}, 'Os dois grupos')));
  grupo.value = briefingPara;
  const arquivo = h('input', {type: 'file', accept: 'application/pdf,.pdf', 'aria-label': 'PDF do briefing', onchange: marcarSujo});
  const [ano, m] = mes.split('-').map(Number);
  const prazo = h('input', {type: 'date', 'aria-label': 'Prazo de entrega', oninput: marcarSujo});
  // padrão: dia 30 do mês seguinte (ou o último dia, se o mês for menor)
  const fim = new Date(ano, m, Math.min(30, new Date(ano, m + 1, 0).getDate()));
  const publicar = h('input', {type: 'date', value: fim.toLocaleDateString('en-CA'), 'aria-label': 'Publicar até', oninput: marcarSujo});
  const drive = h('input', {type: 'url', placeholder: 'Pasta do Drive para os vídeos (opcional)', 'aria-label': 'Pasta do Drive', oninput: marcarSujo});
  const texto = h('textarea', {rows: '5', placeholder: 'Orientações: o que enviar, falas, cuidados…', 'aria-label': 'Orientações', oninput: marcarSujo});
  const publicarAgora = async ev => {
    const b = ev.currentTarget;
    try {
      const pdf = arquivo.files[0] ? await lerPdf(arquivo.files[0]) : null;
      if (!grupo.value) { toast('Escolha quem vai receber o briefing.', true); return; }
      if (!prazo.value) { toast('Escolha o prazo de entrega.', true); return; }
      b.textContent = 'Publicando…';
      const ok = await acao(b, 'publicarBriefing', [CHAVE, grupo.value, mes, pdf, prazo.value, texto.value, publicar.value, drive.value], 'Briefing publicado');
      if (!ok) b.textContent = 'Publicar briefing';
    } catch (e) { toast(msgErro(e), true); }
  };
  return [
    h('div', {class: 'linha-form coluna cheia'}, grupo,
      h('label', {class: 'fraco'}, 'PDF do briefing (até 5 MB)'), arquivo,
      h('label', {class: 'fraco'}, 'Prazo para entregar os vídeos'), prazo,
      h('label', {class: 'fraco'}, 'Publicar todos até'), publicar, drive, texto,
      h('button', {class: 'primario', onclick: publicarAgora}, I('documento'), ' Publicar briefing')),
    h('h3', null, 'Publicados neste mês'),
    dados.briefings.length ? dados.briefings.map(b => h('article', {class: 'bloco'},
      h('div', {class: 'bloco-topo'}, h('strong', null, nomeAlvo(b.grupo)), b.prazo ? h('span', {class: 'tag amarelo'}, 'Entregar até ' + dataBR(b.prazo)) : null),
      b.pdfnome ? h('p', {class: 'fraco'}, b.pdfnome) : null,
      b.texto ? h('p', {class: 'pre'}, b.texto) : null,
      b.pdfnome ? botaoPdf(b.grupo, b.pdfnome) : null,
      dados.eu.master ? botaoConfirmar('Apagar briefing', 'Toque de novo para apagar', bt => acao(bt, 'apagarBriefing', [CHAVE, mes, b.grupo], 'Briefing apagado')) : null))
      : h('p', {class: 'fraco'}, 'Nenhum briefing publicado ainda.')
  ];
}
function telaEquipe() {
  const novo = h('input', {placeholder: 'we.nome.sobrenome', autocapitalize: 'none', 'aria-label': 'Novo login', oninput: marcarSujo});
  const resultado = h('div');
  const mostrar = c => resultado.replaceChildren(callout('chave', 'alerta', 'Login: ' + c.email + '\nSenha: ' + c.senha + '\nCopie agora: ela não aparece de novo.'));
  const gerar = async (ev, fn, valor) => {
    const b = ev.currentTarget; b.disabled = true;
    try {
      const c = await chamar(fn, CHAVE, valor);
      mostrar(c); novo.value = ''; sujo = true; window.scrollTo(0, 0);
    } catch (e) { toast(msgErro(e), true); }
    b.disabled = false;
  };
  const atual = h('input', {type: 'password', placeholder: 'Senha atual', 'aria-label': 'Senha atual', autocomplete: 'current-password', oninput: marcarSujo});
  const nova = h('input', {type: 'password', placeholder: 'Senha nova (8 ou mais)', 'aria-label': 'Senha nova', autocomplete: 'new-password', oninput: marcarSujo});
  return [
    dados.eu.master ? h('div', {class: 'linha-form'}, novo, h('button', {class: 'primario', onclick: ev => gerar(ev, 'liberarEquipe', novo.value)}, 'Criar acesso'))
      : h('p', {class: 'fraco'}, 'Só os administradores master criam e removem acessos, trocam senhas de outras pessoas e escolhem novos masters.'),
    resultado,
    h('h3', null, 'Quem tem acesso'),
    dados.equipe.map(p => {
      let conf = false;
      return h('div', {class: 'bloco'}, h('div', {class: 'bloco-topo'},
        h('div', null, h('strong', null, p.nome || 'Ainda não entrou'), h('small', null, p.login + (p.master ? ' · Master' : ''))),
        p.login === dados.eu.email ? h('span', {class: 'tag azul'}, 'Você') : dados.eu.master && h('div', {class: 'acoes'},
          h('button', {class: 'secundario', onclick: ev => gerar(ev, 'novaSenhaEquipe', p.login)}, 'Nova senha'),
          !p.master && botaoConfirmar('Tornar master', 'Toque de novo para promover', bt => acao(bt, 'definirMaster', [CHAVE, p.login, true], 'Agora é master')),
          p.master && !p.fixo && botaoConfirmar('Tirar master', 'Toque de novo para tirar', bt => acao(bt, 'definirMaster', [CHAVE, p.login, false], 'Deixou de ser master')),
          !p.master && h('button', {class: 'texto perigo', onclick: ev => {
            if (!conf) { conf = true; ev.currentTarget.textContent = 'Clique de novo para remover'; return; }
            acao(ev.currentTarget, 'removerEquipe', [CHAVE, p.login], 'Acesso removido');
          }}, 'Remover'))));
    }),
    h('h3', null, 'Trocar minha senha'),
    h('div', {class: 'linha-form coluna cheia'}, atual, nova,
      h('button', {class: 'secundario', onclick: ev => acao(ev.currentTarget, 'trocarSenha', [CHAVE, atual.value, nova.value, 'equipe'], 'Senha trocada')}, 'Salvar senha'))
  ];
}
/* ================= INFLUENCIADORA ================= */
function reduzirFoto(arquivo) {
  return new Promise((ok, erro) => {
    const img = new Image(), url = URL.createObjectURL(arquivo);
    img.onload = () => {
      const lado = Math.min(img.width, img.height), c = document.createElement('canvas');
      c.width = c.height = 240;
      c.getContext('2d').drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 240, 240);
      URL.revokeObjectURL(url);
      ok(c.toDataURL('image/jpeg', 0.75));
    };
    img.onerror = () => { URL.revokeObjectURL(url); erro(new Error('Não consegui abrir essa imagem. Tente uma foto JPG ou PNG.')); };
    img.src = url;
  });
}
async function enviarFoto(e) {
  const f = e.target.files[0]; if (!f) return;
  e.target.blur();
  try { acao(null, 'salvarFoto', [CHAVE, await reduzirFoto(f)], 'Foto atualizada'); }
  catch (x) { toast(msgErro(x), true); }
}
function cabecaPerfil() {
  const arquivo = h('input', {type: 'file', accept: 'image/*', class: 'escondido', 'aria-label': 'Escolher foto', onchange: enviarFoto});
  return h('div', {class: 'perfil'},
    h('label', {class: 'foto', title: 'Trocar foto'}, avatar(dados, 'grande'), h('span', {class: 'foto-botao'}, I('camera')), arquivo),
    h('div', null, h('h1', null, dados.nome), h('p', {class: 'sub'}, dados.grupo + ' · ' + nomeMes(mes))));
}
function itemAviso(a) {
  const d = new Date(a.criado);
  return h('div', {class: 'aviso' + (a.lido ? '' : ' novo')}, I(!/^Novo briefing/.test(a.texto) && /atras|prazo/.test(a.texto) ? 'alerta' : (/^Ajuste/.test(a.texto) ? 'lapis' : (/aprovado/.test(a.texto) ? 'check' : 'documento'))),
    h('div', null, h('p', {class: 'pre'}, a.texto), h('small', null, isNaN(d) ? '' : d.toLocaleDateString('pt-BR'))));
}
function formSenha() {
  const atual = h('input', {type: 'password', placeholder: 'Senha atual', 'aria-label': 'Senha atual', autocomplete: 'current-password', oninput: marcarSujo});
  const nova = h('input', {type: 'password', placeholder: 'Senha nova (8 ou mais)', 'aria-label': 'Senha nova', autocomplete: 'new-password', oninput: marcarSujo});
  return h('details', {class: 'bloco', open: !!toggles.senha, ontoggle: ev => { toggles.senha = ev.target.open; }},
    h('summary', null, I('cadeado'), h('span', {class: 'resumo'}, h('strong', null, 'Trocar minha senha'))),
    h('div', {class: 'bloco-corpo'}, h('div', {class: 'linha-form coluna cheia'}, atual, nova,
      h('button', {class: 'primario', onclick: ev => acao(ev.currentTarget, 'trocarSenha', [CHAVE, atual.value, nova.value], 'Senha trocada')}, 'Salvar senha'))));
}
function cartaoNota() {
  return h('section', {class: 'bloco'},
    h('div', {class: 'bloco-topo'}, h('strong', null, 'Nota Fiscal ou RPA'), h('span', {class: 'tag amarelo'}, 'Dias 20 a 25')),
    h('p', null, 'Envie para o time da Embelleze no mês vigente:'),
    (dados.notaFiscal || []).map(m => h('p', null, h('a', {class: 'link', href: 'mailto:' + m}, I('email'), m))));
}
function renderInflu() {
  const es = ordenar(dados.ent);
  const br = dados.briefing || {};
  const primeira = s => es.find(e => e.status === s);
  const proxima = primeira('Ajustes') || primeira('Aprovado') || primeira('Aguardando envio');
  const novos = dados.avisos.filter(a => !a.lido);
  // número de avisos no ícone do site instalado (onde o aparelho permitir)
  if (navigator.setAppBadge) (novos.length ? navigator.setAppBadge(novos.length) : navigator.clearAppBadge()).catch(() => {});

  const abrirAvisos = () => {
    irPara('avisos');
    if (novos.length) chamar('lerAvisos', CHAVE).then(() => { novos.forEach(a => { a.lido = true; }); }).catch(() => {});
  };
  const secoes = [['Páginas', [
    {nome: 'Meu perfil', curto: 'Perfil', icone: 'perfil', on: tela === 'painel', ir: () => irPara('painel')},
    {nome: 'Avisos', icone: 'sino', n: tela === 'avisos' ? 0 : novos.length, on: tela === 'avisos', ir: abrirAvisos},
    {nome: 'Briefing', icone: 'documento', on: tela === 'briefing', ir: () => irPara('briefing')}
  ]]];

  if (tela === 'avisos') {
    montar({trilha: 'Avisos', icone: 'sino', titulo: 'Avisos', sub: 'Só você vê estas mensagens.', secoes: secoes,
      conteudo: dados.avisos.length ? dados.avisos.map(itemAviso) : h('p', {class: 'vazio'}, 'Nenhum aviso por enquanto.')});
    return;
  }
  if (tela === 'briefing') {
    montar({trilha: 'Briefing', icone: 'documento', titulo: 'Briefing de ' + nomeMes(mes), secoes: secoes,
      conteudo: [
        br.pdf ? botaoPdf(dados.grupo, br.pdf) : prop('documento', 'Arquivo', h('span', {class: 'fraco'}, 'Ainda não liberado')),
        prop('calendario', 'Entregar até', br.prazo ? dataBR(br.prazo) : h('span', {class: 'fraco'}, 'A definir')),
        prop('check', 'Publicar até', br.publicar ? dataBR(br.publicar) : h('span', {class: 'fraco'}, 'A definir')),
        ehLink(br.drive) ? prop('importar', 'Drive', lnk(br.drive, 'Abrir a pasta para subir os vídeos')) : null,
        h('p', null, 'Nomeie cada arquivo conforme o canal e avise no grupo oficial do time depois de enviar. O retorno sai em até 5 dias úteis.'),
        br.texto ? [h('h3', null, 'Orientações'), h('p', {class: 'pre'}, br.texto)] : null,
        h('h3', null, 'O que entregar'),
        h('ul', null, h('li', null, '2 Reels no Instagram, com repost no TikTok'), h('li', null, '2 vídeos no TikTok'))
      ]});
    return;
  }

  let passo;
  if (proxima) passo = (proxima.status === 'Ajustes' ? 'Ajustar o ' : (proxima.status === 'Aprovado' ? 'Postar o ' : 'Enviar o ')) + proxima.entrega;
  else passo = primeira('Em análise') ? 'Aguardar a equipe' : 'Tudo publicado';
  const pub = es.filter(e => e.status === 'Publicado').length;

  montar({trilha: 'Meu perfil', icone: 'perfil', cabeca: cabecaPerfil(), secoes: secoes,
    conteudo: [
      dados.foto ? null : h('label', {class: 'callout destaque clicavel'}, I('camera'), h('span', null, 'Coloque a sua foto de perfil. Ela aparece junto dos seus envios.'),
        h('input', {type: 'file', accept: 'image/*', class: 'escondido', onchange: enviarFoto})),
      dados.provisoria ? h('button', {class: 'callout destaque clicavel', onclick: () => { toggles.senha = true; render(); const el = root.querySelector('input[aria-label="Senha atual"]'); if (el) el.focus(); }},
        I('cadeado'), h('span', null, 'Você está com a senha criada pela equipe. Toque para trocar.')) : null,
      novos.length ? h('section', {class: 'avisos-topo'}, novos.slice(0, 3).map(itemAviso),
        h('button', {class: 'texto', onclick: abrirAvisos}, 'Ver todos os avisos')) : null,
      h('div', {class: 'widgets influ'},
        h('div', {class: 'widget w-progresso'}, anel(pub, 4),
          h('div', null, h('span', {class: 'widget-rotulo'}, 'Publicados'), h('span', {class: 'widget-detalhe'}, pub + ' de 4 entregas'))),
        widget('w-passo', 'Próximo passo', passo, proxima ? 'toque para abrir' : '',
          proxima ? () => { toggles[proxima.id] = true; render(); const el = root.querySelector('details[data-id="' + CSS.escape(proxima.id) + '"]'); if (el) el.scrollIntoView({behavior: 'smooth', block: 'center'}); } : null),
        widget('w-briefing', 'Briefing', br.pdf || br.texto ? 'Ver' : 'Em breve', br.prazo ? 'Entregar até ' + dataBR(br.prazo) : '', () => irPara('briefing'))),
      h('h3', null, 'Entregas'),
      ehLink(br.drive) ? h('p', null, lnk(br.drive, 'Abrir a pasta do Drive')) : null,
      es.map(e => itemInflu(e, proxima && proxima.id === e.id)),
      cartaoNota(),
      h('h3', null, 'Minha conta'),
      formSenha()
    ]});
}
function etapas(status) {
  const nomes = ['Enviar', 'Análise', 'Aprovado', 'Publicado'];
  const atual = {'Aguardando envio': 0, 'Ajustes': 0, 'Em análise': 1, 'Aprovado': 2, 'Publicado': 4}[status];
  return h('div', {class: 'etapas'}, nomes.map((n, i) => h('span', {class: i < atual ? 'feita' : (i === atual ? 'atual' : '')}, n)));
}

function itemInflu(e, ehProxima) {
  const corpo = [etapas(e.status), selo(e), e.limite ? h('p', {class: 'fraco'}, 'Entregar até ' + dataBR(e.limite)) : null, h('p', null, TXT_INFLU[e.status] || '')];
  if (e.status === 'Ajustes' && e.ajustes) corpo.push(callout('lapis', 'alerta', 'Ajustes pedidos: ' + e.ajustes));
  if (e.link || e.post) corpo.push(h('div', {class: 'enviado'}, avatar(dados, 'media'),
    h('div', null, h('strong', null, 'Você enviou'),
      h('div', {class: 'links'}, lnk(e.link, 'Meu vídeo'), lnk(e.post, 'Minha postagem'), lnk(e.repost_link, 'Meu repost no TikTok')))));
  if (['Aguardando envio', 'Ajustes', 'Em análise'].indexOf(e.status) >= 0) {
    const inp = h('input', {type: 'url', placeholder: 'Cole aqui o link do vídeo no Drive', 'aria-label': 'Link do conteúdo', oninput: marcarSujo});
    const rot = e.status === 'Em análise' ? 'Trocar o link' : (e.status === 'Ajustes' ? 'Enviar nova versão' : 'Enviar para aprovação');
    corpo.push(h('div', {class: 'linha-form'}, inp, h('button', {class: e.status === 'Em análise' ? 'secundario' : 'primario', onclick: ev => acao(ev.currentTarget, 'enviarConteudo', [CHAVE, e.id, inp.value], 'Enviado para aprovação!')}, rot)));
  }
  if (e.status === 'Aprovado') {
    const p1 = h('input', {type: 'url', placeholder: e.repost === 'sim' ? 'Link do post no Instagram' : 'Link do post no TikTok', 'aria-label': 'Link da postagem', oninput: marcarSujo});
    const p2 = e.repost === 'sim' ? h('input', {type: 'url', placeholder: 'Link do repost no TikTok', 'aria-label': 'Link do repost', oninput: marcarSujo}) : null;
    corpo.push(h('div', {class: 'linha-form coluna'}, p1, p2,
      h('button', {class: 'primario', onclick: ev => acao(ev.currentTarget, 'enviarPostagem', [CHAVE, e.id, p1.value, p2 ? p2.value : ''], 'Postagem registrada!')}, 'Enviar link da postagem')));
  }
  const aberto = e.id in toggles ? toggles[e.id] : !!ehProxima;
  return h('details', {class: 'bloco', 'data-id': e.id, open: aberto,ontoggle: ev => { toggles[e.id] = ev.target.open; }},
    h('summary', null, h('span', {class: 'triangulo'}, I('play')),
      h('span', {class: 'resumo'}, h('strong', null, e.entrega), h('small', null, e.plataforma)), tag(e.status)),
    h('div', {class: 'bloco-corpo'}, corpo));
}

// no modo demonstração, o painel das meninas já abre em um perfil de exemplo
let saiu = false;
try { saiu = !!localStorage.getItem('sEDS_saiu'); } catch (e) {}
if (redirecionando) {}
else if (DEMO && PAINEL === 'menina' && !CHAVE && !saiu) window.DEMO.contaExemplo('menina').then(definirSessao).catch(() => {}).then(() => carregar());
else carregar();
}
