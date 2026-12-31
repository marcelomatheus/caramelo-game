import type { Bounds2, NavigationPort, Vec3 } from '@caramelo/shared';

interface GridOptions { cellSize?: number; clearance?: number }
interface QueueNode { id:number;g:number;f:number;h:number }
const EPS=1e-7;
const finitePosition=(p:Vec3)=>p.every(Number.isFinite);
const distance=(a:Vec3,b:Vec3)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const validBounds=(b:Bounds2)=>Number.isFinite(b.minX)&&Number.isFinite(b.maxX)&&Number.isFinite(b.minZ)&&Number.isFinite(b.maxZ)&&b.minX<b.maxX&&b.minZ<b.maxZ;
const compare=(a:QueueNode,b:QueueNode)=>a.f-b.f||a.h-b.h||a.id-b.id;
const directions=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]] as const;

/** Inclusive slab test for continuous motion through a rectangular obstacle, including thin fences. */
function intersects(a:Vec3,b:Vec3,box:Bounds2):boolean {
  let low=0,high=1;
  for(const [start,end,min,max] of [[a[0],b[0],box.minX,box.maxX],[a[2],b[2],box.minZ,box.maxZ]]){
    const delta=end-start;
    if(Math.abs(delta)<EPS){if(start<min||start>max)return false;continue}
    const u=(min-start)/delta,v=(max-start)/delta;
    low=Math.max(low,Math.min(u,v));high=Math.min(high,Math.max(u,v));
    if(low>high)return false;
  }
  return true;
}
class MinHeap {
  private nodes:QueueNode[]=[];
  get size(){return this.nodes.length}
  push(item:QueueNode){
    const n=this.nodes;let i=n.length;n.push(item);
    while(i>0){const parent=(i-1)>>1;if(compare(n[parent],item)<=0)break;n[i]=n[parent];i=parent}
    n[i]=item;
  }
  pop():QueueNode {
    const n=this.nodes,result=n[0],last=n.pop()!;
    if(n.length){
      let i=0;
      while(i*2+1<n.length){
        let child=i*2+1;
        if(child+1<n.length&&compare(n[child+1],n[child])<0)child++;
        if(compare(last,n[child])<=0)break;
        n[i]=n[child];i=child;
      }
      n[i]=last;
    }
    return result;
  }
}

/** Immutable planar navigation graph derived from the same wall proxies as the player.
 * A* is only requested by decision ticks; actual segment movement uses continuous clearance. */
export class NavigationGrid implements NavigationPort {
  readonly cellSize:number;
  readonly clearance:number;
  private readonly bounds:Bounds2;
  private readonly obstacles:Bounds2[];
  private readonly width:number;
  private readonly height:number;
  private readonly free:Uint8Array;
  private readonly edgeMask:Uint8Array;
  private readonly edgesCached:Uint8Array;
  private readonly originX:number;
  private readonly originZ:number;
  constructor(bounds:Bounds2,colliders:readonly Bounds2[],options:GridOptions={}){
    this.cellSize=options.cellSize??.8;this.clearance=options.clearance??.4;
    if(!validBounds(bounds)||!Number.isFinite(this.cellSize)||this.cellSize<=0||!Number.isFinite(this.clearance)||this.clearance<0)
      throw new Error('Invalid navigation grid options');
    if(colliders.some(box=>!validBounds(box)))throw new Error('Invalid navigation collider');
    const c=this.clearance;
    this.bounds={minX:bounds.minX+c,maxX:bounds.maxX-c,minZ:bounds.minZ+c,maxZ:bounds.maxZ-c};
    if(!validBounds(this.bounds))throw new Error('Navigation clearance exceeds world');
    this.obstacles=colliders.map(b=>({minX:b.minX-c,maxX:b.maxX+c,minZ:b.minZ-c,maxZ:b.maxZ+c}));
    this.originX=this.bounds.minX;this.originZ=this.bounds.minZ;
    this.width=Math.floor((this.bounds.maxX-this.originX)/this.cellSize+EPS)+1;
    this.height=Math.floor((this.bounds.maxZ-this.originZ)/this.cellSize+EPS)+1;
    const count=this.width*this.height;
    if(count>100_000)throw new Error('Navigation grid exceeds 100,000 nodes; increase cell size or chunk region');
    this.free=new Uint8Array(count);this.edgeMask=new Uint8Array(count);this.edgesCached=new Uint8Array(count);
    for(let id=0;id<count;id++)this.free[id]=Number(this.isWalkable(this.point(id)));
  }
  get nodeCount(){return this.free.length}
  isWalkable(p:Vec3):boolean {
    if(!finitePosition(p)||p[0]<this.bounds.minX-EPS||p[0]>this.bounds.maxX+EPS||p[2]<this.bounds.minZ-EPS||p[2]>this.bounds.maxZ+EPS)return false;
    return !this.obstacles.some(b=>p[0]>=b.minX&&p[0]<=b.maxX&&p[2]>=b.minZ&&p[2]<=b.maxZ);
  }
  canTraverse(from:Vec3,to:Vec3):boolean {
    if(!this.isWalkable(from)||!this.isWalkable(to))return false;
    return !this.obstacles.some(b=>intersects(from,to,b));
  }
  /** Exact free position if possible; otherwise nearest grid point within a finite search radius. */
  nearestWalkable(p:Vec3,maxDistance=3):Vec3|null{
    if(!finitePosition(p)||!Number.isFinite(maxDistance)||maxDistance<0)return null;
    if(this.isWalkable(p))return [p[0],0,p[2]];
    const nearest=this.nearestNode(p,maxDistance,false);
    return nearest===null?null:this.point(nearest);
  }
  private point(id:number):Vec3 {return [this.originX+(id%this.width)*this.cellSize,0,this.originZ+Math.floor(id/this.width)*this.cellSize]}
  private nearestNode(p:Vec3,maxDistance:number,visible:boolean):number|null {
    const x=Math.round((p[0]-this.originX)/this.cellSize),z=Math.round((p[2]-this.originZ)/this.cellSize);
    const radius=Math.min(Math.max(this.width,this.height),Math.ceil(maxDistance/this.cellSize)+1);
    let best:number|null=null,min=maxDistance+EPS;
    for(let iz=Math.max(0,z-radius);iz<=Math.min(this.height-1,z+radius);iz++){
      for(let ix=Math.max(0,x-radius);ix<=Math.min(this.width-1,x+radius);ix++){
        const id=iz*this.width+ix;if(!this.free[id])continue;
        const q=this.point(id),d=distance(p,q);
        if(d>min||d>maxDistance+EPS||(visible&&!this.canTraverse(p,q)))continue;
        if(best===null||d<min-EPS||(Math.abs(d-min)<EPS&&id<best)){best=id;min=d}
      }
    }
    return best;
  }
  private neighbors(id:number):number {
    if(this.edgesCached[id])return this.edgeMask[id];
    const x=id%this.width,z=Math.floor(id/this.width),p=this.point(id);
    let mask=0;
    directions.forEach(([dx,dz],i)=>{
      const nx=x+dx,nz=z+dz;
      if(nx<0||nx>=this.width||nz<0||nz>=this.height)return;
      const next=nz*this.width+nx;
      if(this.free[next]&&this.canTraverse(p,this.point(next)))mask|=1<<i;
    });
    this.edgeMask[id]=mask;this.edgesCached[id]=1;return mask;
  }
  /** Returned waypoints exclude the start; include the exact (walkable) goal. Null is safely unreachable. */
  route(from:Vec3,to:Vec3):Vec3[]|null {
    if(!this.isWalkable(from)||!this.isWalkable(to))return null;
    const goal:Vec3=[to[0],0,to[2]];
    if(this.canTraverse(from,goal))return [goal];
    const start=this.nearestNode(from,this.cellSize*3,true),end=this.nearestNode(goal,this.cellSize*3,true);
    if(start===null||end===null)return null;
    const g=new Float64Array(this.free.length).fill(Infinity),parent=new Int32Array(this.free.length).fill(-1);
    const queue=new MinHeap(),h=(id:number)=>distance(this.point(id),this.point(end));
    g[start]=0;queue.push({id:start,g:0,h:h(start),f:h(start)});
    while(queue.size){
      const node=queue.pop();if(node.g>g[node.id]+EPS)continue;
      if(node.id===end){
        const path:Vec3[]=[goal];let id=end;
        while(id!==-1){path.push(this.point(id));id=parent[id]}
        path.reverse();
        return this.smooth(from,path);
      }
      const mask=this.neighbors(node.id);
      directions.forEach(([dx,dz],i)=>{
        if(!(mask&(1<<i)))return;
        const next=node.id+dx+dz*this.width,cost=node.g+Math.hypot(dx,dz)*this.cellSize;
        if(cost+EPS>=g[next])return;
        const heuristic=h(next);g[next]=cost;parent[next]=node.id;
        queue.push({id:next,g:cost,h:heuristic,f:cost+heuristic});
      });
    }
    return null;
  }
  private smooth(start:Vec3,path:Vec3[]):Vec3[]{
    const result:Vec3[]=[];let from=start,index=0;
    while(index<path.length){
      let last=path.length-1;
      while(last>index&&!this.canTraverse(from,path[last]))last--;
      from=path[last];result.push(from);index=last+1;
    }
    return result;
  }
}
