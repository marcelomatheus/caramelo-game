import type {Quality} from '@caramelo/shared';
/** Low profile budgets pixel fill and avoids the shadow render pass entirely. */
export const QUALITY_PROFILES={
  low:{pixelRatio:.75,shadows:false,shadowResolution:512,shadowDistance:24},
  medium:{pixelRatio:1.4,shadows:true,shadowResolution:512,shadowDistance:28},
  high:{pixelRatio:2,shadows:true,shadowResolution:1024,shadowDistance:40},
} satisfies Record<Quality,{pixelRatio:number;shadows:boolean;shadowResolution:number;shadowDistance:number}>;
export function getRenderPixelRatio(profile:Quality,devicePixelRatio:number):number{
  const sane=Number.isFinite(devicePixelRatio)&&devicePixelRatio>0?devicePixelRatio:1;
  return Math.min(sane,QUALITY_PROFILES[profile].pixelRatio);
}
