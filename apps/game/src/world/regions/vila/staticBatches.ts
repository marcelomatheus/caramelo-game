/** Renderer-independent triangle batching; geometry stays in world space. */
export type V=[number,number,number];
type Color=readonly [number,number,number];
export const VILLAGE_CELL_SIZE=16;
type Batch={key:string;positions:number[];normals:number[];colors:number[];indices:number[];shadow:boolean};

/**
 * A shared lit material plus vertex colors removes the material split. Limit
 * each batch to a spatial cell to retain frustum culling. Long primitives
 * (ground and roads) are placed in a separate bucket, so their large bounds
 * do not invalidate culling for detailed, local meshes.
 */
export function villageBatchKey(a:V,b:V,c:V,shadow:boolean):string {
  const spanX=Math.max(a[0],b[0],c[0])-Math.min(a[0],b[0],c[0]);
  const spanZ=Math.max(a[2],b[2],c[2])-Math.min(a[2],b[2],c[2]);
  const cell=spanX>VILLAGE_CELL_SIZE||spanZ>VILLAGE_CELL_SIZE?'global':
    `${Math.floor((a[0]+b[0]+c[0])/3/VILLAGE_CELL_SIZE)}:${Math.floor((a[2]+b[2]+c[2])/3/VILLAGE_CELL_SIZE)}`;
  return cell+(shadow?'|shadow':'|detail');
}
export class VillageBatches {
  private buffers=new Map<string,Batch>();
  private colors=new Map<string,Color>();
  constructor(private resolveColor:(material:string)=>Color){}
  triangle(material:string,shadow:boolean,a:V,b:V,c:V):void {
    const v1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const n=[v1[1]*v2[2]-v1[2]*v2[1],v1[2]*v2[0]-v1[0]*v2[2],v1[0]*v2[1]-v1[1]*v2[0]];
    const l=Math.hypot(...n);if(l<1e-7)return;
    const key=villageBatchKey(a,b,c,shadow);
    // Guard the 16-bit index budget so this geometry is portable across devices
    // and remains inexpensive to submit. Overflow creates a sibling cell.
    let id=key,part=0,buffer=this.buffers.get(id);
    while(buffer&&buffer.positions.length/3+3>65535){id=key+'|'+(++part);buffer=this.buffers.get(id);}
    if(!buffer){buffer={key:id,positions:[],normals:[],colors:[],indices:[],shadow};this.buffers.set(id,buffer);}
    let color=this.colors.get(material);if(!color){color=this.resolveColor(material);this.colors.set(material,color);}
    const i=buffer.positions.length/3;
    buffer.positions.push(...a,...b,...c);
    for(let j=0;j<3;j++){buffer.normals.push(n[0]/l,n[1]/l,n[2]/l);buffer.colors.push(...color,1);}
    buffer.indices.push(i,i+1,i+2);
  }
  values(){return this.buffers.values()}
  clear(){this.buffers.clear();this.colors.clear()}
}
