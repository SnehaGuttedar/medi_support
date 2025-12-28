import React, { useEffect, useMemo, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { uploadQrPng, subscribeUserData, updateQrLinks } from "../services/firebase";

export default function QRSection({ userKey, basicInfo, unlocked, onRequireUnlock, showOnlyPublic = false, showOnlyDeep = false, useDeepIllustration = false, deepIllustrationUrl = 'https://mobisoftinfotech.com/resources/wp-content/uploads/2019/08/QR-codes-to-enhance-patient%E2%80%99s-outcomes-1.png' }) {
  const [saving, setSaving] = useState({ public:false, deep:false });
  const [baseUrl, setBaseUrl] = useState("");
  const [qrUrls, setQrUrls] = useState({ publicUrl: "", deepUrl: "", storedBase: "" });

  useEffect(() => {
    const envBase = process.env.REACT_APP_SHARE_BASE_URL;
    const stored = localStorage.getItem("qrBaseUrl");
    const fallback = (typeof window !== 'undefined' ? window.location.origin : "");
    const initial = stored || envBase || fallback;
    setBaseUrl(initial);
  }, []);

  useEffect(() => {
    if (!userKey) return;
    const unsub = subscribeUserData(userKey, (data) => {
      const qr = (data && data.qr) || {};
      setQrUrls({ publicUrl: qr.publicUrl || "", deepUrl: qr.deepUrl || "", storedBase: qr.baseUrl || "" });
    });
    return () => { if (typeof unsub === 'function') unsub(); };
  }, [userKey]);

  // If a base URL is stored in DB and our current base is empty/localhost, adopt it automatically
  useEffect(() => {
    if (!qrUrls.storedBase) return;
    const isLocal = /localhost|127\.|\[::1\]/.test(baseUrl || "");
    if (!baseUrl || isLocal) {
      setBaseUrl(qrUrls.storedBase);
      localStorage.setItem("qrBaseUrl", qrUrls.storedBase);
    }
  }, [qrUrls.storedBase]);

  const saveBaseUrl = () => {
    try {
      const u = new URL(baseUrl);
      const normalized = u.origin + (u.pathname && u.pathname !== "/" ? u.pathname.replace(/\/$/, '') : '');
      localStorage.setItem("qrBaseUrl", normalized);
      setBaseUrl(normalized);
    } catch(e) {
      alert("Please enter a valid URL, e.g., https://yourapp.web.app");
    }
  };

  const useCurrentOrigin = () => {
    const o = typeof window !== 'undefined' ? window.location.origin : '';
    localStorage.setItem("qrBaseUrl", o);
    setBaseUrl(o);
  };

  // Build URL payloads so scans open the app routes
  const publicUrl = useMemo(() => {
    if (!userKey) return "";
    const root = (baseUrl || '').replace(/\/$/, '');
    return `${root}/#/public/${userKey}`;
  }, [baseUrl, userKey]);

  const deepUrl = useMemo(() => {
    if (!userKey) return "";
    const root = (baseUrl || '').replace(/\/$/, '');
    return `${root}/#/deep/${userKey}`;
  }, [baseUrl, userKey]);

  // Save share links to DB whenever they change
  useEffect(() => {
    if (!userKey) return;
    if (!publicUrl && !deepUrl) return;
    updateQrLinks(userKey, {
      publicLink: publicUrl || null,
      deepLink: deepUrl || null,
      baseUrl: baseUrl || null,
    }).catch(()=>{});
  }, [userKey, publicUrl, deepUrl, baseUrl]);

  // Helper to save a QR image by canvas id
  const saveCanvasById = async (canvasId, type) => {
    const canvas = document.getElementById(canvasId);
    if (!canvas || !canvas.toBlob) return false;
    return new Promise((resolve) => {
      canvas.toBlob(async (blob) => {
        if (!blob) return resolve(false);
        try {
          await uploadQrPng(userKey, type, blob);
          resolve(true);
        } catch (e) { console.error(e); resolve(false); }
      });
    });
  };

  // Auto-save/refresh Public QR when base URL is valid and image missing or base changed
  useEffect(() => {
    if (!userKey) return;
    if (!publicUrl) return;
    if (/localhost|127\.|\[::1\]/.test(baseUrl)) return; // skip localhost
    const needsSave = !qrUrls.publicUrl || (qrUrls.storedBase && qrUrls.storedBase !== baseUrl);
    if (!needsSave) return;
    // ensure canvas is rendered first
    const id = requestAnimationFrame(async () => {
      await saveCanvasById('qr-public', 'public');
    });
    return () => cancelAnimationFrame(id);
  }, [userKey, publicUrl, baseUrl, qrUrls.publicUrl, qrUrls.storedBase]);

  // Auto-save/refresh Deep QR once after unlock when image missing or base changed
  useEffect(() => {
    if (!userKey || !unlocked) return;
    if (!deepUrl) return;
    if (/localhost|127\.|\[::1\]/.test(baseUrl)) return; // skip localhost
    const needsSave = !qrUrls.deepUrl || (qrUrls.storedBase && qrUrls.storedBase !== baseUrl);
    if (!needsSave) return;
    const id = requestAnimationFrame(async () => {
      await saveCanvasById('qr-deep', 'deep');
    });
    return () => cancelAnimationFrame(id);
  }, [userKey, unlocked, deepUrl, baseUrl, qrUrls.deepUrl, qrUrls.storedBase]);

  const downloadPng = (id, filename) => {
    const canvas = document.getElementById(id);
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
  };

  return (
    <div className="card">
      <h2 className="card-title">QR Codes</h2>
      {/* Share Base URL UI removed as requested; the app now uses the deployed base from env/DB automatically */}
      <div className="grid-2 qr-grid">
        {!showOnlyDeep && (
        <div className="qr-block">
          <h4>Public Health Info</h4>
          {qrUrls.publicUrl ? (
            <>
              <img src={qrUrls.publicUrl} alt="Public QR" width={180} height={180} style={{imageRendering:'pixelated'}} />
              <div className="muted" style={{wordBreak:'break-all', marginTop:6}}>{publicUrl}</div>
            </>
          ) : publicUrl ? (
            <>
              <QRCodeCanvas id="qr-public" value={publicUrl} size={180} includeMargin />
              <button className="btn small" onClick={() => downloadPng("qr-public", "public-health-qr.png")}>
                Download PNG
              </button>
              <button className="btn small" disabled={!userKey || saving.public || /localhost|127\.0\.0\.1/.test(baseUrl)} title={/localhost|127\.0\.0\.1/.test(baseUrl) ? 'Set a deployed base URL before saving' : ''} onClick={async () => {
                try {
                  setSaving(s => ({...s, public:true}));
                  await saveCanvasById('qr-public','public');
                  alert('Public QR saved to cloud qrcodes folder');
                  setSaving(s => ({...s, public:false}));
                } catch (e) { console.error(e); setSaving(s => ({...s, public:false})); }
              }}>Save Public QR</button>
              <div className="muted" style={{wordBreak:'break-all'}}>{publicUrl}</div>
            </>
          ) : (
            <p>Complete Basic Info to generate</p>
          )}
        </div>
        )}
        {!showOnlyPublic && (
        <div className="qr-block">
          {useDeepIllustration ? (
            <div style={{textAlign:'center'}}>
              <img src={deepIllustrationUrl} alt="Deep data illustration" style={{width:320, height:240, objectFit:'contain', borderRadius:16, border:'1px solid var(--border)', boxShadow:'0 10px 24px rgba(0,0,0,0.12)'}} />
            </div>
          ) : (
            <>
              <h4>Deep Data (PIN required)</h4>
              {!userKey ? (
                <p>Save Basic Info to get user key</p>
              ) : !unlocked ? (
                <div>
                  <p className="muted">Enter PIN to reveal QR</p>
                  <button className="btn primary" type="button" onClick={onRequireUnlock}>Enter PIN</button>
                </div>
              ) : (
                <>
                  {qrUrls.deepUrl ? (
                    <>
                      <img src={qrUrls.deepUrl} alt="Deep QR" width={180} height={180} style={{imageRendering:'pixelated'}} />
                      <div className="muted" style={{wordBreak:'break-all', marginTop:6}}>{deepUrl}</div>
                    </>
                  ) : (
                    <>
                      <QRCodeCanvas id="qr-deep" value={deepUrl} size={180} includeMargin />
                      <button className="btn small" onClick={() => downloadPng("qr-deep", "deep-data-qr.png")}>
                        Download PNG
                      </button>
                      <button className="btn small" disabled={saving.deep || /localhost|127\.0\.0\.1/.test(baseUrl)} title={/localhost|127\.0\.0\.1/.test(baseUrl) ? 'Set a deployed base URL before saving' : ''} onClick={async () => {
                        try {
                          setSaving(s => ({...s, deep:true}));
                          await saveCanvasById('qr-deep','deep');
                          alert('Deep QR saved to cloud qrcodes folder');
                          setSaving(s => ({...s, deep:false}));
                        } catch (e) { console.error(e); setSaving(s => ({...s, deep:false})); }
                      }}>Save Deep QR</button>
                      <div className="muted" style={{wordBreak:'break-all'}}>{deepUrl}</div>
                    </>
                  )}
                </>
              )}
            </>
          )}
        </div>
        )}
      </div>
      <p className="muted">Tip: Print the public QR on a card or phone lock screen for emergencies.</p>
    </div>
  );
}
