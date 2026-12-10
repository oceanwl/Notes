export type AppMode = 'home' | 'user' | 'admin';

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
  customDateText?: string;
}

export interface NumberedListEntry {
  number: number;
  name: string;
  isTarget: boolean;
}

export interface NoteLineAnalysis {
  totalNonEmptyLines: number;
  isSpecial99List: boolean;
  targetNames: string[];
}

export interface ResolvedNoteView {
  note: NoteItem;
  isSpecial99List: boolean;
  entries: NumberedListEntry[];
}

export interface IndividualHotspotOffset {
  offsetX: number; // percentage shift
  offsetY: number; // percentage shift
  scaleX: number;  // scale factor (relative to 1.0)
  scaleY: number;  // scale factor (relative to 1.0)
}

export interface HotspotCalibration {
  offsetX: number; // global percentage shift (-40 to +40)
  offsetY: number; // global percentage shift (-40 to +40)
  scaleX: number;  // global scale (0.50 to 2.00)
  scaleY: number;  // global scale (0.50 to 2.00)
  hitboxPadding?: number; // global expansion/contraction (-10 to +25)
  individual?: Record<string, IndividualHotspotOffset>; // per-hotspot fine-tuning
}
