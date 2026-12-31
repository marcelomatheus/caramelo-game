import type { InputFrame } from '@caramelo/shared';
const actions=new Set(['Space','KeyF','KeyQ','KeyE']);
const supported=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','ShiftLeft','ShiftRight','ControlLeft','ControlRight',...actions]);

/** Pure key state; action edges drain on snapshot, held movement persists. */
export class InputState {
  private held=new Set<string>();
  private edges=new Set<string>();
  private lookX=0;
  private lookY=0;
  key(code:string,pressed:boolean):boolean {
    if(!supported.has(code))return false;
    if(pressed){
      if(!this.held.has(code)&&actions.has(code))this.edges.add(code);
      this.held.add(code);
    }else this.held.delete(code);
    return true;
  }
  look(x:number,y:number){this.lookX+=x;this.lookY+=y}
  clear(){this.held.clear();this.edges.clear();this.lookX=0;this.lookY=0}
  snapshot():InputFrame {
    const has=(...keys:string[])=>keys.some(k=>this.held.has(k));
    let moveX=Number(has('KeyD','ArrowRight'))-Number(has('KeyA','ArrowLeft'));
    let moveY=Number(has('KeyW','ArrowUp'))-Number(has('KeyS','ArrowDown'));
    const mag=Math.hypot(moveX,moveY);
    if(mag>1){moveX/=mag;moveY/=mag}
    const snapshot={moveX,moveY,lookX:this.lookX,lookY:this.lookY,sprint:has('ShiftLeft','ShiftRight'),sneak:has('ControlLeft','ControlRight'),
      jump:this.edges.has('Space'),bark:this.edges.has('KeyF'),sniff:this.edges.has('KeyQ'),interact:this.edges.has('KeyE')};
    this.edges.clear();this.lookX=0;this.lookY=0;
    return snapshot;
  }
}

/** Mouse drag or pointer lock orbits camera; listeners are removed once on disposal. */
export class KeyboardInput extends InputState {
  private dragging=false;
  private initialized=false;
  constructor(private canvas:HTMLCanvasElement){super()}
  private keyDown=(event:KeyboardEvent)=>{
    const target=event.target as HTMLElement|null;
    if(target?.matches?.('input,textarea,select,[contenteditable=true]')||(event.code==='Space'&&target?.closest?.('button')))return;
    if(event.ctrlKey && event.code!=='ControlLeft' && event.code!=='ControlRight' && !['KeyW','KeyA','KeyS','KeyD'].includes(event.code))return;
    if(this.key(event.code,true))event.preventDefault();
  };
  private keyUp=(event:KeyboardEvent)=>{this.key(event.code,false)};
  private pointerDown=(event:PointerEvent)=>{if(event.button===0){this.dragging=true;this.canvas.setPointerCapture?.(event.pointerId)}};
  private pointerUp=()=>{this.dragging=false};
  private pointerMove=(event:PointerEvent)=>{
    if(this.dragging || document.pointerLockElement===this.canvas)this.look(event.movementX,event.movementY);
  };
  private blur=()=>{this.dragging=false;this.clear()};
  init(){
    if(this.initialized)return;this.initialized=true;
    window.addEventListener('keydown',this.keyDown);window.addEventListener('keyup',this.keyUp);
    this.canvas.addEventListener('pointerdown',this.pointerDown);window.addEventListener('pointerup',this.pointerUp);
    window.addEventListener('pointercancel',this.pointerUp);window.addEventListener('pointermove',this.pointerMove);
    window.addEventListener('blur',this.blur);
  }
  dispose(){
    if(!this.initialized)return;this.initialized=false;
    window.removeEventListener('keydown',this.keyDown);window.removeEventListener('keyup',this.keyUp);
    this.canvas.removeEventListener('pointerdown',this.pointerDown);window.removeEventListener('pointerup',this.pointerUp);
    window.removeEventListener('pointercancel',this.pointerUp);window.removeEventListener('pointermove',this.pointerMove);
    window.removeEventListener('blur',this.blur);this.blur();
  }
}
