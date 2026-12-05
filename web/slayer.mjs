// A code-authored animated depiction of DNF's male Slayer; no extracted game files.
// All coordinates share a fixed foot anchor so movement and attack frames stay grounded.
export function makeSlayerAtlas(anim,count){
 const atlas=document.createElement('canvas');atlas.width=200*count;atlas.height=200;const a=atlas.getContext('2d');
 for(let frame=0;frame<count;frame++){const cell=document.createElement('canvas');cell.width=200;cell.height=200;const c=cell.getContext('2d');c.translate(100,165);draw(c,anim,frame/count);a.drawImage(cell,frame*200,0);}
 return atlas;
}
function draw(c,anim,t){
 const P=(points,color,edge='#131620',line=1)=>{c.fillStyle=color;c.strokeStyle=edge;c.lineWidth=line;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();if(line)c.stroke();};
 const L=(points,color,width=1)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();};
 const limb=(x,y,angle,fn)=>{c.save();c.translate(x,y);c.rotate(angle);fn();c.restore();};
 const run=anim==='run',hit=anim==='take-hit',dead=anim==='death',attack=anim.startsWith('attack');
 const phase=t*Math.PI*2,stride=run?Math.sin(phase):0,bob=run?Math.abs(Math.sin(phase))*2:Math.sin(phase)*.8;
 let tilt=run?.15:hit?-.2:0,bladeAngle=-.65,armAngle=-.16;
 if(attack){const q=Math.min(1,t*1.5);bladeAngle=anim==='attack2'?-2.4+q*3.8:-1.95+q*3.3;armAngle=anim==='attack2'?.6-q*1.5:-1.1+q*1.8;tilt=Math.sin(t*Math.PI)*.2;}
 c.save();if(dead){c.translate(0,-3);c.rotate(Math.min(1,t*1.6)*-1.5);c.globalAlpha=Math.max(.15,1-t*.7);}c.translate(0,-bob);c.rotate(tilt);
 // Wind-torn longcoat, behind the body.
 const wind=run?Math.sin(phase)*5:Math.sin(phase)*1.8;
 P([[-17,-73],[-30,-45],[-37+wind,-17],[-20,-27],[-28+wind,-9],[-6,-25],[12,-31],[21,-64]],'#392b35');
 P([[-20,-65],[-28,-34],[-33+wind,-21],[-18,-30],[-23+wind,-14],[-9,-29],[-3,-58]],'#6a3645',null,0);
 L([[-19,-64],[-23,-39],[-17,-34],[-24+wind,-20]],'#a34e56',1);
 // Back leg, boots and knee plates.
 const leg=(x,angle,front)=>limb(x,-44,angle,()=>{
  P([[-8,0],[8,0],[9,21],[5,32],[-6,32],[-10,19]],front?'#39434b':'#252d38');
  P([[-5,2],[2,2],[2,21],[-3,27],[-7,21]],front?'#626c70':'#414b55',null,0);
  P([[-7,26],[6,26],[7,39],[16,42],[16,47],[-9,47],[-10,42]],front?'#3a2d2c':'#251f26');
  P([[-7,29],[5,29],[5,32],[-6,33]],'#a17d55',null,0);P([[-7,37],[6,37],[7,40],[-8,41]],'#806549',null,0);
  P([[-7,44],[14,44],[16,47],[-9,47]],'#131922',null,0);L([[-4,8],[-2,22]],'#869194',1);
 });
 leg(-9,stride*.65-.08,false);leg(10,-stride*.65+.13,true);
 // Bare chest, fitted black vest and layered leather belt.
 P([[-19,-93],[-6,-100],[9,-98],[23,-88],[17,-61],[10,-43],[-12,-43],[-18,-63]],'#c7a58b');
 P([[-12,-95],[-3,-98],[4,-93],[4,-72],[-5,-62],[-12,-69]],'#e8cbb0',null,0);
 P([[5,-94],[17,-88],[12,-76],[3,-74]],'#dfb397',null,0);L([[1,-94],[-1,-82],[2,-74]],'#976a60');L([[-10,-83],[-1,-80],[10,-83]],'#986d62');
 P([[-19,-94],[-11,-98],[-9,-82],[-4,-70],[-8,-51],[-18,-54],[-22,-70]],'#28232d');
 P([[9,-98],[20,-92],[22,-73],[15,-53],[5,-52],[9,-72],[8,-84]],'#25212c');
 L([[-14,-95],[-13,-82],[-8,-71],[-12,-56]],'#875365',2);L([[13,-94],[17,-82],[12,-67],[11,-54]],'#78505a',2);
 P([[-18,-56],[16,-56],[16,-45],[-15,-44]],'#4d3831');P([[-17,-53],[16,-53],[16,-49],[-16,-48]],'#9e784c',null,0);
 P([[-5,-56],[4,-56],[5,-46],[-6,-46]],'#ccb17c');P([[-2,-53],[2,-53],[2,-49],[-2,-49]],'#36303a',null,0);
 // Normal sword arm with dark wraps, then the oversize slab blade.
 limb(19,-89,armAngle+(run?stride*.32:0),()=>{
  P([[-5,-2],[5,-2],[9,11],[7,25],[-1,26],[-5,12]],'#d3ad91');P([[0,0],[4,1],[6,12],[3,18],[0,13]],'#f3cfaa',null,0);
  P([[-2,18],[8,18],[9,30],[-3,30]],'#35313c');L([[-2,22],[8,23]],'#aaa39a',2);L([[-2,27],[8,28]],'#888585',2);
  c.save();c.translate(3,29);c.rotate(bladeAngle);
  P([[-3,11],[3,11],[3,-14],[-3,-14]],'#463a36');L([[0,10],[0,-12]],'#a78562',1);
  P([[-17,-13],[-8,-20],[9,-20],[18,-13],[14,-9],[5,-13],[-6,-13],[-14,-9]],'#a88f65');
  P([[-9,-20],[-8,-83],[0,-103],[10,-84],[9,-20]],'#8cabb8');
  P([[-8,-82],[0,-99],[0,-20],[-8,-20]],'#c6d5d5',null,0);P([[0,-99],[8,-83],[8,-20],[3,-20]],'#5e7d91',null,0);
  L([[-7,-80],[-6,-25]],'#f4f0d9',1);L([[1,-88],[1,-34]],'#e5ebdf',1);
  P([[-6,-51],[-1,-56],[2,-46],[6,-43],[0,-44]],'#4b657a',null,0);
  P([[-5,12],[5,12],[4,18],[0,21],[-4,18]],'#bba171');c.restore();
  P([[-3,29],[8,29],[9,34],[3,38],[-3,34]],'#d2b29a');
 });
 // The Slayer's defining chained, scarlet demon arm.
 limb(-19,-89,-.1+(run?-stride*.25:attack?-.45:Math.sin(phase)*.025),()=>{
  P([[-5,-3],[4,-5],[12,4],[10,14],[8,22],[4,39],[-4,39],[-10,28],[-9,13],[-11,3]],'#8b243b');
  P([[-5,-3],[3,-3],[7,4],[4,12],[-3,15],[-7,7]],'#d64d5d',null,0);
  P([[-8,15],[-3,11],[5,14],[4,28],[-1,34],[-7,28]],'#b9364d',null,0);L([[-5,16],[0,19],[2,26],[-2,30]],'#ef6e70',2);
  P([[-9,28],[5,30],[7,43],[3,49],[0,45],[-4,48],[-6,43],[-9,45],[-11,36]],'#ad3045');
  P([[-7,33],[-4,32],[-2,42],[-5,44]],'#ed6672',null,0);P([[1,33],[4,33],[5,42],[3,44]],'#f2787d',null,0);
  for(let i=0;i<4;i++){c.strokeStyle=i%2?'#b3afb0':'#696979';c.lineWidth=2;c.beginPath();c.ellipse(-2,15+i*3,9,3,-.1,0,Math.PI*2);c.stroke();}
  L([[-9,18],[-14,23],[-12,29],[-15,35],[-12,40]],'#9d99a4',2);
 });
 // Neck, face and sharp white hair, without a hat or face covering.
 P([[-7,-100],[6,-102],[8,-94],[1,-89],[-8,-94]],'#bc8e7b');
 P([[-11,-121],[-3,-127],[8,-124],[13,-116],[11,-105],[5,-98],[-4,-100],[-11,-109]],'#d1ae99');
 P([[0,-120],[8,-119],[11,-112],[8,-103],[3,-100],[-1,-109]],'#f0cfb1',null,0);
 P([[8,-112],[14,-110],[10,-107]],'#d9af95',null,0);L([[1,-111],[7,-111]],'#311e32',2);L([[5,-111],[7,-111]],'#db3f50',1);L([[6,-104],[9,-104]],'#916168');
 P([[-13,-109],[-17,-120],[-14,-128],[-18,-132],[-6,-131],[-6,-138],[2,-132],[9,-135],[9,-129],[17,-126],[13,-119],[18,-114],[10,-113],[9,-122],[4,-114],[1,-121],[-4,-109],[-5,-119],[-10,-113],[-9,-106]],'#bec5d0');
 P([[-14,-126],[-7,-128],[-3,-133],[0,-127],[7,-130],[8,-124],[12,-124],[9,-121],[5,-123],[2,-116],[-1,-123],[-5,-116],[-6,-124],[-11,-118]],'#f0eee5',null,0);
 L([[-14,-121],[-10,-116]],'#69778d',1);L([[-7,-128],[-5,-123]],'#fff8e3',1);L([[1,-128],[4,-125]],'#fff8e3',1);
 c.restore();
}
