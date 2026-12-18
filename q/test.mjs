// Teste simples do quiz: node q/test.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const dir = dirname(fileURLToPath(import.meta.url));
const ctx = vm.createContext({ Intl, URLSearchParams, console });
for (const f of ['i18n.js', 'quiz.js']) vm.runInContext(readFileSync(join(dir, f), 'utf8'), ctx, { filename: f });
const I = ctx.NEXO_QUIZ_I18N, C = ctx.QuizCore;

let ok = 0;
const check = (name, fn) => { fn(); ok++; console.log('ok  ' + name); };

// 1) mesmas chaves nos 3 idiomas
const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) =>
  v && typeof v === 'object' ? keys(v, p + k + '.') : [p + k]).sort();
check('3 idiomas com as mesmas chaves', () => {
  const base = keys(I.T.pt);
  for (const l of ['es', 'en']) assert.deepEqual(keys(I.T[l]), base, 'chaves diferentes em ' + l);
  for (const q of I.QUESTIONS) for (const l of I.LANGS)
    assert.deepEqual(Object.keys(I.T[l].q[q.id].opts), [...q.opts], `opcoes de ${q.id} em ${l}`);
});

// 2) textos proibidos (inclui faixas formatadas e mensagens geradas)
const answers = { first: 'contact', drop: 'before_wa', time: 'reach', now: 'social', goal: 'leads', when: 'asap', budget: 'b2' };
check('nenhum texto contem %, garant, ultimo, only today', () => {
  const vals = (o) => Object.values(o).flatMap((v) => (v && typeof v === 'object' ? vals(v) : [String(v)]));
  for (const l of I.LANGS) {
    const all = [...vals(I.T[l])];
    for (const cur of Object.keys(I.BUDGETS)) all.push(...C.budgetOptions(l, cur).map((o) => o.label), C.buildMessage(l, cur, answers));
    for (const s of all) for (const bad of ['%', 'garant', 'último', 'ultimo', 'only today'])
      assert.ok(!s.toLowerCase().includes(bad), `"${bad}" em [${l}] ${s}`);
  }
});

// 3) URL do WhatsApp gerada e codificada por idioma
check('URL do WhatsApp por idioma', () => {
  const expect = {
    pt: { cur: 'BRL', hello: 'Olá, Nexo! Fiz o quiz.', budget: 'Investimento: R$ 500 a R$ 1.000', rec: 'Sugestão: Landing page' },
    es: { cur: 'USD', hello: '¡Hola, Nexo! Hice el quiz.', budget: 'Inversión: US$ 250 a US$ 500', rec: 'Sugerencia: Landing page' },
    en: { cur: 'USD', hello: 'Hi Nexo! I took the quiz.', budget: 'Budget: $250 to $500', rec: 'Suggestion: Landing page' }
  };
  for (const l of I.LANGS) {
    const e = expect[l];
    const url = C.buildWaUrl(l, e.cur, answers);
    assert.match(url, /^https:\/\/wa\.me\/554588147585\?text=[A-Za-z0-9%\-_.!~*'()]+$/, 'formato ' + l);
    const u = new URL(url);
    const text = u.searchParams.get('text');
    assert.equal(text, C.buildMessage(l, e.cur, answers), 'decodifica igual ' + l);
    assert.equal(encodeURIComponent(text), url.split('?text=')[1], 'codificacao ' + l);
    assert.ok(!/[\s&#?]/.test(url.split('?text=')[1]), 'sem caractere cru ' + l);
    const norm = (s) => s.replace(/ | /g, ' ');
    assert.ok(text.startsWith(e.hello), 'saudacao ' + l);
    assert.ok(norm(text).includes(e.budget), `faixa ${l}: ${text}`);
    assert.ok(text.includes(e.rec), 'recomendacao ' + l);
    assert.ok(text.length < 400, 'mensagem curta ' + l);
  }
  // sem faixa => "prefiro conversar"
  const t = new URL(C.buildWaUrl('pt', 'BRL', { ...answers, budget: undefined })).searchParams.get('text');
  assert.ok(t.includes('Investimento: prefiro conversar'));
  // EUR
  const eur = C.budgetOptions('en', 'EUR').map((o) => o.label).join(' | ');
  assert.ok(eur.includes('€250') && eur.includes('€1,000'), eur);
});

// 4) recomendacao e idioma
check('recomendacao e deteccao de idioma', () => {
  assert.equal(C.recommend({ ...answers, now: 'good_site' }), 'optimize');
  assert.equal(C.recommend(answers), 'landing');
  assert.equal(C.recommend({ first: 'services', drop: 'understand', time: 'repeat', now: 'old_site', goal: 'present' }), 'site');
  assert.equal(C.pickLang('es', ['pt-BR']), 'es');
  assert.equal(C.pickLang('', ['pt-BR', 'en']), 'pt');
  assert.equal(C.pickLang('xx', ['fr-FR', 'es-MX']), 'es');
  assert.equal(C.pickLang('', ['fr-FR']), 'en');
  assert.equal(C.pickCurrency('pt', '', 'pt-BR'), 'BRL');
  assert.equal(C.pickCurrency('es', '', 'es-ES'), 'EUR');
  assert.equal(C.pickCurrency('en', '', 'en-US'), 'USD');
});

console.log(`\n${ok}/4 testes passaram`);
