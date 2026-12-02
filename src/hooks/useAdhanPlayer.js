import { useState, useEffect, useRef } from 'react';

const PRAYER_NAMES_AR = {
  Fajr: 'الفجر',
  Dhuhr: 'الظهر',
  Asr: 'العصر',
  Maghrib: 'المغرب',
  Isha: 'العشاء'
};

function getWallClockTime(timeZone) {
  try {
    if (timeZone) {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).formatToParts(new Date());
      const get = (type) => parts.find(p => p.type === type)?.value || '00';
      const hour = get('hour') === '24' ? '00' : get('hour');
      return {
        hhmm: `${hour}:${get('minute')}`,
        dateKey: `${get('year')}-${get('month')}-${get('day')}`
      };
    }
  } catch {
    // Fallback below
  }
  const now = new Date();
  return {
    hhmm: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
    dateKey: now.toDateString()
  };
}

export function useAdhanPlayer(prayerTimes, timeZone = null) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [activePrayer, setActivePrayer] = useState(null);
  const audioRef = useRef(null);
  const [permission, setPermission] = useState(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  useEffect(() => {
    audioRef.current = new Audio('https://www.islamcan.com/audio/adhan/azan1.mp3');
    audioRef.current.onended = () => {
      setIsPlaying(false);
      setActivePrayer(null);
    };
  }, []);

  const requestPermission = async () => {
    if (!('Notification' in window)) {
      alert('متصفحك لا يدعم الإشعارات');
      return;
    }
    const perm = await Notification.requestPermission();
    setPermission(perm);
  };

  const playAdhan = (prayerKey) => {
    const prayerNameAr = PRAYER_NAMES_AR[prayerKey];
    setActivePrayer(prayerNameAr);
    setIsPlaying(true);

    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(e => console.error('Audio playback failed', e));
    }

    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification(`حان الآن موعد أذان ${prayerNameAr}`, {
        body: 'الله أكبر الله أكبر، أجب نداء الصلاة.',
        icon: '/favicon.png',
      });
    }
  };

  const stopAdhan = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setActivePrayer(null);
  };

  useEffect(() => {
    if (!prayerTimes) return undefined;

    const checkTime = () => {
      const { hhmm, dateKey } = getWallClockTime(timeZone);

      Object.entries(prayerTimes).forEach(([prayer, time]) => {
        const cleanTime = time ? time.split(' ')[0] : '';
        if (cleanTime === hhmm) {
          const playedKey = `mizan_adhan_played_${dateKey}_${prayer}`;
          if (!localStorage.getItem(playedKey)) {
            localStorage.setItem(playedKey, 'true');
            playAdhan(prayer);
          }
        }
      });
    };

    const interval = setInterval(checkTime, 10000);
    return () => clearInterval(interval);
  }, [prayerTimes, timeZone]);

  return { isPlaying, activePrayer, stopAdhan, requestPermission, permission };
}
