import type { Vec3 } from '@caramelo/shared';
import authored from '../../../../content/cinematics/slice.json';
import { validateCinematic } from './validation';
import type { CameraTransition, CinematicDefinition } from './types';

const record = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const vector = (v: unknown): Vec3 => {
  if (!Array.isArray(v) || v.length !== 3 || !v.every(n => typeof n === 'number' && Number.isFinite(n))) throw new Error('Invalid authored camera vector');
  return [v[0], v[1], v[2]];
};

export function parseCinematics(raw: unknown): readonly CinematicDefinition[] {
  if (!record(raw) || raw.version !== 1 || !Array.isArray(raw.scenes)) throw new Error('Invalid cinematic catalog');
  const ids = new Set<string>();
  return raw.scenes.map(scene => {
    if (!record(scene) || typeof scene.id !== 'string' || typeof scene.duration !== 'number' || !Array.isArray(scene.shots)) throw new Error('Invalid cinematic definition');
    if (ids.has(scene.id)) throw new Error(`Duplicate cinematic: ${scene.id}`);
    const definition: CinematicDefinition = {
      id: scene.id,
      duration: scene.duration,
      shots: scene.shots.map((shot: unknown) => {
        if (!record(shot) || typeof shot.time !== 'number') throw new Error('Invalid authored shot');
        if (shot.caption !== undefined && typeof shot.caption !== 'string') throw new Error('Invalid authored caption');
        if (shot.cue !== undefined && typeof shot.cue !== 'string') throw new Error('Invalid authored cue');
        return {time:shot.time,position:vector(shot.position),target:vector(shot.target),
          ...(shot.caption !== undefined ? {caption: shot.caption as string} : {}),
          ...(shot.cue !== undefined ? {cue:shot.cue as string} : {}),
          ...(shot.transition !== undefined ? {transition: shot.transition as CameraTransition} : {})
        };
      })
    };
    validateCinematic(definition);
    ids.add(definition.id);
    return definition;
  });
}

export const cinematicCatalog = parseCinematics(authored);

/** Local +Z faces forward and +Y is up; produce world-space camera positions/targets.
 * Angles derive from a local horizontal forward vector, with a fixed default for overlap. */
export function placeCinematic(definition: CinematicDefinition, origin: Vec3, forward: Vec3 = [0, 0, 1]): CinematicDefinition {
  const length = Math.hypot(forward[0], forward[2]);
  const fx = length > 1e-6 ? forward[0] / length : 0;
  const fz = length > 1e-6 ? forward[2] / length : 1;
  const place = (p: Vec3): Vec3 => [
    origin[0] + p[0] * fz + p[2] * fx,
    origin[1] + p[1],
    origin[2] - p[0] * fx + p[2] * fz,
  ];
  return {...definition, shots: definition.shots.map(shot => ({...shot, position: place(shot.position), target: place(shot.target)}))};
}

function template(id: string): CinematicDefinition {
  const result = cinematicCatalog.find(scene => scene.id === id);
  if (!result) throw new Error(`Unknown cinematic: ${id}`);
  return result;
}
/** Positions supplied by composition root (ground-level player and Miguel anchor). */
export function meetMiguel(player: Vec3, miguel: Vec3): CinematicDefinition {
  const origin: Vec3 = [(player[0] + miguel[0]) / 2, Math.min(player[1], miguel[1]), (player[2] + miguel[2]) / 2];
  const forward: Vec3 = [miguel[0] - player[0], 0, miguel[2] - player[2]];
  return placeCinematic(template('cin.meet'), origin, forward);
}

export function openingScene(origin: Vec3, forward: Vec3 = [0,0,1]): CinematicDefinition {
  return placeCinematic(template('cin.opening'), origin, forward);
}
