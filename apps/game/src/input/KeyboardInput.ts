import type { InputFrame } from '@caramelo/shared';
type TouchAction='jump'|'bark'|'sniff'|'interact';
const touchCodes:Record<TouchAction,string>={jump:'Space',bark:'KeyF',sniff:'KeyQ',interact:'KeyE'};
const actions=new Set(['Space','KeyF','KeyQ','KeyE']);
const supported=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','ShiftLeft','ShiftRight','ControlLeft','ControlRight',...actions]);

/** Pure key state; action edges drain on snapshot, held movement persists. */
export class InputState {
  private held=new Set<string>();
  private edges=new Set<string>();
  private lookX=0;
  private lookY=0;
  private touchX=0;private touchY=0;private touchSprint=false;private touchEdges=new Set<string>();
  key(code:string,pressed:boolean):boolean {
    if(!supported.has(code))return false;
    if(pressed){
      if(!this.held.has(code)&&actions.has(code))this.edges.add(code);
      this.held.add(code);
    }else this.held.delete(code);
    return true;
  }
  look(x:number,y:number){this.lookX+=x;this.lookY+=y}
  setTouchMove(x:number,y:number){
    if(!Number.isFinite(x)||!Number.isFinite(y)){this.touchX=0;this.touchY=0;return}
    const mag=Math.max(1,Math.hypot(x,y));this.touchX=x/mag;this.touchY=y/mag;
  }
  setTouchSprint(active:boolean){this.touchSprint=active}
  touchAction(action:TouchAction){this.touchEdges.add(touchCodes[action])}
  clearTouch(){this.touchX=0;this.touchY=0;this.touchSprint=false;this.touchEdges.clear()}
  clear(){this.held.clear();this.edges.clear();this.lookX=0;this.lookY=0;this.clearTouch()}
  snapshot():InputFrame {
    const has=(...keys:string[])=>keys.some(k=>this.held.has(k));
    let moveX=Number(has('KeyD','ArrowRight'))-Number(has('KeyA','ArrowLeft'))+this.touchX;
    let moveY=Number(has('KeyW','ArrowUp'))-Number(has('KeyS','ArrowDown'))+this.touchY;
    const mag=Math.hypot(moveX,moveY);
    if(mag>1){moveX/=mag;moveY/=mag}
    const snapshot={moveX,moveY,lookX:this.lookX,lookY:this.lookY,sprint:has('ShiftLeft','ShiftRight')||this.touchSprint,sneak:has('ControlLeft','ControlRight'),
      jump:(this.edges.has('Space')||this.touchEdges.has('Space')),bark:(this.edges.has('KeyF')||this.touchEdges.has('KeyF')),sniff:(this.edges.has('KeyQ')||this.touchEdges.has('KeyQ')),interact:(this.edges.has('KeyE')||this.touchEdges.has('KeyE'))};
    this.edges.clear();this.touchEdges.clear();this.lookX=0;this.lookY=0;
    return snapshot;
  }
}

/** Mouse drag or pointer lock orbits camera; listeners are removed once on disposal. */
export class KeyboardInput extends InputState {
  private pointerId:number|null=null;
  private initialized=false;
  constructor(private canvas:HTMLCanvasElement){super()}
  private keyDown=(event:KeyboardEvent)=>{
    const target=event.target as HTMLElement|null;
    if(target?.matches?.('input,textarea,select,[contenteditable=true]')||(event.code==='Space'&&target?.closest?.('button')))return;
    if(event.ctrlKey && event.code!=='ControlLeft' && event.code!=='ControlRight' && !['KeyW','KeyA','KeyS','KeyD'].includes(event.code))return;
    if(this.key(event.code,true))event.preventDefault();
  };
  private keyUp=(event:KeyboardEvent)=>{this.key(event.code,false)};
  private pointerDown=(event:PointerEvent)=>{if(event.button===0&&this.pointerId===null){this.pointerId=event.pointerId;this.canvas.setPointerCapture?.(event.pointerId)}};
  private pointerUp=(event:PointerEvent)=>{if(event.pointerId===this.pointerId)this.pointerId=null};
  private pointerMove=(event:PointerEvent)=>{
    if(this.pointerId===event.pointerId || document.pointerLockElement===this.canvas)this.look(event.movementX,event.movementY);
  };
  private blur=()=>{this.pointerId=null;this.clear()};
  init(){
    if(this.initialized)return;this.initialized=true;
    window.addEventListener('keydown',this.keyDown);window.addEventListener('keyup',this.keyUp);
    this.canvas.addEventListener('pointerdown',this.pointerDown);this.canvas.addEventListener('lostpointercapture',this.pointerUp);window.addEventListener('pointerup',this.pointerUp);
    window.addEventListener('pointercancel',this.pointerUp);window.addEventListener('pointermove',this.pointerMove);
    window.addEventListener('blur',this.blur);
  }
  dispose(){
    if(!this.initialized)return;this.initialized=false;
    window.removeEventListener('keydown',this.keyDown);window.removeEventListener('keyup',this.keyUp);
    this.canvas.removeEventListener('pointerdown',this.pointerDown);this.canvas.removeEventListener('lostpointercapture',this.pointerUp);window.removeEventListener('pointerup',this.pointerUp);
    window.removeEventListener('pointercancel',this.pointerUp);window.removeEventListener('pointermove',this.pointerMove);
    window.removeEventListener('blur',this.blur);this.blur();
  }
}
