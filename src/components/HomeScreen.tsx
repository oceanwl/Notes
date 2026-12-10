import React, {useEffect, useRef, useState} from 'react';
import {DEFAULT_SCREENSHOT_PATH} from '../data/defaultNotes';
import {HOME_HOTSPOTS, type HomeHotspot} from '../data/hotspots';
import type {HotspotCalibration} from '../types';

interface HomeScreenProps {
  screenshotUrl: string;
  calibration: HotspotCalibration;
  onEnterAdmin: () => void;
  onEnterUser: (secretNumber: number | null) => void;
}

export function applyCalibration(
  hotspot: HomeHotspot,
  calibration: HotspotCalibration,
) {
  const cx = hotspot.leftPct + hotspot.widthPct / 2;
  const cy = hotspot.topPct + hotspot.heightPct / 2;
  const scaledCx = 50 + (cx - 50) * calibration.scaleX + calibration.offsetX;
  const scaledCy = 50 + (cy - 50) * calibration.scaleY + calibration.offsetY;
  const w = hotspot.widthPct * calibration.scaleX;
  const h = hotspot.heightPct * calibration.scaleY;

  return {
    left: `${scaledCx - w / 2}%`,
    top: `${scaledCy - h / 2}%`,
    width: `${w}%`,
    height: `${h}%`,
  };
}

function getInitialViewport(): {w: number; h: number} {
  if (typeof window !== 'undefined') {
    return {
      w: Math.max(window.innerWidth || 390, 1),
      h: Math.max(window.innerHeight || 844, 1),
    };
  }
  return {w: 390, h: 844};
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  screenshotUrl,
  calibration,
  onEnterAdmin,
  onEnterUser,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [digitBuffer, setDigitBuffer] = useState<string>('');
  const [aspectRatio, setAspectRatio] = useState<number>(471 / 1024);
  const [viewport, setViewport] = useState<{w: number; h: number}>(
    getInitialViewport,
  );
  const [imgSrc, setImgSrc] = useState<string>(screenshotUrl);
  const [imgFailed, setImgFailed] = useState<boolean>(false);

  useEffect(() => {
    setImgSrc(screenshotUrl);
    setImgFailed(false);
  }, [screenshotUrl]);

  useEffect(() => {
    const updateSize = () => {
      const el = containerRef.current;
      const w = el?.clientWidth || window.innerWidth || 390;
      const h = el?.clientHeight || window.innerHeight || 844;
      if (w > 0 && h > 0) {
        setViewport({w, h});
      }
    };

    updateSize();

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      observer = new ResizeObserver(updateSize);
      observer.observe(containerRef.current);
    }

    window.addEventListener('resize', updateSize);
    window.visualViewport?.addEventListener('resize', updateSize);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateSize);
      window.visualViewport?.removeEventListener('resize', updateSize);
    };
  }, []);

  let boxWidth: number;
  let boxHeight: number;
  if (viewport.w / viewport.h > aspectRatio) {
    boxHeight = viewport.h;
    boxWidth = Math.round(viewport.h * aspectRatio);
  } else {
    boxWidth = viewport.w;
    boxHeight = Math.round(viewport.w / aspectRatio);
  }

  const handleHotspotPress = (hotspot: HomeHotspot) => {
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
        setDigitBuffer('');
        onEnterAdmin();
        break;
      }
      case 'user': {
        const secretNumber =
          digitBuffer.length > 0 ? parseInt(digitBuffer, 10) : null;
        setDigitBuffer('');
        onEnterUser(secretNumber);
        break;
      }
    }
  };

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 flex items-center justify-center overflow-hidden bg-[#020817] select-none"
    >
      {/* Ambient blurred wallpaper backdrop on wide screens */}
      {!imgFailed && (
        <img
          src={imgSrc}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-3xl"
        />
      )}

      {/* Explicit pixel-sized Home Screen canvas immune to WebKit flex aspect-ratio collapse */}
      <div
        className="relative shrink-0 overflow-hidden bg-[#040f2c] shadow-2xl"
        style={{
          width: `${Math.max(boxWidth, 1)}px`,
          height: `${Math.max(boxHeight, 1)}px`,
        }}
      >
        {!imgFailed ? (
          <img
            src={imgSrc}
            alt="Home Screen"
            referrerPolicy="no-referrer"
            draggable={false}
            onLoad={(e) => {
              const img = e.currentTarget;
              if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                setAspectRatio(img.naturalWidth / img.naturalHeight);
              }
            }}
            onError={() => {
              if (imgSrc !== DEFAULT_SCREENSHOT_PATH) {
                setImgSrc(DEFAULT_SCREENSHOT_PATH);
              } else {
                setImgFailed(true);
              }
            }}
            className="block h-full w-full object-fill select-none"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-6 text-center text-white/80">
            <p className="text-sm">Home Screen image unavailable.</p>
            <button
              type="button"
              onClick={onEnterAdmin}
              className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white"
            >
              Open Admin Mode
            </button>
          </div>
        )}

        {/* Stealth invisible interactive hotspots */}
        {HOME_HOTSPOTS.map((hotspot) => {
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
    </div>
  );
};
