import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as pc from 'playcanvas';
import './style.css';

function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState('Preparando o motor 3D…');
  useEffect(() => {
    let disposed = false;
    let app: pc.Application | undefined;
    const init = async () => {
      if (!canvas.current) return;
      const device = await pc.createGraphicsDevice(canvas.current, { deviceTypes: [pc.DEVICETYPE_WEBGPU, pc.DEVICETYPE_WEBGL2], alpha:false, antialias:true });
      if (disposed || !canvas.current) { device.destroy(); return; }
      app = new pc.Application(canvas.current, {graphicsDevice:device});
      app.setCanvasResolution(pc.RESOLUTION_AUTO);
      app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
      const camera = new pc.Entity('Camera');
      camera.addComponent('camera',{clearColor:new pc.Color(0.75,0.87,0.88),farClip:100});
      camera.setPosition(3,3,6); camera.lookAt(0,0,0); app.root.addChild(camera);
      const light = new pc.Entity('Sun');
      light.addComponent('light',{type:'directional',color:new pc.Color(1,0.89,0.72),intensity:2});
      light.setEulerAngles(45,30,0); app.root.addChild(light);
      app.scene.ambientLight = new pc.Color(.4,.4,.4);
      const sample = new pc.Entity('Fixture');
      sample.addComponent('render',{type:'box'});
      const material = new pc.StandardMaterial(); material.diffuse = new pc.Color(.72,.36,.13); material.update();
      sample.render!.meshInstances[0].material = material; app.root.addChild(sample);
      app.on('update',(dt:number)=>sample.rotate(0,24*dt,0));
      app.start();
      setStatus('Engine pronta — protótipo em desenvolvimento');
    };
    void init().catch((error:unknown)=> { if (!disposed) setStatus('Não foi possível iniciar a renderização 3D neste dispositivo. '+String(error)); });
    return () => { disposed=true; app?.destroy(); };
  }, []);
  return <main><canvas ref={canvas} aria-label="Cena 3D de Caramelo"/><div className="boot"><h1>Caramelo</h1><p>O caminho de casa</p><small>{status}</small></div></main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
