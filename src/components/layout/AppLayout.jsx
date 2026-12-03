import { useEffect } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Home, BookOpen, Trophy, Sun, Heart, ScrollText, Bell, VolumeX, Compass, Calendar } from 'lucide-react';
import styles from './AppLayout.module.css';
import { usePrayerContext } from '../../context/prayerContext';
import { useAdhanPlayer } from '../../hooks/useAdhanPlayer';
import { formatHijriDate } from '../../lib/hijri';

export function AppLayout() {
  const { t } = useTranslation();

  const { prayers, hijri, timezone } = usePrayerContext();
  const { isPlaying, activePrayer, stopAdhan } = useAdhanPlayer(prayers, timezone);

  useEffect(() => {
    document.documentElement.dir = 'rtl';
    document.documentElement.lang = 'ar';
    document.documentElement.removeAttribute('data-theme');
  }, []);

  const hijriDate = formatHijriDate('ar', hijri);

  const navItems = [
    { name: t('app.home'), path: '/', icon: <Home size={18} /> },
    { name: t('app.quran'), path: '/quran', icon: <BookOpen size={18} /> },
    { name: t('app.adhkar'), path: '/adhkar', icon: <Sun size={18} /> },
    { name: t('app.qibla'), path: '/qibla', icon: <Compass size={18} /> },
    { name: t('app.names'), path: '/names', icon: <ScrollText size={18} /> },
    { name: t('app.tasbeeh'), path: '/tasbeeh', icon: <Heart size={18} /> },
    { name: t('app.learning'), path: '/game', icon: <Trophy size={18} /> },
  ];

  return (
    <div className={styles.layout}>
      {/* Sticky Top Glass Navbar */}
      <header className={styles.navbar}>
        <div className={styles.navInner}>
          <NavLink to="/" className={styles.brand}>
            <img src="/logo.png" className={styles.logoImage} alt={t('app.name')} />
            <div className={styles.brandText}>
              <h1 className={styles.logoText}>{t('app.name')}</h1>
              {hijriDate && (
                <span className={styles.hijriSub}>
                  <Calendar size={11} />
                  {hijriDate}
                </span>
              )}
            </div>
          </NavLink>

          <nav className={styles.desktopNav} aria-label="التنقل الرئيسي">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  isActive ? `${styles.navPill} ${styles.navPillActive}` : styles.navPill
                }
              >
                <span className={styles.navPillIcon}>{item.icon}</span>
                <span>{item.name}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className={styles.mainContent}>
        <div className={styles.pageContent}>
          <Outlet />
        </div>
      </main>

      {/* Mobile Floating Glass Dock */}
      <nav className={styles.mobileDock} aria-label="تنقل الهاتف">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) =>
              isActive ? `${styles.mobileDockItem} ${styles.mobileDockActive}` : styles.mobileDockItem
            }
          >
            <span className={styles.mobileDockIcon}>{item.icon}</span>
            <span className={styles.mobileDockText}>{item.name}</span>
          </NavLink>
        ))}
      </nav>

      {/* Adhan Modal overlay */}
      {isPlaying && (
        <div className={styles.adhanOverlay}>
          <div className={styles.adhanModal}>
            <div className={styles.adhanIconWrapper}>
              <Bell size={40} className={styles.pulseIcon} />
            </div>
            <h2 className={styles.adhanTitle}>{t('app.adhan_time_title')}</h2>
            <p className={styles.adhanSub}>{t('app.adhan_prayer_prefix')} {activePrayer}</p>
            <button className={styles.stopAdhanBtn} onClick={stopAdhan}>
              <VolumeX size={20} />
              {t('app.stop_audio')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
