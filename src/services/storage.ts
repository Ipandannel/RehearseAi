import * as FileSystem from 'expo-file-system/legacy';
import { CalibrationProfile, SavedScript } from '../models/CalibrationProfile';

interface PersistedAppState {
  lastDraftText: string;
  savedScripts: SavedScript[];
  calibration: CalibrationProfile | null;
}

const APP_DIR = `${FileSystem.documentDirectory ?? ''}rehearseai`;
const APP_STATE_PATH = `${APP_DIR}/app-state.json`;

const EMPTY_STATE: PersistedAppState = {
  lastDraftText: '',
  savedScripts: [],
  calibration: null,
};

async function ensureAppDir() {
  const info = await FileSystem.getInfoAsync(APP_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(APP_DIR, { intermediates: true });
  }
}

async function readAppState(): Promise<PersistedAppState> {
  if (!FileSystem.documentDirectory) {
    return EMPTY_STATE;
  }

  await ensureAppDir();
  const info = await FileSystem.getInfoAsync(APP_STATE_PATH);
  if (!info.exists) {
    return EMPTY_STATE;
  }

  try {
    const raw = await FileSystem.readAsStringAsync(APP_STATE_PATH);
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    return {
      lastDraftText: parsed.lastDraftText ?? '',
      savedScripts: parsed.savedScripts ?? [],
      calibration: parsed.calibration ?? null,
    };
  } catch {
    return EMPTY_STATE;
  }
}

async function writeAppState(state: PersistedAppState) {
  if (!FileSystem.documentDirectory) {
    return;
  }

  await ensureAppDir();
  await FileSystem.writeAsStringAsync(
    APP_STATE_PATH,
    JSON.stringify(state, null, 2)
  );
}

function summariseScript(text: string): string {
  const firstLine = text
    .split('\n')
    .map((line) => line.trim())
    .find(Boolean);

  if (!firstLine) return 'Untitled script';
  return firstLine.length > 48 ? `${firstLine.slice(0, 48)}...` : firstLine;
}

export async function getPersistedAppState(): Promise<PersistedAppState> {
  return readAppState();
}

export async function saveLastDraftText(text: string) {
  const state = await readAppState();
  await writeAppState({
    ...state,
    lastDraftText: text,
  });
}

export async function saveScriptToLibrary(text: string) {
  const trimmed = text.trim();
  if (!trimmed) return;

  const state = await readAppState();
  const now = new Date().toISOString();
  const existing = state.savedScripts.find((item) => item.text.trim() === trimmed);

  const nextScripts = existing
    ? state.savedScripts.map((item) =>
        item.id === existing.id
          ? {
              ...item,
              title: summariseScript(trimmed),
              text: trimmed,
              savedAt: now,
            }
          : item
      )
    : [
        {
          id: `${Date.now()}`,
          title: summariseScript(trimmed),
          text: trimmed,
          savedAt: now,
        },
        ...state.savedScripts,
      ];

  await writeAppState({
    ...state,
    lastDraftText: trimmed,
    savedScripts: nextScripts
      .sort((a, b) => b.savedAt.localeCompare(a.savedAt))
      .slice(0, 8),
  });
}

export async function loadCalibrationProfile(): Promise<CalibrationProfile | null> {
  const state = await readAppState();
  return state.calibration;
}

export async function saveCalibrationProfile(profile: CalibrationProfile) {
  const state = await readAppState();
  await writeAppState({
    ...state,
    calibration: profile,
  });
}
