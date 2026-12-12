// Логика страницы теста.
(function () {
  const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
  const scores = {};
  SPHERES.forEach((k) => { scores[k] = 5; });
  let result = null; // { scores, average, name, date, lang }

  const $ = (id) => document.getElementById(id);
  const screens = ['intro', 'form', 'result'];

  function show(name) {
    screens.forEach((s) => { $('screen-' + s).hidden = s !== name; });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    redraw();
  }

  function labels() {
    const out = {};
    SPHERES.forEach((k) => { out[k] = App.t('spheres')[k].name; });
    return out;
  }

  // Canvas с учётом плотности пикселей
  function prepCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const size = Math.round(rect.width || canvas.width);
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    return { ctx, size };
  }

  function drawOn(canvas, sc, opts) {
    if (!canvas || canvas.offsetParent === null) return;
    const { ctx, size } = prepCanvas(canvas);
    const radius = size * (opts && opts.noLabels ? 0.46 : 0.28);
    Wheel.drawWheel(ctx, {
      cx: size / 2, cy: size / 2, radius,
      keys: SPHERES, scores: sc,
      labels: opts && opts.noLabels ? Object.fromEntries(SPHERES.map((k) => [k, ''])) : labels(),
      colors: SPHERE_COLORS, font: FONT,
      labelSize: Math.max(11, size * 0.032),
      showValues: !(opts && opts.noLabels)
    });
  }

  function redraw() {
    drawOn($('intro-wheel'), { health: 8, career: 6, finance: 5, family: 9, love: 7, friends: 6, growth: 8, leisure: 4 }, { noLabels: true });
    drawOn($('live-wheel'), scores);
    if (result) drawOn($('result-wheel'), result.scores);
  }

  // ---------- Ползунки ----------
  function renderSliders() {
    const box = $('sliders');
    box.innerHTML = '';
    SPHERES.forEach((k) => {
      const s = App.t('spheres')[k];
      const row = document.createElement('div');
      row.className = 'slider-row';
      row.style.setProperty('--c', SPHERE_COLORS[k]);
      row.innerHTML = `
        <div class="slider-head">
          <label for="s-${k}"><span class="dot"></span>${App.escapeHtml(s.name)}</label>
          <output id="o-${k}">${scores[k]}</output>
        </div>
        <p class="hint">${App.escapeHtml(s.hint)}</p>
        <input type="range" id="s-${k}" min="1" max="10" step="1" value="${scores[k]}">`;
      const input = row.querySelector('input');
      const paint = () => {
        input.style.setProperty('--p', ((input.value - 1) / 9) * 100 + '%');
      };
      paint();
      input.addEventListener('input', () => {
        scores[k] = Number(input.value);
        row.querySelector('output').textContent = input.value;
        paint();
        drawOn($('live-wheel'), scores);
      });
      box.appendChild(row);
    });
  }

  function renderIntro() {
    const ul = $('intro-points');
    ul.innerHTML = App.t('introPoints').map((p) => `<li>${App.escapeHtml(p)}</li>`).join('');
  }

  // ---------- Отправка ----------
  function showError(msg) {
    const el = $('form-error');
    el.textContent = msg;
    el.hidden = !msg;
  }

  function lowest(sc) {
    const sorted = SPHERES.slice().sort((a, b) => sc[a] - sc[b]);
    const max = Math.max(...SPHERES.map((k) => sc[k]));
    const min = sc[sorted[0]];
    if (max - min <= 1) return [];
    return sorted.slice(0, 3);
  }

  $('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const name = f.name.value.trim();
    const email = f.email.value.trim();
    const ageRaw = f.age.value.trim();
    showError('');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showError(App.t('emailInvalid'));
    if (ageRaw && !(Number(ageRaw) >= 5 && Number(ageRaw) <= 120)) return showError(App.t('ageInvalid'));
    if (!f.consent.checked) return showError(App.t('consentRequired'));

    const sc = Object.assign({}, scores);
    const average = Math.round((SPHERES.reduce((s, k) => s + sc[k], 0) / SPHERES.length) * 10) / 10;
    result = { scores: sc, average, name, date: new Date(), lang: App.lang };
    renderResult();
    show('result');

    setStatus('saving', '');
    App.api({
      action: 'submit',
      lang: App.lang,
      name, email,
      age: ageRaw ? Number(ageRaw) : '',
      scores: sc,
      consent: true,
      website: f.website.value // ловушка для ботов
    }).then(() => setStatus('saved', 'ok')).catch((err) => {
      console.error(err);
      setStatus('saveError', 'warn');
    });
  });

  let statusKey = null;
  function setStatus(key, cls) {
    statusKey = key;
    const el = $('save-status');
    el.className = 'status ' + (cls || '');
    el.textContent = key ? App.t(key) : '';
  }

  // ---------- Результат ----------
  function renderResult() {
    if (!result) return;
    const sp = App.t('spheres');
    $('avg-value').textContent = Wheel.formatNum(result.average);
    $('score-list').innerHTML = SPHERES.map((k) => `
      <li style="--c:${SPHERE_COLORS[k]}">
        <span class="dot"></span><span class="nm">${App.escapeHtml(sp[k].name)}</span>
        <span class="bar"><i style="width:${result.scores[k] * 10}%"></i></span>
        <b>${result.scores[k]}</b>
      </li>`).join('');

    const low = lowest(result.scores);
    const tips = App.t('tips');
    if (low.length) {
      $('tips-title').textContent = App.t('tipsTitle');
      $('tips-intro').textContent = App.t('tipsIntro');
      $('tips').innerHTML = low.map((k) => `
        <div class="tip" style="--c:${SPHERE_COLORS[k]}">
          <h3><span class="dot"></span>${App.escapeHtml(sp[k].name)} · ${result.scores[k]}/10</h3>
          <ul>${tips[k].map((x) => `<li>${App.escapeHtml(x)}</li>`).join('')}</ul>
        </div>`).join('');
    } else {
      $('tips-title').textContent = App.t('balancedTitle');
      $('tips-intro').textContent = App.t('balancedText');
      $('tips').innerHTML = '';
    }
    redraw();
  }

  // ---------- Картинка и PDF ----------
  function buildReportCanvas() {
    const W = 1240, P = 80;
    const c = document.createElement('canvas');
    c.width = W; c.height = 1754; // пропорции A4
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, c.height);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    let y = P + 20;
    ctx.fillStyle = '#1f2d36';
    ctx.font = `700 52px ${FONT}`;
    ctx.fillText(App.t('resultTitle'), P, y);
    y += 46;
    ctx.font = `28px ${FONT}`;
    ctx.fillStyle = '#5b6b75';
    const dateStr = result.date.toLocaleDateString(I18N[result.lang].htmlLang === 'kk' ? 'kk-KZ' : I18N[result.lang].htmlLang);
    ctx.fillText([result.name, dateStr].filter(Boolean).join(' · '), P, y);

    // Колесо
    const wheelTop = y + 30;
    const wheelSize = 760;
    Wheel.drawWheel(ctx, {
      cx: W / 2, cy: wheelTop + wheelSize / 2, radius: 250,
      keys: SPHERES, scores: result.scores, labels: labels(),
      colors: SPHERE_COLORS, font: FONT, labelSize: 26
    });
    y = wheelTop + wheelSize + 10;

    // Средний балл и оценки
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1f2d36';
    ctx.font = `700 34px ${FONT}`;
    ctx.fillText(`${App.t('average')}: ${Wheel.formatNum(result.average)} / 10`, P, y);
    y += 50;
    const sp = App.t('spheres');
    const colW = (W - P * 2) / 2;
    ctx.font = `26px ${FONT}`;
    SPHERES.forEach((k, i) => {
      const x = P + (i % 2) * colW;
      const yy = y + Math.floor(i / 2) * 42;
      ctx.fillStyle = SPHERE_COLORS[k];
      ctx.beginPath(); ctx.arc(x + 10, yy - 9, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1f2d36';
      ctx.fillText(`${sp[k].name}: ${result.scores[k]}`, x + 30, yy);
    });
    y += 4 * 42 + 30;

    // Рекомендации
    const low = lowest(result.scores);
    ctx.font = `700 32px ${FONT}`;
    ctx.fillText(low.length ? App.t('tipsTitle') : App.t('balancedTitle'), P, y);
    y += 44;
    const tips = App.t('tips');
    const maxW = W - P * 2 - 30;
    if (!low.length) {
      ctx.font = `24px ${FONT}`;
      Wheel.wrapLines(ctx, App.t('balancedText'), maxW).forEach((ln) => { ctx.fillText(ln, P, y); y += 32; });
    }
    low.forEach((k) => {
      if (y > c.height - 120) return;
      ctx.font = `700 26px ${FONT}`;
      ctx.fillStyle = SPHERE_COLORS[k];
      ctx.fillText(`${sp[k].name} · ${result.scores[k]}/10`, P, y);
      y += 36;
      ctx.font = `23px ${FONT}`;
      ctx.fillStyle = '#33434d';
      tips[k].forEach((tip) => {
        const lines = Wheel.wrapLines(ctx, tip, maxW);
        lines.forEach((ln, j) => {
          ctx.fillText((j === 0 ? '• ' : '  ') + ln, P + 10, y);
          y += 30;
        });
      });
      y += 14;
    });

    // Подвал
    ctx.font = `22px ${FONT}`;
    ctx.fillStyle = '#9aa7af';
    ctx.textAlign = 'center';
    ctx.fillText(App.t('footer') + ' · ' + location.host, W / 2, c.height - 40);
    return c;
  }

  function fileName(ext) {
    const d = result.date.toISOString().slice(0, 10);
    return `wheel-of-balance-${d}.${ext}`;
  }

  $('btn-png').addEventListener('click', () => {
    const c = buildReportCanvas();
    c.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fileName('png');
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, 'image/png');
  });

  $('btn-pdf').addEventListener('click', () => {
    if (!window.jspdf) return alert('PDF library is still loading, try again in a second.');
    const c = buildReportCanvas();
    const pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
    pdf.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297);
    pdf.save(fileName('pdf'));
  });

  $('btn-retake').addEventListener('click', () => {
    result = null;
    show('form');
  });
  $('btn-start').addEventListener('click', () => show('form'));

  App.onLangChange(() => {
    if (statusKey) $('save-status').textContent = App.t(statusKey);
    renderIntro();
    renderSliders();
    renderResult();
    redraw();
  });
  window.addEventListener('resize', redraw);
  App.apply();
})();
