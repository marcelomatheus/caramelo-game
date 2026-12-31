import type { Vec3 } from '@caramelo/shared';

export type CameraTransition = 'linear' | 'ease' | 'cut';

/** A shot starts at time, and interpolates to the next shot until then. */
export interface CinematicShot {
  readonly time: number;
  readonly position: Vec3;
  readonly target: Vec3;
  readonly caption?: string;
  readonly cue?: string;
  readonly transition?: CameraTransition;
}
export interface CinematicDefinition {
  readonly id: string;
  readonly duration: number;
  readonly shots: readonly CinematicShot[];
}

export interface CinematicAdapter {
  /** Switch camera to cinematic mode and apply its world-space transform. */
  setCamera(position: Vec3, target: Vec3): void;
  /** Empty string clears the previous caption. */
  setCaption(text: string): void;
  /** false captures gameplay control; true restores input and follow camera. */
  setControl(enabled: boolean): void;
  /** Fired exactly once on natural finish or explicit skip; not on abort. */
  onFinished(id: string, skipped: boolean): void;
  onCue?(id: string): void;
}
