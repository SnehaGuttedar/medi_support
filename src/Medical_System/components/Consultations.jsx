import React, { useEffect, useState } from "react";
import { addHistoryEntry, subscribeHistory } from "../services/firebase";

export default function Consultations({ userKey, doctors = [] }) {
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0,10),
    doctorName: "",
    hospital: "",
    notes: "",
  });
  const [items, setItems] = useState({});

  useEffect(() => {
    if (!userKey) return;
    const unsub = subscribeHistory(userKey, 'consultations', setItems);
    return () => unsub && unsub();
  }, [userKey]);

  useEffect(() => {
    if (!form.doctorName && doctors?.length) {
      setForm((f)=> ({...f, doctorName: doctors[0].name || "" , hospital: doctors[0].hospital || ""}));
    }
    // include doctorName as dependency per lint suggestion; effect is guarded by condition to avoid loops
  }, [doctors, form.doctorName]);

  const save = async (e) => {
    e.preventDefault();
    if (!userKey) return;
    await addHistoryEntry(userKey, 'consultations', {
      date: form.date,
      doctorName: form.doctorName,
      hospital: form.hospital,
      notes: form.notes,
    });
    setForm({ date: new Date().toISOString().slice(0,10), doctorName: "", hospital: "", notes:"" });
  };

  const rows = Object.values(items || {}).sort((a,b)=> (a.date||'').localeCompare(b.date||''));

  return (
    <div className="card">
      <h2 className="card-title">Doctor Consultations</h2>
      <form className="form" onSubmit={save}>
        <div className="grid-3">
          <input type="date" value={form.date} onChange={(e)=>setForm(f=>({...f, date:e.target.value}))} />
          <input placeholder="Doctor name" value={form.doctorName} onChange={(e)=>setForm(f=>({...f, doctorName:e.target.value}))} />
          <input placeholder="Hospital/Clinic" value={form.hospital} onChange={(e)=>setForm(f=>({...f, hospital:e.target.value}))} />
        </div>
        <input placeholder="Notes" value={form.notes} onChange={(e)=>setForm(f=>({...f, notes:e.target.value}))} />
        <div className="actions">
          <button className="btn primary" type="submit">Add Consultation</button>
        </div>
      </form>

      <div className="fieldset" style={{marginTop:12}}>
        <div className="legend">History</div>
        {rows.length ? (
          <ul>
            {rows.map((r, i) => (
              <li key={i}><strong>{r.date}</strong> • {r.doctorName} ({r.hospital}) — {r.notes}</li>
            ))}
          </ul>
        ) : <div className="muted">No consultations logged.</div>}
      </div>
    </div>
  );
}
