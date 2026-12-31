import {describe,it,expect} from 'vitest';
import type { Vec3 } from '@caramelo/shared';
import { NavigationGrid } from './NavigationGrid';
import { BUILDINGS,buildingBounds,VILLAGE_BOUNDS,VILLAGE_MARKERS } from '../world/regions/vila/layout';

const bounds={minX:-10,maxX:10,minZ:-10,maxZ:10};
const wall={minX:-.025,maxX:.025,minZ:-4,maxZ:4};
const start:Vec3=[-5,0,0],end:Vec3=[5,0,0];
describe('NavigationGrid',()=>{
  it('routes directly in an open area and includes the exact target',()=>{
    const nav=new NavigationGrid(bounds,[]);
    expect(nav.route(start,end)).toEqual([end]);
  });
  it('uses A* around thin walls even when grid centers do not overlap the wall',()=>{
    const nav=new NavigationGrid(bounds,[wall],{cellSize:1,clearance:.25});
    expect(nav.canTraverse(start,end)).toBe(false);
    const path=nav.route(start,end)!;
    expect(path).not.toBeNull();expect(path.length).toBeGreaterThan(1);
    expect(path.at(-1)).toEqual(end);
    expect(path.some(p=>Math.abs(p[2])>4.25)).toBe(true);
    let previous=start;
    for(const p of path){expect(nav.canTraverse(previous,p)).toBe(true);previous=p}
    expect(nav.route(start,end)).toEqual(path);
  });
  it('returns no route when wall separates region or an endpoint is blocked',()=>{
    const nav=new NavigationGrid(bounds,[{...wall,minZ:-10,maxZ:10}]);
    expect(nav.route(start,end)).toBeNull();
    expect(nav.route(start,[0,0,0])).toBeNull();
    expect(nav.route(start,[10,0,0])).toBeNull();
    expect(nav.nearestWalkable([0,0,0],.05)).toBeNull();
    const recovered=nav.nearestWalkable([0,0,0])!;
    expect(nav.isWalkable(recovered)).toBe(true);
  });
  it('does not cut inflated obstacle corners diagonally',()=>{
    const nav=new NavigationGrid(bounds,[{minX:0,maxX:2,minZ:0,maxZ:2}],{clearance:.5});
    expect(nav.canTraverse([-1,0,0],[0,0,-1])).toBe(false); // corner of expanded box (contact)
    const path=nav.route([-1,0,0],[0,0,-1])!;
    let prev:Vec3=[-1,0,0];for(const p of path){expect(nav.canTraverse(prev,p)).toBe(true);prev=p}
  });
  it('can route between all authored mission markers around actual building footprints',()=>{
    const nav=new NavigationGrid(VILLAGE_BOUNDS,BUILDINGS.map(buildingBounds));
    for(const id of ['moto','bread','territory','scent','miguel']){
      const target=VILLAGE_MARKERS[id];
      const path=nav.route(VILLAGE_MARKERS.spawn,target);
      expect(path, id).not.toBeNull();
    }
  });
  it('guards invalid options and huge graphs',()=>{
    expect(()=>new NavigationGrid(bounds,[],{cellSize:0})).toThrow();
    expect(()=>new NavigationGrid(bounds,[],{cellSize:.0001})).toThrow();
  });
});
