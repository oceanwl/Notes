import {useEffect, useState} from 'react';
import {AdminNotesView} from './components/AdminNotesView';
import {CalculatorView} from './components/CalculatorView';
import {HomeScreen} from './components/HomeScreen';
import {LockScreenView} from './components/LockScreenView';
import {OfflineIndicator} from './components/OfflineIndicator';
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
  loadTimestampHeaderText,
  resetHomeScreenshot,
  saveCalibration,
  saveCalculatorSettings,
  saveFolderTitle,
  saveHomeScreenshot,
  saveHotspots,
  saveLockScreenSettings,
  saveNotes,
  saveTimestampHeaderText,
} from './utils/storage';

export default function App() {
  const [mode, setMode] = useState<AppMode>('home');
  const [notes, setNotes] = useState<NoteItem[]>(() => loadNotes());
  const [folderTitle, setFolderTitle] = useState<string>(() => loadFolderTitle());
  const [timestampHeaderText, setTimestampHeaderText] = useState<string>(() =>
    loadTimestampHeaderText(),
  );
  const [calculatorSettings, setCalculatorSettings] =
    useState<CalculatorSettings>(() => loadCalculatorSettings());
  const [lockScreenSettings, setLockScreenSettings] =
    useState<LockScreenSettings>(() => loadLockScreenSettings());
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
    setMode('user');
  };

  const handleEnterCalculator = (secretNumber: number | null) => {
    setActiveSecretNumber(secretNumber);
    setMode('calculator');
  };

  const handleEnterLockScreen = (secretNumber: number | null) => {
    setActiveSecretNumber(secretNumber);
    setMode('lock-screen');
  };

  const handleUpdateCalculatorSettings = (settings: CalculatorSettings) => {
    setCalculatorSettings(settings);
    saveCalculatorSettings(settings);
  };

  const handleUpdateLockScreenSettings = (settings: LockScreenSettings) => {
    setLockScreenSettings(settings);
    saveLockScreenSettings(settings);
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

  return (
    <>
      {mode === 'home' && (
        <HomeScreen
          screenshotUrl={screenshotUrl}
          calibration={calibration}
          hotspots={hotspots}
          onEnterAdmin={() => setMode('admin')}
          onEnterUser={handleEnterUser}
          onEnterCalculator={handleEnterCalculator}
          onEnterLockScreen={handleEnterLockScreen}
        />
      )}

      {mode === 'user' && (
        <UserNotesView
          folderTitle={folderTitle}
          onUpdateFolderTitle={handleUpdateFolderTitle}
          timestampHeaderText={timestampHeaderText}
          onUpdateTimestampHeaderText={handleUpdateTimestampHeaderText}
          resolvedNotes={userResolvedNotes}
          onBackToHome={() => setMode('home')}
          onUpdateNote={handleUpdateNote}
          onCreateNormalNote={handleCreateNote}
        />
      )}

      {mode === 'calculator' && (
        <CalculatorView
          secretNumber={activeSecretNumber}
          settings={calculatorSettings}
          onUpdateSettings={handleUpdateCalculatorSettings}
          onBackToHome={() => setMode('home')}
        />
      )}

      {mode === 'lock-screen' && (
        <LockScreenView
          secretNumber={activeSecretNumber}
          settings={lockScreenSettings}
          onRecordPasscode={handleRecordPasscode}
          onUnlockToMain={() => setMode('home')}
          onEnterAdmin={() => setMode('admin')}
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
          onEnterMode={(targetMode) => setMode(targetMode)}
          screenshotUrl={screenshotUrl}
          calibration={calibration}
          hotspots={hotspots}
          onUpdateHotspots={handleUpdateHotspots}
          onBackToHome={() => setMode('home')}
          onCreateNote={handleCreateNote}
          onUpdateNote={handleUpdateNote}
          onDeleteNote={handleDeleteNote}
          onUploadScreenshot={handleUploadScreenshot}
          onResetScreenshot={handleResetScreenshot}
          onUpdateCalibration={handleUpdateCalibration}
        />
      )}

      <OfflineIndicator />

    </>
  );
}
