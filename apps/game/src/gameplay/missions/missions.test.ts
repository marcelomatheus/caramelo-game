import { describe, expect, it, vi } from 'vitest';
import { campaign, campaignMissions, MissionEngine, parseCampaign, verticalSliceMissions } from './index';

describe('mission campaign and checkpoint runtime', () => {
  it('parses every authored canonical chapter and isolates the six slice missions', () => {
    expect(campaign.version).toBe(1);
    expect(campaignMissions).toHaveLength(18);
    expect(verticalSliceMissions.map(m => [m.id, m.action, m.markerId])).toEqual([
      ['ch01.wake','zone.entered','spawn'],
      ['ch01.chase','chase.finished','moto'],
      ['ch01.bread','item.picked','bread'],
      ['ch01.territory','territory.resolved','territory'],
      ['ch01.scent','scent.detected','scent'],
      ['ch02.meet','interaction.completed','miguel'],
    ]);
    expect(campaignMissions.at(-1)?.id).toBe('epilogue.home');
    expect(new Set(campaignMissions.map(m=>m.id)).size).toBe(18);
  });

  it('advances the slice once per qualified action, emits transitions, and ends', () => {
    const mission = new MissionEngine(verticalSliceMissions);
    const onChange = vi.fn();
    const off = mission.onChange(onChange);
    expect(mission.dispatch({type:'item.picked',target:'bread'})).toBe(false);
    expect(mission.completed).toHaveLength(0);
    for (const goal of verticalSliceMissions) {
      expect(mission.current?.id).toBe(goal.id);
      expect(mission.dispatch({type:goal.action,target:goal.markerId,outcome:'retry'})).toBe(false);
      expect(mission.dispatch({type:goal.action,target:'wrong-marker'})).toBe(false);
      expect(mission.dispatch({type:goal.action,target:goal.markerId})).toBe(true);
      expect(mission.checkpointId).toBe(goal.checkpointId);
      expect(mission.dispatch({type:goal.action,target:goal.markerId})).toBe(false);
    }
    expect(onChange).toHaveBeenCalledTimes(6);
    expect(mission.isFinished).toBe(true);
    expect(mission.current).toBeUndefined();
    expect(mission.snapshot().completedMissions).toEqual(verticalSliceMissions.map(m => m.id));
    off();
    mission.reset();
    expect(onChange).toHaveBeenCalledTimes(6);
  });

  it('restores a confirmed checkpoint, rejects corrupt saves with no mutation', () => {
    const initial = new MissionEngine(verticalSliceMissions);
    expect(initial.dispatch({type:'zone.entered',target:'spawn'})).toBe(true);
    expect(initial.dispatch({type:'chase.finished',target:'moto'})).toBe(true);
    const data = initial.snapshot();
    const restored = new MissionEngine(verticalSliceMissions);
    expect(restored.restore(data)).toBe(true);
    expect(restored.current?.id).toBe('ch01.bread');
    for (const invalid of [null,{}, {...data,version:2},{...data,checkpointId:'invalid'}, {...data,completedMissions:['ch01.bread']}, {...data,completedMissions:['ch01.wake','ch01.wake']}, {...data,completedMissions:[1]}]) {
      expect(restored.restore(invalid)).toBe(false);
      expect(restored.snapshot()).toEqual(data);
    }
    data.completedMissions.push('alien');
    expect(restored.completed).toEqual(['ch01.wake','ch01.chase']);
  });

  it('never unlocks future missions from stale/out-of-order completed IDs', () => {
    const mission = new MissionEngine(verticalSliceMissions,['ch01.scent','ch01.wake','ch02.meet']);
    expect(mission.completed).toEqual(['ch01.wake']);
    expect(mission.current?.id).toBe('ch01.chase');
    mission.reset(['ch01.bread']);
    expect(mission.current?.id).toBe('ch01.wake');
  });

  it('supports sequential objectives with checkpoint-only persistence and retry', () => {
    const mission = new MissionEngine(campaignMissions, verticalSliceMissions.map(m=>m.id));
    expect(mission.current?.id).toBe('ch02.routine');
    expect(mission.objectiveCount).toBe(3);
    const lastCheckpoint = mission.snapshot();
    expect(mission.dispatch({type:'zone.entered',target:'escola'})).toBe(true);
    expect(mission.current?.markerId).toBe('bola');
    expect(mission.dispatch({type:'zone.entered',target:'escola'})).toBe(false);
    expect(mission.snapshot()).toEqual(lastCheckpoint);
    mission.retry();
    expect(mission.objectiveIndex).toBe(0);
    expect(mission.dispatch({type:'zone.entered',target:'escola'})).toBe(true);
    expect(mission.dispatch({type:'item.delivered',target:'bola'})).toBe(true);
    expect(mission.dispatch({type:'item.delivered',target:'graveto'})).toBe(true);
    expect(mission.current?.id).toBe('ch02.scarf');
    expect(mission.checkpointId).toBe('cp.ch02.routine');
    expect(mission.restore(lastCheckpoint)).toBe(true);
    expect(mission.current?.markerId).toBe('escola');
  });

  it('rejects malformed or cyclic authored content before runtime', () => {
    const baseline = {...campaign,missions:[...campaignMissions]};
    const first = campaignMissions[0];
    expect(()=>parseCampaign({...baseline,version:0})).toThrow();
    expect(()=>parseCampaign({...baseline,verticalSliceEnd:'missing'})).toThrow();
    expect(()=>parseCampaign({...baseline,missions:[first, first]})).toThrow(/Duplicate/);
    expect(()=>parseCampaign({...baseline,missions:[{...first,prerequisites:['ch02.meet']}]})).toThrow(/forward/);
    expect(()=>parseCampaign({...baseline,missions:[{...first,title:null}]})).toThrow(/title/);
    expect(()=>parseCampaign({...baseline,missions:[{...first,goals:[]}]})).toThrow(/goal list/);
  });

  it('can replay a complete synthetic campaign using qualified test events', () => {
    const mission = new MissionEngine(campaignMissions);
    let steps = 0;
    while (mission.current && steps++ < 100) {
      const goal = mission.current;
      expect(mission.dispatch({type:goal.action,target:goal.markerId})).toBe(true);
    }
    expect(mission.isFinished).toBe(true);
    expect(mission.completed).toHaveLength(18);
    expect(mission.checkpointId).toBe('cp.epilogue.home');
  });
});
