import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronLeft,
  Eye,
  Hash,
  ImagePlus,
  ListOrdered,
  Maximize2,
  Move,
  RotateCcw,
  Search,
  SlidersHorizontal,
  SquarePen,
  Trash2,
  X,
} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {DEFAULT_SCREENSHOT_PATH} from '../data/defaultNotes';
import {HOME_HOTSPOTS} from '../data/hotspots';
import type {HotspotCalibration, NoteItem} from '../types';
import {optimizeImageForUpload} from '../utils/imageOptimizer';
import {
  analyzeNoteLines,
  build99Template,
  getNonEmptyLines,
} from '../utils/listEngine';
import {DEFAULT_CALIBRATION} from '../utils/storage';
import {applyCalibration} from './HomeScreen';
import {PWAInstallButton} from './PWAInstallButton';

interface AdminNotesViewProps {
  notes: NoteItem[];
  folderTitle?: string;
  onUpdateFolderTitle?: (title: string) => void;
  screenshotUrl: string;
  calibration: HotspotCalibration;
  onBackToHome: () => void;
  onCreateNote: () => string;
  onUpdateNote: (note: NoteItem) => void;
  onDeleteNote: (id: string) => void;
  onUploadScreenshot: (dataUrl: string) => Promise<void>;
  onResetScreenshot: () => Promise<void>;
  onUpdateCalibration: (cal: HotspotCalibration) => void;
}

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
  });
}

export const AdminNotesView: React.FC<AdminNotesViewProps> = ({
  notes,
  folderTitle = 'List',
  onUpdateFolderTitle,
  screenshotUrl,
  calibration,
  onBackToHome,
  onCreateNote,
  onUpdateNote,
  onDeleteNote,
  onUploadScreenshot,
  onResetScreenshot,
  onUpdateCalibration,
}) => {
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showScreenshotPanel, setShowScreenshotPanel] = useState(false);
  const [showHotspotOverlay, setShowHotspotOverlay] = useState(true);
  const [padMode, setPadMode] = useState<'move' | 'size'>('move');
  const [showTargetPicker, setShowTargetPicker] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState<string | null>(null);
  const [isSavingImage, setIsSavingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const calibrationRef = useRef(calibration);
  const padModeRef = useRef(padMode);
  const holdTimeoutRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);
  const didRepeatRef = useRef(false);

  useEffect(() => {
    calibrationRef.current = calibration;
  }, [calibration]);

  useEffect(() => {
    padModeRef.current = padMode;
  }, [padMode]);

  const stopPadHold = () => {
    if (holdTimeoutRef.current !== null) {
      window.clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (holdIntervalRef.current !== null) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
  };

  useEffect(() => stopPadHold, []);

  const stepCalibration = (dir: 'up' | 'down' | 'left' | 'right') => {
    const cur = calibrationRef.current;
    const mode = padModeRef.current;
    const clamp = (val: number, min: number, max: number) =>
      Math.round(Math.min(max, Math.max(min, val)) * 100) / 100;

    let next: HotspotCalibration;
    if (mode === 'move') {
      const step = 0.5;
      next = {
        ...cur,
        offsetX:
          dir === 'left'
            ? clamp(cur.offsetX - step, -30, 30)
            : dir === 'right'
              ? clamp(cur.offsetX + step, -30, 30)
              : cur.offsetX,
        offsetY:
          dir === 'up'
            ? clamp(cur.offsetY - step, -30, 30)
            : dir === 'down'
              ? clamp(cur.offsetY + step, -30, 30)
              : cur.offsetY,
      };
    } else {
      const scaleStep = 0.02;
      next = {
        ...cur,
        scaleX:
          dir === 'right'
            ? clamp(cur.scaleX + scaleStep, 0.5, 1.6)
            : dir === 'left'
              ? clamp(cur.scaleX - scaleStep, 0.5, 1.6)
              : cur.scaleX,
        scaleY:
          dir === 'up'
            ? clamp(cur.scaleY + scaleStep, 0.5, 1.6)
            : dir === 'down'
              ? clamp(cur.scaleY - scaleStep, 0.5, 1.6)
              : cur.scaleY,
      };
    }
    calibrationRef.current = next;
    onUpdateCalibration(next);
  };

  const startPadHold = (dir: 'up' | 'down' | 'left' | 'right') => {
    stopPadHold();
    didRepeatRef.current = false;
    holdTimeoutRef.current = window.setTimeout(() => {
      didRepeatRef.current = true;
      stepCalibration(dir);
      holdIntervalRef.current = window.setInterval(() => {
        stepCalibration(dir);
      }, 85);
    }, 360);
  };

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = notes.filter((n) => {
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => b.updatedAt - a.updatedAt);
  }, [notes, searchQuery]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === selectedNoteId) ?? null,
    [notes, selectedNoteId],
  );

  const activeAnalysis = useMemo(
    () => (activeNote ? analyzeNoteLines(activeNote.content) : null),
    [activeNote],
  );

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploadSuccessMsg(null);

    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (PNG, JPG, or WebP).');
      return;
    }

    setIsSavingImage(true);
    try {
      const optimized = await optimizeImageForUpload(file);
      await onUploadScreenshot(optimized);
      setUploadSuccessMsg('Main screen picture updated! It now covers the whole screen.');
      setTimeout(() => setUploadSuccessMsg(null), 4000);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Failed to save picture.',
      );
    } finally {
      setIsSavingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSetTargetLine = (note: NoteItem, targetIndex: number) => {
    const lines = getNonEmptyLines(note.content);
    const updated = lines.map((line, idx) => {
      const stripped = line
        .replace(/\s*#+\s*$/, '')
        .replace(/^#+\s+/, '')
        .replace(/\s+#(?=\s|$)/g, '')
        .trim();
      return idx === targetIndex ? `${stripped} #` : stripped;
    });

    onUpdateNote({
      ...note,
      content: updated.join('\n'),
      updatedAt: Date.now(),
    });
    setShowTargetPicker(false);
  };

  // SCREENSHOT & CALIBRATION SETTINGS PANEL
  if (showScreenshotPanel) {
    return (
      <div className="flex min-h-screen min-h-[100dvh] w-full flex-col bg-[#F2F2F7] text-neutral-900">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-neutral-200/80 bg-[#F2F2F7]/90 px-2 py-2 backdrop-blur-md safe-pt">
          <button
            type="button"
            onClick={() => setShowScreenshotPanel(false)}
            className="flex min-h-[44px] items-center gap-0.5 px-2 text-[17px] font-medium text-[#D99B00] active:opacity-60"
          >
            <ChevronLeft className="h-6 w-6 -ml-1 stroke-[2.2]" />
            <span>List</span>
          </button>
          <span className="text-[16px] font-semibold text-neutral-900">
            Home Screen Setup
          </span>
          <div className="w-16" />
        </header>

        <main className="mx-auto w-full max-w-4xl flex-1 space-y-5 px-3 sm:px-4 py-4 pb-16">
          {/* App Mapping Preview + Singular Direction Pad together to avoid scrolling */}
          <section className="rounded-2xl bg-white p-3.5 sm:p-5 shadow-xs">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display flex items-center gap-1.5 text-[15px] sm:text-base font-semibold text-neutral-900">
                <SlidersHorizontal className="h-4 w-4 text-neutral-500" />
                <span>App Mapping &amp; Tap Zone Pad</span>
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowHotspotOverlay((v) => !v)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>{showHotspotOverlay ? 'Hide Zones' : 'Show Zones'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateCalibration(DEFAULT_CALIBRATION)}
                  className="min-h-[34px] px-2 text-xs font-semibold text-[#D99B00] hover:underline"
                >
                  Reset
                </button>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 sm:gap-8">
              {/* App Mapping Preview */}
              <div className="w-[156px] sm:w-[220px] shrink-0 overflow-hidden rounded-2xl bg-black shadow-md">
                <div className="relative aspect-[471/1024] w-full overflow-hidden">
                  <img
                    src={screenshotUrl}
                    alt="Uploaded Home Screen preview"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-fill"
                  />
                  {showHotspotOverlay &&
                    HOME_HOTSPOTS.map((hotspot) => {
                      const style = applyCalibration(hotspot, calibration);
                      const isSpecial =
                        hotspot.action.type === 'admin' ||
                        hotspot.action.type === 'user' ||
                        hotspot.action.type === 'clear';
                      return (
                        <div
                          key={hotspot.id}
                          style={style}
                          className={`pointer-events-none absolute flex items-center justify-center rounded-lg border text-[8px] sm:text-[9px] font-bold leading-none text-white ${
                            isSpecial
                              ? 'border-amber-400 bg-amber-500/35'
                              : 'border-sky-400 bg-sky-500/30'
                          }`}
                        >
                          <span className="rounded bg-black/75 px-1 py-0.5 text-center">
                            {hotspot.action.type === 'digit'
                              ? hotspot.action.digit
                              : hotspot.action.type === 'admin'
                                ? 'ADMIN'
                                : hotspot.action.type === 'user'
                                  ? 'NOTES'
                                  : 'AC'}
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Singular Direction Pad right beside the App Mapping */}
              <div className="flex flex-col items-center gap-2.5 select-none">
                <div
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    padMode === 'move'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-sky-100 text-sky-800'
                  }`}
                >
                  {padMode === 'move' ? (
                    <Move className="h-3 w-3" />
                  ) : (
                    <Maximize2 className="h-3 w-3" />
                  )}
                  <span>{padMode === 'move' ? 'Move Mode' : 'Size Mode'}</span>
                </div>

                {/* 3x3 D-Pad */}
                <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-neutral-100 p-2 shadow-inner">
                  <div />
                  <button
                    type="button"
                    aria-label={padMode === 'move' ? 'Move tap zones up' : 'Increase height'}
                    onPointerDown={() => startPadHold('up')}
                    onPointerUp={stopPadHold}
                    onPointerLeave={stopPadHold}
                    onPointerCancel={stopPadHold}
                    onClick={() => {
                      if (didRepeatRef.current) {
                        didRepeatRef.current = false;
                        return;
                      }
                      stepCalibration('up');
                    }}
                    className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-neutral-800 shadow-xs active:scale-95 active:bg-neutral-200 transition"
                  >
                    <ArrowUp className="h-5 w-5" />
                  </button>
                  <div />

                  <button
                    type="button"
                    aria-label={padMode === 'move' ? 'Move tap zones left' : 'Decrease width'}
                    onPointerDown={() => startPadHold('left')}
                    onPointerUp={stopPadHold}
                    onPointerLeave={stopPadHold}
                    onPointerCancel={stopPadHold}
                    onClick={() => {
                      if (didRepeatRef.current) {
                        didRepeatRef.current = false;
                        return;
                      }
                      stepCalibration('left');
                    }}
                    className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-neutral-800 shadow-xs active:scale-95 active:bg-neutral-200 transition"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>

                  <button
                    type="button"
                    aria-label="Toggle between Move and Size modes"
                    onClick={() =>
                      setPadMode((m) => (m === 'move' ? 'size' : 'move'))
                    }
                    className={`flex h-11 w-11 flex-col items-center justify-center rounded-xl font-bold text-[10px] shadow-xs active:scale-95 transition ${
                      padMode === 'move'
                        ? 'bg-amber-500 text-white'
                        : 'bg-sky-600 text-white'
                    }`}
                  >
                    {padMode === 'move' ? (
                      <>
                        <Move className="h-4 w-4" />
                        <span className="mt-0.5 leading-none">MOVE</span>
                      </>
                    ) : (
                      <>
                        <Maximize2 className="h-4 w-4" />
                        <span className="mt-0.5 leading-none">SIZE</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    aria-label={padMode === 'move' ? 'Move tap zones right' : 'Increase width'}
                    onPointerDown={() => startPadHold('right')}
                    onPointerUp={stopPadHold}
                    onPointerLeave={stopPadHold}
                    onPointerCancel={stopPadHold}
                    onClick={() => {
                      if (didRepeatRef.current) {
                        didRepeatRef.current = false;
                        return;
                      }
                      stepCalibration('right');
                    }}
                    className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-neutral-800 shadow-xs active:scale-95 active:bg-neutral-200 transition"
                  >
                    <ArrowRight className="h-5 w-5" />
                  </button>

                  <div />
                  <button
                    type="button"
                    aria-label={padMode === 'move' ? 'Move tap zones down' : 'Decrease height'}
                    onPointerDown={() => startPadHold('down')}
                    onPointerUp={stopPadHold}
                    onPointerLeave={stopPadHold}
                    onPointerCancel={stopPadHold}
                    onClick={() => {
                      if (didRepeatRef.current) {
                        didRepeatRef.current = false;
                        return;
                      }
                      stepCalibration('down');
                    }}
                    className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-neutral-800 shadow-xs active:scale-95 active:bg-neutral-200 transition"
                  >
                    <ArrowDown className="h-5 w-5" />
                  </button>
                  <div />
                </div>

                <p className="max-w-[146px] text-center text-[11px] leading-tight text-neutral-500">
                  {padMode === 'move'
                    ? 'Tap arrows to shift. Tap center to resize.'
                    : 'Up/Right = larger. Down/Left = smaller.'}
                </p>

                <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 rounded-lg bg-neutral-50 px-2.5 py-1.5 text-[11px] text-neutral-600 tabular-nums text-center">
                  <span>X: {calibration.offsetX.toFixed(1)}%</span>
                  <span>Y: {calibration.offsetY.toFixed(1)}%</span>
                  <span>W: {calibration.scaleX.toFixed(2)}x</span>
                  <span>H: {calibration.scaleY.toFixed(2)}x</span>
                </div>
              </div>
            </div>
          </section>

          <div className="space-y-5">
            <section className="rounded-2xl bg-white p-5">
              <h2 className="font-display text-lg font-semibold text-neutral-900">
                Home Screen Screenshot
              </h2>
              <p className="mt-1 text-sm text-neutral-600">
                Upload a screenshot of your iPhone Home Screen. It is stored locally on this device for offline use.
              </p>

              {uploadSuccessMsg && (
                <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{uploadSuccessMsg}</span>
                </div>
              )}

              {uploadError && (
                <p className="mt-3 text-sm font-medium text-red-600">
                  {uploadError}
                </p>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={isSavingImage}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-50"
                >
                  <ImagePlus className="h-4 w-4" />
                  <span>
                    {isSavingImage ? 'Saving...' : 'Upload Screenshot'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onResetScreenshot}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Use Default</span>
                </button>
              </div>
            </section>

              <section className="rounded-2xl bg-white p-5">
                <h2 className="font-display text-lg font-semibold text-neutral-900">
                  Home Screen Key Map
                </h2>
                <p className="mt-1 text-sm text-neutral-600">
                  Tap 2 digit apps in sequence, then tap Notes to enter User Mode. Tap Settings anytime to clear (AC).
                </p>
                <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
                  <div className="flex justify-between border-b border-neutral-100 py-1.5">
                    <span className="text-neutral-600">Facebook</span>
                    <span className="font-semibold tabular-nums">1</span>
                  </div>
                  <div className="flex justify-between border-b border-neutral-100 py-1.5">
                    <span className="text-neutral-600">LinkedIn</span>
                    <span className="font-semibold tabular-nums">2</span>
                  </div>
                  <div className="flex justify-between border-b border-neutral-100 py-1.5">
                    <span className="text-neutral-600">Photos</span>
                    <span className="font-semibold tabular-nums">3</span>
                  </div>
                  <div className="flex justify-between border-b border-neutral-100 py-1.5">
                    <span className="text-neutral-600">WhatsApp</span>
                    <span className="font-semibold tabular-nums">4</span>
                  </div>
                  <div className="flex justify-between border-b border-neutral-100 py-1.5">
                    <span className="text-neutral-600">YouTube</span>
                    <span className="font-semibold tabular-nums">5</span>
                  </div>
                  <div className="flex justify-between border-b border-neutral-100 py-1.5">
                    <span className="text-neutral-600">Google Maps</span>
                    <span className="font-semibold tabular-nums">6</span>
                  </div>
                  <div className="flex justify-between border-b border-neutral-100 py-1.5">
                    <span className="text-neutral-600">Google</span>
                    <span className="font-semibold tabular-nums">1</span>
                  </div>
                  <div className="flex justify-between border-b border-neutral-100 py-1.5">
                    <span className="text-neutral-600">Camera</span>
                    <span className="font-semibold tabular-nums">2</span>
                  </div>
                  <div className="flex justify-between border-b border-neutral-100 py-1.5">
                    <span className="text-neutral-600">Music</span>
                    <span className="font-semibold tabular-nums">3</span>
                  </div>
                  <div className="flex justify-between border-b border-neutral-100 py-1.5">
                    <span className="text-neutral-600">Instagram</span>
                    <span className="font-semibold tabular-nums">0</span>
                  </div>
                  <div className="flex justify-between border-b border-neutral-100 py-1.5">
                    <span className="text-neutral-600">Settings</span>
                    <span className="font-semibold">AC</span>
                  </div>
                  <div className="flex justify-between border-b border-neutral-100 py-1.5">
                    <span className="text-neutral-600">QR Code</span>
                    <span className="font-semibold">Admin</span>
                  </div>
                </div>
              </section>
          </div>
        </main>
      </div>
    );
  }

  // ADMIN NOTE EDITOR
  if (activeNote && activeAnalysis) {
    const lines = getNonEmptyLines(activeNote.content);

    return (
      <div className="flex min-h-screen min-h-[100dvh] w-full flex-col bg-white text-neutral-900">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-neutral-100 bg-white/95 px-2 py-2 backdrop-blur-md safe-pt">
          <button
            type="button"
            onClick={() => setSelectedNoteId(null)}
            className="flex min-h-[44px] items-center gap-0.5 px-2 text-[17px] font-medium text-[#D99B00] active:opacity-60"
          >
            <ChevronLeft className="h-6 w-6 -ml-1 stroke-[2.2]" />
            <span>{folderTitle}</span>
          </button>

          <div className="flex items-center gap-1 pr-1">
            {lines.length === 0 && (
              <button
                type="button"
                onClick={() =>
                  onUpdateNote({
                    ...activeNote,
                    content: build99Template(),
                    updatedAt: Date.now(),
                  })
                }
                className="flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#D99B00] hover:bg-amber-50 whitespace-nowrap shrink-0"
              >
                <ListOrdered className="h-4 w-4" />
                <span>Insert 99 Template</span>
              </button>
            )}

            {lines.length > 0 && (
              <button
                type="button"
                onClick={() => setShowTargetPicker(true)}
                className="flex min-h-[44px] items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100 whitespace-nowrap shrink-0"
              >
                <Hash className="h-3.5 w-3.5 text-[#D99B00]" />
                <span>Pick #</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onDeleteNote(activeNote.id);
                setSelectedNoteId(null);
              }}
              aria-label="Delete note"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-neutral-400 hover:bg-red-50 hover:text-red-600 transition-colors"
            >
              <Trash2 className="h-5 w-5" />
            </button>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 pb-12 pt-4">
          <input
            type="text"
            value={activeNote.title}
            onChange={(e) =>
              onUpdateNote({
                ...activeNote,
                title: e.target.value,
                updatedAt: Date.now(),
              })
            }
            placeholder="Note Title"
            className="w-full bg-transparent font-display text-[26px] font-bold tracking-tight text-neutral-900 placeholder:text-neutral-300 focus:outline-none"
          />

          {/* Unboxed status line for 99-item rule */}
          <div className="mt-2 flex flex-wrap items-center gap-2 border-b border-neutral-100 pb-3 text-xs text-neutral-500">
            <span className="tabular-nums font-medium text-neutral-700">
              {activeAnalysis.totalNonEmptyLines} / 99 items
            </span>
            <span aria-hidden="true">·</span>
            {activeAnalysis.isSpecial99List ? (
              activeAnalysis.targetNames.length > 0 ? (
                <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Secret # target: {activeAnalysis.targetNames[0]}
                </span>
              ) : (
                <span className="font-medium text-amber-700">
                  Add # beside one name to assign the secret number
                </span>
              )
            ) : (
              <span>
                Standard note (enter 99 lines with # on target for secret numbering)
              </span>
            )}
          </div>

          <textarea
            value={activeNote.content}
            onChange={(e) =>
              onUpdateNote({
                ...activeNote,
                content: e.target.value,
                updatedAt: Date.now(),
              })
            }
            placeholder={
              'Enter one item per line...\nFor a 99-item list, enter 99 lines and add # beside the target name.'
            }
            className="mt-4 w-full flex-1 resize-none bg-transparent text-[16px] leading-[1.6] text-neutral-800 placeholder:text-neutral-300 focus:outline-none"
          />
        </main>

        {/* Quick Target # Picker Sheet */}
        {showTargetPicker && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
            onClick={() => setShowTargetPicker(false)}
          >
            <div
              className="flex max-h-[80dvh] w-full max-w-md flex-col rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
                <h3 className="font-display text-base font-semibold text-neutral-900">
                  Select Secret # Target Item
                </h3>
                <button
                  type="button"
                  onClick={() => setShowTargetPicker(false)}
                  aria-label="Close target picker"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ul className="flex-1 overflow-y-auto divide-y divide-neutral-100 px-3 py-2">
                {lines.map((line, idx) => {
                  const hasHash =
                    /\s*#$/.test(line) ||
                    /^#\s+/.test(line) ||
                    /(?:^|\s)#(?:\s|$)/.test(line);
                  return (
                    <li key={`${idx}-${line}`}>
                      <button
                        type="button"
                        onClick={() => handleSetTargetLine(activeNote, idx)}
                        className="flex min-h-[44px] w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm hover:bg-neutral-50"
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <span className="w-6 text-right text-xs text-neutral-400 tabular-nums">
                            {idx + 1}.
                          </span>
                          <span className="truncate text-neutral-900">
                            {line}
                          </span>
                        </span>
                        {hasHash && (
                          <span className="ml-2 shrink-0 text-xs font-semibold text-[#D99B00]">
                            Target #
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ADMIN MODE: "List" FOLDER VIEW (ONLY 1 FOLDER NAMED "List")
  return (
    <div className="flex min-h-screen min-h-[100dvh] w-full flex-col bg-[#F2F2F7] text-neutral-900">
      <header className="sticky top-0 z-30 flex items-center justify-between bg-[#F2F2F7]/90 px-2 py-2 backdrop-blur-md safe-pt">
        <button
          type="button"
          onClick={onBackToHome}
          className="flex min-h-[44px] items-center gap-0.5 px-2 text-[17px] font-medium text-[#D99B00] active:opacity-60"
        >
          <ChevronLeft className="h-6 w-6 -ml-1 stroke-[2.2]" />
          <span>Home</span>
        </button>

        <div className="flex items-center gap-2 pr-2">
          <PWAInstallButton variant="compact" />
          <button
            type="button"
            onClick={() => setShowScreenshotPanel(true)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-medium text-neutral-800 shadow-xs hover:bg-neutral-50 whitespace-nowrap shrink-0"
          >
            <ImagePlus className="h-4 w-4 text-[#D99B00]" />
            <span>Home Screen</span>
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-24">
        <div className="flex items-baseline justify-between px-1 pt-1">
          <h1 className="font-display text-[34px] font-bold leading-tight tracking-tight text-neutral-900">
            {folderTitle}
          </h1>
          <span className="text-xs font-medium text-neutral-500">
            Admin Mode
          </span>
        </div>

        {/* Hidden shared file input for camera/gallery photo selection */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Main Screen Picture Card in Admin Mode */}
        <section className="mt-4 overflow-hidden rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative h-14 w-10 shrink-0 overflow-hidden rounded-lg bg-black shadow-xs">
                <img
                  src={screenshotUrl}
                  alt="Main screen preview thumbnail"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold text-neutral-900 truncate">
                  Main Screen Picture
                </h2>
                <p className="text-xs text-neutral-500">
                  Covers whole screen completely
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={isSavingImage}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-neutral-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-neutral-800 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <ImagePlus className="h-4 w-4" />
              <span>{isSavingImage ? 'Uploading...' : 'Upload Picture'}</span>
            </button>
          </div>

          {uploadSuccessMsg && (
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{uploadSuccessMsg}</span>
            </div>
          )}

          {uploadError && (
            <div className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {uploadError}
            </div>
          )}

          <div className="mt-3 flex items-center justify-between border-t border-neutral-100 pt-2.5 text-xs">
            <button
              type="button"
              onClick={() => setShowScreenshotPanel(true)}
              className="flex items-center gap-1 font-medium text-[#D99B00] hover:underline"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Tap Zones & Alignment</span>
            </button>

            {screenshotUrl !== DEFAULT_SCREENSHOT_PATH && (
              <button
                type="button"
                onClick={async () => {
                  await onResetScreenshot();
                  setUploadSuccessMsg('Reset to default main screen screenshot.');
                  setTimeout(() => setUploadSuccessMsg(null), 3000);
                }}
                className="font-medium text-neutral-500 hover:text-neutral-800"
              >
                Reset to Default
              </button>
            )}
          </div>
        </section>

        {/* Search Input */}
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#E3E3EA]/90 px-3 py-2">
          <Search className="h-4 w-4 shrink-0 text-neutral-500" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search"
            className="w-full bg-transparent text-[16px] text-neutral-900 placeholder:text-neutral-500 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="flex h-6 w-6 items-center justify-center rounded-full bg-neutral-400/60 text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Notes inside List Folder */}
        <section className="mt-5 overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          {filteredNotes.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-neutral-500">
              No notes in List. Tap the compose button below to create one.
            </div>
          ) : (
            <ul>
              {filteredNotes.map((note, idx) => {
                const analysis = analyzeNoteLines(note.content);
                const firstLine =
                  getNonEmptyLines(note.content)[0] || 'No additional text';
                const isLast = idx === filteredNotes.length - 1;

                return (
                  <li key={note.id}>
                    <div className="flex items-center">
                      <button
                        type="button"
                        onClick={() => setSelectedNoteId(note.id)}
                        className="flex min-w-0 flex-1 min-h-[64px] flex-col justify-center px-4 py-3 text-left transition-colors active:bg-neutral-100 hover:bg-neutral-50/80"
                      >
                        <div className="flex items-center gap-2">
                          <span className="truncate text-[16px] font-semibold text-neutral-900">
                            {note.title || 'New Note'}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[14px] text-neutral-500">
                          <span className="shrink-0 tabular-nums text-neutral-600">
                            {formatDate(note.updatedAt)}
                          </span>
                          <span aria-hidden="true">·</span>
                          {analysis.isSpecial99List ? (
                            <span className="truncate text-amber-700 font-medium">
                              99 items
                              {analysis.targetNames[0]
                                ? ` · # ${analysis.targetNames[0]}`
                                : ''}
                            </span>
                          ) : (
                            <span className="truncate">{firstLine}</span>
                          )}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteNote(note.id)}
                        aria-label={`Delete ${note.title || 'note'}`}
                        className="mr-2 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-neutral-300 hover:bg-red-50 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    {!isLast && (
                      <div className="ml-4 border-b border-neutral-200/80" />
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>

      <footer className="fixed bottom-0 left-0 right-0 z-30 border-t border-neutral-200/80 bg-[#F2F2F7]/90 backdrop-blur-md safe-pb">
        <div className="mx-auto flex h-12 max-w-3xl items-center justify-between px-4">
          <div className="w-11" />
          <span className="text-xs font-normal text-neutral-600 tabular-nums">
            {filteredNotes.length}{' '}
            {filteredNotes.length === 1 ? 'Note' : 'Notes'}
          </span>
          <button
            type="button"
            onClick={() => {
              const id = onCreateNote();
              setSelectedNoteId(id);
            }}
            aria-label="New note"
            className="flex min-h-[44px] min-w-[44px] items-center justify-end text-[#D99B00] active:opacity-60"
          >
            <SquarePen className="h-5 w-5" />
          </button>
        </div>
      </footer>
    </div>
  );
};
