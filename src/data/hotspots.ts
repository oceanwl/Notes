export type HotspotAction =
  | {type: 'admin'}
  | {type: 'user'}
  | {type: 'clear'}
  | {type: 'digit'; digit: string};

export interface HomeHotspot {
  id: string;
  label: string;
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
  action: HotspotAction;
}

/**
 * Calibrated directly against the 471 x 1024 iOS Home Screen layout
 * in /public/assets/aistudio/image_4993b619.png.
 */
export const HOME_HOTSPOTS: HomeHotspot[] = [
  {
    id: 'qr-admin',
    label: 'HiHello QR Code',
    leftPct: 52.6,
    topPct: 10.2,
    widthPct: 41.0,
    heightPct: 18.9,
    action: {type: 'admin'},
  },
  {
    id: 'facebook',
    label: 'Facebook (1)',
    leftPct: 28.9,
    topPct: 32.7,
    widthPct: 19.5,
    heightPct: 10.1,
    action: {type: 'digit', digit: '1'},
  },
  {
    id: 'linkedin',
    label: 'LinkedIn (2)',
    leftPct: 52.0,
    topPct: 32.7,
    widthPct: 19.5,
    heightPct: 10.1,
    action: {type: 'digit', digit: '2'},
  },
  {
    id: 'photos',
    label: 'Photos (3)',
    leftPct: 74.7,
    topPct: 32.7,
    widthPct: 19.5,
    heightPct: 10.1,
    action: {type: 'digit', digit: '3'},
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp (4)',
    leftPct: 28.9,
    topPct: 43.9,
    widthPct: 19.5,
    heightPct: 10.3,
    action: {type: 'digit', digit: '4'},
  },
  {
    id: 'youtube',
    label: 'YouTube (5)',
    leftPct: 52.0,
    topPct: 43.9,
    widthPct: 19.5,
    heightPct: 10.3,
    action: {type: 'digit', digit: '5'},
  },
  {
    id: 'google-maps',
    label: 'Google Maps (6)',
    leftPct: 74.7,
    topPct: 43.9,
    widthPct: 19.5,
    heightPct: 10.3,
    action: {type: 'digit', digit: '6'},
  },
  {
    id: 'google',
    label: 'Google (1)',
    leftPct: 28.9,
    topPct: 55.8,
    widthPct: 19.5,
    heightPct: 10.2,
    action: {type: 'digit', digit: '1'},
  },
  {
    id: 'camera',
    label: 'Camera (2)',
    leftPct: 52.0,
    topPct: 55.8,
    widthPct: 19.5,
    heightPct: 10.2,
    action: {type: 'digit', digit: '2'},
  },
  {
    id: 'music',
    label: 'Music (3)',
    leftPct: 74.7,
    topPct: 55.8,
    widthPct: 19.5,
    heightPct: 10.2,
    action: {type: 'digit', digit: '3'},
  },
  {
    id: 'notes',
    label: 'Notes',
    leftPct: 5.5,
    topPct: 67.2,
    widthPct: 19.5,
    heightPct: 10.2,
    action: {type: 'user'},
  },
  {
    id: 'instagram',
    label: 'Instagram (0)',
    leftPct: 52.0,
    topPct: 67.2,
    widthPct: 19.5,
    heightPct: 10.2,
    action: {type: 'digit', digit: '0'},
  },
  {
    id: 'settings',
    label: 'Settings (AC)',
    leftPct: 74.7,
    topPct: 67.2,
    widthPct: 19.5,
    heightPct: 10.2,
    action: {type: 'clear'},
  },
];
