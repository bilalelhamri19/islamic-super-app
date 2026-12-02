import { createContext, useContext } from 'react';

export const PrayerTimesContext = createContext({
  prayers: null,
  nextPrayer: null,
  timeLeft: null,
  isLoading: true,
  error: null
});

export function usePrayerContext() {
  return useContext(PrayerTimesContext);
}
