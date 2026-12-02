import { useState, useEffect, useCallback } from 'react';

const PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
const COORDS_STORAGE_KEY = 'mizan_prayer_location';

export const PRESET_CITIES = [
  { id: 'gps', nameAr: 'موقعي الحالي (GPS)', nameEn: 'My Location (GPS)', lat: null, lng: null },
  { id: 'casablanca', nameAr: 'الدار البيضاء', nameEn: 'Casablanca', lat: 33.5731, lng: -7.5898 },
  { id: 'rabat', nameAr: 'الرباط', nameEn: 'Rabat', lat: 34.0209, lng: -6.8416 },
  { id: 'marrakech', nameAr: 'مراكش', nameEn: 'Marrakech', lat: 31.6295, lng: -7.9811 },
  { id: 'fes', nameAr: 'فاس', nameEn: 'Fes', lat: 34.0181, lng: -5.0078 },
  { id: 'tangier', nameAr: 'طنجة', nameEn: 'Tangier', lat: 35.7595, lng: -5.8340 },
  { id: 'agadir', nameAr: 'أكادير', nameEn: 'Agadir', lat: 30.4278, lng: -9.5981 },
  { id: 'oujda', nameAr: 'وجدة', nameEn: 'Oujda', lat: 34.6867, lng: -1.9114 },
  { id: 'makkah', nameAr: 'مكة المكرمة', nameEn: 'Makkah', lat: 21.4225, lng: 39.8262 },
  { id: 'madinah', nameAr: 'المدينة المنورة', nameEn: 'Madinah', lat: 24.4672, lng: 39.6111 },
  { id: 'cairo', nameAr: 'القاهرة', nameEn: 'Cairo', lat: 30.0444, lng: 31.2357 },
  { id: 'riyadh', nameAr: 'الرياض', nameEn: 'Riyadh', lat: 24.7136, lng: 46.6753 },
  { id: 'paris', nameAr: 'باريس', nameEn: 'Paris', lat: 48.8566, lng: 2.3522 },
  { id: 'london', nameAr: 'لندن', nameEn: 'London', lat: 51.5074, lng: -0.1278 }
];

function formatTimeLeft(ms) {
  if (ms < 0) return '00:00:00';
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

function timeStrToSeconds(timeStr) {
  const clean = timeStr.split(' ')[0];
  const [hours, minutes] = clean.split(':').map(n => parseInt(n, 10));
  return (hours * 3600) + (minutes * 60);
}

function getNowInTimezone(timeZone) {
  try {
    if (timeZone) {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).formatToParts(new Date());

      const get = (type) => parts.find(p => p.type === type)?.value || '00';
      let hour = parseInt(get('hour'), 10);
      if (hour === 24) hour = 0;
      const minute = parseInt(get('minute'), 10);
      const second = parseInt(get('second'), 10);
      const dateStr = `${get('day')}-${get('month')}-${get('year')}`;
      return {
        seconds: (hour * 3600) + (minute * 60) + second,
        hhmm: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
        dateStr
      };
    }
  } catch {
    // Fallback to local Date below
  }

  const now = new Date();
  const h = now.getHours();
  const m = now.getMinutes();
  const s = now.getSeconds();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return {
    seconds: (h * 3600) + (m * 60) + s,
    hhmm: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
    dateStr: `${dd}-${mm}-${yyyy}`
  };
}

function getSavedLocation() {
  try {
    const raw = localStorage.getItem(COORDS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.cityId) return parsed;
    }
  } catch {
    // Ignore malformed data
  }
  return { cityId: 'gps' };
}

export function usePrayerTimes() {
  const [locationPref, setLocationPref] = useState(() => getSavedLocation());
  const [data, setData] = useState({
    prayers: null,
    nextPrayer: null,
    timeLeft: null,
    hijri: null,
    timezone: null,
    cityId: locationPref.cityId,
    isLoading: true,
    error: null
  });

  const selectCity = useCallback((cityId) => {
    const nextPref = { cityId };
    localStorage.setItem(COORDS_STORAGE_KEY, JSON.stringify(nextPref));
    setLocationPref(nextPref);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let intervalId = null;

    const loadTimings = async (latitude, longitude, activeCityId) => {
      try {
        const now = new Date();
        const dd = String(now.getDate()).padStart(2, '0');
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const yyyy = now.getFullYear();

        // Let Aladhan automatically choose the official local method for the coordinates (e.g. Morocco method 21)
        const res = await fetch(
          `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${latitude}&longitude=${longitude}`
        );
        if (!res.ok) throw new Error('Network response was not ok');

        const json = await res.json();
        if (cancelled) return;

        const timings = json.data.timings;
        const tz = json.data.meta?.timezone || null;
        const hijri = json.data.date?.hijri || null;

        const prayerTimes = {};
        PRAYERS.forEach(p => {
          if (timings[p]) prayerTimes[p] = timings[p].split(' ')[0];
        });

        const updateCountdown = () => {
          const { seconds: nowSeconds } = getNowInTimezone(tz);
          let nextP = null;
          let msLeft = 0;

          for (const prayer of PRAYERS) {
            if (prayerTimes[prayer]) {
              const prayerSec = timeStrToSeconds(prayerTimes[prayer]);
              if (prayerSec > nowSeconds) {
                nextP = prayer;
                msLeft = (prayerSec - nowSeconds) * 1000;
                break;
              }
            }
          }

          if (!nextP && prayerTimes.Fajr) {
            nextP = 'Fajr';
            const fajrSec = timeStrToSeconds(prayerTimes.Fajr);
            msLeft = (86400 - nowSeconds + fajrSec) * 1000;
          }

          setData({
            prayers: prayerTimes,
            nextPrayer: nextP,
            timeLeft: formatTimeLeft(msLeft),
            hijri,
            timezone: tz,
            cityId: activeCityId,
            isLoading: false,
            error: null
          });
        };

        updateCountdown();
        intervalId = setInterval(updateCountdown, 1000);
      } catch (err) {
        if (!cancelled) {
          setData(prev => ({ ...prev, isLoading: false, error: err.message }));
        }
      }
    };

    const preset = PRESET_CITIES.find(c => c.id === locationPref.cityId);
    if (preset && preset.lat !== null && preset.lng !== null) {
      loadTimings(preset.lat, preset.lng, preset.id);
    } else if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (!cancelled) {
            loadTimings(position.coords.latitude, position.coords.longitude, 'gps');
          }
        },
        () => {
          if (!cancelled) {
            loadTimings(33.5731, -7.5898, 'casablanca');
          }
        },
        { enableHighAccuracy: false, timeout: 5000, maximumAge: 600000 }
      );
    } else {
      loadTimings(33.5731, -7.5898, 'casablanca');
    }

    return () => {
      cancelled = true;
      if (intervalId) clearInterval(intervalId);
    };
  }, [locationPref.cityId]);

  return { ...data, selectCity };
}
