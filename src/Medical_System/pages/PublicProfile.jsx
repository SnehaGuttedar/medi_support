import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { subscribeUserData } from "../services/firebase";
import { emergencyConfig } from "../services/firebaseConfig";
import { sendEmergencySMS } from "../services/emergency";

function PublicProfileInner() {
  const { key } = useParams();
  const [basic, setBasic] = useState(null);
  const [loc, setLoc] = useState({ enabled: false, url: "" });
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!key) return;
    const unsub = subscribeUserData(key, (d) => setBasic(d?.basic || null));
    return () => unsub && unsub();
  }, [key]);

  // Build emergency message and contact regardless of render branch (keep hooks in stable order)
  const contact = useMemo(() => ((basic?.emergencyContact || "").replace(/\s/g, "")), [basic]);
  const baseText = useMemo(() => {
    const name = basic?.fullName || 'Patient';
    const locationText = loc.enabled && loc.url ? `\nLocation: ${loc.url}` : '';
    return `Emergency alert for ${name}. Please respond immediately.${locationText}`;
  }, [basic, loc]);

  useEffect(() => { setMsg(baseText); }, [baseText]);

  const enableLocation = () => {
    if (!navigator.geolocation) return alert('Geolocation not supported on this device');
    navigator.geolocation.getCurrentPosition((pos) => {
      const { latitude, longitude } = pos.coords;
      const url = `https://maps.google.com/?q=${latitude},${longitude}`;
      setLoc({ enabled: true, url });
    }, () => alert('Unable to fetch location'));
  };

  const smsHref = `sms:${contact}?&body=${encodeURIComponent(msg)}`;
  const telHref = `tel:${contact}`;
  const waHref = `https://wa.me/${contact.replace(/[^0-9]/g,'')}?text=${encodeURIComponent(msg)}`;
  const canUseApi = Boolean(emergencyConfig?.smsApiUrl);

  const sendViaApi = async () => {
    try {
      setSending(true);
      await sendEmergencySMS(contact, msg);
      alert('SMS sent via API');
    } catch (e) {
      console.error(e);
      alert('Failed to send via API. Try device SMS instead.');
    } finally {
      setSending(false);
    }
  };


  return (
    <div className="container">
      <div className="card">
        {!basic ? (
          <p>Profile not found or no basic info saved yet.</p>
        ) : (
          <>
            <h2 className="card-title"> Medisupport Profile (Public)</h2>
            <div className="basic-summary" style={{marginBottom:12}}>
              <strong>{basic.fullName}</strong>
              <div>Blood Group: {basic.bloodGroup || '—'}</div>
              <div>Age: {basic.age || '—'}</div>
              <div>Emergency Contact: {basic.emergencyContact || '—'}</div>
              {basic.email && <div>Email: {basic.email}</div>}
              {basic.address && <div>Address: {basic.address}</div>}
            </div>

            {contact ? (
              <div className="fieldset">
                <div className="legend">Emergency Actions</div>
                <div className="actions" style={{flexWrap:'wrap', gap:8}}>
                  <a className="btn primary" href={telHref}>Call Contact</a>
                  <a className="btn" href={smsHref}>SMS (device)</a>
                  <a className="btn" href={waHref} target="_blank" rel="noreferrer">WhatsApp</a>
                  {canUseApi && <button className="btn" onClick={sendViaApi} disabled={sending}>{sending? 'Sending...' : 'Send SMS via API'}</button>}
                </div>
                <div style={{marginTop:8}}>
                  <button className="btn small" onClick={enableLocation}>Include My Location</button>
                  <textarea rows={3} style={{width:'100%', marginTop:8}} value={msg} onChange={(e)=>setMsg(e.target.value)} />
                </div>
              </div>
            ) : (
              <div className="muted">No emergency contact is saved.</div>
            )}

            <div className="fieldset">
              <div className="legend">Allergies</div>
              <div>{basic.allergies || 'None recorded'}</div>
            </div>
            <div className="fieldset">
              <div className="legend">Known Conditions</div>
              <div>{(basic.conditions || []).join(', ') || 'None recorded'}</div>
            </div>
            <p className="muted">This page intentionally shows non-sensitive data only.</p>
          </>
        )}
      </div>
    </div>
  );
}

// Export normal component (router will be provided in App)
export default PublicProfileInner;
