// Общие функции: язык интерфейса и запросы к Apps Script.
(function () {
  const STORAGE_KEY = 'wob_lang';

  function detectLang() {
    const fromUrl = new URLSearchParams(location.search).get('lang');
    if (fromUrl && I18N[fromUrl]) return fromUrl;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && I18N[saved]) return saved;
    } catch (e) { /* localStorage недоступен */ }
    const prefs = navigator.languages || [navigator.language || ''];
    for (const p of prefs) {
      const code = String(p).toLowerCase().slice(0, 2);
      if (code === 'kk' || code === 'kz') return 'kk';
      if (code === 'en') return 'en';
      if (code === 'ru') return 'ru';
    }
    return (window.APP_CONFIG && APP_CONFIG.DEFAULT_LANG) || 'ru';
  }

  const LANG_NAMES = { en: 'English', kk: 'Қазақша', ru: 'Русский' };
  let current = detectLang();
  const listeners = [];

  function t(key) {
    const dict = I18N[current];
    return dict[key] !== undefined ? dict[key] : I18N.ru[key];
  }

  function apply() {
    const dict = I18N[current];
    document.documentElement.lang = dict.htmlLang;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const v = t(el.dataset.i18n);
      if (typeof v === 'string') el.textContent = v;
    });
    document.querySelectorAll('a[data-lang-link]').forEach((a) => {
      const url = new URL(a.getAttribute('href'), location.href);
      url.searchParams.set('lang', current);
      a.href = url.pathname.split('/').pop() + url.search;
    });
    const titleKey = document.body.dataset.titleKey || 'title';
    document.title = t(titleKey);
    renderSwitcher();
    listeners.forEach((fn) => fn(current));
  }

  function renderSwitcher() {
    const nav = document.querySelector('.langs');
    if (!nav) return;
    nav.innerHTML = '';
    Object.keys(LANGS).forEach((code) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = `<img src="img/flags/${code}.svg" alt="${LANGS[code]}">`;
      b.title = LANG_NAMES[code];
      b.className = code === current ? 'active' : '';
      b.setAttribute('aria-pressed', code === current);
      b.addEventListener('click', () => setLang(code));
      nav.appendChild(b);
    });
  }

  function setLang(code) {
    if (!I18N[code]) return;
    current = code;
    try { localStorage.setItem(STORAGE_KEY, code); } catch (e) { /* ignore */ }
    const url = new URL(location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang', code);
      history.replaceState(null, '', url);
    }
    apply();
  }

  // Запрос к Apps Script. Тело отправляется как text/plain, чтобы браузер
  // не делал preflight-запрос, который Apps Script не поддерживает.
  async function api(payload) {
    const url = window.APP_CONFIG && APP_CONFIG.APPS_SCRIPT_URL;
    if (!url) throw new Error('APPS_SCRIPT_URL is not configured in js/config.js');
    const res = await fetch(url, {
      method: 'POST',
      body: JSON.stringify(payload),
      redirect: 'follow'
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!data.ok) {
      const err = new Error(data.error || 'Request failed');
      err.code = data.error;
      throw err;
    }
    return data;
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  // ---------- Дневная и ночная тема ----------
  const themeListeners = [];
  function isDark() { return document.documentElement.dataset.theme === 'dark'; }
  function setTheme(t) {
    const root = document.documentElement;
    root.classList.add('theme-anim');
    root.dataset.theme = t;
    try { localStorage.setItem('wob_theme', t); } catch (e) { /* ignore */ }
    themeListeners.forEach((fn) => fn(t));
    setTimeout(() => root.classList.remove('theme-anim'), 500);
  }
  document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('theme-toggle');
    if (btn) btn.addEventListener('click', () => setTheme(isDark() ? 'light' : 'dark'));
  });

  window.App = {
    get lang() { return current; },
    t, apply, setLang, api, escapeHtml,
    onLangChange(fn) { listeners.push(fn); },
    onThemeChange(fn) { themeListeners.push(fn); },
    isDark
  };
})();
