import {describe,expect,it} from 'vitest';
import {meetPerformance} from './meetPerformance';
describe('meet Miguel actor performance',()=>{
  it('builds anticipation and makes offering and sniff action visible',()=>{
    expect(meetPerformance(0)).toEqual({offer:0,kneel:0,dogPose:'idle',snackVisible:false,scarfVisible:false});
    expect(meetPerformance(5.5).offer).toBe(1);expect(meetPerformance(5.5).snackVisible).toBe(true);
    expect(meetPerformance(10).dogPose).toBe('sniff');
  });
  it('restores the hand and reveals the scarf at the emotional beat',()=>{
    const end=meetPerformance(24);expect(end.offer).toBe(0);expect(end.kneel).toBe(0);expect(end.snackVisible).toBe(false);expect(end.dogPose).toBe('happy');expect(end.scarfVisible).toBe(true);
    expect(meetPerformance(NaN)).toEqual(meetPerformance(0));
  });
});
