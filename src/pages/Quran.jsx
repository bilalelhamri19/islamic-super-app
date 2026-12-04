import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Settings2, BookOpenText, FastForward, Rewind, Play, Pause, ChevronDown, Mic2, Bookmark, BookmarkCheck, Copy, Check, ListRestart, Trash2 } from 'lucide-react';
import { RECITERS } from '../lib/reciters';
import { recordAyahRead, saveLastRead, toggleSavedBookmark } from '../lib/stats';
import styles from './Quran.module.css';

const FONT_SIZES = ['1.55rem', '1.85rem', '2.2rem'];
const QUICK_SURAHS = [
  { number: 1, label: 'الفاتحة' },
  { number: 2, label: 'البقرة' },
  { number: 18, label: 'الكهف' },
  { number: 36, label: 'يس' },
  { number: 55, label: 'الرحمن' },
  { number: 56, label: 'الواقعة' },
  { number: 67, label: 'الملك' },
  { number: 112, label: 'الإخلاص' }
];

function formatAudioTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function Quran() {
  const { t } = useTranslation();
  const [showTafsir, setShowTafsir] = useState(false);
  const [fontSizeIdx, setFontSizeIdx] = useState(() => {
    try {
      const saved = parseInt(localStorage.getItem('mizan_quran_font_idx') || '1', 10);
      if (saved >= 0 && saved < FONT_SIZES.length) return saved;
    } catch {
      // Ignore invalid value
    }
    return 1;
  });
  const [surahs, setSurahs] = useState([]);
  const [selectedSurah, setSelectedSurah] = useState(() => {
    try {
      const saved = localStorage.getItem('mizan_last_read');
      if (saved) return JSON.parse(saved).surahNumber || 18;
    } catch {
      // Ignore malformed data
    }
    return 18;
  });
  const [activeAyah, setActiveAyah] = useState(() => {
    try {
      const saved = localStorage.getItem('mizan_last_read');
      if (saved) return JSON.parse(saved).ayahNumber || 1;
    } catch {
      // Ignore malformed data
    }
    return 1;
  });
  const activeAyahRef = useRef(activeAyah);

  const [activeReciter, setActiveReciter] = useState(() => {
    try {
      const saved = localStorage.getItem('mizan_reciter');
      if (saved) return saved;
    } catch {
      // Ignore malformed data
    }
    return 'afs';
  });
  const [bookmarks, setBookmarks] = useState(() => {
    try {
      const saved = localStorage.getItem('mizan_bookmarks');
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore malformed data
    }
    return [];
  });

  const [ayahs, setAyahs] = useState([]);
  const [loadedSurah, setLoadedSurah] = useState(null);
  const [showSurahDropdown, setShowSurahDropdown] = useState(false);
  const [surahSearch, setSurahSearch] = useState('');
  const [copiedAyah, setCopiedAyah] = useState(null);
  const [showReciterDropdown, setShowReciterDropdown] = useState(false);
  const [showBookmarksPanel, setShowBookmarksPanel] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoNext, setAutoNext] = useState(true);
  const [audioProgress, setAudioProgress] = useState({ current: 0, duration: 0 });
  const shouldAutoPlayRef = useRef(false);
  const audioRef = useRef(null);

  const loading = loadedSurah !== selectedSurah;

  const stopAudioIfPlaying = () => {
    shouldAutoPlayRef.current = false;
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPlaying(false);
    setAudioProgress({ current: 0, duration: 0 });
  };

  const toggleAudio = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      shouldAutoPlayRef.current = false;
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  };

  const handleAudioEnded = () => {
    if (autoNext && selectedSurah < 114) {
      shouldAutoPlayRef.current = true;
      activeAyahRef.current = 1;
      setSelectedSurah(prev => prev + 1);
      setActiveAyah(1);
      setAudioProgress({ current: 0, duration: 0 });
    } else {
      setIsPlaying(false);
    }
  };

  const handleSeek = (e) => {
    const val = Number(e.target.value);
    if (audioRef.current && Number.isFinite(val)) {
      audioRef.current.currentTime = val;
      setAudioProgress(prev => ({ ...prev, current: val }));
    }
  };

  useEffect(() => {
    fetch('https://api.alquran.cloud/v1/surah')
      .then(r => r.json())
      .then(data => { if (data.code === 200) setSurahs(data.data); })
      .catch(err => console.error('Failed to load surahs', err));
  }, []);

  useEffect(() => {
    if (!selectedSurah) return undefined;
    let cancelled = false;

    Promise.all([
      fetch(`https://api.alquran.cloud/v1/surah/${selectedSurah}/quran-uthmani`).then(r => r.json()),
      fetch(`https://api.alquran.cloud/v1/surah/${selectedSurah}/ar.jalalayn`).then(r => r.json()).catch(() => null)
    ])
      .then(([arData, tafsirData]) => {
        if (cancelled) return;
        if (arData.code === 200) {
          const bismillahPrefix = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ';
          const mergedAyahs = arData.data.ayahs.map((ayah, index) => {
            let text = ayah.text;
            if (index === 0 && selectedSurah !== 1 && selectedSurah !== 9 && text.startsWith(bismillahPrefix)) {
              text = text.slice(bismillahPrefix.length);
            }
            return {
              number: ayah.numberInSurah,
              text,
              tafsir: (tafsirData && tafsirData.code === 200 && tafsirData.data.ayahs[index])
                ? tafsirData.data.ayahs[index].text
                : null
            };
          });
          setAyahs(mergedAyahs);
        }
      })
      .catch(err => console.error('Failed to load ayahs', err))
      .finally(() => {
        if (!cancelled) setLoadedSurah(selectedSurah);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedSurah]);

  useEffect(() => {
    if (!loading && ayahs.length > 0) {
      const timer = setTimeout(() => {
        const el = document.getElementById(`ayah-${activeAyahRef.current}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 300);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [loading, selectedSurah, ayahs.length]);

  const isBookmarked = (surahNum, ayahNum) => {
    return bookmarks.some(b => b.surah === surahNum && b.ayah === ayahNum);
  };

  const toggleBookmark = (surahNum, ayahNum) => {
    setBookmarks(toggleSavedBookmark(bookmarks, surahNum, ayahNum));
  };

  const handleVerseClick = (ayahNumber) => {
    activeAyahRef.current = ayahNumber;
    setActiveAyah(ayahNumber);
    const currentSurahObj = surahs.find(s => s.number === selectedSurah);
    if (currentSurahObj) {
      saveLastRead(selectedSurah, currentSurahObj.name.replace('سُورَةُ ', ''), ayahNumber);
      recordAyahRead(selectedSurah, ayahNumber);
    }
  };

  const selectSurah = (surahNumber) => {
    stopAudioIfPlaying();
    activeAyahRef.current = 1;
    setSelectedSurah(surahNumber);
    setActiveAyah(1);
    setShowSurahDropdown(false);
    setShowBookmarksPanel(false);
  };

  const jumpToBookmark = (surahNum, ayahNum) => {
    setShowBookmarksPanel(false);
    if (surahNum === selectedSurah) {
      activeAyahRef.current = ayahNum;
      setActiveAyah(ayahNum);
      const el = document.getElementById(`ayah-${ayahNum}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    stopAudioIfPlaying();
    activeAyahRef.current = ayahNum;
    setSelectedSurah(surahNum);
    setActiveAyah(ayahNum);
  };

  const handleReciterSelect = (id) => {
    stopAudioIfPlaying();
    setActiveReciter(id);
    localStorage.setItem('mizan_reciter', id);
    setShowReciterDropdown(false);
  };

  const cycleFontSize = () => {
    const nextIdx = (fontSizeIdx + 1) % FONT_SIZES.length;
    setFontSizeIdx(nextIdx);
    localStorage.setItem('mizan_quran_font_idx', String(nextIdx));
  };

  const nextSurah = () => { if (selectedSurah < 114) selectSurah(selectedSurah + 1); };
  const prevSurah = () => { if (selectedSurah > 1) selectSurah(selectedSurah - 1); };

  const currentSurahObj = surahs.find(s => s.number === selectedSurah);
  const currentReciterObj = RECITERS.find(r => r.id === activeReciter) || RECITERS[0];
  const audioSrc = `${currentReciterObj.url}${String(selectedSurah).padStart(3, '0')}.mp3`;

  const filteredSurahs = surahSearch.trim()
    ? surahs.filter(s =>
        s.name.includes(surahSearch.trim()) ||
        String(s.number).includes(surahSearch.trim())
      )
    : surahs;

  const copyAyahText = (ayah) => {
    const surahTitle = currentSurahObj?.name || '';
    navigator.clipboard?.writeText(`${ayah.text} (${surahTitle} - ${ayah.number})`).then(() => {
      setCopiedAyah(ayah.number);
      setTimeout(() => setCopiedAyah(null), 1800);
    }).catch(() => {});
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.surahInfo}>
          <div className={styles.selectorsRow}>
            <div className={styles.dropdownWrapper}>
              <button className={styles.selectorBtn} onClick={() => setShowSurahDropdown(!showSurahDropdown)}>
                <span className={styles.badgePrimary}>{t('quran.surah_badge', { number: selectedSurah })}</span>
                <ChevronDown size={14} className={styles.selectorIcon} />
              </button>

              {showSurahDropdown && (
                <div className={styles.dropdownMenu}>
                  <div className={styles.dropdownSearchWrap}>
                    <input
                      type="search"
                      value={surahSearch}
                      onChange={(e) => setSurahSearch(e.target.value)}
                      placeholder="ابحث عن سورة..."
                      className={styles.dropdownSearchInput}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                  {filteredSurahs.map(surah => (
                    <button
                      key={surah.number}
                      className={`${styles.dropdownItem} ${selectedSurah === surah.number ? styles.activeItem : ''}`}
                      onClick={() => selectSurah(surah.number)}
                    >
                      <span className={styles.dropIndex}>{surah.number}.</span>
                      <span className={styles.dropNameAr}>{surah.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className={styles.dropdownWrapper}>
              <button className={styles.selectorBtn} onClick={() => setShowReciterDropdown(!showReciterDropdown)}>
                <Mic2 size={14} className={styles.selectorIcon} />
                <span className={styles.badgeSecondary}>{currentReciterObj.name}</span>
                <ChevronDown size={14} className={styles.selectorIcon} />
              </button>

              {showReciterDropdown && (
                <div className={styles.dropdownMenu}>
                  {RECITERS.map(reciter => (
                    <button
                      key={reciter.id}
                      className={`${styles.dropdownItem} ${activeReciter === reciter.id ? styles.activeItem : ''}`}
                      onClick={() => handleReciterSelect(reciter.id)}
                    >
                      <span className={styles.dropNameAr} style={{ fontSize: '0.9rem' }}>{reciter.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {currentSurahObj ? (
            <>
              <h2 className={styles.pageTitle}>{currentSurahObj.name}</h2>
              <span className={styles.pageSub}>
                {currentSurahObj.revelationType === 'Meccan' ? t('quran.meccan') : t('quran.medinan')} • {t('quran.ayahs_count', { count: currentSurahObj.numberOfAyahs })}
              </span>
            </>
          ) : (
            <h2 className={styles.pageTitle}>{t('quran.loading_ayahs')}</h2>
          )}
        </div>

        <div className={styles.actions}>
          <div className={styles.dropdownWrapper}>
            <button
              className={`${styles.iconBtn} ${showBookmarksPanel ? styles.iconBtnActive : ''}`}
              onClick={() => setShowBookmarksPanel(!showBookmarksPanel)}
              title="الآيات المحفوظة"
            >
              <BookmarkCheck size={20} />
              {bookmarks.length > 0 && <span className={styles.bookmarkCountBadge}>{bookmarks.length}</span>}
            </button>

            {showBookmarksPanel && (
              <div className={styles.bookmarksPopover}>
                <div className={styles.bookmarksHeader}>
                  <span>الآيات المحفوظة ({bookmarks.length})</span>
                </div>
                {bookmarks.length === 0 ? (
                  <p className={styles.bookmarksEmpty}>اضغط على أيقونة الحفظ بجانب أي آية لحفظها هنا.</p>
                ) : (
                  <div className={styles.bookmarksList}>
                    {bookmarks.map((bm) => {
                      const bmSurah = surahs.find(s => s.number === bm.surah);
                      const bmLabel = bmSurah ? bmSurah.name : `السورة ${bm.surah}`;
                      return (
                        <div key={`${bm.surah}:${bm.ayah}`} className={styles.bookmarkRow}>
                          <button
                            type="button"
                            className={styles.bookmarkJumpBtn}
                            onClick={() => jumpToBookmark(bm.surah, bm.ayah)}
                          >
                            <span className={styles.bookmarkSurahName}>{bmLabel}</span>
                            <span className={styles.bookmarkAyahTag}>الآية {bm.ayah}</span>
                          </button>
                          <button
                            type="button"
                            className={styles.bookmarkRemoveBtn}
                            onClick={() => toggleBookmark(bm.surah, bm.ayah)}
                            title="حذف الإشارة"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
          <button
            className={`${styles.iconBtn} ${showTafsir ? styles.iconBtnActive : ''}`}
            onClick={() => setShowTafsir(!showTafsir)}
            title={t('quran.show_tafsir')}
          >
            <BookOpenText size={20} />
          </button>
          <button
            className={styles.iconBtn}
            onClick={cycleFontSize}
            title={t('quran.settings')}
          >
            <Settings2 size={20} />
          </button>
        </div>
      </div>

      {/* Quick Surah Shortcuts */}
      <div className={styles.quickSurahsBar}>
        {QUICK_SURAHS.map(item => (
          <button
            key={item.number}
            type="button"
            onClick={() => selectSurah(item.number)}
            className={`${styles.quickSurahChip} ${selectedSurah === item.number ? styles.quickSurahChipActive : ''}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className={styles.readerArea}>
        {selectedSurah !== 1 && selectedSurah !== 9 && (
          <div className={styles.bismillahWrap}>
            <div className={styles.bismillahLine} />
            <div className={styles.bismillah}>
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </div>
            <div className={styles.bismillahLine} />
          </div>
        )}

        {loading ? (
          <div className={styles.loaderContainer}>
            <div className={styles.spinner}></div>
            <p className={styles.loadingText}>{t('quran.loading_ayahs')}</p>
          </div>
        ) : (
          <div className={styles.versesList}>
            {ayahs.map((ayah) => (
              <div
                key={ayah.number}
                id={`ayah-${ayah.number}`}
                className={`${styles.verseRow} ${ayah.number === activeAyah ? styles.activeVerseRow : ''}`}
                onClick={() => handleVerseClick(ayah.number)}
              >
                <div className={styles.verseNumberWrap}>
                  <div className={styles.verseNumber}>
                    <svg className={styles.verseStarSvg} viewBox="0 0 40 40" aria-hidden="true">
                      <rect x="7" y="7" width="26" height="26" rx="4" fill="none" stroke="currentColor" strokeWidth="1.6" />
                      <rect x="7" y="7" width="26" height="26" rx="4" fill="none" stroke="currentColor" strokeWidth="1.6" transform="rotate(45 20 20)" />
                    </svg>
                    <span className={styles.verseNumText}>{ayah.number}</span>
                  </div>
                  <button
                    className={`${styles.bookmarkBtn} ${isBookmarked(selectedSurah, ayah.number) ? styles.bookmarkBtnActive : ''}`}
                    onClick={(e) => { e.stopPropagation(); toggleBookmark(selectedSurah, ayah.number); }}
                    title={t('quran.bookmark')}
                  >
                    {isBookmarked(selectedSurah, ayah.number) ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
                  </button>
                  <button
                    className={styles.bookmarkBtn}
                    onClick={(e) => { e.stopPropagation(); copyAyahText(ayah); }}
                    title="نسخ الآية"
                  >
                    {copiedAyah === ayah.number ? <Check size={15} /> : <Copy size={15} />}
                  </button>
                </div>
                <div className={styles.verseContent}>
                  <p className={styles.quranicText} style={{ fontSize: FONT_SIZES[fontSizeIdx] }}>{ayah.text} ۝</p>

                  {showTafsir && (
                    <div className={styles.tafsirPanel}>
                      <div className={styles.tafsirHeader}>
                        <span className={styles.tafsirLabel}>{t('quran.tafsir_jalalayn')}</span>
                      </div>
                      <p className={styles.tafsirText}>{ayah.tafsir || t('quran.tafsir_unavailable')}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className={styles.audioPlayer}>
        <div className={styles.audioPlayerTop}>
          <div className={styles.playerInfo}>
            <div className={styles.playerInfoRow}>
              {isPlaying && (
                <div className={styles.waveform} aria-hidden="true">
                  <span /><span /><span /><span />
                </div>
              )}
              <span className={styles.reciterName}>{currentReciterObj.name}</span>
            </div>
            <span className={styles.nowPlaying}>
              {t('home.surah')} {currentSurahObj?.name.replace('سُورَةُ ', '') || '...'}
            </span>
          </div>
          <div className={styles.playerControls}>
            <button
              type="button"
              className={`${styles.controlBtn} ${autoNext ? styles.controlBtnActive : ''}`}
              onClick={() => setAutoNext(!autoNext)}
              title={autoNext ? 'إيقاف الانتقال التلقائي للسورة التالية' : 'تفعيل الانتقال التلقائي للسورة التالية'}
            >
              <ListRestart size={18} />
            </button>
            <button className={styles.controlBtn} onClick={nextSurah} title={t('quran.next_surah')}><FastForward size={20} /></button>
            <button className={`${styles.controlBtn} ${styles.playBtn} ${isPlaying ? styles.playBtnActive : ''}`} onClick={toggleAudio}>
              {isPlaying ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" />}
            </button>
            <button className={styles.controlBtn} onClick={prevSurah} title={t('quran.prev_surah')}><Rewind size={20} /></button>
          </div>
        </div>
        <div className={styles.audioScrubberRow}>
          <span className={styles.audioTime}>{formatAudioTime(audioProgress.current)}</span>
          <input
            type="range"
            min={0}
            max={audioProgress.duration || 0}
            value={audioProgress.current}
            onChange={handleSeek}
            disabled={!audioProgress.duration}
            className={styles.audioRange}
            aria-label="تقديم أو تأخير التلاوة"
          />
          <span className={styles.audioTime}>{formatAudioTime(audioProgress.duration)}</span>
        </div>
        <audio
          ref={audioRef}
          src={audioSrc}
          onCanPlay={() => {
            if (shouldAutoPlayRef.current && audioRef.current) {
              shouldAutoPlayRef.current = false;
              audioRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
            }
          }}
          onLoadedMetadata={(e) => {
            setAudioProgress({ current: 0, duration: e.currentTarget.duration || 0 });
          }}
          onTimeUpdate={(e) => {
            setAudioProgress({
              current: e.currentTarget.currentTime || 0,
              duration: e.currentTarget.duration || 0
            });
          }}
          onEnded={handleAudioEnded}
        />
      </div>
    </div>
  );
}
