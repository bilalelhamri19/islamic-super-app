import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import {
  Play,
  Pause,
  Sun,
  Sunrise,
  CloudSun,
  Sunset,
  Moon,
  BookOpen,
  Navigation,
  Sparkles,
  Flame,
  Star,
  Trophy,
  Clock
} from 'lucide-react';
import { usePrayerContext } from '../context/prayerContext';
import { RECITERS } from '../lib/reciters';
import { getUserStats, getChallengeTarget, STATS_UPDATED_EVENT } from '../lib/stats';
import styles from './Home.module.css';

const DAILY_VERSES = [
  { text: "وَرَحْمَتِي وَسِعَتْ كُلَّ شَيْءٍ", source: "سورة الأعراف، الآية 156" },
  { text: "إِنَّ مَعَ الْعُسْرِ يُسْرًا", source: "سورة الشرح، الآية 6" },
  { text: "فَاذْكُرُونِي أَذْكُرْكُمْ", source: "سورة البقرة، الآية 152" },
  { text: "ادْعُونِي أَسْتَجِبْ لَكُمْ", source: "سورة غافر، الآية 60" },
  { text: "إِنَّ اللَّهَ مَعَ الصَّابِرِينَ", source: "سورة البقرة، الآية 153" },
  { text: "وَأَنْ لَيْسَ لِلإِنسَانِ إِلاَّ مَا سَعَى", source: "سورة النجم، الآية 39" },
  { text: "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ", source: "سورة الرعد، الآية 28" }
];

const DAILY_HADITHS = [
  { text: "خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ", source: "صحيح البخاري" },
  { text: "إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ", source: "متفق عليه" },
  { text: "الدِّينُ النَّصِيحَةُ", source: "صحيح مسلم" },
  { text: "لاَ يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ", source: "صحيح البخاري" },
  { text: "اتَّقِ اللَّهَ حَيْثُمَا كُنْتَ", source: "سنن الترمذي" },
  { text: "الكَلِمَةُ الطَّيِّبَةُ صَدَقَةٌ", source: "صحيح البخاري" },
  { text: "يسِّروا ولا تعسِّروا، وبشِّروا ولا تُنفِّروا", source: "متفق عليه" }
];

const PRAYER_ICONS = {
  Fajr: Sunrise,
  Dhuhr: Sun,
  Asr: CloudSun,
  Maghrib: Sunset,
  Isha: Moon
};

export default function Home() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef(null);
  const { prayers, nextPrayer, timeLeft, isLoading } = usePrayerContext();

  const dayOfWeek = new Date().getDay();
  const verse = DAILY_VERSES[dayOfWeek];
  const hadith = DAILY_HADITHS[dayOfWeek];

  const [stats, setStats] = useState(() => getUserStats());
  const [challengeTarget, setChallengeTarget] = useState(() => getChallengeTarget());

  const [lastRead, setLastRead] = useState(() => {
    try {
      const saved = localStorage.getItem('mizan_last_read');
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore malformed data
    }
    return { surahNumber: 18, surahName: 'الكهف', ayahNumber: 1 };
  });

  const [activeReciter, setActiveReciter] = useState(() => {
    try {
      const saved = localStorage.getItem('mizan_reciter');
      if (saved) return saved;
    } catch {
      // Ignore malformed data
    }
    return 'afs';
  });

  useEffect(() => {
    const handleSync = () => {
      setStats(getUserStats());
      setChallengeTarget(getChallengeTarget());
      try {
        const savedRead = localStorage.getItem('mizan_last_read');
        if (savedRead) setLastRead(JSON.parse(savedRead));
        const savedReciter = localStorage.getItem('mizan_reciter');
        if (savedReciter) setActiveReciter(savedReciter);
      } catch {
        // Ignore malformed data
      }
    };
    window.addEventListener(STATS_UPDATED_EVENT, handleSync);
    return () => window.removeEventListener(STATS_UPDATED_EVENT, handleSync);
  }, []);

  useEffect(() => {
    const audio = new Audio();
    audio.onended = () => setIsPlaying(false);
    audioRef.current = audio;
    return () => {
      audio.pause();
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const currentReciterObj = RECITERS.find(r => r.id === activeReciter) || RECITERS[0];
    const surahNum = String(lastRead.surahNumber || 18).padStart(3, '0');
    const nextSrc = `${currentReciterObj.url}${surahNum}.mp3`;

    if (audio.src !== nextSrc) {
      audio.src = nextSrc;
    }

    if (isPlaying) {
      audio.play().catch(() => {
        setIsPlaying(false);
      });
    } else {
      audio.pause();
    }
  }, [isPlaying, activeReciter, lastRead.surahNumber]);

  const today = new Date().toDateString();
  const countRead = stats.dailyRead && stats.dailyRead.date === today ? stats.dailyRead.count : 0;
  const challengePercent = Math.min(100, Math.round((countRead / challengeTarget) * 100));

  let hijriDisplay = '';
  try {
    hijriDisplay = new Intl.DateTimeFormat(
      i18n.language.startsWith('ar') ? 'ar-SA-u-ca-islamic-umalqura' : 'en-US-u-ca-islamic-umalqura',
      { day: 'numeric', month: 'long', year: 'numeric' }
    ).format(new Date());
  } catch {
    // Ignore Intl calendar fallback
  }

  return (
    <div className={styles.container}>

      {/* Hero Section with Mihrab Arch Silhouette */}
      <section className={styles.hero}>
        <svg className={styles.mihrabBg} viewBox="0 0 200 220" fill="none" aria-hidden="true">
          <path
            d="M20 220V105C20 55 55 18 100 6C145 18 180 55 180 105V220"
            stroke="rgba(253, 230, 138, 0.16)"
            strokeWidth="2"
          />
          <path
            d="M36 220V110C36 68 64 36 100 25C136 36 164 68 164 110V220"
            stroke="rgba(255, 255, 255, 0.1)"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
        </svg>

        <div className={styles.prayerHero}>
          <div className={styles.heroTopRow}>
            <span className={styles.heroPill}>
              <Clock size={14} />
              {t('home.next_prayer')}
            </span>
            {hijriDisplay && <span className={styles.heroDatePill}>{hijriDisplay}</span>}
          </div>

          <div className={styles.currentPrayer}>
            <h2 className={styles.prayerTitle}>
              {isLoading ? t('home.loading_prayers') : (t(`home.prayers.${nextPrayer}`) || '...')}
            </h2>
            <span className={styles.prayerTimer}>
              {isLoading ? t('home.fetching_location') : t('home.remaining', { time: timeLeft })}
            </span>
          </div>

          <div className={styles.prayerList}>
            {['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].map(p => {
              const Icon = PRAYER_ICONS[p];
              return (
                <div key={p} className={`${styles.prayerItem} ${p === nextPrayer ? styles.activePrayer : ''}`}>
                  <Icon size={16} className={styles.pIcon} />
                  <span className={styles.pName}>{t(`home.prayers.${p}`)}</span>
                  {prayers && <span className={styles.pTime}>{prayers[p]}</span>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Compact Local Progress Strip */}
      <div className={styles.metricsRibbon}>
        <button type="button" className={styles.metricPill} onClick={() => navigate('/game')}>
          <span className={`${styles.metricIcon} ${styles.metricEmerald}`}><Trophy size={16} /></span>
          <span className={styles.metricText}>{t('app.level')} {stats.level}</span>
        </button>
        <button type="button" className={styles.metricPill} onClick={() => navigate('/game')}>
          <span className={`${styles.metricIcon} ${styles.metricGold}`}><Star size={16} /></span>
          <span className={styles.metricText}>{t('learning.points', { count: stats.points.toLocaleString() })}</span>
        </button>
        <button type="button" className={styles.metricPill} onClick={() => navigate('/game')}>
          <span className={`${styles.metricIcon} ${styles.metricFlame}`}><Flame size={16} /></span>
          <span className={styles.metricText}>{t('learning.streak', { count: stats.streak })}</span>
        </button>
      </div>

      {/* Grid Layout */}
      <div className={styles.dashboardGrid}>

        {/* Daily Verse */}
        <Card className={styles.dailyVerseCard}>
          <div className={styles.cardHeader}>
            <span className={styles.badgePrimary}>
              <Sparkles size={13} />
              {t('home.verse_of_day')}
            </span>
            <span className={styles.ornamentMark}>۞</span>
          </div>
          <div className={styles.verseContent}>
            <p className={styles.arabicQuote}>«{verse.text}»</p>
            <span className={styles.quoteSource}>{verse.source}</span>
          </div>
        </Card>

        {/* Daily Challenge */}
        <Card className={styles.challengeCard}>
          <div className={styles.flexBetween}>
            <div>
              <span className={styles.badgeGold}>{t('home.daily_challenge')}</span>
              <h4 className={styles.challengeTitle}>{t('home.read_ayahs', { count: challengeTarget })}</h4>
              <p className={styles.challengeSub}>{t('home.progress_of', { read: countRead, target: challengeTarget })}</p>
            </div>
            <div className={styles.challengeCircleWrap}>
              <div className={styles.challengeCircle} style={{ background: `conic-gradient(var(--accent-gold) ${challengePercent}%, var(--secondary-sand) 0)` }}>
                <div className={styles.circleInner}>{challengePercent}%</div>
              </div>
            </div>
          </div>
          <Button variant="secondary" className={styles.fullBtn} onClick={() => navigate('/quran')}>
            {t('home.continue_reading')}
          </Button>
        </Card>

        {/* Daily Hadith */}
        <Card className={styles.hadithCard}>
          <div className={styles.cardHeader}>
            <span className={styles.badgeSecondary}>{t('home.hadith_of_day')}</span>
            <span className={styles.ornamentMark}>۞</span>
          </div>
          <div className={styles.verseContent}>
            <p className={styles.arabicQuote}>«{hadith.text}»</p>
            <span className={styles.quoteSource}>{hadith.source}</span>
          </div>
        </Card>

        {/* Shortcuts */}
        <div className={styles.quickActionsContainer}>
          <Card interactive className={styles.actionCard} onClick={() => navigate('/adhkar')}>
            <div className={styles.actionIconWrap}><Sun size={24} /></div>
            <div className={styles.actionText}>
              <span className={styles.actionTitle}>{t('home.daily_adhkar')}</span>
              <span className={styles.actionSub}>{t('home.daily_adhkar_sub')}</span>
            </div>
          </Card>

          <Card interactive className={styles.actionCard} onClick={() => navigate('/qibla')}>
            <div className={`${styles.actionIconWrap} ${styles.actionIconGold}`}><Navigation size={24} /></div>
            <div className={styles.actionText}>
              <span className={styles.actionTitle}>{t('home.qibla_finder')}</span>
              <span className={styles.actionSub}>{t('home.qibla_finder_sub')}</span>
            </div>
          </Card>
        </div>

        {/* Resume Actions */}
        <Card interactive className={styles.continueCard} onClick={() => navigate('/quran')}>
          <div className={styles.continueContent}>
            <div className={styles.iconWrapperPrimary}>
              <BookOpen size={22} />
            </div>
            <div>
              <h4 className={styles.continueTitle}>{t('home.surah')} {lastRead.surahName}</h4>
              <p className={styles.continueSub}>{t('home.verse')} {lastRead.ayahNumber}</p>
            </div>
          </div>
          <button className={styles.resumeBtn} onClick={(e) => { e.stopPropagation(); navigate('/quran'); }}>
            {t('home.resume')}
          </button>
        </Card>

        <Card interactive className={styles.continueCard} onClick={() => setIsPlaying(!isPlaying)}>
          <div className={styles.continueContent}>
            <div className={`${styles.iconWrapperSecondary} ${isPlaying ? 'animate-pulse' : ''}`}>
              {isPlaying ? <Pause size={22} /> : <Play size={22} />}
            </div>
            <div>
              <h4 className={styles.continueTitle}>{t('home.recitation_title')}</h4>
              <p className={styles.continueSub}>
                {isPlaying ? t('home.now_reciting') : (RECITERS.find(r => r.id === activeReciter)?.name || RECITERS[0].name)}
              </p>
            </div>
          </div>
          <button className={styles.playBtn} onClick={(e) => { e.stopPropagation(); setIsPlaying(!isPlaying); }}>
            {isPlaying ? t('home.pause') : t('home.play')}
          </button>
        </Card>

      </div>
    </div>
  );
}
