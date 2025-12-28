import React, { useEffect, useMemo, useState } from "react";
import { addHistoryEntry, subscribeHistory } from "../services/firebase";

export default function MedicationLog({ userKey, medications = [] }) {
  const [todayLogs, setTodayLogs] = useState({});
  const today = new Date().toISOString().slice(0,10);

  useEffect(() => {
    if (!userKey) return;
    const unsub = subscribeHistory(userKey, 'medicationIntake', setTodayLogs);
    return () => unsub && unsub();
  }, [userKey]);

  const list = useMemo(() => Object.values(todayLogs || {}), [todayLogs]);

  const markTaken = async (m) => {
    if (!userKey) return;
    await addHistoryEntry(userKey, 'medicationIntake', {
      date: today,
      name: m.name,
      dose: m.dose,
      frequency: m.frequency,
      timeISO: new Date().toISOString(),
    });
  };

  const grouped = useMemo(() => {
    const g = {};
    list.forEach((e) => {
      const key = e.name || 'Unknown';
      g[key] = g[key] || [];
      g[key].push(e);
    });
    return g;
  }, [list]);

  return (
    <div className="card">
      <h2 className="card-title">Daily Medication Intake</h2>
      <div className="fieldset">
        <div className="legend">Mark Dose Taken</div>
        {medications.length ? (
          <div className="file-list">
            {medications.map((m, i) => (
              <div key={i} className="file-item">
                <div><strong>{m.name}</strong> • {m.dose} • {m.frequency}</div>
                <button className="btn small" onClick={() => markTaken(m)}>Mark taken</button>
              </div>
            ))}
          </div>
        ) : <div className="muted">No medications configured.</div>}
      </div>
      <div className="fieldset">
        <div className="legend">Today's Log</div>
        {Object.keys(grouped).length ? (
          <div className="file-list">
            {Object.entries(grouped).map(([name, rows]) => (
              <div key={name} className="file-item" style={{display:'block'}}>
                <div><strong>{name}</strong> — {rows.length} dose(s)</div>
                <ul>
                  {rows.map((r, idx) => (
                    <li key={idx}>{new Date(r.timeISO || r.ts).toLocaleTimeString()} • {r.dose}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : <div className="muted">No entries yet today.</div>}
      </div>
    </div>
  );
}
