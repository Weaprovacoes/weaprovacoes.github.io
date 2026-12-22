/* Tutorial animado (motion) dos dois painéis. */
{
const TEMPO = 6500;
/* peça: [texto, tipo, extra]  — tipos: '' | 'botao' | 'toque' | 'botao toque' | 'digita' | 'troca' */
const ROTEIROS = {
  menina: [
    ['Entre no seu perfil', 'Use o login e a senha que a equipe enviou para você.',
      [['we.maria.silva', 'digita'], ['••••••••', 'digita'], ['Entrar', 'botao toque']]],
    ['Deixe com a sua cara', 'Toque na foto para trocar e crie uma senha só sua.',
      [['Sua foto', 'toque'], ['Trocar minha senha'], ['Salvar senha', 'botao toque']]],    ['Veja o briefing', 'No painel aparecem o briefing do mês, o prazo e o seu próximo passo.',
      [['Briefing do mês', 'toque'], ['Entregar até a data'], ['Próximo passo: Reels 1']]],
    ['Envie o vídeo', 'Suba no Google Drive com acesso "Qualquer pessoa com o link", cole o link e envie.',
      [['Reels 1'], ['drive.google.com/meu-video', 'digita'], ['Enviar para aprovação', 'botao toque']]],
    ['Acompanhe a resposta', 'A resposta chega em Avisos, só para você. Se pedirem ajuste, mande um novo link.',
      [['Reels 1', 'troca', ['Em análise', 'amarelo', 'Aprovado', 'verde']], ['Aviso: corrigir o áudio']]],
    ['Publique e registre', 'Aprovado? Poste, cole o link da postagem e pronto.',
      [['Link do post', 'digita'], ['Enviar link da postagem', 'botao toque'], ['Reels 1', 'troca', ['Aprovado', 'verde', 'Publicado', 'azul']]]]
  ],
  equipe: [
    ['Entre e diga quem é', 'Use o login e a senha recebidos. No primeiro acesso, escreva o seu nome e sobrenome.',
      [['we.equipe01', 'digita'], ['Nome e sobrenome', 'digita'], ['Continuar', 'botao toque']]],    ['Veja o mês de relance', 'Os blocos mostram publicados, o que falta revisar, ajustes e aprovados.',
      [['Publicados: 13%'], ['Para revisar: 3', 'toque'], ['Aprovados: 2']]],
    ['Aprove ou peça ajuste', 'Em "Para revisar", assista ao conteúdo e responda com um toque.',
      [['Ana · Reels 2', 'troca', ['Em análise', 'amarelo', 'Aprovado', 'verde']], ['Aprovar', 'botao toque'], ['Pedir ajuste']]],
    ['Edite nomes e materiais', 'Toque no nome para mudar nome, grupo, login, prazo e os links de cada entrega.',
      [['Nome'], ['Ana Souza', 'digita'], ['Salvar dados dela', 'botao toque']]],
    ['Importe a planilha', 'Envie o CSV ou cole as linhas. O sistema cria login e senha de cada pessoa.',
      [['Maria Silva', 'digita'], ['Importar', 'botao toque'], ['Baixar acessos']]],
    ['Publique o briefing', 'Em "Briefings", escolha a influenciadora (ou um grupo), anexe o PDF, defina o prazo e publique. Quem recebe ganha um aviso.',
      [['PDF e prazo', 'toque'], ['Publicar briefing', 'botao toque']]],    ['Controle quem entra', 'Em "Acessos da equipe" você cria ou remove os logins do time interno.',
      [['we.nome.sobrenome', 'digita'], ['Criar acesso', 'botao toque']]]
  ]
};

let fundo = null, timer = null, passo = 0, papel = 'menina', pausado = false, restante = TEMPO, inicio = 0, antes = null;

function el(tag, classe, texto) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
}
function botao(classe, texto, acao) { const b = el('button', classe, texto); b.type = 'button'; b.onclick = acao; return b; }

function peca(item, i) {
  const [texto, tipo, extra] = item;
  const p = el('div', 'peca ' + (tipo || '').replace('digita', '').replace('troca', ''));
  p.style.setProperty('--i', i);
  p.append(el('span', tipo === 'digita' ? 'digita' : '', texto));
  if (tipo === 'troca') {
    const t = el('span', 'troca');
    t.append(el('span', 'tag antes ' + extra[1], extra[0]), el('span', 'tag depois ' + extra[3], extra[2]));
    p.append(t);
  }
  return p;
}

function agendar(ms) {
  clearTimeout(timer);
  inicio = Date.now(); restante = ms;
  timer = setTimeout(() => { if (passo < ROTEIROS[papel].length - 1) { passo++; desenhar(); } }, ms);
}

function desenhar() {
  const cenas = ROTEIROS[papel];
  const [titulo, texto, pecas] = cenas[passo];
  const caixa = el('div', 'tutorial-caixa');

  const barras = el('div', 'tutorial-barras');
  cenas.forEach((c, i) => barras.append(el('i', i < passo ? 'visto' : (i === passo ? 'agora' : ''))));
  barras.style.setProperty('--tempo', TEMPO + 'ms');

  const cena = el('div', 'cena');
  cena.setAttribute('aria-hidden', 'true');
  pecas.forEach((p, i) => cena.append(peca(p, i)));

  const ultimo = passo === cenas.length - 1;
  const botoes = el('div', 'tutorial-botoes');
  const voltar = botao('fantasma', '‹ Voltar', () => { passo--; desenhar(); });
  voltar.disabled = passo === 0;
  const pausa = botao('secundario', pausado ? 'Continuar' : 'Pausar', () => {
    pausado = !pausado;
    fundo.classList.toggle('pausado', pausado);
    pausa.textContent = pausado ? 'Continuar' : 'Pausar';
    if (pausado) { clearTimeout(timer); restante -= Date.now() - inicio; } else agendar(Math.max(restante, 0));
  });
  botoes.append(voltar, pausa, botao('primario', ultimo ? 'Começar' : 'Próximo ›', () => { if (ultimo) fechar(); else { passo++; desenhar(); } }));

  const pular = botao('texto fraco', 'Pular tutorial', fechar);
  caixa.append(barras, cena, el('h2', '', titulo), el('p', '', texto), botoes, pular);
  fundo.replaceChildren(caixa);
  fundo.classList.toggle('pausado', pausado);
  if (pausado) { clearTimeout(timer); restante = TEMPO; } else agendar(TEMPO);
}

function tecla(e) {
  if (e.key === 'Escape') fechar();
  if (e.key === 'ArrowRight' && passo < ROTEIROS[papel].length - 1) { passo++; desenhar(); }
  if (e.key === 'ArrowLeft' && passo > 0) { passo--; desenhar(); }
}

function fechar() {
  if (!fundo) return;
  clearTimeout(timer);
  document.removeEventListener('keydown', tecla);
  fundo.remove(); fundo = null;
  if (antes && antes.isConnected) antes.focus();
}

function abrir(qual) {
  fechar();
  papel = qual; passo = 0; pausado = false; antes = document.activeElement;
  fundo = el('div', 'tutorial');
  fundo.setAttribute('role', 'dialog');
  fundo.setAttribute('aria-label', 'Como usar a plataforma');
  document.body.append(fundo);
  document.addEventListener('keydown', tecla);
  desenhar();
}

window.TUTORIAL = {
  abrir: abrir,
  // abre sozinho no primeiro acesso de cada aparelho
  primeiraVez(qual) {
    try {
      if (localStorage.getItem('sEDS_tutorial_' + qual)) return;
      localStorage.setItem('sEDS_tutorial_' + qual, '1');
    } catch (e) { return; }
    abrir(qual);
  }
};
}
