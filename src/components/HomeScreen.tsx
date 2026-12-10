import React, {useState} from 'react';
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

export const HomeScreen: React.FC<HomeScreenProps> = ({
  screenshotUrl,
  calibration,
  onEnterAdmin,
  onEnterUser,
}) => {
  const [digitBuffer, setDigitBuffer] = useState<string>('');
  const [aspectRatio, setAspectRatio] = useState<number>(471 / 1024);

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
    <div className="relative flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-[#020817] select-none">
      {/* Ambient blurred wallpaper backdrop on wide screens */}
      <img
        src={screenshotUrl}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-3xl"
      />

      {/* Aspect-locked Home Screen canvas so hotspots always match icon locations */}
      <div
        className="relative h-full max-h-[100dvh] w-auto max-w-full overflow-hidden shadow-2xl"
        style={{aspectRatio: String(aspectRatio)}}
      >
        <img
          src={screenshotUrl}
          alt="Home Screen"
          referrerPolicy="no-referrer"
          draggable={false}
          onLoad={(e) => {
            const img = e.currentTarget;
            if (img.naturalWidth > 0 && img.naturalHeight > 0) {
              setAspectRatio(img.naturalWidth / img.naturalHeight);
            }
          }}
          className="h-full w-full object-fill select-none"
        />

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
