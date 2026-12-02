import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigation, MapPin } from 'lucide-react';
import styles from './Qibla.module.css';

const CITIES = [
  { name: 'الدار البيضاء', lat: 33.5731, lng: -7.5898 },
  { name: 'الرباط', lat: 34.0209, lng: -6.8416 },
  { name: 'مراكش', lat: 31.6295, lng: -7.9811 },
  { name: 'فاس', lat: 34.0181, lng: -5.0078 },
  { name: 'طنجة', lat: 35.7595, lng: -5.8340 },
  { name: 'أكادير', lat: 30.4278, lng: -9.5981 },
  { name: 'وجدة', lat: 34.6867, lng: -1.9114 },
  { name: 'مكة المكرمة', lat: 21.4225, lng: 39.8262 },
  { name: 'المدينة المنورة', lat: 24.4672, lng: 39.6111 },
  { name: 'القاهرة', lat: 30.0444, lng: 31.2357 },
  { name: 'الرياض', lat: 24.7136, lng: 46.6753 },
  { name: 'لندن', lat: 51.5074, lng: -0.1278 },
  { name: 'باريس', lat: 48.8566, lng: 2.3522 },
  { name: 'نيويورك', lat: 40.7128, lng: -74.0060 },
];

function getQiblaBearing(lat, lng) {
  const phi1 = lat * Math.PI / 180;
  const phi2 = 21.422487 * Math.PI / 180;
  const deltaLambda = (39.826206 - lng) * Math.PI / 180;
  const y = Math.sin(deltaLambda);
  const x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(deltaLambda);
  const qiblaDeg = Math.atan2(y, x) * 180 / Math.PI;
  return (qiblaDeg + 360) % 360;
}

export default function Qibla() {
  const { t } = useTranslation();
  const hasGeo = typeof navigator !== 'undefined' && 'geolocation' in navigator;

  const [heading, setHeading] = useState(0);
  const [qiblaDirection, setQiblaDirection] = useState(110.1);
  const [isCalibrating, setIsCalibrating] = useState(hasGeo);
  const [locationLabel, setLocationLabel] = useState({ type: 'default' });
  const [selectedCityIdx, setSelectedCityIdx] = useState(0);
  const [gpsStatus, setGpsStatus] = useState(hasGeo ? 'loading' : 'denied');
  const [needsCompassPermission, setNeedsCompassPermission] = useState(() =>
    typeof DeviceOrientationEvent !== 'undefined' &&
    typeof DeviceOrientationEvent.requestPermission === 'function'
  );
  const [needleDeg, setNeedleDeg] = useState(110.1);

  const qiblaRef = useRef(110.1);
  const headingRef = useRef(0);
  const needleRef = useRef(110.1);

  const syncNeedle = (nextQibla, nextHeading) => {
    const target = ((nextQibla - nextHeading) % 360 + 360) % 360;
    const prev = needleRef.current;
    const delta = ((target - prev + 540) % 360) - 180;
    const next = prev + delta;
    needleRef.current = next;
    setNeedleDeg(next);
  };

  useEffect(() => {
    if (!hasGeo) return undefined;

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const bearing = Math.round(getQiblaBearing(latitude, longitude) * 10) / 10;
        qiblaRef.current = bearing;
        setQiblaDirection(bearing);
        syncNeedle(bearing, headingRef.current);
        setLocationLabel({
          type: 'coords',
          lat: Math.round(latitude * 100) / 100,
          lng: Math.round(longitude * 100) / 100
        });
        setGpsStatus('granted');
        setIsCalibrating(false);
      },
      () => {
        const bearing = Math.round(getQiblaBearing(33.5731, -7.5898) * 10) / 10;
        qiblaRef.current = bearing;
        setQiblaDirection(bearing);
        syncNeedle(bearing, headingRef.current);
        setLocationLabel({ type: 'default' });
        setGpsStatus('denied');
        setIsCalibrating(false);
      }
    );
  }, [hasGeo]);

  useEffect(() => {
    if (needsCompassPermission) return undefined;

    const handleOrientation = (e) => {
      const rawAngle = e.webkitCompassHeading !== undefined
        ? e.webkitCompassHeading
        : (360 - (e.alpha || 0));
      const normalized = ((Math.round(rawAngle) % 360) + 360) % 360;
      headingRef.current = normalized;
      setHeading(normalized);
      syncNeedle(qiblaRef.current, normalized);
    };

    const eventName = 'deviceorientationabsolute' in window
      ? 'deviceorientationabsolute'
      : 'deviceorientation';
    window.addEventListener(eventName, handleOrientation, true);
    return () => {
      window.removeEventListener(eventName, handleOrientation, true);
    };
  }, [needsCompassPermission]);

  const requestCompassPermission = async () => {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      try {
        const perm = await DeviceOrientationEvent.requestPermission();
        if (perm === 'granted') {
          setNeedsCompassPermission(false);
        }
      } catch {
        // User denied or unavailable
      }
    }
  };

  const handleCityChange = (e) => {
    const idx = parseInt(e.target.value, 10);
    setSelectedCityIdx(idx);
    const city = CITIES[idx];
    const bearing = Math.round(getQiblaBearing(city.lat, city.lng) * 10) / 10;
    qiblaRef.current = bearing;
    setQiblaDirection(bearing);
    syncNeedle(bearing, headingRef.current);
    setLocationLabel({ type: 'city', name: city.name });
  };

  const diff = Math.abs(((heading - qiblaDirection + 540) % 360) - 180);
  const isAligned = diff <= 5;

  const renderedLocation =
    locationLabel.type === 'coords'
      ? t('qibla.current_location', { lat: locationLabel.lat, lng: locationLabel.lng })
      : locationLabel.type === 'city'
        ? locationLabel.name
        : t('qibla.default_city');

  return (
    <div className={styles.container}>

      {/* Header */}
      <div className={styles.pageHeader}>
        <div>
          <p className={styles.pageLabel}>{t('qibla.label')}</p>
          <h2 className={styles.pageTitle}>{t('qibla.title')}</h2>
          <p className={styles.pageSub}>{t('qibla.subtitle')}</p>
        </div>
      </div>

      {/* Main Layout */}
      <div className={styles.mainLayout}>

        {/* Compass */}
        <div className={styles.compassSection}>
          <div className={`${styles.compassWrapper} ${isAligned ? styles.alignedCompass : ''}`}>
            <div className={`${styles.glowRing} ${isAligned ? styles.glowAligned : ''}`} />

            <svg className={styles.degreeRing} viewBox="0 0 200 200" aria-hidden="true">
              {Array.from({ length: 36 }).map((_, idx) => {
                const angle = idx * 10;
                const isMajor = idx % 3 === 0;
                return (
                  <line
                    key={angle}
                    x1="100"
                    y1={isMajor ? '4' : '8'}
                    x2="100"
                    y2="14"
                    stroke={isMajor ? 'currentColor' : 'rgba(128,128,128,0.35)'}
                    strokeWidth={isMajor ? '2' : '1'}
                    transform={`rotate(${angle} 100 100)`}
                  />
                );
              })}
            </svg>

            {/* Cardinal labels */}
            <div className={styles.cardinalPoints}>
              <span className={`${styles.point} ${styles.n}`}>ش</span>
              <span className={`${styles.point} ${styles.s}`}>ج</span>
              <span className={`${styles.point} ${styles.e}`}>ق</span>
              <span className={`${styles.point} ${styles.w}`}>غ</span>
            </div>

            {/* Needle */}
            <div
              className={`${styles.needle} ${isAligned ? styles.needleAligned : ''}`}
              style={{ transform: `rotate(${isCalibrating ? 0 : needleDeg}deg)`, transition: 'transform 0.3s ease-out' }}
            >
              <div className={styles.kaabaPointer}>
                <Navigation size={28} fill="currentColor" />
                <span className={styles.kaabaLabel}>الكعبة</span>
              </div>
            </div>

            <div className={styles.compassCenter} />
          </div>

          {isAligned && (
            <div className={styles.alignedBadge}>
              {t('qibla.aligned')}
            </div>
          )}

          {needsCompassPermission && (
            <button
              type="button"
              onClick={requestCompassPermission}
              className={styles.alignedBadge}
              style={{ marginTop: '0.75rem', cursor: 'pointer' }}
            >
              {t('qibla.enable_compass')}
            </button>
          )}
        </div>

        {/* Info Panel */}
        <div className={styles.infoPanel}>

          {/* Direction Display */}
          <div className={styles.directionCard}>
            <p className={styles.directionLabel}>{t('qibla.direction')}</p>
            <p className={styles.directionValue}>{isCalibrating ? '---' : `${qiblaDirection}°`}</p>
          </div>

          {/* GPS Status */}
          <div className={`${styles.statusCard} ${gpsStatus === 'granted' ? styles.statusGranted : styles.statusDenied}`}>
            <MapPin size={15} />
            <div>
              <p className={styles.statusTitle}>{gpsStatus === 'granted' ? t('qibla.gps_enabled') : t('qibla.gps_disabled')}</p>
              <p className={styles.statusSub}>{renderedLocation}</p>
            </div>
          </div>

          {/* City Selector */}
          <div className={styles.selectorCard}>
            <label htmlFor="city-select" className={styles.selectorLabel}>
              {t('qibla.select_city')}
            </label>
            <select
              id="city-select"
              className={styles.citySelect}
              value={selectedCityIdx}
              onChange={handleCityChange}
            >
              {CITIES.map((city, idx) => (
                <option key={idx} value={idx}>{city.name}</option>
              ))}
            </select>
          </div>

          {/* Heading Info */}
          <div className={styles.headingCard}>
            <div className={styles.headingRow}>
              <span className={styles.headingLabel}>{t('qibla.your_heading')}</span>
              <span className={styles.headingValue}>{heading}°</span>
            </div>
            <div className={styles.headingRow}>
              <span className={styles.headingLabel}>{t('qibla.difference')}</span>
              <span className={`${styles.headingValue} ${isAligned ? styles.alignedText : ''}`}>
                {isCalibrating ? '---' : `${Math.round(diff)}°`}
              </span>
            </div>
          </div>

          {/* Instructions */}
          <div className={styles.instructionBox}>
            <p className={styles.instructionText}>{t('qibla.instructions')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
