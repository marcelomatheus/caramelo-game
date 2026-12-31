export type DogPose='idle'|'sniff'|'bark'|'jump'|'happy'|'land'|'carry';
export type BodyState='locomotion'|'jump'|'land';
export type ExpressionState='idle'|'sniff'|'bark'|'carry'|'react';
export type AnimationIntent={speed:number;body:BodyState;expression:ExpressionState;expressionWeight:number;restartExpression:boolean};

export const GAIT_POINTS=[{name:'idle',point:0},{name:'walk',point:1.35},{name:'trot',point:3.35},{name:'run',point:6.5}] as const;
const clampSpeed=(speed:number)=>Number.isFinite(speed)?Math.max(0,Math.min(6.5,speed)):0;

/** Visual intent only: never changes controller position/heading or mission state.
 * Jump/land supersede upper-body actions; bark is an edge-triggered, bounded action.
 * Persistent sniff/carry do not stop locomotion. */
export class DogAnimationIntent {
  private previousPose:DogPose='idle';
  private body:BodyState='locomotion';
  private landRemaining=0;
  private barkRemaining=0;
  private reactRemaining=0;

  step(dt:number,speed:number,pose:DogPose):AnimationIntent {
    const elapsed=Number.isFinite(dt)?Math.min(Math.max(dt,0),.25):0;
    const edge=pose!==this.previousPose;
    const movement=clampSpeed(speed);
    this.landRemaining=Math.max(0,this.landRemaining-elapsed);
    this.barkRemaining=Math.max(0,this.barkRemaining-elapsed);
    this.reactRemaining=Math.max(0,this.reactRemaining-elapsed);
    let triggered:ExpressionState|undefined;

    if(pose==='jump'){
      this.body='jump';this.barkRemaining=0;this.reactRemaining=0;
    }else{
      if(this.body==='jump'||(pose==='land'&&edge)){
        this.body='land';this.landRemaining=.34;this.barkRemaining=0;this.reactRemaining=0;
      }else if(this.body==='land'&&this.landRemaining===0){
        this.body='locomotion';
      }
      if(this.body==='locomotion'&&edge){
        if(pose==='bark'){this.barkRemaining=.75;triggered='bark';}
        if(pose==='happy'){this.reactRemaining=1;triggered='react';}
      }
    }

    let expression:ExpressionState='idle';
    if(this.body==='locomotion'){
      if(this.barkRemaining>0)expression='bark';
      else if(pose==='sniff')expression='sniff';
      else if(pose==='carry')expression='carry';
      else if(pose==='happy'&&this.reactRemaining>0)expression='react';
    }
    this.previousPose=pose;
    return {
      speed:movement,body:this.body,expression,
      expressionWeight:expression==='idle'?0:expression==='sniff'&&movement>3.35?.65:1,
      restartExpression:triggered===expression,
    };
  }
}
