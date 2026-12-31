import {describe,it,expect} from 'vitest';
import type { Vec3 } from '@caramelo/shared';
import { NavigationGrid,NpcDirector,reputationLevel,normalizeReputation } from './index';
const bounds={minX:-16,maxX:16,minZ:-16,maxZ:16};
const remote:Vec3=[14,0,14];
const tick=(ai:NpcDirector,seconds:number,p:Vec3=remote)=>{
  for(let i=0;i<Math.round(seconds*60);i++)ai.update(1/60,p);
};
const d=(a:Vec3,b:Vec3)=>Math.hypot(a[0]-b[0],a[2]-b[2]);

describe('NPC fixed-tick routines',()=>{
  it('patrols around collider footprints without traversing them',()=>{
    const nav=new NavigationGrid(bounds,[{minX:-.2,maxX:.2,minZ:-4,maxZ:4}]);
    const ai=new NpcDirector(nav,[{id:'market',kind:'human',home:[-3,0,0],patrol:[[3,0,0],[-3,0,0]],speed:3}]);
    let prev=ai.get('market')!.position,reached=false;
    for(let i=0;i<15*60;i++){
      ai.update(1/60,remote);
      const current=ai.get('market')!.position;
      expect(nav.canTraverse(prev,current)).toBe(true);
      if(d(current,[3,0,0])<.5)reached=true;
      prev=current;
    }
    expect(reached).toBe(true);
    expect(ai.stats().decisions).toBeLessThanOrEqual(80);
    expect(ai.stats().routeRequests).toBeLessThan(20);
  });
  it('keeps mission actor anchored, reacts to bark, then can retreat safely on explicit mission event',()=>{
    const ai=new NpcDirector(new NavigationGrid(bounds,[]),[{id:'trovao',kind:'dog',home:[0,0,0],anchored:true}]);
    expect(ai.stimulus({id:'trovao',type:'bark',position:[0,0,-1]})).toBe(true);
    expect(ai.get('trovao')?.state).toBe('react');
    tick(ai,1,[0,0,-1]);expect(ai.get('trovao')?.position).toEqual([0,0,0]);
    expect(ai.stimulus({id:'trovao',type:'retreat',position:[0,0,-1]})).toBe(true);
    tick(ai,4,[0,0,-1]);
    const s=ai.get('trovao')!;
    expect(s.position[2]).toBeGreaterThan(2.5);expect(s.state).toBe('idle');expect(s.anchored).toBe(true);
    ai.reset();expect(ai.get('trovao')?.position).toEqual([0,0,0]);
  });
  it('hostile dog chases a visible player, loses target and returns home',()=>{
    const home:Vec3=[0,0,0],player:Vec3=[5,0,0];
    const ai=new NpcDirector(new NavigationGrid(bounds,[]),[{id:'dog',kind:'dog',home,initialReputation:-80}]);
    tick(ai,1,player);const chasing=ai.get('dog')!;
    expect(chasing.state).toBe('chase');expect(d(chasing.position,player)).toBeLessThan(3.8);
    tick(ai,6,remote);expect(ai.get('dog')?.state).toBe('idle');
    expect(d(ai.get('dog')!.position,home)).toBeLessThan(.4);
  });
  it('friendly human approaches nearby player and suspicious human moves away after theft',()=>{
    const nav=new NavigationGrid(bounds,[]);
    const ai=new NpcDirector(nav,[{id:'friendly',kind:'human',home:[1,0,0],initialReputation:40},{id:'merchant',kind:'human',home:[-2,0,0]}]);
    expect(ai.stimulus({id:'merchant',type:'theft',position:[0,0,0]})).toBe(true);
    tick(ai,1.8,[0,0,0]);
    expect(ai.get('friendly')?.state).toBe('approach');
    expect(ai.get('merchant')!.position[0]).toBeLessThan(-2.4);
    expect(ai.get('merchant')?.reputation).toBe(-35);
  });
  it('motorcycle follows patrol rather than pursuing a friendly player',()=>{
    const ai=new NpcDirector(new NavigationGrid(bounds,[]),[{id:'moto',kind:'motorcycle',home:[0,0,0],patrol:[[0,0,5],[0,0,0]],initialReputation:80}]);
    tick(ai,1.5,[2,0,0]);
    expect(ai.get('moto')?.state).toBe('patrol');
    expect(ai.get('moto')!.position[2]).toBeGreaterThan(1);
  });
  it('caps per-NPC decisions and replans while the target moves',()=>{
    const ai=new NpcDirector(new NavigationGrid(bounds,[]),[{id:'dog',kind:'dog',home:[0,0,0],initialReputation:-90}]);
    for(let i=0;i<60*4;i++)ai.update(1/60,[4+Math.sin(i/30),0,Math.sin(i/16)]);
    expect(ai.stats().decisions).toBeLessThanOrEqual(21);
    expect(ai.stats().routeRequests).toBeLessThanOrEqual(8);
  });
});
describe('reputation',()=>{
  it('normalizes scores and classifies all five levels',()=>{
    expect(normalizeReputation(Number.NaN)).toBe(0);expect(normalizeReputation(120)).toBe(100);
    expect(normalizeReputation(-25.6)).toBe(-26);
    expect([-100,-20,0,20,60].map(reputationLevel)).toEqual(['hostile','suspicious','neutral','friendly','protective']);
  });
  it('emits persisted changes and validates range/cooldown, without altering other actors',()=>{
    const changes:[string,number][]=[];
    const ai=new NpcDirector(new NavigationGrid(bounds,[]),[{id:'dog',kind:'dog',home:[0,0,0],anchored:true},{id:'mia',kind:'human',home:[0,0,6],anchored:true}],(id,score)=>changes.push([id,score]));
    expect(ai.stimulus({id:'dog',type:'bark',position:remote})).toBe(false);
    expect(ai.stimulus({id:'dog',type:'kindness',position:[1,0,0]})).toBe(true);
    expect(ai.stimulus({id:'dog',type:'kindness',position:[1,0,0]})).toBe(false);
    tick(ai,1);
    expect(ai.stimulus({id:'dog',type:'kindness',position:[1,0,0]})).toBe(true);
    expect(changes).toEqual([['dog',25],['dog',50]]);
    const saved=ai.reputationSnapshot();
    ai.reset(saved);expect(ai.get('dog')?.level).toBe('friendly');expect(ai.get('mia')?.reputation).toBe(0);
    ai.reset({dog:200,mia:Number.NaN});expect(ai.get('dog')?.reputation).toBe(100);expect(ai.get('mia')?.reputation).toBe(0);
  });
});
