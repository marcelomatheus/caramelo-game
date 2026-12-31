export type ReputationLevel='hostile'|'suspicious'|'neutral'|'friendly'|'protective';

/** Reputations use stable entity IDs, bounded integer scores and deterministic thresholds. */
export function normalizeReputation(value:unknown):number {
  return typeof value==='number'&&Number.isFinite(value)?Math.max(-100,Math.min(100,Math.round(value))):0;
}
export function reputationLevel(score:number):ReputationLevel {
  const n=normalizeReputation(score);
  return n<=-60?'hostile':n<=-20?'suspicious':n<20?'neutral':n<60?'friendly':'protective';
}
