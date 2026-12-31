import type { DogPose } from '../animation/rig-state';
const smooth=(x:number)=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t)};
export interface MeetPerformance {
  offer:number;
  kneel:number;
  dogPose:DogPose;
  snackVisible:boolean;
  scarfVisible:boolean;
}
/** Original scene acting, based on timeline time rather than per-frame accumulated motion. */
export function meetPerformance(elapsed:number):MeetPerformance{
  const t=Number.isFinite(elapsed)?Math.max(0,elapsed):0;
  const offer=smooth((t-4)/1.2)*(1-smooth((t-13)/1.5));
  return {
    offer,kneel:smooth((t-2)/2)*(1-smooth((t-19)/2)),
    dogPose:t>=8.5&&t<13?'sniff':t>=16?'happy':'idle',
    snackVisible:t>=4&&t<13.5,
    scarfVisible:t>=20,
  };
}
