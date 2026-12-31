import type { Vec3 } from '@caramelo/shared';
import type { MissionSnapshot } from '../gameplay/missions';
const KEY='caramelo.prototype.save.v1';
export interface PrototypeSave {version:1;mission:MissionSnapshot;position:Vec3; scarf:boolean}
function isPosition(value:unknown):value is Vec3{return Array.isArray(value)&&value.length===3&&value.every(v=>typeof v==='number'&&Number.isFinite(v))}
export function readSave():PrototypeSave|null{
  try{const raw=localStorage.getItem(KEY);if(!raw)return null;const s=JSON.parse(raw) as Partial<PrototypeSave>;if(s.version!==1||!s.mission||s.mission.version!==1||!Array.isArray(s.mission.completedMissions)||!isPosition(s.position)||typeof s.scarf!=='boolean')return null;return s as PrototypeSave}catch{return null}
}
export function writeSave(save:PrototypeSave){try{localStorage.setItem(KEY,JSON.stringify(save))}catch{/* private storage optional */}}
export function clearSave(){try{localStorage.removeItem(KEY)}catch{/* private storage optional */}}
