import {useEffect,useRef,useState,type PointerEvent} from 'react';
import {joystickVector} from './joystick';
export type TouchAction='jump'|'bark'|'sniff'|'interact';
interface Props {
  onMove(x:number,y:number):void;
  onSprint(active:boolean):void;
  onAction(action:TouchAction):void;
  onClear():void;
}
export function TouchControls({onMove,onSprint,onAction,onClear}:Props) {
  const [vector,setVector]=useState({x:0,y:0}),[sprint,setSprint]=useState(false);
  const pointer=useRef<number|null>(null), callbacks=useRef({onMove,onSprint,onClear});
  useEffect(()=>{callbacks.current={onMove,onSprint,onClear}},[onMove,onSprint,onClear]);
  useEffect(()=>{
    const reset=()=>{pointer.current=null;setVector({x:0,y:0});setSprint(false);callbacks.current.onClear()};
    window.addEventListener('blur',reset);
    return()=>{window.removeEventListener('blur',reset);callbacks.current.onClear()};
  },[]);
  const track=(event:PointerEvent<HTMLDivElement>)=>{
    const box=event.currentTarget.getBoundingClientRect();
    const next=joystickVector(event.clientX-box.left-box.width/2,event.clientY-box.top-box.height/2,box.width*.38);
    setVector(next);onMove(next.x,next.y);
  };
  const release=(event:PointerEvent<HTMLDivElement>)=>{
    if(pointer.current!==event.pointerId)return;
    pointer.current=null;setVector({x:0,y:0});onMove(0,0);
    if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
  };
  return <div className="touch-controls" aria-label="Controles de toque">
    <div className="touch-left">
      <button className="touch-sprint" type="button" aria-pressed={sprint} onClick={()=>{const next=!sprint;setSprint(next);onSprint(next)}}>Correr</button>
      <div className="touch-stick" role="group" aria-label="Joystick de movimento"
        onPointerDown={event=>{if(pointer.current!==null)return;event.preventDefault();pointer.current=event.pointerId;event.currentTarget.setPointerCapture(event.pointerId);track(event)}}
        onPointerMove={event=>{if(pointer.current===event.pointerId)track(event)}}
        onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
        <div className="stick-knob" style={{transform:`translate(${vector.x*30}px,${-vector.y*30}px)`}}/>
      </div>
    </div>
    <div className="touch-actions">
      <button type="button" onClick={()=>onAction('sniff')}><span>Faro</span></button>
      <button type="button" onClick={()=>onAction('bark')}><span>Latir</span></button>
      <button type="button" onClick={()=>onAction('interact')}><span>Interagir</span></button>
      <button type="button" onClick={()=>onAction('jump')}><span>Pular</span></button>
    </div>
  </div>;
}
