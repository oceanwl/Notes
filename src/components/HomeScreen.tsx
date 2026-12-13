import React, {useEffect, useRef, useState} from 'react';
import {DEFAULT_SCREENSHOT_PATH} from '../data/defaultNotes';
import {HOME_HOTSPOTS, type HomeHotspot} from '../data/hotspots';
import type {HotspotCalibration} from '../types';

interface HomeScreenProps {
  screenshotUrl: string;
  calibration: HotspotCalibration;
  hotspots?: HomeHotspot[];
  onEnterAdmin: () => void;
  onEnterUser: (secretNumber: number | null) => void;
  onEnterCalculator: (secretNumber: number | null) => void;
  onEnterLockScreen: (secretNumber: number | null) => void;
  onEnterSearch: (secretNumber: number | null) => void;
  isBackground?: boolean;
  isFadingOut?: boolean;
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
