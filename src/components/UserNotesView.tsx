import {
  ArrowUpDown,
  Check,
  ChevronLeft,
  Search,
  Share,
  SquarePen,
  X,
} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import type {NoteItem, ResolvedNoteView} from '../types';
import {getNonEmptyLines} from '../utils/listEngine';

interface UserNotesViewProps {
  resolvedNotes: ResolvedNoteView[];
  onBackToHome: () => void;
  onUpdateNormalNote: (note: NoteItem) => void;
  onCreateNormalNote: () => string;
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
  resolvedNotes,
  onBackToHome,
  onUpdateNormalNote,
  onCreateNormalNote,
}) => {
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'title'>('date');
  const [copied, setCopied] = useState(false);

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

  const activeResolved = useMemo(
    () => resolvedNotes.find((r) => r.note.id === selectedNoteId) ?? null,
    [resolvedNotes, selectedNoteId],
  );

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

  // PAGE 3: Individual Note Page
  if (activeResolved) {
    const {note, isSpecial99List, entries} = activeResolved;

    return (
      <div className="flex min-h-screen min-h-[100dvh] w-full flex-col bg-white text-neutral-900">
        {/* iOS Notes Sticky Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between bg-white/90 px-2 py-2 backdrop-blur-md safe-pt">
          <button
            type="button"
            onClick={() => setSelectedNoteId(null)}
            className="flex min-h-[44px] items-center gap-0.5 px-2 text-[17px] font-medium text-[#D99B00] active:opacity-60 transition-opacity"
          >
            <ChevronLeft className="h-6 w-6 -ml-1 stroke-[2.2]" />
            <span>List</span>
          </button>

          <div className="flex items-center gap-1 pr-1">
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

        {/* Note Content Area */}
        <main className="mx-auto w-full max-w-3xl flex-1 px-5 pb-20 pt-1">
          <p className="text-center text-xs text-neutral-400">
            {formatFullTimestamp(note.updatedAt)}
          </p>

          {isSpecial99List ? (
            <div className="mt-4">
              <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight text-neutral-900">
                {note.title || 'Untitled Note'}
              </h1>

              <ol className="mt-4 space-y-2 text-[17px] leading-[1.45] text-neutral-900">
                {entries.map((entry) => (
                  <li
                    key={`${entry.number}-${entry.name}`}
                    className="flex items-baseline gap-2.5"
                  >
                    <span className="w-8 shrink-0 text-right font-normal text-neutral-500 tabular-nums">
                      {entry.number}.
                    </span>
                    <span className="flex-1 break-words">{entry.name}</span>
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <div className="mt-4 flex flex-col">
              <input
                type="text"
                value={note.title}
                onChange={(e) =>
                  onUpdateNormalNote({
                    ...note,
                    title: e.target.value,
                    updatedAt: Date.now(),
                  })
                }
                placeholder="Title"
                className="w-full bg-transparent font-display text-[26px] font-bold leading-tight tracking-tight text-neutral-900 placeholder:text-neutral-300 focus:outline-none"
              />
              <textarea
                value={note.content}
                onChange={(e) =>
                  onUpdateNormalNote({
                    ...note,
                    content: e.target.value,
                    updatedAt: Date.now(),
                  })
                }
                placeholder="Start writing..."
                rows={18}
                className="mt-3 w-full flex-1 resize-none bg-transparent text-[17px] leading-[1.55] text-neutral-800 placeholder:text-neutral-300 focus:outline-none"
              />
            </div>
          )}
        </main>
      </div>
    );
  }

  // PAGE 2: "List" Folder Page
  return (
    <div className="flex min-h-screen min-h-[100dvh] w-full flex-col bg-[#F2F2F7] text-neutral-900">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-[#F2F2F7]/90 px-2 py-2 backdrop-blur-md safe-pt">
        <button
          type="button"
          onClick={onBackToHome}
          className="flex min-h-[44px] items-center gap-0.5 px-2 text-[17px] font-medium text-[#D99B00] active:opacity-60 transition-opacity"
        >
          <ChevronLeft className="h-6 w-6 -ml-1 stroke-[2.2]" />
          <span>Folders</span>
        </button>

        <button
          type="button"
          onClick={() => setSortBy((prev) => (prev === 'date' ? 'title' : 'date'))}
          aria-label="Toggle note sort order"
          className="flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-[15px] font-medium text-[#D99B00] active:opacity-60 transition-opacity"
        >
          <ArrowUpDown className="h-4 w-4" />
          <span>{sortBy === 'date' ? 'Date' : 'Title'}</span>
        </button>
      </header>

      {/* Folder Content */}
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-24">
        <h1 className="font-display px-1 pt-1 text-[34px] font-bold leading-tight tracking-tight text-neutral-900">
          List
        </h1>

        {/* iOS Search Field */}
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

        {/* Notes List Card */}
        <section className="mt-5 overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          {filteredNotes.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-neutral-500">
              {searchQuery ? 'No matching notes in List.' : 'No notes in List yet.'}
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
                      onClick={() => setSelectedNoteId(note.id)}
                      className="flex w-full min-h-[64px] flex-col justify-center px-4 py-3 text-left transition-colors active:bg-neutral-100 hover:bg-neutral-50/80"
                    >
                      <span className="truncate text-[16px] font-semibold text-neutral-900">
                        {note.title || 'New Note'}
                      </span>
                      <div className="mt-0.5 flex items-center gap-2 text-[14px] text-neutral-500">
                        <span className="shrink-0 tabular-nums text-neutral-600">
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

      {/* Bottom iOS Notes Toolbar */}
      <footer className="fixed bottom-0 left-0 right-0 z-30 border-t border-neutral-200/80 bg-[#F2F2F7]/90 backdrop-blur-md safe-pb">
        <div className="mx-auto flex h-12 max-w-3xl items-center justify-between px-4">
          <div className="w-11" />
          <span className="text-xs font-normal text-neutral-600 tabular-nums">
            {filteredNotes.length} {filteredNotes.length === 1 ? 'Note' : 'Notes'}
          </span>
          <button
            type="button"
            onClick={() => {
              const newId = onCreateNormalNote();
              setSelectedNoteId(newId);
            }}
            aria-label="New note"
            className="flex min-h-[44px] min-w-[44px] items-center justify-end text-[#D99B00] active:opacity-60 transition-opacity"
          >
            <SquarePen className="h-5 w-5" />
          </button>
        </div>
      </footer>
    </div>
  );
};
