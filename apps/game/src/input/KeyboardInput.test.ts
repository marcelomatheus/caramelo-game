import {describe,it,expect} from 'vitest';
import {InputState} from './KeyboardInput';
describe('player input edges',()=>{
  it('fires one action per press and ignores repeat',()=>{
    const state=new InputState();state.key('KeyF',true);state.key('KeyF',true);
    expect(state.snapshot().bark).toBe(true);expect(state.snapshot().bark).toBe(false);
    state.key('KeyF',true);expect(state.snapshot().bark).toBe(false);state.key('KeyF',false);state.key('KeyF',true);
    expect(state.snapshot().bark).toBe(true)
  });
  it('normalizes diagonal movement and clears keys on blur',()=>{
    const state=new InputState();state.key('KeyW',true);state.key('KeyD',true);state.key('ShiftLeft',true);
    const frame=state.snapshot();expect(Math.hypot(frame.moveX,frame.moveY)).toBeCloseTo(1);expect(frame.sprint).toBe(true);
    state.clear();expect(state.snapshot().moveX).toBe(0);expect(state.snapshot().sprint).toBe(false)
  });
  it('accumulates mouse motion once',()=>{
    const state=new InputState();state.look(3,2);state.look(2,-1);expect(state.snapshot().lookX).toBe(5);expect(state.snapshot().lookY).toBe(0)
  });
});
