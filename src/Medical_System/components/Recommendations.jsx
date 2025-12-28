import React, { useEffect, useMemo, useState } from "react";
import { generateRecommendations } from "../utils/recommendations";
import { addReminder, subscribeReminders } from "../services/firebase";

export default function Recommendations({ userKey, basic, deep, unlocked }) {
  const recs = useMemo(() => generateRecommendations(basic, unlocked ? deep : {}), [basic, deep, unlocked]);
  const [reminders, setReminders] = useState({});

  useEffect(() => {
    if (!userKey) return;
    const unsub = subscribeReminders(userKey, setReminders);
    return () => unsub && unsub();
  }, [userKey]);

  const addTestReminder = async (t) => {
    if (!userKey) return;
    await addReminder(userKey, { title: t.title, dueDate: t.suggestedDueISO, frequency: t.frequency });
  };

  return (
    <div className="card">
      <h2 className="card-title">Health Recommendations</h2>
      {recs.general && recs.general.length > 0 && (
        <div className="fieldset">
          <div className="legend">General</div>
          <ul>
            {recs.general.map((g, i) => <li key={i}>{g}</li>)}
          </ul>
        </div>
      )}
      <div className="fieldset">
        <div className="legend">Diet</div>
        <ul>
          {recs.diet.map((d, i) => <li key={i}>{d}</li>)}
        </ul>
      </div>
      <div className="fieldset">
        <div className="legend">Physical Activity</div>
        <ul>
          {recs.activity.map((a, i) => <li key={i}>{a}</li>)}
        </ul>
      </div>
      <div className="fieldset">
        <div className="legend">Medication Safety</div>
        {unlocked ? (
          <ul>
            {recs.medSafety.map((m, i) => <li key={i}>{m}</li>)}
          </ul>
        ) : (
          <div className="muted">Enter PIN to personalize with current medications.</div>
        )}
      </div>
      <div className="fieldset">
        <div className="legend">Periodic Tests</div>
        {recs.tests.length ? (
          <div className="file-list">
            {recs.tests.map((t, i) => (
              <div key={i} className="file-item">
                <div>
                  <div><strong>{t.title}</strong></div>
                  <div className="muted">{t.frequency}</div>
                </div>
                <button className="btn small" onClick={() => addTestReminder(t)}>Add reminder</button>
              </div>
            ))}
          </div>
        ) : <div className="muted">No tests suggested yet.</div>}
      </div>
      <div className="fieldset">
        <div className="legend">Your Reminders</div>
        {Object.keys(reminders).length ? (
          <ul>
            {Object.entries(reminders).map(([id, r]) => (
              <li key={id}>{r.title} • due {new Date(r.dueDate).toLocaleDateString()} ({r.frequency})</li>
            ))}
          </ul>
        ) : (
          <div className="muted">No reminders yet.</div>
        )}
      </div>
    </div>
  );
}
