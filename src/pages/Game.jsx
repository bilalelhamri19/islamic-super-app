import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Trophy, Star, Target, Zap, ChevronRight, Check, X } from 'lucide-react';
import { getUserStats, updateUserStats, resetAllProgress, STATS_UPDATED_EVENT } from '../lib/stats';
import { QUIZ_QUESTIONS } from '../lib/quizData';
import styles from './Game.module.css';

const playSound = (type) => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const audioCtx = new AudioCtx();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === 'correct') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      osc.start();
      osc.frequency.setValueAtTime(880.00, audioCtx.currentTime + 0.1);
      osc.stop(audioCtx.currentTime + 0.3);
    } else if (type === 'wrong') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140.00, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      osc.start();
      osc.frequency.exponentialRampToValueAtTime(70.00, audioCtx.currentTime + 0.25);
      osc.stop(audioCtx.currentTime + 0.25);
    } else if (type === 'victory') {
      osc.type = 'sine';
      const now = audioCtx.currentTime;
      osc.frequency.setValueAtTime(523.25, now);
      gain.gain.setValueAtTime(0.08, now);
      osc.start();
      osc.frequency.setValueAtTime(659.25, now + 0.12);
      osc.frequency.setValueAtTime(783.99, now + 0.24);
      osc.frequency.setValueAtTime(1046.50, now + 0.36);
      osc.stop(now + 0.7);
    }
  } catch {
    // Ignore audio context restrictions
  }
};

const COMPLETED_LEVELS_KEY = 'mizan_completed_levels';

export default function Game() {
  const { t } = useTranslation();
  const [userStats, setUserStats] = useState(() => getUserStats());
  const [completedLevels, setCompletedLevels] = useState(() => {
    try {
      const saved = localStorage.getItem(COMPLETED_LEVELS_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore malformed data
    }
    return [];
  });

  const [activeLevel, setActiveLevel] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [history, setHistory] = useState([]);
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    const handleSync = () => setUserStats(getUserStats());
    window.addEventListener(STATS_UPDATED_EVENT, handleSync);
    return () => window.removeEventListener(STATS_UPDATED_EVENT, handleSync);
  }, []);

  const handleStartQuiz = (level) => {
    if (level > 1 && userStats.level < level) return;
    setActiveLevel(level);
    setCurrentIdx(0);
    setSelectedIdx(null);
    setSubmitted(false);
    setScore(0);
    setFinished(false);
    setHistory([]);
    setShowConfetti(false);
  };

  const handleSelectOption = (idx) => {
    if (submitted) return;
    setSelectedIdx(idx);
  };

  const handleSubmitAnswer = () => {
    if (selectedIdx === null || submitted) return;
    const questions = QUIZ_QUESTIONS[activeLevel];
    const isCorrect = selectedIdx === questions[currentIdx].answer;

    if (isCorrect) {
      setScore(prev => prev + 1);
      playSound('correct');
    } else {
      playSound('wrong');
    }

    setHistory(prev => [...prev, isCorrect]);
    setSubmitted(true);
  };

  const handleNextQuestion = () => {
    const questions = QUIZ_QUESTIONS[activeLevel];
    if (currentIdx < questions.length - 1) {
      setCurrentIdx(prev => prev + 1);
      setSelectedIdx(null);
      setSubmitted(false);
    } else {
      setFinished(true);
      const passThreshold = Math.ceil(questions.length * 0.8);
      const isPass = score >= passThreshold;

      if (isPass) {
        playSound('victory');
        setShowConfetti(true);

        setCompletedLevels(prev => {
          if (prev.includes(activeLevel)) return prev;
          const updated = [...prev, activeLevel];
          localStorage.setItem(COMPLETED_LEVELS_KEY, JSON.stringify(updated));
          return updated;
        });

        const nextStats = updateUserStats(stats => {
          const currentLevel = stats.level ?? 1;
          const isNewUnlock = activeLevel === currentLevel;
          const pointsGained = isNewUnlock ? 400 : 150;
          return {
            ...stats,
            level: isNewUnlock ? Math.min(currentLevel + 1, 8) : currentLevel,
            points: (stats.points ?? 0) + pointsGained
          };
        });
        setUserStats(nextStats);
      }
    }
  };

  const handleResetLevelProgress = () => {
    if (window.confirm(t('learning.confirm_reset'))) {
      localStorage.removeItem(COMPLETED_LEVELS_KEY);
      setCompletedLevels([]);
      setUserStats(resetAllProgress());
    }
  };

  if (activeLevel !== null) {
    const questions = QUIZ_QUESTIONS[activeLevel];
    const questionObj = questions[currentIdx];

    return (
      <div className={styles.container}>
        {showConfetti && (
          <div className={styles.confettiContainer}>
            {Array.from({ length: 40 }).map((_, i) => (
              <div
                key={i}
                className={styles.confettiPiece}
                style={{
                  left: `${(i * 2.5) % 100}%`,
                  top: `-${(i % 5) * 10}px`,
                  backgroundColor: ['#C8A96B', '#0F5C4D', '#136F63', '#7FAF9A'][i % 4],
                  animationDelay: `${(i % 6) * 0.4}s`,
                  transform: `rotate(${(i * 37) % 360}deg)`
                }}
              />
            ))}
          </div>
        )}

        <button className={styles.backButton} onClick={() => setActiveLevel(null)}>
          <ChevronRight size={20} /> {t('learning.back_to_path')}
        </button>

        {!finished ? (
          <Card className={styles.quizCard}>
            <div className={styles.cardHeader}>
              <span className={styles.levelTag}>
                {t('learning.question', { current: currentIdx + 1, total: questions.length })}
              </span>
              <div className={styles.progressBar}>
                <div
                  className={styles.progressFill}
                  style={{ width: `${(currentIdx / questions.length) * 100}%` }}
                />
              </div>
            </div>

            <h3 className={styles.questionText}>{questionObj.question}</h3>

            <div className={styles.optionsGrid}>
              {questionObj.options.map((option, idx) => {
                let btnClass = styles.optionBtn;
                let suffixIcon = null;

                if (submitted) {
                  if (idx === questionObj.answer) {
                    btnClass = `${styles.optionBtn} ${styles.optionCorrect}`;
                    suffixIcon = <Check size={18} />;
                  } else if (idx === selectedIdx) {
                    btnClass = `${styles.optionBtn} ${styles.optionIncorrect}`;
                    suffixIcon = <X size={18} />;
                  }
                } else if (idx === selectedIdx) {
                  btnClass = `${styles.optionBtn} ${styles.optionSelected}`;
                }

                return (
                  <button
                    key={idx}
                    className={btnClass}
                    onClick={() => handleSelectOption(idx)}
                    disabled={submitted}
                  >
                    <span className={styles.optionLeft}>
                      <span className={styles.optionKey}>{['أ', 'ب', 'ج', 'د'][idx]}</span>
                      <span>{option}</span>
                    </span>
                    {suffixIcon}
                  </button>
                );
              })}
            </div>

            {submitted && (
              <div>
                <div className={`${styles.feedbackBox} ${selectedIdx === questionObj.answer ? styles.correctFeedback : styles.incorrectFeedback}`}>
                  {selectedIdx === questionObj.answer ? (
                    <span>{t('learning.correct')}</span>
                  ) : (
                    <span>{t('learning.wrong_with_answer', { answer: questionObj.options[questionObj.answer] })}</span>
                  )}
                </div>

                <div className="mt-4">
                  <Button variant="primary" className="w-full" onClick={handleNextQuestion}>
                    {currentIdx < questions.length - 1 ? t('learning.next') : t('learning.finish')}
                  </Button>
                </div>
              </div>
            )}

            {!submitted && (
              <div className="mt-4">
                <Button
                  variant="primary"
                  className="w-full"
                  disabled={selectedIdx === null}
                  onClick={handleSubmitAnswer}
                >
                  {t('learning.submit')}
                </Button>
              </div>
            )}
          </Card>
        ) : (
          <Card className={styles.quizCard}>
            <div className={styles.resultsContainer}>
              <Trophy size={64} className={styles.iconStar} style={{ animation: 'bounce 2s infinite' }} />
              <div>
                <h3 className={styles.resultTitle}>
                  {score >= Math.ceil(questions.length * 0.8)
                    ? t('learning.passed', { level: activeLevel })
                    : t('learning.failed_title', { level: activeLevel })}
                </h3>
                <p className={styles.resultSub}>
                  {t('learning.score', { score, total: questions.length })}
                </p>
              </div>

              <div className={styles.scoreDisplay}>
                {Math.round((score / questions.length) * 100)}%
              </div>

              <div className={styles.answersReview}>
                {history.map((correct, i) => (
                  <div
                    key={i}
                    className={`${styles.reviewDot} ${correct ? styles.correct : styles.wrong}`}
                    title={t('learning.question', { current: i + 1, total: questions.length })}
                  />
                ))}
              </div>

              {score >= Math.ceil(questions.length * 0.8) ? (
                <div className={styles.resultMessage}>
                  <p className={styles.successMsg}>{t('learning.success')}</p>
                  <p className={styles.bonusMsg}>{t('learning.bonus_msg')}</p>
                </div>
              ) : (
                <div className={styles.resultMessage}>
                  <p className={styles.failMsg}>{t('learning.fail')}</p>
                  <p className={styles.bonusMsg}>{t('learning.fail_requirement')}</p>
                </div>
              )}

              <div className={styles.resultActions}>
                <Button variant="secondary" className={styles.actionBtn} onClick={() => handleStartQuiz(activeLevel)}>
                  {t('learning.retry')}
                </Button>
                <Button variant="primary" className={styles.actionBtn} onClick={() => setActiveLevel(null)}>
                  {t('learning.continue')}
                </Button>
              </div>
            </div>
          </Card>
        )}
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.pageHeader}>
        <div>
          <p className={styles.pageLabel}>{t('app.learning')}</p>
          <h2 className={styles.pageTitle}>{t('learning.title')}</h2>
          <p className={styles.pageSub}>{t('learning.subtitle')}</p>
        </div>
        <div className={styles.statsRow}>
          <div className={styles.statBadge}>
            <Zap size={16} className={styles.iconFire} />
            <span>{t('learning.streak', { count: userStats.streak })}</span>
          </div>
          <div className={styles.statBadge}>
            <Star size={16} className={styles.iconStar} />
            <span>{t('learning.points', { count: userStats.points.toLocaleString() })}</span>
          </div>
          <button className={styles.resetBtn} onClick={handleResetLevelProgress} title={t('learning.reset')}>
            {t('learning.reset')}
          </button>
        </div>
      </div>

      {completedLevels.length >= 8 && (
        <div className={styles.masteryBanner}>
          <Trophy size={26} className={styles.masteryIcon} />
          <div>
            <strong>مبارك لك! وسام إتمام مسار العلم</strong>
            <span>أتممت جميع المستويات والألغاز الـ 80 بنجاح.</span>
          </div>
        </div>
      )}

      <div className={styles.levelPath}>
        {[1, 2, 3, 4, 5, 6, 7, 8].map(level => {
          const isUnlocked = level <= userStats.level;
          const isCurrent = level === userStats.level;
          const isDone = completedLevels.includes(level) || userStats.level > level;
          const questionCount = QUIZ_QUESTIONS[level]?.length || 10;
          const levelTitle = t('learning.level', { level });
          const levelDesc = t(`learning.levels.${level}`);

          return (
            <React.Fragment key={level}>
              <div className={styles.pathNode}>
                <div className={`${styles.nodeCircle} ${isUnlocked ? styles.activeNode : styles.lockedNode}`}>
                  {isUnlocked ? <Star size={24} fill={isCurrent ? 'currentColor' : 'none'} /> : <Target size={24} />}
                </div>
                <Card className={`${styles.levelCard} ${!isUnlocked ? styles.lockedCard : ''}`}>
                  <div className={styles.cardHeaderInfo}>
                    <div className={styles.levelMetaRow}>
                      <span className={styles.levelTag}>{levelTitle}</span>
                      <span className={styles.questionCountBadge}>{questionCount} أسئلة</span>
                      {isDone && (
                        <span className={styles.completedLevelBadge}>
                          <Check size={12} />
                          مكتمل
                        </span>
                      )}
                    </div>
                    <h3 className={styles.levelTitle}>{levelDesc}</h3>
                  </div>
                  {isUnlocked ? (
                    <div>
                      <div className="mt-4">
                        <Button variant="primary" className="w-full" onClick={() => handleStartQuiz(level)}>
                          {userStats.level > level ? t('learning.retake_quiz') : t('learning.start_quiz')}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className={styles.lockedDesc}>{t('learning.locked_msg')}</p>
                  )}
                </Card>
              </div>
              {level < 8 && <div className={styles.connector}></div>}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
