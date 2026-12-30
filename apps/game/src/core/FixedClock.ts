export class FixedClock {
  private accumulator=0;
  paused=false;
  constructor(readonly step=1/60,readonly maxSteps=5){}
  tick(dt:number,update:(dt:number)=>void):number {
    if(this.paused){this.accumulator=0;return 0;}
    this.accumulator+=Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0));
    let steps=0;
    while(this.accumulator+1e-9>=this.step && steps<this.maxSteps){update(this.step);this.accumulator-=this.step;steps++;}
    if(steps===this.maxSteps && this.accumulator>=this.step)this.accumulator%=this.step;
    return Math.max(0,this.accumulator/this.step);
  }
  reset(){this.accumulator=0}
}
