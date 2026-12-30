type Entry<T>={refs:number; promise:Promise<T>;value?:T};
export class AssetCache<T>{
  private entries = new Map<string,Entry<T>>();
  constructor(private readonly load:(id:string)=>Promise<T>,private readonly unload:(v:T)=>void){}
  acquire(id:string):Promise<T>{
    const old=this.entries.get(id);
    if(old){old.refs++;return old.promise}
    const entry:Entry<T>={refs:1,promise:Promise.resolve(undefined as T)};
    entry.promise=Promise.resolve().then(()=>this.load(id)).then(value=>{
      if(this.entries.get(id)!==entry||entry.refs===0){this.unload(value);return value}
      entry.value=value;return value;
    },error=>{if(this.entries.get(id)===entry)this.entries.delete(id);throw error});
    this.entries.set(id,entry);return entry.promise;
  }
  release(id:string){const e=this.entries.get(id);if(!e)return;if(--e.refs<=0){this.entries.delete(id);if(e.value!==undefined)this.unload(e.value)}}
  dispose(){for(const key of [...this.entries.keys()]){const e=this.entries.get(key)!;e.refs=1;this.release(key)}}
}
