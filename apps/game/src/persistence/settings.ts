import type { Quality } from '@caramelo/shared';
import type { StoragePort } from './prototypeSave';

const KEY = 'caramelo.settings.v1';
export interface GameSettings { quality: Quality; volume: number }
export const DEFAULT_SETTINGS: Readonly<GameSettings> = Object.freeze({quality:'medium', volume:.35});
export function coerceSettings(value: unknown): GameSettings {
  const v = value && typeof value === 'object' ? value as Partial<GameSettings> : {};
  return {
    quality: v.quality === 'low' || v.quality === 'medium' || v.quality === 'high' ? v.quality : DEFAULT_SETTINGS.quality,
    volume: typeof v.volume === 'number' && Number.isFinite(v.volume) ? Math.max(0, Math.min(1, v.volume)) : DEFAULT_SETTINGS.volume,
  };
}
function storage(): StoragePort | undefined { try { return globalThis.localStorage; } catch { return undefined; } }
export function readSettings(store: StoragePort | undefined = storage()): GameSettings {
  try { return coerceSettings(JSON.parse(store?.getItem(KEY) ?? '{}')); } catch { return {...DEFAULT_SETTINGS}; }
}
export function writeSettings(value: GameSettings, store: StoragePort | undefined = storage()): boolean {
  try { if (!store) return false; store.setItem(KEY, JSON.stringify(coerceSettings(value))); return true; } catch { return false; }
}
