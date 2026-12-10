import {useEffect, useState} from 'react';
import {AdminNotesView} from './components/AdminNotesView';
import {HomeScreen} from './components/HomeScreen';
import {OfflineIndicator} from './components/OfflineIndicator';
import {UserNotesView} from './components/UserNotesView';
import {DEFAULT_SCREENSHOT_PATH} from './data/defaultNotes';
import type {
  AppMode,
  HotspotCalibration,
  NoteItem,
  ResolvedNoteView,
} from './types';
import {resolveNoteForUserMode} from './utils/listEngine';
import {
  loadCalibration,
  loadHomeScreenshot,
  loadNotes,
  resetHomeScreenshot,
  saveCalibration,
  saveHomeScreenshot,
  saveNotes,
} from './utils/storage';

export default function App() {
  const [mode, setMode] = useState<AppMode>('home');
  const [notes, setNotes] = useState<NoteItem[]>(() => loadNotes());
  const [screenshotUrl, setScreenshotUrl] = useState<string>(
    DEFAULT_SCREENSHOT_PATH,
  );
  const [calibration, setCalibration] = useState<HotspotCalibration>(() =>
    loadCalibration(),
  );
  const [userResolvedNotes, setUserResolvedNotes] = useState<
    ResolvedNoteView[]
  >([]);

  useEffect(() => {
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute(
        'content',
        mode === 'home' ? '#020817' : '#F2F2F7',
      );
    }
  }, [mode]);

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

  const handleEnterUser = (secretNumber: number | null) => {
    const resolved = notes.map((note) =>
      resolveNoteForUserMode(note, secretNumber),
    );
    setUserResolvedNotes(resolved);
    setMode('user');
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
      resolveNoteForUserMode(newNote, null),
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
          ? resolveNoteForUserMode(updated, null)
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

  return (
    <>
      {mode === 'home' && (
        <HomeScreen
          screenshotUrl={screenshotUrl}
          calibration={calibration}
          onEnterAdmin={() => setMode('admin')}
          onEnterUser={handleEnterUser}
        />
      )}

      {mode === 'user' && (
        <UserNotesView
          resolvedNotes={userResolvedNotes}
          onBackToHome={() => setMode('home')}
          onUpdateNormalNote={handleUpdateNote}
          onCreateNormalNote={handleCreateNote}
        />
      )}

      {mode === 'admin' && (
        <AdminNotesView
          notes={notes}
          screenshotUrl={screenshotUrl}
          calibration={calibration}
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
