// Загружает общие с сайтом файлы (тексты, вопросы, рисование колеса) в Node.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..', '..');
const ctx = { console, Math, Number, String, Object, Array, JSON };
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ['js/i18n.js', 'js/questions.js', 'js/wheel.js']) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
}

module.exports = {
  SPHERES: ctx.SPHERES,
  SPHERE_COLORS: ctx.SPHERE_COLORS,
  I18N: ctx.I18N,
  QUESTION_KEYS: ctx.QUESTION_KEYS,
  Wheel: ctx.Wheel
};
