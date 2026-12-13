// Админка: вход через Google, просмотр результатов, управление администраторами.
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = App.escapeHtml;
  const TOKEN_KEY = 'wob_admin_token';
  const RU = I18N.ru.spheres;
  const LANG_LABEL = { ru: 'RU', kk: 'KZ', en: 'EN' };
  const MODE_LABEL = { scale: 'Шкала', test: 'Тест', both: 'Шкала + тест' };
  const SOURCE_LABEL = { web: 'Сайт', miniapp: 'Mini App', telegram: 'Telegram-бот' };
  const main = (r) => r.test || r.self || {};
  const mainAvg = (r) => (r.testAvg != null ? r.testAvg : r.selfAvg) || 0;
  const ERRORS = {
    auth_invalid: 'Сессия истекла или вход не удался. Войдите ещё раз.',
    not_admin: 'У этого аккаунта нет доступа к админке. Попросите администратора добавить ваш email.',
    bad_email: 'Проверьте адрес email.',
    cannot_remove_owner: 'Владельца нельзя удалить.',
    row_changed: 'Таблица изменилась. Обновите список и попробуйте снова.'
  };

  let token = null;
  let rows = [];
  let filtered = [];
  let selected = null;
  let sort = { key: 'date', dir: -1 };

  function errText(e) { return ERRORS[e.code] || e.message || String(e); }

  function jwtPayload(t) {
    try {
      const b = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(decodeURIComponent(escape(atob(b))));
    } catch (e) { return null; }
  }

  function call(action, extra) {
    return App.api(Object.assign({ action, idToken: token }, extra || {})).catch((e) => {
      if (e.code === 'auth_invalid' || e.code === 'not_admin') logout(errText(e));
      throw e;
    });
  }

  // ---------- Вход ----------
  function initGoogle() {
    const cfg = window.APP_CONFIG || {};
    if (!cfg.GOOGLE_CLIENT_ID || !cfg.APPS_SCRIPT_URL) {
      showLoginError('Админка ещё не настроена: заполните APPS_SCRIPT_URL и GOOGLE_CLIENT_ID в js/config.js (см. README.md).');
      return;
    }
    if (!window.google || !google.accounts) { setTimeout(initGoogle, 200); return; }
    google.accounts.id.initialize({
      client_id: cfg.GOOGLE_CLIENT_ID,
      callback: (resp) => login(resp.credential),
      auto_select: true
    });
    google.accounts.id.renderButton($('g-signin'), { theme: 'outline', size: 'large', text: 'signin_with', locale: 'ru' });
  }

  function showLoginError(msg) {
    $('login-error').textContent = msg || '';
    $('login-error').hidden = !msg;
  }

  async function login(credential) {
    token = credential;
    showLoginError('');
    try {
      const me = await call('admin.me');
      sessionStorage.setItem(TOKEN_KEY, token);
      $('who-email').textContent = me.email;
      $('who').hidden = false;
      $('login').hidden = true;
      $('panel').hidden = false;
      loadResults();
      loadAdmins();
    } catch (e) {
      showLoginError(errText(e));
    }
  }

  function logout(msg) {
    token = null;
    sessionStorage.removeItem(TOKEN_KEY);
    if (window.google && google.accounts) google.accounts.id.disableAutoSelect();
    $('who').hidden = true;
    $('panel').hidden = true;
    $('login').hidden = false;
    showLoginError(msg);
  }

  // ---------- Результаты ----------
  async function loadResults() {
    $('tbody').innerHTML = '<tr><td colspan="17">Загрузка…</td></tr>';
    try {
      const data = await call('admin.results');
      rows = data.rows;
      applyFilters();
    } catch (e) {
      $('tbody').innerHTML = `<tr><td colspan="17">${esc(errText(e))}</td></tr>`;
    }
  }

  function applyFilters() {
    const q = $('f-q').value.trim().toLowerCase();
    const lang = $('f-lang').value;
    const mode = $('f-mode').value;
    const source = $('f-source').value;
    const from = $('f-from').value ? new Date($('f-from').value + 'T00:00:00') : null;
    const to = $('f-to').value ? new Date($('f-to').value + 'T23:59:59') : null;
    filtered = rows.filter((r) => {
      if (lang && r.lang !== lang) return false;
      if (mode && r.mode !== mode) return false;
      if (source && (r.source || 'web') !== source) return false;
      if (q && !(r.name.toLowerCase().includes(q) || r.email.toLowerCase().includes(q) || String(r.telegram || '').toLowerCase().includes(q))) return false;
      const d = new Date(r.date);
      if (from && d < from) return false;
      if (to && d > to) return false;
      return true;
    });
    const val = (r) => {
      if (SPHERES.includes(sort.key)) return main(r)[sort.key];
      if (sort.key === 'date') return new Date(r.date).getTime();
      if (sort.key === 'average') return mainAvg(r);
      return r[sort.key];
    };
    filtered.sort((a, b) => {
      const x = val(a), y = val(b);
      return (x > y ? 1 : x < y ? -1 : 0) * sort.dir;
    });
    if (selected && !filtered.includes(selected)) selected = null;
    renderTable();
    renderStats();
    renderWheel();
  }

  function fmtDate(iso) {
    const d = new Date(iso);
    return isNaN(d) ? iso : d.toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' });
  }

  function renderTable() {
    const cols = [['date', 'Дата'], ['source', 'Источник'], ['lang', 'Язык'], ['mode', 'Режим'], ['name', 'Имя'], ['email', 'Email / Telegram'], ['age', 'Возраст']]
      .concat(SPHERES.map((k) => [k, RU[k].name.split(' ')[0]]), [['average', 'Средний']]);
    $('thead').innerHTML = '<tr>' + cols.map(([k, t]) =>
      `<th data-k="${k}" class="${['date', 'source', 'lang', 'mode', 'name', 'email'].includes(k) ? '' : 'num'}">${esc(t)}${sort.key === k ? (sort.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('') + '</tr>';
    if (!filtered.length) {
      $('tbody').innerHTML = '<tr><td colspan="17">Нет результатов</td></tr>';
      return;
    }
    $('tbody').innerHTML = filtered.map((r, i) => `
      <tr data-i="${i}" class="${r === selected ? 'selected' : ''}">
        <td>${esc(fmtDate(r.date))}</td><td>${esc(SOURCE_LABEL[r.source] || 'Сайт')}</td><td>${esc(LANG_LABEL[r.lang] || r.lang)}</td><td>${esc(MODE_LABEL[r.mode] || r.mode)}</td>
        <td>${esc(r.name)}</td><td>${esc([r.email, r.telegram].filter(Boolean).join(' · '))}</td><td class="num">${esc(r.age)}</td>
        ${SPHERES.map((k) => `<td class="num">${cellPair(r.self && r.self[k], r.test && r.test[k])}</td>`).join('')}
        <td class="num"><b>${cellPair(r.selfAvg, r.testAvg)}</b></td>
      </tr>`).join('');
  }

  // Для режима «шкала + тест»: «оценка → тест»
  function cellPair(a, b) {
    const f = (v) => (v == null ? '' : Wheel.formatNum(v));
    if (a != null && b != null) return `${f(a)} → ${f(b)}`;
    return f(a != null ? a : b);
  }

  function averages(list, field) {
    const rowsWith = list.filter((r) => r[field]);
    if (!rowsWith.length) return null;
    const out = {};
    SPHERES.forEach((k) => {
      out[k] = Math.round(rowsWith.reduce((s, r) => s + r[field][k], 0) / rowsWith.length * 10) / 10;
    });
    return out;
  }

  function renderStats() {
    const n = filtered.length;
    const avg = n ? filtered.reduce((s, r) => s + mainAvg(r), 0) / n : 0;
    const byLang = { ru: 0, kk: 0, en: 0 };
    const byMode = { scale: 0, test: 0, both: 0 };
    filtered.forEach((r) => { byLang[r.lang] = (byLang[r.lang] || 0) + 1; byMode[r.mode] = (byMode[r.mode] || 0) + 1; });
    const withEmail = filtered.filter((r) => r.email).length;
    const week = filtered.filter((r) => Date.now() - new Date(r.date) < 7 * 864e5).length;
    const stat = (label, value) => `<div class="stat"><span>${label}</span><strong>${value}</strong></div>`;
    $('stats').innerHTML =
      stat('Прохождений', n) +
      stat('Средний балл', n ? avg.toFixed(1) : '—') +
      stat('За 7 дней', week) +
      stat('С email', withEmail) +
      stat('RU / KZ / EN', `${byLang.ru} / ${byLang.kk} / ${byLang.en}`) +
      stat('Шкала / тест / оба', `${byMode.scale} / ${byMode.test} / ${byMode.both}`) +
      stat('Сайт / Mini App / бот', ['web', 'miniapp', 'telegram'].map((k) => filtered.filter((r) => (r.source || 'web') === k).length).join(' / '));
  }

  function renderWheel() {
    const canvas = $('admin-wheel');
    const size = Math.round(canvas.getBoundingClientRect().width) || 400;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr; canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const labels = {};
    SPHERES.forEach((k) => { labels[k] = RU[k].name; });
    let fill, outline;
    if (selected) {
      fill = main(selected);
      outline = selected.mode === 'both' ? selected.self : null;
    } else {
      const t = averages(filtered, 'test');
      const s = averages(filtered, 'self');
      fill = t || s || {};
      outline = t && s ? s : null;
    }
    ctx.clearRect(0, 0, size, size);
    Wheel.drawWheel(ctx, {
      cx: size / 2, cy: size / 2, radius: size * 0.25, keys: SPHERES, scores: fill, labels,
      colors: SPHERE_COLORS, labelSize: Math.max(11, size * 0.032), outline, dark: App.isDark()
    });
    $('wheel-legend').textContent = outline
      ? 'Цветом — результат теста, пунктиром — самооценка по шкале.'
      : '';
    $('wheel-title').textContent = selected
      ? `${selected.name || 'Без имени'} · ${fmtDate(selected.date)}`
      : `Среднее по выборке (${filtered.length})`;
    $('btn-show-avg').hidden = !selected;
    $('btn-delete').hidden = !selected;
  }

  function exportCsv() {
    const head = ['Дата', 'Источник', 'Telegram', 'Язык', 'Режим', 'Имя', 'Email', 'Возраст']
      .concat(SPHERES.map((k) => 'Шкала: ' + RU[k].name), ['Шкала: средний'])
      .concat(SPHERES.map((k) => 'Тест: ' + RU[k].name), ['Тест: средний']);
    const cell = (v) => {
      let s = String(v == null ? '' : v);
      if (/^[=+\-@]/.test(s)) s = "'" + s;
      return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const lines = [head].concat(filtered.map((r) =>
      [fmtDate(r.date), SOURCE_LABEL[r.source] || 'Сайт', r.telegram || '', LANG_LABEL[r.lang] || r.lang, MODE_LABEL[r.mode] || r.mode, r.name, r.email, r.age]
        .concat(SPHERES.map((k) => (r.self ? r.self[k] : '')), [r.selfAvg])
        .concat(SPHERES.map((k) => (r.test ? r.test[k] : '')), [r.testAvg])));
    const csv = '﻿' + lines.map((l) => l.map(cell).join(';')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `wheel-of-balance-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // ---------- Администраторы ----------
  function adminError(msg) {
    $('admin-error').textContent = msg || '';
    $('admin-error').hidden = !msg;
  }

  async function loadAdmins() {
    try {
      const data = await call('admin.admins.list');
      const owners = data.owners.map((e) => `<li><span>${esc(e)}</span><span class="badge">владелец</span></li>`);
      const admins = data.admins
        .filter((a) => !data.owners.map((o) => o.toLowerCase()).includes(a.email))
        .map((a) => `<li><span>${esc(a.email)} <span class="muted">· добавил ${esc(a.addedBy)}</span></span>
          <button class="btn small danger" data-remove="${esc(a.email)}">Удалить</button></li>`);
      $('admins').innerHTML = owners.concat(admins).join('');
    } catch (e) { adminError(errText(e)); }
  }

  $('add-admin').addEventListener('submit', async (e) => {
    e.preventDefault();
    adminError('');
    try {
      await call('admin.admins.add', { email: $('new-admin').value });
      $('new-admin').value = '';
      loadAdmins();
    } catch (err) { adminError(errText(err)); }
  });

  $('admins').addEventListener('click', async (e) => {
    const email = e.target.dataset && e.target.dataset.remove;
    if (!email || !confirm(`Удалить администратора ${email}?`)) return;
    adminError('');
    try {
      await call('admin.admins.remove', { email });
      loadAdmins();
    } catch (err) { adminError(errText(err)); }
  });

  // ---------- События ----------
  ['f-q', 'f-lang', 'f-mode', 'f-source', 'f-from', 'f-to'].forEach((id) => $(id).addEventListener('input', applyFilters));
  $('btn-reload').addEventListener('click', loadResults);
  $('btn-csv').addEventListener('click', exportCsv);
  $('btn-logout').addEventListener('click', () => logout(''));
  $('btn-show-avg').addEventListener('click', () => { selected = null; renderTable(); renderWheel(); });
  $('btn-delete').addEventListener('click', async () => {
    if (!selected || !confirm('Удалить эту запись из таблицы? Отменить будет нельзя.')) return;
    try {
      await call('admin.results.delete', { row: selected.row, date: selected.date });
      selected = null;
      loadResults();
    } catch (e) { alert(errText(e)); }
  });
  $('thead').addEventListener('click', (e) => {
    const th = e.target.closest('th');
    if (!th) return;
    const k = th.dataset.k;
    sort = { key: k, dir: sort.key === k ? -sort.dir : (k === 'date' ? -1 : 1) };
    applyFilters();
  });
  $('tbody').addEventListener('click', (e) => {
    const tr = e.target.closest('tr[data-i]');
    if (!tr) return;
    selected = filtered[Number(tr.dataset.i)];
    renderTable();
    renderWheel();
  });
  window.addEventListener('resize', () => { if (!$('panel').hidden) renderWheel(); });
  App.onThemeChange(() => { if (!$('panel').hidden) renderWheel(); });

  // Восстановить сессию, если токен ещё действует
  const saved = sessionStorage.getItem(TOKEN_KEY);
  const p = saved && jwtPayload(saved);
  if (p && p.exp * 1000 > Date.now() + 60000) login(saved);
  initGoogle();
})();
