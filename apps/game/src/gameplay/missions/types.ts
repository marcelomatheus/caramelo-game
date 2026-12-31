/** The facade consumes qualified gameplay events, not raw input. */
export interface MissionEvent {
  readonly type: string;
  readonly target?: string;
  /** Optional adapter metadata; failed attempts never advance a mission. */
  readonly outcome?: string;
}

export interface MissionGoal {
  readonly type: string;
  readonly target: string;
  readonly description?: string;
}

export interface MissionDefinition {
  readonly id: string;
  readonly chapterId: string;
  readonly title: string;
  readonly description: string;
  readonly markerId: string;
  /** Event that the active objective expects. */
  readonly action: string;
  readonly checkpointId: string;
  readonly prerequisites: readonly string[];
  readonly goals?: readonly MissionGoal[];
}

/** Only completed missions/checkpoint persist; unfinished objectives restart. */
export interface MissionSnapshot {
  version: 1;
  completedMissions: string[];
  checkpointId: string | null;
}

export interface MissionCampaign {
  readonly version: 1;
  readonly verticalSliceEnd: string;
  readonly missions: readonly MissionDefinition[];
}
