import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { readPinHash, subscribeUserData } from "../services/firebase";
import { sha256 } from "../utils/hash";

export default function DeepAccess() {
  const { key } = useParams();
  const [basic, setBasic] = useState(null);
  const [status, setStatus] = useState("");
  const [pin, setPin] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [deep, setDeep] = useState(null);
  const [viewer, setViewer] = useState({ open:false, src:"", name:"" });

  useEffect(() => {
    if (!key) return;
    const unsub = subscribeUserData(key, (d) => setBasic(d?.basic || null));
    return () => unsub && unsub();
  }, [key]);

  const handleUnlock = async () => {
    setStatus("");
    try {
      const saved = await readPinHash(key);
      if (!saved) {
        setStatus("PIN not set for this profile.");
        return;
      }
      const hash = await sha256(pin);
      if (hash !== saved) {
        setStatus("Incorrect PIN");
        return;
      }
  setUnlocked(true);
  // Subscribe in real-time to deep info updates
  const unsub = subscribeUserData(key, (d) => setDeep(d?.deep || {}));
  // store unsub on window for this simple page to avoid memory leak on navigation
  window.__deep_unsub && window.__deep_unsub();
  window.__deep_unsub = unsub;
    } catch (e) {
      setStatus("Error unlocking");
      console.error(e);
    }
  };

  return (
    <div className="container">
      <div className="card">
        <h2 className="card-title">Secure Medical Records</h2>
        {basic && (
          <div className="basic-summary" style={{marginBottom:12}}>
            <strong>{basic.fullName}</strong> • {basic.bloodGroup} • EC: {basic.emergencyContact}
          </div>
        )}
        {!unlocked ? (
          <div className="form">
            <input type="password" inputMode="numeric" placeholder="Enter PIN" value={pin} onChange={(e)=>setPin(e.target.value)} />
            <div className="actions">
              <button className="btn primary" onClick={handleUnlock}>Unlock</button>
              {status && <span className="status">{status}</span>}
            </div>
          </div>
        ) : (
          <div>
            <div className="fieldset">
              <div className="legend">Prescription Uploads</div>
              {(deep?.prescriptions || []).length ? (
                <div className="file-list">
                  {(deep.prescriptions || []).map((f, i)=> {
                    const isImg = (f?.type || "").startsWith("image/");
                    const isPdf = (f?.type === 'application/pdf') || /\.pdf$/i.test(f?.name||'');
                    return (
                      <div key={i} className="file-item" style={{display:'block'}}>
                        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', gap:8}}>
                          <div>
                            <strong>{f.name}</strong>
                            {f.description ? <div className="muted">{f.description}</div> : null}
                          </div>
                          <div style={{display:'flex', gap:8}}>
                            <a className="btn small" href={f.dataUrl} target="_blank" rel="noreferrer">Open</a>
                            {isImg && <button className="btn small" onClick={()=>setViewer({open:true, src:f.dataUrl, name:f.name})}>Preview</button>}
                          </div>
                        </div>
                        {isImg && (
                          <img src={f.dataUrl} alt={f.name} style={{marginTop:6, maxWidth:'100%', borderRadius:8, border:'1px solid var(--border)'}} />
                        )}
                        {isPdf && !isImg && (
                          <div className="muted" style={{marginTop:6}}>PDF preview may open in a new tab depending on your device.</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : <div className="muted">No prescriptions uploaded</div>}
            </div>

            <div className="fieldset">
              <div className="legend">Scanning Reports</div>
              {(deep?.reports || []).length ? (
                <div className="file-list">
                  {(deep.reports || []).map((f, i)=> {
                    const isImg = (f?.type || "").startsWith("image/");
                    const isPdf = (f?.type === 'application/pdf') || /\.pdf$/i.test(f?.name||'');
                    return (
                      <div key={i} className="file-item" style={{display:'block'}}>
                        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', gap:8}}>
                          <div>
                            <strong>{f.name}</strong>
                            {f.description ? <div className="muted">{f.description}</div> : null}
                          </div>
                          <div style={{display:'flex', gap:8}}>
                            <a className="btn small" href={f.dataUrl} target="_blank" rel="noreferrer">Open</a>
                            {isImg && <button className="btn small" onClick={()=>setViewer({open:true, src:f.dataUrl, name:f.name})}>Preview</button>}
                          </div>
                        </div>
                        {isImg && (
                          <img src={f.dataUrl} alt={f.name} style={{marginTop:6, maxWidth:'100%', borderRadius:8, border:'1px solid var(--border)'}} />
                        )}
                        {isPdf && !isImg && (
                          <div className="muted" style={{marginTop:6}}>PDF preview may open in a new tab depending on your device.</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : <div className="muted">No reports uploaded</div>}
            </div>

            <div className="fieldset">
              <div className="legend">Current Medication</div>
              {(deep?.medications || []).length ? (
                <div>
                  {(deep.medications || []).map((m,i)=> (
                    <div key={i} className="file-item">{m.name} • {m.dose} • {m.frequency} • {m.start || '—'} to {m.end || '—'}</div>
                  ))}
                </div>
              ) : <div className="muted">No medications listed</div>}
            </div>

            <div className="fieldset">
              <div className="legend">Consulting Doctors</div>
              {(deep?.doctors || []).length ? (
                <div>
                  {(deep.doctors || []).map((d,i)=> (
                    <div key={i} className="file-item">{d.name} • {d.hospital} • {d.phone} • {d.specialization}</div>
                  ))}
                </div>
              ) : <div className="muted">No doctors listed</div>}
            </div>

            <div className="fieldset">
              <div className="legend">Insurance</div>
              <div className="file-item">{deep?.insurance?.policyNo || '—'} • {deep?.insurance?.provider || '—'} • {deep?.insurance?.coverage || '—'}</div>
            </div>
          </div>
        )}
      </div>
      {viewer.open && (
        <div className="modal-backdrop" onClick={()=>setViewer({open:false, src:"", name:""})}>
          <div className="modal lg" onClick={(e)=>e.stopPropagation()}>
            <h3>{viewer.name}</h3>
            <img src={viewer.src} alt={viewer.name} style={{maxWidth:'100%'}} />
            <div className="actions">
              <button className="btn" onClick={()=>setViewer({open:false, src:"", name:""})}>Close</button>
              <a className="btn primary" href={viewer.src} download>Download</a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
