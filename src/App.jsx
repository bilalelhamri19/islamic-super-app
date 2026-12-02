import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { PrayerTimesProvider } from './context/PrayerTimesContext';
import { AppLayout } from './components/layout/AppLayout';
import Home from './pages/Home';
import Quran from './pages/Quran';
import Game from './pages/Game';
import Profile from './pages/Profile';
import Adhkar from './pages/Adhkar';
import Qibla from './pages/Qibla';
import Names from './pages/Names';
import Tasbeeh from './pages/Tasbeeh';

function App() {
  return (
    <PrayerTimesProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AppLayout />}>
            <Route index element={<Home />} />
            <Route path="quran" element={<Quran />} />
            <Route path="game" element={<Game />} />
            <Route path="adhkar" element={<Adhkar />} />
            <Route path="qibla" element={<Qibla />} />
            <Route path="names" element={<Names />} />
            <Route path="tasbeeh" element={<Tasbeeh />} />
            <Route path="profile" element={<Profile />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </PrayerTimesProvider>
  );
}

export default App;
