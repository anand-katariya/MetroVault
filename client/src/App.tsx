import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuthStore } from './stores/authStore';
import { AuthModal } from './components/AuthModal';
import { LandingPage } from './pages/LandingPage';
import { BrowseMapsPage } from './pages/BrowseMapsPage';
import { LobbyPage } from './pages/LobbyPage';
import { GamePage } from './pages/GamePage';
import { AuthPage } from './pages/AuthPage';
import { ProfilePage } from './pages/ProfilePage';

export function App() {
  const { hydrate } = useAuthStore();
  const [authOpen, setAuthOpen] = useState(false);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage onOpenAuth={() => setAuthOpen(true)} />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="/profile" element={<ProfilePage onOpenAuth={() => setAuthOpen(true)} />} />
        <Route path="/maps" element={<BrowseMapsPage onOpenAuth={() => setAuthOpen(true)} />} />
        <Route path="/lobby" element={<LobbyPage onOpenAuth={() => setAuthOpen(true)} />} />
        <Route path="/room/:code" element={<LobbyPage onOpenAuth={() => setAuthOpen(true)} />} />
        <Route path="/game/:code" element={<GamePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </BrowserRouter>
  );
}

export default App;
