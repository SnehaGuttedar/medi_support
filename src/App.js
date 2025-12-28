import './App.css';
import './Medical_System/styles/medical.css';
import Dashboard from './Medical_System/pages/Dashboard';
import PublicProfile from './Medical_System/pages/PublicProfile';
import DeepAccess from './Medical_System/pages/DeepAccess';
import { HashRouter, Routes, Route, useNavigate } from 'react-router-dom';
import AuthPage from './Medical_System/pages/AuthPage';
import { onAuthChanged } from './Medical_System/services/firebase';
import React from 'react';
import ActionRecommendations from './Medical_System/pages/ActionRecommendations';
import ActionReminders from './Medical_System/pages/ActionReminders';
import ActionDeep from './Medical_System/pages/ActionDeep';
import ActionConsultations from './Medical_System/pages/ActionConsultations';
import ActionHistory from './Medical_System/pages/ActionHistory';

function RootRoute() {
  const [ready, setReady] = React.useState(false);
  const [authed, setAuthed] = React.useState(false);
  const navigate = useNavigate();
  React.useEffect(() => {
    const unsub = onAuthChanged((u) => {
      setAuthed(!!u);
      setReady(true);
    });
    return () => unsub && unsub();
  }, []);
  if (!ready) return null;
  if (!authed) return <AuthPage onAuthed={() => navigate('/')} />;
  return <Dashboard />;
}

function App() {
  return (
    <HashRouter>
      <Routes>
  <Route path="/" element={<RootRoute />} />
        <Route path="/action/recommendations" element={<ActionRecommendations />} />
        <Route path="/action/reminders" element={<ActionReminders />} />
        <Route path="/action/deep" element={<ActionDeep />} />
        <Route path="/action/consultations" element={<ActionConsultations />} />
        <Route path="/action/history" element={<ActionHistory />} />
        <Route path="/public/:key" element={<PublicProfile />} />
        <Route path="/deep/:key" element={<DeepAccess />} />
      </Routes>
    </HashRouter>
  );
}

export default App;
