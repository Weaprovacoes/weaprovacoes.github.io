/* Modo demonstração: imita o Apps Script guardando dados de exemplo no navegador. Nada aqui é usado no site real. */
{
const CHAVE_DB = 'sEDS_demo_v4';
const ENTREGAS = [
  ['Reels 1', 'Instagram + repost no TikTok', 'sim'],
  ['Reels 2', 'Instagram + repost no TikTok', 'sim'],
  ['TikTok 1', 'TikTok', 'não'],
  ['TikTok 2', 'TikTok', 'não']
];
// contas fictícias, só para a demonstração
const EXEMPLO = { equipe: 'we.equipe.demo', menina: 'we.ana.exemplo' };
const SENHA_EXEMPLO = 'demo12345';
const MASTERS = ['we.equipe.demo', 'we.equipe01', 'we.equipe02', 'we.equipe03', 'we.equipe04'];
let memoria = null;

function inicial() {
  return {
    n: 4,
    infs: [
      { token: 'demo1', nome: 'Ana Exemplo', grupo: 'SuperEDS Reality Maxton', email: 'we.ana.exemplo' },
      { token: 'demo2', nome: 'Bia Exemplo', grupo: 'SuperEDS Reality Maxton', email: 'we.bia.exemplo' },
      { token: 'demo3', nome: 'Carla Exemplo', grupo: 'SuperEDS', email: '' }
    ],
    ent: [],
    equipe: ['we.equipe.demo'],
    usuarios: {
      'equipe|we.equipe.demo': { nome: 'Equipe Demo', senha: SENHA_EXEMPLO },
      'menina|we.ana.exemplo': { nome: 'Ana Exemplo', senha: SENHA_EXEMPLO }
    },
    pendentes: {},
    sessoes: {},
    briefings: [],
    avisos: [
      { token: 'demo1', texto: 'Ajuste no TikTok 1: Mostrar o produto nos primeiros 3 segundos.', criado: new Date().toISOString(), lido: false },
      { token: 'demo2', texto: 'Seu Reels 1 foi aprovado. Pode postar!', criado: new Date().toISOString(), lido: false }
    ]
  };
}
function ler() {
  if (memoria) return memoria;
  try { memoria = JSON.parse((localStorage.getItem(CHAVE_DB) || 'null').replace(/Super\s+EDS/g, 'SuperEDS')); } catch (e) {}
  return memoria || (memoria = inicial());
}
function gravar() { try { localStorage.setItem(CHAVE_DB, JSON.stringify(memoria)); } catch (e) {} }

function garantirMes(db, mes) {
  db.infs.forEach(f => ENTREGAS.forEach((m, i) => {
    if (db.ent.some(e => e.token === f.token && e.mes === mes && e.entrega === m[0])) return;
    const e = { id: f.token + '|' + mes + '|' + i, token: f.token, mes: mes, entrega: m[0], plataforma: m[1], repost: m[2],
      briefing: '', prazo: '', link: '', status: 'Aguardando envio', ajustes: '', post: '', repost_link: '', por: '' };
    // exemplos para a primeira visualização
    if (f.token === 'demo1' || f.token === 'demo2') { e.briefing = 'https://example.com/briefing'; e.prazo = ''; }
    if (f.token === 'demo1' && i === 0) Object.assign(e, { status: 'Publicado', link: 'https://example.com/video', post: 'https://example.com/post', repost_link: 'https://example.com/repost', por: 'Equipe Demo' });
    if (f.token === 'demo1' && i === 1) Object.assign(e, { status: 'Em análise', link: 'https://example.com/video' });
    if (f.token === 'demo1' && i === 2) Object.assign(e, { status: 'Ajustes', link: 'https://example.com/video', ajustes: 'Mostrar o produto nos primeiros 3 segundos.', por: 'Equipe Demo' });
    if (f.token === 'demo2' && i === 0) Object.assign(e, { status: 'Aprovado', link: 'https://example.com/video', por: 'Equipe Demo' });
    db.ent.push(e);
  }));
}
const linkOk = u => /^https?:\/\/\S+$/i.test(u || '');
const limparLogin = e => {
  const v = String(e || '').trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{2,60}$/.test(v) && !/^[^\s@,;]+@[^\s@,;]+\.[a-z]{2,}$/.test(v)) throw new Error('Login inválido.');
  return v;
};
const senhaNova = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), n => 'abcdefghjkmnpqrstuvwxyz23456789'[n % 31]).join('');
function loginLivre(db, nome) {
  const p = nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, '').trim().split(/\s+/);
  const base = 'we.' + (p.length > 1 ? p[0] + '.' + p[p.length - 1] : p[0]);
  let l = base, n = 2;
  while (db.infs.some(f => f.email === l)) l = base + n++;
  return l;
}function novaSessao(db, papel, email) {
  const s = 'demo-' + papel + '-' + (db.n++);
  db.sessoes[s] = { papel: papel, email: email };
  return s;
}
function avisar(db, token, texto) { db.avisos.push({ token: token, texto: texto, criado: new Date().toISOString(), lido: false }); }
function criarConta(db, f) {
  const senha = senhaNova();
  db.usuarios['menina|' + f.email] = { nome: f.nome, senha: senha, provisoria: true };
  return { nome: f.nome, email: f.email, senha: senha };
}
function sessao(db, s, papel) {
  const x = db.sessoes[s];
  if (!x || x.papel !== papel || (papel === 'equipe' && !db.equipe.includes(x.email))) throw new Error('Sessão expirada. Entre de novo.');
  return x;
}
function equipe(db, s) {
  const x = sessao(db, s, 'equipe');
  const nome = db.usuarios['equipe|' + x.email].nome;
  return { email: x.email, nome: nome || x.email, semNome: !nome, master: MASTERS.includes(x.email) || (db.promovidos || []).includes(x.email) };
}
function master(db, s) {
  const eu = equipe(db, s);
  if (!eu.master) throw new Error('Só um administrador master pode fazer isso.');
  return eu;
}
function menina(db, s) {
  const x = sessao(db, s, 'menina');
  const f = db.infs.find(i => i.email === x.email);
  if (!f) throw new Error('Sessão expirada. Seu acesso está desativado, fale com a equipe.');
  return f;
}
function entrega(db, id, token) {
  const e = db.ent.find(x => x.id === id);
  if (!e || (token && e.token !== token)) throw new Error('Entrega não encontrada.');
  return e;
}

const somar = (data, dias) => new Date(Date.parse(data) + dias * 86400000).toISOString().slice(0, 10);
// mesmos marcos do servidor: véspera, dia e 1, 3, 5 e 7 dias de atraso
const temProprio = (db, mes, f) => db.briefings.some(b => b.mes === mes && b.grupo === f.token);
const briefingDe = (db, mes, f) => db.briefings.find(b => b.mes === mes && b.grupo === f.token) ||
  db.briefings.find(b => b.mes === mes && b.grupo === f.grupo) || {};
function atrasos(db, ents, mes) {
  const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  ents.forEach(e => {
    const f = db.infs.find(i => i.token === e.token);
    if (!f) return;
    const b = briefingDe(db, mes, f);
    e.limite = e.status === 'Aprovado' ? (b.publicar || '') : (e.prazo || b.prazo || '');
    e.atraso = 0;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.limite) || !['Aguardando envio', 'Ajustes', 'Aprovado'].includes(e.status)) return;
    const dias = Math.round((Date.parse(hoje) - Date.parse(e.limite)) / 86400000);
    e.atraso = Math.max(0, dias);
    const marco = [7, 5, 3, 1, 0, -1].find(m => dias >= m);
    const id = 'atraso-' + e.id + '-' + marco + '-' + e.limite;
    if (marco === undefined || db.avisos.some(a => a.id === id)) return;
    const nome = f.nome.split(' ')[0], dia = e.limite.slice(8) + '/' + e.limite.slice(5, 7);
    const texto = marco === -1 ? 'Oi, ' + nome + '! O prazo do seu ' + e.entrega + ' está vencendo: é amanhã (' + dia + ').'
      : marco === 0 ? nome + ', o prazo do seu ' + e.entrega + ' vence hoje (' + dia + '). Envie o quanto antes.'
      : marco === 1 ? nome + ', o prazo do seu ' + e.entrega + ' (' + dia + ') passou. Envie hoje.'
      : marco === 3 ? 'Oi, ' + nome + '! Passaram 3 dias do prazo do seu ' + e.entrega + ' (' + dia + '). Envie assim que puder.'
      : marco === 5 ? nome + ', já são 5 dias de atraso no seu ' + e.entrega + ' (prazo ' + dia + '). Priorize o envio hoje.'
      : 'Atenção, ' + nome + ': seu ' + e.entrega + ' está 7 dias atrasado (prazo ' + dia + ') e a campanha está esperando por você. Poste o conteúdo e envie o link hoje. Se algo estiver impedindo, fale agora com a equipe.';
    db.avisos.push({ id: id, token: e.token, texto: texto, criado: new Date().toISOString(), lido: false });
  });
  return ents;
}

const fns = {
  entrar(db, papel, email, senha) {
    email = limparLogin(email);
    const u = db.usuarios[papel + '|' + email];
    if (!u || u.senha !== senha || (papel === 'equipe' && !db.equipe.includes(email))) throw new Error('Login ou senha incorretos.');
    return novaSessao(db, papel, email);
  },
  sair(db, s) { delete db.sessoes[s]; },
  dadosEquipe(db, s, mes) {
    const eu = equipe(db, s);
    garantirMes(db, mes);
    const ativas = db.infs.map(f => f.token);
    return { eu: eu, equipe: db.equipe.map(l => ({ login: l, nome: (db.usuarios['equipe|' + l] || {}).nome || '', master: MASTERS.includes(l) || (db.promovidos || []).includes(l), fixo: MASTERS.includes(l) })), briefings: db.briefings.filter(b => b.mes === mes),
      infs: db.infs.map(f => Object.assign({ conta: !!db.usuarios['menina|' + f.email] }, f)),
      ent: atrasos(db, db.ent.filter(e => e.mes === mes && ativas.includes(e.token)), mes) };
  },
  dadosInflu(db, s, mes) {
    const f = menina(db, s);
    garantirMes(db, mes);
    const ent = atrasos(db, db.ent.filter(e => e.token === f.token && e.mes === mes), mes);
    const b = briefingDe(db, mes, f);
    const e1 = ent[0] || {};
    return { nome: f.nome, grupo: f.grupo, email: f.email, foto: f.foto || '', provisoria: !!db.usuarios['menina|' + f.email].provisoria, ent: ent,
      briefing: { pdf: b.pdfnome || '', texto: b.texto || '', drive: b.drive || '', publicar: b.publicar || '', prazo: e1.prazo || b.prazo || '' },
      notaFiscal: ['financeiro@example.com'],
      avisos: db.avisos.filter(a => a.token === f.token).slice().reverse() };
  },
  adicionarInfluenciadoras(db, s, texto, grupo) {
    master(db, s);
    const linhas = String(texto || '').split(/\n+/).map(n => n.trim()).filter(Boolean);
    if (!linhas.length) throw new Error('Digite pelo menos um nome.');
    const novas = linhas.map(l => {
      const [nome, email] = l.split(/[,;\t]/);
      return { token: 'demo' + (db.n++), nome: nome.trim(), grupo: grupo, email: email && email.trim() ? limparLogin(email) : '' };
    });
    db.infs.push(...novas);
  },
  editarInfluenciadora(db, s, token, nome, grupo, email) {
    master(db, s);
    if (!String(nome).trim()) throw new Error('O nome não pode ficar vazio.');
    email = String(email || '').trim() ? limparLogin(email) : '';
    if (email && db.infs.some(f => f.email === email && f.token !== token)) throw new Error('Este e-mail já está em outra ficha.');
    Object.assign(db.infs.find(f => f.token === token), { nome: nome.trim(), grupo: grupo, email: email });
  },
  removerInfluenciadora(db, s, token) { master(db, s); db.infs = db.infs.filter(f => f.token !== token); },
  definirStatus(db, s, id, status, ajustes) {
    const eu = equipe(db, s), e = entrega(db, id);
    if (status === 'Ajustes') {
      if (!String(ajustes || '').trim()) throw new Error('Escreva o que precisa ajustar.');
      e.ajustes = ajustes.trim();
    }
    e.status = status; e.por = eu.nome;
    if (status === 'Ajustes') avisar(db, e.token, 'Ajuste no ' + e.entrega + ': ' + e.ajustes);
    if (status === 'Aprovado') avisar(db, e.token, 'Seu ' + e.entrega + ' foi aprovado. Pode postar!');
  },
  cancelarEnvio(db, s, id) {
    master(db, s);
    const e = entrega(db, id);
    Object.assign(e, { status: 'Aguardando envio', link: '', post: '', repost_link: '', ajustes: '', por: '' });
    db.avisos = db.avisos.filter(a => !(a.token === e.token && (String(a.id || '').startsWith('atraso-' + e.id + '-') ||
      a.texto.startsWith('Ajuste no ' + e.entrega + ':') || a.texto.startsWith('Seu ' + e.entrega + ' foi aprovado'))));
  },
  apagarBriefing(db, s, mes, grupo) {
    master(db, s);
    if (!db.briefings.some(b => b.mes === mes && b.grupo === grupo)) throw new Error('Briefing não encontrado.');
    db.briefings = db.briefings.filter(b => !(b.mes === mes && b.grupo === grupo));
    const doGrupo = db.infs.filter(f => f.token === grupo || (f.grupo === grupo && !temProprio(db, mes, f))).map(f => f.token);
    db.avisos = db.avisos.filter(a => !(doGrupo.includes(a.token) && a.texto.startsWith('Novo briefing disponível')));
  },
  editarMaterial(db, s, id, link, post, repost) {
    const eu = equipe(db, s);
    if ([link, post, repost].some(u => u && !linkOk(u))) throw new Error('Use links completos (https://...).');
    Object.assign(entrega(db, id), { link: link, post: post, repost_link: repost, por: eu.nome });
  },
  salvarBriefing(db, s, token, mes, briefing, prazo) {
    equipe(db, s);
    if (briefing && !linkOk(briefing)) throw new Error('O briefing precisa ser um link (https://...).');
    db.ent.filter(e => e.token === token && e.mes === mes).forEach(e => { e.briefing = briefing; e.prazo = prazo; });
  },
  liberarEquipe(db, s, email) {
    master(db, s);
    email = limparLogin(email);
    if (db.equipe.includes(email)) throw new Error('Este e-mail já está liberado.');
    db.equipe.push(email);
    const senha = senhaNova();
    db.usuarios['equipe|' + email] = { nome: '', senha: senha };
    return { email: email, senha: senha };
  },
  definirMaster(db, s, login, ligar) {
    const eu = master(db, s);
    if (!db.equipe.includes(login)) throw new Error('Acesso não encontrado.');
    if (MASTERS.includes(login)) throw new Error('Este acesso é master fixo.');
    if (login === eu.email) throw new Error('Peça para outro master mudar o seu acesso.');
    db.promovidos = (db.promovidos || []).filter(x => x !== login).concat(ligar ? [login] : []);
  },
  removerEquipe(db, s, email) {
    if (master(db, s).email === email) throw new Error('Você não pode remover o seu próprio acesso.');
    if (MASTERS.includes(email) || (db.promovidos || []).includes(email)) throw new Error('Um administrador master não pode ser removido.');
    db.equipe = db.equipe.filter(e => e !== email);
  },
  importarMeninas(db, s, lista) {
    master(db, s);
    if (!lista.length) throw new Error('A lista está vazia.');
    lista.forEach(x => { if (!String(x.nome).trim()) throw new Error('Há uma linha sem nome.'); if (x.email) limparLogin(x.email); });
    return lista.map(x => {
      let email = x.email ? limparLogin(x.email) : '';
      let f = db.infs.find(i => email && i.email === email) ||
        db.infs.find(i => i.nome.toLowerCase() === x.nome.toLowerCase() && i.grupo === x.grupo && (!i.email || !email));
      email = email || (f && f.email) || loginLivre(db, x.nome);
      if (f) Object.assign(f, { nome: x.nome, grupo: x.grupo, email: email });
      else db.infs.push(f = { token: 'demo' + (db.n++), nome: x.nome, grupo: x.grupo, email: email });
      return db.usuarios['menina|' + email] ? { nome: x.nome, email: email, senha: '' } : criarConta(db, f);
    });
  },
  novaSenha(db, s, token) {
    master(db, s);
    const f = db.infs.find(i => i.token === token);
    if (!f.email) throw new Error('Salve o login dela antes de gerar a senha.');
    return criarConta(db, f);
  },
  trocarSenha(db, s, atual, nova, painel) {
    const login = painel === 'equipe' ? equipe(db, s).email : menina(db, s).email;
    const u = db.usuarios[(painel === 'equipe' ? 'equipe|' : 'menina|') + login];
    if (u.senha !== atual) throw new Error('A senha atual não confere.');
    if (String(nova).length < 8) throw new Error('A senha nova precisa ter pelo menos 8 caracteres.');
    u.senha = nova; u.provisoria = false;
  },
  salvarNome(db, s, nome) {
    const eu = equipe(db, s);
    if (String(nome).trim().split(/\s+/).length < 2) throw new Error('Escreva nome e sobrenome.');
    db.usuarios['equipe|' + eu.email].nome = nome.trim();
  },
  novaSenhaEquipe(db, s, login) {
    master(db, s);
    const senha = senhaNova();
    db.usuarios['equipe|' + login] = { nome: (db.usuarios['equipe|' + login] || {}).nome || '', senha: senha };
    return { email: login, senha: senha };
  },
  salvarFoto(db, s, foto) { menina(db, s).foto = foto; },
  lerAvisos(db, s) { const f = menina(db, s); db.avisos.forEach(a => { if (a.token === f.token) a.lido = true; }); },
  publicarBriefing(db, s, grupo, mes, pdf, prazo, texto, publicar, drive) {
    equipe(db, s);
    if (drive && !linkOk(drive)) throw new Error('A pasta do Drive precisa ser um link (https://...).');
    if (!prazo) throw new Error('Escolha o prazo de entrega.');
    const pessoa = db.infs.find(f => f.token === grupo);
    if (!['Todos', 'SuperEDS Reality Maxton', 'SuperEDS'].includes(grupo) && !pessoa) throw new Error('Escolha quem vai receber o briefing.');
    const grupos = grupo === 'Todos' ? ['SuperEDS Reality Maxton', 'SuperEDS'] : [grupo];
    const antigo = g => db.briefings.find(b => b.grupo === g && b.mes === mes) || {};
    if (!pdf && !String(texto).trim() && !grupos.every(g => antigo(g).pdf)) throw new Error('Anexe o PDF do briefing ou escreva as orientações.');
    grupos.forEach(g => {
      const r = antigo(g);
      db.briefings = db.briefings.filter(b => !(b.grupo === g && b.mes === mes));
      db.briefings.push({ grupo: g, mes: mes, prazo: prazo, texto: texto, publicar: publicar, drive: drive,
        pdf: pdf ? pdf.dados : r.pdf || '', pdfnome: pdf ? pdf.nome : r.pdfnome || '' });
    });
    const dm = v => v.slice(8) + '/' + v.slice(5, 7);
    db.infs.filter(f => pessoa ? f === pessoa : grupos.includes(f.grupo) && !temProprio(db, mes, f)).forEach(f => avisar(db, f.token, 'Novo briefing disponível. Entregue os vídeos até ' + dm(prazo) + '.'));
  },
  baixarPdf(db, s, mes, grupo) {
    if ((db.sessoes[s] || {}).papel === 'menina') grupo = briefingDe(db, mes, menina(db, s)).grupo; else equipe(db, s);
    const b = db.briefings.find(x => x.mes === mes && x.grupo === grupo);
    if (!b || !b.pdf) throw new Error('Este briefing não tem PDF.');
    return { nome: b.pdfnome, dados: b.pdf };
  },
  enviarConteudo(db, s, id, link) {
    const f = menina(db, s), e = entrega(db, id, f.token);
    if (!linkOk(link)) throw new Error('Cole um link válido (começando com https://).');
    if (['Aguardando envio', 'Ajustes', 'Em análise'].indexOf(e.status) < 0) throw new Error('Este conteúdo já foi aprovado.');
    Object.assign(e, { link: link, status: 'Em análise' });
  },
  enviarPostagem(db, s, id, post, repost) {
    const f = menina(db, s), e = entrega(db, id, f.token);
    if (!linkOk(post)) throw new Error('Cole o link da postagem (começando com https://).');
    if (e.repost === 'sim' && !linkOk(repost)) throw new Error('Cole também o link do repost no TikTok.');
    Object.assign(e, { post: post, repost_link: repost, status: 'Publicado' });
  }
};

window.DEMO = {
  async chamar(fn, args) {
    const db = ler();
    const r = fns[fn].apply(null, [db].concat(args));
    gravar();
    return r === undefined ? true : JSON.parse(JSON.stringify(r));
  },
  // cadastra no navegador os acessos gerados (usado só nos testes locais)
  semear(s) {
    const db = inicial();
    Object.assign(db, { infs: [], avisos: [], equipe: [], usuarios: {}, semeada: true });
    s.equipe.forEach(a => { db.equipe.push(a.login); db.usuarios['equipe|' + a.login] = { nome: '', senha: a.senha }; });
    s.meninas.forEach(m => {
      db.infs.push({ token: 'demo' + (db.n++), nome: m.nome, grupo: m.grupo, email: m.login });
      db.usuarios['menina|' + m.login] = { nome: m.nome, senha: m.senha, provisoria: true };
    });
    memoria = db; gravar();
  },
  semeada() { return !!ler().semeada; },
  contaExemplo(papel) { return this.chamar('entrar', [papel, EXEMPLO[papel], SENHA_EXEMPLO]); },
  zerar() { memoria = null; try { localStorage.removeItem(CHAVE_DB); } catch (e) {} }
};
}
