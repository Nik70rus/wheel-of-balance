// Рисует колесо баланса на canvas: 8 секторов, каждый закрашен до своего балла.
(function () {
  function hexToRgba(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
  }

  function wrapLines(ctx, text, maxWidth) {
    const words = String(text).split(' ');
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  /**
   * opts: { cx, cy, radius, keys, scores {key: number}, labels {key: string},
   *         colors {key: hex}, font, labelSize, showValues }
   */
  function drawWheel(ctx, opts) {
    const { cx, cy, radius, keys, scores, labels, colors } = opts;
    const font = opts.font || 'system-ui, sans-serif';
    const labelSize = opts.labelSize || Math.round(radius * 0.085);
    const n = keys.length;
    const step = (Math.PI * 2) / n;
    const start = -Math.PI / 2 - step / 2;
    const dark = !!opts.dark;
    const ink = dark ? '255, 255, 255' : '40, 50, 60';

    ctx.save();

    // Пустые секторы
    keys.forEach((k, i) => {
      const a0 = start + i * step;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, a0, a0 + step);
      ctx.closePath();
      ctx.fillStyle = hexToRgba(colors[k], dark ? 0.1 : 0.08);
      ctx.fill();
    });

    // Закрашенные части
    keys.forEach((k, i) => {
      const v = Math.max(0, Math.min(10, Number(scores[k]) || 0));
      const a0 = start + i * step;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, (radius * v) / 10, a0, a0 + step);
      ctx.closePath();
      ctx.fillStyle = hexToRgba(colors[k], 0.85);
      ctx.fill();
    });

    // Сетка 1..10
    ctx.strokeStyle = `rgba(${ink}, ${dark ? 0.1 : 0.12})`;
    ctx.lineWidth = Math.max(1, radius / 300);
    for (let s = 1; s <= 10; s++) {
      ctx.beginPath();
      ctx.arc(cx, cy, (radius * s) / 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = `rgba(${ink}, 0.3)`;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    keys.forEach((k, i) => {
      const a = start + i * step;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
      ctx.stroke();
    });

    // Контур второй оценки (например, самооценки поверх результата теста)
    if (opts.outline) {
      ctx.save();
      ctx.strokeStyle = dark ? '#ffffff' : '#1f2d36';
      ctx.lineWidth = Math.max(2, radius / 110);
      ctx.setLineDash([radius / 40, radius / 60]);
      ctx.beginPath();
      keys.forEach((k, i) => {
        const v = Math.max(0, Math.min(10, Number(opts.outline[k]) || 0));
        const r = (radius * v) / 10;
        const a0 = start + i * step;
        const x0 = cx + Math.cos(a0) * r, y0 = cy + Math.sin(a0) * r;
        if (i === 0) ctx.moveTo(x0, y0); else ctx.lineTo(x0, y0);
        ctx.arc(cx, cy, r, a0, a0 + step);
      });
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // Подписи шкалы
    ctx.fillStyle = `rgba(${ink}, 0.45)`;
    ctx.font = `${Math.round(labelSize * 0.7)}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (opts.showValues !== false) [5, 10].forEach((s) => {
      ctx.fillText(String(s), cx, cy - (radius * s) / 10 - labelSize * 0.4);
    });

    // Значения в секторах
    if (opts.showValues !== false) {
      ctx.font = `600 ${Math.round(labelSize * 0.95)}px ${font}`;
      keys.forEach((k, i) => {
        const v = Number(scores[k]) || 0;
        const mid = start + i * step + step / 2;
        const rr = Math.max(radius * 0.18, (radius * v) / 10 - labelSize * 0.9);
        const x = cx + Math.cos(mid) * rr;
        const y = cy + Math.sin(mid) * rr;
        ctx.fillStyle = v >= 2 ? '#fff' : (dark ? '#ddd' : '#333');
        ctx.fillText(formatNum(v), x, y);
      });
    }

    // Названия сфер снаружи. Шрифт уменьшается, если подпись не влезает до края canvas.
    const logicalW = ctx.canvas.width / (ctx.getTransform().a || 1);
    const maxW = radius * 0.62;
    keys.forEach((k, i) => {
      const mid = start + i * step + step / 2;
      const lr = radius + labelSize * 1.2;
      const x = cx + Math.cos(mid) * lr;
      const y = cy + Math.sin(mid) * lr;
      const cos = Math.cos(mid);
      const align = Math.abs(cos) < 0.2 ? 'center' : cos > 0 ? 'left' : 'right';
      const edge = align === 'left' ? logicalW - x : align === 'right' ? x : Math.min(x, logicalW - x) * 2;
      const room = Math.max(20, edge - 4);
      const avail = Math.min(align === 'center' ? radius * 1.2 : maxW, room);
      let fs = labelSize;
      let lines;
      for (;;) {
        ctx.font = `600 ${fs}px ${font}`;
        lines = wrapLines(ctx, labels[k], avail);
        const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
        if (widest <= room || fs <= 8) break;
        fs -= 1;
      }
      ctx.textAlign = align;
      const lh = fs * 1.15;
      const sin = Math.sin(mid);
      let y0 = y - ((lines.length - 1) * lh) / 2;
      if (sin < -0.5) y0 = y - (lines.length - 1) * lh;
      if (sin > 0.5) y0 = y;
      ctx.fillStyle = colors[k];
      ctx.filter = dark ? 'brightness(1.25)' : 'brightness(0.75)';
      lines.forEach((ln, j) => ctx.fillText(ln, x, y0 + j * lh));
      ctx.filter = 'none';
    });

    ctx.restore();
  }

  function formatNum(v) {
    return Number.isInteger(v) ? String(v) : v.toFixed(1);
  }

  window.Wheel = { drawWheel, wrapLines, formatNum };
})();
