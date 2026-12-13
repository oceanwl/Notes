import React, {useEffect, useRef, useState} from 'react';
import {DEFAULT_SCREENSHOT_PATH} from '../data/defaultNotes';
import {HOME_HOTSPOTS, type HomeHotspot} from '../data/hotspots';
import type {CalendarClockOverride, HotspotCalibration} from '../types';

interface HomeScreenProps {
  screenshotUrl: string;
  calibration: HotspotCalibration;
  hotspots?: HomeHotspot[];
  calendarClockOverride?: CalendarClockOverride | null;
  onEnterAdmin: () => void;
  onEnterUser: (secretNumber: number | null) => void;
  onEnterCalculator: (secretNumber: number | null) => void;
  onEnterLockScreen: (secretNumber: number | null) => void;
  onEnterSearch: (secretNumber: number | null) => void;
  isBackground?: boolean;
  isFadingOut?: boolean;
}

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const CALENDAR_ICON_BOUNDS = {
  leftPct: 7.57,
  topPct: 10.34,
  widthPct: 15.84,
  heightPct: 7.29,
};

const CLOCK_ICON_BOUNDS = {
  leftPct: 30.5,
  topPct: 10.34,
  widthPct: 15.84,
  heightPct: 7.29,
};

function getWeekdayShortForDayMonth(day: number, month: number): string {
  const currentYear = new Date().getFullYear();
  let targetYear = currentYear;
  if (month === 2 && day === 29) {
    const isLeap =
      (currentYear % 4 === 0 && currentYear % 100 !== 0) ||
      currentYear % 400 === 0;
    if (!isLeap) {
      targetYear = 2024;
    }
  }
  const date = new Date(targetYear, month - 1, day);
  return WEEKDAY_SHORT[date.getDay()] ?? 'Mon';
}

function applyIconOverlayCalibration(
  bounds: {leftPct: number; topPct: number; widthPct: number; heightPct: number},
  calibration: HotspotCalibration,
) {
  const cx = bounds.leftPct + bounds.widthPct / 2;
  const cy = bounds.topPct + bounds.heightPct / 2;
  const scaledCx = 50 + (cx - 50) * calibration.scaleX + calibration.offsetX;
  const scaledCy = 50 + (cy - 50) * calibration.scaleY + calibration.offsetY;
  const w = bounds.widthPct * calibration.scaleX;
  const h = bounds.heightPct * calibration.scaleY;

  return {
    left: `${scaledCx - w / 2}%`,
    top: `${scaledCy - h / 2}%`,
    width: `${w}%`,
    height: `${h}%`,
  };
}

export function applyCalibration(
  hotspot: HomeHotspot,
  calibration: HotspotCalibration,
) {
  const indiv = calibration.individual?.[hotspot.id];
  const indOffsetX = indiv?.offsetX ?? 0;
  const indOffsetY = indiv?.offsetY ?? 0;
  const indScaleX = indiv?.scaleX ?? 1;
  const indScaleY = indiv?.scaleY ?? 1;
  const padding = calibration.hitboxPadding ?? 0;

  // Base center with individual offset applied first
  const cx = hotspot.leftPct + hotspot.widthPct / 2 + indOffsetX;
  const cy = hotspot.topPct + hotspot.heightPct / 2 + indOffsetY;

  // Global scale and global offset relative to screen center (50%, 50%)
  const scaledCx = 50 + (cx - 50) * calibration.scaleX + calibration.offsetX;
  const scaledCy = 50 + (cy - 50) * calibration.scaleY + calibration.offsetY;

  // Dimensions taking into account individual scaling, hitbox padding, and global scale
  const w = Math.max((hotspot.widthPct * indScaleX + padding) * calibration.scaleX, 4);
  const h = Math.max((hotspot.heightPct * indScaleY + padding) * calibration.scaleY, 4);

  return {
    left: `${scaledCx - w / 2}%`,
    top: `${scaledCy - h / 2}%`,
    width: `${w}%`,
    height: `${h}%`,
  };
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  screenshotUrl,
  calibration,
  hotspots = HOME_HOTSPOTS,
  calendarClockOverride = null,
  onEnterAdmin,
  onEnterUser,
  onEnterCalculator,
  onEnterLockScreen,
  onEnterSearch,
  isBackground = false,
  isFadingOut = false,
}) => {
  const [digitBuffer, setDigitBuffer] = useState<string>('');
  const [imgSrc, setImgSrc] = useState<string>(screenshotUrl);
  const [imgFailed, setImgFailed] = useState<boolean>(false);
  const qrTapRef = useRef<{count: number; lastTime: number}>({
    count: 0,
    lastTime: 0,
  });

  useEffect(() => {
    setImgSrc(screenshotUrl);
    setImgFailed(false);
  }, [screenshotUrl]);

  const handleHotspotPress = (hotspot: HomeHotspot) => {
    if (hotspot.action.type !== 'admin') {
      qrTapRef.current = {count: 0, lastTime: 0};
    }

    switch (hotspot.action.type) {
      case 'digit': {
        const digit = hotspot.action.digit;
        setDigitBuffer((prev) => (prev + digit).slice(-2));
        break;
      }
      case 'clear': {
        setDigitBuffer('');
        break;
      }
      case 'admin': {
        const now = performance.now();
        const state = qrTapRef.current;
        if (now - state.lastTime <= 380) {
          qrTapRef.current = {count: 0, lastTime: 0};
          setDigitBuffer('');
          onEnterAdmin();
        } else {
          qrTapRef.current = {count: 1, lastTime: now};
        }
        break;
      }
      case 'user': {
        const secretNumber =
          digitBuffer.length > 0 ? parseInt(digitBuffer, 10) : null;
        setDigitBuffer('');
        onEnterUser(secretNumber);
        break;
      }
      case 'calculator': {
        const secretNumber =
          digitBuffer.length > 0 ? parseInt(digitBuffer, 10) : null;
        setDigitBuffer('');
        onEnterCalculator(secretNumber);
        break;
      }
      case 'lock-screen': {
        const secretNumber =
          digitBuffer.length > 0 ? parseInt(digitBuffer, 10) : null;
        setDigitBuffer('');
        onEnterLockScreen(secretNumber);
        break;
      }
      case 'search': {
        const secretNumber =
          digitBuffer.length > 0 ? parseInt(digitBuffer, 10) : null;
        setDigitBuffer('');
        onEnterSearch(secretNumber);
        break;
      }
    }
  };


  return (
    <div
      aria-hidden={isBackground || isFadingOut || undefined}
      className={`fixed inset-0 overflow-hidden select-none ${
        isBackground || isFadingOut ? 'pointer-events-none' : ''
      } ${isFadingOut ? 'animate-home-fade-out' : ''}`}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100%',
        height: '100%',
        backgroundColor: '#072462',
        zIndex: isFadingOut ? 45 : 10,
      }}
    >
      {/* Full screen wallpaper stretching edge-to-edge from top of status bar to bottom of phone */}
      {!imgFailed ? (
        <img
          src={imgSrc}
          alt="Home Screen"
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => {
            if (imgSrc !== DEFAULT_SCREENSHOT_PATH) {
              setImgSrc(DEFAULT_SCREENSHOT_PATH);
            } else {
              setImgFailed(true);
            }
          }}
          className="absolute inset-0 block select-none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100%',
            height: '100%',
            objectFit: 'fill',
          }}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-6 text-center text-white/80">
          <p className="text-sm">Home Screen picture unavailable.</p>
          <button
            type="button"
            onClick={onEnterAdmin}
            className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white"
          >
            Open Setting to Upload Picture
          </button>
        </div>
      )}

      {/* Dynamic Calendar & Clock icon overlays when a valid DD:MM number is detected */}
      {calendarClockOverride && !imgFailed && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute select-none"
            style={applyIconOverlayCalibration(CALENDAR_ICON_BOUNDS, calibration)}
          >
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="block h-full w-full"
            >
              <defs>
                <linearGradient id="iosCalBg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="100%" stopColor="#ECEEEF" />
                </linearGradient>
              </defs>
              <rect
                x="0"
                y="0"
                width="100"
                height="100"
                rx="22.5"
                fill="url(#iosCalBg)"
              />
              <text
                x="50"
                y="29"
                textAnchor="middle"
                fill="#D9383A"
                fontSize="18"
                fontWeight="600"
                fontFamily="-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Helvetica Neue', sans-serif"
              >
                {getWeekdayShortForDayMonth(
                  calendarClockOverride.day,
                  calendarClockOverride.month,
                )}
              </text>
              <text
                x="50"
                y="80"
                textAnchor="middle"
                fill="#1C1C1E"
                fontSize="55"
                fontWeight="400"
                letterSpacing="-1.5"
                fontFamily="-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Helvetica Neue', sans-serif"
              >
                {String(calendarClockOverride.day)}
              </text>
            </svg>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute select-none"
            style={applyIconOverlayCalibration(CLOCK_ICON_BOUNDS, calibration)}
          >
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="block h-full w-full"
            >
              <defs>
                <linearGradient id="iosClkBg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F5F6F8" />
                  <stop offset="100%" stopColor="#E5E7EB" />
                </linearGradient>
              </defs>
              <rect
                x="0"
                y="0"
                width="100"
                height="100"
                rx="22.5"
                fill="url(#iosClkBg)"
              />
              <circle
                cx="50"
                cy="50"
                r="44.5"
                fill="#FFFFFF"
                stroke="rgba(0,0,0,0.06)"
                strokeWidth="0.7"
              />
              {Array.from({length: 60}).map((_, i) => {
                const isHour = i % 5 === 0;
                return (
                  <line
                    key={i}
                    x1="50"
                    y1="7.5"
                    x2="50"
                    y2={isHour ? '12.2' : '10.4'}
                    stroke={isHour ? '#1C1C1E' : '#8E8E93'}
                    strokeWidth={isHour ? '1.6' : '0.85'}
                    strokeLinecap="round"
                    transform={`rotate(${i * 6} 50 50)`}
                  />
                );
              })}
              <g
                fill="#1C1C1E"
                fontSize="13.5"
                fontWeight="500"
                textAnchor="middle"
                dominantBaseline="central"
                fontFamily="-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Helvetica Neue', sans-serif"
              >
                <text x="50" y="21">
                  12
                </text>
                <text x="79" y="50">
                  3
                </text>
                <text x="50" y="79">
                  6
                </text>
                <text x="21" y="50">
                  9
                </text>
              </g>
              {/* Minute hand fixed at 12 so the hour hand cleanly displays the month */}
              <line
                x1="50"
                y1="50"
                x2="50"
                y2="13.5"
                stroke="#1C1C1E"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              {/* Hour hand pointing to month (1-12) */}
              <g
                transform={`rotate(${(calendarClockOverride.month % 12) * 30} 50 50)`}
              >
                <line
                  x1="50"
                  y1="50"
                  x2="50"
                  y2="41.5"
                  stroke="#1C1C1E"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <line
                  x1="50"
                  y1="43"
                  x2="50"
                  y2="25.5"
                  stroke="#1C1C1E"
                  strokeWidth="4.4"
                  strokeLinecap="round"
                />
              </g>
              {/* Orange second hand + center pivot */}
              <line
                x1="50"
                y1="58"
                x2="50"
                y2="11"
                stroke="#FF9500"
                strokeWidth="1.25"
                strokeLinecap="round"
              />
              <circle cx="50" cy="50" r="2.6" fill="#FF9500" />
              <circle cx="50" cy="50" r="1.05" fill="#FFFFFF" />
            </svg>
          </div>
        </>
      )}

      {/* Stealth invisible interactive hotspots positioned across the full screen */}
      {hotspots.map((hotspot) => {
        const style = applyCalibration(hotspot, calibration);
        return (
          <button
            key={hotspot.id}
            type="button"
            aria-label={hotspot.label}
            onClick={() => handleHotspotPress(hotspot)}
            style={style}
            className="absolute cursor-pointer rounded-2xl bg-transparent transition-colors duration-75 active:bg-black/25 focus:outline-none"
          />
        );
      })}
    </div>
  );
};
