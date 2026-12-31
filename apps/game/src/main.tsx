import React, {useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import type {Quality} from '@caramelo/shared';
import {createRuntime} from './engine/runtime';
import {GameSession,type GameView} from './integration/GameSession';
import {readSettings,writeSettings} from './persistence/settings';
import {TouchControls} from './input/mobile/TouchControls';
import './style.css';

function Paw({size=24}:{size?:number}) {
  return <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" fill="currentColor"><ellipse cx="6.9" cy="12" rx="3.6" ry="4.5" transform="rotate(-20 7 12)"/><ellipse cx="13" cy="6.5" rx="3.3" ry="4.7"/><ellipse cx="20" cy="6.5" rx="3.3" ry="4.7"/><ellipse cx="26" cy="12" rx="3.6" ry="4.5" transform="rotate(20 26 12)"/><path d="M16 14c-4.3 0-5.1 4.1-8.6 7C2.7 25 8.8 31 16 27.2c7.2 3.8 13.3-2.2 8.6-6.2-3.5-2.9-4.3-7-8.6-7Z"/></svg>;
}
function App(){
  const canvas=useRef<HTMLCanvasElement>(null),session=useRef<GameSession|undefined>(undefined);
  const [view,setView]=useState<GameView|null>(null),[error,setError]=useState(''),[settings,setSettings]=useState(false),[preferences,setPreferences]=useState(readSettings);
  const preferencesRef=useRef(preferences);
  const root=useRef<HTMLElement>(null);
  useEffect(()=>{
    let disposed=false;let cleanup:()=>void=()=>{};
    const init=async()=>{
      if(!canvas.current)return;
      const rt=await createRuntime(canvas.current,preferencesRef.current.quality);
      if(disposed){rt.destroy();return}
      cleanup=()=>rt.destroy();
      const game=new GameSession(rt,value=>{if(!disposed)setView(value)});
      session.current=game;
      await rt.systems.add(game);
      game.setQuality(preferencesRef.current.quality);game.setVolume(preferencesRef.current.volume);
      if(disposed){rt.destroy();return}
      rt.systems.start();rt.app.start();
      if(import.meta.env.DEV){Object.assign(window,{__caramelo:game,__carameloInspect:()=>({view:document.querySelector('main')?.dataset,player:game})})}
    };
    void init().catch((cause:unknown)=>{if(!disposed){setError(String(cause));cleanup()}});
    return()=>{disposed=true;session.current=undefined;cleanup();};
  },[]);
  const mode=view?.mode??'menu';
  const [touch,setTouch]=useState(()=>typeof matchMedia!=='undefined'&&matchMedia('(any-pointer: coarse)').matches);
  useEffect(()=>{const mq=matchMedia('(any-pointer: coarse)');const changed=()=>setTouch(mq.matches);mq.addEventListener('change',changed);return()=>mq.removeEventListener('change',changed)},[]);
  const changePreferences=(next:typeof preferences)=>{preferencesRef.current=next;setPreferences(next);writeSettings(next)};
  const chooseQuality=(q:Quality)=>{changePreferences({...preferencesRef.current,quality:q});session.current?.setQuality(q)};
  const chooseVolume=(volume:number)=>{changePreferences({...preferencesRef.current,volume});session.current?.setVolume(volume)};
  useEffect(()=>{
    const dialog=root.current?.querySelector<HTMLElement>('[role="dialog"]');
    if(dialog){dialog.querySelector<HTMLElement>('button')?.focus()}
    else if(mode==='playing'){canvas.current?.focus({preventScroll:true})}
  },[mode]);
  const keepDialogFocus=(event:React.KeyboardEvent<HTMLElement>)=>{
    if(event.key!=='Tab')return;
    const dialog=root.current?.querySelector<HTMLElement>('[role="dialog"]');
    if(!dialog)return;
    const focusable=Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),select:not([disabled])'));
    const first=focusable[0],last=focusable.at(-1);if(!first||!last)return;
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
  };
  return <main className={touch?"touch-device":undefined} ref={root} onKeyDown={keepDialogFocus} data-mode={mode} data-step={view?.step??0} data-x={view?.position[0]??0} data-z={view?.position[2]??0} data-target-x={view?.target[0]??0} data-target-z={view?.target[2]??0}>
    <canvas ref={canvas} tabIndex={-1} aria-label="Mundo 3D de Santa Aurora"/>
    {!view && !error && <div className="loading scene-fade"><Paw size={44}/><h1>Caramelo</h1><span>Preparando Santa Aurora…</span><div className="load-line"/></div>}
    {error && <div className="loading"><Paw size={42}/><h2>Não foi possível iniciar o mundo 3D.</h2><p>Experimente outro navegador com WebGL 2 ou WebGPU disponível.</p><small>{error}</small><button className="primary" onClick={()=>location.reload()}>Tentar novamente</button></div>}
    {view && mode==='menu' && <div className="menu scene-fade">
      <div className="menu-panel">
        <div className="brand"><Paw size={24}/> <span>SANTA AURORA · MINAS GERAIS</span></div>
        <h1>Caramelo<span>O caminho de casa</span></h1>
        <p className="intro">Toda rua tem uma história. Toda história tem alguém esperando por você.</p>
        <div className="menu-actions">
          {view.hasSave && <button className="primary" onClick={()=>session.current?.start(true)}>Continuar aventura <b>›</b></button>}
          <button className={view.hasSave?'secondary':'primary'} onClick={()=>session.current?.start(false)}>{view.hasSave?'Novo jogo':'Começar aventura'} <b>›</b></button>
          <button className="secondary" onClick={()=>setSettings(x=>!x)}>Configurações</button>
        </div>
        {settings && <Settings quality={view.quality} setQuality={chooseQuality} volume={preferences.volume} setVolume={chooseVolume}/>}
        <div className="menu-note"><span className="live-dot"/> Protótipo jogável · v0.0.1 <span>•</span> {view.backend.toUpperCase()}</div>
      </div>
      <div className="corner-tip"><span>W A S D</span> mover <span>SHIFT</span> correr <span>F</span> latir</div>
    </div>}
    {view && (mode==='playing'||mode==='pause') && <div className="hud">
      <div className="hud-top">
        <div className="objective" aria-label="Objetivo atual"><div className="chapter"><Paw size={16}/>{view.chapter}</div>
          <h2>{view.title}</h2><p>{view.description}</p>
          <div className="progress" role="progressbar" aria-label="Progresso da aventura" aria-valuemin={0} aria-valuemax={view.total} aria-valuenow={view.step}><div style={{width:`${(view.step/view.total)*100}%`}}/></div>
          <small>Objetivo {Math.min(view.step+1,view.total)} de {view.total}</small>
        </div>
        <div className="right-hud">
          <button className="icon-button" aria-label="Pausar" onClick={()=>session.current?.pause()}>Ⅱ</button>
          <div className="compass"><span className="direction" style={{transform:`rotate(${view.direction}rad)`}}>↑</span><div><b>{Math.ceil(view.distance)} m</b><small>Objetivo</small></div></div>
        </div>
      </div>
      {view.carrying && <div className="carrying-label" role="status">Na boca: {view.carrying}</div>}
      {view.sniff && <div className="scent-label"><Paw size={18}/> Faro ativo</div>}
      {view.toast && <div className="toast" role="status">{view.toast}</div>}
      <div className="hint"><span className="hint-icon">✦</span>{touch?view.hint.replace('W A S D','Joystick').replace('SHIFT ·','Correr ·').replace('F ·','Latir ·').replace('E ·','Interagir ·').replace('Q ·','Faro ·'):view.hint}</div>
      <div className="controls"><span><kbd>WASD</kbd> Mover</span><span><kbd>SHIFT</kbd> Correr</span><span><kbd>SPACE</kbd> Pular</span><span><kbd>F</kbd> Latir</span><span><kbd>Q</kbd> Faro</span><span><kbd>E</kbd> Interagir</span><span><kbd>Mouse</kbd> Arrastar câmera</span></div>
      {touch&&mode==='playing'&&<TouchControls onMove={(x,y)=>session.current?.touchMove(x,y)} onSprint={active=>session.current?.touchSprint(active)} onAction={action=>session.current?.touchAction(action)} onClear={()=>session.current?.clearTouch()}/>}
      {mode==='pause' && <div className="modal-shade"><div className="modal" role="dialog" aria-modal="true" aria-labelledby="pause-title"><Paw size={34}/><span className="eyebrow">SANTA AURORA</span><h2 id="pause-title">Uma pausa na aventura</h2><button className="primary" onClick={()=>session.current?.resume()}>Continuar</button><Settings quality={view.quality} setQuality={chooseQuality} volume={preferences.volume} setVolume={chooseVolume}/><button className="secondary" onClick={()=>session.current?.retry()}>Retomar último checkpoint</button><button className="secondary" onClick={()=>session.current?.menu()}>Menu principal</button></div></div>}
    </div>}
    {view && mode==='cinematic' && <div className="cinema-overlay"><div className="letterbox top"/><div className="letterbox bottom"/>{view.caption && <div className="subtitle">{view.caption}</div>}<button className="skip" onClick={()=>session.current?.skip()}>Pular cena <span>ESC</span></button></div>}
    {view && mode==='complete' && <div className="modal-shade ending"><div className="modal complete" role="dialog" aria-modal="true" aria-labelledby="complete-title"><Paw size={44}/><span className="eyebrow">CAPÍTULO 1 · CONCLUÍDO</span><h2 id="complete-title">Uma amizade<br/>improvável.</h2><p>Caramelo encontrou alguém que dividiu seu lanche — e, talvez, um lugar para chamar de casa.</p><p className="muted">A aventura de Santa Aurora continua. Esta é a primeira versão jogável.</p><button className="primary" onClick={()=>session.current?.start(false)}>Jogar novamente</button><button className="secondary" onClick={()=>session.current?.menu()}>Menu principal</button></div></div>}
  </main>;
}
function Settings({quality,setQuality,volume,setVolume}:{quality:Quality;setQuality:(v:Quality)=>void;volume:number;setVolume:(n:number)=>void}){
  return <div className="settings"><label>Qualidade gráfica<select aria-label="Qualidade gráfica" value={quality} onChange={e=>setQuality(e.target.value as Quality)}><option value="low">Leve</option><option value="medium">Equilibrada</option><option value="high">Alta</option></select></label><label>Volume <input aria-label="Volume" type="range" min="0" max="1" step=".05" value={volume} onChange={e=>setVolume(Number(e.target.value))}/></label></div>
}
createRoot(document.getElementById('root')!).render(<App/>);
