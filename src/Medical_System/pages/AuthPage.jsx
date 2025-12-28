import React, { useEffect, useState } from "react";
import { loginWithEmail, registerWithEmail, writeBasicInfo, readBasicInfo, updateBasicInfo } from "../services/firebase";

const CONDITIONS = ["Diabetes","BP","Cardiac Issues","Asthma","Cancer","Other"];
// Simpler: free-text list of medications when "Other" is selected

export default function AuthPage({ onAuthed }) {
  const [mode, setMode] = useState("login"); // 'login' | 'register'
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [phone, setPhone] = useState('');
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Basic details for registration
  const [fullName, setFullName] = useState("");
  const [address, setAddress] = useState("");
  const [age, setAge] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [allergies, setAllergies] = useState("");
  const [conditions, setConditions] = useState([]);
  const [otherCondition, setOtherCondition] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  // Optional free-text medications when "Other" is selected
  const [otherMedsList, setOtherMedsList] = useState([]);
  const [medInput, setMedInput] = useState("");

  useEffect(() => { setError(""); }, [mode, email, password, confirm]);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!email || !password) { setError("Email and password are required"); return; }
    if (mode === 'register' && password !== confirm) { setError("Passwords do not match"); return; }
    try {
      setLoading(true);
  if (mode === 'register') {
        // Validate minimal basic info for a smoother experience
        if (!fullName) { setError("Please enter your full name"); setLoading(false); return; }
        await registerWithEmail(email, password);
        // Save basic profile into Realtime Database
        await writeBasicInfo(email, {
          fullName,
          email,
          phone,
          address,
          age,
          bloodGroup,
          allergies,
          conditions,
          otherCondition,
          otherMedsList,
          emergencyContact,
        });
      } else {
        await loginWithEmail(email, password);
        // If user provided phone, store it if missing or outdated
        if (phone) {
          try {
            const basic = await readBasicInfo(email);
            const norm = (s) => String(s || "").replace(/\D/g, "");
            const savedPhone = basic?.phone || basic?.emergencyContact || "";
            if (!norm(savedPhone) && norm(phone)) {
              await updateBasicInfo(email, { phone });
            }
          } catch { /* non-blocking */ }
        }
      }
      localStorage.setItem("loggedInEmail", email);
      onAuthed && onAuthed();
    } catch (e) {
      const map = {
        'auth/invalid-email': 'Invalid email address',
        'auth/user-not-found': 'No account found for this email',
        'auth/wrong-password': 'Incorrect password',
        'auth/invalid-credential': 'Incorrect email or password',
        'auth/too-many-requests': 'Too many attempts. Please wait and try again',
      };
      const code = e?.code || '';
      setError(map[code] || e.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const toggleCondition = (name) => {
    setConditions((prev) => prev.includes(name) ? prev.filter(c => c !== name) : [...prev, name]);
  };

  const addOtherMed = (e) => {
    e.preventDefault();
    const name = (medInput || "").trim();
    if (!name) return;
    setOtherMedsList((prev) => Array.from(new Set([...(prev||[]), name])));
    setMedInput("");
  };
  const removeOtherMed = (name) => setOtherMedsList((prev)=> (prev||[]).filter(x => x !== name));

  return (
    <div className="auth-wrap">
      <div className="auth-card auth-card--wide">
        <div className="auth-brand" style={{justifyContent:'space-between'}}>
          <div style={{display:'flex', alignItems:'center', gap:10}}>
            <span className="logo" aria-hidden>🩺</span>
            <h1>Medical System</h1>
          </div>
          <div className="auth-tabs">
            <button type="button" className={mode==='login'? 'tab active':'tab'} onClick={()=>setMode('login')}>Login</button>
            <button type="button" className={mode==='register'? 'tab active':'tab'} onClick={()=>setMode('register')}>Register</button>
          </div>

          {/* Simple login fields only */}
        </div>

        <form className="form" onSubmit={submit}>
            {mode==='login' && (
              <label>Phone Number<input type="tel" placeholder="+91XXXXXXXXXX" value={phone} onChange={(e)=>setPhone(e.target.value)} /></label>
            )}
            <label>Email<input type="email" value={email} onChange={(e)=>setEmail(e.target.value)} required /></label>
            <label>Password<input type="password" value={password} onChange={(e)=>setPassword(e.target.value)} required /></label>
            {mode==='register' && (
              <>
                <label>Confirm Password<input type="password" value={confirm} onChange={(e)=>setConfirm(e.target.value)} required /></label>
                <div className="grid-2">
                  <label>Full Name<input value={fullName} onChange={(e)=>setFullName(e.target.value)} required /></label>
                  <label>Age<input type="number" min="0" value={age} onChange={(e)=>setAge(e.target.value)} /></label>
                </div>
                <label>Phone Number<input type="tel" placeholder="+91-XXXXXXXXXX" value={phone} onChange={(e)=>setPhone(e.target.value)} /></label>
                <label>Address<input value={address} onChange={(e)=>setAddress(e.target.value)} /></label>
                <div className="grid-2">
                  <label>Blood Group
                    <select value={bloodGroup} onChange={(e)=>setBloodGroup(e.target.value)}>
                      <option value="">Select</option>
                      {["A+","A-","B+","B-","O+","O-","AB+","AB-"].map(b => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </label>
                  <label>Emergency Contact<input placeholder="+91-XXXXXXXXXX" value={emergencyContact} onChange={(e)=>setEmergencyContact(e.target.value)} /></label>
                </div>
                <label>Known Allergies<input placeholder="e.g., Penicillin, Peanuts" value={allergies} onChange={(e)=>setAllergies(e.target.value)} /></label>
                <div className="fieldset">
                  <div className="legend">Medical Conditions</div>
                  <div className="chips">
                    {CONDITIONS.map((c) => (
                      <label key={c} className={conditions.includes(c) ? "chip selected" : "chip"}>
                        <input type="checkbox" checked={conditions.includes(c)} onChange={()=>toggleCondition(c)} />{c}
                      </label>
                    ))}
                  </div>
                    {conditions.includes("Other") && (
                      <>
                        <div className="fieldset" style={{marginTop:10}}>
                        <div className="legend">Add Medications</div>
                          <div className="grid-2">
                            <label className="col-span-2">
                              <input
                                placeholder="Type a medication and press Add"
                                value={medInput}
                                onChange={(e)=>setMedInput(e.target.value)}
                                onKeyDown={(e)=>{ if(e.key==='Enter'){ e.preventDefault(); addOtherMed(e);} }}
                              />
                            </label>
                            <div className="actions" style={{margin:0}}>
                              <button className="btn" type="button" onClick={(e)=>addOtherMed(e)}>Add</button>
                            </div>
                          </div>
                        {(otherMedsList||[]).length>0 && (
                          <div className="chips" style={{marginTop:8}}>
                            {(otherMedsList||[]).map((m)=> (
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
              </>
            )}

            {error && <div className="error" role="alert">{error}</div>}
            <div className="actions">
              <button className="btn primary" type="submit" disabled={loading}>{loading? 'Please wait…' : (mode==='register' ? 'Create account' : 'Login')}</button>
            </div>
          </form>
          {/* No OTP/recaptcha — simple login fields only */}
      </div>
    </div>
  );
}
