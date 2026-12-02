const HIJRI_MONTHS_AR = [
  'محرم',
  'صفر',
  'ربيع الأول',
  'ربيع الآخر',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذو القعدة',
  'ذو الحجة'
];

const HIJRI_MONTHS_EN = [
  'Muharram',
  'Safar',
  "Rabi' al-Awwal",
  "Rabi' al-Thani",
  'Jumada al-Ula',
  'Jumada al-Akhirah',
  'Rajab',
  "Sha'ban",
  'Ramadan',
  'Shawwal',
  "Dhu al-Qi'dah",
  'Dhu al-Hijjah'
];

export function formatHijriDate(lang = 'ar', apiHijri = null) {
  const isAr = lang.startsWith('ar');
  if (apiHijri && apiHijri.day && apiHijri.month && apiHijri.year) {
    const monthName = isAr
      ? (apiHijri.month.ar || HIJRI_MONTHS_AR[(apiHijri.month.number || 1) - 1])
      : (apiHijri.month.en || HIJRI_MONTHS_EN[(apiHijri.month.number || 1) - 1]);
    return isAr
      ? `${apiHijri.day} ${monthName} ${apiHijri.year} هـ`
      : `${apiHijri.day} ${monthName} ${apiHijri.year} AH`;
  }

  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric'
    }).formatToParts(new Date());

    const day = parts.find(p => p.type === 'day')?.value;
    const monthNum = parseInt(parts.find(p => p.type === 'month')?.value || '0', 10);
    const year = parts.find(p => p.type === 'year')?.value;

    if (day && monthNum >= 1 && monthNum <= 12 && year) {
      const monthName = isAr ? HIJRI_MONTHS_AR[monthNum - 1] : HIJRI_MONTHS_EN[monthNum - 1];
      return isAr ? `${day} ${monthName} ${year} هـ` : `${day} ${monthName} ${year} AH`;
    }
  } catch {
    // Fallback below
  }
  return '';
}
