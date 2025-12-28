import React, { useEffect, useState } from "react";
import { readBasicInfo } from "../services/firebase";

export default function LoginModal({ open, onClose, onLogin }) {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [previewName, setPreviewName] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      setEmail("");
      setPhone("");
      setPreviewName("");
      setLoading(false);
    }
  }, [open]);

  useEffect(() => {
    let active = true;
    const fetchPreview = async () => {
      setPreviewName("");
      if (!email) return;
      try {
        setLoading(true);
        const basic = await readBasicInfo(email);
        if (active) setPreviewName(basic?.fullName || "");
      } catch {}
      finally { if (active) setLoading(false); }
    };
    fetchPreview();
    return () => { active = false; };
  }, [email]);

  if (!open) return null;

  const submit = (e) => {
    e.preventDefault();
    if (!email) return;
    onLogin && onLogin(email, phone);
    onClose && onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal">
        <h3>Sign in</h3>
        <form onSubmit={submit} className="form">
          <label>
            Email
            <input type="email" value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="you@example.com" required />
          </label>
          <label>
            Phone Number (optional)
            <input type="tel" value={phone} onChange={(e)=>setPhone(e.target.value)} placeholder="+91-XXXXXXXXXX" />
          </label>
          <div className="muted" style={{minHeight:18, marginTop:6}}>
            {loading ? "Checking..." : (email ? (previewName ? `Found: ${previewName}` : "No profile found yet; you can create one.") : "")}
          </div>
          <div className="actions" style={{justifyContent:'flex-end'}}>
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn primary">Continue</button>
          </div>
        </form>
      </div>
    </div>
  );
}
