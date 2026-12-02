import { createContext, useContext } from 'react';

export const PrayerTimesContext = createContext({
  prayers: null,
  nextPrayer: null,
  timeLeft: null,
  hijri: null,
  timezone: null,
  cityId: 'gps',
  selectCity: () => {},
  isLoading: true,
  error: null
});

export function usePrayerContext() {
  return useContext(PrayerTimesContext);
}
