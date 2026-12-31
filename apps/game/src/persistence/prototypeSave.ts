import type { ItemInventorySnapshot } from '../gameplay/inventory';
import type { Vec3 } from '@caramelo/shared';
import { verticalSliceMissions, type MissionDefinition, type MissionSnapshot } from '../gameplay/missions';

const KEY = 'caramelo.prototype.save.v1';
export interface PrototypeSave {
  version: 1;
  mission: MissionSnapshot;
  position: Vec3;
  scarf: boolean;
  reputation?: Record<string,number>;
  inventory?: ItemInventorySnapshot;
}
export interface StoragePort {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
function browserStorage(): StoragePort | undefined {
  try { return globalThis.localStorage; } catch { return undefined; }
}
function isPosition(value: unknown): value is Vec3 {
  return Array.isArray(value) && value.length === 3 &&
    value.every(v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 1000);
}
/** Reject malformed, out-of-order and cross-version checkpoints rather than teleport on bad data. */
export function decodeSave(raw: string | null, missions: readonly MissionDefinition[] = verticalSliceMissions): PrototypeSave | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as Partial<PrototypeSave> | null;
    if (!s || s.version !== 1 || !s.mission || s.mission.version !== 1 ||
        !Array.isArray(s.mission.completedMissions) || !isPosition(s.position) || typeof s.scarf !== 'boolean') return null;
    const ids = s.mission.completedMissions;
    if (ids.length > missions.length || ids.some((id,i) => typeof id !== 'string' || id !== missions[i].id)) return null;
    const expected = ids.length ? missions[ids.length-1].checkpointId : null;
    if (s.mission.checkpointId !== expected) return null;
    if (s.scarf !== ids.includes('ch02.meet')) return null;

    const reputation=s.reputation;
    if(reputation!==undefined&&(!reputation||typeof reputation!=='object'||Array.isArray(reputation)||
        Object.keys(reputation).length>64||Object.entries(reputation).some(([id,score])=>!/^[-a-zA-Z0-9_.]+$/.test(id)||!Number.isInteger(score)||score < -100||score > 100)))return null;
    const inventory=s.inventory;
    if(inventory!==undefined&&(!inventory||inventory.version!==1||!Array.isArray(inventory.items)||inventory.items.length>32||
      inventory.items.some(item=>!item||typeof item.id!=='string'||!['world','carried','consumed'].includes(item.state)||!isPosition(item.position)||typeof item.stolen!=='boolean')))return null;
    return {version: 1, mission: {version: 1, completedMissions: [...ids], checkpointId: expected}, position: [...s.position], scarf: s.scarf,...(reputation?{reputation:{...reputation}}:{}),...(inventory?{inventory}:{})};
  } catch { return null; }
}
export function readSave(storage: StoragePort | undefined = browserStorage(), missions?: readonly MissionDefinition[]): PrototypeSave | null {
  try { return decodeSave(storage?.getItem(KEY) ?? null, missions); } catch { return null; }
}
export function writeSave(save: PrototypeSave, storage: StoragePort | undefined = browserStorage()): boolean {
  try { if (!storage) return false; storage.setItem(KEY, JSON.stringify(save)); return true; } catch { return false; }
}
export function clearSave(storage: StoragePort | undefined = browserStorage()): boolean {
  try { if (!storage) return false; storage.removeItem(KEY); return true; } catch { return false; }
}
