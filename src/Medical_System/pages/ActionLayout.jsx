import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function ActionLayout({ title, children, right }){
  const navigate = useNavigate();
  return (
    <div className="container medical-theme">
      <header className="header">
        <div style={{display:'flex', alignItems:'center', gap:10}}>
          <button className="btn" onClick={()=>navigate('/')}>← Back</button>
          <div className="brand" style={{gap:8}}>
            <span className="logo" aria-hidden>🩺</span>
            <h1>{title}</h1>
          </div>
        </div>
        <div className="header-actions" style={{display:'flex', gap:8, alignItems:'center'}}>
          {right}
        </div>
      </header>
      <main className="page-main" style={{marginTop:8}}>
        {children}
      </main>
      <footer className="footer">
        <p>Privacy-first • Your data is stored securely in your Firebase project.</p>
      </footer>
    </div>
  );
}
