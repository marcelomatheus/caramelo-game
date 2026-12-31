import type { Vec3 } from '@caramelo/shared';
import type { CinematicAdapter, CinematicDefinition } from './types';
import { validateCinematic } from './validation';

const mix = (one: Vec3, two: Vec3, t: number): Vec3 => [
  one[0] + (two[0] - one[0]) * t,
  one[1] + (two[1] - one[1]) * t,
  one[2] + (two[2] - one[2]) * t,
];

/** Deterministic timeline (seconds) independent of PlayCanvas and gameplay's fixed clock. */
export class CinematicPlayer {
  private definition?: CinematicDefinition;
  private time = 0;
  private shotIndex = -1;
  private suspended = false;

  constructor(private readonly adapter: CinematicAdapter) {}

  get active(): boolean { return this.definition !== undefined; }
  get elapsed(): number { return this.time; }
  get duration(): number { return this.definition?.duration ?? 0; }
  get paused(): boolean { return this.suspended; }
  set paused(paused: boolean) { this.suspended = paused; }

  /** Repeated play while active is ignored, preventing duplicate finish events. */
  play(definition: CinematicDefinition): void {
    if (this.active) return;
    validateCinematic(definition);
    // Snapshot data so mutating authored arrays during playback does not corrupt timeline.
    this.definition = {
      ...definition,
      shots: definition.shots.map(shot => ({
        ...shot,
        position: [...shot.position] as Vec3,
        target: [...shot.target] as Vec3,
      })),
    };
    this.time = 0;
    this.shotIndex = -1;
    this.suspended = false;
    try {
      this.adapter.setControl(false);
      this.render();
    } catch (error) {
      this.recoverFromError(error);
    }
  }

  /** Call from render loop even when gameplay input is captured; dt in seconds. */
  update(dt: number): void {
    if (!this.active || this.suspended || !Number.isFinite(dt) || dt < 0) return;
    try {
      const duration = this.duration;
      this.time = Math.min(duration, this.time + dt);
      this.render();
      if (this.active && this.time === duration) this.finish(false);
    } catch (error) {
      this.recoverFromError(error);
    }
  }

  /** Skip has the exact same completion signal as natural finish (with skipped=true). */
  skip(): void {
    if (!this.active) return;
    this.time = this.duration;
    this.finish(true);
  }

  /** Abort for destruction, save loading, etc. Does not advance mission. */
  stop(): void {
    if (!this.active) return;
    this.release();
  }

  dispose(): void { this.stop(); }

  private render(): void {
    const definition = this.definition;
    if (!definition) return;
    const shots = definition.shots;
    while (this.shotIndex + 1 < shots.length && shots[this.shotIndex + 1].time <= this.time) {
      this.shotIndex++;
      const entered = shots[this.shotIndex];
      this.adapter.setCaption(entered.caption ?? '');
      if (entered.cue) this.adapter.onCue?.(entered.cue);
      if (this.definition !== definition) return; // Allow an adapter to skip/abort from cue.
    }
    const shot = shots[this.shotIndex];
    const next = shots[this.shotIndex + 1];
    let progress = next ? (this.time - shot.time) / (next.time - shot.time) : 0;
    if (shot.transition === 'ease') progress = progress * progress * (3 - 2 * progress);
    if (shot.transition === 'cut') progress = 0;
    const position = next ? mix(shot.position, next.position, progress) : shot.position;
    let target = next ? mix(shot.target, next.target, progress) : shot.target;
    // Prevent singular camera lookAt if two tracks cross at a frame.
    if (position.every((value, i) => Math.abs(value - target[i]) < 1e-6)) {
      target = [target[0], target[1], target[2] + 0.01];
    }
    this.adapter.setCamera(position, target);
  }

  private release(): void {
    this.definition = undefined;
    this.suspended = false;
    this.shotIndex = -1;
    try { this.adapter.setCaption(''); }
    finally { this.adapter.setControl(true); }
  }

  private finish(skipped: boolean): void {
    const id = this.definition?.id;
    if (id === undefined) return;
    // Clear active state before calling external callbacks (safe for reentrant playback).
    try { this.release(); }
    finally { this.adapter.onFinished(id, skipped); }
  }

  private recoverFromError(error: unknown): never {
    try { this.stop(); }
    catch { /* restoration is attempted before propagating original adapter failure */ }
    throw error;
  }
}
