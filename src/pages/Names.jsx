import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, Copy, Check, Volume2, VolumeX } from 'lucide-react';
import styles from './Names.module.css';

const NAMES_OF_ALLAH = [
  { id: 1, name: "الرَّحْمَنُ", meaning: "كثير الرحمة بجميع خلقه في الدنيا والآخرة" },
  { id: 2, name: "الرَّحِيمُ", meaning: "الذي يرحم المؤمنين يوم القيامة" },
  { id: 3, name: "الْمَلِكُ", meaning: "المالك الحقيقي لكل شيء، المتصرف في خلقه" },
  { id: 4, name: "الْقُدُّوسُ", meaning: "المنزه عن كل نقص وعيب" },
  { id: 5, name: "السَّلَامُ", meaning: "السالم من العيوب، ومانح السلام والأمان" },
  { id: 6, name: "الْمُؤْمِنُ", meaning: "المصدق لرسله بالمعجزات، وواهب الأمن لخلقه" },
  { id: 7, name: "الْمُهَيْمِنُ", meaning: "الرقيب الحافظ لكل شيء" },
  { id: 8, name: "الْعَزِيزُ", meaning: "الغالب الذي لا يغلب، والقوي الذي لا يقهر" },
  { id: 9, name: "الْجَبَّارُ", meaning: "الذي يجبر قلوب المنكسرين، ويقهر الجبابرة" },
  { id: 10, name: "الْمُتَكَبِّرُ", meaning: "المنفرد بالعظمة والكبرياء، المتعالي عن صفات الخلق" },
  { id: 11, name: "الْخَالِقُ", meaning: "الذي أوجد كل شيء من العدم على غير مثال سابق" },
  { id: 12, name: "الْبَارِئُ", meaning: "الذي خلق المخلوقات بريئة من التفاوت، وأوجدها من العدم" },
  { id: 13, name: "الْمُصَوِّرُ", meaning: "الذي أعطى لكل مخلوق صورته وشكله المتميز" },
  { id: 14, name: "الْغَفَّارُ", meaning: "كثير المغفرة للذنوب، الساتر لعيوب عباده" },
  { id: 15, name: "الْقَهَّارُ", meaning: "الغالب الذي قهر المخلوقات بقدرته" },
  { id: 16, name: "الْوَهَّابُ", meaning: "كثير العطاء بغير عوض ولا مقابل" },
  { id: 17, name: "الرَّزَّاقُ", meaning: "الذي خلق الأرزاق والمتكفل بإيصالها لخلقه" },
  { id: 18, name: "الْفَتَّاحُ", meaning: "الذي يفتح مغاليق الأمور ويحكم بين عباده بالحق" },
  { id: 19, name: "الْعَلِيمُ", meaning: "الذي أحاط علمه بكل شيء ظاهراً وباطناً" },
  { id: 20, name: "الْقَابِضُ", meaning: "الذي يقبض الرزق عمن يشاء بحكمته" },
  { id: 21, name: "الْبَاسِطُ", meaning: "الذي يوسع الرزق لمن يشاء بفضله" },
  { id: 22, name: "الْخَافِضُ", meaning: "الذي يخفض الجبابرة والمتكبرين" },
  { id: 23, name: "الرَّافِعُ", meaning: "الذي يرفع المتقين في الدنيا والآخرة" },
  { id: 24, name: "الْمُعِزُّ", meaning: "الذي يعز من يشاء بطاعته" },
  { id: 25, name: "الْمُذِلُّ", meaning: "الذي يذل من يشاء بمعصيته ومخالفته" },
  { id: 26, name: "السَّمِيعُ", meaning: "الذي لا يخفى عليه شيء في الأرض ولا في السماء" },
  { id: 27, name: "الْبَصِيرُ", meaning: "الذي يرى كل شيء وإن صغر أو دق" },
  { id: 28, name: "الْحَكَمُ", meaning: "الذي يفصل بين مخلوقاته بالعدل والمساواة" },
  { id: 29, name: "الْعَدْلُ", meaning: "المنزه عن الظلم والجور في أحكامه وأفعاله" },
  { id: 30, name: "اللَّطِيفُ", meaning: "البر بعباده الذي يلطف بهم من حيث لا يعلمون" },
  { id: 31, name: "الْخَبِيرُ", meaning: "العالم ببواطن الأمور وخفاياها" },
  { id: 32, name: "الْحَلِيمُ", meaning: "الذي لا يعجل بالعقوبة على من عصاه" },
  { id: 33, name: "الْعَظِيمُ", meaning: "الذي لا يحيط بعظمته العقل" },
  { id: 34, name: "الْغَفُورُ", meaning: "كثير المغفرة والتجاوز عن الذنوب" },
  { id: 35, name: "الشَّكُورُ", meaning: "الذي يجازي على العمل القليل بالثواب الجزيل" },
  { id: 36, name: "الْعَلِيُّ", meaning: "المرتفع قدراً ومكانة عن جميع خلقه" },
  { id: 37, name: "الْكَبِيرُ", meaning: "الموصوف بالجلال وكبرياء الشأن" },
  { id: 38, name: "الْحَفِيظُ", meaning: "الذي يحفظ الكون من الخلل والعباد من المهالك" },
  { id: 39, name: "الْمُقِيتُ", meaning: "خالق الأقوات وموصلها للكائنات" },
  { id: 40, name: "الْحَسِيبُ", meaning: "الكافي لعباده المتوكلين عليه" },
  { id: 41, name: "الْجَلِيلُ", meaning: "صاحب الجلال والعظمة في ذاته وصفاته" },
  { id: 42, name: "الْكَرِيمُ", meaning: "كثير الخير العظيم العطاء" },
  { id: 43, name: "الرَّقِيبُ", meaning: "المطلع على العباد وأعمالهم" },
  { id: 44, name: "الْمُجِيبُ", meaning: "الذي يستجيب دعاء الداعين" },
  { id: 45, name: "الْوَاسِعُ", meaning: "الذي وسع رزقه جميع خلقه ورحمته كل شيء" },
  { id: 46, name: "الْحَكِيمُ", meaning: "المتصف بالحكمة في خلقه وأمره" },
  { id: 47, name: "الْوَدُودُ", meaning: "المحب لعباده الصالحين والمحبوب لهم" },
  { id: 48, name: "الْمَجِيدُ", meaning: "البالغ النهاية في المجد والكثرة في الكرم" },
  { id: 49, name: "الْبَاعِثُ", meaning: "محيي الموتى ويوم القيامة" },
  { id: 50, name: "الشَّهِيدُ", meaning: "الحاضر الذي لا يغيب عنه شيء" },
  { id: 51, name: "الْحَقُّ", meaning: "الذي لا شك في وجوده وربوبيته" },
  { id: 52, name: "الْوَكِيلُ", meaning: "المتكفل بأمور خلقه القائم بها" },
  { id: 53, name: "الْقَوِيُّ", meaning: "صاحب القدرة التامة التي لا يعجزها شيء" },
  { id: 54, name: "الْمَتِينُ", meaning: "الشديد القوة الذي لا تلحقه مشقة" },
  { id: 55, name: "الْوَلِيُّ", meaning: "الناصر والمحب للمؤمنين" },
  { id: 56, name: "الْحَمِيدُ", meaning: "المستحق للحمد والثناء" },
  { id: 57, name: "الْمُحْصِي", meaning: "الذي أحاط بكل شيء علماً وعدداً" },
  { id: 58, name: "الْمُبْدِئُ", meaning: "الذي أوجد الكائنات من العدم" },
  { id: 59, name: "الْمُعِيدُ", meaning: "الذي يعيد الخلق بعد الموت" },
  { id: 60, name: "الْمُحْيِي", meaning: "الذي يحيي الموتى ويهب الحياة" },
  { id: 61, name: "الْمُمِيتُ", meaning: "الذي يكتب الموت على المخلوقات" },
  { id: 62, name: "الْحَيُّ", meaning: "الباقي الذي لا يموت" },
  { id: 63, name: "الْقَيُّومُ", meaning: "القائم بنفسه والمقيم لغيره" },
  { id: 64, name: "الْوَاجِدُ", meaning: "الذي لا يعوزه شيء، الغني عن كل شيء" },
  { id: 65, name: "الْمَاجِدُ", meaning: "صاحب الكرم والشرف والمجد الكامل" },
  { id: 66, name: "الْوَاحِدُ", meaning: "المتفرد في ذاته وصفاته وأفعاله" },
  { id: 67, name: "الْأَحَدُ", meaning: "الذي لا شبيه له ولا نظير ولا شريك" },
  { id: 68, name: "الصَّمَدُ", meaning: "الذي يقصده الخلائق في حوائجهم" },
  { id: 69, name: "الْقَادِرُ", meaning: "صاحب القدرة المطلقة على كل شيء" },
  { id: 70, name: "الْمُقْتَدِرُ", meaning: "الذي يقدر على ما يشاء بلا ممانعة" },
  { id: 71, name: "الْمُقَدِّمُ", meaning: "الذي يقدم الأشياء ويضعها في مواضعها" },
  { id: 72, name: "الْمُؤَخِّرُ", meaning: "الذي يؤخر الأشياء ويضعها في مواضعها" },
  { id: 73, name: "الْأَوَّلُ", meaning: "الذي ليس قبله شيء" },
  { id: 74, name: "الْآخِرُ", meaning: "الذي ليس بعده شيء" },
  { id: 75, name: "الظَّاهِرُ", meaning: "الذي ليس فوقه شيء" },
  { id: 76, name: "الْبَاطِنُ", meaning: "الذي ليس دونه شيء" },
  { id: 77, name: "الْوَالِي", meaning: "المالك للأشياء المتصرف فيها" },
  { id: 78, name: "الْمُتَعَالِي", meaning: "المنزه عن صفات المخلوقين" },
  { id: 79, name: "الْبَرُّ", meaning: "العطوف على عباده كثير الإحسان" },
  { id: 80, name: "التَّوَّابُ", meaning: "الذي يقبل التوبة عن عباده ويعفو عن السيئات" },
  { id: 81, name: "الْمُنْتَقِمُ", meaning: "الذي يعاقب الطغاة والمجرمين" },
  { id: 82, name: "الْعَفُوُّ", meaning: "الذي يترك المؤاخذة على الذنوب" },
  { id: 83, name: "الرَّءُوفُ", meaning: "شديد الرحمة والعطف" },
  { id: 84, name: "مَالِكُ الْمُلْكِ", meaning: "المنفرد بالتصرف في ملكه كيف يشاء" },
  { id: 85, name: "ذُو الْجَلَالِ وَالْإِكْرَامِ", meaning: "المستحق للتعظيم والتكريم" },
  { id: 86, name: "الْمُقْسِطُ", meaning: "العادل في حكمه وفعله" },
  { id: 87, name: "الْجَامِعُ", meaning: "الذي يجمع الخلائق يوم الحساب" },
  { id: 88, name: "الْغَنِيُّ", meaning: "المستغني عن كل شيء سواه" },
  { id: 89, name: "الْمُغْنِي", meaning: "الذي يعطي من يشاء ويكفيه" },
  { id: 90, name: "الْمَانِعُ", meaning: "الذي يمنع البلاء عن من يشاء ويمنع العطاء بحكمة" },
  { id: 91, name: "الضَّارُّ", meaning: "الذي يمس بالضر من يشاء بحكمة" },
  { id: 92, name: "النَّافِعُ", meaning: "الذي يوصل النفع والخير لمن يشاء" },
  { id: 93, name: "النُّورُ", meaning: "الذي بنوره تستنير السماوات والأرض" },
  { id: 94, name: "الْهَادِي", meaning: "الذي يهدي القلوب ويرشد الخلائق" },
  { id: 95, name: "الْبَدِيعُ", meaning: "خالق الأشياء على غير مثال سابق" },
  { id: 96, name: "الْبَاقِي", meaning: "الدائم الذي لا يفنى ولا يزول" },
  { id: 97, name: "الْوَارِثُ", meaning: "الذي يبقى بعد فناء الخلائق" },
  { id: 98, name: "الرَّشِيدُ", meaning: "الذي يرشد الخلائق ويهديهم للصواب" },
  { id: 99, name: "الصَّبُورُ", meaning: "الذي لا يعاجل العصاة بالعقوبة بل يمهلهم" }
];

export default function Names() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [playingId, setPlayingId] = useState(null);

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  const copyName = (item) => {
    navigator.clipboard?.writeText(`${item.name} — ${item.meaning}`).then(() => {
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 1600);
    }).catch(() => {});
  };

  const speakName = (item) => {
    if (!('speechSynthesis' in window)) return;
    if (playingId === item.id) {
      window.speechSynthesis.cancel();
      setPlayingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(`${item.name}. ${item.meaning}`);
    utterance.lang = 'ar-SA';
    utterance.rate = 0.85;
    const voices = window.speechSynthesis.getVoices();
    const arabicVoice = voices.find(v => v.lang.startsWith('ar'));
    if (arabicVoice) utterance.voice = arabicVoice;
    utterance.onend = () => setPlayingId(null);
    utterance.onerror = () => setPlayingId(null);
    setPlayingId(item.id);
    window.speechSynthesis.speak(utterance);
  };

  const normalizedQuery = query.trim().replace(/[\u064B-\u065F\u0670]/g, '');
  const filteredNames = normalizedQuery
    ? NAMES_OF_ALLAH.filter((item) => {
        const plainName = item.name.replace(/[\u064B-\u065F\u0670]/g, '');
        return plainName.includes(normalizedQuery) || item.meaning.includes(normalizedQuery);
      })
    : NAMES_OF_ALLAH;

  return (
    <div className={styles.container}>
      <div className={styles.pageHeader}>
        <div>
          <p className={styles.pageLabel}>{t('names.label')}</p>
          <h2 className={styles.pageTitle}>{t('names.title')}</h2>
          <p className={styles.pageSub}>{t('names.subtitle')}</p>
        </div>
        <div className={styles.searchWrap}>
          <Search size={17} className={styles.searchIcon} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('names.search_placeholder')}
            className={styles.searchInput}
          />
          {normalizedQuery && (
            <span className={styles.searchCount}>
              عرض {filteredNames.length} من 99
            </span>
          )}
        </div>
      </div>

      {filteredNames.length === 0 ? (
        <div className={styles.emptyState}>
          لم يتم العثور على اسم مطابق لـ «{query}»
        </div>
      ) : (
        <div className={styles.gridContainer}>
          {filteredNames.map((item) => {
            const isPlaying = playingId === item.id;
            return (
              <div key={item.id} className={styles.nameCard}>
                <div className={styles.cardHeader}>
                  <span className={styles.numberBadge}>{item.id}</span>
                  <div className={styles.cardMiniActions}>
                    <button
                      type="button"
                      className={`${styles.miniActionBtn} ${isPlaying ? styles.miniActionActive : ''}`}
                      onClick={() => speakName(item)}
                      title="استماع"
                    >
                      {isPlaying ? <VolumeX size={13} /> : <Volume2 size={13} />}
                    </button>
                    <button
                      type="button"
                      className={styles.miniActionBtn}
                      onClick={() => copyName(item)}
                      title="نسخ الاسم والمعنى"
                    >
                      {copiedId === item.id ? <Check size={13} /> : <Copy size={13} />}
                    </button>
                  </div>
                </div>
                <h3 className={styles.arabicName}>{item.name}</h3>
                <p className={styles.nameMeaning}>{item.meaning}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
