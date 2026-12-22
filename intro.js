/* Animação de abertura em tela cheia: o que é o We Aprovações e como usar. */
{
let fundo = null, timer = null, passo = 0, pausado = false, restante = 0, inicio = 0;

function el(tag, classe, ...filhos) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  filhos.flat(Infinity).forEach(f => { if (f !== null && f !== undefined) e.append(f); });
  return e;
}
// i = ordem de entrada na animação
function na(i, e) { e.style.setProperty('--i', i); e.classList.add('na'); return e; }
const icone = n => window.ICONE(n);
const linha = (i, nomeIcone, titulo, detalhe, classe) => na(i, el('div', 'il-linha ' + (classe || ''),
  el('span', 'il-icone', icone(nomeIcone)), el('div', '', el('strong', '', titulo), detalhe ? el('small', '', detalhe) : null)));

const DESENHOS = {
  raio: () => el('div', 'intro-raio', icone('raio')),
  briefing: () => el('div', 'il-cartao',
    linha(0, 'documento', 'Briefing do mês', 'O que gravar, falas e cuidados'),
    linha(1, 'importar', 'Pasta do Drive', 'Onde o vídeo é guardado'),
    linha(2, 'calendario', 'Seus prazos', 'Calculados a partir do envio do briefing')),
  enviar: () => el('div', 'il-cartao',
    na(0, el('div', 'il-rotulo', 'Reels 1')),
    na(1, el('div', 'il-campo', el('span', 'il-digita', 'drive.google.com/meu-video'))),
    na(3, el('div', 'il-botao', 'Enviar para aprovação')),
    na(6, el('div', 'il-selo', icone('check'), ' Enviado. Avise no grupo do time'))),
  resposta: () => el('div', 'il-cartao',
    linha(0, 'olho', 'Em análise', 'Retorno em até 5 dias úteis'),
    linha(3, 'lapis', 'Pediram um ajuste', '"O áudio está baixo". Só você vê.', 'alerta'),
    linha(6, 'check', 'Aprovado!', 'Agora é postar e mandar o link', 'ok')),
  prazos: () => el('div', 'il-tempo',
    [['Dia 0', 'Briefing chega'], ['5 dias', 'Reels 1 e 2'], ['7 dias', 'TikTok 1 e 2'], ['Dia 30', 'Tudo publicado']]
      .map(([q, o], i) => na(i * 2, el('div', 'il-marco', el('b', '', q), el('small', '', o))))),
  avisos: () => el('div', 'il-cartao',
    linha(0, 'sino', '3 dias de atraso', 'Um lembrete gentil'),
    linha(2, 'sino', '5 dias de atraso', 'Hora de priorizar'),
    linha(4, 'alerta', '7 dias de atraso', 'Mensagem urgente: a campanha espera você', 'alerta')),
  nota: () => {
    const dias = el('div', 'il-calendario');
    for (let d = 15; d <= 28; d++) dias.append(na(d >= 20 && d <= 25 ? d - 20 : 0, el('span', d >= 20 && d <= 25 ? 'marcado' : '', String(d))));
    return el('div', 'il-cartao', na(0, el('div', 'il-rotulo', 'Nota Fiscal ou RPA')), dias, linha(6, 'email', 'E-mails no seu perfil', 'Toque e envie direto'));
  },
  iphone: () => fone('iphone'),
  android: () => fone('android')
};
function fone(tipo) {
  const apps = el('div', 'il-apps');
  for (let i = 0; i < 7; i++) apps.append(el('i'));
  apps.append(el('i', 'novo', icone('raio')));
  return el('div', 'intro-fone ' + tipo, apps,
    el('div', 'il-menu', tipo === 'iphone' ? 'Adicionar à Tela de Início' : 'Adicionar à tela inicial'),
    el('span', 'il-dedo'));
}

// [desenho, título, explicação, passos, milissegundos]
const CENAS = [
  ['raio', 'We Aprovações', 'Que bom ter você aqui! Este é o cantinho onde os conteúdos das SuperEDS são enviados, aprovados e publicados.', ['Entre com o seu login', 'Coloque a sua foto', 'Troque a senha'], 7000],
  ['briefing', 'Comece pelo briefing', 'Ele fica no seu perfil, com a pasta do Drive e as datas. Leia antes de gravar.', [], 7500],
  ['enviar', 'Envie o seu vídeo', 'Suba no Drive, nomeie o arquivo conforme o canal, cole o link e envie.', [], 9000],
  ['resposta', 'Acompanhe a resposta', 'Aprovação ou ajuste chegam em Avisos, só para você.', [], 9000],
  ['prazos', 'Os seus prazos', 'Os 2 primeiros vídeos em até 5 dias, os outros 2 em até 7. Os de dezembro publicados até 30 de janeiro.', [], 9500],
  ['avisos', 'A gente te lembra', 'Se uma data passar, o aviso aparece no seu perfil.', [], 8000],
  ['nota', 'Não esqueça a nota', 'Envie a Nota Fiscal ou RPA entre os dias 20 e 25 do mês.', [], 8000],
  ['iphone', 'No iPhone, vira app', 'Não precisa baixar nada em loja.', ['1. Abra o link no Safari', '2. Toque em Compartilhar', '3. Adicionar à Tela de Início', '4. Toque em Adicionar'], 10000],
  ['android', 'No Android também', 'Em menos de um minuto o raio fica do lado dos seus outros apps.', ['1. Abra o link no Chrome', '2. Toque nos três pontinhos', '3. Adicionar à tela inicial', '4. Confirme'], 10000]
];

function fechar() {
  clearTimeout(timer);
  document.removeEventListener('keydown', tecla);
  if (fundo) { fundo.remove(); fundo = null; }
}
function ir(n) { if (n >= 0 && n < CENAS.length) { passo = n; desenhar(); } }
function tecla(e) {
  if (e.key === 'Escape') fechar();
  if (e.key === 'ArrowRight') ir(passo + 1);
  if (e.key === 'ArrowLeft') ir(passo - 1);
}
function agendar(ms) {
  clearTimeout(timer);
  inicio = Date.now(); restante = ms;
  if (passo < CENAS.length - 1) timer = setTimeout(() => ir(passo + 1), ms);
}
function botao(classe, texto, acao) {
  const b = el('button', classe, texto);
  b.type = 'button'; b.onclick = acao;
  return b;
}
function desenhar() {
  const [desenho, titulo, texto, passos, tempo] = CENAS[passo];
  const ultimo = passo === CENAS.length - 1;

  const barras = el('div', 'intro-barras', CENAS.map((c, i) => el('i', i < passo ? 'visto' : (i === passo ? 'agora' : ''))));
  barras.style.setProperty('--tempo', tempo + 'ms');
  const topo = el('div', 'intro-topo', el('span', '', (passo + 1) + ' de ' + CENAS.length),
    botao('limpo', pausado ? 'Continuar' : 'Pausar', ev => {
      pausado = !pausado;
      fundo.classList.toggle('pausado', pausado);
      ev.currentTarget.textContent = pausado ? 'Continuar' : 'Pausar';
      if (pausado) { clearTimeout(timer); restante -= Date.now() - inicio; } else agendar(Math.max(restante, 0));
    }),
    botao('limpo', 'Pular', fechar));

  const h2 = el('h2', '', titulo.split(' ').map((p, i) => { const s = el('span', '', p); s.style.setProperty('--i', i); return [s, ' ']; }));
  const lista = el('div', 'intro-passos' + (passos.length > 3 ? ' coluna' : ''), passos.map((t, i) => { const b = el('b', '', t); b.style.setProperty('--i', i); return b; }));
  const cena = el('div', 'intro-cena', DESENHOS[desenho](), h2, el('p', '', texto), lista);

  const voltar = botao('', 'Voltar', () => ir(passo - 1));
  voltar.style.visibility = passo ? 'visible' : 'hidden';
  const botoes = el('div', 'intro-botoes', voltar, botao('forte', ultimo ? 'Começar' : 'Próximo', () => { if (ultimo) fechar(); else ir(passo + 1); }));

  fundo.replaceChildren(barras, topo, cena, botoes);
  fundo.classList.toggle('pausado', pausado);
  if (pausado) { clearTimeout(timer); restante = tempo; } else agendar(tempo);
}
function abrir() {
  fechar();
  passo = 0; pausado = false;
  fundo = el('div', 'intro');
  fundo.setAttribute('role', 'dialog');
  fundo.setAttribute('aria-label', 'O que é o We Aprovações');
  document.body.append(fundo);
  document.addEventListener('keydown', tecla);
  desenhar();
}
window.INTRO = { abrir: abrir };
// abre sozinha na primeira visita de cada aparelho
try {
  if (!localStorage.getItem('we_intro')) { localStorage.setItem('we_intro', '1'); abrir(); }
} catch (e) {}
}
