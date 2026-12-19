// App do Método Bem Viver: as práticas do dia e a nota de domingo do piloto.
// Tudo fica guardado no celular (localStorage) e é enviado para /bemviver/api/ quando há internet.
// As "três coisas boas" e a escrita livre da noite nunca saem do celular.
'use strict';

// ---------- Só na cópia de teste (*.workers.dev): simular a data ----------
// No endereço oficial este bloco não faz nada.
const COPIA_DE_TESTE = /\.workers\.dev$/.test(location.hostname);
if (COPIA_DE_TESTE) {
  let alvo = null;
  try { alvo = localStorage.getItem('bemviver.simular'); } catch { /* segue com a data real */ }
  if (alvo && /^\d{4}-\d{2}-\d{2}$/.test(alvo)) {
    const DataReal = Date;
    const agora = new DataReal();
    const [a, m, d] = alvo.split('-').map(Number);
    const desloc = new DataReal(a, m - 1, d, agora.getHours(), agora.getMinutes(), agora.getSeconds()) - agora;
    class DataSimulada extends DataReal {
      constructor(...args) { if (args.length) super(...args); else super(DataReal.now() + desloc); }
      static now() { return DataReal.now() + desloc; }
    }
    window.Date = DataSimulada;
  }
  document.addEventListener('DOMContentLoaded', () => {
    const opcoes = [
      ['', 'Data real (hoje)'],
      ['2026-11-18', '18/11: antes do início'],
      ['2026-11-24', '24/11: semana 1, dia comum'],
      ['2026-11-29', '29/11: 1º domingo'],
      ['2026-12-16', '16/12: semana 4'],
      ['2026-12-20', '20/12: último domingo'],
    ];
    const sel = document.createElement('select');
    sel.setAttribute('aria-label', 'Simular a data');
    for (const [v, t] of opcoes) {
      const o = document.createElement('option');
      o.value = v; o.textContent = t; o.selected = v === (alvo || '');
      sel.append(o);
    }
    sel.addEventListener('change', () => {
      try { if (sel.value) localStorage.setItem('bemviver.simular', sel.value); else localStorage.removeItem('bemviver.simular'); } catch { /* */ }
      location.reload();
    });
    const faixa = document.createElement('div');
    faixa.className = 'faixa-teste';
    const rot = document.createElement('span');
    rot.textContent = 'Cópia de teste · ';
    faixa.append(rot, sel);
    document.body.prepend(faixa);
  });
}

const INICIO_PILOTO = '2026-11-23'; // segunda-feira da semana 1 (piloto de 23/11 a 20/12/2026)

const PERGUNTAS = [
  { tema: 'Escutar sem consertar', pergunta: 'O que está pesando para você agora?', gesto: 'Ouça até o fim, sem dar conselho.' },
  { tema: 'Gratidão dita em voz alta', pergunta: 'Sabe o que eu nunca te disse?', gesto: 'Diga à pessoa o que ela fez de bom na sua vida.' },
  { tema: 'Pedir e oferecer ajuda', pergunta: 'Em que eu posso te ajudar esta semana?', gesto: 'Faça um pedido simples e aceite ajuda.' },
  { tema: 'Lembrar juntos', pergunta: 'Qual foi o dia mais feliz que vivemos juntos?', gesto: 'Revivam uma boa lembrança, com fotos ou objetos.' },
];

// Foco de cada semana do piloto: o ritual fica igual, um pilar ganha destaque e um extra.
const FOCOS = [
  { nome: 'Corpo', extra: 'Nesta semana, faça o suspiro fisiológico de 5 minutos todo dia e os três minutos de movimento.' },
  { nome: 'Pessoas', extra: 'Nesta semana, escreva uma carta de gratidão a alguém vivo, e leia para a pessoa ou envie.' },
  { nome: 'Encantamento', extra: 'Nesta semana, faça uma caminhada mais longa num lugar bonito, sem celular, por uns 30 minutos.' },
  { nome: 'Sentido', extra: 'Nesta semana, procure a sua Zona de Entusiasmo: para quem a minha vida faz diferença, e o que eu faço com facilidade e entusiasmo e quero continuar fazendo?' },
];

// Abertura de cada semana: aparece no topo da aba Hoje até a pessoa tocar em "Começar a semana".
const ABERTURAS = [
  'Começamos pelo corpo, porque é nele que a paz chega primeiro. Esta semana, o suspiro fisiológico de 5 minutos todo dia e três minutos de passo rápido. Pouco, mas todo dia.',
  'Uma semana já foi. Agora, as pessoas. Esta semana, escreva uma carta de gratidão a alguém vivo, e leia para a pessoa ou envie. Quem recebe costuma ficar mais feliz do que a gente imagina.',
  'Metade do caminho. Esta semana, abra os olhos para o que é bonito: uma caminhada mais longa num lugar de que você gosta, sem celular, por uns 30 minutos.',
  'Última semana. Agora a pergunta é para onde a sua vida quer ir: para quem ela faz diferença, e o que você faz com facilidade e entusiasmo e quer continuar fazendo?',
];

const AUDIOS = {
  boasVindas: '/bemviver/audio/1-boas-vindas.mp3',
  manha: '/bemviver/audio/2-comeco-do-dia.mp3',
  respiro1: '/bemviver/audio/3a-respiro-1-minuto.mp3',
  respiro5: '/bemviver/audio/3b-respiro-5-minutos.mp3',
  noite: '/bemviver/audio/4-noite.mp3',
  domingo: '/bemviver/audio/5-domingo.mp3',
  caminhada: '/bemviver/audio/6-caminhada-1-minuto.mp3',
  cancao: '/bemviver/audio/7-cancao-o-amor-precisa-viver.mp3',
};

const TESTE_ZONA = 'Ritmo certo: consigo respirar pelo nariz com calma e sorrir? Se não, diminua um pouco.';

const VINCULOS = ['Filha ou filho', 'Marido, esposa ou companheiro(a)', 'Amiga ou amigo', 'Irmã ou irmão', 'Mãe ou pai', 'Neta ou neto', 'Outra pessoa'];

// ---------- Guardar no celular ----------

function ler(chave, padrao) {
  try {
    const v = localStorage.getItem('bemviver.' + chave);
    return v === null ? padrao : JSON.parse(v);
  } catch {
    return padrao;
  }
}

// Caixa de texto que cresce sozinha conforme a pessoa escreve (nada fica cortado).
const observarTamanho = typeof ResizeObserver === 'function'
  ? new ResizeObserver((itens) => {
    for (const it of itens) {
      const t = it.target;
      const largura = Math.round(it.contentRect.width);
      if (largura && largura !== t._largura) { t._largura = largura; ajustarAltura(t); }
    }
  })
  : null;

function ajustarAltura(t) {
  if (!t.isConnected || !t.offsetWidth) return;
  t.style.height = 'auto';
  t.style.height = (t.scrollHeight + 4) + 'px';
}

function textoQueCresce(atributos, valor) {
  const t = el('textarea', { class: 'cresce', ...atributos }, valor || '');
  t.addEventListener('input', () => ajustarAltura(t));
  if (observarTamanho) observarTamanho.observe(t);
  return t;
}

function gravar(chave, valor) {
  try { localStorage.setItem('bemviver.' + chave, JSON.stringify(valor)); } catch { /* modo privado: segue sem guardar */ }
}

// ---------- Datas (sempre no fuso do celular) ----------

function isoLocal(d) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${dia}`;
}

function hoje() { return isoLocal(new Date()); }

// Antes de 23/11 o app já funciona: a pessoa entra, instala, guarda os áudios e
// experimenta o suspiro, mas as práticas e o domingo só contam a partir do início.
function antesDoInicio() { return hoje() < INICIO_PILOTO; }

function diasParaComecar() {
  const a = new Date(hoje() + 'T12:00:00'), b = new Date(INICIO_PILOTO + 'T12:00:00');
  return Math.round((b - a) / 86400000);
}

function domingoDaSemana() {
  const d = new Date();
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7)); // domingo que fecha a semana (hoje, se for domingo)
  return isoLocal(d);
}

function dataCurta(iso) { return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`; }

function semanaDoPiloto() {
  const inicio = new Date(INICIO_PILOTO + 'T00:00:00');
  const dias = Math.floor((new Date() - inicio) / 86400000);
  return Math.min(4, Math.max(1, Math.floor(dias / 7) + 1));
}

function saudacao() {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

// ---------- Envio com fila para quando não há internet ----------

async function enviar(rota, dados) {
  const r = await fetch('/bemviver/api/' + rota, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(dados),
  });
  const corpo = await r.json().catch(() => ({}));
  if (!r.ok) {
    const erro = new Error(corpo.erro || 'falha ao enviar');
    erro.definitivo = r.status >= 400 && r.status < 500;
    throw erro;
  }
  return corpo;
}

// A fila guarda só o estado mais recente de cada dia e de cada domingo.
function enfileirar(rota, chave, dados) {
  const fila = ler('fila', {});
  fila[rota + ':' + chave] = { rota, dados };
  gravar('fila', fila);
  esvaziarFila();
}

let esvaziando = false;
async function esvaziarFila() {
  if (esvaziando) return;
  esvaziando = true;
  try {
    const fila = ler('fila', {});
    for (const [chave, item] of Object.entries(fila)) {
      try {
        await enviar(item.rota, item.dados);
        const atual = ler('fila', {});
        if (atual[chave] && JSON.stringify(atual[chave]) === JSON.stringify(item)) delete atual[chave];
        gravar('fila', atual);
      } catch (e) {
        if (e.definitivo) { const atual = ler('fila', {}); delete atual[chave]; gravar('fila', atual); continue; }
        break; // sem internet: tenta de novo depois
      }
    }
  } finally {
    esvaziando = false;
    document.getElementById('aviso-rede').hidden = Object.keys(ler('fila', {})).length === 0 || navigator.onLine;
  }
}

window.addEventListener('online', esvaziarFila);
window.addEventListener('offline', () => {
  if (Object.keys(ler('fila', {})).length) document.getElementById('aviso-rede').hidden = false;
});

// ---------- Pequenos construtores de tela ----------

function el(tag, attrs = {}, ...filhos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  for (const f of filhos.flat()) if (f != null) n.append(f);
  return n;
}

function botaoMarcar(rotulo, ligado, aoMudar) {
  const b = el('button', { type: 'button', class: 'marcar', 'aria-pressed': String(!!ligado) }, rotulo);
  b.addEventListener('click', () => {
    const novo = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(novo));
    aoMudar(novo);
  });
  return b;
}

function escala(min, max, valor, aoEscolher, classe = '') {
  const caixa = el('div', { class: 'escala ' + classe, role: 'group' });
  for (let i = min; i <= max; i++) {
    const b = el('button', { type: 'button', 'aria-pressed': String(valor === i) }, String(i));
    b.addEventListener('click', () => {
      caixa.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', 'true');
      aoEscolher(i);
    });
    caixa.append(b);
  }
  return caixa;
}

function simNao(valor, aoEscolher) {
  const caixa = el('div', { class: 'opcoes', role: 'group' });
  for (const [rotulo, v] of [['Sim', true], ['Não', false]]) {
    const b = el('button', { type: 'button', 'aria-pressed': String(valor === v) }, rotulo);
    b.addEventListener('click', () => {
      caixa.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', 'true');
      aoEscolher(v);
    });
    caixa.append(b);
  }
  return caixa;
}

// ---------- Tela acesa e controles na tela bloqueada ----------
// Enquanto um áudio toca ou o suspiro guiado está na tela, o celular não apaga a tela
// (Screen Wake Lock). Nos celulares sem esse recurso, o app segue normalmente.

const motivosTelaAcesa = new Set();
let travaTela = null;

async function pedirTelaAcesa() {
  if (!('wakeLock' in navigator) || travaTela || document.visibilityState !== 'visible') return;
  try {
    travaTela = await navigator.wakeLock.request('screen');
    travaTela.addEventListener('release', () => { travaTela = null; });
  } catch { travaTela = null; /* economia de bateria ou sem permissão: segue sem */ }
}

function manterTelaAcesa(motivo, ligar) {
  if (ligar) motivosTelaAcesa.add(motivo); else motivosTelaAcesa.delete(motivo);
  if (motivosTelaAcesa.size) pedirTelaAcesa();
  else if (travaTela) { travaTela.release().catch(() => {}); travaTela = null; }
  if (!motivosTelaAcesa.size && typeof mostrarAvisoAtualizar === 'function') mostrarAvisoAtualizar();
}

// O navegador solta a trava quando a pessoa sai do app; ao voltar, pede de novo.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && motivosTelaAcesa.size) pedirTelaAcesa();
});

// Nome do áudio, do Vladimir e do método na tela bloqueada, com tocar, pausar e voltar 10 s.
function controlesTelaBloqueada(player, titulo) {
  if (!('mediaSession' in navigator)) return;
  const ms = navigator.mediaSession;
  try {
    ms.metadata = new MediaMetadata({
      title: titulo,
      artist: 'Vladimir Hersen',
      album: 'Método Bem Viver',
      artwork: [{ src: '/bemviver/icone-512.png', sizes: '512x512', type: 'image/png' }],
    });
    const acoes = {
      play: () => player.play(),
      pause: () => player.pause(),
      seekbackward: (d) => { player.currentTime = Math.max(0, player.currentTime - ((d && d.seekOffset) || 10)); },
      seekforward: (d) => { player.currentTime = Math.min(player.duration || Infinity, player.currentTime + ((d && d.seekOffset) || 10)); },
      seekto: (d) => { if (d && d.seekTime != null) player.currentTime = d.seekTime; },
    };
    for (const [acao, fn] of Object.entries(acoes)) {
      try { ms.setActionHandler(acao, fn); } catch { /* ação não suportada neste celular */ }
    }
  } catch { /* navegador antigo: segue sem controles */ }
}

// Player que dá lugar a um aviso enquanto o áudio não existir.
// Só um áudio toca por vez; enquanto toca, a tela fica acesa.
const audioExiste = {};
let playerAtivo = null;
function audio(src, titulo = 'Método Bem Viver') {
  const caixa = el('div');
  const emBreve = () => caixa.replaceChildren(el('p', { class: 'suave' }, 'Este áudio chega em breve.'));
  const tocar = () => {
    const player = el('audio', { controls: true, preload: 'none', src });
    player.addEventListener('play', () => {
      if (playerAtivo && playerAtivo !== player) playerAtivo.pause();
      playerAtivo = player;
      controlesTelaBloqueada(player, titulo);
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
      manterTelaAcesa('audio', true);
    });
    const parou = () => {
      if (playerAtivo !== player) return;
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
      manterTelaAcesa('audio', false);
    };
    player.addEventListener('pause', parou);
    player.addEventListener('ended', parou);
    caixa.replaceChildren(player);
    return player;
  };
  // Primeiro um botão grande que diz o que é; o player só aparece (e já toca) depois do toque.
  const botao = el('button', { type: 'button', class: 'ouvir' }, '▶  Ouvir: ' + titulo);
  botao.addEventListener('click', () => { const pl = tocar(); pl.play().catch(() => {}); });
  caixa.replaceChildren(botao);
  audioExiste[src] ??= fetch(src, { method: 'HEAD' }).then((r) => r.ok).catch(() => null);
  audioExiste[src].then((ok) => { if (ok === false) emBreve(); });
  return caixa;
}

const app = document.getElementById('app');
const titulo = document.getElementById('titulo');
const abas = document.getElementById('abas');

function mostrar(...filhos) {
  // Ao trocar de tela, o áudio que estava tocando para (o elemento sai da página).
  if (playerAtivo) { playerAtivo.pause(); playerAtivo = null; manterTelaAcesa('audio', false); }
  manterTelaAcesa('pausa', false);
  app.replaceChildren(...filhos.filter(Boolean));
  window.scrollTo(0, 0);
}

// ---------- Entrada no piloto ----------

function telaEntrar() {
  abas.hidden = true;
  titulo.textContent = 'Método Bem Viver';
  const dados = { nota: null, dias_paz: null };
  // O link do email pode trazer o nome e o WhatsApp já preenchidos (?nome=...&whatsapp=...).
  const doLink = new URLSearchParams(location.search);
  const limpo = (v) => (v && !/^\{\$/.test(v) ? v.trim() : ''); // ignora campo vazio do MailerLite
  const nome = el('input', { type: 'text', id: 'nome', autocomplete: 'given-name', maxlength: '80', value: limpo(doLink.get('nome')) });
  const whats = el('input', { type: 'tel', id: 'whats', autocomplete: 'tel', inputmode: 'tel', placeholder: '(21) 99999-9999', maxlength: '30', value: limpo(doLink.get('whatsapp')) });
  const aceite = el('input', { type: 'checkbox', id: 'aceite' });
  const msg = el('p', { role: 'status' });
  const botao = el('button', { type: 'submit' }, 'Começar');

  const form = el('form', { class: 'cartao', novalidate: true },
    el('h2', {}, 'Boas-vindas ao piloto'),
    el('p', {}, 'Quatro semanas de práticas de poucos minutos por dia, com o Vladimir Hersen, de 23 de novembro a 20 de dezembro.'),
    el('label', { for: 'nome' }, 'Seu nome'), nome,
    el('label', { for: 'whats' }, 'WhatsApp com DDD'), whats,
    el('p', { class: 'suave' }, 'Só o Vladimir vê esse número, para falar com você se precisar.'),
    el('label', {}, 'De 0 a 10, qual é a sua satisfação com a sua vida hoje?'),
    escalaSatisfacao(null, (v) => { dados.nota = v; }),
    el('label', {}, 'Na última semana, em quantos dias você sentiu paz?'),
    escala(0, 7, null, (v) => { dados.dias_paz = v; }, 'oito'),
    el('label', { class: 'consentimento', for: 'aceite' }, aceite,
      el('span', {}, 'Quero participar do piloto. Concordo que o Vladimir veja minhas respostas para acompanhar o método. Elas não serão publicadas nem passadas a ninguém, e posso sair quando quiser.')),
    msg, botao,
  );

  const avisoNavegador = navegadorEmbutido()
    ? el('section', { class: 'cartao destaque' },
      el('h2', {}, 'Abra no navegador do celular'),
      el('p', {}, sistema() === 'ios'
        ? 'Você abriu o link dentro do WhatsApp (ou de outro app), e ali o seu cadastro não fica guardado. Toque nos três pontinhos ou no ícone da bússola e escolha "Abrir no Safari". Depois coloque o app na tela do celular.'
        : 'Você abriu o link dentro do WhatsApp (ou de outro app), e ali o seu cadastro não fica guardado. Toque nos três pontinhos e escolha "Abrir no Chrome". Depois coloque o app na tela do celular.'))
    : null;
  const jaFiz = el('section', { class: 'cartao' },
    el('h2', {}, 'Já se cadastrou antes?'),
    el('p', {}, 'Se você já preencheu esta tela em outro momento, não precisa fazer de novo.'),
    el('button', { type: 'button', class: 'secundario', onclick: telaVoltar }, 'Já me cadastrei'),
  );

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    msg.className = 'erro';
    if (!nome.value.trim()) return void (msg.textContent = 'Escreva seu nome.');
    if (whats.value.replace(/\D/g, '').length < 10) return void (msg.textContent = 'Escreva o WhatsApp com DDD.');
    if (dados.nota === null) return void (msg.textContent = 'Escolha a nota de 0 a 10.');
    if (dados.dias_paz === null) return void (msg.textContent = 'Escolha em quantos dias sentiu paz.');
    if (!aceite.checked) return void (msg.textContent = 'Marque a concordância para participar.');
    botao.disabled = true;
    msg.className = 'suave';
    msg.textContent = 'Enviando…';
    try {
      const r = await enviar('entrar', { nome: nome.value, whatsapp: whats.value, nota: dados.nota, dias_paz: dados.dias_paz, consentimento: true });
      gravar('id', r.id);
      gravar('inicio', { nota: dados.nota, dias_paz: dados.dias_paz });
      gravar('nome', nome.value.trim().split(/\s+/)[0]);
      guardarDeVez();
      telaBoasVindas();
    } catch (e) {
      botao.disabled = false;
      msg.className = 'erro';
      msg.textContent = navigator.onLine ? 'Não deu certo agora. Tente de novo em instantes.' : 'Você está sem internet. Conecte-se para entrar no piloto.';
    }
  });
  mostrar(avisoNavegador, form, jaFiz);
}

// Links abertos dentro do WhatsApp, Instagram ou Facebook usam um navegador embutido,
// que apaga o que o app guarda. Nesses casos o cadastro "some" a cada abertura.
function navegadorEmbutido() {
  return /WhatsApp|Instagram|FBAN|FBAV|FB_IAB|Line\/|MicroMessenger/i.test(navigator.userAgent);
}

// Pede ao navegador que não apague o que o app guardou quando o celular precisar de espaço.
function guardarDeVez() {
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch { /* */ }
}

function telaVoltar() {
  abas.hidden = true;
  titulo.textContent = 'Método Bem Viver';
  const whats = el('input', { type: 'tel', id: 'whats-voltar', autocomplete: 'tel', inputmode: 'tel', placeholder: '(21) 99999-9999', maxlength: '30' });
  const msg = el('p', { role: 'status' });
  const botao = el('button', { type: 'submit' }, 'Entrar');
  const form = el('form', { class: 'cartao', novalidate: true },
    el('h2', {}, 'Que bom te ver de novo'),
    el('p', {}, 'Escreva o WhatsApp que você usou no cadastro.'),
    el('label', { for: 'whats-voltar' }, 'WhatsApp com DDD'), whats,
    msg, botao,
    el('button', { type: 'button', class: 'secundario', onclick: telaEntrar }, 'Voltar para o cadastro'),
  );
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    msg.className = 'erro';
    if (whats.value.replace(/\D/g, '').length < 10) return void (msg.textContent = 'Escreva o WhatsApp com DDD.');
    botao.disabled = true;
    msg.className = 'suave';
    msg.textContent = 'Procurando…';
    try {
      const r = await enviar('voltar', { whatsapp: whats.value });
      gravar('id', r.id);
      if (r.nome) gravar('nome', r.nome);
      guardarDeVez();
      irPara(new Date().getDay() === 0 && !antesDoInicio() ? 'domingo' : 'hoje');
    } catch (e) {
      botao.disabled = false;
      msg.className = 'erro';
      msg.textContent = !navigator.onLine ? 'Você está sem internet. Conecte-se e tente de novo.'
        : e.definitivo ? 'Não achei esse número. Confira os dígitos ou faça o cadastro.' : 'Não deu certo agora. Tente de novo em instantes.';
    }
  });
  mostrar(form);
}

function telaBoasVindas() {
  abas.hidden = true;
  titulo.textContent = 'Que bom que você chegou';
  mostrar(
    el('section', { class: 'cartao' },
      el('h2', {}, 'Ouça primeiro'),
      el('p', {}, 'Cinco minutos com o Vladimir explicando como funciona.'),
      audio(AUDIOS.boasVindas, 'as boas-vindas'),
      el('h3', {}, 'Os quatro pilares'),
      el('p', {}, el('b', {}, 'Bem respirar'), ': o suspiro fisiológico, 1 minuto na hora do aperto, ou 5 minutos quando houver tempo.'),
      el('p', {}, el('b', {}, 'Bem fazer'), ': três minutos de movimento ao longo do dia e uma coisa pequena que te dá vida.'),
      el('p', {}, el('b', {}, 'Bem querer'), ': um gesto de carinho para alguém por dia (uma mensagem, uma ligação ou uma palavra ao vivo) e, uma vez por semana, um Encontro de Verdade.'),
      el('p', {}, el('b', {}, 'Bem ver'), ': à noite, três coisas boas do dia e desejar o bem a quem você ama.'),
      el('p', {}, 'Em dia corrido, faça a versão mínima: um minuto de cada já conta. Nunca zero, nunca forçado.'),
      el('p', { class: 'suave' }, TESTE_ZONA),
      el('p', { class: 'suave' }, '"A felicidade vem de uma vida significativa e não de uma vida fácil." Maria Nogueira Maia'),
      el('h3', {}, 'Experimente agora'),
      el('p', {}, 'Dê uma nota para a sua tensão, faça 1 minuto de suspiro fisiológico e dê a nota de novo. Veja com os seus próprios olhos o que um minuto faz.'),
      el('button', { type: 'button', onclick: () => fazerRespiro(60) }, 'Fazer o teste agora'),
      el('button', { type: 'button', class: 'secundario', onclick: () => irPara('hoje') }, 'Ir para o meu dia'),
    ),
  );
}

// ---------- Hoje ----------

// Desafios de uma vez no piloto, um por semana a partir da semana 2. Cada um tem um botão
// só, conta como prática no dia em que foi marcado e fica disponível até o fim do piloto.
// 03/12: carta de gratidão (semana 2). Proposta de 03/12: caminhada num lugar bonito
// (semana 3) e Zona de Entusiasmo (semana 4), com os textos dos emails dessas semanas.
const DESAFIOS = [
  {
    campo: 'carta_entregue', semana: 2, icone: '✉️', titulo: 'Carta de gratidão', pilar: 'Bem querer · semana 2',
    textos: ['Escreva uma carta de gratidão a alguém vivo que fez diferença na sua vida. Depois, leia para a pessoa ou envie.'],
    obs: 'Pode ser à mão ou no celular. O que você escreve não fica no app: aqui você só marca quando entregar.',
    botao: 'Entreguei a carta', hoje: 'Você entregou a carta hoje. Que bom!', em: 'Você entregou a carta em', menu: 'entregue em',
    depois: 'Dá para entregar mesmo depois desta semana. O botão fica aqui até o fim do piloto.',
    linhaDia: 'Entreguei a carta de gratidão', resumo: 'Carta de gratidão: entregue em', resumoVazio: 'Carta de gratidão: ainda não marcada.',
  },
  {
    campo: 'caminhada_longa', semana: 3, icone: '🌳', titulo: 'Caminhada num lugar bonito', pilar: 'Encantamento · semana 3',
    textos: ['Uma vez nesta semana, faça uma caminhada mais longa num lugar bonito, sem celular, por uns 30 minutos.',
      'Pode ser praia, parque, praça arborizada, uma rua de que você gosta. Ande devagar e repare: a cor das folhas, o som, o cheiro, o céu.'],
    obs: 'Deixe o celular em casa ou guardado. Quando voltar, abra o app e marque.',
    botao: 'Fiz a caminhada', hoje: 'Você fez a caminhada hoje. Que bom!', em: 'Você fez a caminhada em', menu: 'feita em',
    depois: 'Dá para fazer mesmo depois desta semana. O botão fica aqui até o fim do piloto.',
    linhaDia: 'Fiz a caminhada num lugar bonito', resumo: 'Caminhada num lugar bonito: feita em', resumoVazio: 'Caminhada num lugar bonito: ainda não marcada.',
  },
  {
    campo: 'zona_entusiasmo', semana: 4, icone: '🧭', titulo: 'A minha Zona de Entusiasmo', pilar: 'Sentido · semana 4',
    textos: ['Reserve um momento calmo e responda, por escrito, a duas perguntas.',
      'Não precisa de resposta bonita nem definitiva. A primeira que vier já é uma pista.'],
    // 17/12 (pedido do Vladimir): espaço para responder aqui mesmo no app. As respostas
    // ficam só neste celular (como a Escrita livre da noite), nunca vão para o servidor.
    perguntas: [
      { rotulo: '1. Para quem a minha vida faz diferença?', dica: 'Pense em pessoas, grupos, bichos, lugares...' },
      { rotulo: '2. O que eu faço com facilidade e entusiasmo e quero continuar fazendo?', dica: 'Pode ser algo simples do dia a dia.' },
    ],
    obs: 'Se preferir, escreva no papel. Depois de responder, toque no botão abaixo para marcar.',
    botao: 'Respondi as duas perguntas', hoje: 'Você respondeu hoje. Que bom!', em: 'Você respondeu em', menu: 'respondida em',
    depois: 'Dá para responder mesmo depois desta semana. O botão fica aqui até o fim do piloto.',
    linhaDia: 'Respondi as perguntas da Zona de Entusiasmo', resumo: 'Zona de Entusiasmo: respondida em', resumoVazio: 'Zona de Entusiasmo: ainda não marcada.',
  },
];

const REGISTRO_VAZIO = { respiros: [], movimento: 0, vida: false, contato: false, noite: false, encontro: false,
  carta_entregue: false, caminhada_longa: false, zona_entusiasmo: false, paz: null };

function registroDe(dia) {
  return { ...REGISTRO_VAZIO, ...(ler('registros', {})[dia] || {}) };
}

// Média só dos suspiros com nota. O suspiro marcado depois, no dia seguinte, não tem nota
// (ninguém lembra a tensão de ontem): conta como feito, mas fica fora da média.
function mediaTensao(respiros) {
  const comNota = respiros.filter((r) => typeof r.antes === 'number' && typeof r.depois === 'number');
  if (!comNota.length) return null;
  const soma = comNota.reduce((t, r) => ({ a: t.a + r.antes, d: t.d + r.depois }), { a: 0, d: 0 });
  return { antes: soma.a / comNota.length, depois: soma.d / comNota.length, n: comNota.length };
}

// Frase do cartão do suspiro: quantas vezes hoje e, se houver nota, a tensão média.
// O suspiro marcado no botão "Fiz o suspiro hoje" conta nas vezes, mas não tem nota.
function textoRespiros(respiros) {
  if (!respiros.length) return [];
  const m = mediaTensao(respiros);
  const v = (n) => `${n} ${n === 1 ? 'vez' : 'vezes'}`;
  const semNota = respiros.length - (m ? m.n : 0);
  if (!m) return [`Hoje: suspiro feito${respiros.length > 1 ? ', ' + v(respiros.length) : ''}.`];
  const tensao = `tensão média de ${m.antes.toFixed(1).replace('.', ',')} para ${m.depois.toFixed(1).replace('.', ',')}`;
  return [semNota ? `Hoje: ${v(respiros.length)} (${semNota} sem nota). Com a nota, ${tensao}.` : `Hoje: ${v(respiros.length)}, ${tensao}.`];
}

function praticou(reg) {
  return reg.respiros.length > 0 || reg.movimento > 0 || reg.vida || reg.contato || reg.noite || reg.encontro
    || DESAFIOS.some((x) => reg[x.campo]);
}

// Dias de segunda a domingo da semana atual (a semana fecha no domingo).
function diasDaSemanaAtual() {
  const dom = new Date(domingoDaSemana() + 'T12:00:00');
  return [6, 5, 4, 3, 2, 1, 0].map((k) => { const d = new Date(dom); d.setDate(d.getDate() - k); return isoLocal(d); });
}

// Dia desta semana em que a pessoa marcou o Encontro de Verdade (ou null).
function diaDoEncontro() {
  const regs = ler('registros', {});
  return diasDaSemanaAtual().find((d) => regs[d] && regs[d].encontro) || null;
}

// Desafio de uma vez no piloto (carta, caminhada, Zona de Entusiasmo): dia em que a pessoa
// marcou (ou null). Procura em todos os dias do piloto, porque dá para fazer depois da semana.
function diaDoDesafio(campo) {
  const regs = ler('registros', {});
  return Object.keys(regs).sort().find((d) => d >= INICIO_PILOTO && regs[d] && regs[d][campo]) || null;
}

function salvarRegistro(dia, reg) {
  const todos = ler('registros', {});
  const jaTinhaFlor = todos[dia] ? praticou({ ...REGISTRO_VAZIO, ...todos[dia] }) : false;
  todos[dia] = reg;
  gravar('registros', todos);
  const m = mediaTensao(reg.respiros);
  enfileirar('registro', dia, {
    id: ler('id'), dia,
    respiros: reg.respiros.length,
    tensao_antes: m ? Math.round(m.antes * 10) / 10 : null,
    tensao_depois: m ? Math.round(m.depois * 10) / 10 : null,
    movimento: reg.movimento, vida: reg.vida, contato: reg.contato, noite: reg.noite, encontro: reg.encontro,
    ...Object.fromEntries(DESAFIOS.map((x) => [x.campo, !!reg[x.campo]])), paz: reg.paz,
  });
  if (!jaTinhaFlor && praticou(reg) && dia === hoje() && !antesDoInicio()) avisarFlorPlantada(dia);
}

// Na primeira prática marcada do dia, a pessoa recebe o aviso de que a flor dela foi plantada.
// Uma vez por dia; some sozinho em alguns segundos.
function avisarFlorPlantada(dia) {
  if (ler('florAvisada', '') === dia) return;
  gravar('florAvisada', dia);
  const aviso = document.getElementById('aviso-flor');
  if (!aviso) return;
  aviso.querySelector('button').onclick = () => { aviso.hidden = true; telaJardim(); };
  aviso.hidden = false;
  clearTimeout(avisarFlorPlantada.tempo);
  avisarFlorPlantada.tempo = setTimeout(() => { aviso.hidden = true; }, 7000);
}

function ontem() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return isoLocal(d);
}

// ---------- Intenção da semana no alto da tela Hoje ----------
// 30/11 (pedido do Vladimir): a intenção escrita no domingo aparece a semana toda no alto
// da tela Hoje, para lembrar do compromisso. Ela fica só no celular (bemviver.intencoes),
// guardada pela data do domingo em que foi escrita: a de 29/11 vale de 30/11 a 5/12.
// No domingo seguinte, a antiga continua valendo até a pessoa escrever a nova.
const PRIMEIRO_DOMINGO = '2026-11-29';

function domingoAnterior(iso) {
  const d = new Date(iso + 'T12:00:00');
  d.setDate(d.getDate() - (d.getDay() === 0 ? 7 : d.getDay()));
  return isoLocal(d);
}

// Domingo em que se escreve a intenção da semana corrente (hoje, se hoje for domingo).
function chaveIntencaoDaSemana() {
  const dia = hoje();
  return new Date(dia + 'T12:00:00').getDay() === 0 ? dia : domingoAnterior(dia);
}

function intencaoDaSemana() {
  const todas = ler('intencoes', {});
  const dia = hoje();
  const atual = chaveIntencaoDaSemana();
  const domingoHoje = new Date(dia + 'T12:00:00').getDay() === 0;
  const candidatas = domingoHoje
    ? [atual, domingoAnterior(atual)] // domingo: a nova, ou a da semana que termina hoje
    : [atual, domingoDaSemana()]; // escrita durante a semana na aba Domingo também vale
  for (const k of candidatas) {
    const t = (todas[k] || '').trim();
    if (t && k >= PRIMEIRO_DOMINGO) return t;
  }
  return '';
}

function faixaIntencao() {
  if (hoje() < PRIMEIRO_DOMINGO) return null; // na semana 1 ainda não havia intenção
  const texto = intencaoDaSemana();
  if (texto) {
    return el('section', { class: 'faixa-intencao', 'aria-label': 'Minha intenção da semana' },
      el('p', { class: 'pilar' }, 'Minha intenção da semana'),
      el('p', { class: 'texto-intencao' }, texto),
    );
  }
  // Sem intenção: um convite discreto, de uma linha.
  const domingoHoje = new Date(hoje() + 'T12:00:00').getDay() === 0;
  return el('button', { type: 'button', class: 'convite-intencao',
    onclick: () => (domingoHoje ? irPara('domingo') : telaEscreverIntencao()) },
  '✍️ Escrever minha intenção da semana');
}

function telaEscreverIntencao() {
  const chave = chaveIntencaoDaSemana();
  const campo = el('input', { type: 'text', id: 'intencao-semana', maxlength: '160', placeholder: 'Nesta semana, eu escolho...' });
  const aviso = el('p', { role: 'status', class: 'ok' }, '');
  const botao = el('button', { type: 'button', onclick: () => {
    const t = campo.value.trim();
    if (!t) { aviso.className = 'erro'; aviso.textContent = 'Escreva sua intenção antes de guardar.'; return; }
    const todas = ler('intencoes', {});
    todas[chave] = t;
    gravar('intencoes', todas);
    irPara('hoje');
  } }, 'Guardar minha intenção');
  subtela('A intenção da semana', el('section', { class: 'cartao' },
    el('h2', {}, 'A intenção da semana'),
    el('p', {}, 'Uma frase em primeira pessoa. A confiança em si se constrói cumprindo pequenas promessas que a gente faz para a gente.'),
    el('label', { for: 'intencao-semana' }, 'Nesta semana, eu escolho...'), campo,
    botao, aviso,
    el('p', { class: 'suave' }, 'Fica só no seu celular e aparece no alto da tela Hoje até domingo.'),
  ));
}

function telaHoje() {
  if (antesDoInicio()) return telaPreparacao();
  const dia = hoje();
  const reg = registroDe(dia);
  const semana = semanaDoPiloto();
  const foco = FOCOS[semana - 1];
  const enc = PERGUNTAS[semana - 1];
  titulo.textContent = `${saudacao()}${ler('nome') ? ', ' + ler('nome') : ''}`;
  const marcar = (cartao, feito) => cartao.classList.toggle('feito', feito);

  const cFoco = el('section', { class: 'cartao destaque' },
    el('p', { class: 'pilar' }, `Semana ${semana} de 4 · ${foco.nome}`),
    el('p', {}, foco.extra),
  );
  // Na primeira vez que abre o app em cada semana, a abertura da semana vem antes de tudo.
  if (ler('aberturaVista', 0) < semana) {
    cFoco.replaceChildren(
      el('p', { class: 'pilar' }, `Semana ${semana} de 4 · ${foco.nome}`),
      el('h2', {}, semana === 1 ? 'Boas-vindas à primeira semana' : `Começa a semana ${semana}`),
      el('p', {}, ABERTURAS[semana - 1]),
      el('p', { class: 'suave' }, 'Vladimir Hersen'),
      el('button', { type: 'button', onclick: () => { gravar('aberturaVista', semana); telaHoje(); } }, 'Começar a semana'),
    );
  }

  const resultadoRespiro = el('p', { class: 'resultado', hidden: !reg.respiros.length }, ...textoRespiros(reg.respiros));
  const cRespiro = el('section', { class: 'cartao' + (reg.respiros.length ? ' feito' : '') },
    el('p', { class: 'pilar' }, 'Bem respirar · quando apertar'),
    el('h2', {}, 'Suspiro fisiológico'),
    el('p', {}, 'Inspire pelo nariz, inspire mais um pouquinho por cima e solte todo o ar pelo nariz, bem devagar. Antes e depois, uma nota para a sua tensão.'),
    resultadoRespiro,
    el('button', { type: 'button', onclick: () => fazerRespiro(60) }, 'Começar: 1 minuto'),
    el('button', { type: 'button', class: 'secundario', onclick: () => fazerRespiro(300) }, 'Começar: 5 minutos'),
    opcaoVoz(),
    el('p', { class: 'instrucao' }, 'Fez o suspiro por conta própria, junto com outra prática?'),
    el('p', { class: 'suave' }, 'Marque aqui. Conta como feito, só fica sem a nota da tensão.'),
    botaoMarcar('Fiz o suspiro hoje', reg.respiros.some((r) => r.semApp), (v) => {
      reg.respiros = v
        ? [...reg.respiros, { antes: null, depois: null, semApp: true }]
        : reg.respiros.filter((r) => !r.semApp);
      salvarRegistro(dia, reg);
      resultadoRespiro.replaceChildren(...textoRespiros(reg.respiros));
      resultadoRespiro.hidden = !reg.respiros.length;
      marcar(cRespiro, reg.respiros.length > 0);
    }),
  );

  const passos = el('div', { class: 'pausas', role: 'group', 'aria-label': 'Minutos de movimento hoje' });
  const desenharPassos = () => {
    passos.replaceChildren(...[1, 2, 3].map((n) => el('button', {
      type: 'button',
      'aria-pressed': String(reg.movimento >= n),
      'aria-label': `Minuto de movimento ${n}`,
      onclick: () => {
        reg.movimento = reg.movimento >= n ? n - 1 : n;
        salvarRegistro(dia, reg); desenharPassos(); marcar(cCorpo, reg.movimento > 0);
      },
    }, `${n}º minuto`)));
  };
  const cCorpo = el('section', { class: 'cartao' + (reg.movimento > 0 ? ' feito' : '') },
    el('p', { class: 'pilar' }, 'Bem fazer · o corpo'),
    el('h2', {}, 'Três minutos de movimento'),
    el('p', {}, 'Três vezes hoje, 1 minuto de passo rápido ou escada, preso a algo que já acontece: ir ao ponto, subir para casa, esperar o café. A respiração acelera, mas dá para falar.'),
    el('p', { class: 'suave' }, 'Dia calmo? Uma caminhada ao ar livre vale pelos três. Andar enquanto conversa ao telefone também conta.'),
    el('p', { class: 'suave' }, TESTE_ZONA),
    el('p', {}, 'Para caminhar 1 minuto sem olhar o relógio, toque no botão e ande até ouvir o segundo sininho.'),
    audio(AUDIOS.caminhada, 'a caminhada de 1 minuto'),
    el('p', { class: 'instrucao' }, 'Marque cada minuto que fizer hoje:'),
    passos,
  );
  desenharPassos();

  const escolhida = (ler('amanha', {})[ontem()] || '').trim();
  const cVida = el('section', { class: 'cartao' + (reg.vida ? ' feito' : '') },
    el('p', { class: 'pilar' }, 'Bem fazer · a vida'),
    el('h2', {}, 'A coisa que me dá vida'),
    escolhida
      ? el('p', { class: 'pergunta' }, `Você escolheu ontem: "${escolhida}"`)
      : el('p', {}, 'Escolha agora uma coisa pequena que te dá prazer ou sentido: cozinhar ouvindo música, regar as plantas, ler dez páginas, visitar alguém. Na dúvida, repare no que te dá um entusiasmo tranquilo só de imaginar: é uma pista da sua Zona de Entusiasmo.'),
    botaoMarcar('Fiz a coisa que me dá vida', reg.vida, (v) => { reg.vida = v; salvarRegistro(dia, reg); marcar(cVida, v); }),
  );

  const cContato = el('section', { class: 'cartao' + (reg.contato ? ' feito' : '') },
    el('p', { class: 'pilar' }, 'Bem querer · durante o dia'),
    el('h2', {}, 'Um gesto de carinho'),
    el('p', {}, 'Um gesto de carinho para alguém: uma mensagem, uma ligação ou uma palavra ao vivo. Se puder, diga algo específico ("lembrei de você porque..."). Quem recebe costuma ficar mais feliz do que a gente imagina.'),
    el('p', { class: 'suave' }, 'Se hoje for difícil falar com alguém, escreva a mensagem sem enviar. Também conta.'),
    botaoMarcar('Fiz meu gesto de carinho hoje', reg.contato, (v) => { reg.contato = v; salvarRegistro(dia, reg); marcar(cContato, v); }),
  );

  const boas = ler('boas', {});
  const minhas = boas[dia] || ['', '', ''];
  const dicas = ['1. Algo bom de hoje, e por quê', '2. Algo bom que veio de uma pessoa', '3. Algo bom que eu fiz'];
  const campos = minhas.map((t, i) => {
    const c = textoQueCresce({ 'aria-label': `Coisa boa ${i + 1}`, placeholder: dicas[i], rows: '1' }, t);
    c.addEventListener('input', () => {
      const todas = ler('boas', {});
      todas[dia] = campos.map((x) => x.value);
      gravar('boas', todas);
    });
    return c;
  });
  const escrita = textoQueCresce({ id: 'escrita', rows: '4', maxlength: '5000', placeholder: 'Escreva o que quiser sobre o seu dia: o que sentiu, o que aprendeu, o que ficou no coração.' }, ler('escrita', {})[dia] || '');
  escrita.addEventListener('input', () => {
    const todas = ler('escrita', {});
    todas[dia] = escrita.value;
    gravar('escrita', todas);
  });
  const amanha = el('input', { type: 'text', id: 'amanha', maxlength: '120', value: ler('amanha', {})[dia] || '', placeholder: 'Ex.: ligar para a minha irmã' });
  amanha.addEventListener('input', () => {
    const todas = ler('amanha', {});
    todas[dia] = amanha.value;
    gravar('amanha', todas);
  });
  // Noite (24/11, pedido do Vladimir): primeiro a prática guiada, em destaque;
  // depois, se a pessoa quiser, ela escreve; por fim amanhã, paz e a canção.
  const cNoite = el('section', { class: 'cartao destaque' + (reg.noite ? ' feito' : '') },
    el('p', { class: 'pilar' }, 'Noite · primeiro, a prática'),
    el('h2', {}, 'Prática da noite com o Vladimir'),
    el('p', {}, 'Sentada ou deitada, do jeito que for mais confortável. Toque no botão e deixe o Vladimir guiar. São uns 4 minutos.'),
    audio(AUDIOS.noite, 'a prática da noite'),
    el('p', { class: 'suave' }, 'Sem o áudio? Lembre três coisas boas do dia, fique um minuto com uma delas e deseje o bem:'),
    el('p', { class: 'frase' }, 'Que você esteja em paz. Que você tenha saúde. Que você seja feliz.'),
    el('p', { class: 'frase' }, 'Que eu esteja em paz. Que eu tenha saúde. Que eu seja feliz.'),
    el('p', { class: 'frase' }, 'Que todos os seres sejam felizes.'),
    botaoMarcar('Fiz a prática da noite', reg.noite, (v) => { reg.noite = v; salvarRegistro(dia, reg); marcar(cNoite, v); }),
  );
  const cEscrever = el('section', { class: 'cartao' },
    el('p', { class: 'pilar' }, 'Bem ver e Bem querer · se quiser'),
    el('h2', {}, 'Depois, escreva'),
    el('p', {}, 'Três coisas boas do dia e por que aconteceram: uma sua, uma que veio de alguém, uma que você fez.'),
    ...campos,
    el('label', { for: 'escrita' }, 'Escrita livre'),
    el('p', { class: 'suave dica-campo' }, 'Um espaço só seu. Escreva à vontade, sem regra e sem tamanho certo.'),
    escrita,
    el('p', { class: 'suave' }, 'Tudo o que você escreve aqui fica só no seu celular.'),
  );
  const cFecho = el('section', { class: 'cartao' },
    el('label', { for: 'amanha' }, 'Amanhã, a coisa que vai me dar vida'), amanha,
    el('label', {}, 'Hoje teve um momento de paz?'),
    simNao(reg.paz, (v) => { reg.paz = v; salvarRegistro(dia, reg); }),
  );
  const cCancaoNoite = el('section', { class: 'cartao' },
    el('p', {}, 'Para fechar o dia, uma canção:'),
    audio(AUDIOS.cancao, 'a canção "O amor precisa viver"'),
    el('p', { class: 'suave' }, 'Canção devocional de autoria desconhecida, na voz de Pedro e Christiane.'),
    letraCancao(),
  );
  const telaNoite = [cNoite, cEscrever, cFecho, cCancaoNoite];

  const cEncontro = el('section', { class: 'cartao' },
    el('p', { class: 'pilar' }, `Bem querer · semana ${semana} de 4`),
    el('h2', {}, `Encontro de Verdade: ${enc.tema}`),
    el('p', {}, 'Uma vez nesta semana, 20 a 30 minutos com alguém importante, com atenção inteira na pessoa. Comece pela pergunta e escute.'),
    el('p', { class: 'pergunta' }, `"${enc.pergunta}"`),
    el('p', { class: 'suave' }, enc.gesto),
  );
  // 26/11 (pedido do Vladimir): marcar que o encontro aconteceu. É uma vez por semana,
  // então o cartão fica marcado a semana toda, mesmo se foi feito em outro dia.
  const notaEncontro = el('p', { class: 'resultado' });
  const mostrarDiaEncontro = () => {
    const d = diaDoEncontro();
    notaEncontro.hidden = !d;
    notaEncontro.textContent = d ? (d === dia ? 'Você marcou o encontro hoje. Que bom!' : `Você marcou o encontro em ${dataCurta(d)}. Que bom!`) : '';
    marcar(cEncontro, !!d);
  };
  cEncontro.append(
    notaEncontro,
    botaoMarcar('Tive o Encontro de Verdade', !!diaDoEncontro(), (v) => {
      const d = v ? dia : diaDoEncontro();
      if (!d) return;
      const r = d === dia ? reg : registroDe(d);
      r.encontro = v;
      salvarRegistro(d, r);
      mostrarDiaEncontro();
    }),
  );
  mostrarDiaEncontro();

  // Desafios de uma vez no piloto (carta, caminhada, Zona de Entusiasmo): um botão só cada.
  // O que a pessoa escreve não passa pelo app. Como o Encontro de Verdade, a marca fica no
  // dia em que foi feita e o cartão continua marcado nos dias seguintes.
  const cartaoDesafio = (x) => {
    const c = el('section', { class: 'cartao' },
      el('p', { class: 'pilar' }, x.pilar),
      el('h2', {}, x.titulo),
      ...x.textos.map((t) => el('p', {}, t)),
      ...(x.perguntas ? camposRespostas(x) : []),
      el('p', { class: 'suave' }, x.obs),
    );
    const nota = el('p', { class: 'resultado' });
    const mostrarNota = () => {
      const d = diaDoDesafio(x.campo);
      nota.hidden = !d;
      nota.textContent = d ? (d === dia ? x.hoje : `${x.em} ${dataCurta(d)}. Que bom!`) : '';
      marcar(c, !!d);
    };
    c.append(
      nota,
      botaoMarcar(x.botao, !!diaDoDesafio(x.campo), (v) => {
        const d = v ? dia : diaDoDesafio(x.campo);
        if (!d) return;
        const r = d === dia ? reg : registroDe(d);
        r[x.campo] = v;
        salvarRegistro(d, r);
        mostrarNota();
      }),
      el('p', { class: 'suave' }, x.depois),
    );
    mostrarNota();
    return c;
  };

  // Campos de resposta de um desafio (hoje só a Zona de Entusiasmo). Guardam a cada letra
  // em bemviver.respostas_<campo>, só neste celular. O aviso "Guardado" aparece quando há
  // texto guardado. Aviso honesto: trocar de celular ou apagar os dados do navegador apaga.
  function camposRespostas(x) {
    const chave = 'respostas_' + x.campo;
    const guardadas = ler(chave, []);
    const aviso = el('p', { role: 'status', class: 'ok' });
    const copiado = el('p', { role: 'status', class: 'ok' });
    const blocos = [];
    const caixas = x.perguntas.map((q, i) => {
      const id = `${x.campo}-${i + 1}`;
      const c = textoQueCresce({ id, rows: '3', maxlength: '3000', placeholder: q.dica }, guardadas[i] || '');
      blocos.push(el('label', { for: id }, q.rotulo), c);
      return c;
    });
    const temTexto = () => caixas.some((c) => c.value.trim());
    const mostrarAviso = () => { aviso.textContent = temTexto() ? 'Guardado no seu celular ✓' : ''; };
    caixas.forEach((c) => c.addEventListener('input', () => {
      gravar(chave, caixas.map((y) => y.value));
      copiado.textContent = '';
      mostrarAviso();
    }));
    mostrarAviso();
    const copiar = el('button', { type: 'button', class: 'secundario', onclick: () => {
      if (!temTexto()) { copiado.className = 'erro'; copiado.textContent = 'Escreva alguma resposta antes de copiar.'; return; }
      const texto = x.perguntas.map((q, i) => `${q.rotulo}\n${caixas[i].value.trim()}`).join('\n\n');
      const ok = () => { copiado.className = 'ok'; copiado.textContent = 'Copiado ✓ Agora é só colar onde quiser guardar.'; };
      const falhou = () => { copiado.className = 'erro'; copiado.textContent = 'Não deu para copiar neste celular. Se quiser, anote no papel.'; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(ok, falhou);
      else falhou();
    } }, 'Copiar minhas respostas');
    return [
      ...blocos,
      aviso,
      el('p', { class: 'suave' }, 'O que você escreve aqui fica só no seu celular: ninguém mais lê, nem o Vladimir. Se você trocar de celular ou apagar os dados do navegador, as respostas se perdem. Para guardar de vez, copie e mande para você numa mensagem, ou anote no papel.'),
      copiar,
      copiado,
    ];
  }

  const cManha = el('section', { class: 'cartao' },
    el('p', { class: 'pilar' }, 'Manhã'),
    el('h2', {}, 'O começo do dia'),
    el('p', {}, 'Alguns minutos com o Vladimir para começar o dia com presença. Quando souber de cor, o áudio é opcional.'),
    audio(AUDIOS.manha, 'o começo do dia'),
  );

  // A aba Hoje é uma lista curta: cada prática abre numa tela só dela.
  const abrir = (cartao, nome) => () => subtela(nome, cartao);
  const vezesMov = reg.movimento ? `${reg.movimento} de 3` : '';
  const itens = [
    itemJardim(),
    itemMenu('☀️', 'O começo do dia', '', false, abrir(cManha, 'O começo do dia')),
    itemMenu('🌬️', 'Suspiro fisiológico', reg.respiros.length ? `${reg.respiros.length} ${reg.respiros.length === 1 ? 'vez' : 'vezes'} hoje` : '', reg.respiros.length > 0, abrir(cRespiro, 'Suspiro fisiológico')),
    itemMenu('🚶', 'Três minutos de movimento', vezesMov, reg.movimento > 0, abrir(cCorpo, 'Movimento')),
    itemMenu('✨', 'A coisa que me dá vida', '', !!reg.vida, abrir(cVida, 'A coisa que me dá vida')),
    itemMenu('💛', 'Um gesto de carinho', '', !!reg.contato, abrir(cContato, 'Um gesto de carinho')),
    itemMenu('🌙', 'Noite: prática guiada', '', !!reg.noite, abrir(telaNoite, 'Noite')),
    itemMenu('🤝', 'Encontro de Verdade da semana', diaDoEncontro() ? 'feito nesta semana' : '', !!diaDoEncontro(), abrir(cEncontro, 'Encontro de Verdade')),
  ];
  // Cada desafio aparece a partir da sua semana e fica até o fim, para quem fizer mais tarde.
  // O da semana atual vem primeiro.
  DESAFIOS.filter((x) => semana >= x.semana).sort((a, b) => b.semana - a.semana).forEach((x) => {
    const d = diaDoDesafio(x.campo);
    itens.push(itemMenu(x.icone, x.titulo, d ? `${x.menu} ${dataCurta(d)}` : '', !!d, () => subtela(x.titulo, cartaoDesafio(x))));
  });
  if (ler('aberturaVista', 0) < semana) return mostrar(cFoco);
  mostrar(faixaIntencao(), cFoco, el('nav', { class: 'menu', 'aria-label': 'Práticas de hoje' }, ...itens),
    el('nav', { class: 'menu', 'aria-label': 'Dias anteriores' },
      podeMarcarOntem() ? itemMenu('✏️', 'Esqueceu de marcar ontem?', `marque até o fim de hoje o que fez em ${dataCurta(ontem())}`, false, () => telaMarcarOntem()) : null,
      itemMenu('📅', 'Meus dias anteriores', 'ver o que fiz em cada dia', false, () => telaMeusDias())),
    ...itensPreparo());
}

// ---------- Meus dias: consultar os dias anteriores (só leitura) ----------
// 27/11, pedido do Vladimir: tocar num dia do calendário e ver o que fez e o que
// deixou de fazer. Não dá para marcar nem mudar nada de um dia passado: é só para olhar.
// Tudo vem do que está guardado neste celular.

const FIM_PILOTO = '2026-12-20';
const NOMES_DIA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const NOMES_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

function diaPorExtenso(iso) {
  const d = new Date(iso + 'T12:00:00');
  return `${NOMES_DIA[d.getDay()]}, ${dataCurta(iso)}`;
}

function telaMeusDias() {
  const regs = ler('registros', {});
  const hj = hoje();
  const semanas = [];
  for (let s = 0; s < 4; s++) {
    const dias = [];
    for (let k = 0; k < 7; k++) {
      const d = new Date(INICIO_PILOTO + 'T12:00:00');
      d.setDate(d.getDate() + s * 7 + k);
      dias.push(isoLocal(d));
    }
    if (dias[0] > hj) break; // semanas que ainda não começaram não aparecem
    semanas.push(dias);
  }
  const cabecalho = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((n) => el('span', { class: 'cab', 'aria-hidden': 'true' }, n));
  const blocos = semanas.map((dias, i) => el('div', { class: 'semana-meus-dias' },
    el('h3', {}, `Semana ${i + 1} · ${FOCOS[i].nome}`),
    el('div', { class: 'calendario meus-dias', role: 'list' }, ...cabecalho.map((c) => c.cloneNode(true)),
      ...dias.map((iso) => {
        const reg = regs[iso] ? { ...REGISTRO_VAZIO, ...regs[iso] } : null;
        const feito = reg && praticou(reg);
        const paz = reg && reg.paz === true;
        const nome = NOMES_CURTOS[new Date(iso + 'T12:00:00').getDay()];
        if (iso > hj) return el('span', { role: 'listitem', class: 'dia futuro', 'aria-label': `${dataCurta(iso)}: ainda não chegou` }, el('span', {}, iso.slice(8, 10)), el('b', {}, ''));
        return el('button', {
          type: 'button', role: 'listitem',
          class: 'dia' + (feito ? ' feito' : '') + (paz ? ' paz' : '') + (iso === hj ? ' hoje' : ''),
          'aria-label': `${nome} ${dataCurta(iso)}: ${feito ? 'praticou' : 'sem prática marcada'}${paz ? ', com momento de paz' : ''}. Toque para ver.`,
          onclick: () => telaUmDia(iso),
        }, el('span', {}, iso.slice(8, 10)), el('b', {}, paz ? '☼' : feito ? '•' : ''));
      })),
  ));
  subtela('Meus dias', [
    el('section', { class: 'cartao' },
      el('h2', {}, 'Toque num dia para ver'),
      el('p', {}, 'Veja o que você fez e o que ficou para trás em cada dia do piloto. É só para olhar. A exceção é ontem: até o fim de hoje, dá para marcar o que você esqueceu.'),
      ...blocos,
      el('p', { class: 'suave' }, '• prática marcada · ☼ momento de paz'),
      el('p', { class: 'suave' }, 'Mostra o que foi marcado neste celular.'),
    ),
  ]);
}

function telaUmDia(iso) {
  const regs = ler('registros', {});
  const reg = { ...REGISTRO_VAZIO, ...(regs[iso] || {}) };
  const hj = iso === hoje();
  const m = mediaTensao(reg.respiros);
  const virgula = (n) => n.toFixed(1).replace('.', ',');
  const linha = (feito, texto, detalhe) => el('li', { class: feito ? 'fiz' : 'nao-fiz' },
    el('span', { class: 'marca-dia', 'aria-hidden': 'true' }, feito ? '✓' : '○'),
    el('span', {}, el('span', { class: 'sr' }, feito ? 'Feito: ' : 'Não marcado: '), texto, detalhe ? el('small', {}, detalhe) : null));
  const itens = [
    linha(reg.respiros.length > 0, 'Suspiro fisiológico',
      m ? `${reg.respiros.length} ${reg.respiros.length === 1 ? 'vez' : 'vezes'}, tensão de ${virgula(m.antes)} para ${virgula(m.depois)}`
        : reg.respiros.some((r) => r.semApp) ? 'feito, sem nota' : ''),
    linha(reg.movimento > 0, 'Três minutos de movimento', reg.movimento ? `${reg.movimento} de 3 minutos` : ''),
    linha(!!reg.vida, 'A coisa que me dá vida'),
    linha(!!reg.contato, 'Um gesto de carinho'),
    linha(!!reg.noite, 'Prática da noite'),
  ];
  if (reg.encontro) itens.push(linha(true, 'Encontro de Verdade'));
  DESAFIOS.forEach((x) => { if (reg[x.campo]) itens.push(linha(true, x.linhaDia)); });
  const paz = reg.paz === true ? 'Sim' : reg.paz === false ? 'Não' : 'não respondido';
  const boas = (ler('boas', {})[iso] || []).map((t) => (t || '').trim()).filter(Boolean);
  const escrita = (ler('escrita', {})[iso] || '').trim();
  const amanha = (ler('amanha', {})[iso] || '').trim();
  const escritos = [];
  if (boas.length) escritos.push(el('h3', {}, 'Três coisas boas'), el('ol', { class: 'texto-dia' }, ...boas.map((t) => el('li', {}, t))));
  if (escrita) escritos.push(el('h3', {}, 'Escrita livre'), el('p', { class: 'texto-dia' }, escrita));
  if (amanha) escritos.push(el('h3', {}, 'Para o dia seguinte, a coisa que daria vida'), el('p', { class: 'texto-dia' }, amanha));
  subtela(diaPorExtenso(iso), [
    el('section', { class: 'cartao' + (praticou(reg) ? ' feito' : '') },
      el('h2', {}, hj ? 'Hoje, até agora' : 'O que você fez e o que ficou'),
      el('ul', { class: 'lista-dia' }, ...itens),
      el('p', {}, el('b', {}, 'Momento de paz: '), paz),
      praticou(reg) ? null : el('p', {}, 'Nada marcado neste dia. Tudo bem: recomeçar sem culpa faz parte do método.'),
      hj ? el('p', { class: 'suave' }, 'Para marcar o dia de hoje, volte ao início.')
        : iso === ontem() && podeMarcarOntem()
          ? el('button', { type: 'button', onclick: () => telaMarcarOntem() }, '✏️ Marcar o que fiz ontem')
          : el('p', { class: 'suave' }, 'Só para olhar: os dias que passaram não mudam.'),
    ),
    escritos.length ? el('section', { class: 'cartao' }, ...escritos, el('p', { class: 'suave' }, 'O que você escreveu fica só no seu celular.')) : null,
    el('button', { type: 'button', class: 'secundario', onclick: () => telaMeusDias() }, '📅 Ver outro dia'),
  ].filter(Boolean));
}

// ---------- Marcar o que fez ontem (exceção de 04/12) ----------
// Pedido do Vladimir: uma participante praticou e esqueceu de marcar. Dá para marcar SÓ o
// dia anterior, até o fim de hoje (à meia-noite "ontem" muda sozinho). Os dias mais
// antigos continuam só para olhar. Grava igual aos botões da tela Hoje (salvarRegistro),
// então conta no jardim, no painel, na ficha e no resumo do domingo.

function podeMarcarOntem() {
  const o = ontem();
  return o >= INICIO_PILOTO && o <= FIM_PILOTO;
}

function semanaDoDia(iso) {
  const dias = Math.round((new Date(iso + 'T12:00:00') - new Date(INICIO_PILOTO + 'T12:00:00')) / 86400000);
  return Math.min(4, Math.max(1, Math.floor(dias / 7) + 1));
}

function telaMarcarOntem() {
  if (!podeMarcarOntem()) return irPara(ler('aba', 'hoje'));
  const dia = ontem();
  const reg = registroDe(dia);
  const semana = semanaDoDia(dia);
  const linhas = [];
  const marcar = (rotulo, campo) => botaoMarcar(rotulo, !!reg[campo], (v) => { reg[campo] = v; salvarRegistro(dia, reg); });

  // Suspiro: quem já marcou ontem, com nota, vê o que fez. Quem esqueceu marca sem nota.
  const comNota = reg.respiros.filter((r) => typeof r.antes === 'number').length;
  if (comNota) {
    linhas.push(el('p', { class: 'resultado' }, `Suspiro fisiológico: já marcado ontem (${comNota} ${comNota === 1 ? 'vez' : 'vezes'}).`));
  } else {
    linhas.push(botaoMarcar('Fiz o suspiro fisiológico', reg.respiros.length > 0, (v) => {
      reg.respiros = v ? [{ antes: null, depois: null }] : [];
      salvarRegistro(dia, reg);
    }));
  }

  const passos = el('div', { class: 'pausas', role: 'group', 'aria-label': 'Minutos de movimento ontem' });
  const desenharPassos = () => {
    passos.replaceChildren(...[1, 2, 3].map((n) => el('button', {
      type: 'button',
      'aria-pressed': String(reg.movimento >= n),
      'aria-label': `Minuto de movimento ${n}`,
      onclick: () => { reg.movimento = reg.movimento >= n ? n - 1 : n; salvarRegistro(dia, reg); desenharPassos(); },
    }, `${n}º minuto`)));
  };
  desenharPassos();
  linhas.push(el('p', { class: 'instrucao' }, 'Minutos de movimento que fez ontem:'), passos);

  linhas.push(
    marcar('Fiz a coisa que me dá vida', 'vida'),
    marcar('Fiz meu gesto de carinho', 'contato'),
    marcar('Fiz a prática da noite', 'noite'),
  );
  // Encontro de Verdade é um por semana: se já foi marcado noutro dia da semana de ontem, não repete.
  const seg = new Date(dia + 'T12:00:00');
  seg.setDate(seg.getDate() - ((seg.getDay() + 6) % 7));
  const regs = ler('registros', {});
  const outroDia = [0, 1, 2, 3, 4, 5, 6].map((k) => { const d = new Date(seg); d.setDate(d.getDate() + k); return isoLocal(d); })
    .find((d) => d !== dia && regs[d] && regs[d].encontro);
  if (outroDia) linhas.push(el('p', { class: 'resultado' }, `Encontro de Verdade: já marcado em ${dataCurta(outroDia)}.`));
  else linhas.push(marcar('Tive o Encontro de Verdade', 'encontro'));
  // Desafios de uma vez: só os que já tinham começado ontem e não foram marcados em outro dia.
  DESAFIOS.filter((x) => semana >= x.semana).forEach((x) => {
    const d = diaDoDesafio(x.campo);
    if (!d || d === dia) linhas.push(marcar(x.botao, x.campo));
  });

  subtela('Marcar o dia de ontem', [
    el('section', { class: 'cartao destaque' },
      el('p', { class: 'pilar' }, diaPorExtenso(dia)),
      el('h2', {}, 'Esqueceu de marcar ontem?'),
      el('p', {}, 'Toque no que você fez ontem. Fica guardado na hora e conta como um dia normal.'),
      ...linhas,
      el('label', {}, 'Ontem teve um momento de paz?'),
      simNao(reg.paz, (v) => { reg.paz = v; salvarRegistro(dia, reg); }),
      el('p', { class: 'suave' }, 'Dá para marcar até o fim de hoje. Os dias mais antigos ficam só para olhar.'),
    ),
    el('button', { type: 'button', class: 'secundario', onclick: () => telaUmDia(dia) }, '📅 Ver como ficou ontem'),
  ]);
}

// ---------- Navegação: lista de botões e uma coisa por tela ----------

function itemMenu(icone, rotulo, detalhe, feito, aoTocar) {
  return el('button', { type: 'button', class: 'item-menu' + (feito ? ' feito' : ''), onclick: aoTocar },
    el('span', { class: 'icone', 'aria-hidden': 'true' }, icone),
    el('span', { class: 'rotulo' }, rotulo, detalhe ? el('small', {}, detalhe) : null),
    el('span', { class: 'estado', 'aria-label': feito ? 'feito' : '' }, feito ? '✓' : '›'),
  );
}

// Botão "Voltar ao início", sempre no topo das telas que não são a tela inicial.
// Público com pouca intimidade com apps, e o app instalado no iPhone não tem o voltar
// do navegador: toda tela precisa ter um caminho de volta visível (pedido de 19/11).
function botaoInicio(aoTocar = () => irPara(ler('aba', 'hoje'))) {
  return el('button', { type: 'button', class: 'voltar', onclick: aoTocar }, '← Voltar ao início');
}

// Abre uma tela com um só assunto e o botão "Voltar ao início" no topo. "voltar" refaz a tela de origem.
function subtela(nome, conteudo, voltar = () => irPara(ler('aba', 'hoje'))) {
  titulo.textContent = nome;
  mostrar(botaoInicio(voltar), ...[].concat(conteudo));
}

// Depois do início: instalar e lembrete viram itens da lista enquanto faltarem.
function itensPreparo() {
  const lista = [];
  const extras = [];
  if (!instalado()) extras.push(itemMenu('📲', 'Pôr o app na tela do celular', '', false, () => telaInstalar()));
  if (!ler('lembrete', false)) extras.push(itemMenu('⏰', 'Lembrete diário às 20h', '', false, () => subtela('Lembrete diário', cartaoLembrete())));
  if (extras.length) lista.push(el('nav', { class: 'menu', 'aria-label': 'Ajustes do app' }, ...extras));
  const audios = cartaoAudios(false);
  audios.hidden = true; // só aparece se faltar algum áudio
  audiosGuardados().then((d) => { if (d && d.ok < d.total) audios.hidden = false; });
  lista.push(audios);
  return lista;
}

// Canções opcionais. Toda canção aparece com a letra (pedido do Vladimir, 16/11).
const CANCOES = [
  {
    nome: 'O amor precisa viver',
    audio: AUDIOS.cancao,
    aviso: 'Uma canção para fechar o dia, se você quiser.',
    credito: 'Canção devocional de autoria desconhecida, na voz de Pedro e Christiane.',
    letra: [
      ['O amor precisa viver dentro de mim,', 'dentro em você,'],
      ['tomando conta de nós, lindo de ser,', 'lindo de ver.'],
      ['Vestindo cores do bem,', 'cheio de luz e alegria,'],
      ['fazendo a gente cantar de coração', 'a paz em cada canção.'],
      ['Que todos os seres', 'em todos os mundos sejam felizes.'],
    ],
  },
];

function letraCancao(letra = CANCOES[0].letra) {
  return el('div', { class: 'letra' },
    el('p', { class: 'letra-titulo' }, 'Letra para cantar junto:'),
    ...letra.map((estrofe) => el('p', {}, ...estrofe.flatMap((v, i) => (i ? [el('br'), v] : [v])))),
  );
}

function cartaoCancao(c) {
  return el('section', { class: 'cartao' },
    el('h2', {}, c.nome),
    el('p', { class: c.devocional ? 'aviso-cancao' : '' }, c.aviso),
    audio(c.audio, `a canção "${c.nome}"`),
    el('p', { class: 'suave' }, c.credito),
    letraCancao(c.letra),
  );
}


// ---------- Antes do início: preparação ----------

function telaPreparacao() {
  const n = diasParaComecar();
  titulo.textContent = `${saudacao()}${ler('nome') ? ', ' + ler('nome') : ''}`;
  const boasVindas = el('section', { class: 'cartao' },
    el('h2', {}, 'Ouça as boas-vindas'),
    el('p', {}, 'Cinco minutos com o Vladimir explicando como funciona cada dia.'),
    audio(AUDIOS.boasVindas, 'as boas-vindas'),
  );
  const suspiro = el('section', { class: 'cartao' },
    el('h2', {}, 'Experimente o suspiro fisiológico'),
    el('p', {}, 'Dê uma nota para a sua tensão, faça o suspiro e dê a nota de novo. Há duas versões: 1 minuto, para a hora do aperto, e 5 minutos, para quando houver tempo.'),
    el('button', { type: 'button', onclick: () => { gravar('experimentou', true); fazerRespiro(60); } }, 'Começar: 1 minuto'),
    el('button', { type: 'button', class: 'secundario', onclick: () => { gravar('experimentou', true); fazerRespiro(300); } }, 'Começar: 5 minutos'),
    opcaoVoz(() => gravar('experimentou', true)),
  );
  const caminhada = el('section', { class: 'cartao' },
    el('h2', {}, 'Experimente a caminhada de 1 minuto'),
    el('p', {}, 'Toque o áudio e ande no seu ritmo até ouvir o segundo sininho. Assim você caminha um minuto sem olhar o relógio.'),
    audio(AUDIOS.caminhada, 'a caminhada de 1 minuto'),
  );
  const marcarE = (chave, fn) => () => { gravar(chave, true); fn(); };
  const audios = cartaoAudios(false);
  audios.hidden = true;
  audiosGuardados().then((d) => { if (d && d.ok < d.total) audios.hidden = false; });
  mostrar(
    el('section', { class: 'cartao destaque' },
      el('p', { class: 'pilar' }, n === 1 ? 'Começa amanhã' : `Faltam ${n} dias`),
      el('h2', {}, 'O piloto começa na segunda, 23 de novembro'),
      el('p', {}, 'Até lá, deixe tudo pronto. Toque em cada passo:'),
    ),
    el('nav', { class: 'menu', 'aria-label': 'Preparação' },
      itemMenu('1', 'Ouvir as boas-vindas', '', ler('ouviuBoasVindas', false), marcarE('ouviuBoasVindas', () => subtela('Boas-vindas', boasVindas))),
      itemMenu('2', 'Pôr o app na tela do celular', '', instalado(), () => telaInstalar()),
      itemMenu('3', 'Lembrete diário às 20h', '', ler('lembrete', false), () => subtela('Lembrete diário', cartaoLembrete())),
      itemMenu('4', 'Experimentar o suspiro', '', ler('experimentou', false), () => subtela('Suspiro fisiológico', suspiro)),
      itemMenu('5', 'Experimentar a caminhada', '', ler('caminhou', false), marcarE('caminhou', () => subtela('Caminhada de 1 minuto', caminhada))),
      itemMenu('6', 'Ouvir a canção da noite', '', ler('ouviuCancao', false), marcarE('ouviuCancao', () => subtela('Canção da noite', cartaoCancao(CANCOES[0])))),
    ),
    audios,
    el('p', { class: 'suave rodape' }, 'Dúvidas? Responda ao email do Vladimir. Tem alguma condição de saúde? Leia a aba Cuidados.'),
  );
}

// Instalar na tela do celular e guardar os áudios. Na preparação aparecem sempre;
// depois do início, só enquanto faltar algum dos dois.
let pedidoInstalar = null;
window.addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); pedidoInstalar = ev; });

function instalado() {
  return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}

function sistema() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  return 'outro';
}

function passosInstalar(so) {
  if (so === 'android') {
    return el('ol', { class: 'passos-grandes' },
      el('li', {}, 'Abra o link do app no Chrome, o navegador da bolinha colorida.'),
      el('li', {}, 'Toque nos três pontinhos ⋮, no canto de cima, à direita.'),
      el('li', {}, 'Toque em "Instalar app" ou em "Adicionar à tela inicial".'),
      el('li', {}, 'Confirme em "Instalar".'),
      el('li', {}, 'Pronto: procure na tela do celular a borboleta "App Bem Viver" e abra sempre por ela.'),
    );
  }
  return el('ol', { class: 'passos-grandes' },
    el('li', {}, 'Abra o link do app no Safari, o navegador da bússola azul.'),
    el('li', {}, 'Toque no botão de compartilhar: o quadrado com uma seta para cima, na barra de baixo.'),
    el('li', {}, 'Role a lista e toque em "Adicionar à Tela de Início".'),
    el('li', {}, 'Toque em "Adicionar", no canto de cima.'),
    el('li', {}, 'Pronto: procure na tela do celular a borboleta "App Bem Viver" e abra sempre por ela.'),
  );
}

function telaInstalar(escolhido) {
  const so = escolhido || (sistema() === 'android' ? 'android' : 'ios');
  const conteudo = [];
  if (instalado() && !escolhido) {
    conteudo.push(el('p', { class: 'ok' }, 'Pronto: o app já está na tela do seu celular, com o ícone da borboleta. Abra sempre por ele.'));
    conteudo.push(el('p', { class: 'suave' }, 'Quer ajudar outra pessoa a instalar? Escolha o celular dela:'));
  } else {
    conteudo.push(el('p', {}, 'Assim o app abre com um toque, como os outros, e funciona sem internet. Qual é o seu celular?'));
  }
  conteudo.push(el('div', { class: 'escolha-so', role: 'group' },
    el('button', { type: 'button', 'aria-pressed': String(so === 'ios'), onclick: () => telaInstalar('ios') }, 'Tenho iPhone'),
    el('button', { type: 'button', 'aria-pressed': String(so === 'android'), onclick: () => telaInstalar('android') }, 'Tenho Android'),
  ));
  if (pedidoInstalar && so === 'android') {
    const botao = el('button', { type: 'button' }, 'Instalar o app agora');
    botao.addEventListener('click', async () => {
      if (!pedidoInstalar) return;
      pedidoInstalar.prompt();
      const r = await pedidoInstalar.userChoice.catch(() => null);
      pedidoInstalar = null;
      if (r && r.outcome === 'accepted') botao.replaceWith(el('p', { class: 'ok' }, 'Instalado. Procure o ícone da borboleta na tela do celular.'));
    });
    conteudo.push(botao, el('p', { class: 'suave' }, 'Se o botão não funcionar, siga os passos:'));
  }
  conteudo.push(passosInstalar(so));
  subtela('Pôr na tela do celular', el('section', { class: 'cartao' }, ...conteudo));
}

// Os áudios são guardados pelo service worker logo na primeira abertura.
// Este cartão só mostra o andamento e, se faltar algum, deixa tentar de novo.
function perguntarAoSW(msg, tipoFim, aoAvancar) {
  return new Promise((ok) => {
    const sw = navigator.serviceWorker && navigator.serviceWorker.controller;
    if (!sw) return ok(null);
    const ouvir = (ev) => {
      const d = ev.data || {};
      if (d.tipo === 'AUDIOS_PROGRESSO' && aoAvancar) aoAvancar(d);
      if (d.tipo === tipoFim) { navigator.serviceWorker.removeEventListener('message', ouvir); ok(d); }
    };
    navigator.serviceWorker.addEventListener('message', ouvir);
    sw.postMessage(msg);
  });
}

function audiosGuardados() {
  return perguntarAoSW({ tipo: 'AUDIOS_ESTADO' }, 'AUDIOS_ESTADO');
}

function cartaoAudios(numerado) {
  const estado = el('p', { role: 'status', class: 'suave' }, 'Conferindo…');
  const botao = el('button', { type: 'button', hidden: true }, 'Baixar os áudios que faltam');
  const cartao = el('section', { class: 'cartao' },
    numerado ? el('p', { class: 'pilar' }, 'Passo 3') : null,
    el('h2', {}, 'Os áudios no seu celular'),
    el('p', {}, 'Na primeira vez que você abre o app, os áudios (cerca de 30 MB) ficam guardados no celular. Depois disso eles tocam mesmo sem internet. De preferência, abra o app pela primeira vez no wi-fi.'),
    botao, estado,
  );
  const mostrarEstado = (d) => {
    if (!d) { estado.textContent = 'Os áudios tocam quando houver internet.'; return; }
    if (d.ok === d.total) {
      cartao.classList.add('feito');
      botao.hidden = true;
      estado.className = 'ok';
      estado.textContent = 'Pronto: os áudios estão no seu celular e tocam sem internet.';
    } else {
      botao.hidden = false;
      botao.disabled = false;
      estado.className = 'suave';
      estado.textContent = `${d.ok} de ${d.total} áudios guardados.`;
    }
  };
  // Logo depois da primeira abertura o service worker ainda está baixando: confere de novo.
  const conferir = () => audiosGuardados().then((d) => {
    mostrarEstado(d);
    if (d && d.ok < d.total && !conferir.vezes++) setTimeout(conferir, 8000);
  });
  conferir.vezes = 0;
  if (navigator.serviceWorker && !navigator.serviceWorker.controller) {
    navigator.serviceWorker.ready.then(() => setTimeout(conferir, 1500));
  }
  conferir();
  botao.addEventListener('click', async () => {
    botao.disabled = true;
    estado.className = 'suave';
    estado.textContent = 'Baixando…';
    const d = await perguntarAoSW({ tipo: 'GUARDAR_AUDIOS' }, 'AUDIOS_FIM',
      (p) => { estado.textContent = `Baixando ${p.feitos} de ${p.total}…`; });
    mostrarEstado(d);
    if (d && d.ok < d.total) {
      estado.className = 'erro';
      estado.textContent = navigator.onLine
        ? `${d.ok} de ${d.total} guardados. Tente de novo em instantes; os que já foram ficam.`
        : 'Você está sem internet. Conecte-se, de preferência no wi-fi, e tente de novo.';
    }
  });
  return cartao;
}

// Lembrete diário às 20h no calendário do próprio celular (de 23/11 a 20/12), sem servidor:
// o arquivo lembrete.ics abre a tela "Adicionar ao calendário" do iPhone ou do Android.
function cartaoLembrete() {
  const feito = ler('lembrete', false);
  const cartao = el('section', { class: 'cartao' + (feito ? ' feito' : '') },
    el('h2', {}, 'Um lembrete por dia'),
    el('p', {}, 'Coloque no calendário do seu celular um aviso diário às 20h, de 23 de novembro a 20 de dezembro, para abrir o app e marcar o seu dia.'),
    el('a', { class: 'botao', href: '/bemviver/lembrete.ics', target: '_blank', rel: 'noopener', onclick: () => { gravar('lembrete', true); cartao.classList.add('feito'); } },
      'Pôr lembrete no meu calendário'),
    el('p', { class: 'suave' }, sistema() === 'ios'
      ? 'No iPhone, toque em "Adicionar" na tela que abrir e confirme.'
      : 'No Android, escolha o app de agenda e toque em salvar. Se o arquivo só baixar, abra-o pela notificação de download.'),
  );
  return cartao;
}


// Cores da nota de tensão: 0 azul (calma) indo aos poucos até 10 vermelho
// (tensão máxima), para o olhar entender o sentido sem ler. O número continua
// em cada botão e o texto troca entre claro e escuro para manter o contraste.
// Só muda a aparência: o valor gravado continua 0 = sem tensão, 10 = muita.
const CORES_TENSAO = [
  ['#1e5aa0', '#fff'], ['#2c6fb6', '#fff'], ['#3a78b8', '#fff'], ['#7ea8d6', '#1d1e1b'],
  ['#b4cbe0', '#1d1e1b'], ['#e6dcc4', '#1d1e1b'], ['#f2c39a', '#1d1e1b'], ['#ec9a6c', '#1d1e1b'],
  ['#df6e4a', '#1d1e1b'], ['#c8402c', '#fff'], ['#a8231b', '#fff'],
];

function escalaTensao(aoEscolher) {
  const caixa = escala(0, 10, null, aoEscolher, 'tensao');
  caixa.querySelectorAll('button').forEach((b, i) => {
    b.style.setProperty('--cor', CORES_TENSAO[i][0]);
    b.style.setProperty('--cor-texto', CORES_TENSAO[i][1]);
  });
  return caixa;
}

// Cores da nota de satisfação com a vida (cadastro e domingo): aqui 10 é bom,
// então a cor segue o sentido: 0 vermelho (nada), 5 bege, 10 verde (totalmente).
// Mesmo estilo da tensão; só muda a aparência, o valor gravado é o mesmo.
const CORES_SATISFACAO = [
  ['#a8231b', '#fff'], ['#c8402c', '#fff'], ['#df6e4a', '#1d1e1b'], ['#ec9a6c', '#1d1e1b'],
  ['#f2c39a', '#1d1e1b'], ['#e6dcc4', '#1d1e1b'], ['#cbdcb3', '#1d1e1b'], ['#a5c78c', '#1d1e1b'],
  ['#77a868', '#1d1e1b'], ['#4a8a4f', '#fff'], ['#2f6b3a', '#fff'],
];

function escalaSatisfacao(valor, aoEscolher) {
  const caixa = escala(0, 10, valor, aoEscolher, 'colorida');
  caixa.querySelectorAll('button').forEach((b, i) => {
    b.style.setProperty('--cor', CORES_SATISFACAO[i][0]);
    b.style.setProperty('--cor-texto', CORES_SATISFACAO[i][1]);
  });
  return el('div', {}, caixa,
    el('div', { class: 'escala-rotulos colorida' },
      el('span', { class: 'baixo' }, '0 = nada'),
      el('span', { class: 'alto' }, '10 = totalmente')));
}

// Nota de tensão de 0 a 10, pedida antes e depois de cada respiro.
function telaTensao(momento, aoEscolher) {
  abas.hidden = true;
  titulo.textContent = momento === 'antes' ? 'Antes de começar' : 'E agora?';
  mostrar(botaoInicio(() => irPara('hoje')), el('section', { class: 'cartao' },
    el('h2', {}, momento === 'antes' ? 'Como está a sua tensão agora?' : 'Como está a sua tensão agora, depois do suspiro?'),
    el('p', { class: 'suave' }, 'O primeiro número que vier é o certo.'),
    escalaTensao(aoEscolher),
    el('div', { class: 'escala-rotulos tensao' },
      el('span', { class: 'calma' }, '0 = calma, sem tensão'),
      el('span', { class: 'tensa' }, '10 = tensão máxima')),
    el('button', { type: 'button', class: 'secundario', onclick: () => irPara('hoje') }, 'Voltar ao início'),
  ));
}

// Os dois jeitos de fazer o suspiro (som da taça ou voz do Vladimir) passam pela
// mesma nota de tensão antes e depois, e gravam do mesmo jeito.
function fazerRespiro(segundos, comVoz = false) {
  telaTensao('antes', (antes) => {
    (comVoz ? telaPausaVoz : telaPausa)(segundos, () => {
      telaTensao('depois', (depois) => {
        if (!antesDoInicio()) { // antes de 23/11 é só experiência: não entra nos resultados
          const dia = hoje();
          const reg = registroDe(dia);
          reg.respiros = [...reg.respiros, { antes, depois }];
          salvarRegistro(dia, reg);
        }
        const frase = depois < antes
          ? `Você chegou em ${antes} e saiu em ${depois}.`
          : `Você chegou em ${antes} e saiu em ${depois}. Tudo bem: às vezes o corpo precisa de mais de uma rodada.`;
        abas.hidden = true;
        titulo.textContent = 'Pronto';
        mostrar(el('section', { class: 'cartao' },
          el('p', { class: 'resultado grande' }, frase),
          el('button', { type: 'button', onclick: () => irPara('hoje') }, 'Voltar ao início'),
        ));
      });
    });
  });
}

// Suspiro fisiológico guiado, com a taça tibetana marcando cada fase e uma paisagem
// sonora de brisa ao fundo (trilhas geradas por ferramentas/gerar-guia.py, com os
// MESMOS tempos de CONDUCAO). A tela segue o relógio da trilha; sem som, segue o relógio
// do celular. No fim, um tempo para a pessoa se observar e reconhecer a mudança.
const CONDUCAO = {
  entrada: 4,
  fases: [
    { texto: 'Inspire pelo nariz, devagar', s: 2.4, escala: 0.9 },
    { texto: 'Inspire mais um pouquinho, por cima', s: 1.5, escala: 1 },
    { texto: 'Solte todo o ar pelo nariz, bem devagar', s: 5.5, escala: 0.55 },
  ],
  observar: 30,
  frasesObservar: [
    [0, 'Pronto. Deixe a respiração voltar ao natural.'],
    [5, 'Fique um momento em silêncio, só observando.'],
    [11, 'Perceba o corpo agora: o rosto, os ombros, as mãos.'],
    [18, 'Repare na respiração. Como ela está agora?'],
    [24, 'Compare com o começo. O que mudou em você?'],
  ],
};
const TRILHAS = { 60: { src: '/bemviver/audio/guia-1-minuto.mp3', ciclos: 6 }, 300: { src: '/bemviver/audio/guia-5-minutos.mp3', ciclos: 32 } };

function telaPausa(segundos, aoTerminar) {
  abas.hidden = true;
  const trilha = TRILHAS[segundos >= 300 ? 300 : 60];
  titulo.textContent = segundos >= 300 ? 'Suspiro fisiológico, 5 minutos' : 'Suspiro fisiológico, 1 minuto';
  const ciclo = CONDUCAO.fases.reduce((t, f) => t + f.s, 0);
  const fimRespiracao = CONDUCAO.entrada + trilha.ciclos * ciclo;
  const fimTotal = fimRespiracao + CONDUCAO.observar;

  const bolha = el('div', { class: 'bolha', 'aria-hidden': 'true' });
  const fase = el('p', { class: 'fase', 'aria-live': 'polite' }, 'Pare um instante. Respire com atenção.');
  const resta = el('p', { class: 'suave' }, segundos >= 300 ? '5 minutos' : '1 minuto');
  const aviso = el('p', { class: 'suave' }, 'A respiração é suave, nunca forçada. Se sentir tontura, pare, volte a respirar normal e, se estiver de pé, sente-se. Nunca pratique dirigindo.');
  const botao = el('button', { type: 'button', class: 'secundario' }, 'Parar e voltar ao início');
  let comSom = ler('somGuia', true);
  const som = el('button', { type: 'button', class: 'som', 'aria-pressed': String(comSom) }, comSom ? 'Som da taça: ligado' : 'Som da taça: desligado');

  const guia = new Audio(trilha.src);
  guia.preload = 'auto';
  guia.muted = !comSom;
  let tocando = false;
  const inicioRelogio = Date.now();
  let desvio = 0; // se a trilha falhar no meio, o relógio do celular continua de onde ela parou
  const agora = () => (tocando && !guia.paused ? guia.currentTime : (Date.now() - inicioRelogio) / 1000 + desvio);

  let ativo = true, etapa = 'respirar', ultimo = '', intervalo;
  const fim = (completou) => {
    if (!ativo) return;
    ativo = false; clearInterval(intervalo);
    guia.pause();
    manterTelaAcesa('pausa', false);
    if (completou) aoTerminar(); else irPara('hoje');
  };
  botao.addEventListener('click', () => fim(etapa !== 'respirar'));
  som.addEventListener('click', () => {
    comSom = !comSom; gravar('somGuia', comSom); guia.muted = !comSom;
    som.setAttribute('aria-pressed', String(comSom));
    som.textContent = comSom ? 'Som da taça: ligado' : 'Som da taça: desligado';
  });

  const atualizar = () => {
    if (!ativo) return;
    const t = agora();
    if (t < CONDUCAO.entrada) return;
    if (t < fimRespiracao) {
      const dentro = (t - CONDUCAO.entrada) % ciclo;
      let acc = 0, k = 0;
      while (k < CONDUCAO.fases.length - 1 && dentro >= acc + CONDUCAO.fases[k].s) { acc += CONDUCAO.fases[k].s; k++; }
      const f = CONDUCAO.fases[k];
      const chave = Math.floor((t - CONDUCAO.entrada) / ciclo) + ':' + k;
      if (chave !== ultimo) {
        ultimo = chave;
        fase.textContent = f.texto;
        bolha.style.transitionDuration = Math.max(200, (acc + f.s - dentro) * 1000) + 'ms';
        bolha.style.transform = `scale(${f.escala})`;
      }
      const seg = Math.max(0, Math.ceil(fimRespiracao - t));
      resta.textContent = seg > 60 ? `${Math.ceil(seg / 60)} minutos` : `${seg} segundos`;
      return;
    }
    if (etapa === 'respirar') {
      etapa = 'observar';
      bolha.style.transitionDuration = '4000ms';
      bolha.style.transform = 'scale(.7)';
      resta.textContent = '';
      aviso.textContent = 'Sem pressa. Só observe.';
      botao.textContent = 'Já observei';
    }
    const dentro = t - fimRespiracao;
    let frase = CONDUCAO.frasesObservar[0][1];
    for (const [quando, txt] of CONDUCAO.frasesObservar) if (dentro >= quando) frase = txt;
    if (frase !== fase.textContent) fase.textContent = frase;
    if (t >= fimTotal && etapa === 'observar') {
      etapa = 'fim';
      clearInterval(intervalo);
      fase.textContent = 'Agora dê a sua nota de novo e veja o que mudou.';
      aviso.textContent = '';
      botao.className = '';
      botao.textContent = 'Dar a nota de agora';
    }
  };

  // No topo, sempre: para a trilha e volta à tela inicial, em qualquer etapa.
  mostrar(botaoInicio(() => fim(false)), el('section', { class: 'cartao guia' }, bolha, fase, resta, aviso, botao, som));
  manterTelaAcesa('pausa', true);
  playerAtivo = guia; // se a pessoa sair da tela, a trilha para junto
  guia.addEventListener('pause', () => { if (tocando && ativo) { desvio = guia.currentTime - (Date.now() - inicioRelogio) / 1000; tocando = false; } });
  controlesTelaBloqueada(guia, titulo.textContent);
  guia.play().then(() => { tocando = true; }).catch(() => { tocando = false; }); // sem som, a tela segue sozinha
  intervalo = setInterval(atualizar, 100);
}

// Escolha da voz do Vladimir, dentro do cartão do suspiro. Leva à mesma nota de
// tensão antes e depois do som da taça (antes, o áudio tocava solto e a nota não aparecia).
function opcaoVoz(antesDeComecar = () => {}) {
  const comecar = (seg) => () => { antesDeComecar(); fazerRespiro(seg, true); };
  return el('details', {}, el('summary', {}, 'Prefere ser guiado pela voz do Vladimir?'),
    el('p', { class: 'suave' }, 'Também com a nota da tensão antes e depois.'),
    el('button', { type: 'button', class: 'ouvir', onclick: comecar(60) }, '▶  1 minuto com o Vladimir'),
    el('button', { type: 'button', class: 'ouvir', onclick: comecar(300) }, '▶  5 minutos com o Vladimir'));
}

// Suspiro guiado pela voz do Vladimir: o áudio começa sozinho e, quando a pessoa
// termina, um botão grande leva à nota de depois.
function telaPausaVoz(segundos, aoTerminar) {
  abas.hidden = true;
  const cinco = segundos >= 300;
  titulo.textContent = cinco ? 'Suspiro fisiológico, 5 minutos' : 'Suspiro fisiológico, 1 minuto';
  const fase = el('p', { class: 'fase', 'aria-live': 'polite' }, 'Siga a voz do Vladimir. Se quiser, feche os olhos.');
  const aviso = el('p', { class: 'suave' }, 'A respiração é suave, nunca forçada. Se sentir tontura, pare, volte a respirar normal e, se estiver de pé, sente-se. Nunca pratique dirigindo.');
  const player = el('audio', { controls: true, preload: 'auto', src: cinco ? AUDIOS.respiro5 : AUDIOS.respiro1 });
  let ativo = true;
  const terminar = () => {
    if (!ativo) return;
    ativo = false;
    player.pause();
    manterTelaAcesa('pausa', false);
    aoTerminar();
  };
  const botao = el('button', { type: 'button', onclick: terminar }, 'Terminei: dar a nota de agora');
  // Se o áudio não tocar (sem internet, por exemplo), o suspiro segue com a taça.
  const semAudio = el('div', { hidden: true },
    el('p', { class: 'erro' }, 'Não consegui tocar a voz agora. Você pode fazer o suspiro com o som da taça.'),
    el('button', { type: 'button', class: 'secundario', onclick: () => { ativo = false; telaPausa(segundos, aoTerminar); } }, 'Fazer com o som da taça'));
  player.addEventListener('error', () => { semAudio.hidden = false; });
  player.addEventListener('ended', () => {
    manterTelaAcesa('pausa', false);
    fase.textContent = 'Agora dê a sua nota de novo e veja o que mudou.';
  });

  mostrar(botaoInicio(() => { ativo = false; irPara('hoje'); }),
    el('section', { class: 'cartao guia' }, fase, player, semAudio, aviso, botao));
  manterTelaAcesa('pausa', true);
  playerAtivo = player; // se a pessoa sair da tela, a voz para junto
  controlesTelaBloqueada(player, cinco ? '5 minutos com o Vladimir' : '1 minuto com o Vladimir');
  player.play().catch(() => {}); // se o celular não deixar tocar sozinho, a pessoa toca no play
}

// ---------- Domingo ----------

function telaDomingo() {
  if (antesDoInicio()) {
    titulo.textContent = 'Domingo';
    return mostrar(el('section', { class: 'cartao' },
      el('h2', {}, 'As perguntas de domingo começam em 29 de novembro'),
      el('p', {}, 'Todo domingo do piloto, aqui, você responde duas perguntas: uma nota de 0 a 10 para a sua satisfação com a vida e em quantos dias da semana você sentiu paz. Também tem um espaço livre, se quiser escrever.'),
      el('p', {}, 'A cada domingo respondido, você vê aqui um gráfico da sua evolução desde a inscrição.'),
    ));
  }
  const domingo = domingoDaSemana();
  const enviadas = ler('semanas', {})[domingo] || {};
  // 29/11 (Vladimir preencheu três vezes e nada ficou): as escolhas só iam para o celular ao
  // tocar em "Enviar respostas", no fim da página. Quem saía da aba, ou tocava em "Atualizar"
  // antes, perdia tudo. Agora cada toque fica guardado como rascunho no celular até o envio.
  const rascunho = ler('rascunhos_domingo', {})[domingo] || null;
  const salvos = rascunho ? { ...enviadas, ...rascunho } : enviadas;
  const jaEnviado = enviadas.nota != null;
  const s = {
    nota: salvos.nota ?? null, dias_paz: salvos.dias_paz ?? null,
    encontro: salvos.encontro ?? (diaDoEncontro() ? true : null), encontro_com: salvos.encontro_com || '',
    duvida: salvos.duvida || '', livre: salvos.livre || '',
  };
  // 29/11 (pedido do Vladimir): "fez mal" e "ficou difícil" viraram duas perguntas.
  // Resposta guardada no formato antigo (uma pergunta só, sem o campo "dificil") não é
  // reinterpretada: as duas perguntas novas abrem em branco e, se ninguém mexer nelas,
  // a resposta antiga é reenviada como estava.
  const antiga = enviadas.efeito_ruim != null && enviadas.dificil === undefined;
  const antigaSim = antiga && enviadas.efeito_ruim === true;
  s.efeito_ruim = antiga && !rascunho ? null : (salvos.efeito_ruim ?? null);
  s.efeito_texto = antiga && !rascunho ? '' : (salvos.efeito_texto || '');
  s.dificil = salvos.dificil ?? null;
  s.dificil_texto = salvos.dificil_texto || '';
  const semana = semanaDoPiloto();
  titulo.textContent = 'Domingo';

  const guardarRascunho = () => {
    const r = ler('rascunhos_domingo', {});
    r[domingo] = { ...s };
    gravar('rascunhos_domingo', r);
    pendente.hidden = false;
  };

  const com = el('select', { id: 'com', 'aria-label': 'Com quem foi o encontro' },
    el('option', { value: '' }, 'Escolha'),
    ...VINCULOS.map((v) => el('option', { value: v, selected: s.encontro_com === v }, v)));
  com.addEventListener('change', () => { s.encontro_com = com.value; guardarRascunho(); });
  const caixaCom = el('div', { hidden: s.encontro !== true }, el('label', { for: 'com' }, 'Com quem? (sem nome, só o vínculo)'), com);

  const efeito = el('textarea', { id: 'efeito', maxlength: '600', placeholder: 'Conte o que aconteceu' }, s.efeito_texto);
  efeito.addEventListener('input', () => { s.efeito_texto = efeito.value; guardarRascunho(); });
  const caixaEfeito = el('div', { hidden: s.efeito_ruim !== true }, el('label', { for: 'efeito' }, 'O que você sentiu, e em qual prática?'), efeito,
    el('p', { class: 'cuidado-aviso' }, 'Se ainda sentir, pare essa prática por enquanto. Se o mal-estar for forte ou não passar, procure um médico. Em emergência, ligue 192 (SAMU). A aba Cuidados tem mais orientações.'),
    el('p', { class: 'suave' }, 'O Vladimir lê cada resposta e entra em contato.'));

  const dificil = el('textarea', { id: 'dificil', maxlength: '600', placeholder: 'Por exemplo: esqueci, faltou tempo, não consegui manter' }, s.dificil_texto);
  dificil.addEventListener('input', () => { s.dificil_texto = dificil.value; guardarRascunho(); });
  const caixaDificil = el('div', { hidden: s.dificil !== true }, el('label', { for: 'dificil' }, 'Qual prática, e o que dificultou?'), dificil,
    el('p', { class: 'suave' }, 'Ter dificuldade faz parte. Saber onde ela aparece ajuda o Vladimir a ajustar o método.'));

  const avisoAntiga = antiga ? el('p', { class: 'suave' }, antigaSim
    ? 'Você já tinha respondido "sim" quando esta pergunta era uma só ("fez mal ou ficou difícil"). Agora são duas: se quiser, responda as duas e toque em "Atualizar respostas".'
    : 'Esta pergunta agora é dividida em duas. Se quiser, responda as duas e toque em "Atualizar respostas".') : null;

  const duvida = el('textarea', { id: 'duvida', maxlength: '600', placeholder: 'Opcional' }, s.duvida);
  duvida.addEventListener('input', () => { s.duvida = duvida.value; guardarRascunho(); });

  // Espaço livre e opcional: um desabafo, um agradecimento, o que vier.
  const livre = el('textarea', { id: 'livre', maxlength: '2000', rows: '5', placeholder: 'Opcional' }, s.livre);
  livre.addEventListener('input', () => { s.livre = livre.value; guardarRascunho(); });

  const hora = (iso) => { const d = new Date(iso); return `${String(d.getHours()).padStart(2, '0')}h${String(d.getMinutes()).padStart(2, '0')}`; };
  const textoSelo = (iso) => (iso ? `Registrado ✓ Suas respostas deste domingo foram enviadas às ${hora(iso)}.` : 'Registrado ✓ Suas respostas deste domingo foram enviadas.');
  // Selo no alto das perguntas: diz se as respostas deste domingo já estão registradas.
  const selo = el('p', { class: 'registrado', role: 'status', hidden: !jaEnviado }, textoSelo(enviadas.enviado_em));
  // Lembrete enquanto há escolhas ainda não enviadas.
  const pendente = el('p', { class: 'pendente', hidden: !rascunho },
    'Ainda não enviado. Para registrar, toque no botão "Enviar minhas respostas" logo abaixo.');

  const msg = el('p', { role: 'status' });
  const botao = el('button', { type: 'button', class: 'enviar-domingo' }, jaEnviado ? 'Atualizar minhas respostas' : 'Enviar minhas respostas');
  botao.addEventListener('click', async () => {
    msg.className = 'erro';
    if (s.nota === null) return void (msg.textContent = 'Escolha a nota de 0 a 10.');
    if (s.dias_paz === null) return void (msg.textContent = 'Escolha em quantos dias sentiu paz.');
    const dados = {
      id: ler('id'), domingo, nota: s.nota, dias_paz: s.dias_paz,
      encontro: s.encontro === true, encontro_com: s.encontro === true ? s.encontro_com : '',
      efeito_ruim: s.efeito_ruim === true, efeito_texto: s.efeito_ruim === true ? s.efeito_texto : '',
      dificil: s.dificil === true, dificil_texto: s.dificil === true ? s.dificil_texto : '',
      duvida: s.duvida, livre: s.livre,
    };
    // Resposta antiga e as duas perguntas novas sem resposta: mantém a resposta antiga.
    if (antiga && s.efeito_ruim === null && s.dificil === null) {
      dados.efeito_ruim = enviadas.efeito_ruim === true;
      dados.efeito_texto = enviadas.efeito_texto || '';
      delete dados.dificil;
      delete dados.dificil_texto;
    }
    botao.disabled = true;
    msg.className = 'suave';
    msg.textContent = 'Enviando…';
    let enviado = false;
    try {
      await enviar('semana', dados);
      enviado = true;
    } catch (e) {
      if (e.definitivo) {
        botao.disabled = false;
        msg.className = 'erro';
        msg.textContent = 'Não foi possível registrar. Tire um print desta tela e mande para o Vladimir pelo WhatsApp.';
        return;
      }
      enfileirar('semana', domingo, dados); // sem internet: vai quando a conexão voltar
    }
    const todas = ler('semanas', {});
    todas[domingo] = { ...dados, enviado_em: enviado ? new Date().toISOString() : null };
    gravar('semanas', todas);
    const r = ler('rascunhos_domingo', {});
    delete r[domingo];
    gravar('rascunhos_domingo', r);
    pendente.hidden = true;
    botao.disabled = false;
    botao.textContent = 'Atualizar minhas respostas';
    if (enviado) {
      msg.className = 'registrado';
      msg.textContent = 'Registrado ✓ Obrigado por responder.';
      selo.textContent = textoSelo(todas[domingo].enviado_em);
      selo.hidden = false;
    } else {
      msg.className = 'ok';
      msg.textContent = 'Guardado no celular. Será enviado quando a internet voltar.';
    }
    const novo = cartaoEvolucao();
    if (novo) { if (evolucao) evolucao.replaceWith(novo); else intencaoCartao.before(novo); evolucao = novo; }
  });

  // Calendário da semana: cada dia mostra se houve prática e se houve um momento de paz.
  const regs = ler('registros', {});
  const NOMES = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const diasSemana = [];
  for (let k = 6; k >= 0; k--) {
    const d = new Date(domingo + 'T12:00:00');
    d.setDate(d.getDate() - k);
    const iso = isoLocal(d);
    diasSemana.push({ iso, nome: NOMES[d.getDay()], reg: regs[iso] ? { ...REGISTRO_VAZIO, ...regs[iso] } : null });
  }
  const diasFeitos = diasSemana.filter((x) => x.reg && praticou(x.reg)).length;
  const calendario = el('div', { class: 'calendario', role: 'list', 'aria-label': 'Sua semana' },
    ...diasSemana.map((x) => {
      const feito = x.reg && praticou(x.reg);
      const paz = x.reg && x.reg.paz === true;
      return el('div', { role: 'listitem', class: 'dia' + (feito ? ' feito' : '') + (paz ? ' paz' : ''),
        'aria-label': `${x.nome}: ${feito ? 'praticou' : 'sem prática'}${paz ? ', com momento de paz' : ''}` },
      el('span', {}, x.nome), el('b', {}, paz ? '☼' : feito ? '•' : ''));
    }));
  const respirosSemana = diasSemana.flatMap((x) => (x.reg ? x.reg.respiros : []));
  const tensao = mediaTensao(respirosSemana);
  const virgula = (n) => n.toFixed(1).replace('.', ',');

  // Na semana 4, o retrato do começo ao lado de agora.
  const inicio = ler('inicio', null);
  const comparar = semana === 4 && inicio && s.nota !== null
    ? el('p', { class: 'resultado' }, `No começo: nota ${inicio.nota} e paz em ${inicio.dias_paz} de 7 dias. Agora: nota ${s.nota} e paz em ${s.dias_paz ?? '–'} de 7 dias.`)
    : null;

  const intencoes = ler('intencoes', {});
  const intencao = el('input', { type: 'text', id: 'intencao', maxlength: '160', value: intencoes[domingo] || '', placeholder: 'Nesta semana, eu escolho...' });
  // 29/11 (pergunta do Vladimir): a intenção já se guardava a cada letra, mas sem nenhum
  // sinal visível. Agora há um botão "Guardar minha intenção" e o aviso "Guardada ✓".
  // Continua guardando a cada letra também, para nada se perder se a pessoa sair sem tocar.
  const guardarIntencao = () => {
    const todas = ler('intencoes', {});
    todas[domingo] = intencao.value.trim();
    gravar('intencoes', todas);
  };
  const avisoIntencao = el('p', { role: 'status', class: 'ok' }, intencoes[domingo] ? 'Guardada ✓' : '');
  const botaoIntencao = el('button', { type: 'button' }, 'Guardar minha intenção');
  intencao.addEventListener('input', () => {
    guardarIntencao();
    avisoIntencao.className = 'ok';
    avisoIntencao.textContent = '';
  });
  botaoIntencao.addEventListener('click', () => {
    if (!intencao.value.trim()) {
      avisoIntencao.className = 'erro';
      avisoIntencao.textContent = 'Escreva sua intenção antes de guardar.';
      return;
    }
    guardarIntencao();
    avisoIntencao.className = 'ok';
    avisoIntencao.textContent = 'Guardada ✓';
  });
  const proximo = FOCOS[Math.min(3, semana)];

  let evolucao = cartaoEvolucao();
  const intencaoCartao = el('section', { class: 'cartao' },
    el('h2', {}, 'A intenção da semana'),
    el('p', {}, 'Uma frase em primeira pessoa. A confiança em si se constrói cumprindo pequenas promessas que a gente faz para a gente.'),
    el('label', { for: 'intencao' }, 'Nesta semana, eu escolho...'), intencao,
    botaoIntencao, avisoIntencao,
    el('p', { class: 'suave' }, 'Fica só no seu celular.'),
    semana < 4 ? el('p', {}, `Na próxima semana: ${proximo.extra.replace(/^Nesta semana, /, '')}`) : null,
  );

  mostrar(
    el('section', { class: 'cartao' },
      el('h2', {}, 'Comece pela orientação do domingo'),
      el('p', {}, 'O Vladimir conduz a revisão da semana em 2 minutos e meio. Ouça e depois responda às perguntas abaixo.'),
      audio(AUDIOS.domingo, 'a orientação do domingo'),
    ),
    el('section', { class: 'cartao' },
      el('h2', {}, `Semana que termina em ${dataCurta(domingo)}`),
      calendario,
      el('p', { class: 'suave' }, `Você praticou em ${diasFeitos} de 7 dias. • prática · ☼ momento de paz`),
      // 27/11 (pedido do Vladimir): o Encontro de Verdade marcado aparece no resumo da semana.
      (() => {
        const d = diasSemana.find((x) => x.reg && x.reg.encontro);
        return d
          ? el('p', { class: 'resultado' }, `🤝 Encontro de Verdade: feito em ${dataCurta(d.iso)} (${d.nome}).`)
          : el('p', { class: 'suave' }, '🤝 Encontro de Verdade: ainda não marcado nesta semana.');
      })(),
      // 03/12: os desafios já liberados aparecem no resumo quando marcados; o da semana
      // aparece também quando ainda não foi marcado.
      ...DESAFIOS.filter((x) => semana >= x.semana).map((x) => {
        const d = diaDoDesafio(x.campo);
        if (d) return el('p', { class: 'resultado' }, `${x.icone} ${x.resumo} ${dataCurta(d)}.`);
        return semana === x.semana ? el('p', { class: 'suave' }, `${x.icone} ${x.resumoVazio}`) : null;
      }),
      tensao ? el('p', { class: 'resultado' }, `${tensao.n === 1 ? 'Na vez em que você deu nota ao suspiro fisiológico' : `Nas ${tensao.n} vezes em que você deu nota ao suspiro fisiológico`} nesta semana, sua tensão foi em média de ${virgula(tensao.antes)} para ${virgula(tensao.depois)}.`) : null,
      diasFeitos < 7 ? el('p', {}, 'Teve dia em branco? Tudo bem. Recomeçar sem culpa faz parte do método.') : null,
      selo,
      el('p', { class: 'suave' }, 'Responda as perguntas abaixo e, no fim, toque em "Enviar minhas respostas".'),
      el('label', {}, 'De 0 a 10, qual é a sua satisfação com a sua vida hoje?'),
      escalaSatisfacao(s.nota, (v) => { s.nota = v; guardarRascunho(); }),
      el('label', {}, 'Em quantos dias desta semana você sentiu paz?'),
      escala(0, 7, s.dias_paz, (v) => { s.dias_paz = v; guardarRascunho(); }, 'oito'),
      el('label', {}, `O Encontro de Verdade aconteceu? (${PERGUNTAS[semana - 1].tema})`),
      simNao(s.encontro, (v) => { s.encontro = v; caixaCom.hidden = !v; guardarRascunho(); }),
      caixaCom,
      avisoAntiga,
      el('label', {}, 'Alguma prática fez mal a você?'),
      el('p', { class: 'suave' }, 'Por exemplo: tontura, falta de ar, dor ou uma tristeza que pesou demais.'),
      simNao(s.efeito_ruim, (v) => { s.efeito_ruim = v; caixaEfeito.hidden = !v; guardarRascunho(); }),
      caixaEfeito,
      el('label', {}, 'Alguma prática ficou difícil de fazer?'),
      simNao(s.dificil, (v) => { s.dificil = v; caixaDificil.hidden = !v; guardarRascunho(); }),
      caixaDificil,
      el('label', { for: 'duvida' }, 'Tem alguma dúvida para o Vladimir?'), duvida,
      el('label', { for: 'livre' }, 'Espaço livre'),
      el('p', { class: 'suave' }, 'Se quiser, escreva o que quiser: um desabafo, um agradecimento, algo que aconteceu na semana. Só o Vladimir lê.'),
      livre,
      pendente, botao, msg,
      comparar,
    ),
    evolucao,
    intencaoCartao,
  );
}

// ---------- Gráficos de evolução (domingo) ----------
// Mostra só as respostas da própria participante: a inscrição como ponto de partida
// e cada domingo respondido. Tudo vem do que está guardado no celular.

const SVG = 'http://www.w3.org/2000/svg';

function svg(tag, attrs = {}, texto) {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (texto != null) n.textContent = texto;
  return n;
}

function pontosEvolucao() {
  const pontos = [];
  const inicio = ler('inicio', null);
  if (inicio && inicio.nota != null) pontos.push({ rotulo: 'Início', nota: inicio.nota, dias_paz: inicio.dias_paz });
  const semanas = ler('semanas', {});
  for (const domingo of Object.keys(semanas).sort()) {
    const x = semanas[domingo];
    if (x && x.nota != null) pontos.push({ rotulo: dataCurta(domingo), nota: x.nota, dias_paz: x.dias_paz });
  }
  return pontos;
}

// Linha simples com o valor escrito em cada ponto: fácil de ler sem tocar em nada.
function graficoLinha(pontos, campo, max, nome) {
  const L = 320, A = 170, esq = 30, dir = 22, topo = 26, base = 34;
  const larg = L - esq - dir, alt = A - topo - base;
  const n = pontos.length;
  const x = (i) => esq + (n === 1 ? larg / 2 : (i * larg) / (n - 1));
  const y = (v) => topo + alt - (v / max) * alt;
  const validos = pontos.map((p, i) => ({ ...p, i })).filter((p) => p[campo] != null);
  const descricao = validos.map((p) => `${p.rotulo}: ${p[campo]}`).join('; ');
  const g = svg('svg', { viewBox: `0 0 ${L} ${A}`, class: 'grafico', role: 'img', 'aria-label': `${nome}. ${descricao}.` });

  for (const v of (max % 2 === 0 ? [0, max / 2, max] : [0, max])) {
    const vv = v;
    g.append(svg('line', { x1: esq, x2: L - dir, y1: y(v), y2: y(v), class: v === 0 ? 'eixo' : 'grade' }));
    g.append(svg('text', { x: esq - 8, y: y(v) + 4, class: 'escala-num', 'text-anchor': 'end' }, String(vv).replace('.', ',')));
  }
  if (validos.length > 1) {
    g.append(svg('polyline', { points: validos.map((p) => `${x(p.i)},${y(p[campo])}`).join(' '), class: 'linha' }));
  }
  validos.forEach((p, k) => {
    const ultimo = k === validos.length - 1;
    g.append(svg('circle', { cx: x(p.i), cy: y(p[campo]), r: ultimo ? 7 : 5, class: ultimo ? 'ponto atual' : 'ponto' }));
    g.append(svg('text', { x: x(p.i), y: y(p[campo]) - 12, class: 'valor', 'text-anchor': 'middle' }, String(p[campo])));
  });
  pontos.forEach((p, i) => {
    g.append(svg('text', { x: x(i), y: A - 10, class: 'rotulo-x', 'text-anchor': 'middle' }, p.rotulo));
  });
  return g;
}

function cartaoEvolucao() {
  const pontos = pontosEvolucao();
  if (!pontos.length) return null;
  const primeiro = pontos[0], ultimo = pontos[pontos.length - 1];
  const variacao = (campo, um, varios) => {
    if (pontos.length < 2 || primeiro[campo] == null || ultimo[campo] == null) return null;
    const d = ultimo[campo] - primeiro[campo];
    const qtd = (k) => `${k} ${k === 1 ? um : varios}`;
    return d === 0 ? 'igual ao começo' : d > 0 ? `${qtd(d)} a mais que no começo` : `${qtd(-d)} a menos que no começo`;
  };
  const vNota = variacao('nota', 'ponto', 'pontos'), vPaz = variacao('dias_paz', 'dia', 'dias');
  return el('section', { class: 'cartao evolucao' },
    el('h2', {}, 'Sua evolução'),
    pontos.length === 1
      ? el('p', { class: 'suave' }, 'Este é o seu ponto de partida. A cada domingo respondido, o gráfico ganha um ponto.')
      : el('p', { class: 'suave' }, 'Começa na sua inscrição e ganha um ponto a cada domingo respondido.'),
    el('h3', {}, 'Satisfação com a vida (0 a 10)'),
    graficoLinha(pontos, 'nota', 10, 'Satisfação com a vida, de 0 a 10'),
    vNota ? el('p', { class: 'resultado' }, `Agora: ${ultimo.nota}, ${vNota}.`) : null,
    el('h3', {}, 'Dias de paz na semana (0 a 7)'),
    graficoLinha(pontos, 'dias_paz', 7, 'Dias de paz na semana, de 0 a 7'),
    vPaz ? el('p', { class: 'resultado' }, `Agora: paz em ${ultimo.dias_paz} de 7 dias, ${vPaz}.`) : null,
    pontos.length > 1 ? el('p', { class: 'suave' }, 'Semanas difíceis acontecem e fazem parte. O que conta é a direção ao longo das quatro semanas.') : null,
  );
}

// ---------- Jardim da turma (mural coletivo e anônimo) ----------
// Cada participante que marca ao menos uma prática no dia planta uma flor. O servidor só
// devolve totais da turma (nunca nomes, nunca quem faltou, nunca "de quantas"). O jardim é
// cumulativo: cada canteiro guarda espaço para as flores de cada semana, as cores se
// misturam, e nada se apaga. Não há meta individual nem dia "perdido".

function textoFlores(n) { return n === 1 ? '1 flor' : `${n} flores`; }

async function buscarMural() {
  try {
    const m = await enviar('mural', { id: ler('id') });
    gravar('mural', { ...m, visto_em: hoje() });
    return m;
  } catch {
    return null;
  }
}

function detalheJardim(m) {
  if (!m || m.fase === 'antes') return '';
  if (m.fase === 'durante' && praticou(registroDe(hoje()))) return 'A sua flor de hoje já foi plantada';
  if (m.fase === 'fim') return `${textoFlores(m.flores_total)} em 4 semanas`;
  return m.flores_total ? `${textoFlores(m.flores_total)} no jardim` : 'O jardim está começando';
}

function itemJardim() {
  const item = itemMenu('🌸', 'Jardim da turma', detalheJardim(ler('mural')), false, telaJardim);
  buscarMural().then((m) => {
    if (!m || !item.isConnected) return;
    const rotulo = item.querySelector('.rotulo');
    const d = detalheJardim(m);
    rotulo.replaceChildren('Jardim da turma', d ? el('small', {}, d) : '');
  });
  return item;
}

// Posições "sorteadas" sempre do mesmo jeito: a flor 7 fica sempre no mesmo lugar,
// então o canteiro cresce em vez de se embaralhar a cada abertura.
function sorteio(i, k) {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

// Uma flor para o tema de cada semana (mesma ordem de FOCOS).
const FLORES_DA_SEMANA = [
  { tema: 'Corpo', de: 'do Corpo', flor: 'girassóis', cores: ['#f7c531', '#f4b41a', '#fbd34d'], miolo: '#6b3f14', petalas: 13, fina: true, larga: true, ceu: '#eaf3f6', campo: ['#d4e6bf', '#c0dba8'] },
  { tema: 'Pessoas', de: 'das Pessoas', flor: 'flores rosadas', cores: ['#e79bb1', '#e5726f', '#f2a7b8'], miolo: '#f2c14e', petalas: 5, fina: false, ceu: '#f6eef0', campo: ['#d1e5c2', '#bdd9ab'] },
  { tema: 'Encantamento', de: 'do Encantamento', flor: 'flores lilases e azuis', cores: ['#c4a3df', '#8fbfe6', '#a7b8f0'], miolo: '#fffaf0', petalas: 6, fina: false, ceu: '#eeeaf6', campo: ['#cfe3c6', '#b9d6ae'] },
  { tema: 'Sentido', de: 'do Sentido', flor: 'margaridas', cores: ['#ffffff', '#fbf3d6'], miolo: '#e0a526', petalas: 14, fina: true, ceu: '#f7f1e3', campo: ['#d6e4bd', '#c3d8a6'] },
];

// Canteiros multicoloridos de 18 lugares, com espaço guardado para cada semana:
// 6 girassóis (Corpo), 4 flores rosadas (Pessoas), 4 lilases e azuis (Encantamento) e
// 4 margaridas (Sentido). O jardim começa com 12 canteiros.
// - Toda semana enche UM canteiro de cada vez, na ordem: a flor da semana vai para o primeiro
//   canteiro que ainda tem espaço para ela (6 girassóis, ou 4 das outras flores) e só passa
//   para o próximo quando esse espaço acaba. Assim dá para ver as flores chegando num lugar
//   só, e o resto do canteiro fica guardado para as flores das semanas seguintes.
// - Os girassóis da semana 1 ficam exatamente onde estão desde 23/11.
// - O que passar do espaço da semana em todos os canteiros vai para um canteiro novo, com o
//   mesmo espaço por semana.
// As flores entram numa ordem fixa (semana 1, depois 2...) e cada uma vai para um lugar que
// nunca muda: o jardim nunca se embaralha, só ganha flores. Uma flor desenhada é uma flor plantada.
const ESPACO_POR_SEMANA = [6, 4, 4, 4];
const CANTEIROS_DO_JARDIM = 12;
const LUGARES = 18;

// porSemana = [flores da semana 1, da semana 2, ...] -> { camas, ultima }: cada canteiro é a
// lista das semanas de suas flores, na ordem em que nasceram (canteiros ainda vazios não
// entram); ultima é o canteiro que recebeu a flor mais recente.
function montarCanteiros(porSemana) {
  const camas = Array.from({ length: CANTEIROS_DO_JARDIM }, () => []);
  const daSemana = (cama, w) => cama.reduce((t, x) => t + (x === w), 0);
  let ultima = -1;
  porSemana.forEach((qtd, i) => {
    const w = i + 1;
    const espaco = ESPACO_POR_SEMANA[Math.min(i, ESPACO_POR_SEMANA.length - 1)];
    for (let j = 0; j < (qtd || 0); j++) {
      let b = camas.findIndex((c) => daSemana(c, w) < espaco);
      if (b < 0) { camas.push([]); b = camas.length - 1; }
      camas[b].push(w);
      ultima = b;
    }
  });
  const visiveis = camas.filter((c) => c.length);
  if (!visiveis.length) visiveis.push([]);
  // Os vazios só podem estar no fim; antes de "ultima" não há canteiro vazio.
  return { camas: visiveis, ultima: Math.min(ultima, visiveis.length - 1) };
}

// Os 18 lugares de um canteiro: 3 fileiras de 6, um pouco tortas, numa ordem própria de cada
// canteiro, para que cada semana se espalhe pelo canteiro inteiro.
function lugaresDoCanteiro(numero) {
  const ordem = Array.from({ length: LUGARES }, (_, k) => k).sort((a, b) => sorteio(a + numero * 60, 9) - sorteio(b + numero * 60, 9));
  return ordem.map((c) => {
    const col = c % 6, fila = Math.floor(c / 6);
    return {
      x: 32 + col * 51 + (fila % 2) * 12 + (sorteio(c + numero * 60, 1) - 0.5) * 16,
      y: 72 + fila * 30 + (sorteio(c + numero * 60, 2) - 0.5) * 10,
    };
  });
}

function desenharFlor(g, x, y, r, semana, k) {
  const e = FLORES_DA_SEMANA[semana - 1];
  g.append(svg('line', { x1: x, y1: y, x2: x, y2: y + r * 1.8, stroke: '#5b7f5a', 'stroke-width': Math.max(1, r / 4), 'stroke-linecap': 'round' }));
  const cor = e.cores[Math.floor(sorteio(k, 4) * e.cores.length)];
  for (let p = 0; p < e.petalas; p++) {
    const a = (p / e.petalas) * Math.PI * 2 + sorteio(k, 5);
    if (e.fina) {
      const d = e.larga ? 0.7 : 0.62;
      const px = x + Math.cos(a) * r * d, py = y + Math.sin(a) * r * d;
      g.append(svg('ellipse', { cx: px, cy: py, rx: r * (e.larga ? 0.5 : 0.44), ry: r * (e.larga ? 0.24 : 0.17), transform: `rotate(${(a * 180) / Math.PI} ${px} ${py})`, fill: cor, stroke: 'rgba(0,0,0,.15)', 'stroke-width': 0.4 }));
    } else {
      g.append(svg('circle', { cx: x + Math.cos(a) * r * 0.6, cy: y + Math.sin(a) * r * 0.6, r: r * 0.5, fill: cor, stroke: 'rgba(0,0,0,.12)', 'stroke-width': 0.5 }));
    }
  }
  g.append(svg('circle', { cx: x, cy: y, r: r * (e.larga ? 0.34 : e.fina ? 0.3 : 0.32), fill: e.miolo }));
}

function desenhoCanteiro(semanas, numero) {
  const s = svg('svg', { viewBox: '0 0 320 170', class: 'jardim-desenho', role: 'img', 'aria-label': `Canteiro ${numero}, com ${textoFlores(semanas.length)}` });
  s.append(
    svg('rect', { x: 0, y: 0, width: 320, height: 170, rx: 14, fill: '#eef4f2' }),
    svg('path', { d: 'M0 46 Q80 30 160 40 T320 36 V170 H0 Z', fill: '#d2e5c0' }),
    svg('path', { d: 'M0 96 Q90 84 170 94 T320 90 V170 H0 Z', fill: '#bfdaa9' }),
  );
  const lugares = lugaresDoCanteiro(numero);
  const plantas = semanas.map((w, k) => ({ semana: w, k: numero * 1000 + k, ...lugares[k] }));
  plantas.sort((a, b) => a.y - b.y); // as de trás primeiro
  for (const f of plantas) {
    const g = svg('g', {});
    desenharFlor(g, f.x, f.y, 15 * (0.9 + sorteio(f.k, 3) * 0.2), f.semana, f.k);
    s.append(g);
  }
  return s;
}

function textoCanteiro(numero, semanas, crescendo) {
  return `Canteiro ${numero} · ${textoFlores(semanas.length)}${crescendo ? ', crescendo' : ''}`;
}

// Canteiro recolhido: miniatura com todas as flores. Um toque abre grande; outro recolhe.
function miniCanteiro(numero, flores) {
  const b = el('button', { type: 'button', class: 'mini-canteiro', 'aria-expanded': 'false' },
    desenhoCanteiro(flores, numero),
    el('span', {}, textoCanteiro(numero, flores, false)));
  b.addEventListener('click', () => {
    const aberto = b.classList.toggle('aberto');
    b.setAttribute('aria-expanded', String(aberto));
  });
  return b;
}

// Legenda: uma flor de cada semana que já começou.
function legendaJardim(ate) {
  return el('div', { class: 'legenda-jardim' }, ...FLORES_DA_SEMANA.slice(0, ate).map((e, w) => {
    const s = svg('svg', { viewBox: '0 0 28 30', width: 26, height: 28, 'aria-hidden': 'true' });
    s.append(svg('circle', { cx: 14, cy: 14, r: 14, fill: '#d2e5c0' }));
    const g = svg('g', {});
    desenharFlor(g, 14, 12, 10, w + 1, 7);
    s.append(g);
    return el('span', {}, s, e.tema);
  }));
}

function canteirosDoJardim(porSemana, semanaAtual) {
  const { camas, ultima } = montarCanteiros(porSemana);
  // Durante o piloto, o canteiro que recebeu a flor mais recente fica grande; os outros, recolhidos.
  const crescendo = semanaAtual ? Math.max(0, ultima) : -1;
  const grande = crescendo >= 0
    ? el('div', { class: 'canteiro' }, el('p', { class: 'suave' }, textoCanteiro(crescendo + 1, camas[crescendo], true)), desenhoCanteiro(camas[crescendo], crescendo + 1))
    : null;
  const minis = camas.map((f, b) => (b === crescendo ? null : miniCanteiro(b + 1, f))).filter(Boolean);
  return [
    grande,
    minis.length ? el('div', { class: 'minis' }, ...minis) : null,
    minis.length ? el('p', { class: 'suave dica-mini' }, 'Toque num canteiro para ver grande.') : null,
  ];
}

// ---------- Último dia: todas as flores juntas num canteiro grande ----------
// 19/12, pedido do Vladimir: a partir de 19/12 e depois do piloto, juntar todas as flores
// em um só canteiro. Os canteiros de 18 lugares não comportam as quase 300 flores da turma,
// então o canteiro final é GRANDE, com flores menores, e cada flor das quatro semanas está nele.
// Os canteiros de cada semana continuam guardados logo abaixo, com o mesmo toque que abre.
// CANTEIROS_FINAIS = 2 separa em dois canteiros grandes: semanas 1 e 2, semanas 3 e 4.
const CANTEIROS_FINAIS = 1;
const COLUNAS_GRANDE = 16;
// Lugares guardados no canteiro grande. Com lugares de sobra, as flores que nascem no último
// dia ocupam lugares vazios e nenhuma flor já desenhada muda de lugar. Se a turma passar disso,
// o canteiro ganha fileiras novas.
const LUGARES_GRANDE = { 1: 320, 2: 176 };
// 19/12, Vladimir: juntar já hoje; daqui em diante o canteiro só recebe as flores novas.
const JUNTAR_DESDE = '2026-12-19';

function juntarCanteiros(m) {
  return !!m && (m.fase === 'fim' || (m.fase === 'durante' && hoje() >= JUNTAR_DESDE));
}

function desenhoCanteiroGrande(semanas, numero, rotulo) {
  const n = semanas.length;
  const capacidade = Math.max(LUGARES_GRANDE[CANTEIROS_FINAIS] || 320, Math.ceil(n / COLUNAS_GRANDE) * COLUNAS_GRANDE);
  const filas = capacidade / COLUNAS_GRANDE;
  const passoX = 300 / COLUNAS_GRANDE, passoY = 16, topo = 58;
  const altura = topo + filas * passoY + 22;
  const s = svg('svg', { viewBox: `0 0 320 ${altura}`, class: 'jardim-desenho grande', role: 'img', 'aria-label': `${rotulo}, com ${textoFlores(n)}` });
  s.append(
    svg('rect', { x: 0, y: 0, width: 320, height: altura, rx: 14, fill: '#eef4f2' }),
    svg('path', { d: `M0 34 Q80 20 160 30 T320 26 V${altura} H0 Z`, fill: '#d2e5c0' }),
    svg('path', { d: `M0 ${topo + filas * passoY * 0.45} Q90 ${topo + filas * passoY * 0.4} 170 ${topo + filas * passoY * 0.46} T320 ${topo + filas * passoY * 0.43} V${altura} H0 Z`, fill: '#bfdaa9' }),
  );
  // Ordem fixa dos lugares: a flor k fica sempre no mesmo lugar, e as semanas se misturam.
  const ordem = Array.from({ length: capacidade }, (_, k) => k).sort((a, b) => sorteio(a + numero * 700, 11) - sorteio(b + numero * 700, 11));
  const plantas = semanas.map((w, k) => {
    const c = ordem[k], col = c % COLUNAS_GRANDE, fila = Math.floor(c / COLUNAS_GRANDE);
    return {
      semana: w, k: numero * 5000 + k,
      x: 14 + col * passoX + (fila % 2) * (passoX / 2) + (sorteio(c, 12) - 0.5) * 7,
      y: topo + fila * passoY + (sorteio(c, 13) - 0.5) * 6,
    };
  });
  plantas.sort((a, b) => a.y - b.y); // as de trás primeiro
  for (const f of plantas) {
    const g = svg('g', {});
    desenharFlor(g, f.x, f.y, 8.2 * (0.9 + sorteio(f.k, 3) * 0.2), f.semana, f.k);
    s.append(g);
  }
  return s;
}

// porSemana = [flores da semana 1, 2, 3, 4] -> lista de semanas, na ordem em que nasceram.
function floresEmOrdem(porSemana, de, ate) {
  const lista = [];
  porSemana.forEach((qtd, i) => { if (i >= de && i < ate) for (let j = 0; j < (qtd || 0); j++) lista.push(i + 1); });
  return lista;
}

function jardimJunto(porSemana, crescendo) {
  const partes = CANTEIROS_FINAIS === 2
    ? [{ rotulo: 'Canteiro das semanas 1 e 2', de: 0, ate: 2 }, { rotulo: 'Canteiro das semanas 3 e 4', de: 2, ate: 4 }]
    : [{ rotulo: 'O canteiro de toda a turma', de: 0, ate: 4 }];
  const grandes = partes.map((p, i) => {
    const flores = floresEmOrdem(porSemana, p.de, p.ate);
    const vivo = crescendo && i === partes.length - 1;
    return el('div', { class: 'canteiro' },
      el('p', { class: 'suave' }, `${p.rotulo} · ${textoFlores(flores.length)}${vivo ? ', crescendo' : ''}`),
      desenhoCanteiroGrande(flores, i + 1, p.rotulo));
  });
  const { camas } = montarCanteiros(porSemana);
  const minis = camas.map((f, b) => miniCanteiro(b + 1, f));
  const guardados = el('details', { class: 'canteiros-guardados' },
    el('summary', {}, 'Ver os canteiros de cada semana'),
    el('div', { class: 'minis' }, ...minis),
    el('p', { class: 'suave dica-mini' }, 'Toque num canteiro para ver grande.'));
  return [...grandes, guardados];
}

let marcoDaVez = null;

function conteudoJardim(m, semInternet) {
  const explica = el('p', { class: 'suave' }, 'Cada pessoa que marca ao menos uma prática no dia planta uma flor, e toda flor é contada e desenhada. A cada semana, as flores do tema da semana enchem um canteiro de cada vez, e cada canteiro guarda espaço para as flores das outras semanas, até ficar cheio e colorido. Nenhuma flor se apaga. Ninguém aparece pelo nome e ninguém vê quem praticou.');
  if (!m) {
    return el('section', { class: 'cartao jardim' },
      el('h2', {}, 'O jardim da turma'),
      el('p', {}, 'Para ver o jardim, abra o app com internet.'),
      explica);
  }
  const aviso = semInternet ? el('p', { class: 'suave' }, 'Sem internet agora: este é o jardim da última vez que o app conseguiu ver.') : null;
  const porSemana = (m.por_semana || []).slice(0, 4);
  if (m.fase === 'fim') {
    return el('section', { class: 'cartao jardim' },
      el('p', { class: 'pilar' }, 'Piloto de 23/11 a 20/12'),
      el('h2', {}, `Em quatro semanas, a turma plantou ${textoFlores(m.flores_total)}`),
      el('p', {}, CANTEIROS_FINAIS === 2 ? 'Todas as flores das quatro semanas, juntas em dois canteiros.' : 'Todas as flores das quatro semanas, juntas num só canteiro.'),
      legendaJardim(4),
      ...jardimJunto(porSemana, false),
      el('p', {}, 'Cada flor é um dia em que alguém parou para cuidar de si e de quem ama. Obrigado por cuidar deste jardim.'),
      el('p', { class: 'frase' }, 'Que todos os seres sejam felizes.'),
      aviso);
  }
  if (porSemana.length < m.semana) porSemana[m.semana - 1] = m.flores_semana;
  const minha = praticou(registroDe(hoje()));
  // O marco é celebrado na primeira abertura depois de alcançado (e continua na tela até sair dela).
  if (m.marco && m.marco > ler('marcoVisto', 0)) { marcoDaVez = m.marco; gravar('marcoVisto', m.marco); }
  const celebrar = m.marco && m.marco === marcoDaVez;
  const proxima = FLORES_DA_SEMANA[m.semana];
  const junto = juntarCanteiros(m);
  return el('section', { class: 'cartao jardim' },
    el('p', { class: 'pilar' }, junto && hoje() >= FIM_PILOTO ? 'Último dia do piloto' : `Semana ${m.semana} de 4 · ${FLORES_DA_SEMANA[m.semana - 1].tema}`),
    el('h2', {}, m.flores_total ? `O jardim da turma já tem ${textoFlores(m.flores_total)}` : 'O jardim da turma está começando'),
    celebrar ? el('p', { class: 'marco' }, `🎉 A turma passou de ${m.marco} flores desde 23/11!`) : null,
    el('p', { class: 'resultado' }, m.hoje ? `Hoje, ${m.hoje} pessoas da turma já praticaram.` : 'O dia está começando no jardim.'),
    el('p', {}, minha ? 'A sua flor de hoje já está no jardim. 🌸' : 'Quando você marca uma prática, a sua flor entra no jardim.'),
    junto ? el('p', {}, CANTEIROS_FINAIS === 2 ? 'Todas as flores das quatro semanas agora estão juntas em dois canteiros. As flores novas continuam chegando.' : 'Todas as flores das quatro semanas agora estão juntas num só canteiro. As flores novas continuam chegando.') : null,
    legendaJardim(m.semana),
    ...(junto ? jardimJunto(porSemana, true) : canteirosDoJardim(porSemana, m.semana)),
    !junto && proxima ? el('p', { class: 'suave' }, `Na próxima segunda começa a semana ${proxima.de}, e ${proxima.flor} vão nascer nos canteiros.`) : null,
    junto ? null : explica,
    aviso);
}

function telaJardim() {
  marcoDaVez = null;
  const lugar = el('div', {}, conteudoJardim(ler('mural'), false));
  subtela('Jardim da turma', lugar);
  buscarMural().then((m) => {
    if (!lugar.isConnected) return;
    lugar.replaceChildren(conteudoJardim(m || ler('mural'), !m));
  });
}

// ---------- Cuidados ----------

function telaCuidados() {
  titulo.textContent = 'Cuidados';
  mostrar(
    el('nav', { class: 'menu', 'aria-label': 'Ajuda com o app' },
      itemMenu('📲', 'Como pôr o app na tela do celular', '', false, () => telaInstalar()),
    ),
    el('section', { class: 'cartao socorro' },
      el('h2', {}, 'Se precisar de ajuda agora'),
      el('p', {}, el('a', { href: 'tel:188' }, 'CVV, ligue 188'), ': o Centro de Valorização da Vida oferece apoio emocional a quem está passando por um momento difícil. Um voluntário escuta você, sem julgamento e em sigilo, de graça, 24 horas, em todo o Brasil. Também há chat em ', el('a', { href: 'https://cvv.org.br/chat/', rel: 'noopener' }, 'cvv.org.br'), '.'),
      el('p', {}, el('a', { href: 'tel:192' }, 'SAMU, ligue 192'), ': a ambulância do serviço público, para emergência médica, como dor no peito ou falta de ar forte.'),
      el('p', {}, 'Em risco imediato, vá ao pronto-socorro mais próximo.'),
    ),
    el('section', { class: 'cartao' },
      el('h2', {}, 'Antes de começar'),
      el('p', {}, 'O Método Bem Viver é um conjunto de práticas de bem-estar. Ele não substitui tratamento médico nem psicológico. Se você faz algum tratamento, continue com ele e não mude nenhum remédio por conta própria.'),
      el('p', {}, 'Converse com seu médico antes do suspiro fisiológico se você tem doença no coração, pressão alta sem controle ou marca-passo; asma, bronquite, enfisema ou outra doença do pulmão; crises de pânico; ou se está grávida.'),
      el('h3', {}, 'Durante as práticas'),
      el('p', {}, 'A respiração é suave, nunca forçada. Pare e volte a respirar normal se sentir tontura, formigamento, vista escura, falta de ar, aperto no peito ou coração disparado.'),
      el('p', {}, 'O suspiro fisiológico pode ser feito sentado, em pé ou caminhando, num lugar seguro. Nunca dirigindo, na água ou num lugar alto. Se sentir tontura de pé, sente-se.'),
      el('h3', {}, 'Movimento'),
      el('p', {}, 'O minuto de passo rápido é num ritmo firme e confortável: a respiração acelera, mas dá para falar e sorrir. Se você tem doença no coração, marca-passo, pressão alta sem controle ou sente dor ou falta de ar ao esforço, converse com seu médico antes de acelerar o passo. Pare se sentir dor no peito, tontura ou falta de ar forte.'),
      el('h3', {}, 'Sentimentos que podem aparecer'),
      el('p', {}, 'Às vezes, ficar em silêncio ou pensar em pessoas queridas traz tristeza, saudade ou lembranças difíceis. Isso é comum e costuma passar. Se pesar, diminua, pule uma prática ou pare, e conte no domingo.'),
      el('p', {}, 'Se você está de luto, ou sem alguém por perto, o gesto de carinho do dia pode doer. Vale escrever a mensagem sem enviar, ou conversar com um vizinho ou atendente. E se você dorme mal há semanas, procure tratamento: existe terapia específica para insônia.'),
    ),
  );
}

// ---------- Navegação ----------

const TELAS = { hoje: telaHoje, domingo: telaDomingo, cuidados: telaCuidados };

function irPara(aba) {
  abas.hidden = false;
  abas.querySelectorAll('button').forEach((b) => {
    if (b.dataset.aba === aba) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  gravar('aba', aba);
  TELAS[aba]();
}

abas.addEventListener('click', (ev) => {
  const b = ev.target.closest('button[data-aba]');
  if (b) irPara(b.dataset.aba);
});

// ---------- Instalado no celular e atualizações (o mesmo modelo do Leveza de Viver) ----------
// A versão nova chega em segundo plano e só entra quando a pessoa toca em "Atualizar".
// Nunca no meio de um áudio ou de um suspiro guiado, porque atualizar recarrega a tela.

var registroSW = null; // var: pode ser lido antes desta linha rodar

function mostrarAvisoAtualizar() {
  if (!registroSW || !registroSW.waiting || !navigator.serviceWorker.controller) return;
  if (motivosTelaAcesa.size) return; // praticando: o aviso espera terminar
  const aviso = document.getElementById('aviso-atualizar');
  if (!aviso.hidden) return;
  const botao = aviso.querySelector('button');
  botao.disabled = false;
  botao.textContent = 'Atualizar';
  botao.onclick = () => {
    botao.disabled = true;
    botao.textContent = 'Atualizando…';
    if (registroSW.waiting) registroSW.waiting.postMessage({ tipo: 'SKIP_WAITING' });
  };
  aviso.hidden = false;
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/bemviver/sw.js', { scope: '/bemviver/' }).then((reg) => {
    registroSW = reg;
    reg.update().catch(() => {}); // procura versão nova a cada abertura
    mostrarAvisoAtualizar();
    reg.addEventListener('updatefound', () => {
      const novo = reg.installing;
      if (!novo) return;
      novo.addEventListener('statechange', () => {
        if (novo.state === 'installed') mostrarAvisoAtualizar();
      });
    });
    // O app instalado pode ficar dias aberto em segundo plano: ao voltar, procura de novo.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') reg.update().catch(() => {});
    });
  }).catch(() => {}); // sem service worker o app segue normal, só que precisa de internet

  let recarregando = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // Na primeira instalação não há o que recarregar; na atualização, recarrega uma vez.
    if (recarregando || !document.getElementById('aviso-atualizar').querySelector('button').disabled) return;
    recarregando = true;
    location.reload();
  });
}

if (!ler('id')) telaEntrar();
else {
  guardarDeVez();
  irPara(new Date().getDay() === 0 && !antesDoInicio() ? 'domingo' : 'hoje');
  esvaziarFila();
}
