import {Game,ROOMS,SKILLS,clamp} from './engine.mjs';
import {Renderer} from './renderer.mjs';
import {Sound} from './audio.mjs';
const $=id=>document.getElementById(id),game=new Game(),render=new Renderer($('game'),game),sound=new Sound();
const input={x:0,y:0,attack:false},keys=new Set(),held=new Set();let stickPointer=null,stickX=0,stickY=0,last=performance.now(),announceUntil=0,toastUntil=0,wasTitle=false,ready=false,lastObjective='';
const testing=location.hostname==='127.0.0.1'&&new URLSearchParams(location.search).has('test');
let options={sound:true,vibration:true,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches},best=0;
try{options={...options,...JSON.parse(localStorage.getItem('ashen-options')||'{}')};best=Number(localStorage.getItem('ashen-best')||0);}catch{}
function save(){try{localStorage.setItem('ashen-options',JSON.stringify(options));localStorage.setItem('ashen-best',String(best));}catch{}}
function show(id,on){$(id).classList.toggle('hidden',!on);}
function resetInput(){keys.clear();held.clear();input.x=0;input.y=0;input.attack=false;stickX=0;stickY=0;stickPointer=null;$('stick-knob').style.transform='';document.querySelectorAll('.held').forEach(x=>x.classList.remove('held'));}
function hideMenus(){for(const id of ['title-screen','pause-screen','help-screen','defeat-screen','clear-screen'])show(id,false);}
function notify(message,seconds=2){$('toast').textContent=message;toastUntil=performance.now()+seconds*1000;show('toast',true);}
function announcement(small,main,sub,seconds=2){$('announce-small').textContent=small;$('announce-main').textContent=main;$('announce-sub').textContent=sub;announceUntil=performance.now()+seconds*1000;show('announcement',true);}
function updateOptions(){for(const key in options)$(key).checked=options[key];sound.enabled=options.sound;render.reduced=options.reduced;}
updateOptions();
async function start(){await sound.unlock();sound.play('select');resetInput();hideMenus();show('hud',true);show('announcement',false);game.start();lastObjective='';if(!testing&&!window.Native){try{await document.documentElement.requestFullscreen();await screen.orientation?.lock('landscape');}catch{}}}
function home(){resetInput();hideMenus();game.mode='title';show('title-screen',true);show('hud',false);show('announcement',false);show('toast',false);render.cut=0;sound.play('select');}
function pause(){if(!['play','title'].includes(game.mode))return;wasTitle=game.mode==='title';game.mode='pause';resetInput();show('pause-screen',true);$('resume').textContent=wasTitle?'돌아가기':'계속하기';show('retry-pause',!wasTitle);sound.suspend();}
function resume(){show('pause-screen',false);game.mode=wasTitle?'title':'play';sound.unlock();last=performance.now();}
function retry(){hideMenus();resetInput();game.retry();show('hud',true);lastObjective='';sound.unlock();}
window.pauseGame=()=>{if(game.mode==='play')pause();};
function vibrate(ms){if(!options.vibration)return;try{if(window.Native)window.Native.vibrate(ms);else navigator.vibrate?.(ms);}catch{}}
function action(name){if(game.mode!=='play')return;if(!game.use(name)&&!game.player.action){if(game.room===0&&name!=='attack')notify('다음 구역에서 해방됩니다.');else if(name==='ult'&&game.player.gauge<100)notify('공격을 적중해 각성을 충전하세요.');else if(game.player.mp<SKILLS[name].mp)notify('마나를 회복하는 중입니다.');}}
for(const [id,fn] of Object.entries({start,'replay':start,'pause-button':pause,'title-options':pause,resume,'retry-pause':retry,retry,home,'clear-home':home,'defeat-home':home}))$(id).addEventListener('click',fn);
$('help-button').onclick=()=>{show('help-screen',true);sound.play('select');};$('help-close').onclick=()=>show('help-screen',false);$('reload').onclick=()=>location.reload();
for(const key in options)$(key).onchange=()=>{options[key]=$(key).checked;updateOptions();save();if(options.sound)sound.unlock();};
document.querySelectorAll('[data-skill]').forEach(button=>{
 const name=button.dataset.skill;
 button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);sound.unlock();button.classList.add('held');if(name==='attack'){held.add(e.pointerId);input.attack=true;}else action(name);});
 const up=e=>{held.delete(e.pointerId);input.attack=held.size>0||keys.has('KeyJ');button.classList.remove('held');};
 button.addEventListener('pointerup',up);button.addEventListener('pointercancel',up);button.addEventListener('lostpointercapture',up);
 button.addEventListener('click',e=>{if(e.detail===0)action(name);});
});
const stick=$('stick');function moveStick(e){const b=stick.getBoundingClientRect(),dx=(e.clientX-b.x-b.width/2)/(b.width*.32),dy=(e.clientY-b.y-b.height/2)/(b.height*.32),len=Math.hypot(dx,dy);stickX=dx/Math.max(1,len);stickY=dy/Math.max(1,len);if(len<.12){stickX=0;stickY=0;}$('stick-knob').style.transform=`translate(${stickX*b.width*.27}px,${stickY*b.height*.27}px)`;}
stick.onpointerdown=e=>{if(stickPointer!==null)return;e.preventDefault();stickPointer=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e);sound.unlock();};stick.onpointermove=e=>{if(e.pointerId===stickPointer)moveStick(e);};function endStick(e){if(e.pointerId!==stickPointer)return;stickPointer=null;stickX=stickY=0;$('stick-knob').style.transform='';}stick.onpointerup=endStick;stick.onpointercancel=endStick;stick.onlostpointercapture=endStick;
const actionKeys={KeyK:'rise',KeyL:'wave',Space:'dash',KeyU:'ult'};
addEventListener('keydown',e=>{if(e.target instanceof HTMLInputElement)return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(e.code==='Escape'){if(game.mode==='play')pause();else if(game.mode==='pause')resume();return;}keys.add(e.code);if(e.code==='KeyJ')input.attack=true;if(!e.repeat&&actionKeys[e.code])action(actionKeys[e.code]);});
addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyJ')input.attack=held.size>0;});
addEventListener('blur',()=>{resetInput();if(!testing&&game.mode==='play')pause();});document.addEventListener('visibilitychange',()=>{if(document.hidden){resetInput();if(game.mode==='play')pause();sound.suspend();}});
addEventListener('resize',()=>render.resize());addEventListener('contextmenu',e=>e.preventDefault());
function onEvent(e){
 render.event(e);
 if(e.type==='room'){const r=ROOMS[e.room];announcement(e.room===2?'BOSS ENCOUNTER':`CHAPTER ${String(e.room+1).padStart(2,'0')}`,r.name,r.subtitle,e.room===2?2.7:1.6);sound.play(e.room===2?'boss':'select');lastObjective='';}
 if(e.type==='action')sound.play(e.name==='dash'?'dash':e.name==='ult'?'ult':'slash');
 if(e.type==='hit'){sound.play('hit');vibrate(e.crit?22:9);}
 if(e.type==='hurt'){sound.play('hurt');vibrate(35);}
 if(e.type==='tutorial')sound.play('select');
 if(e.type==='enrage'){announcement('ENRAGED','꺼지지 않는 잿불','모르가스의 공격이 빨라집니다.',2);sound.play('boss');}
 if(e.type==='bossAttack')notify(e.name,1.1);
 if(e.type==='roomClear'&&game.room<2){notify('봉인이 해제되었습니다.',2.3);sound.play('clear');}
 if(e.type==='defeat'){show('defeat-screen',true);resetInput();show('announcement',false);}
 if(e.type==='victory')victory();
}
function victory(){resetInput();show('hud',false);show('announcement',false);show('toast',false);show('clear-screen',true);sound.play('clear');const r=game.result();$('rank').textContent=r.rank;$('result-time').textContent=r.timeText;$('result-combo').textContent=r.maxCombo+' HIT';$('result-kills').textContent=r.kills;$('result-score').textContent=r.score.toLocaleString('ko-KR');best=Math.max(best,r.score);save();$('best-score').textContent='최고 기록 '+best.toLocaleString('ko-KR')+' · 기록은 이 기기에 저장됩니다.';}
function updateHud(){
 const p=game.player;$('hp-fill').style.width=(p.hp/p.maxHp*100)+'%';$('mp-fill').style.width=p.mp+'%';$('hp-text').textContent=Math.ceil(p.hp)+' / 1000';$('mp-text').textContent=Math.floor(p.mp)+' / 100';$('awakening-fill').style.width=p.gauge+'%';$('awakening-value').textContent=Math.floor(p.gauge)+'%';$('room-name').textContent=ROOMS[game.room].name;
 document.querySelectorAll('.room-map i').forEach((el,i)=>{el.classList.toggle('active',i===game.room);el.classList.toggle('done',i<game.room);});
 const boss=game.enemies.find(e=>e.kind==='boss');show('boss-bar',!!boss&&game.mode!=='clear');if(boss){$('boss-fill').style.width=boss.hp/boss.maxHp*100+'%';$('boss-hp').textContent=Math.ceil(boss.hp)+' / '+boss.maxHp;$('boss-phase').textContent=boss.enraged?'격노':'봉인의 수호자';}
 show('combo',game.combo>=2);$('combo-num').textContent=game.combo;$('combo-grade').textContent=game.combo>=25?'STYLISH':game.combo>=12?'BRILLIANT':'GOOD';
 const objective=game.objective();if(lastObjective!==objective.title){lastObjective=objective.title;$('guide-title').textContent=objective.title;$('guide-text').textContent=objective.text;$('guide-progress').textContent=objective.progress;$('guide-icon').innerHTML=`<use href="#i-${objective.icon}"/>`;}
 document.querySelectorAll('[data-skill]').forEach(b=>{const name=b.dataset.skill,cd=p.cooldowns[name]||0,locked=(game.room===0&&name!=='attack')||(name==='ult'&&game.room<2);b.classList.toggle('locked',locked);b.classList.toggle('cooling',cd>0||(name==='ult'&&!locked&&p.gauge<100));b.classList.toggle('ready',name==='ult'&&game.room===2&&p.gauge>=100);b.classList.toggle('hint',objective.icon===name&&!locked&&cd===0&&(!['attack','dash'].includes(name)||game.tutorial===1||game.tutorial===4));if(name!=='attack')b.querySelector('.cooldown').textContent=locked?'미해방':name==='ult'?Math.floor(p.gauge)+'%':cd.toFixed(1);});
}
let hudClock=0;
function frame(now){const dt=clamp((now-last)/1000,0,.05);last=now;if(ready){input.x=clamp(stickX+(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0),-1,1);input.y=clamp(stickY+(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0),-1,1);game.step(dt,input);for(const e of game.consumeEvents())onEvent(e);render.draw(dt);hudClock+=dt;if(game.mode==='play'&&hudClock>.07){updateHud();hudClock=0;}sound.music(game.mode==='play',game.room===2);if(now>announceUntil)show('announcement',false);if(now>toastUntil)show('toast',false);}requestAnimationFrame(frame);}
try{await render.load();await document.fonts.ready;const pc=$('portrait').getContext('2d');pc.imageSmoothingEnabled=false;pc.drawImage(render.images['hero/idle'],72,25,56,65,5,0,90,100);show('loading',false);show('title-screen',true);ready=true;requestAnimationFrame(frame);}catch(err){$('load-status').textContent='게임 자료를 불러오지 못했습니다. 다시 시도해 주세요.';show('reload',true);console.error(err);}
if(testing)window.__game={game,render,input,start,retry,pause,resume,home,victory,ready:()=>ready};
