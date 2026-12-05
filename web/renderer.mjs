import {clamp,ROOMS} from './engine.mjs';
import {makeSlayerAtlas} from './slayer.mjs';
const defs={hero:{size:200,pivot:[95,122],scale:2.7,anims:{idle:8,run:8,attack1:6,attack2:6,'take-hit':4,death:6}},boss:{size:250,pivot:[132,167],scale:3.1,anims:{idle:8,run:8,attack1:8,attack2:8,'take-hit':3,death:7}},skeleton:{size:150,pivot:[76,101],scale:2.55,anims:{idle:4,walk:4,attack:8,'take-hit':4,death:4}},goblin:{size:150,pivot:[74,101],scale:2.9,anims:{idle:4,run:8,attack:8,'take-hit':4,death:4}},eye:{size:150,pivot:[78,97],scale:2.55,anims:{flight:8,attack:8,'take-hit':4,death:4}}};
export class Renderer{
 constructor(canvas,game){this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:false});this.g=game;this.images={};this.camera=0;this.particles=[];this.numbers=[];this.slashes=[];this.sparks=[];this.reduced=false;this.flash=0;this.cut=0;this.vw=1280;this.time=0;this.resize();this.floor=this.makeFloor();}
 async load(){defs.hero.pivot=[100,165];defs.hero.scale=1.4;const files=[];for(const [kind,d]of Object.entries(defs))for(const anim in d.anims){if(kind==='hero')this.images[kind+'/'+anim]=makeSlayerAtlas(anim,d.anims[anim]);else files.push([kind+'/'+anim,'assets/'+kind+'/'+anim+'.png']);}for(const name of ['crypt','town','mountains','clouds','sky'])files.push([name,'assets/world/'+name+'.png']);await Promise.all(files.map(([key,src])=>new Promise((res,rej)=>{const im=new Image();im.onload=()=>{this.images[key]=im;res();};im.onerror=()=>rej(Error(src));im.src=src;})));}
 resize(){const h=innerHeight,w=innerWidth;this.vw=w/h*720;const dpr=Math.min(devicePixelRatio||1,1.7);this.canvas.width=Math.round(w*dpr);this.canvas.height=Math.round(h*dpr);this.unit=this.canvas.height/720;}
 makeFloor(){const can=document.createElement('canvas');can.width=2048;can.height=250;const c=can.getContext('2d');c.fillStyle='#1d2a31';c.fillRect(0,0,2048,250);let seed=73;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);for(let row=0;row<8;row++){const h=22+row*2,y=row*29;for(let col=-1;col<22;col++){const x=col*104+(row%2)*52,v=Math.floor(rnd()*15);c.fillStyle=`rgb(${29+v},${41+v},${46+v})`;c.fillRect(x+2,y+2,100,h);c.strokeStyle='rgba(151,166,162,.12)';c.beginPath();c.moveTo(x+3,y+3);c.lineTo(x+100,y+3);c.stroke();c.strokeStyle='rgba(2,9,13,.5)';c.beginPath();c.moveTo(x+3,y+h);c.lineTo(x+102,y+h);c.stroke();if(rnd()>.64){c.strokeStyle='#17232b';c.beginPath();c.moveTo(x+30,y+3);c.lineTo(x+41,y+11);c.lineTo(x+34,y+19);c.stroke();}}}for(let i=0;i<2300;i++){const x=rnd()*2048,y=rnd()*250;c.fillStyle=rnd()>.5?'#34434a':'#17232b';c.fillRect(x,y,1+rnd()*3,1);}return can;}
 circle(x,y,r,color){const c=this.c;c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
 glow(x,y,r,color){const c=this.c,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
 event(e){
  if(e.type==='hit'){this.numbers.push({...e,life:1.0,max:1.0,vx:(Math.random()-.5)*40});this.burst(e.x,e.y,e.crit?'#ffd799':'#c3ffff',e.skill==='ult'?42:16);this.flash=e.skill==='ult'?.16:0;}
  if(e.type==='hurt'){this.numbers.push({...e,life:.9,max:.9,crit:false,hurt:true,vx:0});}
  if(e.type==='slash'){this.slashes.push({...e,life:e.name==='ult'?.8:.32,max:e.name==='ult'?.8:.32});}
  if(e.type==='kill')this.burst(e.x,e.y-40,'#d9b975',24);
  if(e.type==='eruption'){this.burst(e.x,e.y-20,'#ff8460',32);this.slashes.push({x:e.x,y:e.y,name:'eruption',life:.5,max:.5,face:1});}
  if(e.type==='awakening')this.cut=1.75;
  if(e.type==='room'){this.camera=0;this.particles=[];this.slashes=[];this.numbers=[];}
 }
 burst(x,y,color,n){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=80+Math.random()*320;this.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.25+Math.random()*.55,color,size:1+Math.random()*4});}if(this.particles.length>350)this.particles.splice(0,this.particles.length-350);}
 sprite(kind,state,age,x,y,face=1,scale=null,flash=false,alpha=1){const d=defs[kind];if(!d)return;const anim=d.anims[state]?state:kind==='eye'?'flight':'idle';const image=this.images[kind+'/'+anim];if(!image)return;const n=d.anims[anim],speed=anim.startsWith('attack')?15:anim==='death'?9:anim==='run'?12:8;let frame=Math.floor(age*speed);frame=anim==='death'?Math.min(frame,n-1):frame%n;const s=scale||d.scale,c=this.c;c.save();c.globalAlpha=alpha;c.translate(Math.round(x),Math.round(y));c.scale(face,1);c.drawImage(image,frame*d.size,0,d.size,d.size,-d.pivot[0]*s,-d.pivot[1]*s,d.size*s,d.size*s);if(flash){c.globalCompositeOperation='source-atop';/* flash is carried by impact sparks to avoid recoloring the entire scene */}c.restore();}
 background(room,cam){
  const c=this.c,w=this.vw,t=this.time;c.fillStyle='#0b161e';c.fillRect(0,0,w,720);
  if(room===0){
   const sky=this.images.sky;if(sky){c.drawImage(sky,0,0,w,430);const clouds=this.images.clouds;for(let x=-(((cam*.12+t*5)% (clouds.width*2)));x<w;x+=clouds.width*2)c.drawImage(clouds,x,0,clouds.width*2,448);const town=this.images.town;for(let x=-((cam*.3)%(town.width*2.1));x<w;x+=town.width*2.1)c.drawImage(town,x,180,town.width*2.1,town.height*2.1);}
   this.glow(w*.69-cam*.02,112,155,'rgba(125,192,202,.16)');this.circle(w*.69-cam*.02,112,37,'#bacdc8');this.circle(w*.69-cam*.02+10,102,35,'#0c1c27');
   c.fillStyle='rgba(7,15,23,.36)';c.fillRect(0,0,w,340);
   for(let x=90-(cam*.75%480);x<w+100;x+=480)this.arch(x,330,.75,false);
  }else{
   const bg=this.images.crypt,scale=1.7,bw=bg.width*scale;for(let x=-(cam*.62%bw)-300;x<w;x+=bw)c.drawImage(bg,x,-60,bw,bg.height*scale);
   c.fillStyle=room===2?'rgba(11,8,24,.28)':'rgba(9,21,35,.18)';c.fillRect(0,0,w,430);
   for(let x=180-(cam*.18%800);x<w+450;x+=800){c.save();c.globalAlpha=.08;c.fillStyle=room===2?'#c0a4f4':'#abe5f4';c.beginPath();c.moveTo(x,0);c.lineTo(x+45,0);c.lineTo(x+420,460);c.lineTo(x+70,460);c.fill();c.restore();}
  }
  c.drawImage(this.floor,-(cam%2048),330,2048,390);if(cam%2048>2048-w)c.drawImage(this.floor,2048-(cam%2048),330,2048,390);
  const shade=c.createLinearGradient(0,330,0,720);shade.addColorStop(0,'rgba(4,12,18,.6)');shade.addColorStop(.2,'transparent');shade.addColorStop(1,'rgba(1,6,12,.9)');c.fillStyle=shade;c.fillRect(0,330,w,390);
  c.strokeStyle='#4a5555';c.lineWidth=3;c.beginPath();c.moveTo(0,333);c.lineTo(w,333);c.stroke();
  for(let x=340-(cam%650);x<w+150;x+=650)this.brazier(x,344);
  for(let i=0;i<30;i++){let x=(i*137.7+t*(5+i%4))%(w+100)-50,y=90+(i*67.3+t*(i%2?3:-2))%390;this.circle(x,y,1+(i%3)*.4,i%3===0?'rgba(255,184,106,.65)':'rgba(152,195,203,.25)');}
  for(let i=0;i<4;i++){const x=(i*480+t*14-cam*.2)%(w+600)-300;this.glow(x,470+i*38,270,'rgba(135,172,181,.035)');}
  const edge=c.createLinearGradient(0,0,0,720);edge.addColorStop(0,'rgba(2,7,12,.55)');edge.addColorStop(.2,'transparent');edge.addColorStop(.76,'transparent');edge.addColorStop(1,'rgba(2,7,12,.5)');c.fillStyle=edge;c.fillRect(0,0,w,720);
 }
 arch(x,y,s,portal=false){const c=this.c;c.save();c.translate(x,y);c.scale(s,s);c.fillStyle='#14202a';c.fillRect(-87,-320,34,320);c.fillRect(53,-320,34,320);c.strokeStyle='#2f414a';c.lineWidth=20;c.beginPath();c.moveTo(-70,-300);c.quadraticCurveTo(-70,-380,0,-420);c.quadraticCurveTo(70,-380,70,-300);c.stroke();for(let i=0;i<8;i++){c.strokeStyle='#35434a';c.lineWidth=2;c.strokeRect(-90,-i*39,40,35);c.strokeRect(50,-i*39,40,35);}c.fillStyle='#34434c';c.fillRect(-99,-12,56,16);c.fillRect(43,-12,56,16);c.restore();}
 brazier(x,y){const c=this.c;c.save();c.translate(x,y);c.fillStyle='#111820';c.fillRect(-5,-47,10,48);c.fillStyle='#665546';c.fillRect(-18,-50,36,8);c.fillRect(-13,-42,26,6);this.glow(0,-63,75,'rgba(255,151,58,.2)');for(let i=0;i<7;i++){const yy=-54-((this.time*42+i*11)%45),xx=Math.sin(this.time*7+i)*8;c.fillStyle=i%2?'#fabb68':'#ed7842';c.fillRect(xx,yy,5,12);}c.restore();}
 draw(dt){
  this.time+=dt;this.flash=Math.max(0,this.flash-dt);this.cut=Math.max(0,this.cut-dt);const g=this.g,c=this.c,w=this.vw;const target=g.mode==='title'?180:clamp(g.player.x-w*.35,0,Math.max(0,(g.worldWidth||1850)-w+100));this.camera+=(target-this.camera)*Math.min(1,dt*7);const cam=this.camera;
  c.setTransform(this.unit,0,0,this.unit,0,0);c.imageSmoothingEnabled=false;c.save();if(!this.reduced&&g.shake>0&&g.mode==='play')c.translate((Math.random()-.5)*g.shake,(Math.random()-.5)*g.shake*.5);
  this.background(g.mode==='title'?1:g.room,cam);
  if(g.mode==='title'){
   this.glow(w*.73,380,260,'rgba(101,210,219,.12)');c.save();c.globalAlpha=.5;c.strokeStyle='#967b51';c.lineWidth=1;c.beginPath();c.ellipse(w*.73,530,180,26,0,0,Math.PI*2);c.stroke();c.restore();this.sprite('hero','idle',this.time,w*.73,535,1,2.9);c.restore();return;
  }
  c.save();c.translate(-cam,0);
  if(g.portal){const x=g.worldWidth-120,y=430;this.glow(x,y-60,160,'rgba(93,236,230,.28)');c.save();c.strokeStyle='#a6ffef';c.lineWidth=3;c.beginPath();c.ellipse(x,y-70,36+Math.sin(this.time*3)*3,95,0,0,Math.PI*2);c.stroke();c.strokeStyle='#d5b978';c.lineWidth=1;c.beginPath();c.ellipse(x,y-70,49,108,0,0,Math.PI*2);c.stroke();c.font='bold 20px sans-serif';c.textAlign='center';c.fillStyle='#e1f7e6';c.fillText('다음 구역',x,y-193);c.restore();}
  for(const h of g.hazards){const ratio=clamp(h.age/h.delay,0,1);c.fillStyle=h.hit?'rgba(246,92,50,.4)':'rgba(235,66,60,.18)';c.strokeStyle='#fd8c79';c.lineWidth=2;c.beginPath();c.ellipse(h.x,h.y,h.rx,h.ry*.5,0,0,Math.PI*2);c.fill();c.stroke();c.strokeStyle='#ffccb5';c.beginPath();c.ellipse(h.x,h.y,h.rx*ratio,h.ry*.5*ratio,0,0,Math.PI*2);c.stroke();c.font='bold 24px sans-serif';c.textAlign='center';c.fillStyle='#ffd8c5';c.fillText('!',h.x,h.y+8);}
  const actors=[...g.enemies,{...g.player,kind:'hero'}].sort((a,b)=>a.y-b.y);
  for(const a of actors){if(a.dead&&a.deathTime>1.2)continue;let alpha=a.dead?clamp(1-(a.deathTime-.5),0,1):1;if(a.kind==='hero'&&a.invuln>0&&!a.action&&Math.floor(this.time*18)%2)alpha=.45;
   c.fillStyle='rgba(0,4,8,.5)';c.beginPath();c.ellipse(a.x,a.y+3,a.kind==='boss'?65:38,11,0,0,Math.PI*2);c.fill();
   if(a.kind==='hero'){c.strokeStyle='#65aebc';c.lineWidth=1;c.beginPath();c.ellipse(a.x,a.y+3,39,13,0,0,Math.PI*2);c.stroke();}
   const float=a.kind==='eye'?20+Math.sin(this.time*3+a.id)*9:0;
   this.sprite(a.kind,a.state,a.age,a.x,a.y-a.z-float,a.face,null,a.flash>0,alpha);
   if(!a.dead&&a.kind!=='hero'&&a.kind!=='boss'&&(a.hp<a.maxHp||Math.abs(a.x-g.player.x)<300)){const y=a.y-a.z-(a.kind==='eye'?80:a.kind==='goblin'?120:150);c.fillStyle='#15161d';c.fillRect(a.x-32,y,64,6);c.fillStyle='#b25353';c.fillRect(a.x-31,y+1,62*a.hp/a.maxHp,4);}
   if(a.state==='attack'&&a.attackAge<.5){this.circle(a.x,a.y-155,12,'#d77e55');c.fillStyle='#1b1210';c.font='bold 19px sans-serif';c.textAlign='center';c.fillText('!',a.x,a.y-149);}
  }
  for(const fx of g.effects){if(fx.kind==='wave'){this.glow(fx.x,fx.y,80,'rgba(75,234,255,.24)');c.strokeStyle='#c4ffff';c.lineWidth=6;c.beginPath();c.ellipse(fx.x,fx.y,22,80,0,-1.4,1.4);c.stroke();}}
  for(const a of this.slashes){a.life-=dt;const k=a.life/a.max;c.save();c.globalAlpha=Math.max(0,k);c.translate(a.x,a.y-55);c.scale(a.face,1);
   if(a.name==='eruption'){for(let i=0;i<5;i++){c.fillStyle=i%2?'#ffd091':'#d75f6a';c.beginPath();c.moveTo(-70+i*30,30);c.lineTo(-40+i*26,-150*(1-k)-40);c.lineTo(-20+i*28,30);c.fill();}}
   else{const r=a.name==='ult'?520:a.name==='wave'?200:a.name==='rise'?155:140;const turn=a.name==='rise'?-.9:0;c.rotate(turn);c.strokeStyle=a.name==='ult'?'#e9fff4':'#c1fbff';c.lineWidth=a.name==='ult'?18:8;c.beginPath();c.ellipse(18,-5,r,r*.46,-.4,-1.65+(1-k)*.9,1.25+(1-k)*.6);c.stroke();c.strokeStyle='#3eaec6';c.lineWidth=3;c.beginPath();c.ellipse(20,3,r+12,r*.47,-.4,-1.7,1.4);c.stroke();}c.restore();}
  this.slashes=this.slashes.filter(x=>x.life>0);
  for(const p of this.particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=220*dt;c.globalAlpha=Math.min(1,p.life*3);c.fillStyle=p.color;c.fillRect(p.x,p.y,p.size,p.size*1.7);}this.particles=this.particles.filter(p=>p.life>0);c.globalAlpha=1;
  for(const n of this.numbers){n.life-=dt;n.y-=dt*65;n.x+=dt*n.vx;c.save();c.globalAlpha=Math.min(1,n.life*3);c.font=`${n.crit?'bold 38':'bold 28'}px Cinzel, serif`;c.textAlign='center';c.lineWidth=4;c.strokeStyle='#10202a';const value=(n.hurt?'-':'')+n.damage;c.strokeText(value,n.x,n.y);c.fillStyle=n.hurt?'#ff9c8c':n.crit?'#ffe0a3':'#eafff5';c.fillText(value,n.x,n.y);c.restore();}this.numbers=this.numbers.filter(n=>n.life>0);
  c.restore();c.restore();
  if(this.cut>0&&!this.reduced){const a=Math.min(1,this.cut*4);c.fillStyle=`rgba(2,8,16,${.85*a})`;c.fillRect(0,0,w,65);c.fillRect(0,640,w,80);if(this.cut>1.05){c.fillStyle='rgba(2,11,22,.7)';c.fillRect(0,235,w,185);c.font='bold 42px serif';c.textAlign='center';c.fillStyle='#e1ffff';c.fillText('여명의 일섬',w/2,310);c.font='18px Cinzel';c.fillStyle='#9bcdd0';c.fillText('DAWNBREAKER',w/2,355);}}
  if(this.flash>0&&!this.reduced){c.fillStyle=`rgba(195,249,255,${this.flash*1.6})`;c.fillRect(0,0,w,720);}
 }
}
