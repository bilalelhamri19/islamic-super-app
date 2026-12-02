import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Trophy, Star, Target, Zap, ChevronRight, Check, X } from 'lucide-react';
import { getUserStats, updateUserStats, resetAllProgress, STATS_UPDATED_EVENT } from '../lib/stats';
import styles from './Game.module.css';

const QUIZ_QUESTIONS = {
  1: [
    { id: 1, question: 'ماذا يقول المسلم عند إلقاء التحية؟', options: ['الحمد لله', 'السلام عليكم', 'أستغفر الله', 'لا إله إلا الله'], answer: 1 },
    { id: 2, question: 'كم مرة في اليوم يصلي المسلم الفرائض؟', options: ['3 مرات', '4 مرات', '5 مرات', '6 مرات'], answer: 2 },
    { id: 3, question: 'ما هو اسم كتاب الله الذي أنزل على محمد ﷺ؟', options: ['التوراة', 'الإنجيل', 'الزبور', 'القرآن'], answer: 3 },
    { id: 4, question: 'من هو نبي الله الذي أرسل إلى قوم عاد؟', options: ['نوح عليه السلام', 'هود عليه السلام', 'صالح عليه السلام', 'إبراهيم عليه السلام'], answer: 1 },
    { id: 5, question: 'ما هو الشهر الذي يصوم فيه المسلمون؟', options: ['رمضان', 'شوال', 'ذو الحجة', 'محرم'], answer: 0 },
  ],
  2: [
    { id: 1, question: 'ما هي السورة الأولى في القرآن الكريم؟', options: ['سورة الفاتحة', 'سورة البقرة', 'سورة آل عمران', 'سورة النساء'], answer: 0 },
    { id: 2, question: 'كم يبلغ عدد السور في القرآن الكريم؟', options: ['112 سورة', '113 سورة', '114 سورة', '115 سورة'], answer: 2 },
    { id: 3, question: 'بماذا تُسمى سورة الفاتحة؟', options: ['النور', 'أم الكتاب', 'الحاقة', 'النجم'], answer: 1 },
    { id: 4, question: 'ما هي السورة التي تُقرأ في كل ركعة؟', options: ['البقرة', 'الأنعام', 'الفاتحة', 'المرسلات'], answer: 2 },
    { id: 5, question: 'من هو المَلَك الذي نزل بالوحي على النبي ﷺ؟', options: ['ميكائيل عليه السلام', 'جبريل عليه السلام', 'إسرافيل عليه السلام', 'رضوان عليه السلام'], answer: 1 },
  ],
  3: [
    { id: 1, question: 'من هو أول الأنبياء؟', options: ['آدم عليه السلام', 'نوح عليه السلام', 'إبراهيم عليه السلام', 'موسى عليه السلام'], answer: 0 },
    { id: 2, question: 'من هو النبي الذي بنى الكعبة مع إسماعيل عليه السلام؟', options: ['آدم عليه السلام', 'إبراهيم عليه السلام', 'موسى عليه السلام', 'عيسى عليه السلام'], answer: 1 },
    { id: 3, question: 'كم عدد ركعات صلاة المغرب؟', options: ['ركعتان', 'ثلاث ركعات', 'أربع ركعات', 'خمس ركعات'], answer: 1 },
    { id: 4, question: 'ما هو عدد الركعات في صلاة الفجر؟', options: ['ركعتان', 'ثلاث ركعات', 'أربع ركعات', 'خمس ركعات'], answer: 0 },
    { id: 5, question: 'من هو نبي الله الذي أرسل إلى قوم ثمود؟', options: ['صالح عليه السلام', 'شعيب عليه السلام', 'يونس عليه السلام', 'لوط عليه السلام'], answer: 0 },
  ],
  4: [
    { id: 1, question: 'أي نبي يلقب بأبي الأنبياء؟', options: ['آدم عليه السلام', 'إبراهيم عليه السلام', 'نوح عليه السلام', 'موسى عليه السلام'], answer: 1 },
    { id: 2, question: 'من هو النبي الذي ألقاه إخوته في البئر؟', options: ['يوسف عليه السلام', 'يحيى عليه السلام', 'يونس عليه السلام', 'عيسى عليه السلام'], answer: 0 },
    { id: 3, question: 'أي نبي ابتلعه الحوت ودعا ربه من بطنه؟', options: ['نوح عليه السلام', 'يونس عليه السلام', 'أيوب عليه السلام', 'داود عليه السلام'], answer: 1 },
    { id: 4, question: 'من النبي الذي تكلم في المهد صبياً ليبرئ أمه؟', options: ['عيسى عليه السلام', 'يحيى عليه السلام', 'إسماعيل عليه السلام', 'سليمان عليه السلام'], answer: 0 },
    { id: 5, question: 'من النبي الذي كلم الله تكليماً ولقب بكليم الله؟', options: ['إبراهيم عليه السلام', 'موسى عليه السلام', 'هارون عليه السلام', 'آدم عليه السلام'], answer: 1 },
  ],
  5: [
    { id: 1, question: 'في أي عام ولد النبي محمد ﷺ؟', options: ['عام الفيل', 'عام الحزن', 'عام الوفود', 'عام الخندق'], answer: 0 },
    { id: 2, question: 'أين نزل الوحي أول مرة على النبي محمد ﷺ؟', options: ['جبل الطور', 'غار ثور', 'غار حراء', 'المسجد الحرام'], answer: 2 },
    { id: 3, question: 'ماذا تسمى هجرة النبي من مكة إلى المدينة؟', options: ['الإسراء', 'الهجرة النبوية', 'المعراج', 'فتح مكة'], answer: 1 },
    { id: 4, question: 'ما هي أول غزوة فاصلة للمسلمين في المدينة؟', options: ['غزوة أحد', 'غزوة الخندق', 'غزوة بدر', 'غزوة حنين'], answer: 2 },
    { id: 5, question: 'بماذا كان يلقب النبي في مكة قبل النبوة؟', options: ['الصادق الأمين', 'الكريم', 'الشجاع', 'الحكيم'], answer: 0 },
  ],
  6: [
    { id: 1, question: 'من هي زوجة النبي ﷺ التي لُقبت بالصديقة؟', options: ['خديجة بنت خويلد', 'عائشة بنت أبي بكر', 'حفصة بنت عمر', 'أم سلمة'], answer: 1 },
    { id: 2, question: 'ما هي الغزوة التي فتح فيها المسلمون مكة المكرمة؟', options: ['غزوة تبوك', 'غزوة خيبر', 'فتح مكة', 'غزوة بدر'], answer: 2 },
    { id: 3, question: 'من هو أول الخلفاء الراشدين؟', options: ['عمر بن الخطاب', 'عثمان بن عفان', 'أبو بكر الصديق', 'علي بن أبي طالب'], answer: 2 },
    { id: 4, question: 'من هي أم المؤمنين التي لُقبت بأم المساكين؟', options: ['زينب بنت خزيمة', 'عائشة بنت أبي بكر', 'ميمونة بنت الحارث', 'جويرية بنت الحارث'], answer: 0 },
    { id: 5, question: 'ما هي السورة التي نزلت في ليلة القدر؟', options: ['سورة القدر', 'سورة الليل', 'سورة الضحى', 'سورة الشرح'], answer: 0 },
  ],
};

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

export default function Game() {
  const { t } = useTranslation();
  const [userStats, setUserStats] = useState(() => getUserStats());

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
      const isPass = score >= 4;

      if (isPass) {
        playSound('victory');
        setShowConfetti(true);

        const nextStats = updateUserStats(stats => {
          const currentLevel = stats.level ?? 1;
          const isNewUnlock = activeLevel === currentLevel;
          const pointsGained = isNewUnlock ? 400 : 150;
          return {
            ...stats,
            level: isNewUnlock ? Math.min(currentLevel + 1, 6) : currentLevel,
            points: (stats.points ?? 0) + pointsGained
          };
        });
        setUserStats(nextStats);
      }
    }
  };

  const handleResetLevelProgress = () => {
    if (window.confirm(t('learning.confirm_reset'))) {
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
                  {score >= 4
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

              {score >= 4 ? (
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

      <div className={styles.levelPath}>
        {[1, 2, 3, 4, 5, 6].map(level => {
          const isUnlocked = level <= userStats.level;
          const isCurrent = level === userStats.level;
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
                    <span className={styles.levelTag}>{levelTitle}</span>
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
              {level < 6 && <div className={styles.connector}></div>}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
