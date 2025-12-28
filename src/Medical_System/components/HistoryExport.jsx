import React, { useEffect, useMemo, useState } from "react";
import { readHistory, readUserByKey, readReminders } from "../services/firebase";
import { generateRecommendations } from "../utils/recommendations";

export default function HistoryExport({ userKey }) {
  const [history, setHistory] = useState({});
  const [user, setUser] = useState({});
  const [reminders, setReminders] = useState({});
  const [viewer, setViewer] = useState({ open: false, src: "", name: "", type: "" });

  useEffect(() => {
    if (!userKey) return;
    (async () => {
      const [h, u, r] = await Promise.all([
        readHistory(userKey),
        readUserByKey(userKey),
        readReminders(userKey),
      ]);
      setHistory(h || {});
      setUser(u || {});
      setReminders(r || {});
    })();
  }, [userKey]);

  const recommendations = useMemo(() => {
    return generateRecommendations(user?.basic || {}, user?.deep || {});
  }, [user]);

  const flatten = useMemo(() => {
    const rows = [];
    const pushRows = (type, obj) => {
      Object.values(obj || {}).forEach((e) => rows.push({ type, ts: e.ts || e.timeISO || "", ...e }));
    };

    // Profile summary
    if (user?.basic) {
      const b = user.basic;
      rows.push({ type: 'profile', ts: new Date().toISOString(), date: '', name: b.fullName, dose: '', frequency: '', doctorName: '', hospital: '', notes: `Blood ${b.bloodGroup || ''}; Age ${b.age || ''}; EC ${b.emergencyContact || ''}` });
    }

    // Current medications
    (user?.deep?.medications || []).forEach((m) => {
      rows.push({ type: 'medication(current)', ts: '', date: `${m.start || ''}${m.end?`→${m.end}`:''}`, name: m.name, dose: m.dose, frequency: m.frequency });
    });
    // Doctors
    (user?.deep?.doctors || []).forEach((d) => {
      rows.push({ type: 'doctor', ts: '', date: '', name: d.name, dose: '', frequency: '', doctorName: d.name, hospital: d.hospital, notes: d.specialization });
    });
    // Insurance
    if (user?.deep?.insurance) {
      const ins = user.deep.insurance;
      rows.push({ type: 'insurance', ts: '', date: '', name: ins.policyNo, dose: '', frequency: '', doctorName: '', hospital: ins.provider, notes: ins.coverage });
    }
    // Reminders
    Object.values(reminders || {}).forEach((r) => {
      rows.push({ type: `reminder:${r.type || 'generic'}`, ts: r.createdAt || '', date: r.dueDate || '', name: r.title || r.name || '', dose: '', frequency: r.frequency || '' });
    });

    // History streams
    pushRows('intake', history.medicationIntake || {});
    pushRows('uploads', history.uploads || {});
    pushRows('consultations', history.consultations || {});
    return rows;
  }, [history, user, reminders]);

  const exportCSV = () => {
    const basic = user?.basic || {};
    const deep = user?.deep || {};
    const lines = [];
    
    // Header
    lines.push("MEDICAL PROFILE EXPORT");
    lines.push("Generated: " + new Date().toLocaleString());
    lines.push("");
    
    // Basic Info
    lines.push("BASIC INFORMATION");
    lines.push(`Name,${basic.fullName || ''}`);
    lines.push(`Email,${basic.email || ''}`);
    lines.push(`Phone,${basic.phone || ''}`);
    lines.push(`Age,${basic.age || ''}`);
    lines.push(`Blood Group,${basic.bloodGroup || ''}`);
    lines.push(`Address,${basic.address || ''}`);
    lines.push(`Emergency Contact,${basic.emergencyContact || ''}`);
    lines.push(`Allergies,${basic.allergies || ''}`);
    lines.push(`Conditions,${(basic.conditions || []).join('; ')}`);
    if (basic.otherMedsList && basic.otherMedsList.length) {
      lines.push(`Other Medications,${basic.otherMedsList.join('; ')}`);
    }
    lines.push("");
    
    // Recommendations
    lines.push("HEALTH RECOMMENDATIONS");
    if (recommendations.general && recommendations.general.length) {
      lines.push("General");
      recommendations.general.forEach(g => lines.push(`,"${g.replace(/"/g,'""')}"`));
    }
    lines.push("Diet");
    recommendations.diet.forEach(d => lines.push(`,"${d.replace(/"/g,'""')}"`));
    lines.push("Physical Activity");
    recommendations.activity.forEach(a => lines.push(`,"${a.replace(/"/g,'""')}"`));
    lines.push("Medication Safety");
    recommendations.medSafety.forEach(m => lines.push(`,"${m.replace(/"/g,'""')}"`));
    if (recommendations.tests && recommendations.tests.length) {
      lines.push("Periodic Tests");
      recommendations.tests.forEach(t => lines.push(`,"${t.title} - ${t.frequency}"`));
    }
    lines.push("");
    
    // Deep Info
    if (deep.medications && deep.medications.length) {
      lines.push("CURRENT MEDICATIONS");
      lines.push("Name,Dose,Frequency,Start,End");
      deep.medications.forEach(m => {
        lines.push(`"${(m.name||'').replace(/"/g,'""')}","${(m.dose||'').replace(/"/g,'""')}","${(m.frequency||'').replace(/"/g,'""')}",${m.start||''},${m.end||''}`);
      });
      lines.push("");
    }
    
    if (deep.doctors && deep.doctors.length) {
      lines.push("CONSULTING DOCTORS");
      lines.push("Name,Hospital,Phone,Specialization");
      deep.doctors.forEach(d => {
        lines.push(`"${(d.name||'').replace(/"/g,'""')}","${(d.hospital||'').replace(/"/g,'""')}","${(d.phone||'').replace(/"/g,'""')}","${(d.specialization||'').replace(/"/g,'""')}"`);
      });
      lines.push("");
    }
    
    if (deep.insurance && deep.insurance.policyNo) {
      lines.push("INSURANCE");
      lines.push(`Policy Number,${deep.insurance.policyNo || ''}`);
      lines.push(`Provider,${deep.insurance.provider || ''}`);
      lines.push(`Coverage,${deep.insurance.coverage || ''}`);
      lines.push("");
    }
    
    // Consultations
    const consultRows = Object.values(history.consultations || {}).sort((a,b)=> (a.date||'').localeCompare(b.date||''));
    if (consultRows.length) {
      lines.push("CONSULTATION HISTORY");
      lines.push("Date,Doctor,Hospital,Notes");
      consultRows.forEach(c => {
        lines.push(`${c.date||''},"${(c.doctorName||'').replace(/"/g,'""')}","${(c.hospital||'').replace(/"/g,'""')}","${(c.notes||'').replace(/"/g,'""')}"`);
      });
      lines.push("");
    }
    
    // Medication Intake History
    const intakeRows = Object.values(history.medicationIntake || {}).sort((a,b)=> (a.timeISO||'').localeCompare(b.timeISO||''));
    if (intakeRows.length) {
      lines.push("MEDICATION INTAKE LOG");
      lines.push("Date/Time,Medication,Dose,Notes");
      intakeRows.forEach(intake => {
        lines.push(`${intake.timeISO||''},"${(intake.name||'').replace(/"/g,'""')}","${(intake.dose||'').replace(/"/g,'""')}","${(intake.notes||'').replace(/"/g,'""')}"`);
      });
      lines.push("");
    }
    
    // Reminders
    const reminderRows = Object.values(reminders || {});
    if (reminderRows.length) {
      lines.push("REMINDERS");
      lines.push("Title,Due Date,Frequency,Type,Status");
      reminderRows.forEach(r => {
        lines.push(`"${(r.title||r.name||'').replace(/"/g,'""')}",${r.dueDate||''},${r.frequency||''},${r.type||''},${r.status||''}`);
      });
      lines.push("");
    }
    
    const blob = new Blob([lines.join("\n")], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'medical_profile_export.csv';
    a.click();
  };

  const exportPDF = async () => {
    try {
      const { jsPDF } = await import('jspdf');
      const autoTable = (await import('jspdf-autotable')).default;
      const doc = new jsPDF();
      const basic = user?.basic || {};
      const deep = user?.deep || {};
      let y = 10;
      
      // Title
      doc.setFontSize(18);
      doc.setTextColor(30, 136, 229);
      doc.text('Medical Profile', 14, y);
      y += 8;
      doc.setFontSize(9);
      doc.setTextColor(100, 100, 100);
      doc.text('Generated: ' + new Date().toLocaleString(), 14, y);
      y += 10;
      doc.setTextColor(0, 0, 0);
      
      // Basic Info
      doc.setFontSize(14);
      doc.setTextColor(30, 136, 229);
      doc.text('Basic Information', 14, y);
      y += 6;
      doc.setTextColor(0, 0, 0);
      const basicData = [
        ['Name', basic.fullName || 'Not provided'],
        ['Email', basic.email || 'Not provided'],
        ['Phone', basic.phone || 'Not provided'],
        ['Age', basic.age || 'Not provided'],
        ['Blood Group', basic.bloodGroup || 'Not provided'],
        ['Address', basic.address || 'Not provided'],
        ['Emergency Contact', basic.emergencyContact || 'Not provided'],
        ['Known Allergies', basic.allergies || 'None'],
        ['Medical Conditions', (basic.conditions || []).join(', ') || 'None'],
      ];
      if (basic.otherMedsList && basic.otherMedsList.length) {
        basicData.push(['Other Medications', basic.otherMedsList.join(', ')]);
      }
      autoTable(doc, {
        body: basicData,
        startY: y,
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 3 },
        margin: { left: 14, right: 14 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50 } },
      });
      y = doc.lastAutoTable.finalY + 8;
      
      // Recommendations
      if (y > 240) { doc.addPage(); y = 10; }
      doc.setFontSize(14);
      doc.setTextColor(30, 136, 229);
      doc.text('Health Recommendations', 14, y);
      y += 6;
      doc.setTextColor(0, 0, 0);
      const recoData = [];
      if (recommendations.general && recommendations.general.length) {
        recoData.push(['General', recommendations.general.join('; ')]);
      }
      recoData.push(['Diet', recommendations.diet.join('; ')]);
      recoData.push(['Physical Activity', recommendations.activity.join('; ')]);
      recoData.push(['Medication Safety', recommendations.medSafety.join('; ')]);
      if (recommendations.tests && recommendations.tests.length) {
        recoData.push(['Periodic Tests', recommendations.tests.map(t => `${t.title} (${t.frequency})`).join('; ')]);
      }
      autoTable(doc, {
        body: recoData,
        startY: y,
        theme: 'grid',
        styles: { fontSize: 9, cellPadding: 3 },
        margin: { left: 14, right: 14 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50 } },
      });
      y = doc.lastAutoTable.finalY + 8;
      
      // Current Medications
      if (deep.medications && deep.medications.length) {
        if (y > 240) { doc.addPage(); y = 10; }
        doc.setFontSize(14);
        doc.setTextColor(30, 136, 229);
        doc.text('Current Medications', 14, y);
        y += 6;
        doc.setTextColor(0, 0, 0);
        autoTable(doc, {
          head: [['Name', 'Dose', 'Frequency', 'Start', 'End']],
          body: deep.medications.map(m => [m.name||'', m.dose||'', m.frequency||'', m.start||'', m.end||'']),
          startY: y,
          theme: 'grid',
          styles: { fontSize: 9, cellPadding: 3 },
          margin: { left: 14, right: 14 },
        });
        y = doc.lastAutoTable.finalY + 8;
      }
      
      // Consulting Doctors
      if (deep.doctors && deep.doctors.length) {
        if (y > 240) { doc.addPage(); y = 10; }
        doc.setFontSize(14);
        doc.setTextColor(30, 136, 229);
        doc.text('Consulting Doctors', 14, y);
        y += 6;
        doc.setTextColor(0, 0, 0);
        autoTable(doc, {
          head: [['Name', 'Hospital', 'Phone', 'Specialization']],
          body: deep.doctors.map(d => [d.name||'', d.hospital||'', d.phone||'', d.specialization||'']),
          startY: y,
          theme: 'grid',
          styles: { fontSize: 9, cellPadding: 3 },
          margin: { left: 14, right: 14 },
        });
        y = doc.lastAutoTable.finalY + 8;
      }
      
      // Insurance
      if (deep.insurance && deep.insurance.policyNo) {
        if (y > 260) { doc.addPage(); y = 10; }
        doc.setFontSize(14);
        doc.setTextColor(30, 136, 229);
        doc.text('Insurance', 14, y);
        y += 6;
        doc.setTextColor(0, 0, 0);
        autoTable(doc, {
          body: [
            ['Policy Number', deep.insurance.policyNo || ''],
            ['Provider', deep.insurance.provider || ''],
            ['Coverage', deep.insurance.coverage || ''],
          ],
          startY: y,
          theme: 'grid',
          styles: { fontSize: 9, cellPadding: 3 },
          margin: { left: 14, right: 14 },
          columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50 } },
        });
        y = doc.lastAutoTable.finalY + 8;
      }
      
      // Consultations
      const consultRows = Object.values(history.consultations || {}).sort((a,b)=> (a.date||'').localeCompare(b.date||''));
      if (consultRows.length) {
        if (y > 240) { doc.addPage(); y = 10; }
        doc.setFontSize(14);
        doc.setTextColor(30, 136, 229);
        doc.text('Consultation History', 14, y);
        y += 6;
        doc.setTextColor(0, 0, 0);
        autoTable(doc, {
          head: [['Date', 'Doctor', 'Hospital', 'Notes']],
          body: consultRows.map(c => [c.date||'', c.doctorName||'', c.hospital||'', c.notes||'']),
          startY: y,
          theme: 'grid',
          styles: { fontSize: 9, cellPadding: 3 },
          margin: { left: 14, right: 14 },
        });
        y = doc.lastAutoTable.finalY + 8;
      }
      
      // Medication Intake Log
      const intakeRows = Object.values(history.medicationIntake || {}).sort((a,b)=> (a.timeISO||'').localeCompare(b.timeISO||''));
      if (intakeRows.length) {
        if (y > 240) { doc.addPage(); y = 10; }
        doc.setFontSize(14);
        doc.setTextColor(30, 136, 229);
        doc.text('Medication Intake Log', 14, y);
        y += 6;
        doc.setTextColor(0, 0, 0);
        autoTable(doc, {
          head: [['Date/Time', 'Medication', 'Dose', 'Notes']],
          body: intakeRows.slice(0, 50).map(intake => [
            intake.timeISO ? new Date(intake.timeISO).toLocaleString() : '',
            intake.name||'',
            intake.dose||'',
            intake.notes||''
          ]),
          startY: y,
          theme: 'grid',
          styles: { fontSize: 9, cellPadding: 3 },
          margin: { left: 14, right: 14 },
        });
        y = doc.lastAutoTable.finalY + 8;
      }
      
      // Reminders
      const reminderRows = Object.values(reminders || {});
      if (reminderRows.length) {
        if (y > 240) { doc.addPage(); y = 10; }
        doc.setFontSize(14);
        doc.setTextColor(30, 136, 229);
        doc.text('Reminders', 14, y);
        y += 6;
        doc.setTextColor(0, 0, 0);
        autoTable(doc, {
          head: [['Title', 'Due Date', 'Frequency', 'Type', 'Status']],
          body: reminderRows.map(r => [r.title||r.name||'', r.dueDate||'', r.frequency||'', r.type||'', r.status||'pending']),
          startY: y,
          theme: 'grid',
          styles: { fontSize: 9, cellPadding: 3 },
          margin: { left: 14, right: 14 },
        });
      }
      
      doc.save('medical_profile_export.pdf');
    } catch (e) {
      alert('PDF export failed. Ensure dependencies are installed.');
      console.error(e);
    }
  };

  return (
    <div className="card">
      <h2 className="card-title">History Export</h2>
      
      {/* Display Uploaded Files */}
      {user?.deep && (user.deep.prescriptions?.length > 0 || user.deep.reports?.length > 0) && (
        <div style={{ marginBottom: 24 }}>
          {user.deep.prescriptions && user.deep.prescriptions.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <h3 style={{ fontSize: '16px', color: '#1e88e5', marginBottom: 8 }}>Prescription Uploads</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#26a69a', color: 'white' }}>
                    <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #e2eef8' }}>File Name</th>
                    <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #e2eef8' }}>Description</th>
                    <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #e2eef8' }}>View</th>
                  </tr>
                </thead>
                <tbody>
                  {user.deep.prescriptions.map((file, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #e2eef8' }}>
                      <td style={{ padding: '10px', border: '1px solid #e2eef8' }}>{file.name}</td>
                      <td style={{ padding: '10px', border: '1px solid #e2eef8' }}>{file.description || 'No description'}</td>
                      <td style={{ padding: '10px', border: '1px solid #e2eef8' }}>
                        <button 
                          className="btn small primary" 
                          onClick={() => setViewer({ open: true, src: file.dataUrl, name: file.name, type: file.type })}
                          style={{ cursor: 'pointer' }}
                        >
                          Click here to view
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          
          {user.deep.reports && user.deep.reports.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <h3 style={{ fontSize: '16px', color: '#1e88e5', marginBottom: 8 }}>Scanning Reports</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#26a69a', color: 'white' }}>
                    <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #e2eef8' }}>File Name</th>
                    <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #e2eef8' }}>Description</th>
                    <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #e2eef8' }}>View</th>
                  </tr>
                </thead>
                <tbody>
                  {user.deep.reports.map((file, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #e2eef8' }}>
                      <td style={{ padding: '10px', border: '1px solid #e2eef8' }}>{file.name}</td>
                      <td style={{ padding: '10px', border: '1px solid #e2eef8' }}>{file.description || 'No description'}</td>
                      <td style={{ padding: '10px', border: '1px solid #e2eef8' }}>
                        <button 
                          className="btn small primary" 
                          onClick={() => setViewer({ open: true, src: file.dataUrl, name: file.name, type: file.type })}
                          style={{ cursor: 'pointer' }}
                        >
                          Click here to view
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      
      <h3 style={{ fontSize: '16px', marginBottom: 8 }}>Export Options</h3>
      <div className="actions">
        <button className="btn" onClick={exportCSV}>Export CSV</button>
        <button className="btn" onClick={exportPDF}>Export PDF</button>
      </div>
      
      {/* File Viewer Modal */}
      {viewer.open && (
        <div className="modal-backdrop" onClick={() => setViewer({ open: false, src: "", name: "", type: "" })} style={{ zIndex: 2000 }}>
          <div className="modal lg" onClick={(e) => e.stopPropagation()} style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
            <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <h3 style={{ margin: 0, fontSize: '18px' }}>{viewer.name}</h3>
              <button className="btn" onClick={() => setViewer({ open: false, src: "", name: "", type: "" })}>Close</button>
            </div>
            <div className="modal-body" style={{ flex: 1, overflow: 'auto', textAlign: 'center', padding: '12px 0' }}>
              {viewer.src ? (
                <>
                  {viewer.type?.startsWith('image/') || viewer.name?.match(/\.(jpg|jpeg|png|gif|bmp|webp)$/i) ? (
                    <img src={viewer.src} alt={viewer.name} style={{ maxWidth: '100%', height: 'auto', borderRadius: 8, border: '1px solid #e2eef8' }} />
                  ) : viewer.type === 'application/pdf' || viewer.name?.toLowerCase().endsWith('.pdf') ? (
                    <iframe src={viewer.src} title={viewer.name} style={{ width: '100%', height: '600px', border: '1px solid #e2eef8', borderRadius: 8 }}></iframe>
                  ) : (
                    <div style={{ padding: '20px' }}>
                      <p>Preview not available for this file type.</p>
                      <p style={{ color: '#666', fontSize: '14px' }}>File: {viewer.name}</p>
                    </div>
                  )}
                </>
              ) : (
                <div style={{ padding: '20px' }}>
                  <p>No file data available</p>
                </div>
              )}
            </div>
            <div className="actions" style={{ marginTop: 12, justifyContent: 'flex-end', flexShrink: 0 }}>
              {viewer.src && (
                <>
                  <a className="btn primary" href={viewer.src} download={viewer.name}>Download</a>
                  <a className="btn" href={viewer.src} target="_blank" rel="noreferrer">Open in New Tab</a>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
