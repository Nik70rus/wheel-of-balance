// Telegram-бот «Колесо баланса»: тест на inline-кнопках, кнопка Mini App, запись в Google Таблицу.
const http = require('http');
const crypto = require('crypto');
const { Bot, InlineKeyboard, InputFile, webhookCallback } = require('grammy');
const { SPHERES, I18N, Wheel } = require('./shared');
const TEXTS = require('./texts');
const S = require('./state');
const { renderWheel } = require('./render');

// ===== Настройки из переменных окружения =====
const BOT_TOKEN = process.env.BOT_TOKEN;
const APPS_SCRIPT_URL = process.env.APPS_SCRIPT_URL || '';
const SITE_URL = (process.env.SITE_URL || 'https://wheel-of-balance-iota.vercel.app').replace(/\/$/, '');
const PUBLIC_URL = (process.env.WEBHOOK_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/$/, '');
// Telegram разрешает в секрете только A-Z, a-z, 0-9, _ и -, поэтому берём hex-хэш
const WEBHOOK_SECRET = BOT_TOKEN
  ? crypto.createHash('sha256').update(process.env.WEBHOOK_SECRET || BOT_TOKEN).digest('hex')
  : '';
const PORT = Number(process.env.PORT) || 10000;
// Контакт для вопросов по оплате звёздами (/paysupport), например @username или email
const SUPPORT_CONTACT = process.env.SUPPORT_CONTACT || '';
const DONATE_AMOUNTS = [10, 50, 100, 250, 500, 1000];
const DONATE_MAX = 10000;

if (!BOT_TOKEN) {
  console.error('BOT_TOKEN is not set');
  process.exit(1);
}

const bot = new Bot(BOT_TOKEN);
const GAP = 1.5;
const EMOJI = { health: '🏃', career: '💼', finance: '💰', family: '🏡', love: '❤️', friends: '🤝', growth: '🌱', leisure: '🎨' };
const FLAGS = { ru: '🇷🇺', kk: '🇰🇿', en: '🇬🇧' };
const fmt = (v) => Wheel.formatNum(v);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const tx = (lang) => Object.assign({}, I18N[lang], TEXTS[lang]);

// Email и возраст ждём текстом: храним, кто сейчас на этом шаге (в памяти).
// Если сервер перезапустится, кнопка «Пропустить» всё равно довезёт результат.
const pending = new Map();
// Кто сейчас вводит свою сумму звёзд: chatId → язык
const donatePending = new Map();

function detectLang(ctx) {
  const code = String((ctx.from && ctx.from.language_code) || '').slice(0, 2);
  if (code === 'kk') return 'kk';
  if (code === 'en') return 'en';
  return 'ru';
}

function miniAppUrl(lang) {
  return `${SITE_URL}/?tg=1&lang=${lang}`;
}

// ===== Приветствие =====
function welcome(lang) {
  const t = tx(lang);
  const kb = new InlineKeyboard();
  ['ru', 'kk', 'en'].forEach((l) => kb.text((l === lang ? '• ' : '') + FLAGS[l], 'L:' + l));
  kb.row();
  ['scale', 'test', 'both'].forEach((m, i) => {
    kb.text(`${i + 1}. ${t.modes[m].title} (${t.modes[m].time.replace('≈ ', '')})`, 'M:' + S.encode(S.create(lang, m)).slice(0, 2)).row();
  });
  kb.webApp(t.miniApp, miniAppUrl(lang)).row();
  kb.text(t.donateBtn, 'DM:' + lang);
  return { text: t.welcome, opts: { parse_mode: 'HTML', reply_markup: kb } };
}

// ===== Шаг теста =====
function progressBar(n, total) {
  const done = Math.round((n / total) * 10);
  return '▰'.repeat(done) + '▱'.repeat(10 - done);
}

function stepView(st) {
  const t = tx(st.lang);
  const next = S.nextStep(st);
  const code = S.encode(st);
  const { step, pos, total } = next;
  const sp = t.spheres[step.sphere];
  let text = `${progressBar(pos, total)}  <i>${esc(t.progress.replace('{n}', pos + 1).replace('{total}', total))}</i>\n\n`;
  text += `${EMOJI[step.sphere]} <b>${esc(sp.name)}</b>\n`;
  const kb = new InlineKeyboard();
  if (step.kind === 'self') {
    text += `<i>${esc(sp.hint)}</i>\n\n${esc(st.mode === 'both' ? t.scaleAskBoth : t.scaleAsk)}`;
    for (let v = 1; v <= 10; v++) {
      kb.text(String(v), `V:${code}:${v}`);
      if (v === 5) kb.row();
    }
    kb.row();
  } else {
    text += `\n«${esc(t.questions[step.sphere][step.qi])}»\n\n${esc(t.testAsk)}`;
    t.likert.forEach((l, i) => kb.text(`${i + 1} · ${l}`, `V:${code}:${i + 1}`).row());
  }
  kb.text(t.back, `B:${code}`);
  return { text, opts: { parse_mode: 'HTML', reply_markup: kb } };
}

function consentView(st) {
  const t = tx(st.lang);
  const code = S.encode(st);
  const kb = new InlineKeyboard()
    .text(t.agree, `C:${code}`).row()
    .text(t.noSave, `N:${code}`).row()
    .text(t.back, `B:${code}`);
  const text = t.consentAsk.replace('{privacy}', `${SITE_URL}/privacy?lang=${st.lang}`);
  return { text, opts: { parse_mode: 'HTML', reply_markup: kb, link_preview_options: { is_disabled: true } } };
}

function viewFor(st) {
  return S.nextStep(st) ? stepView(st) : consentView(st);
}

async function edit(ctx, view) {
  try {
    await ctx.editMessageText(view.text, view.opts);
  } catch (e) {
    if (!String(e.description || e.message).includes('message is not modified')) throw e;
  }
}

// ===== Итог =====
function lowest(sc) {
  const sorted = SPHERES.slice().sort((a, b) => sc[a] - sc[b]);
  const max = Math.max(...SPHERES.map((k) => sc[k]));
  if (max - sc[sorted[0]] <= 1) return [];
  return sorted.slice(0, 3);
}

function signed(v) {
  return (v > 0 ? '+' : v < 0 ? '−' : '') + fmt(Math.abs(v));
}

function summaryTexts(r, statusLine) {
  const t = tx(r.lang);
  const both = r.mode === 'both';
  let cap = statusLine ? statusLine + '\n\n' : '';
  if (both) {
    cap += `<b>${esc(t.averageTest)}: ${fmt(r.testAvg)}</b>\n${esc(t.averageSelf)}: ${fmt(r.selfAvg)}\n\n`;
  } else {
    cap += `<b>${esc(t.average)}: ${fmt(r.mode === 'scale' ? r.selfAvg : r.testAvg)}</b>\n\n`;
  }
  SPHERES.forEach((k) => {
    const val = both ? `${fmt(r.test[k])} <i>(${esc(t.colSelf.toLowerCase())} ${fmt(r.self[k])})</i>` : fmt(r.main[k]);
    cap += `${EMOJI[k]} ${esc(t.spheres[k].name)} — <b>${val}</b>\n`;
  });

  let more = '';
  if (both) {
    const diff = {};
    SPHERES.forEach((k) => { diff[k] = Math.round((r.self[k] - r.test[k]) * 10) / 10; });
    const over = SPHERES.filter((k) => diff[k] >= GAP);
    const under = SPHERES.filter((k) => diff[k] <= -GAP);
    more += `<b>${esc(t.compareTitle)}</b>\n`;
    if (!over.length && !under.length) more += esc(t.matchText) + '\n';
    if (over.length) more += `\n${esc(t.compareOver)} ${over.map((k) => `${esc(t.spheres[k].name)} (${signed(diff[k])})`).join(', ')}\n<i>${esc(t.overText)}</i>\n`;
    if (under.length) more += `\n${esc(t.compareUnder)} ${under.map((k) => `${esc(t.spheres[k].name)} (${signed(diff[k])})`).join(', ')}\n<i>${esc(t.underText)}</i>\n`;
    more += '\n';
  }
  const low = lowest(r.main);
  if (low.length) {
    more += `<b>${esc(t.tipsTitle)}</b>\n<i>${esc(t.tipsIntro)}</i>\n`;
    low.forEach((k) => {
      more += `\n${EMOJI[k]} <b>${esc(t.spheres[k].name)} · ${fmt(r.main[k])}/10</b>\n`;
      t.tips[k].forEach((tip) => { more += `• ${esc(tip)}\n`; });
    });
  } else {
    more += `<b>${esc(t.balancedTitle)}</b>\n${esc(t.balancedText)}`;
  }
  return { cap, more };
}

async function saveToSheet(r, from, email, age) {
  if (!APPS_SCRIPT_URL) throw new Error('APPS_SCRIPT_URL is not set');
  const name = [from.first_name, from.last_name].filter(Boolean).join(' ');
  const res = await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'submit', mode: r.mode, lang: r.lang,
      name, email: email || '', age: age || '',
      self: r.self, test: r.test, consent: true,
      source: 'telegram',
      telegram: (from.username ? '@' + from.username + ' ' : '') + `(id ${from.id})`
    }),
    redirect: 'follow'
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'save failed');
}

async function finish(ctx, st, save, email, age) {
  const chatId = ctx.chat.id;
  pending.delete(chatId);
  const t = tx(st.lang);
  const r = S.results(st);
  const from = ctx.from;
  let status = '';
  if (save) {
    try {
      await saveToSheet(r, from, email, age);
      status = t.saved;
    } catch (e) {
      console.error('Save failed:', e.message);
      status = t.saveError;
    }
  } else {
    status = t.notSaved;
  }
  const { cap, more } = summaryTexts(r, status);
  const name = [from.first_name, from.last_name].filter(Boolean).join(' ');
  await ctx.api.sendChatAction(chatId, 'upload_photo').catch(() => {});
  await ctx.api.sendPhoto(chatId, new InputFile(renderWheel(r, name), 'wheel-of-balance.png'), { caption: cap, parse_mode: 'HTML' });
  const kb = new InlineKeyboard().text(t.again, 'R:' + st.lang).row().webApp(t.miniApp, miniAppUrl(st.lang))
    .row().text(t.donateBtn, 'DM:' + st.lang);
  await ctx.api.sendMessage(chatId, more, { parse_mode: 'HTML', reply_markup: kb });
}

// ===== Обработчики =====
bot.command('start', async (ctx) => {
  pending.delete(ctx.chat.id);
  donatePending.delete(ctx.chat.id);
  const v = welcome(detectLang(ctx));
  await ctx.reply(v.text, v.opts);
});

bot.callbackQuery(/^L:(ru|kk|en)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  await edit(ctx, welcome(ctx.match[1]));
});

bot.callbackQuery(/^R:(ru|kk|en)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const v = welcome(ctx.match[1]);
  await ctx.reply(v.text, v.opts);
});

bot.callbackQuery(/^M:([rke][stb])$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const st = S.decode(ctx.match[1] + '0'.repeat(S.LEN - 2));
  await edit(ctx, viewFor(st));
});

bot.callbackQuery(/^V:(\w+):(\d+)$/, async (ctx) => {
  const st = S.decode(ctx.match[1]);
  if (!st) return ctx.answerCallbackQuery({ text: TEXTS.ru.expired, show_alert: true });
  await ctx.answerCallbackQuery();
  S.apply(st, Number(ctx.match[2]));
  await edit(ctx, viewFor(st));
});

bot.callbackQuery(/^B:(\w+)$/, async (ctx) => {
  const st = S.decode(ctx.match[1]);
  if (!st) return ctx.answerCallbackQuery({ text: TEXTS.ru.expired, show_alert: true });
  await ctx.answerCallbackQuery();
  pending.delete(ctx.chat.id);
  if (!S.undo(st)) return edit(ctx, welcome(st.lang));
  await edit(ctx, viewFor(st));
});

bot.callbackQuery(/^C:(\w+)$/, async (ctx) => {
  const st = S.decode(ctx.match[1]);
  if (!st || S.nextStep(st)) return ctx.answerCallbackQuery({ text: TEXTS.ru.expired, show_alert: true });
  await ctx.answerCallbackQuery();
  const t = tx(st.lang);
  const code = S.encode(st);
  pending.set(ctx.chat.id, { code, stage: 'email' });
  await edit(ctx, { text: t.askEmail, opts: { reply_markup: new InlineKeyboard().text(t.skip, `E:${code}`) } });
});

bot.callbackQuery(/^E:(\w+)$/, async (ctx) => {
  const st = S.decode(ctx.match[1]);
  if (!st || S.nextStep(st)) return ctx.answerCallbackQuery({ text: TEXTS.ru.expired, show_alert: true });
  await ctx.answerCallbackQuery();
  const t = tx(st.lang);
  const code = S.encode(st);
  const p = pending.get(ctx.chat.id);
  pending.set(ctx.chat.id, { code, stage: 'age', email: p && p.code === code ? p.email : '' });
  await edit(ctx, { text: t.askAge, opts: { reply_markup: new InlineKeyboard().text(t.skip, `A:${code}`) } });
});

bot.callbackQuery(/^A:(\w+)$/, async (ctx) => {
  const st = S.decode(ctx.match[1]);
  if (!st || S.nextStep(st)) return ctx.answerCallbackQuery({ text: TEXTS.ru.expired, show_alert: true });
  await ctx.answerCallbackQuery();
  const p = pending.get(ctx.chat.id);
  await ctx.editMessageReplyMarkup().catch(() => {});
  await finish(ctx, st, true, p && p.code === S.encode(st) ? p.email : '', '');
});

bot.callbackQuery(/^N:(\w+)$/, async (ctx) => {
  const st = S.decode(ctx.match[1]);
  if (!st || S.nextStep(st)) return ctx.answerCallbackQuery({ text: TEXTS.ru.expired, show_alert: true });
  await ctx.answerCallbackQuery();
  await ctx.editMessageReplyMarkup().catch(() => {});
  await finish(ctx, st, false);
});

// ===== Благодарность автору звёздами Telegram =====
function donateMenu(lang) {
  const t = tx(lang);
  const kb = new InlineKeyboard();
  DONATE_AMOUNTS.forEach((n, i) => {
    kb.text(`⭐ ${n}`, `D:${lang}:${n}`);
    if (i % 3 === 2) kb.row();
  });
  kb.text(t.donateCustom, 'DC:' + lang);
  return { text: t.donateMenu, opts: { parse_mode: 'HTML', reply_markup: kb } };
}

async function sendDonateInvoice(ctx, lang, n) {
  const t = tx(lang);
  try {
    await ctx.api.sendInvoice(ctx.chat.id, t.invoiceTitle, t.invoiceDescription, `donate:${n}`, 'XTR',
      [{ label: t.invoiceTitle, amount: n }],
      {
        provider_token: '',
        reply_markup: new InlineKeyboard().pay(t.payBtn.replace('{n}', n.toLocaleString('ru-RU')))
      });
  } catch (e) {
    console.error('sendInvoice failed:', e.description || e.message);
    await ctx.reply(t.donateError);
  }
}

bot.command(['donate', 'stars'], async (ctx) => {
  const v = donateMenu(detectLang(ctx));
  await ctx.reply(v.text, v.opts);
});

bot.callbackQuery(/^DM:(ru|kk|en)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const v = donateMenu(ctx.match[1]);
  await ctx.reply(v.text, v.opts);
});

bot.callbackQuery(/^D:(ru|kk|en):(\d+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const n = Number(ctx.match[2]);
  if (n >= 1 && n <= DONATE_MAX) await sendDonateInvoice(ctx, ctx.match[1], n);
});

bot.callbackQuery(/^DC:(ru|kk|en)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  donatePending.set(ctx.chat.id, ctx.match[1]);
  await ctx.reply(tx(ctx.match[1]).donateAsk);
});

// Подтверждаем оплату (Telegram ждёт ответа не дольше 10 секунд)
bot.on('pre_checkout_query', async (ctx) => {
  const ok = /^donate:\d+$/.test(ctx.preCheckoutQuery.invoice_payload);
  await ctx.answerPreCheckoutQuery(ok, ok ? undefined : { error_message: 'Invoice expired' });
});

bot.on('message:successful_payment', async (ctx) => {
  const p = ctx.message.successful_payment;
  // id платежа нужен для возврата через refundStarPayment
  console.log('Stars received:', p.total_amount, 'from', ctx.from.id, 'charge', p.telegram_payment_charge_id);
  await ctx.reply(tx(detectLang(ctx)).donateThanks.replace('{n}', p.total_amount.toLocaleString('ru-RU')));
});

bot.command('terms', (ctx) => ctx.reply(tx(detectLang(ctx)).terms));
bot.command('paysupport', (ctx) => {
  const t = tx(detectLang(ctx));
  return ctx.reply(t.paysupport.replace('{contact}', SUPPORT_CONTACT || SITE_URL + '/privacy'));
});

bot.on('callback_query:data', (ctx) => ctx.answerCallbackQuery({ text: TEXTS.ru.expired }));

// Ответы текстом на вопросы про email и возраст
bot.on('message:text', async (ctx, next) => {
  if (ctx.message.text.startsWith('/')) return next();
  const dLang = donatePending.get(ctx.chat.id);
  if (dLang) {
    const n = Number(ctx.message.text.replace(/[\s\u00a0,.]/g, ''));
    if (!(Number.isInteger(n) && n >= 1 && n <= DONATE_MAX)) return ctx.reply(tx(dLang).donateBad);
    donatePending.delete(ctx.chat.id);
    return sendDonateInvoice(ctx, dLang, n);
  }
  const p = pending.get(ctx.chat.id);
  if (!p) {
    const v = welcome(detectLang(ctx));
    return ctx.reply(v.text, v.opts);
  }
  const st = S.decode(p.code);
  const t = tx(st.lang);
  const text = ctx.message.text.trim();
  if (p.stage === 'email') {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text) || text.length > 150) {
      return ctx.reply(t.badEmail, { reply_markup: new InlineKeyboard().text(t.skip, `E:${p.code}`) });
    }
    pending.set(ctx.chat.id, { code: p.code, stage: 'age', email: text });
    return ctx.reply(t.askAge, { reply_markup: new InlineKeyboard().text(t.skip, `A:${p.code}`) });
  }
  const age = Number(text);
  if (!(Number.isInteger(age) && age >= 5 && age <= 120)) {
    return ctx.reply(t.badAge, { reply_markup: new InlineKeyboard().text(t.skip, `A:${p.code}`) });
  }
  await finish(ctx, st, true, p.email, age);
});

bot.catch((err) => console.error('Bot error:', err.error || err));

// Ссылка на оплату звёздами для Mini App (Telegram.WebApp.openInvoice)
function invoiceLink(req, res) {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json'
  };
  if (req.method === 'OPTIONS') { res.writeHead(204, headers); return res.end(); }
  let body = '';
  req.on('data', (c) => { body += c; if (body.length > 1000) req.destroy(); });
  req.on('end', async () => {
    try {
      const { amount, lang } = JSON.parse(body || '{}');
      const n = Number(amount);
      const l = TEXTS[lang] ? lang : 'ru';
      if (!(Number.isInteger(n) && n >= 1 && n <= DONATE_MAX)) throw new Error('bad_amount');
      const t = tx(l);
      const url = await bot.api.createInvoiceLink(t.invoiceTitle, t.invoiceDescription, `donate:${n}`, '', 'XTR',
        [{ label: t.invoiceTitle, amount: n }]);
      res.writeHead(200, headers);
      res.end(JSON.stringify({ ok: true, url }));
    } catch (e) {
      console.error('invoice-link failed:', e.description || e.message);
      res.writeHead(400, headers);
      res.end(JSON.stringify({ ok: false, error: e.description || e.message }));
    }
  });
}

// ===== Запуск =====
async function setup() {
  await bot.api.setMyCommands([
    { command: 'start', description: 'Колесо баланса / Wheel of Balance' },
    { command: 'donate', description: '⭐ Поблагодарить автора / Thank the author' },
    { command: 'terms', description: 'Условия / Terms' },
    { command: 'paysupport', description: 'Вопросы по оплате / Payment support' }
  ]);
  await bot.api.setChatMenuButton({ menu_button: { type: 'web_app', text: '🎡 Тест', web_app: { url: miniAppUrl('ru') } } });
  for (const lang of ['kk', 'en']) {
    await bot.api.setMyCommands([
      { command: 'start', description: tx(lang).title },
      { command: 'donate', description: tx(lang).donateBtn },
      { command: 'terms', description: lang === 'kk' ? 'Шарттар' : 'Terms' },
      { command: 'paysupport', description: lang === 'kk' ? 'Төлем сұрақтары' : 'Payment support' }
    ], { language_code: lang });
  }
  // Описание бота (экран до /start) и краткое описание (профиль): по умолчанию английское
  await bot.api.setMyDescription(TEXTS.en.botDescription);
  await bot.api.setMyShortDescription(TEXTS.en.botShort);
  for (const lang of ['ru', 'kk', 'en']) {
    await bot.api.setMyDescription(TEXTS[lang].botDescription, { language_code: lang });
    await bot.api.setMyShortDescription(TEXTS[lang].botShort, { language_code: lang });
  }
}

async function main() {
  if (PUBLIC_URL) {
    // Render: принимаем обновления через webhook
    const handle = webhookCallback(bot, 'http', { secretToken: WEBHOOK_SECRET });
    http.createServer((req, res) => {
      if (req.method === 'POST' && req.url === '/telegram') {
        return handle(req, res).catch((e) => { console.error(e); res.statusCode = 500; res.end(); });
      }
      if (req.url === '/invoice-link') return invoiceLink(req, res);
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.end('ok');
    }).listen(PORT, () => console.log('Listening on', PORT));
    await bot.init().catch((e) => console.error('getMe failed:', e.message));
    await setup().catch((e) => console.error('Setup failed:', e.message));
    await bot.api.setWebhook(`${PUBLIC_URL}/telegram`, {
      secret_token: WEBHOOK_SECRET,
      allowed_updates: ['message', 'callback_query', 'pre_checkout_query']
    }).then(() => console.log('Webhook set to', `${PUBLIC_URL}/telegram`))
      .catch((e) => console.error('setWebhook failed:', e.message));
  } else {
    // Локальный запуск без публичного адреса: long polling
    await setup().catch((e) => console.error('Setup failed:', e.message));
    await bot.api.deleteWebhook();
    bot.start({ onStart: (me) => console.log('Polling as @' + me.username) });
  }
}

if (require.main === module) main();
module.exports = { bot, pending };
