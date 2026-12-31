import { AchievementId, GameOptions, SaveData } from '../types/game';

const STORAGE_KEY = 'patitas_felices_save_v1';

export const DEFAULT_OPTIONS: GameOptions = {
  volume: 0.72,
  muted: false,
  vhsGrain: 0.55,
  lowResMode: false,
  showSubtitles: true,
};

export const DEFAULT_SAVE: SaveData = {
  unlockedNight: 1,
  currentNight: 1,
  extraNightUnlocked: false,
  completedGame: false,
  achievements: [],
  options: DEFAULT_OPTIONS,
};

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE, options: { ...DEFAULT_OPTIONS } };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      unlockedNight: Math.min(5, Math.max(1, Number(parsed.unlockedNight) || 1)),
      currentNight: Math.min(5, Math.max(1, Number(parsed.currentNight) || 1)),
      extraNightUnlocked: Boolean(parsed.extraNightUnlocked),
      completedGame: Boolean(parsed.completedGame),
      achievements: Array.isArray(parsed.achievements)
        ? (parsed.achievements.filter((a) => typeof a === 'string') as AchievementId[])
        : [],
      options: {
        ...DEFAULT_OPTIONS,
        ...(parsed.options ?? {}),
      },
    };
  } catch {
    return { ...DEFAULT_SAVE, options: { ...DEFAULT_OPTIONS } };
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignorar errores de almacenamiento privado
  }
}

export function unlockAchievement(
  save: SaveData,
  id: AchievementId
): { next: SaveData; unlockedNow: boolean } {
  if (save.achievements.includes(id)) {
    return { next: save, unlockedNow: false };
  }
  const next: SaveData = {
    ...save,
    achievements: [...save.achievements, id],
  };
  persistSaveData(next);
  return { next, unlockedNow: true };
}
