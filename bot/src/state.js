// Состояние теста целиком хранится в callback_data кнопок (до 64 байт),
// поэтому бот не теряет прогресс при перезапуске или «засыпании» сервера.
// Формат: <язык><режим><8 оценок шкалы><32 ответа теста>, всего 42 символа.
// Оценка шкалы: 0 — нет, 1–9, a = 10. Ответ теста: 0 — нет, 1–5.
const { SPHERES, QUESTION_KEYS } = require('./shared');

const LANG = { r: 'ru', k: 'kk', e: 'en' };
const LANG_CODE = { ru: 'r', kk: 'k', en: 'e' };
const MODE = { s: 'scale', t: 'test', b: 'both' };
const MODE_CODE = { scale: 's', test: 't', both: 'b' };
const Q_COUNT = SPHERES.reduce((n, k) => n + QUESTION_KEYS[k].length, 0);
const LEN = 2 + SPHERES.length + Q_COUNT;

function create(lang, mode) {
  return { lang, mode, self: SPHERES.map(() => 0), answers: new Array(Q_COUNT).fill(0) };
}

function encode(st) {
  return LANG_CODE[st.lang] + MODE_CODE[st.mode] +
    st.self.map((v) => (v === 10 ? 'a' : String(v))).join('') +
    st.answers.join('');
}

function decode(str) {
  if (!str || str.length !== LEN || !LANG[str[0]] || !MODE[str[1]]) return null;
  const self = str.slice(2, 2 + SPHERES.length).split('').map((c) => (c === 'a' ? 10 : Number(c)));
  const answers = str.slice(2 + SPHERES.length).split('').map(Number);
  if (self.some((v) => !(v >= 0 && v <= 10)) || answers.some((v) => !(v >= 0 && v <= 5))) return null;
  return { lang: LANG[str[0]], mode: MODE[str[1]], self, answers };
}

// Список шагов: {kind: 'self', i} или {kind: 'q', sphere, qi, idx}
function steps(mode) {
  const out = [];
  if (mode !== 'test') SPHERES.forEach((k, i) => out.push({ kind: 'self', i, sphere: k }));
  if (mode !== 'scale') {
    let idx = 0;
    SPHERES.forEach((k) => QUESTION_KEYS[k].forEach((r, qi) => out.push({ kind: 'q', sphere: k, qi, idx: idx++ })));
  }
  return out;
}

const filled = (st, s) => (s.kind === 'self' ? st.self[s.i] > 0 : st.answers[s.idx] > 0);

function nextStep(st) {
  const all = steps(st.mode);
  const pos = all.findIndex((s) => !filled(st, s));
  return pos < 0 ? null : { step: all[pos], pos, total: all.length };
}

function apply(st, value) {
  const n = nextStep(st);
  if (!n) return st;
  if (n.step.kind === 'self') {
    if (!(value >= 1 && value <= 10)) return st;
    st.self[n.step.i] = value;
  } else {
    if (!(value >= 1 && value <= 5)) return st;
    st.answers[n.step.idx] = value;
  }
  return st;
}

function undo(st) {
  const all = steps(st.mode);
  const n = nextStep(st);
  const pos = n ? n.pos : all.length;
  if (pos === 0) return false;
  const prev = all[pos - 1];
  if (prev.kind === 'self') st.self[prev.i] = 0; else st.answers[prev.idx] = 0;
  return true;
}

const round1 = (v) => Math.round(v * 10) / 10;

function results(st) {
  const self = st.mode === 'test' ? null : Object.fromEntries(SPHERES.map((k, i) => [k, st.self[i]]));
  let test = null;
  if (st.mode !== 'scale') {
    test = {};
    let idx = 0;
    SPHERES.forEach((k) => {
      const vals = QUESTION_KEYS[k].map((rev) => {
        const v = st.answers[idx++];
        return rev ? 6 - v : v;
      });
      const avg = vals.reduce((s, v) => s + v, 0) / vals.length;
      test[k] = round1(1 + ((avg - 1) * 9) / 4);
    });
  }
  const average = (sc) => round1(SPHERES.reduce((s, k) => s + sc[k], 0) / SPHERES.length);
  return {
    mode: st.mode, lang: st.lang, self, test,
    main: test || self,
    selfAvg: self ? average(self) : null,
    testAvg: test ? average(test) : null
  };
}

module.exports = { create, encode, decode, steps, nextStep, apply, undo, results, LEN };
