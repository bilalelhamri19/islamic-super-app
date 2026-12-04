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
  Clock,
  Heart,
  ArrowUpLeft,
  MapPin,
  Copy,
  Check
} from 'lucide-react';
import { usePrayerContext } from '../context/prayerContext';
import { PRESET_CITIES } from '../hooks/usePrayerTimes';
import { formatHijriDate } from '../lib/hijri';
import { RECITERS } from '../lib/reciters';
import { getUserStats, getChallengeTarget, setChallengeTarget, STATS_UPDATED_EVENT } from '../lib/stats';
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
  const { t } = useTranslation();
  const [isPlaying, setIsPlaying] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);
  const audioRef = useRef(null);
  const { prayers, sunrise, nextPrayer, timeLeft, hijri, cityId, selectCity, isLoading } = usePrayerContext();

  const dayOfWeek = new Date().getDay();
  const verse = DAILY_VERSES[dayOfWeek];
  const hadith = DAILY_HADITHS[dayOfWeek];

  const [stats, setStats] = useState(() => getUserStats());
  const [challengeTarget, setChallengeTargetState] = useState(() => getChallengeTarget());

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
      setChallengeTargetState(getChallengeTarget());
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
  const ringRadius = 36;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (challengePercent / 100) * ringCircumference;

  const hijriDisplay = formatHijriDate('ar', hijri);

  const currentCityName = PRESET_CITIES.find(c => c.id === cityId)?.nameAr || 'الدار البيضاء';

  const handleCopy = (key, text, source) => {
    navigator.clipboard?.writeText(`«${text}» — ${source}`).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    }).catch(() => {});
  };

  const handleCopyPrayers = () => {
    if (!prayers) return;
    const lines = [
      `أوقات الصلاة — ${currentCityName}${hijriDisplay ? ` (${hijriDisplay})` : ''}`,
      `الفجر: ${prayers.Fajr || '--:--'}`,
      sunrise ? `الشروق: ${sunrise}` : null,
      `الظهر: ${prayers.Dhuhr || '--:--'}`,
      `العصر: ${prayers.Asr || '--:--'}`,
      `المغرب: ${prayers.Maghrib || '--:--'}`,
      `العشاء: ${prayers.Isha || '--:--'}`
    ].filter(Boolean).join('\n');

    navigator.clipboard?.writeText(lines).then(() => {
      setCopiedKey('prayers');
      setTimeout(() => setCopiedKey(null), 1800);
    }).catch(() => {});
  };

  const handleTargetChange = (nextVal) => {
    setChallengeTargetState(setChallengeTarget(nextVal));
  };

  return (
    <div className={styles.container}>

      {/* Split Sanctuary Hero */}
      <section className={styles.hero}>
        <svg className={styles.mihrabBg} viewBox="0 0 220 240" fill="none" aria-hidden="true">
          <path
            d="M20 240V114C20 58 60 18 110 6C160 18 200 58 200 114V240"
            stroke="rgba(253, 230, 138, 0.16)"
            strokeWidth="2"
          />
          <path
            d="M40 240V118C40 72 72 38 110 26C148 38 180 72 180 118V240"
            stroke="rgba(255, 255, 255, 0.1)"
            strokeWidth="1.5"
            strokeDasharray="5 5"
          />
        </svg>

        <div className={styles.heroGrid}>
          <div className={styles.heroMain}>
            <div className={styles.heroTopRow}>
              <span className={styles.heroPill}>
                <Clock size={14} />
                {t('home.next_prayer')}
              </span>
              <label className={styles.heroCitySelectWrap}>
                <MapPin size={13} />
                <select
                  aria-label="City"
                  value={cityId}
                  onChange={(e) => selectCity(e.target.value)}
                  className={styles.heroCitySelect}
                >
                  {PRESET_CITIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameAr}
                    </option>
                  ))}
                </select>
              </label>
              {hijriDisplay && <span className={styles.heroDatePill}>{hijriDisplay}</span>}
              {sunrise && (
                <span className={styles.heroDatePill}>
                  <Sunrise size={13} />
                  الشروق {sunrise}
                </span>
              )}
            </div>

            <div className={styles.currentPrayer}>
              <p className={styles.heroGreeting}>{t('app.greeting')} {t('app.name')}</p>
              <h2 className={styles.prayerTitle}>
                {isLoading ? t('home.loading_prayers') : (t(`home.prayers.${nextPrayer}`) || '...')}
              </h2>
              <span className={styles.prayerTimer}>
                {isLoading ? t('home.fetching_location') : t('home.remaining', { time: timeLeft })}
              </span>
            </div>
          </div>

          <div className={styles.prayerDeck}>
            <div className={styles.prayerDeckHeader}>
              <span className={styles.prayerDeckTitle}>مواقيت اليوم</span>
              <button
                type="button"
                className={styles.prayerCopyBtn}
                onClick={handleCopyPrayers}
                disabled={!prayers}
                title="نسخ مواقيت الصلاة"
              >
                {copiedKey === 'prayers' ? <Check size={13} /> : <Copy size={13} />}
                <span>{copiedKey === 'prayers' ? 'تم النسخ' : 'نسخ المواقيت'}</span>
              </button>
            </div>
            {['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].map(p => {
              const Icon = PRAYER_ICONS[p];
              const isNext = p === nextPrayer;
              return (
                <div key={p} className={`${styles.prayerItem} ${isNext ? styles.activePrayer : ''}`}>
                  <div className={styles.prayerItemStart}>
                    <span className={styles.prayerItemIcon}><Icon size={17} /></span>
                    <span className={styles.pName}>{t(`home.prayers.${p}`)}</span>
                  </div>
                  <span className={styles.pTime}>{prayers ? prayers[p] : '--:--'}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Progress Metrics Strip */}
      <div className={styles.metricsRibbon}>
        <button type="button" className={styles.metricPill} onClick={() => navigate('/game')}>
          <span className={`${styles.metricIcon} ${styles.metricEmerald}`}><Trophy size={17} /></span>
          <span className={styles.metricText}>{t('app.level')} {stats.level}</span>
        </button>
        <button type="button" className={styles.metricPill} onClick={() => navigate('/game')}>
          <span className={`${styles.metricIcon} ${styles.metricGold}`}><Star size={17} /></span>
          <span className={styles.metricText}>{t('learning.points', { count: stats.points.toLocaleString() })}</span>
        </button>
        <button type="button" className={styles.metricPill} onClick={() => navigate('/game')}>
          <span className={`${styles.metricIcon} ${styles.metricFlame}`}><Flame size={17} /></span>
          <span className={styles.metricText}>{t('learning.streak', { count: stats.streak })}</span>
        </button>
      </div>

      {/* Quick Access 4-Tile Bento Bar */}
      <div className={styles.quickAccessGrid}>
        <Card interactive className={styles.quickTile} onClick={() => navigate('/quran')}>
          <div className={`${styles.quickTileIcon} ${styles.tileEmerald}`}><BookOpen size={22} /></div>
          <div className={styles.quickTileMeta}>
            <span className={styles.quickTileTitle}>{t('app.quran')}</span>
            <ArrowUpLeft size={15} className={styles.tileArrow} />
          </div>
        </Card>

        <Card interactive className={styles.quickTile} onClick={() => navigate('/adhkar')}>
          <div className={`${styles.quickTileIcon} ${styles.tileGold}`}><Sun size={22} /></div>
          <div className={styles.quickTileMeta}>
            <span className={styles.quickTileTitle}>{t('app.adhkar')}</span>
            <ArrowUpLeft size={15} className={styles.tileArrow} />
          </div>
        </Card>

        <Card interactive className={styles.quickTile} onClick={() => navigate('/qibla')}>
          <div className={`${styles.quickTileIcon} ${styles.tileBlue}`}><Navigation size={22} /></div>
          <div className={styles.quickTileMeta}>
            <span className={styles.quickTileTitle}>{t('app.qibla')}</span>
            <ArrowUpLeft size={15} className={styles.tileArrow} />
          </div>
        </Card>

        <Card interactive className={styles.quickTile} onClick={() => navigate('/tasbeeh')}>
          <div className={`${styles.quickTileIcon} ${styles.tileRose}`}><Heart size={22} /></div>
          <div className={styles.quickTileMeta}>
            <span className={styles.quickTileTitle}>{t('app.tasbeeh')}</span>
            <ArrowUpLeft size={15} className={styles.tileArrow} />
          </div>
        </Card>
      </div>

      {/* Bento Dashboard Grid */}
      <div className={styles.dashboardGrid}>

        {/* Daily Verse */}
        <Card className={styles.dailyVerseCard}>
          <div className={styles.cardHeader}>
            <span className={styles.badgePrimary}>
              <Sparkles size={13} />
              {t('home.verse_of_day')}
            </span>
            <button
              type="button"
              className={styles.copyMiniBtn}
              onClick={() => handleCopy('verse', verse.text, verse.source)}
              title="نسخ الآية"
            >
              {copiedKey === 'verse' ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
          <div className={styles.verseContent}>
            <p className={styles.arabicQuote}>«{verse.text}»</p>
            <span className={styles.quoteSource}>{verse.source}</span>
          </div>
        </Card>

        {/* Daily Challenge with SVG Ring */}
        <Card className={styles.challengeCard}>
          <div className={styles.flexBetween}>
            <div>
              <span className={styles.badgeGold}>{t('home.daily_challenge')}</span>
              <h4 className={styles.challengeTitle}>{t('home.read_ayahs', { count: challengeTarget })}</h4>
              <p className={styles.challengeSub}>{t('home.progress_of', { read: countRead, target: challengeTarget })}</p>
            </div>
            <div className={styles.svgRingWrap}>
              <svg viewBox="0 0 88 88" className={styles.svgRing}>
                <circle className={styles.svgRingBg} cx="44" cy="44" r={ringRadius} />
                <circle
                  className={styles.svgRingValue}
                  cx="44"
                  cy="44"
                  r={ringRadius}
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <span className={styles.svgRingText}>{challengePercent}%</span>
            </div>
          </div>
          <div className={styles.targetPresetsRow}>
            <span className={styles.targetPresetsLabel}>هدف اليوم:</span>
            <div className={styles.targetPresets}>
              {[5, 10, 20, 30].map(val => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleTargetChange(val)}
                  className={`${styles.targetChip} ${challengeTarget === val ? styles.targetChipActive : ''}`}
                >
                  {val}
                </button>
              ))}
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
            <button
              type="button"
              className={styles.copyMiniBtn}
              onClick={() => handleCopy('hadith', hadith.text, hadith.source)}
              title="نسخ الحديث"
            >
              {copiedKey === 'hadith' ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
          <div className={styles.verseContent}>
            <p className={styles.arabicQuote}>«{hadith.text}»</p>
            <span className={styles.quoteSource}>{hadith.source}</span>
          </div>
        </Card>

        {/* Resume & Audio Stack */}
        <div className={styles.resumeColumn}>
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
              <div className={`${styles.iconWrapperSecondary} ${isPlaying ? styles.playingIconWrap : ''}`}>
                {isPlaying ? <Pause size={22} /> : <Play size={22} />}
              </div>
              <div>
                <h4 className={styles.continueTitle}>{t('home.recitation_title')}</h4>
                <p className={styles.continueSub}>
                  {isPlaying ? t('home.now_reciting') : (RECITERS.find(r => r.id === activeReciter)?.name || RECITERS[0].name)}
                </p>
              </div>
            </div>
            <div className={styles.playActionGroup}>
              {isPlaying && (
                <div className={styles.waveform} aria-hidden="true">
                  <span /><span /><span /><span />
                </div>
              )}
              <button className={styles.playBtn} onClick={(e) => { e.stopPropagation(); setIsPlaying(!isPlaying); }}>
                {isPlaying ? t('home.pause') : t('home.play')}
              </button>
            </div>
          </Card>
        </div>

      </div>
    </div>
  );
}
