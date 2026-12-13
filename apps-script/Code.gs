/**
 * Колесо баланса: серверная часть в Google Apps Script.
 * Скрипт привязан к Google Таблице (Расширения → Apps Script) и публикуется
 * как веб-приложение. Подробная инструкция: README.md в репозитории.
 */

// ===== НАСТРОЙКИ =====
// OAuth Client ID для входа в админку (тот же, что в js/config.js на сайте).
const GOOGLE_CLIENT_ID = '617144856492-q3g2ttbu392iajakltb8flsh3nataglj.apps.googleusercontent.com';
// Владельцы: всегда админы, их нельзя удалить из админки.
const OWNER_EMAILS = ['gl9netc@gmail.com'];
// ======================

const RESULTS_SHEET = 'Results';
const ADMINS_SHEET = 'Admins';
const SPHERES = ['health', 'career', 'finance', 'family', 'love', 'friends', 'growth', 'leisure'];
const SPHERE_TITLES = ['Здоровье', 'Карьера', 'Финансы', 'Семья', 'Любовь', 'Друзья', 'Рост', 'Отдых'];
const RESULT_HEADERS = ['Дата', 'Язык', 'Режим', 'Имя', 'Email', 'Возраст']
  .concat(SPHERE_TITLES.map(function (t) { return 'Шкала: ' + t; }), ['Шкала: средний'])
  .concat(SPHERE_TITLES.map(function (t) { return 'Тест: ' + t; }), ['Тест: средний'])
  .concat(['Источник', 'Telegram']);
const SOURCES = { web: 'Сайт', miniapp: 'Mini App', telegram: 'Telegram-бот' };
const LANGS = ['en', 'kk', 'ru'];
const MODES = { scale: 'Шкала', test: 'Тест', both: 'Шкала + тест' };

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = String(body.action || '');
    if (action === 'submit') return json_(submit_(body));
    if (action.indexOf('admin.') === 0) return json_(admin_(action, body));
    return json_({ ok: false, error: 'unknown_action' });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function doGet() {
  return json_({ ok: true, service: 'wheel-of-balance' });
}

// ---------- Приём результата ----------
function submit_(b) {
  if (b.website) return { ok: true }; // бот заполнил скрытое поле: тихо игнорируем
  if (b.consent !== true) return { ok: false, error: 'consent_required' };

  const lang = LANGS.indexOf(b.lang) >= 0 ? b.lang : 'ru';
  const name = clean_(b.name, 100);
  const email = clean_(b.email, 150);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'bad_email' };
  let age = '';
  if (b.age !== '' && b.age != null) {
    age = Math.round(Number(b.age));
    if (!(age >= 5 && age <= 120)) return { ok: false, error: 'bad_age' };
  }
  // Старые версии сайта присылали только scores
  let mode = MODES[b.mode] ? b.mode : 'scale';
  let self = b.self || null;
  if (!b.mode && b.scores) self = b.scores;
  const test = b.test || null;
  if (mode !== 'test' && !self) return { ok: false, error: 'no_self_scores' };
  if (mode !== 'scale' && !test) return { ok: false, error: 'no_test_scores' };
  const selfCols = mode === 'test' ? blank_(SPHERES.length + 1) : scoreCols_(self, true);
  const testCols = mode === 'scale' ? blank_(SPHERES.length + 1) : scoreCols_(test, false);

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = sheet_(RESULTS_SHEET, RESULT_HEADERS);
    const source = SOURCES[b.source] || SOURCES.web;
    sh.appendRow([new Date(), lang, MODES[mode], name, email, age].concat(selfCols, testCols, [source, clean_(b.telegram, 120)]));
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}

// ---------- Админка ----------
function admin_(action, b) {
  const email = verifyToken_(b.idToken);
  if (!email) return { ok: false, error: 'auth_invalid' };
  if (!isAdmin_(email)) return { ok: false, error: 'not_admin', email: email };

  switch (action) {
    case 'admin.me':
      return { ok: true, email: email, owner: isOwner_(email) };
    case 'admin.results':
      return { ok: true, rows: readResults_() };
    case 'admin.results.delete':
      return deleteResult_(b.row, b.date);
    case 'admin.admins.list':
      return { ok: true, owners: OWNER_EMAILS, admins: readAdmins_() };
    case 'admin.admins.add':
      return addAdmin_(b.email, email);
    case 'admin.admins.remove':
      return removeAdmin_(b.email);
  }
  return { ok: false, error: 'unknown_action' };
}

function readResults_() {
  const sh = sheet_(RESULTS_SHEET, RESULT_HEADERS);
  const last = sh.getLastRow();
  if (last < 2) return [];
  const values = sh.getRange(2, 1, last - 1, RESULT_HEADERS.length).getValues();
  const sourceByTitle = {};
  Object.keys(SOURCES).forEach(function (k) { sourceByTitle[SOURCES[k]] = k; });
  const modeByTitle = {};
  Object.keys(MODES).forEach(function (k) { modeByTitle[MODES[k]] = k; });
  const n = SPHERES.length;
  const pick = function (r, from) {
    if (r[from] === '' || r[from] == null) return null;
    const sc = {};
    SPHERES.forEach(function (k, j) { sc[k] = Number(r[from + j]) || 0; });
    return sc;
  };
  return values.map(function (r, i) {
    return {
      row: i + 2,
      date: r[0] instanceof Date ? r[0].toISOString() : String(r[0]),
      lang: String(r[1]),
      mode: modeByTitle[r[2]] || 'scale',
      name: unclean_(r[3]),
      email: unclean_(r[4]),
      age: r[5] === '' ? '' : Number(r[5]),
      self: pick(r, 6),
      selfAvg: r[6 + n] === '' ? null : Number(r[6 + n]),
      test: pick(r, 7 + n),
      testAvg: r[7 + 2 * n] === '' ? null : Number(r[7 + 2 * n]),
      source: sourceByTitle[r[8 + 2 * n]] || 'web',
      telegram: unclean_(r[9 + 2 * n])
    };
  });
}

function deleteResult_(row, date) {
  row = Number(row);
  const sh = sheet_(RESULTS_SHEET, RESULT_HEADERS);
  if (!(row >= 2 && row <= sh.getLastRow())) return { ok: false, error: 'bad_row' };
  const cell = sh.getRange(row, 1).getValue();
  const iso = cell instanceof Date ? cell.toISOString() : String(cell);
  if (iso !== date) return { ok: false, error: 'row_changed' }; // таблицу изменили, обновите список
  sh.deleteRow(row);
  return { ok: true };
}

function readAdmins_() {
  const sh = sheet_(ADMINS_SHEET, ['Email', 'Кто добавил', 'Дата']);
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 3).getValues()
    .filter(function (r) { return r[0]; })
    .map(function (r) {
      return { email: String(r[0]).toLowerCase().trim(), addedBy: String(r[1]), date: r[2] instanceof Date ? r[2].toISOString() : String(r[2]) };
    });
}

function addAdmin_(newEmail, by) {
  newEmail = String(newEmail || '').toLowerCase().trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) return { ok: false, error: 'bad_email' };
  if (isAdmin_(newEmail)) return { ok: true };
  sheet_(ADMINS_SHEET, ['Email', 'Кто добавил', 'Дата']).appendRow([newEmail, by, new Date()]);
  return { ok: true };
}

function removeAdmin_(target) {
  target = String(target || '').toLowerCase().trim();
  if (isOwner_(target)) return { ok: false, error: 'cannot_remove_owner' };
  const sh = sheet_(ADMINS_SHEET, ['Email', 'Кто добавил', 'Дата']);
  const last = sh.getLastRow();
  if (last < 2) return { ok: true };
  const emails = sh.getRange(2, 1, last - 1, 1).getValues();
  for (let i = emails.length - 1; i >= 0; i--) {
    if (String(emails[i][0]).toLowerCase().trim() === target) sh.deleteRow(i + 2);
  }
  return { ok: true };
}

function isOwner_(email) {
  return OWNER_EMAILS.map(function (e) { return e.toLowerCase(); }).indexOf(String(email).toLowerCase()) >= 0;
}

function isAdmin_(email) {
  if (isOwner_(email)) return true;
  return readAdmins_().some(function (a) { return a.email === String(email).toLowerCase(); });
}

// Проверка Google ID-токена из кнопки «Войти через Google».
function verifyToken_(token) {
  if (!token || !GOOGLE_CLIENT_ID) return null;
  const cache = CacheService.getScriptCache();
  const key = 'tok_' + Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token)).slice(0, 40);
  const cached = cache.get(key);
  if (cached) return cached;

  const res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token),
    { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) return null;
  const info = JSON.parse(res.getContentText());
  if (info.aud !== GOOGLE_CLIENT_ID) return null;
  if (info.iss !== 'accounts.google.com' && info.iss !== 'https://accounts.google.com') return null;
  if (String(info.email_verified) !== 'true') return null;
  if (Number(info.exp) * 1000 < Date.now()) return null;
  const email = String(info.email).toLowerCase();
  cache.put(key, email, 300);
  return email;
}

// ---------- Вспомогательное ----------
function scoreCols_(sc, integer) {
  const vals = SPHERES.map(function (k) {
    let v = Number(sc && sc[k]);
    v = integer ? Math.round(v) : Math.round(v * 10) / 10;
    if (!(v >= 1 && v <= 10)) throw new Error('bad_score_' + k);
    return v;
  });
  const avg = Math.round(vals.reduce(function (s, v) { return s + v; }, 0) / vals.length * 10) / 10;
  return vals.concat([avg]);
}

function blank_(n) {
  const out = [];
  for (let i = 0; i < n; i++) out.push('');
  return out;
}

function sheet_(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  // Если заголовки устарели: пустой лист обновляем, лист с данными переименовываем и создаём новый
  if (sh && sh.getLastRow() >= 1) {
    const current = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    const isPrefix = current.length < headers.length && current.join('|') === headers.slice(0, current.length).join('|');
    if (isPrefix) {
      // Новые колонки добавились в конец: просто дописываем заголовки, данные не трогаем
      sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    } else if (current.join('|') !== headers.join('|')) {
      if (sh.getLastRow() <= 1) {
        sh.clear();
        sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
        sh.setFrozenRows(1);
      } else {
        sh.setName(name + ' (старый формат ' + Utilities.formatDate(new Date(), 'GMT', 'yyyy-MM-dd HH:mm') + ')');
        sh = null;
      }
    }
  }
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
  return sh;
}

// Защита от формул в ячейках: строки, начинающиеся с = + - @, экранируются апострофом.
function clean_(v, max) {
  let s = String(v == null ? '' : v).replace(/[\u0000-\u001F]/g, ' ').trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function unclean_(v) {
  return String(v == null ? '' : v);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Запустите один раз вручную из редактора, чтобы создать листы и выдать разрешения.
function setup() {
  sheet_(RESULTS_SHEET, RESULT_HEADERS);
  sheet_(ADMINS_SHEET, ['Email', 'Кто добавил', 'Дата']);
  UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo', { muteHttpExceptions: true });
}

// Проверка записи прямо из редактора: выберите testSubmit и нажмите «Выполнить».
// В таблице появится строка «Проверка», а в журнале — ответ скрипта.
function testSubmit() {
  const self = {};
  SPHERES.forEach(function (k) { self[k] = 5; });
  const res = doPost({ postData: { contents: JSON.stringify({
    action: 'submit', mode: 'scale', lang: 'ru', name: 'Проверка', email: '', age: '', self: self, consent: true
  }) } });
  console.log(res.getContent());
}
