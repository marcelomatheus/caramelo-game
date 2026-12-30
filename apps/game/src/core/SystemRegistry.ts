import type { GameSystem } from '@caramelo/shared';
import { FixedClock } from './FixedClock';
export class SystemRegistry {
  readonly clock=new FixedClock();
  private systems:GameSystem[]=[];
  private active=false;
  private disposed=false;
  async add(system:GameSystem){
    if(this.disposed)throw Error('Registry disposed');
    try{await system.init();if(this.disposed){system.dispose();return}this.systems.push(system);}
    catch(error){system.dispose();throw error;}
  }
  start(){if(this.disposed)throw Error('Registry disposed');this.active=true}
  frame(dt:number){
    if(!this.active || this.disposed)return;
    const alpha=this.clock.tick(dt,step=>{for(const s of this.systems)s.fixedUpdate?.(step)});
    if(!this.clock.paused)for(const s of this.systems)s.renderUpdate?.(dt,alpha);
  }
  dispose(){if(this.disposed)return;this.disposed=true;this.active=false;for(const system of this.systems.reverse())system.dispose();this.systems=[];}
}
