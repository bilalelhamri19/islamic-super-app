import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Settings, Trophy, Star, BookOpen, RotateCcw } from 'lucide-react';
import {
  getUserStats,
  getChallengeTarget,
  setChallengeTarget,
  resetAllProgress,
  STATS_UPDATED_EVENT
} from '../lib/stats';
import styles from './Profile.module.css';

export default function Profile() {
  const { t, i18n } = useTranslation();
  const [stats, setStats] = useState(() => getUserStats());
  const [dailyTarget, setDailyTarget] = useState(() => getChallengeTarget());

  useEffect(() => {
    const handleSync = () => setStats(getUserStats());
    window.addEventListener(STATS_UPDATED_EVENT, handleSync);
    return () => window.removeEventListener(STATS_UPDATED_EVENT, handleSync);
  }, []);

  const handleTargetChange = (nextVal) => {
    const saved = setChallengeTarget(nextVal);
    setDailyTarget(saved);
  };

  const handleReset = () => {
    if (window.confirm(t('profile.confirm_reset'))) {
      setStats(resetAllProgress());
    }
  };

  const streakUnit = i18n.language.startsWith('ar')
    ? stats.streak === 1 ? 'يوم' : 'أيام'
    : stats.streak === 1 ? 'day' : 'days';

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <p className={styles.label}>{t('profile.title')}</p>
          <h1 className={styles.title}>{t('app.seeker')}</h1>
        </div>
        <Button variant="secondary" onClick={handleReset} className={styles.logoutBtn}>
          <RotateCcw size={18} />
          {t('profile.reset_progress')}
        </Button>
      </div>

      <div className={styles.statsGrid}>
        <Card className={styles.statCard}>
          <div className={styles.iconWrapper} style={{ background: 'var(--primary-light)' }}>
            <Trophy size={24} style={{ color: 'var(--primary-emerald)' }} />
          </div>
          <div className={styles.statContent}>
            <p className={styles.statLabel}>{t('profile.level')}</p>
            <h3 className={styles.statValue}>{stats.level}</h3>
          </div>
        </Card>

        <Card className={styles.statCard}>
          <div className={styles.iconWrapper} style={{ background: 'rgba(217, 119, 6, 0.12)' }}>
            <Star size={24} style={{ color: 'var(--accent-gold)' }} />
          </div>
          <div className={styles.statContent}>
            <p className={styles.statLabel}>{t('profile.points')}</p>
            <h3 className={styles.statValue}>{stats.points.toLocaleString()}</h3>
          </div>
        </Card>

        <Card className={styles.statCard}>
          <div className={styles.iconWrapper} style={{ background: 'rgba(59, 130, 246, 0.12)' }}>
            <span style={{ fontSize: '1.5rem' }}>🔥</span>
          </div>
          <div className={styles.statContent}>
            <p className={styles.statLabel}>{t('profile.streak')}</p>
            <h3 className={styles.statValue}>{stats.streak} {streakUnit}</h3>
          </div>
        </Card>
      </div>

      <div className={styles.sections}>
        <Card className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionIcon}><BookOpen size={20} /></div>
            <h3 className={styles.sectionTitle}>{t('profile.stats')}</h3>
          </div>
          <div className={styles.infoRow}>
            <span className={styles.infoLabel}>{t('profile.total_ayahs')}</span>
            <span className={styles.infoValue}>{stats.totalAyahs}</span>
          </div>
          <div className={styles.infoRow}>
            <span className={styles.infoLabel}>{t('profile.total_adhkar')}</span>
            <span className={styles.infoValue}>{stats.totalAdhkar}</span>
          </div>
        </Card>

        <Card className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionIcon}><Settings size={20} /></div>
            <h3 className={styles.sectionTitle}>{t('profile.settings')}</h3>
          </div>
          <div className={styles.settingItem}>
            <span>{t('profile.language')}</span>
            <div className={styles.langSwitch}>
              <button
                className={`${styles.langBtn} ${i18n.language.startsWith('ar') ? styles.langBtnActive : ''}`}
                onClick={() => i18n.changeLanguage('ar')}
              >العربية</button>
              <button
                className={`${styles.langBtn} ${!i18n.language.startsWith('ar') ? styles.langBtnActive : ''}`}
                onClick={() => i18n.changeLanguage('en')}
              >English</button>
            </div>
          </div>

          <div className={styles.settingItem}>
            <span>{t('profile.daily_goal')}</span>
            <div className={styles.targetControl}>
              <button
                type="button"
                className={styles.targetStepBtn}
                onClick={() => handleTargetChange(Math.max(1, dailyTarget - 1))}
              >−</button>
              <input
                type="number"
                min="1"
                max="100"
                value={dailyTarget}
                onChange={(e) => handleTargetChange(e.target.value)}
                className={styles.targetInput}
              />
              <button
                type="button"
                className={styles.targetStepBtn}
                onClick={() => handleTargetChange(Math.min(100, dailyTarget + 1))}
              >+</button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
