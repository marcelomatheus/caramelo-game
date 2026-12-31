/** A radial dead zone avoids drift. Positive Y means forward, just like WASD. */
export function joystickVector(dx:number,dy:number,radius:number,deadZone=.12):{x:number;y:number}{
  if(![dx,dy,radius,deadZone].every(Number.isFinite)||radius<=0)return {x:0,y:0};
  const distance=Math.hypot(dx,dy),threshold=Math.max(0,Math.min(.9,deadZone));
  if(distance<=radius*threshold||distance<1e-6)return {x:0,y:0};
  const strength=Math.min(1,(distance/radius-threshold)/(1-threshold));
  return {x:dx/distance*strength,y:-dy/distance*strength};
}
