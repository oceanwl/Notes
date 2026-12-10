import {
  ArrowUpDown,
  Check,
  ChevronLeft,
  Search,
  Share,
  SlidersHorizontal,
  SquarePen,
  X,
} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import type {NoteItem, ResolvedNoteView} from '../types';
import {getNonEmptyLines} from '../utils/listEngine';

interface UserNotesViewProps {
  folderTitle: string;
  onUpdateFolderTitle: (title: string) => void;
  timestampHeaderText?: string;
  onUpdateTimestampHeaderText?: (text: string) => void;
  resolvedNotes: ResolvedNoteView[];
  onBackToHome: () => void;
  onUpdateNote: (note: NoteItem) => void;
  onCreateNormalNote: () => string;
  isExiting?: boolean;
}

function formatNoteDate(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (isSameDay) {
    return date.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});
  }
  return date.toLocaleDateString([], {month: 'short', day: 'numeric'});
}

function formatFullTimestamp(timestamp: number): string {
  return new Date(timestamp).toLocaleString([], {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getPreviewSnippet(resolved: ResolvedNoteView): string {
  if (resolved.isSpecial99List && resolved.entries.length > 0) {
    return `1. ${resolved.entries[0].name}`;
  }
  const lines = getNonEmptyLines(resolved.note.content);
  return lines[0] || 'No additional text';
}

export const UserNotesView: React.FC<UserNotesViewProps> = ({
  folderTitle,
  onUpdateFolderTitle,
  timestampHeaderText = '',
  resolvedNotes,
  onBackToHome,
  onUpdateNote,
  onCreateNormalNote,
  isExiting = false,
}) => {
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [closingNoteId, setClosingNoteId] = useState<string | null>(null);
  const [isNotePresented, setIsNotePresented] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'title'>('date');
  const [copied, setCopied] = useState(false);
  const [showInterfaceModal, setShowInterfaceModal] = useState(false);
  const [editingCustomDate, setEditingCustomDate] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const openNote = (noteId: string) => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setClosingNoteId(null);
    setSelectedNoteId(noteId);
    setIsNotePresented(false);
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = window.requestAnimationFrame(() => {
        setIsNotePresented(true);
        rafRef.current = null;
      });
    });
  };

  const closeNote = () => {
    if (!selectedNoteId) return;
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setClosingNoteId(selectedNoteId);
    setSelectedNoteId(null);
    setShowInterfaceModal(false);
    setEditingCustomDate(false);
    setIsNotePresented(false);
    closeTimerRef.current = window.setTimeout(() => {
      setClosingNoteId(null);
      closeTimerRef.current = null;
    }, 300);
  };

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = resolvedNotes.filter((item) => {
      if (!q) return true;
      const titleMatch = item.note.title.toLowerCase().includes(q);
      if (item.isSpecial99List) {
        return (
          titleMatch ||
          item.entries.some((e) => e.name.toLowerCase().includes(q))
        );
      }
      return titleMatch || item.note.content.toLowerCase().includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'title') {
        return a.note.title.localeCompare(b.note.title);
      }
      return b.note.updatedAt - a.note.updatedAt;
    });
  }, [resolvedNotes, searchQuery, sortBy]);

  const displayedNoteId = selectedNoteId ?? closingNoteId;
  const activeResolved = useMemo(
    () => resolvedNotes.find((r) => r.note.id === displayedNoteId) ?? null,
    [resolvedNotes, displayedNoteId],
  );

  // Sync background colors seamlessly across status bar, document, and view containers
  useEffect(() => {
    if (isExiting) return;
    const bg = selectedNoteId ? '#FFFFFF' : '#F2F2F7';
    document.body.style.backgroundColor = bg;
    document.documentElement.style.backgroundColor = bg;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', bg);
    }
  }, [isExiting, selectedNoteId]);

  // PREVENT SCROLLING BEYOND TOP ON USER MODE NOTE PAGE
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || !selectedNoteId) return;

    let touchStartY = 0;

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches && e.touches.length > 0) {
        touchStartY = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!e.touches || e.touches.length === 0) return;
      const currentY = e.touches[0].clientY;
      const isPullingDown = currentY > touchStartY;

      // If at or above the top (scrollTop <= 0) and user pulls down, cancel it completely
      if (el.scrollTop <= 0 && isPullingDown) {
        if (e.cancelable) {
          e.preventDefault();
        }
      }
    };

    el.addEventListener('touchstart', handleTouchStart, {passive: true});
    el.addEventListener('touchmove', handleTouchMove, {passive: false});

    return () => {
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
    };
  }, [selectedNoteId]);

  const handleShareNote = async (resolved: ResolvedNoteView) => {
    const bodyText = resolved.isSpecial99List
      ? resolved.entries.map((e) => `${e.number}. ${e.name}`).join('\n')
      : resolved.note.content;
    const fullText = `${resolved.note.title}\n\n${bodyText}`;

    try {
      if (navigator.share) {
        await navigator.share({title: resolved.note.title, text: fullText});
        return;
      }
    } catch {
      // User cancelled or share unsupported; fallback to copy
    }

    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  // Allow in-place editing of item names on the note page
  const handleEditItemName = (
    note: NoteItem,
    oldEntryName: string,
    newEntryName: string,
  ) => {
    const lines = note.content.split(/\r?\n/);
    const updatedLines = lines.map((line) => {
      const trimmed = line.trim();
      const hasHash =
        /\s*#$/.test(trimmed) ||
        /^#\s+/.test(trimmed) ||
        /(?:^|\s)#(?:\s|$)/.test(trimmed);
      const clean = trimmed
        .replace(/\s*#+\s*$/, '')
        .replace(/^#+\s+/, '')
        .replace(/\s+#(?=\s|$)/g, '')
        .trim();

      if (clean === oldEntryName) {
        return hasHash ? `${newEntryName.trim()} #` : newEntryName.trim();
      }
      return line;
    });

    onUpdateNote({
      ...note,
      content: updatedLines.join('\n'),
      updatedAt: Date.now(),
    });
  };

  const renderNotePage = () => {
    if (!activeResolved) return null;
    const {note, isSpecial99List, entries} = activeResolved;

    return (
      <div
        className={`absolute inset-0 z-20 flex flex-col bg-white text-neutral-900 overflow-hidden select-text shadow-[-8px_0_24px_rgba(0,0,0,0.08)] transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
          isNotePresented ? 'translate-x-0' : 'translate-x-full'
        } ${!selectedNoteId ? 'pointer-events-none' : ''}`}
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: '#ffffff',
          willChange: 'transform',
        }}
      >
        {/* Transparent status bar header: white background flows all the way to the top */}
        <header
          className="sticky top-0 z-40 flex items-center justify-between bg-white/95 px-3 pb-2.5 border-b border-neutral-100/80 shrink-0 backdrop-blur-md"
          style={{paddingTop: 'calc(max(env(safe-area-inset-top), 14px) + 4mm)'}}
        >
          <button
            type="button"
            onClick={closeNote}
            className="flex min-h-[44px] items-center gap-1 px-1 text-[18px] font-medium text-[#D99B00] active:opacity-60 transition-opacity"
          >
            <ChevronLeft className="h-6 w-6 -ml-1 stroke-[2.4]" />
            <span className="truncate max-w-[150px]">{folderTitle}</span>
          </button>

          <div className="flex items-center gap-1.5 pr-1">
            <button
              type="button"
              onClick={() => setShowInterfaceModal(true)}
              aria-label="Edit headers and interface"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#D99B00] active:bg-neutral-100 transition-colors"
            >
              <SlidersHorizontal className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => handleShareNote(activeResolved)}
              aria-label="Share note"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#D99B00] active:bg-neutral-100 transition-colors"
            >
              {copied ? (
                <Check className="h-5 w-5" />
              ) : (
                <Share className="h-5 w-5" />
              )}
            </button>
          </div>
        </header>

        {/* Note Scrollable Body - Strictly guarded against scrolling beyond top */}
        <div
          ref={scrollContainerRef}
          className="flex-1 w-full overflow-y-auto overscroll-none bg-white"
          style={{
            overscrollBehaviorY: 'none',
            overscrollBehavior: 'none',
            WebkitOverflowScrolling: 'touch',
            backgroundColor: '#ffffff',
          }}
        >
          <main
            className="mx-auto w-full max-w-3xl px-5 bg-white"
            style={{
              paddingTop: 'calc(1.25rem - 3mm)',
              paddingBottom: 'max(env(safe-area-inset-bottom), 28px)',
            }}
          >
            {/* Editable Timestamp Sub-header */}
            <div className="text-center pb-2">
              {editingCustomDate ? (
                <div className="inline-flex items-center gap-2">
                  <input
                    type="text"
                    value={note.customDateText ?? timestampHeaderText ?? ''}
                    onChange={(e) =>
                      onUpdateNote({
                        ...note,
                        customDateText: e.target.value,
                      })
                    }
                    placeholder={formatFullTimestamp(note.updatedAt)}
                    className="rounded-lg border border-neutral-300 px-3 py-1 text-[15px] text-neutral-800 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setEditingCustomDate(false)}
                    className="text-sm font-semibold text-[#D99B00]"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingCustomDate(true)}
                  title="Click to edit timestamp header"
                  className="text-[15px] sm:text-[16px] font-medium text-neutral-400 hover:text-neutral-700 transition-colors"
                >
                  {note.customDateText ||
                    timestampHeaderText ||
                    formatFullTimestamp(note.updatedAt)}
                </button>
              )}
            </div>

            {/* Editable Note Title Header - Big, Bold Font Size */}
            <div className="mt-2">
              <input
                type="text"
                value={note.title}
                onChange={(e) =>
                  onUpdateNote({
                    ...note,
                    title: e.target.value,
                    updatedAt: Date.now(),
                  })
                }
                placeholder="Title"
                className="w-full bg-transparent font-display text-[34px] sm:text-[38px] font-extrabold leading-tight tracking-tight text-neutral-900 placeholder:text-neutral-300 focus:outline-none"
              />
            </div>

            {/* Note Content / 99 Special List View - Big, High-Legibility Font Sizes */}
            {isSpecial99List ? (
              <div className="mt-4">
                <ol className="space-y-2">
                  {entries.map((entry) => (
                    <li
                      key={`${entry.number}-${entry.name}`}
                      className="flex items-baseline gap-3 py-1.5"
                    >
                      <span className="w-12 shrink-0 text-right font-bold text-[24px] sm:text-[26px] text-neutral-400 tabular-nums select-none">
                        {entry.number}.
                      </span>
                      <input
                        type="text"
                        value={entry.name}
                        onChange={(e) =>
                          handleEditItemName(note, entry.name, e.target.value)
                        }
                        className="flex-1 bg-transparent text-[23px] sm:text-[25px] font-medium leading-[1.6] text-neutral-900 focus:outline-none focus:bg-amber-50/70 rounded px-1.5 -mx-1.5"
                      />
                    </li>
                  ))}
                </ol>
              </div>
            ) : (
              <div className="mt-4">
                <textarea
                  value={note.content}
                  onChange={(e) =>
                    onUpdateNote({
                      ...note,
                      content: e.target.value,
                      updatedAt: Date.now(),
                    })
                  }
                  placeholder="Start writing..."
                  rows={20}
                  className="w-full flex-1 resize-none bg-transparent text-[23px] sm:text-[25px] leading-[1.6] text-neutral-800 placeholder:text-neutral-300 focus:outline-none"
                />
              </div>
            )}
          </main>
        </div>

        {/* Interface & Headers Editor Sheet */}
        {showInterfaceModal && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-xs p-0 sm:p-4"
            onClick={() => setShowInterfaceModal(false)}
          >
            <div
              className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                <h3 className="font-display text-lg font-bold text-neutral-900">
                  Edit Headers & Interface
                </h3>
                <button
                  type="button"
                  onClick={() => setShowInterfaceModal(false)}
                  aria-label="Close interface editor"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">
                    Folder Back Button Header (currently &ldquo;{folderTitle}&rdquo;)
                  </label>
                  <input
                    type="text"
                    value={folderTitle}
                    onChange={(e) => onUpdateFolderTitle(e.target.value)}
                    placeholder="e.g. List, Folders, My Notes"
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-[16px] text-neutral-900 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">
                    Note Title Header
                  </label>
                  <input
                    type="text"
                    value={note.title}
                    onChange={(e) =>
                      onUpdateNote({
                        ...note,
                        title: e.target.value,
                        updatedAt: Date.now(),
                      })
                    }
                    placeholder="Title"
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-[16px] text-neutral-900 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-600 mb-1">
                    Header Timestamp Display
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={
                        note.customDateText ??
                        timestampHeaderText ??
                        formatFullTimestamp(note.updatedAt)
                      }
                      onChange={(e) =>
                        onUpdateNote({
                          ...note,
                          customDateText: e.target.value,
                        })
                      }
                      placeholder="e.g. June 15, 2026 at 2:30 PM"
                      className="flex-1 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-[15px] text-neutral-900 focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateNote({
                          ...note,
                          customDateText: formatFullTimestamp(Date.now()),
                        })
                      }
                      className="rounded-xl border border-neutral-200 px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
                    >
                      Now
                    </button>
                  </div>
                </div>

                <p className="text-xs text-neutral-500 pt-1 leading-relaxed">
                  Tip: You can also tap directly on any item in the note list to rename it inline.
                </p>

                <button
                  type="button"
                  onClick={() => setShowInterfaceModal(false)}
                  className="w-full min-h-[46px] rounded-xl bg-neutral-900 py-2.5 text-base font-semibold text-white transition-colors hover:bg-neutral-800"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={`fixed inset-0 z-40 overflow-hidden bg-[#F2F2F7] ${
        isExiting ? 'pointer-events-none animate-app-exit' : 'animate-app-enter'
      }`}
    >
      {/* PAGE 2: "List" Folder Page */}
      <div
        className={`absolute inset-0 z-10 flex flex-col bg-[#F2F2F7] text-neutral-900 overflow-hidden transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
          isNotePresented
            ? '-translate-x-[26%] pointer-events-none'
            : 'translate-x-0'
        }`}
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: '#F2F2F7',
          willChange: 'transform',
        }}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-40 bg-black transition-opacity duration-300 ${
            isNotePresented ? 'opacity-[0.08]' : 'opacity-0'
          }`}
        />
      {/* Top Navigation Bar with Transparent Status Bar Padding */}
      <header
        className="sticky top-0 z-30 flex items-center justify-between bg-[#F2F2F7]/85 px-3 pb-2 border-b border-neutral-300/60 backdrop-blur-md shrink-0"
        style={{paddingTop: 'calc(max(env(safe-area-inset-top), 14px) + 4mm)'}}
      >
        <button
          type="button"
          onClick={onBackToHome}
          className="flex min-h-[44px] items-center gap-1 px-1 text-[18px] font-medium text-[#D99B00] active:opacity-60 transition-opacity"
        >
          <ChevronLeft className="h-6 w-6 -ml-1 stroke-[2.4]" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => setSortBy((prev) => (prev === 'date' ? 'title' : 'date'))}
          aria-label="Toggle note sort order"
          className="flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-[16px] font-medium text-[#D99B00] active:opacity-60 transition-opacity"
        >
          <ArrowUpDown className="h-4 w-4" />
          <span>{sortBy === 'date' ? 'Date' : 'Title'}</span>
        </button>
      </header>

      {/* Folder Scrollable Content */}
      <div className="flex-1 w-full overflow-y-auto bg-[#F2F2F7]">
        <main
          className="mx-auto w-full max-w-3xl px-4 pb-28"
          style={{paddingTop: 'calc(1.25rem - 3mm)'}}
        >
          <div className="flex items-baseline justify-between px-1 pt-2">
            <h1 className="font-display text-[40px] sm:text-[44px] font-black leading-tight tracking-tight text-neutral-900">
              {folderTitle}
            </h1>
          </div>

          {/* iOS Search Field */}
          <div className="mt-3.5 flex items-center gap-2.5 rounded-xl bg-[#E3E3EA]/90 px-3.5 py-2.5">
            <Search className="h-5 w-5 shrink-0 text-neutral-500" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search"
              className="w-full bg-transparent text-[18px] text-neutral-900 placeholder:text-neutral-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-neutral-400/60 text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Notes List Card with Big, High-Legibility Typography */}
          <section className="mt-5 overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            {filteredNotes.length === 0 ? (
              <div className="px-5 py-12 text-center text-base text-neutral-500">
                {searchQuery
                  ? `No matching notes in ${folderTitle}.`
                  : `No notes in ${folderTitle} yet.`}
              </div>
            ) : (
              <ul>
                {filteredNotes.map((resolved, idx) => {
                  const {note} = resolved;
                  const isLast = idx === filteredNotes.length - 1;
                  return (
                    <li key={note.id}>
                      <button
                        type="button"
                        onClick={() => openNote(note.id)}
                        className="flex w-full min-h-[72px] flex-col justify-center px-4 py-3.5 text-left transition-colors active:bg-neutral-100 hover:bg-neutral-50/80"
                      >
                        <span className="truncate text-[21px] sm:text-[23px] font-bold text-neutral-900">
                          {note.title || 'New Note'}
                        </span>
                        <div className="mt-1 flex items-center gap-2.5 text-[16px] sm:text-[17px] text-neutral-500">
                          <span className="shrink-0 tabular-nums font-medium text-neutral-600">
                            {formatNoteDate(note.updatedAt)}
                          </span>
                          <span className="truncate">
                            {getPreviewSnippet(resolved)}
                          </span>
                        </div>
                      </button>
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
      </div>

      {/* Bottom iOS Notes Toolbar */}
      <footer
        className="absolute bottom-0 left-0 right-0 z-30 border-t border-neutral-300/60 bg-[#F2F2F7]/90 backdrop-blur-md"
        style={{paddingBottom: 'max(env(safe-area-inset-bottom), 10px)'}}
      >
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <div className="w-11" />
          <span className="text-[15px] font-medium text-neutral-600 tabular-nums">
            {filteredNotes.length} {filteredNotes.length === 1 ? 'Note' : 'Notes'}
          </span>
          <button
            type="button"
            onClick={() => {
              const newId = onCreateNormalNote();
              openNote(newId);
            }}
            aria-label="New note"
            className="flex min-h-[44px] min-w-[44px] items-center justify-end text-[#D99B00] active:opacity-60 transition-opacity"
          >
            <SquarePen className="h-6 w-6" />
          </button>
        </div>
      </footer>
      </div>

      {/* PAGE 3: Individual Note Page (slides left in from right edge) */}
      {renderNotePage()}
    </div>
  );
};
