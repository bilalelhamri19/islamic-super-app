const STATS_KEY = 'mizan_user_stats';
const CHALLENGE_TARGET_KEY = 'mizan_challenge_target';
export const STATS_UPDATED_EVENT = 'mizan_stats_updated';

export const DEFAULT_STATS = {
  points: 0,
  streak: 0,
  level: 1,
  totalAyahs: 0,
  totalAdhkar: 0,
  lastActiveDate: '',
  dailyRead: {
    date: '',
    count: 0,
    readAyahs: []
  }
};

function getDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getUserStats() {
  try {
    const saved = localStorage.getItem(STATS_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...DEFAULT_STATS,
        ...parsed,
        points: parsed.points ?? DEFAULT_STATS.points,
        streak: parsed.streak ?? DEFAULT_STATS.streak,
        level: parsed.level ?? DEFAULT_STATS.level,
        totalAyahs: parsed.totalAyahs ?? DEFAULT_STATS.totalAyahs,
        totalAdhkar: parsed.totalAdhkar ?? DEFAULT_STATS.totalAdhkar,
        lastActiveDate: parsed.lastActiveDate ?? '',
        dailyRead: parsed.dailyRead ?? DEFAULT_STATS.dailyRead
      };
    }
  } catch {
    // Ignore malformed localStorage data
  }
  return { ...DEFAULT_STATS, dailyRead: { ...DEFAULT_STATS.dailyRead, readAyahs: [] } };
}

export function saveUserStats(stats) {
  localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  window.dispatchEvent(new Event(STATS_UPDATED_EVENT));
  return stats;
}

function withUpdatedStreak(stats) {
  const today = getDateKey();
  if (stats.lastActiveDate === today) {
    return stats;
  }
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getDateKey(yesterday);
  const nextStreak = stats.lastActiveDate === yesterdayKey ? (stats.streak ?? 0) + 1 : 1;
  return {
    ...stats,
    streak: nextStreak,
    lastActiveDate: today
  };
}

export function updateUserStats(updater) {
  const current = getUserStats();
  const updated = updater(current);
  return saveUserStats(withUpdatedStreak(updated));
}

export function recordAyahRead(surahNumber, ayahNumber) {
  const today = new Date().toDateString();
  const ayahKey = `${surahNumber}:${ayahNumber}`;
  let changed = false;

  const current = getUserStats();
  const dailyRead =
    current.dailyRead && current.dailyRead.date === today
      ? { ...current.dailyRead, readAyahs: [...(current.dailyRead.readAyahs || [])] }
      : { date: today, count: 0, readAyahs: [] };

  if (!dailyRead.readAyahs.includes(ayahKey)) {
    dailyRead.readAyahs.push(ayahKey);
    dailyRead.count = dailyRead.readAyahs.length;
    changed = true;
    saveUserStats(
      withUpdatedStreak({
        ...current,
        points: (current.points ?? 0) + 5,
        totalAyahs: (current.totalAyahs ?? 0) + 1,
        dailyRead
      })
    );
  }
  return changed;
}

export function getChallengeTarget() {
  try {
    const raw = parseInt(localStorage.getItem(CHALLENGE_TARGET_KEY) || '5', 10);
    if (!Number.isNaN(raw) && raw >= 1 && raw <= 100) return raw;
  } catch {
    // Ignore invalid target
  }
  return 5;
}

export function setChallengeTarget(value) {
  const clamped = Math.max(1, Math.min(100, parseInt(value, 10) || 5));
  localStorage.setItem(CHALLENGE_TARGET_KEY, String(clamped));
  window.dispatchEvent(new Event(STATS_UPDATED_EVENT));
  return clamped;
}

export function resetAllProgress() {
  const fresh = { ...DEFAULT_STATS, dailyRead: { ...DEFAULT_STATS.dailyRead, readAyahs: [] } };
  saveUserStats(fresh);
  return fresh;
}

export function saveLastRead(surahNumber, surahName, ayahNumber) {
  localStorage.setItem(
    'mizan_last_read',
    JSON.stringify({
      surahNumber,
      surahName,
      ayahNumber,
      timestamp: Date.now()
    })
  );
  window.dispatchEvent(new Event(STATS_UPDATED_EVENT));
}

export function toggleSavedBookmark(bookmarks, surahNum, ayahNum) {
  const newBookmarks = [...bookmarks];
  const index = newBookmarks.findIndex(b => b.surah === surahNum && b.ayah === ayahNum);
  if (index > -1) {
    newBookmarks.splice(index, 1);
  } else {
    newBookmarks.push({ surah: surahNum, ayah: ayahNum, timestamp: Date.now() });
  }
  localStorage.setItem('mizan_bookmarks', JSON.stringify(newBookmarks));
  return newBookmarks;
}
