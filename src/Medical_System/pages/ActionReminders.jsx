import React from 'react';
import { onAuthChanged, userKeyFromEmail } from '../services/firebase';
import ActionLayout from './ActionLayout';
import MedicationReminders from '../components/MedicationReminders';

export default function ActionReminders(){
  const [userKey, setUserKey] = React.useState('');

  React.useEffect(()=>{
    const unsub = onAuthChanged((u)=>{
      if (u?.email){ setUserKey(userKeyFromEmail(u.email)); }
    });
    return () => unsub && unsub();
  },[]);

  return (
    <ActionLayout title="Reminders">
      <MedicationReminders userKey={userKey} />
    </ActionLayout>
  );
}
