import React from 'react';
import { onAuthChanged, subscribeUserData, userKeyFromEmail } from '../services/firebase';
import ActionLayout from './ActionLayout';
import Recommendations from '../components/Recommendations';

export default function ActionRecommendations(){
  const [email, setEmail] = React.useState('');
  const [userKey, setUserKey] = React.useState('');
  const [userData, setUserData] = React.useState({});

  React.useEffect(()=>{
    const unsub = onAuthChanged((u)=>{
      if (u?.email){ setEmail(u.email); setUserKey(userKeyFromEmail(u.email)); }
    });
    return () => unsub && unsub();
  },[]);

  React.useEffect(()=>{
    if (!userKey) return;
    const unsub = subscribeUserData(userKey, (d)=> setUserData(d||{}));
    return () => unsub && unsub();
  },[userKey]);

  return (
    <ActionLayout title="Recommendations">
      <Recommendations userKey={userKey} basic={userData?.basic} deep={userData?.deep} unlocked={true} />
    </ActionLayout>
  );
}
