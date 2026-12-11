export type HotspotAction =
  | {type: 'admin'}
  | {type: 'user'}
  | {type: 'calculator'}
  | {type: 'lock-screen'}
  | {type: 'search'}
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
 * Pixel-calibrated against full-screen iOS Home Screen layout
 * extending from the very top of the status bar (y=0) to the bottom of the phone.
 * Each column and row has generous seamless hitboxes covering the icon and label.
 */
export const HOME_HOTSPOTS: HomeHotspot[] = [
  {
    id: 'qr-admin',
    label: 'HiHello QR Code (Admin)',
    leftPct: 50.0,
    topPct: 9.0,
    widthPct: 47.0,
    heightPct: 22.0,
    action: {type: 'admin'},
  },
  {
    id: 'reddit',
    label: 'Reddit',
    leftPct: 2.5,
    topPct: 31.5,
    widthPct: 23.5,
    heightPct: 11.0,
    action: {type: 'clear'},
  },
  {
    id: 'facebook',
    label: 'Facebook (1)',
    leftPct: 26.5,
    topPct: 31.5,
    widthPct: 23.5,
    heightPct: 11.0,
    action: {type: 'digit', digit: '1'},
  },
  {
    id: 'linkedin',
    label: 'LinkedIn (2)',
    leftPct: 50.0,
    topPct: 31.5,
    widthPct: 23.5,
    heightPct: 11.0,
    action: {type: 'digit', digit: '2'},
  },
  {
    id: 'photos',
    label: 'Photos (3)',
    leftPct: 73.5,
    topPct: 31.5,
    widthPct: 23.5,
    heightPct: 11.0,
    action: {type: 'digit', digit: '3'},
  },
  {
    id: 'google',
    label: 'Google (Search)',
    leftPct: 2.5,
    topPct: 42.5,
    widthPct: 23.5,
    heightPct: 11.0,
    action: {type: 'search'},
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp (4)',
    leftPct: 26.5,
    topPct: 42.5,
    widthPct: 23.5,
    heightPct: 11.0,
    action: {type: 'digit', digit: '4'},
  },
  {
    id: 'youtube',
    label: 'YouTube (5)',
    leftPct: 50.0,
    topPct: 42.5,
    widthPct: 23.5,
    heightPct: 11.0,
    action: {type: 'digit', digit: '5'},
  },
  {
    id: 'google-maps',
    label: 'Google Maps (6)',
    leftPct: 73.5,
    topPct: 42.5,
    widthPct: 23.5,
    heightPct: 11.0,
    action: {type: 'digit', digit: '6'},
  },
  {
    id: 'calculator',
    label: 'Calculator (User Mode)',
    leftPct: 2.5,
    topPct: 53.5,
    widthPct: 23.5,
    heightPct: 11.0,
    action: {type: 'calculator'},
  },
  {
    id: 'app-store',
    label: 'App Store (7)',
    leftPct: 26.5,
    topPct: 53.5,
    widthPct: 23.5,
    heightPct: 11.0,
    action: {type: 'digit', digit: '7'},
  },
  {
    id: 'camera',
    label: 'Camera (8)',
    leftPct: 50.0,
    topPct: 53.5,
    widthPct: 23.5,
    heightPct: 11.0,
    action: {type: 'digit', digit: '8'},
  },
  {
    id: 'files',
    label: 'Files (9)',
    leftPct: 73.5,
    topPct: 53.5,
    widthPct: 23.5,
    heightPct: 11.0,
    action: {type: 'digit', digit: '9'},
  },
  {
    id: 'notes',
    label: 'Notes (User Mode)',
    leftPct: 2.5,
    topPct: 64.5,
    widthPct: 24.0,
    heightPct: 11.5,
    action: {type: 'user'},
  },
  {
    id: 'music',
    label: 'Music (9)',
    leftPct: 26.5,
    topPct: 64.5,
    widthPct: 23.5,
    heightPct: 11.5,
    action: {type: 'digit', digit: '9'},
  },
  {
    id: 'instagram',
    label: 'Instagram (0)',
    leftPct: 50.0,
    topPct: 64.5,
    widthPct: 23.5,
    heightPct: 11.5,
    action: {type: 'digit', digit: '0'},
  },
  {
    id: 'settings',
    label: 'Settings (AC)',
    leftPct: 73.5,
    topPct: 64.5,
    widthPct: 23.5,
    heightPct: 11.5,
    action: {type: 'clear'},
  },
  {
    id: 'dock-safari',
    label: 'Safari / Search (User Mode)',
    leftPct: 50.0,
    topPct: 87.0,
    widthPct: 23.5,
    heightPct: 11.5,
    action: {type: 'search'},
  },
  {
    id: 'dock-lock',
    label: 'Lock Screen (User Mode)',
    leftPct: 73.5,
    topPct: 87.0,
    widthPct: 23.5,
    heightPct: 11.5,
    action: {type: 'lock-screen'},
  },
];

