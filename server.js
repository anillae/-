require('dotenv').config();

const fs = require('fs');
const path = require('path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;
const LEADS_FILE = path.join(__dirname, 'data', 'leads.json');

const DEVICE_LABELS = {
  phone: 'Смартфон',
  tablet: 'Планшет',
  laptop: 'Ноутбук / ПК',
  console: 'Игровая приставка',
  camera: 'Фото / видео',
  watch: 'Умные часы',
  audio: 'Аудиотехника',
  other: 'Другое',
};

const CONDITION_LABELS = {
  excellent: 'Отличное — как новый',
  good: 'Хорошее — мелкие следы',
  fair: 'Удовлетворительное — царапины',
  poor: 'Требует ремонта',
};

const rateLimit = new Map();

app.use(express.json({ limit: '32kb' }));
app.use(express.static(__dirname));

function ensureDataDir() {
  const dir = path.dirname(LEADS_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(LEADS_FILE)) fs.writeFileSync(LEADS_FILE, '[]', 'utf8');
}

function readLeads() {
  ensureDataDir();
  try {
    return JSON.parse(fs.readFileSync(LEADS_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function saveLead(lead) {
  const leads = readLeads();
  leads.unshift(lead);
  fs.writeFileSync(LEADS_FILE, JSON.stringify(leads.slice(0, 500), null, 2), 'utf8');
}

function checkRateLimit(ip) {
  const now = Date.now();
  const windowMs = 60 * 60 * 1000;
  const max = 8;
  let entry = rateLimit.get(ip);
  if (!entry || now - entry.start > windowMs) {
    entry = { start: now, count: 0 };
  }
  entry.count += 1;
  rateLimit.set(ip, entry);
  return entry.count <= max;
}

function normalizePhone(phone) {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('7')) {
    return `+7 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`;
  }
  return phone.trim();
}

function phoneTel(phone) {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length === 11) return `+${digits.startsWith('7') ? digits : '7' + digits}`;
  return phone;
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function notifyTelegram(lead) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    console.warn('[leads] Telegram не настроен — заявка сохранена, уведомление не отправлено.');
    console.warn('[leads] Заполните TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID в файле .env');
    return { sent: false, reason: 'telegram_not_configured' };
  }

  const tel = phoneTel(lead.phone);
  const office = process.env.OFFICE_ADDRESS || 'г. Москва, ул. Примерная, 15';
  const time = new Date(lead.createdAt).toLocaleString('ru-RU', {
    timeZone: 'Europe/Moscow',
    dateStyle: 'short',
    timeStyle: 'short',
  });

  const text = [
    '<b>🔔 У вас новая заявка!</b>',
    '',
    `<b>👤</b> ${escapeHtml(lead.name)}`,
    `<b>📞</b> <a href="tel:${tel}">${escapeHtml(lead.phone)}</a>`,
    '',
    `<b>📱</b> ${escapeHtml(lead.deviceLabel)}`,
    `<b>📦</b> ${escapeHtml(lead.model)}`,
    `<b>✨</b> ${escapeHtml(lead.conditionLabel)}`,
    '',
    '<b>➡️ Действие:</b> свяжитесь с клиентом, назовите предварительную оценку и пригласите в офис.',
    `<i>📍 ${escapeHtml(office)}</i>`,
    '',
    `<i>🕐 ${escapeHtml(time)}</i>`,
  ].join('\n');

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    }),
  });

  const data = await res.json();
  if (!data.ok) {
    console.error('[leads] Telegram error:', data.description);
    return { sent: false, reason: data.description };
  }
  return { sent: true };
}

app.post('/api/leads', async (req, res) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';

  if (!checkRateLimit(ip)) {
    return res.status(429).json({ ok: false, error: 'Слишком много заявок. Попробуйте позже.' });
  }

  const { deviceType, model, condition, name, phone } = req.body || {};

  if (!deviceType || !DEVICE_LABELS[deviceType]) {
    return res.status(400).json({ ok: false, error: 'Выберите тип устройства' });
  }
  if (!condition || !CONDITION_LABELS[condition]) {
    return res.status(400).json({ ok: false, error: 'Укажите состояние' });
  }
  if (!model || String(model).trim().length < 2) {
    return res.status(400).json({ ok: false, error: 'Укажите модель устройства' });
  }
  if (!name || String(name).trim().length < 2) {
    return res.status(400).json({ ok: false, error: 'Укажите имя' });
  }
  const phoneNorm = normalizePhone(phone);
  const digits = phoneNorm.replace(/\D/g, '');
  if (digits.length !== 11) {
    return res.status(400).json({ ok: false, error: 'Укажите корректный телефон' });
  }

  const lead = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    deviceType,
    deviceLabel: DEVICE_LABELS[deviceType],
    model: String(model).trim().slice(0, 200),
    condition,
    conditionLabel: CONDITION_LABELS[condition],
    name: String(name).trim().slice(0, 100),
    phone: phoneNorm,
    createdAt: new Date().toISOString(),
    ip,
  };

  saveLead(lead);

  const notify = await notifyTelegram(lead);

  res.json({
    ok: true,
    message: 'Заявка принята! Менеджер перезвонит в течение 10 минут с предварительной оценкой.',
    notified: notify.sent,
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
  });
});

ensureDataDir();

app.listen(PORT, () => {
  console.log(`TechBuy: http://localhost:${PORT}`);
  if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_CHAT_ID) {
    console.log('⚠️  Telegram не настроен — скопируйте .env.example в .env и укажите токен и chat_id');
  } else {
    console.log('✓  Уведомления менеджеру в Telegram включены');
  }
});
