// Browser notification helpers and lightweight scheduler

export async function requestNotifyPermission() {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  const res = await Notification.requestPermission();
  return res === 'granted';
}

export function notify(title, options = {}) {
  if (!('Notification' in window)) {
    alert(`${title}${options.body ? `\n${options.body}` : ''}`);
    return;
  }
  if (Notification.permission === 'granted') {
    new Notification(title, options);
  } else {
    // fallback
    alert(`${title}${options.body ? `\n${options.body}` : ''}`);
  }
}

// Schedule timeouts for reminders happening later today.
// reminders: Array<{ id, title, dueDateISO?, times: ["HH:MM"], startDateISO, endDateISO?, frequency?: 'daily' }>
// onTrigger: (reminder, timeStr) => void
export function scheduleToday(reminders, onTrigger) {
  const clearers = [];
  const now = new Date();
  const todayStr = now.toISOString().slice(0,10); // YYYY-MM-DD

  reminders.forEach((r) => {
    const startOk = !r.startDateISO || todayStr >= r.startDateISO;
    const endOk = !r.endDateISO || todayStr <= r.endDateISO;
    if (!startOk || !endOk) return;
    const times = Array.isArray(r.times) ? r.times : [];
  times.forEach((t) => {
      const [h, m] = (t || '').split(':').map(Number);
      if (Number.isNaN(h) || Number.isNaN(m)) return;
      const trigger = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
      if (trigger <= now) return; // already passed
      const ms = trigger.getTime() - now.getTime();
      const id = window.setTimeout(() => {
        try { onTrigger && onTrigger(r, t); } finally {}
      }, ms);
      clearers.push(() => window.clearTimeout(id));
    });
  });

  // Clear at midnight and let caller reschedule
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()+1, 0,0,2);
  const midId = window.setTimeout(() => {
    clearers.forEach((c) => c());
  }, midnight.getTime() - now.getTime());
  clearers.push(() => window.clearTimeout(midId));

  return () => clearers.forEach((c) => c());
}
