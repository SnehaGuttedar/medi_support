import React from 'react';
import { onAuthChanged, subscribeUserData, userKeyFromEmail } from '../services/firebase';
import ActionLayout from './ActionLayout';
import PinModal from '../components/PinModal';
import DeepInfoForm from '../components/DeepInfoForm';
import MedicationLog from '../components/MedicationLog';
import QRSection from '../components/QRSection';

export default function ActionDeep(){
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

  const onUnlocked = () => {
    setUnlocked(true);
    setPinOpen(false);
  };

  return (
    <ActionLayout title="Deep Info">
      {!unlocked ? (
        <div className="card">
          <div className="deep-header">
            <h2 className="card-title">Deep Info Access</h2>
            <button className="btn primary pill lg" onClick={() => setPinOpen(true)}>Enter PIN</button>
          </div>
          <p className="muted">This section is protected. Click Enter PIN to view and edit your deep medical data.</p>
        </div>
      ) : (
        <>
          {/* Show Deep QR inside the Deep Info page as requested */}
          <div style={{marginBottom:16}}>
            <QRSection
              userKey={userKey}
              basicInfo={userData?.basic}
              unlocked={unlocked}
              onRequireUnlock={() => setPinOpen(true)}
              showOnlyDeep
            />
          </div>
          <DeepInfoForm userKey={userKey} basicInfo={userData?.basic} />
          <div style={{marginTop:16}}>
            <MedicationLog userKey={userKey} medications={userData?.deep?.medications || []} />
          </div>
        </>
      )}
      <PinModal userKey={userKey} open={pinOpen} onClose={() => setPinOpen(false)} onUnlocked={onUnlocked} />
    </ActionLayout>
  );
}
