import { useState, useEffect } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Home, BookOpen, Trophy, Sun, Moon, Heart, ScrollText, Bell, BellOff, VolumeX, User, Compass } from 'lucide-react';
import styles from './AppLayout.module.css';
import { usePrayerContext } from '../../context/prayerContext';
import { useAdhanPlayer } from '../../hooks/useAdhanPlayer';
import { getUserStats, STATS_UPDATED_EVENT } from '../../lib/stats';

export function AppLayout() {
  const { t, i18n } = useTranslation();

  const [stats, setStats] = useState(() => getUserStats());

  const { prayers } = usePrayerContext();
  const { isPlaying, activePrayer, stopAdhan, requestPermission, permission } = useAdhanPlayer(prayers);

  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.getItem('mizan_theme') === 'dark';
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('mizan_theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('mizan_theme', 'light');
    }
  }, [isDarkMode]);

  useEffect(() => {
    const handleSync = () => {
      setStats(getUserStats());
    };
    window.addEventListener(STATS_UPDATED_EVENT, handleSync);
    return () => window.removeEventListener(STATS_UPDATED_EVENT, handleSync);
  }, []);

  useEffect(() => {
    document.documentElement.dir = i18n.dir();
    document.documentElement.lang = i18n.language;
  }, [i18n, i18n.language]);

  const navItems = [
    { name: t('app.home'), path: '/', icon: <Home size={22} /> },
    { name: t('app.quran'), path: '/quran', icon: <BookOpen size={22} /> },
    { name: t('app.adhkar'), path: '/adhkar', icon: <Sun size={22} /> },
    { name: t('app.qibla'), path: '/qibla', icon: <Compass size={22} /> },
    { name: t('app.names'), path: '/names', icon: <ScrollText size={22} /> },
    { name: t('app.tasbeeh'), path: '/tasbeeh', icon: <Heart size={22} /> },
    { name: t('app.learning'), path: '/game', icon: <Trophy size={22} /> },
  ];

  return (
    <div className={styles.layout}>
      {/* Sidebar Navigation */}
      <aside className={styles.sidebar}>
        <div className={styles.logoContainer}>
          <div className={styles.logo}>
            <img src="/logo.png" className={styles.logoImage} alt="Logo" />
            <h1 className={styles.logoText}>{t('app.name')}</h1>
          </div>
        </div>

        <nav className={styles.nav}>
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                isActive ? `${styles.navItem} ${styles.active}` : styles.navItem
              }
            >
              <div className={styles.icon}>{item.icon}</div>
              <span className={styles.navText}>{item.name}</span>
            </NavLink>
          ))}
        </nav>

        <div className={styles.bottomSection}>
          <NavLink to="/profile" className={styles.profile}>
            <div className={styles.avatar}>☪</div>
            <div className={styles.userInfo}>
              <span className={styles.userName}>{t('app.seeker')}</span>
              <span className={styles.userStatus}>
                {t('app.level')} {stats.level} • {stats.points.toLocaleString()}
              </span>
            </div>
          </NavLink>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className={styles.mainContent}>
        <div className={styles.header}>
          <div className={styles.welcome}>
            <p className="text-small">{t('app.greeting')}</p>
            <h2 className="heading-md">{t('app.seeker')}</h2>
          </div>
          <div className={styles.actions}>
            {permission !== 'granted' && permission !== 'unsupported' && (
              <button
                className={styles.themeToggle}
                onClick={requestPermission}
                title={t('app.enable_adhan_notifications')}
                style={{ color: 'var(--accent-gold)' }}
              >
                <BellOff size={20} />
              </button>
            )}
            {permission === 'granted' && (
              <button
                className={styles.themeToggle}
                title={t('app.adhan_notifications_enabled')}
                style={{ color: 'var(--primary-emerald)', cursor: 'default' }}
              >
                <Bell size={20} />
              </button>
            )}
            <NavLink to="/profile" className={styles.themeToggle} title={t('app.profile')}>
              <User size={20} />
            </NavLink>
            <button
              className={styles.themeToggle}
              onClick={() => setIsDarkMode(!isDarkMode)}
              title={isDarkMode ? t('app.light_mode') : t('app.dark_mode')}
            >
              {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
        </div>
        <div className={styles.pageContent}>
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className={styles.mobileNav}>
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) =>
              isActive ? `${styles.mobileNavItem} ${styles.active}` : styles.mobileNavItem
            }
          >
            <div className={styles.icon}>{item.icon}</div>
            <span className={styles.mobileNavText}>{item.name}</span>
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
