import type { MissionDefinition, MissionEvent, MissionSnapshot } from './types';

type Listener = (snapshot: MissionSnapshot, current: MissionDefinition | undefined) => void;

export function validateMissionOrder(missions: readonly MissionDefinition[]): void {
  const ids = new Set<string>(), checkpoints = new Set<string>();
  for (const mission of missions) {
    if (![mission.id, mission.chapterId, mission.title, mission.description, mission.markerId, mission.action, mission.checkpointId].every(value => value.trim().length > 0)) {
      throw new Error('Mission has a missing or blank required field');
    }
    if (ids.has(mission.id)) throw new Error(`Duplicate mission ID: ${mission.id}`);
    if (checkpoints.has(mission.checkpointId)) throw new Error(`Duplicate checkpoint: ${mission.checkpointId}`);
    if (new Set(mission.prerequisites).size !== mission.prerequisites.length) throw new Error(`Repeated prerequisite: ${mission.id}`);
    // This is a linear campaign: prior completed missions are the only legal prerequisites.
    for (const prerequisite of mission.prerequisites) {
      if (!ids.has(prerequisite)) throw new Error(`Unknown or forward prerequisite ${prerequisite}: ${mission.id}`);
    }
    if (mission.goals && (mission.goals.length === 0 || mission.goals.some(goal => !goal.type.trim() || !goal.target.trim()))) {
      throw new Error(`Invalid goal list: ${mission.id}`);
    }
    if (mission.goals && (mission.goals[0].type !== mission.action || mission.goals[0].target !== mission.markerId)) {
      throw new Error(`First goal and marker/action disagree: ${mission.id}`);
    }
    ids.add(mission.id);
    checkpoints.add(mission.checkpointId);
  }
}

export class MissionEngine {
  private readonly missions: readonly MissionDefinition[];
  private readonly completedSet = new Set<string>();
  private readonly listeners = new Set<Listener>();
  private index = 0;
  private goalIndex = 0;

  constructor(missions: readonly MissionDefinition[], initialCompleted: readonly string[] = []) {
    validateMissionOrder(missions);
    this.missions = missions.map(mission => Object.freeze({
      ...mission,
      prerequisites: Object.freeze([...mission.prerequisites]),
      ...(mission.goals ? { goals: Object.freeze(mission.goals.map(goal => Object.freeze({ ...goal }))) } : {}),
    }));
    this.loadPrefix(initialCompleted);
  }

  get current(): MissionDefinition | undefined {
    const mission = this.missions[this.index];
    if (!mission) return undefined;
    const goal = mission.goals?.[this.goalIndex];
    if (!goal) return mission;
    return {
      ...mission,
      markerId: goal.target,
      action: goal.type,
      description: goal.description ?? mission.description,
    };
  }

  get completed(): readonly string[] { return [...this.completedSet]; }
  get isFinished(): boolean { return this.index >= this.missions.length; }
  get checkpointId(): string | undefined { return this.index > 0 ? this.missions[this.index - 1].checkpointId : undefined; }
  get objectiveIndex(): number { return this.goalIndex; }
  get objectiveCount(): number { return this.current ? this.missions[this.index].goals?.length ?? 1 : 0; }

  /** True only when a matching qualified objective changes state; no future mission is affected. */
  dispatch(event: MissionEvent): boolean {
    const mission = this.current;
    if (!mission || event.type !== mission.action || event.target !== mission.markerId) return false;
    if (event.outcome === 'retry' || event.outcome === 'failed' || event.outcome === 'failure') return false;
    const goals = this.missions[this.index].goals;
    if (goals && this.goalIndex + 1 < goals.length) {
      this.goalIndex++;
    } else {
      this.completedSet.add(mission.id);
      this.index++;
      this.goalIndex = 0;
    }
    this.notify();
    return true;
  }

  /** Restart at the latest confirmed checkpoint, not mid-objective. */
  retry(): void {
    if (this.goalIndex !== 0) {
      this.goalIndex = 0;
      this.notify();
    }
  }

  /** For stale saves, use only the longest completed prefix: no out-of-order unlocks. */
  reset(initialCompleted: readonly string[] = []): void {
    this.loadPrefix(initialCompleted);
    this.notify();
  }

  snapshot(): MissionSnapshot {
    return { version: 1, completedMissions: [...this.completedSet], checkpointId: this.checkpointId ?? null };
  }

  /** Invalid/unknown save does not mutate live state. Incompatible IDs are not silently skipped. */
  restore(snapshot: unknown): boolean {
    if (!snapshot || typeof snapshot !== 'object') return false;
    const data = snapshot as Partial<MissionSnapshot>;
    if (data.version !== 1 || !Array.isArray(data.completedMissions) || !data.completedMissions.every(id => typeof id === 'string')) return false;
    const ids = data.completedMissions;
    if (ids.length > this.missions.length || ids.some((id, i) => this.missions[i].id !== id)) return false;
    const checkpoint = ids.length > 0 ? this.missions[ids.length - 1].checkpointId : null;
    if (data.checkpointId !== checkpoint) return false;
    this.loadPrefix(ids);
    this.notify();
    return true;
  }

  /** Subscribe to objective/checkpoint changes; returns unsubscribe. */
  onChange(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  private loadPrefix(completed: readonly string[]): void {
    const requested = new Set(completed);
    this.completedSet.clear();
    this.index = 0;
    this.goalIndex = 0;
    for (const mission of this.missions) {
      if (!requested.has(mission.id) || !mission.prerequisites.every(id => this.completedSet.has(id))) break;
      this.completedSet.add(mission.id);
      this.index++;
    }
  }

  private notify(): void {
    const listeners = Array.from(this.listeners);
    for (const listener of listeners) listener(this.snapshot(), this.current);
  }
}
