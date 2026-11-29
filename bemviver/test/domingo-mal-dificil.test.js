// 29/11: "fez mal" e "ficou difícil" viraram duas perguntas no domingo.
// Testa a migração (banco do piloto já tem respostas no formato antigo), o envio pelo app
// novo, o envio por um app antigo ainda em cache, e como o painel mostra cada caso.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import worker from '../src/worker.js';

// D1 mínimo por cima do SQLite do Node.
function d1(sqlite) {
  const prep = (sql) => {
    const st = { sql, args: [] };
    st.bind = (...a) => { st.args = a; return st; };
    st.run = async () => { sqlite.prepare(sql).run(...st.args); return { success: true }; };
    st.first = async () => sqlite.prepare(sql).get(...st.args) ?? null;
    st.all = async () => ({ results: sqlite.prepare(sql).all(...st.args) });
    return st;
  };
  return {
    prepare: prep,
    batch: async (sts) => Promise.all(sts.map((s) => (/^\s*(SELECT|WITH)/i.test(s.sql) ? s.all() : s.run()))),
  };
}

const ANTIGA = 'a'.repeat(32), NOVA = 'b'.repeat(32), CACHE = 'c'.repeat(32);
const sqlite = new DatabaseSync(':memory:');
// Tabela como está hoje no banco do piloto (sem as colunas novas), com uma resposta antiga.
sqlite.exec(`CREATE TABLE dia_semanas (participante TEXT NOT NULL, domingo TEXT NOT NULL, nota INTEGER, dias_paz INTEGER,
  encontro INTEGER NOT NULL DEFAULT 0, encontro_com TEXT, efeito_ruim INTEGER NOT NULL DEFAULT 0, efeito_texto TEXT,
  duvida TEXT, livre TEXT, atualizado_em TEXT NOT NULL, PRIMARY KEY (participante, domingo))`);
sqlite.exec(`CREATE TABLE dia_participantes (id TEXT PRIMARY KEY, nome TEXT NOT NULL, whatsapp TEXT NOT NULL,
  nota_inicial INTEGER, dias_paz_inicial INTEGER, criado_em TEXT NOT NULL)`);
for (const [id, nome] of [[ANTIGA, 'Ana Antiga'], [NOVA, 'Bia Nova'], [CACHE, 'Cida Cache']]) {
  sqlite.prepare('INSERT INTO dia_participantes VALUES (?, ?, ?, 7, 3, ?)').run(id, nome, '21999990000', '2026-11-22T10:00:00Z');
}
sqlite.prepare(`INSERT INTO dia_semanas (participante, domingo, nota, dias_paz, efeito_ruim, efeito_texto, atualizado_em)
  VALUES (?, '2026-11-29', 6, 4, 1, 'texto antigo', '2026-11-29T15:00:00Z')`).run(ANTIGA);

const env = { DB: d1(sqlite), ADMIN_KEY: 'k' };
const post = (corpo) => worker.fetch(new Request('https://x/bemviver/api/semana', { method: 'POST', body: JSON.stringify(corpo) }), env);
const get = (q) => worker.fetch(new Request(`https://x/bemviver/painel?chave=k${q}`), env).then((r) => r.text());

test('fluxo completo: resposta antiga preservada, novas separadas', async () => {
  // App novo: não fez mal, ficou difícil.
  let r = await post({ id: NOVA, domingo: '2026-11-29', nota: 8, dias_paz: 5, efeito_ruim: false, efeito_texto: '', dificil: true, dificil_texto: 'manter o gesto de carinho' });
  assert.equal(r.status, 200);
  // App antigo ainda em cache: só manda efeito_ruim.
  r = await post({ id: CACHE, domingo: '2026-11-29', nota: 5, dias_paz: 2, efeito_ruim: true, efeito_texto: 'cache' });
  assert.equal(r.status, 200);

  const linhas = Object.fromEntries(sqlite.prepare('SELECT * FROM dia_semanas').all().map((x) => [x.participante, x]));
  assert.equal(linhas[ANTIGA].dificil, null); // migração não reinterpreta
  assert.equal(linhas[ANTIGA].efeito_ruim, 1);
  assert.equal(linhas[NOVA].dificil, 1);
  assert.equal(linhas[NOVA].efeito_ruim, 0);
  assert.equal(linhas[CACHE].dificil, null);

  const html = await get('');
  assert.match(html, /Ana Antiga<\/b>[^<]*<i>\[pergunta antiga: fez mal ou ficou difícil\]<\/i>: texto antigo/);
  assert.match(html, /<h2>Alguma prática ficou difícil<\/h2><ul><li><b>Bia Nova<\/b> \(2026-11-29\): manter o gesto de carinho/);
  assert.doesNotMatch(html.split('<h2>Alguma prática fez mal</h2>')[1].split('<h2>')[0], /Bia Nova/);

  const csv = await get('&formato=csv');
  assert.match(csv, /fez_mal_2026-11-29";"fez_mal_texto_2026-11-29";"ficou_dificil_2026-11-29";"ficou_dificil_texto_2026-11-29"/);
  assert.match(csv, /"sim \(pergunta antiga: fez mal ou ficou difícil\)";"texto antigo";"";""/);
  assert.match(csv, /"";"";"sim";"manter o gesto de carinho"/);

  const ficha = await get(`&p=${NOVA}`);
  assert.match(ficha, /alguma prática ficou difícil:<\/b> manter o gesto de carinho/);
  const fichaAntiga = await get(`&p=${ANTIGA}`);
  assert.match(fichaAntiga, /fez mal ou ficou difícil \(pergunta antiga\):<\/b> texto antigo/);

  // Ao responder de novo pelo app novo, a resposta antiga passa ao formato novo.
  await post({ id: ANTIGA, domingo: '2026-11-29', nota: 6, dias_paz: 4, efeito_ruim: false, efeito_texto: '', dificil: true, dificil_texto: 'x' });
  const a = sqlite.prepare('SELECT * FROM dia_semanas WHERE participante = ?').get(ANTIGA);
  assert.equal(a.dificil, 1);
  assert.equal(a.efeito_ruim, 0);
});
