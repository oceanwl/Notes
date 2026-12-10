export type AppMode = 'home' | 'user' | 'admin';

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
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

export interface HotspotCalibration {
  offsetX: number; // percentage shift -10 to +10
  offsetY: number; // percentage shift -10 to +10
  scaleX: number;  // 0.85 to 1.15
  scaleY: number;  // 0.85 to 1.15
}
