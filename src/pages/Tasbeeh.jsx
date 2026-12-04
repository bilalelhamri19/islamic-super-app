import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../components/ui/Card';
import { RotateCcw, Target, Award, Zap, Plus, Trash2, Volume2, VolumeX } from 'lucide-react';
import { updateUserStats } from '../lib/stats';
import styles from './Tasbeeh.module.css';

const DEFAULT_ZIKR_LIST = [
  { id: 1, text: "سُبْحَانَ اللَّهِ", target: 33 },
  { id: 2, text: "الْحَمْدُ لِلَّهِ", target: 33 },
  { id: 3, text: "اللَّهُ أَكْبَرُ", target: 34 },
  { id: 4, text: "لَا إِلَهَ إِلَّا اللَّهُ", target: 100 },
  { id: 5, text: "أَسْتَغْفِرُ اللَّهَ", target: 100 },
  { id: 6, text: "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ", target: 100 }
];

const CUSTOM_ZIKR_KEY = 'mizan_custom_adhkar';

function playTickSound(isFinish = false) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isFinish ? 784 : 520, ctx.currentTime);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (isFinish ? 0.25 : 0.06));
    osc.start();
    osc.stop(ctx.currentTime + (isFinish ? 0.25 : 0.06));
  } catch {
    // Ignore audio context restrictions
  }
}

export default function Tasbeeh() {
  const { t } = useTranslation();
  const [customList, setCustomList] = useState(() => {
    try {
      const saved = localStorage.getItem(CUSTOM_ZIKR_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore malformed data
    }
    return [];
  });
  const [showAddForm, setShowAddForm] = useState(false);
  const [newText, setNewText] = useState('');
  const [newTarget, setNewTarget] = useState(33);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeZikrIdx, setActiveZikrIdx] = useState(0);
  const [count, setCount] = useState(0);
  const [totalCount, setTotalCount] = useState(() => {
    try {
      return parseInt(localStorage.getItem('mizan_total_tasbeeh') || '0', 10);
    } catch {
      return 0;
    }
  });

  const zikrList = [...DEFAULT_ZIKR_LIST, ...customList];
  const safeIdx = activeZikrIdx < zikrList.length ? activeZikrIdx : 0;
  const activeZikr = zikrList[safeIdx];
  const progressPercent = Math.min(100, (count / activeZikr.target) * 100);
  const isCompleted = count >= activeZikr.target;
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (progressPercent / 100) * circumference;

  const handleTap = useCallback(() => {
    if (count >= activeZikr.target) return;

    if (navigator.vibrate) {
      navigator.vibrate(50);
    }

    const nextCount = count + 1;
    if (soundEnabled) {
      playTickSound(nextCount === activeZikr.target);
    }

    setCount(nextCount);
    setTotalCount(prev => {
      const newTotal = prev + 1;
      localStorage.setItem('mizan_total_tasbeeh', newTotal.toString());
      return newTotal;
    });

    if (nextCount === activeZikr.target) {
      if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
      updateUserStats(stats => ({
        ...stats,
        points: (stats.points ?? 0) + 20,
        totalAdhkar: (stats.totalAdhkar ?? 0) + 1
      }));
    }
  }, [count, activeZikr.target, soundEnabled]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === 'Space' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
        e.preventDefault();
        handleTap();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleTap]);

  const handleAddCustom = (e) => {
    e.preventDefault();
    const cleaned = newText.trim();
    const parsedTarget = Math.max(1, Math.min(10000, parseInt(newTarget, 10) || 33));
    if (!cleaned) return;
    const item = { id: `custom-${customList.length + 1}-${cleaned.slice(0, 8)}`, text: cleaned, target: parsedTarget, custom: true };
    const nextCustom = [...customList, item];
    setCustomList(nextCustom);
    localStorage.setItem(CUSTOM_ZIKR_KEY, JSON.stringify(nextCustom));
    setNewText('');
    setNewTarget(33);
    setShowAddForm(false);
    setActiveZikrIdx(DEFAULT_ZIKR_LIST.length + nextCustom.length - 1);
    setCount(0);
  };

  const removeCustomZikr = (id, e) => {
    e.stopPropagation();
    const nextCustom = customList.filter(c => c.id !== id);
    setCustomList(nextCustom);
    localStorage.setItem(CUSTOM_ZIKR_KEY, JSON.stringify(nextCustom));
    setActiveZikrIdx(0);
    setCount(0);
  };

  const handleReset = () => {
    setCount(0);
  };

  const selectZikr = (idx) => {
    setActiveZikrIdx(idx);
    setCount(0);
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.pageHeader}>
        <div>
          <p className={styles.pageLabel}>{t('tasbeeh.label')}</p>
          <h2 className={styles.pageTitle}>{t('tasbeeh.title')}</h2>
          <p className={styles.pageSub}>{t('tasbeeh.subtitle')}</p>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.soundToggleBtn}
            onClick={() => setSoundEnabled(!soundEnabled)}
            title={soundEnabled ? 'كتم صوت النقرة' : 'تفعيل صوت النقرة'}
          >
            {soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
          <div className={styles.statsBadge}>
            <Award size={18} className={styles.iconGold} />
            <span>{t('tasbeeh.total', { count: totalCount })}</span>
          </div>
        </div>
      </div>

      {/* Main Counter Area */}
      <div className={styles.mainLayout}>
        <div className={styles.controlPanel}>
          <Card className={styles.selectorCard}>
            <div className={styles.selectorTopRow}>
              <span className={styles.selectorLabel}>{t('tasbeeh.select_dhikr')}</span>
              <button
                type="button"
                className={styles.addCustomBtn}
                onClick={() => setShowAddForm(!showAddForm)}
              >
                <Plus size={14} />
                <span>ذكر خاص</span>
              </button>
            </div>

            {showAddForm && (
              <form className={styles.customForm} onSubmit={handleAddCustom}>
                <input
                  type="text"
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  placeholder="أدخل الذكر هنا..."
                  className={styles.customInput}
                  maxLength={60}
                />
                <div className={styles.customFormRow}>
                  <input
                    type="number"
                    min="1"
                    max="10000"
                    value={newTarget}
                    onChange={(e) => setNewTarget(e.target.value)}
                    className={styles.customTargetInput}
                    aria-label="الهدف"
                  />
                  <button type="submit" className={styles.customSaveBtn}>إضافة</button>
                </div>
              </form>
            )}

            <div className={styles.zikrChips}>
              {zikrList.map((zikr, idx) => (
                <div
                  key={zikr.id}
                  onClick={() => selectZikr(idx)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter') selectZikr(idx); }}
                  className={`${styles.zikrChip} ${idx === safeIdx ? styles.zikrChipActive : ''}`}
                >
                  <span className={styles.zikrChipText}>{zikr.text}</span>
                  <div className={styles.zikrChipRight}>
                    <span className={styles.zikrChipTarget}>{zikr.target}</span>
                    {zikr.custom && (
                      <button
                        type="button"
                        className={styles.deleteCustomBtn}
                        onClick={(e) => removeCustomZikr(zikr.id, e)}
                        title="حذف الذكر"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className={styles.targetInfo}>
              <Target size={16} />
              <span>{t('tasbeeh.target', { count: activeZikr.target })}</span>
            </div>
          </Card>

          <Card className={styles.infoCard}>
            <h4 className={styles.infoTitle}><Zap size={18} className={styles.iconEmerald} /> {t('tasbeeh.virtue')}</h4>
            <p className={styles.infoDesc}>{t('tasbeeh.virtue_text')}</p>
          </Card>
        </div>

        <div className={styles.counterSection}>
          <p className={styles.activeZikrBanner}>{activeZikr.text}</p>
          <div className={styles.counterCircleWrap}>
            <svg className={styles.progressSvg} viewBox="0 0 100 100">
              <circle
                className={styles.progressBg}
                cx="50" cy="50" r={radius}
              />
              <circle
                className={`${styles.progressValue} ${isCompleted ? styles.progressCompleted : ''}`}
                cx="50" cy="50" r={radius}
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>

            <button
              className={`${styles.tapArea} ${isCompleted ? styles.tapAreaDone : ''}`}
              onClick={handleTap}
              disabled={isCompleted}
            >
              <span className={styles.countNumber}>{count}</span>
              <span className={styles.countLabel}>
                {isCompleted ? t('tasbeeh.completed') : t('tasbeeh.tap_to_count')}
              </span>
            </button>
          </div>

          <div className={styles.counterActions}>
            <button className={styles.resetBtn} onClick={handleReset}>
              <RotateCcw size={18} />
              {t('tasbeeh.reset')}
            </button>
            {isCompleted && (
              <button
                className={styles.nextBtn}
                onClick={() => selectZikr((safeIdx + 1) % zikrList.length)}
              >
                {t('tasbeeh.next_dhikr')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
