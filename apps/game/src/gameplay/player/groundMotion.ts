import type {Point2} from './collision';

/** Deterministic world-space terrain elevation. The flat village needs none. */
export type GroundSampler=(x:number,z:number)=>number;
export const MAX_SLOPE_RADIANS=40*Math.PI/180;
export const GRAVITY=13.5;
export const JUMP_VELOCITY=4.75;
const SLOPE=Math.tan(MAX_SLOPE_RADIANS);
const STEP=.10;
const EPS=.002;
export interface GroundState extends Point2 {y:number;verticalVelocity:number;grounded:boolean}

/** Missing/nonfinite height falls back to the authored region's flat level. */
export function createGroundSampler(sample:GroundSampler|undefined,flatHeight:number):GroundSampler {
  const flat=Number.isFinite(flatHeight)?flatHeight:0;
  return (x,z)=>{const height=sample?.(x,z);return height!==undefined&&Number.isFinite(height)?height:flat;};
}

/** Applies terrain contact after the planar wall sweep. A continuous ramp up
 * to 40 degrees is followed while grounded; steep rises block and abrupt
 * drops cause falling. In flight, a terrain face higher than current feet is
 * a wall; crossing the surface from above on a descending arc lands there. */
export function advanceGroundMotion(state:GroundState,to:Point2,dt:number,heightAt:GroundSampler):GroundState {
  if(!Number.isFinite(dt)||dt<=0)return {...state};
  const dx=to.x-state.x,dz=to.z-state.z,length=Math.hypot(dx,dz);
  const steps=Math.max(1,Math.ceil(length/STEP));
  const stepDistance=length/steps;
  let {x,z,y,verticalVelocity,grounded}=state;
  let terrain=heightAt(x,z);
  // Grounded actor tracks the *actual* surface, rather than a saved/spawn Y.
  if(grounded){y=terrain;verticalVelocity=0}
  for(let i=1;i<=steps;i++){
    const tx=state.x+dx*i/steps,tz=state.z+dz*i/steps;
    const next=heightAt(tx,tz);
    const rise=next-terrain;
    if(grounded){
      if(rise>stepDistance*SLOPE+EPS)break;
      if(rise < -stepDistance*SLOPE-EPS){grounded=false;}
      else y=next;
    }
    if(!grounded&&next>y+EPS)break;
    x=tx;z=tz;terrain=next;
  }
  if(!grounded){
    verticalVelocity-=GRAVITY*dt;
    y+=verticalVelocity*dt;
    if(y<=terrain&&verticalVelocity<=0){y=terrain;verticalVelocity=0;grounded=true;}
  }
  return {x,y,z,grounded,verticalVelocity};
}
