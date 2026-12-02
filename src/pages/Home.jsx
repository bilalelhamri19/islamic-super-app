import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Play, Pause, Sun, BookOpen, Navigation } from 'lucide-react';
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

export default function Home() {
  const navigate = useNavigate();
  const { t } = useTranslation();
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

  return (
    <div className={styles.container}>

      {/* Hero Section */}
      <section className={styles.hero}>
        <div className={styles.prayerHero}>
          <div className={styles.currentPrayer}>
            <span className={styles.prayerLabel}>{t('home.next_prayer')}</span>
            <h2 className={styles.prayerTitle}>
              {isLoading ? t('home.loading_prayers') : (t(`home.prayers.${nextPrayer}`) || '...')}
            </h2>
            <span className={styles.prayerTimer}>
              {isLoading ? t('home.fetching_location') : t('home.remaining', { time: timeLeft })}
            </span>
          </div>
          <div className={styles.prayerList}>
            {['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].map(p => (
              <div key={p} className={`${styles.prayerItem} ${p === nextPrayer ? styles.activePrayer : ''}`}>
                <span className={styles.pName}>{t(`home.prayers.${p}`)}</span>
                {prayers && <span className={styles.pTime}>{prayers[p]}</span>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Grid Layout */}
      <div className={styles.dashboardGrid}>

        {/* Daily Verse */}
        <Card className={styles.dailyVerseCard}>
          <div className={styles.cardHeader}>
            <span className={styles.badgePrimary}>{t('home.verse_of_day')}</span>
          </div>
          <div className={styles.verseContent}>
            <p className={styles.arabicQuote}>"{verse.text}"</p>
            <p className={styles.quoteSource}>— {verse.source}</p>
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
              <div className={styles.challengeCircle} style={{ background: `conic-gradient(var(--accent-gold) ${challengePercent}%, var(--secondary-ivory) 0)` }}>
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
          </div>
          <div className={styles.verseContent}>
            <p className={styles.arabicQuote}>"{hadith.text}"</p>
            <p className={styles.quoteSource}>— {hadith.source}</p>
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
            <div className={styles.actionIconWrap}><Navigation size={24} /></div>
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
