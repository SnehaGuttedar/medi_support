import React, { useEffect, useState } from "react";
import { writeBasicInfo, userKeyFromEmail, subscribeUserData } from "../services/firebase";

const CONDITIONS = [
  "Diabetes",
  "BP",
  "Cardiac Issues",
  "Asthma",
  "Other",
];

const OTHER_CONDITIONS_SUGGESTIONS = [
  "Cancer",
  "Thyroid",
  "Kidney",
  "Arthritis",
];

export default function BasicInfoForm({ onUserKeyChange, initialEmail, onBasicChange }) {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    age: "",
    bloodGroup: "",
    allergies: "",
    conditions: [],
    otherCondition: "",
    otherMedsList: [],
    emergencyContact: "",
  });
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (initialEmail && initialEmail !== form.email) {
      setForm((f) => ({ ...f, email: initialEmail }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialEmail]);

  useEffect(() => {
    // if email exists, load data and subscribe
    if (!form.email) return;
    const key = userKeyFromEmail(form.email);
    if (!key) return;
    const unsub = subscribeUserData(key, (data) => {
      if (data?.basic) {
        setForm((f) => {
          const next = { ...f, ...data.basic };
          onBasicChange && onBasicChange(next);
          return next;
        });
      }
      if (onUserKeyChange) onUserKeyChange(key);
    });
    return () => unsub && unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.email]);

  const toggleCondition = (name) => {
    setForm((f) => {
      const has = f.conditions.includes(name);
      const next = { ...f, conditions: has ? f.conditions.filter((c) => c !== name) : [...f.conditions, name] };
      onBasicChange && onBasicChange(next);
      return next;
    });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => {
      const next = { ...f, [name]: value };
      onBasicChange && onBasicChange(next);
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus("Saving...");
    try {
  const key = await writeBasicInfo(form.email, form);
      onUserKeyChange && onUserKeyChange(key);
  onBasicChange && onBasicChange(form);
      setStatus("Saved ✔");
      setTimeout(() => setStatus(""), 2000);
    } catch (err) {
      console.error(err);
      setStatus("Error saving data");
    }
  };

  const [medInput, setMedInput] = useState("");
  const addOtherMed = (e) => {
    e && e.preventDefault();
    const name = (medInput || "").trim();
    if (!name) return;
    setForm((f) => {
      const set = new Set(f.otherMedsList || []);
      set.add(name);
      const next = { ...f, otherMedsList: Array.from(set) };
      onBasicChange && onBasicChange(next);
      return next;
    });
    setMedInput("");
  };
  const removeOtherMed = (name) => {
    setForm((f) => {
      const next = { ...f, otherMedsList: (f.otherMedsList||[]).filter(x => x !== name) };
      onBasicChange && onBasicChange(next);
      return next;
    });
  };

  return (
    <div className="card">
      <h2 className="card-title">Basic Information</h2>
      <form className="form" onSubmit={handleSubmit}>
        <div className="grid-2">
          <label>
            Full Name
            <input name="fullName" value={form.fullName} onChange={handleChange} required />
          </label>
          <label>
            Email
            <input type="email" name="email" value={form.email} onChange={handleChange} required disabled={!!initialEmail} />
          </label>
          <label>
            Phone Number
            <input type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="+91-XXXXXXXXXX" />
          </label>
          <label className="col-span-2">
            Address
            <input name="address" value={form.address} onChange={handleChange} />
          </label>
          <label>
            Age
            <input type="number" name="age" value={form.age} onChange={handleChange} min="0" />
          </label>
          <label>
            Blood Group
            <select name="bloodGroup" value={form.bloodGroup} onChange={handleChange}>
              <option value="">Select</option>
              {["A+","A-","B+","B-","O+","O-","AB+","AB-"].map((b)=> (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </label>
          <label className="col-span-2">
            Known Allergies
            <input name="allergies" value={form.allergies} onChange={handleChange} placeholder="e.g., Penicillin, Peanuts" />
          </label>
        </div>

        <div className="fieldset">
          <div className="legend">Medical Conditions</div>
          <div className="chips">
            {CONDITIONS.map((c) => (
              <label key={c} className={form.conditions.includes(c) ? "chip selected" : "chip"}>
                <input type="checkbox" checked={form.conditions.includes(c)} onChange={() => toggleCondition(c)} />
                {c}
              </label>
            ))}
          </div>
          {form.conditions.includes("Other") && (
            <>
              <div className="fieldset" style={{marginTop:10}}>
                <div className="legend">Specify Other Condition/Medication</div>
                <div className="info-text" style={{marginBottom:8, fontSize:'0.9em', color:'#666'}}>
                  Suggestions: {OTHER_CONDITIONS_SUGGESTIONS.join(', ')}
                </div>
                <div className="grid-2">
                  <label className="col-span-2">
                    <input
                      placeholder="Type a condition or medication and press Add"
                      value={medInput}
                      onChange={(e)=>setMedInput(e.target.value)}
                      onKeyDown={(e)=>{ if(e.key==='Enter'){ e.preventDefault(); addOtherMed(e); } }}
                    />
                  </label>
                  <div className="actions" style={{margin:0}}>
                    <button className="btn" type="button" onClick={(e)=>addOtherMed(e)}>Add</button>
                  </div>
                </div>
                {(form.otherMedsList||[]).length>0 && (
                  <div className="chips" style={{marginTop:8}}>
                    {(form.otherMedsList||[]).map((m)=> (
                      <span key={m} className="chip selected" onClick={()=>removeOtherMed(m)} title="Remove">
                        {m} <span className="chip-remove" aria-hidden>×</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <label className="col-span-2">
          Emergency Contact Number
          <input name="emergencyContact" value={form.emergencyContact} onChange={handleChange} placeholder="+91-XXXXXXXXXX" />
        </label>

        <div className="actions">
          <button type="submit" className="btn primary">Save Basic Info</button>
          <span className="status">{status}</span>
        </div>
      </form>
    </div>
  );
}
