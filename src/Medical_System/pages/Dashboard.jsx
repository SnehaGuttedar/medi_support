import React, { useEffect, useMemo, useRef, useState } from "react";
import BasicInfoForm from "../components/BasicInfoForm";
import DeepInfoForm from "../components/DeepInfoForm";
import PinModal from "../components/PinModal";
import QRSection from "../components/QRSection";
import { subscribeUserData, userKeyFromEmail, logout as fbLogout, onAuthChanged } from "../services/firebase";
import Recommendations from "../components/Recommendations";
import MedicationReminders from "../components/MedicationReminders";
import MedicationLog from "../components/MedicationLog";
import Consultations from "../components/Consultations";
import HistoryExport from "../components/HistoryExport";
import LoginModal from "../components/LoginModal";
import UpdateProfileModal from "../components/UpdateProfileModal";
import FeatureCards from "../components/FeatureCards";

export default function Dashboard() {
  const [userKey, setUserKey] = useState("");
  const [userData, setUserData] = useState({});
  const [pinOpen, setPinOpen] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [basicDraft, setBasicDraft] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  // scroll targets
  const recRef = useRef(null);
  const remRef = useRef(null);
  const deepRef = useRef(null);
  const consultRef = useRef(null);
  const historyRef = useRef(null);
  const [pendingTarget, setPendingTarget] = useState(null);
  const [activeSection, setActiveSection] = useState(null); // 'reco' | 'rem' | 'deep' | 'consult' | 'history'

  useEffect(() => {
    const onDocClick = (e) => {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  useEffect(() => {
    if (!userKey) return;
    const unsub = subscribeUserData(userKey, (d) => setUserData(d || {}));
    return () => unsub && unsub();
  }, [userKey]);

  // restore login from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("loggedInEmail");
    if (saved) setEmail(saved);
    // also sync with Firebase auth if present
    const unsub = onAuthChanged((u) => {
      if (u?.email) {
        setEmail(u.email);
        localStorage.setItem("loggedInEmail", u.email);
      }
    });
    return () => unsub && unsub();
  }, []);

  // derive userKey from email
  useEffect(() => {
    if (!email) return setUserKey("");
    const k = userKeyFromEmail(email);
    setUserKey(k);
  }, [email]);

  const scrollTo = (ref) => {
    if (!ref?.current) return;
    try { ref.current.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch {}
  };

  const onUnlocked = () => {
    setUnlocked(true);
    // if there was a gated target requested, navigate now
    if (pendingTarget === 'deep') scrollTo(deepRef);
    if (pendingTarget === 'consult') scrollTo(consultRef);
    if (pendingTarget === 'history') scrollTo(historyRef);
    setPendingTarget(null);
  };

  const openSection = (section, ref, gated = false) => {
    if (gated && !unlocked) {
      setPendingTarget(section);
      setActiveSection(section);
      setPinOpen(true);
      return;
    }
    setActiveSection(section);
    // allow DOM to paint then scroll
    setTimeout(() => scrollTo(ref), 0);
  };

  const isLoggedIn = useMemo(() => !!email, [email]);
  const displayName = userData?.basic?.fullName || "";

  const doLogin = (e, phone) => {
    setEmail(e);
    localStorage.setItem("loggedInEmail", e);
    if (phone) {
      localStorage.setItem("loggedInPhone", phone);
    }
  };

  const doLogout = () => {
    localStorage.removeItem("loggedInEmail");
    setEmail("");
    setUserKey("");
    setUnlocked(false);
    try { fbLogout(); } catch {}
  };

  return (
    <div className="container medical-theme">
      <header className="header">
        <div className="brand">
          <span className="logo" aria-hidden>🩺</span>
          <h1>Medical Profile System</h1>
        </div>
        <div className="header-actions" style={{display:'flex', gap:8, alignItems:'center'}}>
          {!isLoggedIn ? (
            <button className="btn" onClick={() => setLoginOpen(true)}>Login</button>
          ) : (
            <>
              <div className="profile-menu" ref={menuRef}>
                <button
                  className="btn primary"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((v) => !v)}
                >
                  View Profile
                </button>
                {menuOpen && (
                  <div className="menu-panel" role="menu" style={{
                    minWidth: '320px', 
                    maxWidth: 'calc(100vw - 32px)',
                    maxHeight: '80vh', 
                    overflowY: 'auto', 
                    color: '#10223a',
                    right: 0,
                    left: '10px'
                  }}>
                    <div style={{padding: '12px', borderBottom: '1px solid #e0e0e0'}}>
                      <h4 style={{margin: '0 0 12px 0', fontSize: '1.1em', color: '#10223a'}}>Profile Details</h4>
                      
                      <div style={{marginBottom: '10px'}}>
                        <div style={{fontSize: '0.85em', color: '#666', marginBottom: '3px'}}>Full Name</div>
                        <div style={{fontWeight: '500', color: '#10223a', fontSize: '0.95em'}}>{userData?.basic?.fullName || 'Not provided'}</div>
                      </div>
                      
                      <div style={{marginBottom: '10px'}}>
                        <div style={{fontSize: '0.85em', color: '#666', marginBottom: '3px'}}>Email</div>
                        <div style={{fontWeight: '500', color: '#10223a', fontSize: '0.95em'}}>{email}</div>
                      </div>
                      
                      <div style={{marginBottom: '10px'}}>
                        <div style={{fontSize: '0.85em', color: '#666', marginBottom: '3px'}}>Phone Number</div>
                        <div style={{fontWeight: '500', color: '#10223a', fontSize: '0.95em'}}>{userData?.basic?.phone || 'Not provided'}</div>
                      </div>
                      
                      <div style={{marginBottom: '10px'}}>
                        <div style={{fontSize: '0.85em', color: '#666', marginBottom: '3px'}}>Address</div>
                        <div style={{color: '#10223a', fontSize: '0.95em'}}>{userData?.basic?.address || 'Not provided'}</div>
                      </div>
                      
                      <div style={{display: 'flex', gap: '12px', marginBottom: '10px'}}>
                        <div style={{flex: 1}}>
                          <div style={{fontSize: '0.85em', color: '#666', marginBottom: '3px'}}>Age</div>
                          <div style={{color: '#10223a', fontSize: '0.95em'}}>{userData?.basic?.age || 'Not provided'}</div>
                        </div>
                        <div style={{flex: 1}}>
                          <div style={{fontSize: '0.85em', color: '#666', marginBottom: '3px'}}>Blood Group</div>
                          <div style={{fontWeight: '500', color: userData?.basic?.bloodGroup ? '#d32f2f' : '#666', fontSize: '0.95em'}}>
                            {userData?.basic?.bloodGroup || 'Not provided'}
                          </div>
                        </div>
                      </div>
                      
                      <div style={{marginBottom: '10px'}}>
                        <div style={{fontSize: '0.85em', color: '#666', marginBottom: '3px'}}>Known Allergies</div>
                        <div style={{color: userData?.basic?.allergies ? '#d32f2f' : '#666', fontSize: '0.95em'}}>
                          {userData?.basic?.allergies || 'None'}
                        </div>
                      </div>
                      
                      <div style={{marginBottom: '10px'}}>
                        <div style={{fontSize: '0.85em', color: '#666', marginBottom: '4px'}}>Medical Conditions</div>
                        {userData?.basic?.conditions && userData.basic.conditions.length > 0 ? (
                          <div style={{display: 'flex', flexWrap: 'wrap', gap: '4px'}}>
                            {userData.basic.conditions.map(cond => (
                              <span key={cond} style={{
                                fontSize: '0.85em',
                                padding: '4px 10px',
                                backgroundColor: '#e3f2fd',
                                borderRadius: '12px',
                                color: '#1976d2'
                              }}>{cond}</span>
                            ))}
                          </div>
                        ) : (
                          <div style={{color: '#666', fontSize: '0.95em'}}>None</div>
                        )}
                      </div>
                      
                      {userData?.basic?.otherMedsList && userData.basic.otherMedsList.length > 0 && (
                        <div style={{marginBottom: '10px'}}>
                          <div style={{fontSize: '0.85em', color: '#666', marginBottom: '4px'}}>Other Conditions/Medications</div>
                          <div style={{display: 'flex', flexWrap: 'wrap', gap: '4px'}}>
                            {userData.basic.otherMedsList.map(med => (
                              <span key={med} style={{
                                fontSize: '0.85em',
                                padding: '4px 10px',
                                backgroundColor: '#fff3e0',
                                borderRadius: '12px',
                                color: '#e65100'
                              }}>{med}</span>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      <div style={{marginBottom: '10px'}}>
                        <div style={{fontSize: '0.85em', color: '#666', marginBottom: '3px'}}>Emergency Contact</div>
                        <div style={{fontWeight: '500', color: userData?.basic?.emergencyContact ? '#2e7d32' : '#666', fontSize: '0.95em'}}>
                          {userData?.basic?.emergencyContact || 'Not provided'}
                        </div>
                      </div>
                    </div>
                    <button className="menu-item" role="menuitem" onClick={() => { setProfileOpen(true); setMenuOpen(false); }}>Update Profile</button>
                    <button className="menu-item danger" role="menuitem" onClick={() => { setMenuOpen(false); doLogout(); }}>Logout</button>
                  </div>
                )}
              </div>
            </>
          )}
          <button className="btn primary pill lg shadow" onClick={() => setPinOpen(true)}>
            {userData?.pinHash ? "Unlock / Change PIN" : "Set PIN"}
          </button>
        </div>
      </header>

      {/* Show QR (public and deep) right under header after login */}
      {isLoggedIn && (
        <section style={{marginBottom:16}}>
          <QRSection
            userKey={userKey}
            basicInfo={userData?.basic}
            unlocked={unlocked}
            onRequireUnlock={() => setPinOpen(true)}
            useDeepIllustration
          />
          {/* Feature cards entry points */}
          <div style={{ marginTop: 16 }}>
            <FeatureCards
              onOpenDeep={() => openSection('deep', deepRef, true)}
              onShowRecommendations={() => openSection('reco', recRef)}
              onShowReminders={() => openSection('rem', remRef)}
              onShowConsultations={() => openSection('consult', consultRef, true)}
              onShowHistory={() => openSection('history', historyRef, true)}
            />
          </div>
        </section>
      )}

      <main className="grid-responsive">
        <section style={{ gridColumn: '1 / -1' }}>
          {activeSection === 'reco' && (
            <div ref={recRef} style={{marginTop:0}}>
              <Recommendations userKey={userKey} basic={basicDraft || userData?.basic} deep={userData?.deep} unlocked={unlocked} />
            </div>
          )}
          {activeSection === 'rem' && (
            <div ref={remRef} style={{marginTop:16}}>
              <MedicationReminders userKey={userKey} />
            </div>
          )}
        </section>
      </main>

      {(activeSection === 'deep' || activeSection === 'consult' || activeSection === 'history') && (
      <section className="deep-section" ref={deepRef}>
        <div className="card">
          <div className="deep-header">
            <h2 className="card-title">Deep Info Access</h2>
            {!unlocked ? (
              <button className="btn primary pill lg" onClick={() => setPinOpen(true)}>Enter PIN</button>
            ) : (
              <span className="badge success">Unlocked</span>
            )}
          </div>
          {!unlocked && <p className="muted">This section is protected. Click Enter PIN to view and edit your deep medical data.</p>}
        </div>
        {unlocked && (
          <>
            <DeepInfoForm userKey={userKey} basicInfo={userData?.basic} />
            <div style={{marginTop:16}}>
              <MedicationLog userKey={userKey} medications={userData?.deep?.medications || []} />
            </div>
            <div style={{marginTop:16}} ref={consultRef}>
              <Consultations userKey={userKey} doctors={userData?.deep?.doctors || []} />
            </div>
            <div style={{marginTop:16}} ref={historyRef}>
              <HistoryExport userKey={userKey} />
            </div>
          </>
        )}
      </section>
      )}

      <footer className="footer">
        <p>Privacy-first • Your data is stored securely in your Firebase project.</p>
      </footer>

      <PinModal userKey={userKey} open={pinOpen} onClose={() => setPinOpen(false)} onUnlocked={onUnlocked} />
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} onLogin={doLogin} />
      <UpdateProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} email={email} onUserKeyChange={setUserKey} onBasicChange={setBasicDraft} />
    </div>
  );
}
