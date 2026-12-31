import { describe, expect, it, vi } from 'vitest';
import { CinematicPlayer, meetMiguel, openingScene, parseCinematics, validateCinematic } from './index';
import type { CinematicDefinition } from './types';

const definition: CinematicDefinition = {
  id:'test', duration:4, shots:[
    {time:0,position:[0,1,0],target:[0,0,1],caption:'first',cue:'firstCue'},
    {time:2,position:[2,1,0],target:[2,0,1],caption:'second',cue:'secondCue'},
  ]
};
function rig() {
  const adapter = {setCamera:vi.fn(), setCaption:vi.fn(), setControl:vi.fn(), onFinished:vi.fn(), onCue:vi.fn()};
  return { adapter, player:new CinematicPlayer(adapter) };
}
describe('cinematic timeline', () => {
  it('interpolates camera and target; cues and captions only fire on entering shots', () => {
    const {adapter,player} = rig();
    player.play(definition);
    expect(player.active).toBe(true);
    expect(adapter.setControl).toHaveBeenLastCalledWith(false);
    player.update(1);
    expect(adapter.setCamera).toHaveBeenLastCalledWith([1,1,0],[1,0,1]);
    expect(adapter.setCaption.mock.calls).toEqual([['first']]);
    expect(adapter.onCue.mock.calls).toEqual([['firstCue']]);
    player.update(1);
    expect(adapter.setCamera).toHaveBeenLastCalledWith([2,1,0],[2,0,1]);
    expect(adapter.setCaption.mock.calls).toEqual([['first'],['second']]);
    expect(adapter.onCue.mock.calls).toEqual([['firstCue'],['secondCue']]);
  });

  it('natural completion restores control and clears caption exactly once', () => {
    const {adapter,player} = rig();
    player.play(definition);
    player.play(definition);
    player.update(10);
    player.update(1); player.skip(); player.stop();
    expect(player.active).toBe(false);
    expect(adapter.setControl.mock.calls).toEqual([[false],[true]]);
    expect(adapter.setCaption).toHaveBeenLastCalledWith('');
    expect(adapter.onFinished.mock.calls).toEqual([['test',false]]);
    expect(adapter.onCue.mock.calls).toEqual([['firstCue'],['secondCue']]);
  });

  it('skip restores follow/control once; stop is an idempotent abort without finish', () => {
    const {adapter,player} = rig();
    player.play(definition); player.skip(); player.skip(); player.stop();
    expect(adapter.onFinished.mock.calls).toEqual([['test',true]]);
    expect(adapter.setControl.mock.calls).toEqual([[false],[true]]);
    player.play(definition); player.stop(); player.dispose();
    expect(adapter.onFinished).toHaveBeenCalledTimes(1);
    expect(adapter.setControl.mock.calls).toEqual([[false],[true],[false],[true]]);
  });

  it('pause, invalid dt and cut transition', () => {
    const {adapter,player} = rig();
    player.play({...definition,shots:[{...definition.shots[0],transition:'cut'},definition.shots[1]]});
    player.paused = true; player.update(1);
    expect(player.elapsed).toBe(0);
    player.paused = false; player.update(-1); player.update(NaN); player.update(1);
    expect(player.elapsed).toBe(1);
    expect(adapter.setCamera).toHaveBeenLastCalledWith([0,1,0],[0,0,1]);
  });

  it('restores input on rendering exception without marking scene completed', () => {
    const {adapter,player} = rig();
    adapter.setCamera.mockImplementation(()=> {throw new Error('camera unavailable')});
    expect(()=>player.play(definition)).toThrow('camera unavailable');
    expect(player.active).toBe(false);
    expect(adapter.setControl.mock.calls).toEqual([[false],[true]]);
    expect(adapter.setCaption).toHaveBeenLastCalledWith('');
    expect(adapter.onFinished).not.toHaveBeenCalled();
  });

  it('rejects invalid data before disabling control', () => {
    const {adapter,player} = rig();
    for (const bad of [
      {...definition,id:''}, {...definition,duration:0}, {...definition,shots:[]},
      {...definition,shots:[{...definition.shots[0],time:1}]},
      {...definition,shots:[{...definition.shots[0],position:[0,0,1] as const}]},
      {...definition,shots:[definition.shots[0],{...definition.shots[1],time:4}]},
      {...definition,shots:[definition.shots[0],definition.shots[0]]},
    ]) expect(()=>player.play(bad)).toThrow();
    expect(player.active).toBe(false);
    expect(adapter.setControl).not.toHaveBeenCalled();
    expect(()=>parseCinematics({version:2, scenes:[]})).toThrow();
    expect(()=>parseCinematics({version:1, scenes:[definition,definition]})).toThrow(/Duplicate/);
  });

  it('places authored shots around actual anchors, including overlapping actors', () => {
    const intro = openingScene([6,0,11]);
    expect(intro.id).toBe('cin.opening');
    expect(intro.shots[0].position).toEqual([1,3,4]);
    const meet = meetMiguel([10,0,10],[12,0,10]);
    expect(meet.id).toBe('cin.meet');
    expect(meet.duration).toBe(24);
    expect(meet.shots[0].position).toEqual([8,1.1,12.6]);
    expect(()=>validateCinematic(meet)).not.toThrow();
    expect(()=>validateCinematic(meetMiguel([2,0,2],[2,0,2]))).not.toThrow();
  });
});
