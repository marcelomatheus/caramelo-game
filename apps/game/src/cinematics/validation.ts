import type { Vec3 } from '@caramelo/shared';
import type { CinematicDefinition } from './types';

function isVec3(value: unknown): value is Vec3 {
  return Array.isArray(value) && value.length === 3 && value.every(component => typeof component === 'number' && Number.isFinite(component));
}

export function validateCinematic(definition: CinematicDefinition): void {
  if (typeof definition.id !== 'string' || !definition.id.trim()) throw new Error('Cinematic ID missing');
  if (!Number.isFinite(definition.duration) || definition.duration <= 0) throw new Error('Invalid cinematic duration');
  if (!Array.isArray(definition.shots) || !definition.shots.length) throw new Error('Cinematic needs at least one shot');
  let previous = -1;
  for (let i = 0; i < definition.shots.length; i++) {
    const shot = definition.shots[i];
    if (!Number.isFinite(shot.time) || (i === 0 && shot.time !== 0) || shot.time <= previous || shot.time < 0 || shot.time >= definition.duration) {
      throw new Error(`Unordered/out-of-range cinematic keyframe: ${i}`);
    }
    if (!isVec3(shot.position) || !isVec3(shot.target)) throw new Error(`Invalid camera vector: ${i}`);
    if (shot.position.every((v: number, j: number) => v === shot.target[j])) throw new Error(`Camera and target must differ: ${i}`);
    if (shot.caption !== undefined && typeof shot.caption !== 'string') throw new Error(`Invalid caption: ${i}`);
    if (shot.cue !== undefined && (typeof shot.cue !== 'string' || !shot.cue.trim())) throw new Error(`Invalid cue: ${i}`);
    if (shot.transition !== undefined && !['linear', 'ease', 'cut'].includes(shot.transition)) throw new Error(`Invalid transition: ${i}`);
    previous = shot.time;
  }
}
