import React from "react";
import BasicInfoForm from "./BasicInfoForm";

export default function UpdateProfileModal({ open, onClose, email, onUserKeyChange, onBasicChange }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal lg">
        <div className="modal-header" style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
          <h3 style={{margin:0}}>Update Profile</h3>
          <button className="btn" onClick={onClose} aria-label="Close">Close</button>
        </div>
        <div className="modal-body">
          <BasicInfoForm initialEmail={email} onUserKeyChange={onUserKeyChange} onBasicChange={onBasicChange} />
        </div>
      </div>
    </div>
  );
}
