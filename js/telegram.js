// Режим Telegram Mini App: сайт открыт из бота (адрес с ?tg=1).
(function () {
  const params = new URLSearchParams(location.search);
  if (params.get('tg') !== '1') return;
  document.documentElement.classList.add('tg');
  window.IS_TELEGRAM = true;
  window.TG_EXTRA = { source: 'miniapp' };

  const s = document.createElement('script');
  s.src = 'https://telegram.org/js/telegram-web-app.js';
  s.onload = init;
  document.head.appendChild(s);

  function init() {
    const wa = window.Telegram && Telegram.WebApp;
    if (!wa) return;
    wa.ready();
    wa.expand();

    // Тема как в Telegram
    const applyTheme = () => { document.documentElement.dataset.theme = wa.colorScheme === 'dark' ? 'dark' : 'light'; };
    applyTheme();
    wa.onEvent('themeChanged', () => { applyTheme(); window.dispatchEvent(new Event('resize')); });
    try { wa.setHeaderColor(wa.colorScheme === 'dark' ? '#0b0e1a' : '#f4f2fb'); } catch (e) { /* старые клиенты */ }

    const user = wa.initDataUnsafe && wa.initDataUnsafe.user;
    if (user) {
      window.TG_EXTRA.telegram = (user.username ? '@' + user.username + ' ' : '') + '(id ' + user.id + ')';
      const nameInput = document.querySelector('input[name=name]');
      if (nameInput && !nameInput.value) nameInput.value = [user.first_name, user.last_name].filter(Boolean).join(' ');
    }

    // Лёгкая вибрация при выборе ответа
    document.addEventListener('change', (e) => {
      if (e.target.matches('input[type=radio], input[type=range]')) {
        try { wa.HapticFeedback.selectionChanged(); } catch (err) { /* нет поддержки */ }
      }
    });
  }
})();
