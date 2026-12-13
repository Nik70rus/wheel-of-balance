// Картинка с колесом для отправки в чат.
const path = require('path');
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
const { SPHERES, SPHERE_COLORS, I18N, Wheel } = require('./shared');

GlobalFonts.registerFromPath(path.join(__dirname, '..', 'fonts', 'Inter-Regular.ttf'), 'WheelSans');
GlobalFonts.registerFromPath(path.join(__dirname, '..', 'fonts', 'Inter-Bold.ttf'), 'WheelSansBold');

// Жирный текст рисуем отдельным начертанием: заменяем семейство при weight >= 600
function patchFont(ctx) {
  const proto = Object.getPrototypeOf(ctx);
  const desc = Object.getOwnPropertyDescriptor(proto, 'font');
  Object.defineProperty(ctx, 'font', {
    get() { return desc.get.call(ctx); },
    set(v) {
      const bold = /^\s*(600|700|800|900|bold)\b/.test(v);
      desc.set.call(ctx, bold ? v.replace(/^\s*\S+\s+/, '').replace('WheelSans', 'WheelSansBold') : v);
    }
  });
  return ctx;
}

const fmt = (v) => Wheel.formatNum(v);

function renderWheel(r, name) {
  const t = I18N[r.lang];
  const W = 1080, H = 1280;
  const c = createCanvas(W, H);
  const ctx = patchFont(c.getContext('2d'));
  const FONT = 'WheelSans';

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#f1fbf8'); bg.addColorStop(0.5, '#f4f2fb'); bg.addColorStop(1, '#fbf1ee');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#171a2c';
  ctx.font = `700 54px ${FONT}`;
  ctx.fillText(t.resultTitle, 70, 110);
  ctx.font = `400 30px ${FONT}`;
  ctx.fillStyle = '#5e6479';
  const date = new Date().toLocaleDateString(r.lang === 'kk' ? 'kk-KZ' : r.lang);
  ctx.fillText([t.modeNames[r.mode], name, date].filter(Boolean).join(' · '), 70, 160);

  const labels = Object.fromEntries(SPHERES.map((k) => [k, t.spheres[k].name]));
  Wheel.drawWheel(ctx, {
    cx: W / 2, cy: 590, radius: 280, keys: SPHERES, scores: r.main, labels,
    colors: SPHERE_COLORS, font: FONT, labelSize: 30,
    outline: r.mode === 'both' ? r.self : null
  });

  // Средние баллы
  const boxY = 1040;
  const box = (x, w, label, value, primary) => {
    ctx.save();
    if (primary) {
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, '#19a58f'); g.addColorStop(0.55, '#4c84e6'); g.addColorStop(1, '#7a5cf0');
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = 'rgba(23, 26, 44, 0.06)';
    }
    ctx.beginPath();
    ctx.roundRect(x, boxY, w, 120, 28);
    ctx.fill();
    ctx.fillStyle = primary ? '#fff' : '#171a2c';
    ctx.textAlign = 'right';
    ctx.font = `800 58px ${FONT}`;
    ctx.fillText(fmt(value), x + w - 30, boxY + 82);
    const numW = ctx.measureText(fmt(value)).width;
    ctx.textAlign = 'left';
    let fs = 28;
    do { ctx.font = `600 ${fs}px ${FONT}`; fs -= 1; } while (ctx.measureText(label).width > w - numW - 80 && fs > 14);
    ctx.fillText(label, x + 30, boxY + 70);
    ctx.restore();
  };
  if (r.mode === 'both') {
    box(70, 455, t.averageTest, r.testAvg, true);
    box(555, 455, t.averageSelf, r.selfAvg, false);
  } else {
    box(70, 940, t.average, r.mode === 'scale' ? r.selfAvg : r.testAvg, true);
  }

  ctx.font = `400 26px ${FONT}`;
  ctx.fillStyle = '#7d8399';
  if (r.mode === 'both') {
    const w1 = ctx.measureText(t.legendTest).width, w2 = ctx.measureText(t.legendSelf).width;
    let x = (W - (40 + w1 + 50 + 50 + w2)) / 2;
    const y = H - 60;
    const g = ctx.createLinearGradient(x, 0, x + 30, 0);
    g.addColorStop(0, '#4CAF8E'); g.addColorStop(0.5, '#3E7CB1'); g.addColorStop(1, '#E0A526');
    ctx.fillStyle = g; ctx.fillRect(x, y - 18, 30, 16);
    ctx.fillStyle = '#7d8399'; ctx.textAlign = 'left'; ctx.fillText(t.legendTest, x + 40, y);
    x += 40 + w1 + 50;
    ctx.strokeStyle = '#171a2c'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(x + 40, y - 10); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillText(t.legendSelf, x + 50, y);
  } else {
    ctx.textAlign = 'center';
    ctx.fillText(t.footer, W / 2, H - 60);
  }

  return c.toBuffer('image/png');
}

module.exports = { renderWheel };
