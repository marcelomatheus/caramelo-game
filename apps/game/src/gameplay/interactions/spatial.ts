import type { Vec3 } from '@caramelo/shared';

export const validPosition=(value:unknown):value is Vec3=>Array.isArray(value)&&value.length===3&&[0,1,2].every(i=>typeof value[i]==='number'&&Number.isFinite(value[i])&&Math.abs(value[i])<=1_000_000);
export const itemDistance=(a:Vec3,b:Vec3)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
