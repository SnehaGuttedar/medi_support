import functions from 'firebase-functions';
import admin from 'firebase-admin';
import axios from 'axios';
import { DateTime } from 'luxon';

admin.initializeApp();
const db = admin.database();

// Helpers
const cfg = functions.config();
const BOT_TOKEN = cfg?.telegram?.bot_token || '';
const DEFAULT_CHAT_ID = cfg?.telegram?.chat_id || '';
const TZ = cfg?.telegram?.timezone || 'UTC'; // e.g., 'Asia/Kolkata'

async function sendTelegram(chatId, text) {
  if (!BOT_TOKEN || !chatId) return;
  const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
  try {
    await axios.post(url, { chat_id: chatId, text });
  } catch (e) {
    console.error('Telegram send failed', e?.response?.data || e?.message);
  }
}

function isWithinMinute(now, hhmm) {
  const [h, m] = (hhmm || '').split(':').map((x) => parseInt(x, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return false;
  return now.hour === h && now.minute === m;
}

function frequencyAllows(frequency, today, startDate, endDate) {
  // today/start/end are DateTime in TZ
  const start = startDate ? DateTime.fromISO(startDate, { zone: today.zone }) : null;
  const end = endDate ? DateTime.fromISO(endDate, { zone: today.zone }) : null;
  if (start && today < start.startOf('day')) return false;
  if (end && today > end.endOf('day')) return false;

  switch ((frequency || 'daily').toLowerCase()) {
    case 'daily':
      return true;
    case 'alternate': {
      const base = start || today;
      const diff = Math.floor(today.diff(base.startOf('day'), 'days').days);
      return diff % 2 === 0;
    }
    case 'weekly': {
      const base = start || today;
      return today.weekday === base.weekday; // same weekday as start
    }
    default:
      return true;
  }
}

export const checkReminders = functions.pubsub
  .schedule('every 1 minutes')
  .timeZone(TZ)
  .onRun(async () => {
    if (!BOT_TOKEN) {
      console.warn('No telegram.bot_token configured; skipping');
      return null;
    }

    const now = DateTime.now().setZone(TZ).startOf('minute');
    const dateKey = now.toISODate(); // YYYY-MM-DD
    const usersSnap = await db.ref('Medical_system/users').get();
    if (!usersSnap.exists()) return null;

    const users = usersSnap.val();
    const tasks = Object.entries(users).map(async ([userKey, user]) => {
      const reminders = user?.reminders || {};
      const chatId = user?.basic?.telegramChatId || DEFAULT_CHAT_ID; // per-user override
      if (!chatId) return;

      await Promise.all(
        Object.entries(reminders).map(async ([rid, r]) => {
          try {
            const times = Array.isArray(r?.times) ? r.times : [];
            const freq = r?.frequency || 'daily';
            const startDate = r?.startDate || null;
            const endDate = r?.endDate || null;
            const allowed = frequencyAllows(freq, now, startDate, endDate);
            if (!allowed) return;

            for (const t of times) {
              if (!isWithinMinute(now, t)) continue;
              const timeKey = t.replace(':', '-');
              const sentRef = db.ref(`Medical_system/users/${userKey}/history/notifications/${dateKey}/${rid}/${timeKey}`);
              const sent = await sentRef.get();
              if (sent.exists()) continue; // already sent for this minute

              const title = r?.title || r?.name || 'Medication Reminder';
              const text = `⏰ Reminder: ${title}\nTime: ${t} (${TZ})\nFreq: ${freq}`;
              await sendTelegram(chatId, text);
              await sentRef.set({ sentAt: admin.database.ServerValue.TIMESTAMP });
            }
          } catch (e) {
            console.error('Reminder check failed', userKey, rid, e?.message);
          }
        })
      );
    });

    await Promise.all(tasks);
    return null;
  });

// Optional HTTP endpoint to test a ping
export const telegramTest = functions.https.onRequest(async (req, res) => {
  try {
    const chatId = req.query.chatId || DEFAULT_CHAT_ID;
    await sendTelegram(chatId, 'Test message from Medical Profile System');
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ ok: false, error: e?.message });
  }
});
