export type HotspotAction =
  | {type: 'admin'}
  | {type: 'user'}
  | {type: 'calculator'}
  | {type: 'lock-screen'}
  | {type: 'search'}
  | {type: 'clear'}
  | {type: 'digit'; digit: string}
  | {type: 'badge-first-2'}
  | {type: 'badge-last-2'}
  | {type: 'badge-static'; text: string};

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
 * Pixel-calibrated against image_fa082bbb.png (423x919):
 * - 4x4 app grid (Reddit..Photos to Notes..Settings): ~67x67px icons
 * - Setting (HiHello QR widget): 172x173px at x=223, y=95 (52.72%, 10.34%, 40.66%, 18.82%)
 * - Lock Screen (Dock bottom-right): 67x67px at x=317, y=813 (74.94%, 88.47%, 15.84%, 7.29%)
 * - Notification bubbles:
 *   - 1st bubble (1st 2 digits) on Instagram top-right: 32x28px
 *   - 2nd bubble (last 2 digits) on Messages top-right: 32x28px
 *   - 3rd bubble ("4") on WhatsApp top-right: 28x28px
 * - Music app removed from mapped zones
 */
export const HOME_HOTSPOTS: HomeHotspot[] = [
  {
    id: 'qr-admin',
    label: 'HiHello QR Code (Admin)',
    leftPct: 52.72,
    topPct: 10.34,
    widthPct: 40.66,
    heightPct: 18.82,
    action: {type: 'admin'},
  },
  {
    id: 'facebook',
    label: 'Facebook (1)',
    leftPct: 30.5,
    topPct: 33.3,
    widthPct: 16.08,
    heightPct: 7.29,
    action: {type: 'digit', digit: '1'},
  },
  {
    id: 'linkedin',
    label: 'LinkedIn (2)',
    leftPct: 53.66,
    topPct: 33.3,
    widthPct: 15.84,
    heightPct: 7.29,
    action: {type: 'digit', digit: '2'},
  },
  {
    id: 'photos',
    label: 'Photos (3)',
    leftPct: 76.6,
    topPct: 33.3,
    widthPct: 15.84,
    heightPct: 7.29,
    action: {type: 'digit', digit: '3'},
  },
  {
    id: 'google',
    label: 'Google (Search)',
    leftPct: 7.57,
    topPct: 44.72,
    widthPct: 16.08,
    heightPct: 7.4,
    action: {type: 'search'},
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp (4)',
    leftPct: 30.5,
    topPct: 44.72,
    widthPct: 16.08,
    heightPct: 7.4,
    action: {type: 'digit', digit: '4'},
  },
  {
    id: 'youtube',
    label: 'YouTube (5)',
    leftPct: 53.66,
    topPct: 44.72,
    widthPct: 15.84,
    heightPct: 7.4,
    action: {type: 'digit', digit: '5'},
  },
  {
    id: 'google-maps',
    label: 'Google Maps (6)',
    leftPct: 76.6,
    topPct: 44.72,
    widthPct: 15.84,
    heightPct: 7.4,
    action: {type: 'digit', digit: '6'},
  },
  {
    id: 'calculator',
    label: 'Calculator (User Mode)',
    leftPct: 7.57,
    topPct: 56.15,
    widthPct: 15.84,
    heightPct: 7.4,
    action: {type: 'calculator'},
  },
  {
    id: 'app-store',
    label: 'App Store (7)',
    leftPct: 30.5,
    topPct: 56.15,
    widthPct: 16.08,
    heightPct: 7.4,
    action: {type: 'digit', digit: '7'},
  },
  {
    id: 'camera',
    label: 'Camera (8)',
    leftPct: 53.66,
    topPct: 56.15,
    widthPct: 15.84,
    heightPct: 7.4,
    action: {type: 'digit', digit: '8'},
  },
  {
    id: 'files',
    label: 'Files (9)',
    leftPct: 76.6,
    topPct: 56.15,
    widthPct: 15.84,
    heightPct: 7.4,
    action: {type: 'digit', digit: '9'},
  },
  {
    id: 'notes',
    label: 'Notes (User Mode)',
    leftPct: 7.57,
    topPct: 67.68,
    widthPct: 16.08,
    heightPct: 7.29,
    action: {type: 'user'},
  },
  {
    id: 'instagram',
    label: 'Instagram (0)',
    leftPct: 53.66,
    topPct: 67.68,
    widthPct: 15.84,
    heightPct: 7.29,
    action: {type: 'digit', digit: '0'},
  },
  {
    id: 'settings',
    label: 'Settings (AC)',
    leftPct: 76.6,
    topPct: 67.68,
    widthPct: 15.84,
    heightPct: 7.29,
    action: {type: 'clear'},
  },
  {
    id: 'dock-lock',
    label: 'Lock Screen (User Mode)',
    leftPct: 74.94,
    topPct: 88.47,
    widthPct: 15.84,
    heightPct: 7.29,
    action: {type: 'lock-screen'},
  },
  {
    id: 'notif-bubble-1',
    label: 'Notif Bubble 1 (1st 2)',
    leftPct: 65.01,
    topPct: 66.38,
    widthPct: 7.57,
    heightPct: 3.05,
    action: {type: 'badge-first-2'},
  },
  {
    id: 'notif-bubble-2',
    label: 'Notif Bubble 2 (Last 2)',
    leftPct: 18.91,
    topPct: 20.46,
    widthPct: 7.57,
    heightPct: 3.05,
    action: {type: 'badge-last-2'},
  },
  {
    id: 'notif-bubble-3',
    label: 'Notif Bubble 3 (4)',
    leftPct: 42.55,
    topPct: 43.42,
    widthPct: 6.62,
    heightPct: 3.05,
    action: {type: 'badge-static', text: '4'},
  },
];
