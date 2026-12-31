/** Original synthesized non-musical UI/action cues. No external audio files. */
export class Effects {
  private audio:AudioContext|undefined;
  private gain:GainNode|undefined;
  private value=.35;
  unlock(){try{if(!this.audio){this.audio=new AudioContext();this.gain=this.audio.createGain();this.gain.gain.value=this.value;this.gain.connect(this.audio.destination)}void this.audio.resume()}catch{/* audio optional */}}
  volume(v:number){this.value=Math.max(0,Math.min(1,v));if(this.gain)this.gain.gain.value=this.value}
  sound(kind:'bark'|'sniff'|'pick'|'success'|'jump'){
    if(!this.audio||!this.gain)return;
    const a=this.audio,t=a.currentTime,o=a.createOscillator(),g=a.createGain();
    const [from,to,length,amp]=kind==='bark'?[165,78,.18,.16]:kind==='sniff'?[350,180,.09,.045]:kind==='jump'?[100,220,.11,.08]:kind==='pick'?[260,410,.12,.08]:[460,720,.18,.08];
    o.type=kind==='bark'?'sawtooth':'sine';o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+length);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amp,t+.024);g.gain.exponentialRampToValueAtTime(.0001,t+length);
    o.connect(g);g.connect(this.gain);o.start();o.stop(t+length+.025);o.onended=()=>{o.disconnect();g.disconnect()};
  }
  dispose(){if(this.audio)void this.audio.close().catch(()=>{});}
}
