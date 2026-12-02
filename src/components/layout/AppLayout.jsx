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
    { name: t('app.home'), path: '/', icon: <Home size={20} /> },
    { name: t('app.quran'), path: '/quran', icon: <BookOpen size={20} /> },
    { name: t('app.adhkar'), path: '/adhkar', icon: <Sun size={20} /> },
    { name: t('app.qibla'), path: '/qibla', icon: <Compass size={20} /> },
    { name: t('app.names'), path: '/names', icon: <ScrollText size={20} /> },
    { name: t('app.tasbeeh'), path: '/tasbeeh', icon: <Heart size={20} /> },
    { name: t('app.learning'), path: '/game', icon: <Trophy size={20} /> },
  ];

  return (
    <div className={styles.layout}>
      {/* Sidebar Navigation */}
      <aside className={styles.sidebar}>
        <div className={styles.logoContainer}>
          <div className={styles.logo}>
            <img src="/logo.png" className={styles.logoImage} alt="Logo" />
            <div>
              <h1 className={styles.logoText}>{t('app.name')}</h1>
              <span className={styles.logoTagline}>
                {i18n.language.startsWith('ar') ? 'رفيقك اليومي للعبادة' : 'Daily Islamic Sanctuary'}
              </span>
            </div>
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

        <div className={styles.sidebarFooter}>
          <div className={styles.dhikrSnippet}>
            <span className={styles.dhikrOrnament}>۞</span>
            <p className={styles.dhikrQuote}>«أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ»</p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className={styles.mainContent}>
        <header className={styles.header}>
          <div className={styles.headerBrand}>
            <img src="/logo.png" className={styles.mobileLogo} alt={t('app.name')} />
            <div className={styles.welcome}>
              <p className="text-small">{t('app.greeting')}</p>
              <h2 className="heading-md">{t('app.name')}</h2>
            </div>
          </div>

          <div className={styles.actions}>
            {hijriDate && (
              <div className={styles.hijriPill}>
                <Calendar size={14} />
                <span>{hijriDate}</span>
              </div>
            )}
            {permission !== 'granted' && permission !== 'unsupported' && (
              <button
                className={styles.themeToggle}
                onClick={requestPermission}
                title={t('app.enable_adhan_notifications')}
                style={{ color: 'var(--accent-gold)' }}
              >
                <BellOff size={18} />
              </button>
            )}
            {permission === 'granted' && (
              <button
                className={styles.themeToggle}
                title={t('app.adhan_notifications_enabled')}
                style={{ color: 'var(--primary-emerald)', cursor: 'default' }}
              >
                <Bell size={18} />
              </button>
            )}
            <button
              className={styles.themeToggle}
              onClick={toggleLanguage}
              title={i18n.language.startsWith('ar') ? 'English' : 'العربية'}
            >
              <Languages size={18} />
            </button>
            <button
              className={styles.themeToggle}
              onClick={() => setIsDarkMode(!isDarkMode)}
              title={isDarkMode ? t('app.light_mode') : t('app.dark_mode')}
            >
              {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>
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
