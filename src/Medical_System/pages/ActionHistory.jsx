import React from 'react';
import { onAuthChanged, userKeyFromEmail } from '../services/firebase';
import ActionLayout from './ActionLayout';
import PinModal from '../components/PinModal';
import HistoryExport from '../components/HistoryExport';

export default function ActionHistory(){
  const [userKey, setUserKey] = React.useState('');
  const [pinOpen, setPinOpen] = React.useState(false);
  const [unlocked, setUnlocked] = React.useState(false);

  React.useEffect(()=>{
    const unsub = onAuthChanged((u)=>{
      if (u?.email){ setUserKey(userKeyFromEmail(u.email)); }
    });
    return () => unsub && unsub();
  },[]);

  const onUnlocked = () => { setUnlocked(true); setPinOpen(false); };

  return (
    <ActionLayout title="History / Export">
      {!unlocked ? (
        <div className="card">
          <div className="deep-header">
            <h2 className="card-title">History & Export (PIN Protected)</h2>
            <button className="btn primary pill lg" onClick={() => setPinOpen(true)}>Enter PIN</button>
          </div>
          <p className="muted">Unlock to export your full medical history.</p>
        </div>
      ) : (
        <HistoryExport userKey={userKey} />
      )}
      <PinModal userKey={userKey} open={pinOpen} onClose={() => setPinOpen(false)} onUnlocked={onUnlocked} />
    </ActionLayout>
  );
}
