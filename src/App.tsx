import {Smartphone} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {AdminNotesView} from './components/AdminNotesView';
import {CalculatorView} from './components/CalculatorView';
import {HomeScreen} from './components/HomeScreen';
import {LockScreenView} from './components/LockScreenView';
import {OfflineIndicator} from './components/OfflineIndicator';
import {SearchView} from './components/SearchView';
import {UserNotesView} from './components/UserNotesView';
import {DEFAULT_SCREENSHOT_PATH} from './data/defaultNotes';
import type {HomeHotspot} from './data/hotspots';
import type {
  AppMode,
  CalculatorSettings,
  HotspotCalibration,
  LockScreenSettings,
  NoteItem,
  ResolvedNoteView,
  SearchLogItem,
  SearchSettings,
} from './types';
import {resolveNoteForUserMode} from './utils/listEngine';
import {
  loadCalibration,
  loadCalculatorSettings,
  loadFolderTitle,
  loadHomeScreenshot,
  loadHotspots,
  loadLockScreenSettings,
  loadNotes,
  loadSearchLog,
  loadSearchSettings,
  loadTimestampHeaderText,
  resetHomeScreenshot,
  saveCalibration,
  saveCalculatorSettings,
  saveFolderTitle,
  saveHomeScreenshot,
  saveHotspots,
  saveLockScreenSettings,
  saveNotes,
  saveSearchLog,
  saveSearchSettings,
  saveTimestampHeaderText,
} from './utils/storage';

export default function App() {
  const [mode, setMode] = useState<AppMode>('home');
  const [exitingMode, setExitingMode] = useState<
    'lock-screen' | 'user' | 'calculator' | 'search' | null
  >(null);
  const [homeFadingOut, setHomeFadingOut] = useState(false);
  const [skipEnterForApp, setSkipEnterForApp] = useState(false);
  const [viewKey, setViewKey] = useState(0);
  const exitTimerRef = useRef<number | null>(null);
  const homeFadeTimerRef = useRef<number | null>(null);
  const [notes, setNotes] = useState<NoteItem[]>(() => loadNotes());
  const [folderTitle, setFolderTitle] = useState<string>(() => loadFolderTitle());
  const [timestampHeaderText, setTimestampHeaderText] = useState<string>(() =>
    loadTimestampHeaderText(),
  );
  const [calculatorSettings, setCalculatorSettings] =
    useState<CalculatorSettings>(() => loadCalculatorSettings());
  const [lockScreenSettings, setLockScreenSettings] =
    useState<LockScreenSettings>(() => loadLockScreenSettings());
  const [searchSettings, setSearchSettings] = useState<SearchSettings>(() =>
    loadSearchSettings(),
  );
  const [searchLog, setSearchLog] = useState<SearchLogItem[]>(() =>
    loadSearchLog(),
  );
  const [activeSecretNumber, setActiveSecretNumber] = useState<number | null>(null);
  const [screenshotUrl, setScreenshotUrl] = useState<string>(
    DEFAULT_SCREENSHOT_PATH,
  );
  const [calibration, setCalibration] = useState<HotspotCalibration>(() =>
    loadCalibration(),
  );
  const [hotspots, setHotspots] = useState<HomeHotspot[]>(() => loadHotspots());
  const [userResolvedNotes, setUserResolvedNotes] = useState<
    ResolvedNoteView[]
  >([]);

  // Update status bar styling across all pages
  useEffect(() => {
    let bg = '#F2F2F7';
    if (mode === 'home') bg = '#072462';
    else if (mode === 'calculator') bg = '#000000';
    else if (mode === 'search') bg = '#ffffff';
    else if (mode === 'lock-screen') {
      bg =
        lockScreenSettings.wallpaperPreset === 'ocean'
          ? '#0a2a5e'
          : lockScreenSettings.wallpaperPreset === 'midnight'
            ? '#090b10'
            : '#020818';
    }

    document.body.style.backgroundColor = bg;
    document.documentElement.style.backgroundColor = bg;

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', bg);
    }
    const statusBarMeta = document.querySelector(
      'meta[name="apple-mobile-web-app-status-bar-style"]',
    );
    if (statusBarMeta) {
      statusBarMeta.setAttribute('content', 'black-translucent');
    }
  }, [lockScreenSettings.wallpaperPreset, mode]);

  useEffect(() => {
    let active = true;
    loadHomeScreenshot().then((url) => {
      if (active) setScreenshotUrl(url);
    });
    return () => {
      active = false;
    };
  }, []);

  // Enforce portrait orientation and disallow rotation
  useEffect(() => {
    const lockPortrait = () => {
      try {
        if (screen.orientation && typeof screen.orientation.lock === 'function') {
          screen.orientation.lock('portrait').catch(() => {});
        }
      } catch {
        // Safe to ignore in unsupported environments
      }
    };

    lockPortrait();
    window.addEventListener('orientationchange', lockPortrait);
    return () => {
      window.removeEventListener('orientationchange', lockPortrait);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
      if (homeFadeTimerRef.current !== null) {
        window.clearTimeout(homeFadeTimerRef.current);
      }
    };
  }, []);

  const transitionToMode = (nextMode: AppMode) => {
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    if (homeFadeTimerRef.current !== null) {
      window.clearTimeout(homeFadeTimerRef.current);
      homeFadeTimerRef.current = null;
    }

    if (mode === 'lock-screen' && nextMode === 'home') {
      setHomeFadingOut(false);
      setExitingMode('lock-screen');
      setMode('home');
      exitTimerRef.current = window.setTimeout(() => {
        setExitingMode(null);
        exitTimerRef.current = null;
      }, 680);
      return;
    }

    if (
      (mode === 'user' || mode === 'calculator' || mode === 'search') &&
      nextMode === 'home'
    ) {
      const prevMode = mode;
      setHomeFadingOut(false);
      setExitingMode(prevMode);
      setMode('home');
      exitTimerRef.current = window.setTimeout(() => {
        setExitingMode(null);
        exitTimerRef.current = null;
      }, 260);
      return;
    }

    setExitingMode(null);
    const fromHomeToApp =
      mode === 'home' &&
      (nextMode === 'calculator' || nextMode === 'user' || nextMode === 'search');

    if (fromHomeToApp) {
      setSkipEnterForApp(true);
      setHomeFadingOut(true);
      homeFadeTimerRef.current = window.setTimeout(() => {
        setHomeFadingOut(false);
        homeFadeTimerRef.current = null;
      }, 280);
    } else {
      setSkipEnterForApp(false);
      setHomeFadingOut(false);
    }

    if (
      nextMode === 'user' ||
      nextMode === 'calculator' ||
      nextMode === 'lock-screen' ||
      nextMode === 'search'
    ) {
      setViewKey((k) => k + 1);
    }
    setMode(nextMode);
  };

  const persistNotes = (next: NoteItem[]) => {
    setNotes(next);
    saveNotes(next);
  };

  const handleUpdateFolderTitle = (title: string) => {
    const sanitized = title.trim() || 'List';
    setFolderTitle(sanitized);
    saveFolderTitle(sanitized);
  };

  const handleEnterUser = (secretNumber: number | null) => {
    setActiveSecretNumber(secretNumber);
    const resolved = notes.map((note) =>
      resolveNoteForUserMode(note, secretNumber),
    );
    setUserResolvedNotes(resolved);
    transitionToMode('user');
  };

  const handleEnterCalculator = (secretNumber: number | null) => {
    setActiveSecretNumber(secretNumber);
    transitionToMode('calculator');
  };

  const handleEnterLockScreen = (secretNumber: number | null) => {
    setActiveSecretNumber(secretNumber);
    transitionToMode('lock-screen');
  };

  const handleEnterSearch = (secretNumber: number | null) => {
    setActiveSecretNumber(secretNumber);
    transitionToMode('search');
  };

  const handleUpdateCalculatorSettings = (settings: CalculatorSettings) => {
    setCalculatorSettings(settings);
    saveCalculatorSettings(settings);
  };

  const handleUpdateLockScreenSettings = (settings: LockScreenSettings) => {
    setLockScreenSettings(settings);
    saveLockScreenSettings(settings);
  };

  const handleUpdateSearchSettings = (patch: Partial<SearchSettings>) => {
    setSearchSettings((prev) => {
      const next = {...prev, ...patch};
      saveSearchSettings(next);
      return next;
    });
  };

  const handleAddSearchLog = (item: SearchLogItem) => {
    setSearchLog((prev) => {
      const next = [item, ...prev].slice(0, 30);
      saveSearchLog(next);
      return next;
    });
  };

  const handleClearSearchLog = () => {
    setSearchLog([]);
    saveSearchLog([]);
  };

  const handleRecordPasscode = (code: string) => {
    const updated = {...lockScreenSettings, recordedCode: code};
    setLockScreenSettings(updated);
    saveLockScreenSettings(updated);
  };

  const handleCreateNote = (): string => {
    const id = `note-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const newNote: NoteItem = {
      id,
      title: '',
      content: '',
      updatedAt: Date.now(),
    };
    const next = [newNote, ...notes];
    persistNotes(next);
    setUserResolvedNotes((prev) => [
      resolveNoteForUserMode(newNote, activeSecretNumber),
      ...prev,
    ]);
    return id;
  };

  const handleUpdateNote = (updated: NoteItem) => {
    const next = notes.map((n) => (n.id === updated.id ? updated : n));
    persistNotes(next);
    setUserResolvedNotes((prev) =>
      prev.map((item) =>
        item.note.id === updated.id
          ? resolveNoteForUserMode(updated, activeSecretNumber)
          : item,
      ),
    );
  };

  const handleDeleteNote = (id: string) => {
    const next = notes.filter((n) => n.id !== id);
    persistNotes(next);
    setUserResolvedNotes((prev) => prev.filter((item) => item.note.id !== id));
  };

  const handleUploadScreenshot = async (dataUrl: string) => {
    await saveHomeScreenshot(dataUrl);
    setScreenshotUrl(dataUrl);
  };

  const handleResetScreenshot = async () => {
    const defaultUrl = await resetHomeScreenshot();
    setScreenshotUrl(defaultUrl);
  };

  const handleUpdateCalibration = (cal: HotspotCalibration) => {
    setCalibration(cal);
    saveCalibration(cal);
  };

  const handleUpdateHotspots = (next: HomeHotspot[]) => {
    setHotspots(next);
    saveHotspots(next);
  };

  const handleUpdateTimestampHeaderText = (text: string) => {
    setTimestampHeaderText(text);
    saveTimestampHeaderText(text);
  };

  const showHome = mode !== 'admin';
  const showUser = mode === 'user' || exitingMode === 'user';
  const showCalculator = mode === 'calculator' || exitingMode === 'calculator';
  const showLockScreen = mode === 'lock-screen' || exitingMode === 'lock-screen';
  const showSearch = mode === 'search' || exitingMode === 'search';

  return (
    <>
      {showHome && (
        <HomeScreen
          screenshotUrl={screenshotUrl}
          calibration={calibration}
          hotspots={hotspots}
          isBackground={mode !== 'home'}
          isFadingOut={homeFadingOut}
          onEnterAdmin={() => transitionToMode('admin')}
          onEnterUser={handleEnterUser}
          onEnterCalculator={handleEnterCalculator}
          onEnterLockScreen={handleEnterLockScreen}
          onEnterSearch={handleEnterSearch}
        />
      )}

      {showUser && (
        <UserNotesView
          key={`user-${viewKey}`}
          folderTitle={folderTitle}
          onUpdateFolderTitle={handleUpdateFolderTitle}
          timestampHeaderText={timestampHeaderText}
          onUpdateTimestampHeaderText={handleUpdateTimestampHeaderText}
          resolvedNotes={userResolvedNotes}
          isExiting={exitingMode === 'user'}
          skipEnterAnimation={skipEnterForApp}
          onBackToHome={() => transitionToMode('home')}
          onUpdateNote={handleUpdateNote}
          onCreateNormalNote={handleCreateNote}
        />
      )}

      {showCalculator && (
        <CalculatorView
          key={`calc-${viewKey}`}
          secretNumber={activeSecretNumber}
          settings={calculatorSettings}
          onUpdateSettings={handleUpdateCalculatorSettings}
          isExiting={exitingMode === 'calculator'}
          skipEnterAnimation={skipEnterForApp}
          onBackToHome={() => transitionToMode('home')}
        />
      )}

      {showLockScreen && (
        <LockScreenView
          key={`lock-${viewKey}`}
          secretNumber={activeSecretNumber}
          settings={lockScreenSettings}
          onRecordPasscode={handleRecordPasscode}
          isExiting={exitingMode === 'lock-screen'}
          onUnlockToMain={() => transitionToMode('home')}
          onEnterAdmin={() => transitionToMode('admin')}
        />
      )}

      {showSearch && (
        <SearchView
          key={`search-${viewKey}`}
          settings={searchSettings}
          onUpdateSettings={handleUpdateSearchSettings}
          searchLog={searchLog}
          onAddLog={handleAddSearchLog}
          onClearLog={handleClearSearchLog}
          isExiting={exitingMode === 'search'}
          skipEnterAnimation={skipEnterForApp}
          onBackToHome={() => transitionToMode('home')}
        />
      )}

      {mode === 'admin' && (
        <AdminNotesView
          notes={notes}
          folderTitle={folderTitle}
          onUpdateFolderTitle={handleUpdateFolderTitle}
          timestampHeaderText={timestampHeaderText}
          onUpdateTimestampHeaderText={handleUpdateTimestampHeaderText}
          calculatorSettings={calculatorSettings}
          onUpdateCalculatorSettings={handleUpdateCalculatorSettings}
          lockScreenSettings={lockScreenSettings}
          onUpdateLockScreenSettings={handleUpdateLockScreenSettings}
          searchSettings={searchSettings}
          onUpdateSearchSettings={handleUpdateSearchSettings}
          searchLog={searchLog}
          onClearSearchLog={handleClearSearchLog}
          onEnterMode={(targetMode) => transitionToMode(targetMode)}
          screenshotUrl={screenshotUrl}
          calibration={calibration}
          hotspots={hotspots}
          onUpdateHotspots={handleUpdateHotspots}
          onBackToHome={() => transitionToMode('home')}
          onCreateNote={handleCreateNote}
          onUpdateNote={handleUpdateNote}
          onDeleteNote={handleDeleteNote}
          onUploadScreenshot={handleUploadScreenshot}
          onResetScreenshot={handleResetScreenshot}
          onUpdateCalibration={handleUpdateCalibration}
        />
      )}

      <OfflineIndicator />

      {/* Mobile Landscape Orientation Blocker */}
      <div
        className="hidden [@media(orientation:landscape)_and_(max-height:550px)_and_(hover:none)]:flex fixed inset-0 z-[9999] flex-col items-center justify-center bg-slate-950/95 p-6 text-center text-white backdrop-blur-md select-none"
        role="alert"
        aria-live="assertive"
      >
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/20 text-blue-400 ring-1 ring-blue-500/40 animate-pulse">
          <Smartphone className="h-8 w-8 stroke-[1.8]" />
        </div>
        <h2 className="mt-4 font-display text-lg font-semibold tracking-tight">Portrait Mode Only</h2>
        <p className="mt-1 text-sm text-neutral-300 max-w-xs leading-relaxed">
          Screen rotation is disabled for this app. Please hold your device vertically to continue.
        </p>
      </div>

    </>
  );
}
