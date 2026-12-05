export class Sound {
  constructor(){this.enabled=true;this.ctx=null;this.nextBeat=0;this.beat=0;}
  async unlock(){try{this.ctx??=new (window.AudioContext||window.webkitAudioContext)();await this.ctx.resume();}catch{}}
  tone(freq,duration=.1,type='sine',gain=.05,slide=1,when=0){if(!this.ctx||!this.enabled)return;const c=this.ctx,t=c.currentTime+when,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,freq*slide),t+duration);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+duration+.02);}
  noise(duration=.08,gain=.07,freq=1600){if(!this.ctx||!this.enabled)return;const c=this.ctx,b=c.createBuffer(1,c.sampleRate*duration,c.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/a.length,2);const s=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter();s.buffer=b;f.type='lowpass';f.frequency.value=freq;g.gain.value=gain;s.connect(f);f.connect(g);g.connect(c.destination);s.start();}
  play(name){
    if(name==='hit'){this.noise(.09,.16,2800);this.tone(150,.10,'triangle',.13,.25);this.tone(700,.06,'square',.018,.3);}
    if(name==='slash'){this.noise(.15,.09,4400);this.tone(350,.16,'triangle',.035,.35);}
    if(name==='dash'){this.noise(.22,.07,900);}
    if(name==='hurt'){this.noise(.22,.15,600);this.tone(80,.25,'sawtooth',.04,.5);}
    if(name==='ult'){this.tone(90,1.4,'sawtooth',.08,3);[220,330,440,660].forEach((f,i)=>this.tone(f,.9,'triangle',.03,1,i*.11));}
    if(name==='clear'){[261.63,329.63,392,523.25,659.25].forEach((f,i)=>this.tone(f,.7,'triangle',.05,1,i*.13));}
    if(name==='select'){this.tone(660,.08,'sine',.045,1.5);}
    if(name==='boss'){this.tone(55,1.5,'sawtooth',.05,.5);this.noise(.8,.09,500);}
  }
  music(active,boss=false){if(!this.ctx||!this.enabled||!active)return;const t=this.ctx.currentTime;if(t<this.nextBeat)return;this.nextBeat=t+.27;const seq=[0,7,12,7,3,10,15,10,5,12,17,12,3,10,15,7];const f=110*Math.pow(2,seq[this.beat%16]/12);this.tone(f,.38,'triangle',.017,1);if(this.beat%4===0){this.tone(boss?48:55,.25,'sine',.065,.25);this.tone(55*Math.pow(2,[0,3,5,3][Math.floor(this.beat/16)%4]/12),1,'sine',.025,1);}if(this.beat%2)this.noise(.03,.013,3500);this.beat++;}
  suspend(){this.ctx?.suspend();}
}
