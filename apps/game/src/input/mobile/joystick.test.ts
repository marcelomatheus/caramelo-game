import {describe,expect,it} from 'vitest';
import {InputState} from '../KeyboardInput';
import {joystickVector} from './joystick';
describe('touch joystick and action state',()=>{
  it('maps screen motion to forward and limits the radial magnitude',()=>{
    expect(joystickVector(0,0,40)).toEqual({x:0,y:0});
    expect(joystickVector(30,0,40).x).toBeGreaterThan(0);
    expect(joystickVector(0,-40,40)).toEqual({x:0,y:1});
    const diagonal=joystickVector(55,-55,40);expect(Math.hypot(diagonal.x,diagonal.y)).toBeCloseTo(1);
    expect(joystickVector(NaN,0,40)).toEqual({x:0,y:0});
  });
  it('merges both sources, consumes actions once, and clears touch independently',()=>{
    const state=new InputState();state.setTouchMove(.5,.5);state.key('KeyW',true);state.setTouchSprint(true);state.touchAction('bark');
    const first=state.snapshot();expect(Math.hypot(first.moveX,first.moveY)).toBeCloseTo(1);expect(first.sprint).toBe(true);expect(first.bark).toBe(true);
    expect(state.snapshot().bark).toBe(false);state.clearTouch();expect(state.snapshot().moveY).toBe(1);expect(state.snapshot().sprint).toBe(false);
    state.clear();expect(state.snapshot().moveY).toBe(0);
  });
});
