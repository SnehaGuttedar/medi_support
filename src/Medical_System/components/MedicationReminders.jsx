import React, { useEffect, useMemo, useState } from "react";
import { addReminder, subscribeReminders, updateReminder } from "../services/firebase";
import { notify, requestNotifyPermission, scheduleToday } from "../utils/notifications";

// Telegram credentials embedded in code per requirement
// NOTE: Exposing tokens in client code allows others with access to the app to see them.
// If you later prefer to hide them, consider moving to a server-side function.
const TG_BOT_TOKEN = "8591809273:AAGMzAIgKN6yhO7G7sTeORQP0JqdAWlZYHA";
const TG_CHAT_ID = "1127991722";

const FREQUENCIES = ["daily", "alternate", "weekly"];

export default function MedicationReminders({ userKey }) {
  const [form, setForm] = useState({
    name: "",
    startDate: new Date().toISOString().slice(0,10),
    endDate: "",
    times: ["08:00"],
    frequency: "daily",
  });
  const [items, setItems] = useState({});
  const [toasts, setToasts] = useState([]);
  // Telegram enable toggle (no token/id inputs in UI)
  const [tgEnabled, setTgEnabled] = useState(false);

  // Helper: try Telegram send (JSON first, fallback to no-cors URL-encoded)
  const sendTelegram = async (text) => {
    const url = `https://api.telegram.org/bot${TG_BOT_TOKEN}/sendMessage`;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: TG_CHAT_ID, text }),
      });
      if (!res.ok) throw new Error('telegram json fetch failed');
    } catch (e) {
      // Likely CORS; fallback to opaque request that still delivers
      try {
        await fetch(url, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
          body: new URLSearchParams({ chat_id: TG_CHAT_ID, text }).toString(),
        });
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error('Telegram send failed', err);
      }
    }
  };

  useEffect(() => {
    if (!userKey) return;
    const unsub = subscribeReminders(userKey, setItems);
    return () => unsub && unsub();
  }, [userKey]);

  // Schedule local notifications while the app is open
  useEffect(() => {
    if (!userKey) return;
    const meds = Object.entries(items)
      .filter(([, r]) => r?.type === 'medication')
      .map(([id, r]) => ({ id, ...r }));

    (async () => { await requestNotifyPermission(); })();
    const cleanup = scheduleToday(meds.map(m => ({
      id: m.id,
      title: `Medication: ${m.name}`,
      startDateISO: m.startDate,
      endDateISO: m.endDate,
      times: m.times,
      frequency: m.frequency,
    })), async (r, timeStr) => {
      const datePart = r.startDate ? ` from ${r.startDate}${r.endDate ? ` to ${r.endDate}` : ''}` : '';
      const freqPart = r.frequency ? ` (${r.frequency})` : '';
      const name = r.name || (r.title || '').replace(/^Medication:\s*/,'');
      const fullMsg = `${name} • ${timeStr}${datePart}${freqPart}`;
      notify(r.title, { body: fullMsg, icon: undefined });
      setToasts((cur) => [...cur, { id: r.id, title: r.title, message: fullMsg, at: new Date().toISOString() }]);
      // Also send Telegram if enabled
      if (tgEnabled && TG_BOT_TOKEN && TG_CHAT_ID) {
        await sendTelegram(`⏰ Reminder: ${fullMsg}`);
      }
    });
    return cleanup;
  }, [userKey, items, tgEnabled]);

  // Load/save local Telegram enable flag
  useEffect(() => {
    try {
      const enabled = localStorage.getItem('tg.enabled');
      if (enabled != null) setTgEnabled(enabled === '1');
    } catch {}
  }, []);
  useEffect(() => {
    try { localStorage.setItem('tg.enabled', tgEnabled ? '1' : '0'); } catch {}
  }, [tgEnabled]);

  const sendTelegramTest = async () => {
    try {
      await sendTelegram('Test message from Medical Profile System');
      alert('Sent test to Telegram.');
    } catch (e) {
      alert('Failed to send test. Check token/chat id and network.');
      // eslint-disable-next-line no-console
      console.error(e);
    }
  };

  const addTime = () => setForm(f => ({ ...f, times: [...f.times, "20:00"] }));
  const updateTime = (i, v) => setForm(f => { const t = f.times.slice(); t[i] = v; return { ...f, times: t } });
  const removeTime = (i) => setForm(f => ({ ...f, times: f.times.filter((_, idx) => idx !== i) }));

  const canSave = useMemo(() => form.name && form.startDate && form.times.every(Boolean), [form]);

  const save = async (e) => {
    e.preventDefault();
    if (!userKey || !canSave) return;
    await addReminder(userKey, {
      type: 'medication',
      name: form.name,
      startDate: form.startDate,
      endDate: form.endDate || null,
      times: form.times,
      frequency: form.frequency,
      title: `Medication: ${form.name}`,
      dueDate: new Date().toISOString(),
    });
    setForm({ name: "", startDate: new Date().toISOString().slice(0,10), endDate: "", times: ["08:00"], frequency: "daily" });
  };

  return (
    <div className="card">
      <h2 className="card-title">Medicine Reminders</h2>
      <form className="form" onSubmit={save}>
        <div className="grid-3">
          <input placeholder="Medication name" value={form.name} onChange={(e)=>setForm(f=>({...f, name:e.target.value}))} />
          <input type="date" value={form.startDate} onChange={(e)=>setForm(f=>({...f, startDate:e.target.value}))} />
          <input type="date" value={form.endDate} onChange={(e)=>setForm(f=>({...f, endDate:e.target.value}))} placeholder="End (optional)" />
        </div>
        <div className="fieldset">
          <div className="legend">Times of Day</div>
          <div className="chips">
            {form.times.map((t,i)=> (
              <div key={i} className="file-item" style={{gap:8}}>
                <input type="time" value={t} onChange={(e)=>updateTime(i, e.target.value)} />
                <button type="button" className="btn small danger" onClick={()=>removeTime(i)}>Remove</button>
              </div>
            ))}
          </div>
          <button type="button" className="btn" onClick={addTime}>+ Add Time</button>
        </div>
        <div className="grid-3">
          <select value={form.frequency} onChange={(e)=>setForm(f=>({...f, frequency:e.target.value}))}>
            {FREQUENCIES.map(f=> <option key={f} value={f}>{f}</option>)}
          </select>
          <div className="muted">Local notifications work when the app is open; use HTTPS for mobile device prompts.</div>
        </div>
        <div className="actions">
          <button className="btn primary" type="submit" disabled={!canSave}>Save Reminder</button>
        </div>
      </form>

      <div className="fieldset" style={{marginTop:12}}>
        <div className="legend">Telegram Alerts</div>
        <label className="chip">
          <input type="checkbox" checked={tgEnabled} onChange={(e)=>setTgEnabled(e.target.checked)} />
          Enable Telegram
        </label>
        <div className="actions">
          <button type="button" className="btn" onClick={sendTelegramTest}>Send Test</button>
          <div className="muted">Alerts send while this page is open. Token/Chat are embedded in code.</div>
        </div>
      </div>

      <div className="fieldset" style={{marginTop:12}}>
        <div className="legend">Existing Reminders</div>
        {Object.entries(items).filter(([,r]) => r?.type === 'medication').length ? (
          <ul>
            {Object.entries(items).filter(([,r]) => r?.type === 'medication').map(([id, r]) => (
              <li key={id}>{r.name} • {r.times?.join(", ")} • from {r.startDate}{r.endDate?` to ${r.endDate}`:""} ({r.frequency})</li>
            ))}
          </ul>
        ) : <div className="muted">No medication reminders saved yet.</div>}
      </div>

      {toasts.length > 0 && (
        <div className="toast-overlay" aria-live="assertive" aria-atomic="true">
          {toasts.map((t, i) => (
            <div key={`${t.id}-${i}`} className="toast toast-danger">
              <div className="toast-content">
                <span className="toast-icon" aria-hidden>⏰</span>
                <div className="toast-text">
                  <strong>{t.title}</strong>
                  <div className="muted">{t.message || "It's time to take your medicine."}</div>
                </div>
                <button
                  className="toast-close"
                  aria-label="Dismiss reminder"
                  onClick={async () => {
                    setToasts((cur) => cur.filter((x) => x !== t));
                    try { if (userKey && t.id) await updateReminder(userKey, t.id, { lastDismissedAt: new Date().toISOString() }); } catch {}
                  }}
                >
                  ×
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
