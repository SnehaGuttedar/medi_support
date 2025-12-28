import React, { useEffect, useState } from "react";
import { readDeepInfo, writeDeepInfo, addHistoryEntry } from "../services/firebase";

function FileInput({ label, files, setFiles, accept }) {
  const onChange = async (e) => {
    const list = Array.from(e.target.files || []);
    // Convert to base64 strings (note: consider Firebase Storage for large files)
    const encodes = await Promise.all(
      list.map(
        (file) =>
          new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve({ name: file.name, type: file.type, dataUrl: reader.result, description: "" });
            reader.readAsDataURL(file);
          })
      )
    );
    setFiles([...(files || []), ...encodes]);
  };
  const updateDesc = (idx, value) => {
    const next = (files || []).slice();
    next[idx] = { ...(next[idx] || {}), description: value };
    setFiles(next);
  };
  return (
    <div className="fieldset">
      <div className="legend">{label}</div>
      <input type="file" multiple accept={accept} onChange={onChange} />
      <div className="file-list">
        {(files || []).map((f, idx) => (
          <div key={idx} className="file-item" style={{display:'block'}}>
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', gap:8}}>
              <span><strong>{f.name}</strong></span>
              <button type="button" className="btn small" onClick={() => setFiles(files.filter((_, i) => i !== idx))}>
                Remove
              </button>
            </div>
            <textarea
              placeholder="Add a short description/notes for this file (optional)"
              value={f.description || ""}
              onChange={(e)=>updateDesc(idx, e.target.value)}
              rows={2}
              style={{marginTop:6, width:'100%'}}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DeepInfoForm({ userKey, basicInfo }) {
  const [data, setData] = useState({
    prescriptions: [],
    reports: [],
    medications: [],
    doctors: [],
    insurance: { policyNo: "", provider: "", coverage: "" },
  });
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!userKey) return;
    (async () => {
      const existing = await readDeepInfo(userKey);
      if (existing) setData(existing);
    })();
  }, [userKey]);

  const addMedication = () => {
    setData((d) => ({ ...d, medications: [...d.medications, { name: "", dose: "", frequency: "", start: "", end: "" }] }));
  };
  const updateMedication = (i, field, value) => {
    setData((d) => {
      const meds = d.medications.slice();
      meds[i] = { ...meds[i], [field]: value };
      return { ...d, medications: meds };
    });
  };
  const removeMedication = (i) => setData((d) => ({ ...d, medications: d.medications.filter((_, idx) => idx !== i) }));

  const addDoctor = () => setData((d) => ({ ...d, doctors: [...d.doctors, { name: "", hospital: "", phone: "", specialization: "" }] }));
  const updateDoctor = (i, field, value) => {
    setData((d) => {
      const arr = d.doctors.slice();
      arr[i] = { ...arr[i], [field]: value };
      return { ...d, doctors: arr };
    });
  };
  const removeDoctor = (i) => setData((d) => ({ ...d, doctors: d.doctors.filter((_, idx) => idx !== i) }));

  const updateInsurance = (field, value) => setData((d) => ({ ...d, insurance: { ...d.insurance, [field]: value } }));

  const save = async (e) => {
    e.preventDefault();
    if (!userKey) return;
    setStatus("Saving...");
    try {
      await writeDeepInfo(userKey, data);
      // Log uploads history summarizing file names
      const presNames = (data.prescriptions || []).map(f=>f.name);
      const repNames = (data.reports || []).map(f=>f.name);
      if (presNames.length || repNames.length) {
        await addHistoryEntry(userKey, 'uploads', {
          prescriptions: presNames,
          reports: repNames,
          counts: { prescriptions: presNames.length, reports: repNames.length },
        });
      }
      setStatus("Saved ✔");
      setTimeout(() => setStatus(""), 2000);
    } catch (e) {
      console.error(e);
      setStatus("Error saving");
    }
  };

  return (
    <div className="card">
      <h2 className="card-title">Deep Medical Information (PIN Protected)</h2>
      {basicInfo && (
        <div className="basic-summary">
          <strong>{basicInfo.fullName}</strong> • {basicInfo.bloodGroup} • {basicInfo.age} yrs • EC: {basicInfo.emergencyContact}
        </div>
      )}
      <form className="form" onSubmit={save}>
        <FileInput label="Prescription Uploads" files={data.prescriptions} setFiles={(v) => setData((d) => ({ ...d, prescriptions: v }))} accept=".pdf,image/*" />
        <FileInput label="Scanning Reports" files={data.reports} setFiles={(v) => setData((d) => ({ ...d, reports: v }))} accept=".pdf,image/*" />

        <div className="fieldset">
          <div className="legend">Current Medication</div>
          {(data.medications || []).map((m, i) => (
            <div key={i} className="grid-5 med-row">
              <input placeholder="Name" value={m.name} onChange={(e) => updateMedication(i, "name", e.target.value)} />
              <input placeholder="Dose" value={m.dose} onChange={(e) => updateMedication(i, "dose", e.target.value)} />
              <input placeholder="Frequency" value={m.frequency} onChange={(e) => updateMedication(i, "frequency", e.target.value)} />
              <input type="date" placeholder="Start" value={m.start} onChange={(e) => updateMedication(i, "start", e.target.value)} />
              <input type="date" placeholder="End" value={m.end} onChange={(e) => updateMedication(i, "end", e.target.value)} />
              <button type="button" className="btn small danger" onClick={() => removeMedication(i)}>Remove</button>
            </div>
          ))}
          <button type="button" className="btn" onClick={addMedication}>+ Add Medication</button>
        </div>

        <div className="fieldset">
          <div className="legend">Consulting Doctor(s)</div>
          {(data.doctors || []).map((d, i) => (
            <div key={i} className="grid-4">
              <input placeholder="Name" value={d.name} onChange={(e) => updateDoctor(i, "name", e.target.value)} />
              <input placeholder="Hospital" value={d.hospital} onChange={(e) => updateDoctor(i, "hospital", e.target.value)} />
              <input placeholder="Phone" value={d.phone} onChange={(e) => updateDoctor(i, "phone", e.target.value)} />
              <input placeholder="Specialization" value={d.specialization} onChange={(e) => updateDoctor(i, "specialization", e.target.value)} />
              <button type="button" className="btn small danger" onClick={() => removeDoctor(i)}>Remove</button>
            </div>
          ))}
          <button type="button" className="btn" onClick={addDoctor}>+ Add Doctor</button>
        </div>

        <div className="fieldset">
          <div className="legend">Insurance Details</div>
          <div className="grid-3">
            <input placeholder="Policy No." value={data.insurance.policyNo} onChange={(e) => updateInsurance("policyNo", e.target.value)} />
            <input placeholder="Provider" value={data.insurance.provider} onChange={(e) => updateInsurance("provider", e.target.value)} />
            <input placeholder="Coverage Info" value={data.insurance.coverage} onChange={(e) => updateInsurance("coverage", e.target.value)} />
          </div>
        </div>

        <div className="actions">
          <button className="btn primary" type="submit">Save Deep Info</button>
          <span className="status">{status}</span>
        </div>
      </form>
    </div>
  );
}
