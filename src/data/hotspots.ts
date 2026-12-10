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
 * Pixel-calibrated against full-screen 471 x 1024 iOS Home Screen layout
 * extending from the top of the display (y=0, including status bar area)
 * to the bottom edge.
 */
export const HOME_HOTSPOTS: HomeHotspot[] = [
  {
    id: 'qr-admin',
    label: 'HiHello QR Code (Admin)',
    leftPct: 52.2,
    topPct: 10.2,
    widthPct: 41.6,
    heightPct: 20.1,
    action: {type: 'admin'},
  },
  {
    id: 'facebook',
    label: 'Facebook (1)',
    leftPct: 27.6,
    topPct: 31.7,
    widthPct: 21.7,
    heightPct: 10.7,
    action: {type: 'digit', digit: '1'},
  },
  {
    id: 'linkedin',
    label: 'LinkedIn (2)',
    leftPct: 51.4,
    topPct: 31.7,
    widthPct: 21.9,
    heightPct: 10.7,
    action: {type: 'digit', digit: '2'},
  },
  {
    id: 'photos',
    label: 'Photos (3)',
    leftPct: 75.2,
    topPct: 31.7,
    widthPct: 21.9,
    heightPct: 10.7,
    action: {type: 'digit', digit: '3'},
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp (4)',
    leftPct: 27.6,
    topPct: 43.0,
    widthPct: 21.7,
    heightPct: 10.7,
    action: {type: 'digit', digit: '4'},
  },
  {
    id: 'youtube',
    label: 'YouTube (5)',
    leftPct: 51.4,
    topPct: 43.0,
    widthPct: 21.9,
    heightPct: 10.7,
    action: {type: 'digit', digit: '5'},
  },
  {
    id: 'google-maps',
    label: 'Google Maps (6)',
    leftPct: 75.2,
    topPct: 43.0,
    widthPct: 21.9,
    heightPct: 10.7,
    action: {type: 'digit', digit: '6'},
  },
  {
    id: 'google',
    label: 'Google (1)',
    leftPct: 27.6,
    topPct: 53.9,
    widthPct: 21.7,
    heightPct: 10.7,
    action: {type: 'digit', digit: '1'},
  },
  {
    id: 'camera',
    label: 'Camera (2)',
    leftPct: 51.4,
    topPct: 53.9,
    widthPct: 21.9,
    heightPct: 10.7,
    action: {type: 'digit', digit: '2'},
  },
  {
    id: 'music',
    label: 'Music (3)',
    leftPct: 75.2,
    topPct: 53.9,
    widthPct: 21.9,
    heightPct: 10.7,
    action: {type: 'digit', digit: '3'},
  },
  {
    id: 'notes',
    label: 'Notes (User Mode)',
    leftPct: 3.8,
    topPct: 64.9,
    widthPct: 21.7,
    heightPct: 10.7,
    action: {type: 'user'},
  },
  {
    id: 'instagram',
    label: 'Instagram (0)',
    leftPct: 51.4,
    topPct: 64.9,
    widthPct: 21.9,
    heightPct: 10.7,
    action: {type: 'digit', digit: '0'},
  },
  {
    id: 'settings',
    label: 'Settings (AC)',
    leftPct: 75.2,
    topPct: 64.9,
    widthPct: 21.9,
    heightPct: 10.7,
    action: {type: 'clear'},
  },
];
