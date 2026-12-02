import { usePrayerTimes } from '../hooks/usePrayerTimes';
import { PrayerTimesContext } from './prayerContext';

export function PrayerTimesProvider({ children }) {
  const value = usePrayerTimes();
  return (
    <PrayerTimesContext.Provider value={value}>
      {children}
    </PrayerTimesContext.Provider>
  );
}
