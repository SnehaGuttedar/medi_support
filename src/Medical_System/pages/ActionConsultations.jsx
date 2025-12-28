import React from 'react';
import { onAuthChanged, subscribeUserData, userKeyFromEmail } from '../services/firebase';
import ActionLayout from './ActionLayout';
import PinModal from '../components/PinModal';
import Consultations from '../components/Consultations';

export default function ActionConsultations(){
  const [userKey, setUserKey] = React.useState('');
  const [userData, setUserData] = React.useState({});
  const [pinOpen, setPinOpen] = React.useState(false);
  const [unlocked, setUnlocked] = React.useState(false);

  React.useEffect(()=>{
    const unsub = onAuthChanged((u)=>{
      if (u?.email){ setUserKey(userKeyFromEmail(u.email)); }
    });
    return () => unsub && unsub();
  },[]);

  React.useEffect(()=>{
    if (!userKey) return;
    const unsub = subscribeUserData(userKey, (d)=> setUserData(d||{}));
    return () => unsub && unsub();
  }, [userKey]);

  const onUnlocked = () => { setUnlocked(true); setPinOpen(false); };

  return (
    <ActionLayout title="Consultations">
      {!unlocked ? (
        <div className="card">
          <div className="deep-header">
            <h2 className="card-title">Consultations (PIN Protected)</h2>
            <button className="btn primary pill lg" onClick={() => setPinOpen(true)}>Enter PIN</button>
          </div>
          <p className="muted">Unlock to add or view doctor consultations.</p>
        </div>
      ) : (
        <Consultations userKey={userKey} doctors={userData?.deep?.doctors || []} />
      )}
      <PinModal userKey={userKey} open={pinOpen} onClose={() => setPinOpen(false)} onUnlocked={onUnlocked} />
    </ActionLayout>
  );
}
