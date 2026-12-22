// Логика страницы: выбор режима, шкала, тест, данные о себе, результат.
(function () {
  const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
  const GAP = 1.5; // заметная разница между оценкой и тестом
  const $ = (id) => document.getElementById(id);
  const esc = App.escapeHtml;
  const fmt = (v) => Wheel.formatNum(v);
  const round1 = (v) => Math.round(v * 10) / 10;

  const self = {};
  SPHERES.forEach((k) => { self[k] = 5; });
  const answers = {};
  let mode = null;
  let steps = [];
  let pos = 0;
  let result = null;
  let statusState = null;

  function resetAnswers() {
    SPHERES.forEach((k) => { answers[k] = QUESTION_KEYS[k].map(() => null); });
  }
  resetAnswers();

  const STEPS = {
    scale: ['scale', 'about'],
    test: SPHERES.map((k, i) => 't' + i).concat('about'),
    both: ['scale'].concat(SPHERES.map((k, i) => 't' + i), 'about')
  };

  function labels() {
    const out = {};
    SPHERES.forEach((k) => { out[k] = App.t('spheres')[k].name; });
    return out;
  }

  function stepText() {
    return App.t('stepOf').replace('{n}', pos + 1).replace('{total}', steps.length);
  }

  // ---------- Навигация ----------
  let currentScreen = null;
  let animating = false;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Показ экрана с анимацией появления
  function showScreen(name, force) {
    ['intro', 'scale', 'test', 'about', 'result'].forEach((s) => { $('screen-' + s).hidden = s !== name; });
    if (currentScreen !== name || force) {
      const el = $('screen-' + name);
      el.classList.remove('enter');
      void el.offsetWidth; // перезапуск CSS-анимации
      el.classList.add('enter');
      const prev = currentScreen;
      currentScreen = name;
      if (name === 'result' && prev !== 'result') animateResult();
    }
  }

  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  const easeBack = (x) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);

  // Колесо «вырастает», полоски заполняются, средний балл считается вверх
  function animateResult() {
    if (!result) return;
    const bars = Array.from(document.querySelectorAll('#score-list .bar i'));
    const nums = Array.from(document.querySelectorAll('#avgs strong'));
    const targets = nums.map((n) => Number(n.dataset.v));
    if (reduceMotion) { redraw(); return; }
    bars.forEach((b) => { b.dataset.w = b.style.width; b.style.width = '0'; });
    requestAnimationFrame(() => requestAnimationFrame(() => bars.forEach((b) => { b.style.width = b.dataset.w; })));
    const t0 = performance.now();
    const DUR = 900, STAG = 70;
    animating = true;
    const frame = (now) => {
      const t = now - t0;
      const sc = {};
      SPHERES.forEach((k, i) => {
        const x = Math.max(0, Math.min(1, (t - i * STAG) / DUR));
        sc[k] = result.main[k] * easeBack(x);
      });
      const ox = Math.max(0, Math.min(1, (t - 500) / 700));
      let outline = null;
      if (result.mode === 'both') {
        outline = {};
        SPHERES.forEach((k) => { outline[k] = result.self[k] * easeOut(ox); });
      }
      drawOn($('result-wheel'), sc, { outline, hideValues: t < DUR + STAG * 8 - 200 });
      const nx = easeOut(Math.min(1, t / 1200));
      nums.forEach((n, i) => { n.textContent = fmt(round1(targets[i] * nx)); });
      if (t < DUR + STAG * SPHERES.length + 700) requestAnimationFrame(frame);
      else { animating = false; redraw(); nums.forEach((n, i) => { n.textContent = fmt(targets[i]); }); }
    };
    requestAnimationFrame(frame);
  }

  function render() {
    const step = steps[pos];
    const pct = ((pos + 1) / (steps.length + 1)) * 100 + '%';
    if (!mode) {
      showScreen('intro');
    } else if (result) {
      showScreen('result');
    } else if (step === 'scale') {
      showScreen('scale');
      $('progress-scale').style.width = pct;
      $('step-scale').textContent = stepText();
      $('scale-title').textContent = mode === 'both' ? App.t('scaleTitleBoth') : App.t('stepRate');
      $('scale-hint').textContent = mode === 'both' ? App.t('scaleHintBoth') : App.t('stepRateHint');
    } else if (step[0] === 't') {
      showScreen('test', true);
      $('progress-test').style.width = pct;
      $('step-test').textContent = stepText();
      renderQuestions(SPHERES[Number(step.slice(1))]);
    } else {
      showScreen('about');
      $('progress-about').style.width = pct;
      $('step-about').textContent = stepText();
    }
    redraw();
  }

  function go(delta) {
    pos += delta;
    if (pos < 0) { mode = null; pos = 0; }
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function startMode(m) {
    mode = m;
    steps = STEPS[m];
    pos = 0;
    result = null;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ---------- Вступление ----------
  function renderIntro() {
    $('intro-points').innerHTML = App.t('introPoints').map((p) => `<li>${esc(p)}</li>`).join('');
    const modes = App.t('modes');
    $('modes').innerHTML = ['scale', 'test', 'both'].map((m, i) => `
      <button type="button" class="mode" data-mode="${m}">
        <span class="mode-num">${i + 1}</span>
        <strong>${esc(modes[m].title)}</strong>
        <span>${esc(modes[m].text)}</span>
        <small>${esc(modes[m].time)}</small>
      </button>`).join('');
  }
  $('modes').addEventListener('click', (e) => {
    const b = e.target.closest('[data-mode]');
    if (b) startMode(b.dataset.mode);
  });

  // ---------- Шкала ----------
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
          <label for="s-${k}"><span class="dot"></span>${esc(s.name)}</label>
          <output>${self[k]}</output>
        </div>
        <p class="hint">${esc(s.hint)}</p>
        <input type="range" id="s-${k}" min="1" max="10" step="1" value="${self[k]}">`;
      const input = row.querySelector('input');
      const paint = () => input.style.setProperty('--p', ((input.value - 1) / 9) * 100 + '%');
      paint();
      input.addEventListener('input', () => {
        self[k] = Number(input.value);
        row.querySelector('output').textContent = input.value;
        row.classList.remove('bump'); void row.offsetWidth; row.classList.add('bump');
        paint();
        drawOn($('live-wheel'), self);
      });
      box.appendChild(row);
    });
  }
  $('scale-back').addEventListener('click', () => go(-1));
  $('scale-next').addEventListener('click', () => go(1));

  // ---------- Тест ----------
  function renderQuestions(k) {
    const sp = App.t('spheres')[k];
    const qs = App.t('questions')[k];
    const lk = App.t('likert');
    $('test-sphere').innerHTML = `<span class="dot" style="--c:${SPHERE_COLORS[k]}"></span> ${esc(sp.name)}`;
    $('test-error').hidden = true;
    $('questions').innerHTML = qs.map((q, i) => `
      <fieldset class="question" style="--c:${SPHERE_COLORS[k]}">
        <legend>${esc(q)}</legend>
        <div class="likert">
          ${lk.map((l, j) => `
            <label><input type="radio" name="q-${k}-${i}" value="${j + 1}" ${answers[k][i] === j + 1 ? 'checked' : ''}>
              <span><b>${j + 1}</b><em>${esc(l)}</em></span></label>`).join('')}
        </div>
      </fieldset>`).join('');
    $('questions').onchange = (e) => {
      const m = /^q-(\w+)-(\d)$/.exec(e.target.name || '');
      if (m) answers[m[1]][Number(m[2])] = Number(e.target.value);
    };
  }

  function testScores() {
    const out = {};
    SPHERES.forEach((k) => {
      const vals = answers[k].map((v, i) => (QUESTION_KEYS[k][i] ? 6 - v : v));
      const avg = vals.reduce((s, v) => s + v, 0) / vals.length;
      out[k] = round1(1 + ((avg - 1) * 9) / 4);
    });
    return out;
  }

  $('test-back').addEventListener('click', () => go(-1));
  $('test-next').addEventListener('click', () => {
    const k = SPHERES[Number(steps[pos].slice(1))];
    if (answers[k].some((v) => v == null)) {
      $('test-error').textContent = App.t('answerAll');
      $('test-error').hidden = false;
      return;
    }
    go(1);
  });

  // ---------- Данные о себе и отправка ----------
  function showError(msg) {
    $('form-error').textContent = msg;
    $('form-error').hidden = !msg;
  }
  $('about-back').addEventListener('click', () => go(-1));

  function average(sc) {
    return round1(SPHERES.reduce((s, k) => s + sc[k], 0) / SPHERES.length);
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

    const s = mode === 'test' ? null : Object.assign({}, self);
    const t = mode === 'scale' ? null : testScores();
    result = {
      mode, self: s, test: t,
      main: t || s,
      selfAvg: s ? average(s) : null,
      testAvg: t ? average(t) : null,
      name, date: new Date(), lang: App.lang
    };
    renderResult();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    setStatus('saving', '');
    App.api({
      action: 'submit', mode, lang: App.lang,
      name, email, age: ageRaw ? Number(ageRaw) : '',
      self: s, test: t,
      consent: true,
      website: f.website.value, // ловушка для ботов
      source: 'web',
      ...(window.TG_EXTRA || {})
    }).then(() => setStatus('saved', 'ok')).catch((err) => {
      console.error('Save failed:', err);
      setStatus('saveError', 'warn', err.message);
    });
  });

  function setStatus(key, cls, detail) {
    statusState = { key, cls, detail };
    const el = $('save-status');
    el.className = 'status ' + (cls || '');
    el.innerHTML = esc(App.t(key)) + (detail ? ` <small class="muted">(${esc(detail)})</small>` : '');
  }

  // ---------- Результат ----------
  function lowest(sc) {
    const sorted = SPHERES.slice().sort((a, b) => sc[a] - sc[b]);
    const max = Math.max(...SPHERES.map((k) => sc[k]));
    if (max - sc[sorted[0]] <= 1) return [];
    return sorted.slice(0, 3);
  }

  function gaps() {
    if (!result || !result.self || !result.test) return null;
    const diff = {};
    SPHERES.forEach((k) => { diff[k] = round1(result.self[k] - result.test[k]); });
    const over = SPHERES.filter((k) => diff[k] >= GAP).sort((a, b) => diff[b] - diff[a]);
    const under = SPHERES.filter((k) => diff[k] <= -GAP).sort((a, b) => diff[a] - diff[b]);
    return { diff, over, under };
  }

  function signed(v) {
    return (v > 0 ? '+' : v < 0 ? '−' : '') + fmt(Math.abs(v));
  }

  function renderResult() {
    if (!result) return;
    const sp = App.t('spheres');
    const both = result.mode === 'both';
    const avgBox = (label, v) => `<div class="avg"><span>${esc(label)}</span><strong data-v="${v}">${fmt(v)}</strong></div>`;
    $('avgs').innerHTML = result.mode === 'scale'
      ? avgBox(App.t('average'), result.selfAvg)
      : result.mode === 'test'
        ? avgBox(App.t('average'), result.testAvg)
        : avgBox(App.t('averageTest'), result.testAvg) + avgBox(App.t('averageSelf'), result.selfAvg);
    $('legend').hidden = !both;
    $('score-list').innerHTML = SPHERES.map((k) => `
      <li style="--c:${SPHERE_COLORS[k]}">
        <span class="dot"></span><span class="nm">${esc(sp[k].name)}</span>
        <span class="bar"><i style="width:${result.main[k] * 10}%"></i></span>
        <b>${fmt(result.main[k])}</b>
      </li>`).join('');

    // Сравнение
    const g = gaps();
    $('compare-card').hidden = !g;
    if (g) {
      $('compare-head').innerHTML = `<tr><th>${esc(App.t('colSphere'))}</th><th class="num">${esc(App.t('colSelf'))}</th><th class="num">${esc(App.t('colTest'))}</th><th class="num">${esc(App.t('colDiff'))}</th></tr>`;
      $('compare-body').innerHTML = SPHERES.map((k) => {
        const d = g.diff[k];
        const cls = d >= GAP ? 'over' : d <= -GAP ? 'under' : '';
        return `<tr><td><span class="dot" style="--c:${SPHERE_COLORS[k]}"></span> ${esc(sp[k].name)}</td>
          <td class="num">${fmt(result.self[k])}</td><td class="num">${fmt(result.test[k])}</td>
          <td class="num ${cls}">${signed(d)}</td></tr>`;
      }).join('');
      const note = (title, text, list, cls) => list.length ? `
        <div class="note ${cls}"><h3>${esc(title)}</h3>
          <p>${list.map((k) => `<b>${esc(sp[k].name)}</b> (${signed(g.diff[k])})`).join(', ')}</p>
          <p class="muted">${esc(text)}</p></div>` : '';
      $('compare-notes').innerHTML = (g.over.length || g.under.length)
        ? note(App.t('overTitle'), App.t('overText'), g.over, 'over') + note(App.t('underTitle'), App.t('underText'), g.under, 'under')
        : `<div class="note"><p>${esc(App.t('matchText'))}</p></div>`;
    }

    // Советы
    const low = lowest(result.main);
    const tips = App.t('tips');
    if (low.length) {
      $('tips-title').textContent = App.t('tipsTitle');
      $('tips-intro').textContent = App.t('tipsIntro');
      $('tips').innerHTML = low.map((k) => `
        <div class="tip" style="--c:${SPHERE_COLORS[k]}">
          <h3><span class="dot"></span>${esc(sp[k].name)} · ${fmt(result.main[k])}/10</h3>
          <ul>${tips[k].map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        </div>`).join('');
    } else {
      $('tips-title').textContent = App.t('balancedTitle');
      $('tips-intro').textContent = App.t('balancedText');
      $('tips').innerHTML = '';
    }
  }

  // ---------- Рисование ----------
  function prepCanvas(canvas) {
    const size = Math.round(canvas.getBoundingClientRect().width || canvas.width);
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== size * dpr) { canvas.width = size * dpr; canvas.height = size * dpr; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    return { ctx, size };
  }

  function drawOn(canvas, sc, opts) {
    opts = opts || {};
    if (!canvas || canvas.offsetParent === null) return;
    const { ctx, size } = prepCanvas(canvas);
    Wheel.drawWheel(ctx, {
      cx: size / 2, cy: size / 2, radius: size * (opts.noLabels ? 0.46 : 0.28),
      keys: SPHERES, scores: sc,
      labels: opts.noLabels ? Object.fromEntries(SPHERES.map((k) => [k, ''])) : labels(),
      colors: SPHERE_COLORS, font: FONT,
      labelSize: Math.max(11, size * 0.032),
      showValues: !opts.noLabels && !opts.hideValues,
      outline: opts.outline,
      dark: App.isDark()
    });
  }

  function redraw() {
    drawOn($('intro-wheel'), { health: 8, career: 6, finance: 5, family: 9, love: 7, friends: 6, growth: 8, leisure: 4 }, { noLabels: true });
    drawOn($('live-wheel'), self);
    if (result && !animating) drawOn($('result-wheel'), result.main, { outline: result.mode === 'both' ? result.self : null });
  }

  // ---------- Картинка и PDF ----------
  function buildReportCanvas() {
    const W = 1240, P = 80;
    const c = document.createElement('canvas');
    c.width = W; c.height = 3000;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, c.height);
    const sp = App.t('spheres');
    const both = result.mode === 'both';
    const maxW = W - P * 2 - 30;
    const text = (str, x, y, font, color) => { ctx.font = `${font}px ${FONT}`; ctx.fillStyle = color || '#1f2d36'; ctx.fillText(str, x, y); };

    let y = P + 20;
    ctx.textAlign = 'left';
    text(App.t('resultTitle'), P, y, '700 52');
    y += 46;
    const loc = I18N[result.lang].htmlLang === 'kk' ? 'kk-KZ' : I18N[result.lang].htmlLang;
    text([App.t('modeNames')[result.mode], result.name, result.date.toLocaleDateString(loc)].filter(Boolean).join(' · '), P, y, '28', '#5b6b75');

    const wheelTop = y + 30;
    Wheel.drawWheel(ctx, {
      cx: W / 2, cy: wheelTop + 380, radius: 250,
      keys: SPHERES, scores: result.main, labels: labels(),
      colors: SPHERE_COLORS, font: FONT, labelSize: 26,
      outline: both ? result.self : null
    });
    y = wheelTop + 770;
    ctx.textAlign = 'left';

    if (both) {
      ctx.fillStyle = '#8a9aa3'; ctx.fillRect(P, y - 22, 30, 22);
      text(App.t('legendTest'), P + 42, y, '24', '#33434d');
      ctx.strokeStyle = '#1f2d36'; ctx.lineWidth = 3; ctx.setLineDash([8, 5]);
      ctx.beginPath(); ctx.moveTo(P + 360, y - 10); ctx.lineTo(P + 400, y - 10); ctx.stroke(); ctx.setLineDash([]);
      text(App.t('legendSelf'), P + 412, y, '24', '#33434d');
      y += 56;
      text(`${App.t('averageTest')}: ${fmt(result.testAvg)} / 10   ·   ${App.t('averageSelf')}: ${fmt(result.selfAvg)} / 10`, P, y, '700 30');
    } else {
      text(`${App.t('average')}: ${fmt(result.selfAvg != null ? result.selfAvg : result.testAvg)} / 10`, P, y, '700 34');
    }
    y += 50;

    const g = gaps();
    const colW = (W - P * 2) / 2;
    SPHERES.forEach((k, i) => {
      const x = P + (i % 2) * colW;
      const yy = y + Math.floor(i / 2) * 42;
      ctx.fillStyle = SPHERE_COLORS[k];
      ctx.beginPath(); ctx.arc(x + 10, yy - 9, 9, 0, Math.PI * 2); ctx.fill();
      const val = both ? `${fmt(result.self[k])} → ${fmt(result.test[k])}` : fmt(result.main[k]);
      text(`${sp[k].name}: ${val}`, x + 30, yy, '26');
    });
    y += 4 * 42 + 30;

    if (g) {
      text(App.t('compareTitle'), P, y, '700 32');
      y += 42;
      const lines = [];
      if (g.over.length) lines.push(`${App.t('overTitle')}: ${g.over.map((k) => `${sp[k].name} (${signed(g.diff[k])})`).join(', ')}.`);
      if (g.under.length) lines.push(`${App.t('underTitle')}: ${g.under.map((k) => `${sp[k].name} (${signed(g.diff[k])})`).join(', ')}.`);
      if (!lines.length) lines.push(App.t('matchText'));
      ctx.font = `24px ${FONT}`;
      ctx.fillStyle = '#33434d';
      lines.forEach((l) => {
        Wheel.wrapLines(ctx, l, maxW).forEach((ln) => { ctx.fillText(ln, P, y); y += 32; });
        y += 6;
      });
      y += 20;
    }

    const low = lowest(result.main);
    text(low.length ? App.t('tipsTitle') : App.t('balancedTitle'), P, y, '700 32');
    y += 44;
    if (!low.length) {
      ctx.font = `24px ${FONT}`;
      Wheel.wrapLines(ctx, App.t('balancedText'), maxW).forEach((ln) => { ctx.fillText(ln, P, y); y += 32; });
    }
    low.forEach((k) => {
      text(`${sp[k].name} · ${fmt(result.main[k])}/10`, P, y, '700 26', SPHERE_COLORS[k]);
      y += 36;
      ctx.font = `23px ${FONT}`;
      ctx.fillStyle = '#33434d';
      App.t('tips')[k].forEach((tip) => {
        Wheel.wrapLines(ctx, tip, maxW).forEach((ln, j) => { ctx.fillText((j === 0 ? '• ' : '  ') + ln, P + 10, y); y += 30; });
      });
      y += 14;
    });

    // Обрезать по содержимому, но не короче пропорций A4
    const h = Math.max(Math.round(W * 297 / 210), y + 80);
    const out = document.createElement('canvas');
    out.width = W; out.height = h;
    const o = out.getContext('2d');
    o.fillStyle = '#fff'; o.fillRect(0, 0, W, h);
    o.drawImage(c, 0, 0);
    o.font = `22px ${FONT}`; o.fillStyle = '#9aa7af'; o.textAlign = 'center';
    o.fillText(App.t('footer') + ' · ' + location.host, W / 2, h - 40);
    return out;
  }

  function fileName(ext) {
    return `wheel-of-balance-${result.date.toISOString().slice(0, 10)}.${ext}`;
  }

  $('btn-png').addEventListener('click', () => {
    // В Telegram скачивание файлов не работает: показываем картинку, её можно сохранить долгим нажатием
    if (window.IS_TELEGRAM) {
      $('img-modal-img').src = buildReportCanvas().toDataURL('image/png');
      $('img-modal-hint').textContent = App.t('saveImageHint');
      $('img-modal').hidden = false;
      return;
    }
    buildReportCanvas().toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fileName('png');
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, 'image/png');
  });

  $('btn-pdf').addEventListener('click', () => {
    if (!window.jspdf) return;
    const c = buildReportCanvas();
    const pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
    const ratio = c.height / c.width;
    let w = 210, h = 210 * ratio;
    if (h > 297) { h = 297; w = 297 / ratio; }
    pdf.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', (210 - w) / 2, 0, w, h);
    pdf.save(fileName('pdf'));
  });

  $('img-modal-close').addEventListener('click', () => { $('img-modal').hidden = true; });

  // ---------- Благодарность звёздами (только в Telegram Mini App) ----------
  const DONATE_AMOUNTS = [10, 50, 100, 250, 500, 1000];
  function donateStatus(key, cls) {
    $('donate-status').className = 'status ' + (cls || '');
    $('donate-status').textContent = key ? App.t(key) : '';
  }
  async function donate(n) {
    if (!(Number.isInteger(n) && n >= 1 && n <= 10000)) return donateStatus('donateBad', 'warn');
    donateStatus('donateLoading');
    try {
      const res = await fetch(APP_CONFIG.BOT_SERVER_URL + '/invoice-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: n, lang: App.lang })
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      donateStatus('');
      Telegram.WebApp.openInvoice(data.url, (st) => {
        if (st === 'paid') donateStatus('donateThanks', 'ok');
      });
    } catch (e) {
      console.error('Donate failed:', e);
      donateStatus('donateFail', 'warn');
    }
  }
  $('donate-amounts').innerHTML = DONATE_AMOUNTS.map((n) => `<button class="btn" type="button" data-n="${n}">⭐ ${n}</button>`).join('');
  $('donate-amounts').addEventListener('click', (e) => {
    const b = e.target.closest('[data-n]');
    if (b) donate(Number(b.dataset.n));
  });
  $('donate-custom-btn').addEventListener('click', () => donate(Number($('donate-custom').value)));
  $('btn-donate').addEventListener('click', () => {
    $('donate-custom').placeholder = App.t('donateCustomPh');
    donateStatus('');
    $('donate-modal').hidden = false;
  });
  $('donate-close').addEventListener('click', () => { $('donate-modal').hidden = true; });
  if (window.IS_TELEGRAM && APP_CONFIG.BOT_SERVER_URL) $('btn-donate').hidden = false;
  if (window.IS_TELEGRAM) $('btn-pdf').hidden = true;

  $('btn-retake').addEventListener('click', () => {
    result = null;
    mode = null;
    resetAnswers();
    statusState = null;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  App.onLangChange(() => {
    if (statusState) setStatus(statusState.key, statusState.cls, statusState.detail);
    renderIntro();
    renderSliders();
    renderResult();
    render();
  });
  App.onThemeChange(redraw);
  window.addEventListener('resize', redraw);
  App.apply();
})();
