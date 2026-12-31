import {describe,expect,it} from 'vitest';
import {VillageBatches,villageBatchKey,type V} from './staticBatches';
const a:V=[1,0,1],b:V=[1,0,2],c:V=[2,0,1];
describe('Village vertex-colored spatial batches',()=>{
  it('merges distinct opaque palette materials in the same cell but preserves their linear colors, winding and normals',()=>{
    const batches=new VillageBatches(m=>m==='red'?[1,0,0]:[0,1,0]);
    batches.triangle('red',true,a,b,c);batches.triangle('green',true,a,b,c);
    const all=[...batches.values()];expect(all).toHaveLength(1);
    expect(all[0].positions).toEqual([...a,...b,...c,...a,...b,...c]);
    expect(all[0].indices).toEqual([0,1,2,3,4,5]);
    expect(all[0].colors).toEqual([1,0,0,1,1,0,0,1,1,0,0,1,0,1,0,1,0,1,0,1,0,1,0,1]);
    expect(all[0].normals).toEqual(Array(6).fill([0,1,0]).flat());
    expect(all[0].shadow).toBe(true);
  });
  it('separates shadow, distant and global geometry while rejecting degenerate triangles',()=>{
    const batches=new VillageBatches(()=>[.1,.2,.3]);
    batches.triangle('a',true,a,b,c);batches.triangle('a',false,a,b,c);
    batches.triangle('a',true,[20,0,20],[20,0,21],[21,0,20]);
    batches.triangle('a',true,[0,0,0],[0,0,60],[60,0,0]);
    batches.triangle('a',true,a,a,a);
    expect([...batches.values()]).toHaveLength(4);
    expect(villageBatchKey(a,b,c,false)).toBe('0:0|detail');
    expect(villageBatchKey([-2,0,-2],[-1,0,-2],[-1,0,-1],false)).toBe('-1:-1|detail');
    expect(villageBatchKey([0,0,0],[0,0,60],[60,0,0],true)).toBe('global|shadow');
  });
  it('splits a cell when the 16-bit vertex budget is exceeded',()=>{
    const batches=new VillageBatches(()=>[1,1,1]);
    for(let i=0;i<21846;i++)batches.triangle('white',false,a,b,c);
    const all=[...batches.values()];expect(all).toHaveLength(2);
    expect(all[0].positions.length/3).toBe(65535);
    expect(all[1].indices).toEqual([0,1,2]);
    batches.clear();expect([...batches.values()]).toEqual([]);
  });
});
