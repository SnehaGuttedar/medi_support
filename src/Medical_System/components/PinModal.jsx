import React, { useEffect, useState } from "react";
import { readPinHash, savePinHash } from "../services/firebase";
import { sha256 } from "../utils/hash";

export default function PinModal({ userKey, open, onClose, onUnlocked }) {
  const [mode, setMode] = useState("set"); // 'set' or 'enter'
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!open || !userKey) return;
    (async () => {
      const existing = await readPinHash(userKey);
      setMode(existing ? "enter" : "set");
    })();
  }, [open, userKey]);

  const handleSet = async () => {
    if (pin.length < 4) return setMessage("PIN must be at least 4 digits");
    if (pin !== confirmPin) return setMessage("PINs do not match");
    const hash = await sha256(pin);
    await savePinHash(userKey, hash);
    setMessage("PIN saved");
    onUnlocked && onUnlocked();
    onClose && onClose();
  };

  const handleEnter = async () => {
    const existing = await readPinHash(userKey);
    const hash = await sha256(pin);
    if (existing && existing === hash) {
      setMessage("");
      onUnlocked && onUnlocked();
      onClose && onClose();
    } else {
      setMessage("Incorrect PIN");
    }
  };

  if (!open) return null;

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h3>{mode === "set" ? "Set PIN for Deep Info" : "Enter PIN to Unlock"}</h3>
        <div className="form">
          <input
            type="password"
            inputMode="numeric"
            placeholder="Enter PIN"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
          />
          {mode === "set" && (
            <input
              type="password"
              inputMode="numeric"
              placeholder="Confirm PIN"
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value)}
            />
          )}
          {message && <div className="error">{message}</div>}
          <div className="actions">
            {mode === "set" ? (
              <button className="btn primary" onClick={handleSet}>Save PIN</button>
            ) : (
              <button className="btn primary" onClick={handleEnter}>Unlock</button>
            )}
            <button className="btn" onClick={onClose}>Cancel</button>
          </div>
        </div>
      </div>
    </div>
  );
}
