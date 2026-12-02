import { useState, useEffect } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Home, BookOpen, Trophy, Sun, Moon, Heart, ScrollText, Bell, BellOff, VolumeX, Languages, Compass, Calendar } from 'lucide-react';
import styles from './AppLayout.module.css';
import { usePrayerContext } from '../../context/prayerContext';
import { useAdhanPlayer } from '../../hooks/useAdhanPlayer';

function getHijriDate(lang) {
  try {
    const locale = lang.startsWith('ar')
      ? 'ar-SA-u-ca-islamic-umalqura'
      : 'en-US-u-ca-islamic-umalqura';
    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(new Date());
  } catch {
    return '';
  }
}

export function AppLayout() {
  const { t, i18n } = useTranslation();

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
    document.documentElement.dir = i18n.dir();
    document.documentElement.lang = i18n.language;
  }, [i18n, i18n.language]);

  const toggleLanguage = () => {
    const nextLang = i18n.language.startsWith('ar') ? 'en' : 'ar';
    i18n.changeLanguage(nextLang);
  };

  const hijriDate = getHijriDate(i18n.language);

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

          <nav className={styles.desktopNav} aria-label="Main navigation">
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

          <div className={styles.actions}>
            {permission !== 'granted' && permission !== 'unsupported' && (
              <button
                className={styles.iconAction}
                onClick={requestPermission}
                title={t('app.enable_adhan_notifications')}
                style={{ color: 'var(--accent-gold)' }}
              >
                <BellOff size={18} />
              </button>
            )}
            {permission === 'granted' && (
              <button
                className={`${styles.iconAction} ${styles.iconActionActive}`}
                title={t('app.adhan_notifications_enabled')}
                style={{ cursor: 'default' }}
              >
                <Bell size={18} />
              </button>
            )}
            <button
              className={styles.iconAction}
              onClick={toggleLanguage}
              title={i18n.language.startsWith('ar') ? 'English' : 'العربية'}
            >
              <Languages size={18} />
            </button>
            <button
              className={styles.iconAction}
              onClick={() => setIsDarkMode(!isDarkMode)}
              title={isDarkMode ? t('app.light_mode') : t('app.dark_mode')}
            >
              {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className={styles.mainContent}>
        <div className={styles.pageContent}>
          <Outlet />
        </div>
      </main>

      {/* Mobile Floating Glass Dock */}
      <nav className={styles.mobileDock} aria-label="Mobile navigation">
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
