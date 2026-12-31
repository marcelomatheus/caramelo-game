import authoredCampaign from '../../../../../content/missions/campaign.json';
import type { MissionCampaign, MissionDefinition, MissionGoal } from './types';
import { validateMissionOrder } from './MissionEngine';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown, label: string): string => {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`Invalid mission field: ${label}`);
  return value;
};

function parseGoal(raw: unknown): MissionGoal {
  if (!isRecord(raw)) throw new Error('Invalid mission goal');
  const result = {type: text(raw.type, 'goal.type'), target: text(raw.target, 'goal.target')};
  if (raw.description !== undefined) return {...result, description: text(raw.description, 'goal.description')};
  return result;
}

function parseMission(raw: unknown): MissionDefinition {
  if (!isRecord(raw) || !Array.isArray(raw.prerequisites)) throw new Error('Invalid mission definition');
  if (raw.goals !== undefined && !Array.isArray(raw.goals)) throw new Error('Invalid mission goals');
  const mission = {
    id: text(raw.id, 'id'), chapterId: text(raw.chapterId, 'chapterId'),
    title: text(raw.title, 'title'), description: text(raw.description, 'description'),
    markerId: text(raw.markerId, 'markerId'), action: text(raw.action, 'action'),
    checkpointId: text(raw.checkpointId, 'checkpointId'),
    prerequisites: Object.freeze(raw.prerequisites.map(id => text(id, 'prerequisite'))),
    ...(Array.isArray(raw.goals) ? { goals: Object.freeze(raw.goals.map(parseGoal)) } : {})
  };
  return Object.freeze(mission);
}

/** Validate authored JSON once at load; schema also exists for tooling. */
export function parseCampaign(raw: unknown): MissionCampaign {
  if (!isRecord(raw) || raw.version !== 1 || !Array.isArray(raw.missions) || raw.missions.length === 0) {
    throw new Error('Invalid or unsupported mission campaign version');
  }
  const missions = Object.freeze(raw.missions.map(parseMission));
  validateMissionOrder(missions);
  const verticalSliceEnd = text(raw.verticalSliceEnd, 'verticalSliceEnd');
  if (!missions.some(mission => mission.id === verticalSliceEnd)) throw new Error('Unknown vertical slice end');
  return {version: 1, verticalSliceEnd, missions};
}

export const campaign = parseCampaign(authoredCampaign);
export const campaignMissions = campaign.missions;
export const verticalSliceMissions = Object.freeze(campaignMissions.slice(0, campaignMissions.findIndex(m => m.id === campaign.verticalSliceEnd) + 1));
