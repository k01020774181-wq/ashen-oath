export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
export const ROOMS = [
  { name: '잿빛 성문', subtitle: '잠든 검이 눈을 뜨다', width: 1850 },
  { name: '망각의 회랑', subtitle: '검 끝에 기억을 새기다', width: 2050 },
  { name: '무너진 성소', subtitle: '마지막 불꽃을 지켜라', width: 1850 },
];
export const SKILLS = {
  attack: { duration: .38, hit: .14, damage: 32, range: 160, depth: 70, cd: 0, mp: 0 },
  rise: { duration: .65, hit: .23, damage: 105, range: 190, depth: 88, cd: 4, mp: 16 },
  wave: { duration: .75, hit: .25, damage: 155, range: 460, depth: 105, cd: 7, mp: 28 },
  dash: { duration: .30, cd: 1.8, mp: 0 },
  ult: { duration: 1.75, hit: .8, damage: 560, range: 850, depth: 280, cd: 0, mp: 0 },
};
export class Game {
  constructor(seed = 73) { this.seed = seed; this.events = []; this.mode = 'title'; this.time = 0; this.room = 0; this.enemies = []; this.effects = []; this.hazards = []; this.player = this.newPlayer(); this.stats = this.newStats(); this.checkpointStats = {...this.stats}; this.tutorial = 0; this.combo = 0; this.comboTime = 0; this.intro = 0; }
  random() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; }
  newPlayer() { return {x:220,y:438,z:0,face:1,hp:1000,maxHp:1000,mp:100,maxMp:100,gauge:0,state:'idle',age:0,action:null,invuln:0,cooldowns:{rise:0,wave:0,dash:0,ult:0},chain:0,chainTime:0}; }
  newStats() {return {time:0,kills:0,hits:0,maxCombo:0,damageTaken:0,dodges:0,rises:0,waves:0,ults:0,moved:0,retries:0};}
  emit(type, data={}) {this.events.push({type,...data});}
  consumeEvents() { const events=this.events; this.events=[]; return events; }
  start() {this.stats=this.newStats();this.player=this.newPlayer();this.time=0;this.tutorial=0;this.combo=0;this.mode='play';this.loadRoom(0);}
  loadRoom(room, retry=false) {
    this.room=room;this.worldWidth=ROOMS[room].width; this.enemies=[];this.hazards=[];this.effects=[];this.roomTime=0;this.clear=false;this.clearTimer=0;this.portal=false;this.intro=room===2?2.8:1.5; this.freeze=0;this.shake=0;this.combo=0;this.comboTime=0;
    Object.assign(this.player,{x:200,y:438,z:0,face:1,state:'idle',age:0,action:null,invuln:1,hp:1000,mp:100});
    this.player.cooldowns={rise:0,wave:0,dash:0,ult:0};this.player.gauge=room===2?100:this.player.gauge;
    if(!retry)this.checkpointStats={...this.stats};
    if(room===0) {this.tutorial=0;this.spawn('goblin',800,412,130);this.spawn('skeleton',1080,468,175);this.spawn('goblin',1300,400,140);}
    if(room===1) {this.tutorial=3;this.roomBase={dodges:this.stats.dodges,rises:this.stats.rises,waves:this.stats.waves};this.spawn('skeleton',740,414,240);this.spawn('goblin',900,485,180);this.spawn('eye',1150,390,150);this.spawn('skeleton',1360,458,240);this.spawn('goblin',1580,408,180);this.spawn('eye',1710,485,150);}
    if(room===2){this.tutorial=6;this.spawn('boss',1250,426,2300);}
    this.emit('room',{room});
  }
  retry(){const retries=this.stats.retries+1;this.stats={...this.checkpointStats,retries};this.mode='play';this.loadRoom(this.room,true);}
  spawn(kind,x,y,hp) {this.enemies.push({id:this.enemies.length+1,kind,x,y,z:0,vz:0,hp,maxHp:hp,face:-1,state:'idle',age:0,stun:0,flash:0,dead:false,deathTime:0,attackCooldown:1+this.random(),attackAge:0,attackHit:false,pattern:0,enraged:false,kx:0});}
  can(skill){if(this.mode!=='play'||this.intro>0||this.player.hp<=0)return false;if((skill==='rise'||skill==='wave'||skill==='dash')&&this.room===0)return false;if(skill==='ult'&&(this.room<2||this.player.gauge<100))return false;return !(this.player.cooldowns[skill]>0)&&this.player.mp>=SKILLS[skill].mp;}
  use(skill){
    if(!SKILLS[skill]||!this.can(skill))return false;const p=this.player,def=SKILLS[skill];
    if(p.action && !(skill==='dash'&&p.action.name!=='ult') && !(skill!=='attack'&&p.action.name==='attack'&&p.action.age>.16))return false;
    const target=this.enemies.filter(e=>!e.dead&&Math.abs(e.y-p.y)<100&&Math.abs(e.x-p.x)<230).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
    if(target&&skill!=='dash')p.face=target.x>=p.x?1:-1;
    if(skill==='attack'){p.chain=p.chainTime>0?(p.chain+1)%3:0;p.chainTime=1.25;}
    p.action={name:skill,age:0,hit:false,chain:p.chain};p.age=0;p.state=skill==='dash'?'run':skill==='rise'?'attack2':'attack1';p.mp-=def.mp;p.cooldowns[skill]=def.cd;
    if(skill==='dash'){p.invuln=.40;this.stats.dodges++;this.emit('dash',{x:p.x,y:p.y});}
    if(skill==='rise')this.stats.rises++;
    if(skill==='wave')this.stats.waves++;
    if(skill==='ult'){p.gauge=0;p.invuln=2;this.stats.ults++;this.emit('awakening');}
    this.emit('action',{name:skill,chain:p.chain,x:p.x,y:p.y,face:p.face});return true;
  }
  damageEnemy(e,damage,skill,crit=false){
    if(e.dead)return;const p=this.player;e.hp=Math.max(0,e.hp-damage);e.flash=.10;e.stun=e.kind==='boss'?.12:.35;e.kx=p.face*(e.kind==='boss'?30:145);this.combo++;this.comboTime=3.1;this.stats.hits++;this.stats.maxCombo=Math.max(this.stats.maxCombo,this.combo);p.gauge=Math.min(100,p.gauge+(skill==='ult'?0:6));
    if(skill==='rise'&&e.kind!=='boss'){e.vz=300;e.z=10;e.stun=.75;}
    if(skill==='attack'&&p.chain===2){e.kx*=1.8;if(e.kind!=='boss'){e.vz=145;e.z=3;}}
    this.freeze=skill==='ult'?.14:.045;this.shake=Math.max(this.shake,skill==='ult'?15:crit?7:3.5);
    this.emit('hit',{x:e.x,y:e.y-e.z-65,damage,crit,skill,face:p.face});
    if(e.hp===0){e.dead=true;e.deathTime=0;e.state='death';e.age=0;this.stats.kills++;this.emit('kill',{x:e.x,y:e.y,kind:e.kind});p.mp=Math.min(100,p.mp+12);p.hp=Math.min(p.maxHp,p.hp+25);}
  }
  damagePlayer(damage,x,y){const p=this.player;if(p.invuln>0||p.hp<=0)return false;p.hp=Math.max(0,p.hp-damage);p.invuln=.85;p.action=null;p.state='take-hit';p.age=0;p.x=clamp(p.x+(p.x>x?45:-45),80,this.worldWidth-100);this.combo=0;this.comboTime=0;this.stats.damageTaken+=damage;this.shake=7;this.emit('hurt',{damage,x:p.x,y:p.y-80});if(p.hp===0){this.mode='defeat';p.state='death';p.age=0;this.emit('defeat');}return true;}
  attackHit(action){
    const p=this.player,def=SKILLS[action.name];
    const candidates=this.enemies.filter(e=>!e.dead&&Math.abs(e.y-p.y)<def.depth&&Math.abs(e.x-p.x)<def.range&&(action.name==='ult'||(e.x-p.x)*p.face>-48));
    for(const e of candidates){const crit=action.name==='ult'||this.random()<.14;const damage=Math.round(def.damage*(action.name==='attack'?[1,1.15,1.65][p.chain]:1)*(crit?1.4:1));this.damageEnemy(e,damage,action.name,crit);}
    this.emit('slash',{name:action.name,x:p.x,y:p.y,face:p.face,chain:p.chain});
    if(action.name==='wave'){this.effects.push({kind:'wave',x:p.x,y:p.y-50,face:p.face,life:.55,max:.55});}
  }
  step(dt,input={x:0,y:0,attack:false}) {
    dt=clamp(dt,0,.05);this.time+=dt;
    if(this.mode!=='play')return;
    if(this.intro>0){this.intro-=dt;return;}
    if(this.freeze>0){this.freeze-=dt;return;}
    this.stats.time+=dt;this.roomTime+=dt;this.shake=Math.max(0,this.shake-dt*35);
    const p=this.player;p.invuln=Math.max(0,p.invuln-dt);p.chainTime=Math.max(0,p.chainTime-dt);p.mp=Math.min(100,p.mp+dt*4.4);p.age+=dt;
    for(const key in p.cooldowns)p.cooldowns[key]=Math.max(0,p.cooldowns[key]-dt);
    this.comboTime-=dt;if(this.comboTime<=0)this.combo=0;
    if(input.attack)this.use('attack');
    if(p.action){
      const a=p.action;a.age+=dt;const def=SKILLS[a.name];
      if(a.name==='dash'){p.x+=p.face*880*dt;p.y+=(input.y||0)*100*dt;}
      else if(a.name==='attack'&&a.age<.15)p.x+=p.face*80*dt;
      if(def.hit&&!a.hit&&a.age>=def.hit){a.hit=true;this.attackHit(a);}
      if(a.age>=def.duration){p.action=null;p.state='idle';p.age=0;}
    }else if(p.state!=='take-hit'||p.age>.23){
      const ix=input.x||0,iy=input.y||0;const len=Math.hypot(ix,iy);const scale=len>1?1/len:1;
      p.x+=ix*scale*310*dt;p.y+=iy*scale*190*dt;this.stats.moved+=(Math.abs(ix)+Math.abs(iy))*dt*240;
      if(Math.abs(ix)>.1)p.face=ix>0?1:-1;
      const state=len>.1?'run':'idle';if(p.state!==state){p.state=state;p.age=0;}
    }
    p.x=clamp(p.x,90,this.worldWidth-100);p.y=clamp(p.y,350,525);
    for(const e of this.enemies)this.stepEnemy(e,dt);
    for(const h of this.hazards){h.age+=dt;if(h.age>=h.delay&&!h.hit){h.hit=true;if(Math.abs(p.x-h.x)<h.rx&&Math.abs(p.y-h.y)<h.ry)this.damagePlayer(h.damage,h.x,h.y);this.emit('eruption',{x:h.x,y:h.y,rx:h.rx});}}
    this.hazards=this.hazards.filter(h=>h.age<h.delay+.45);
    for(const fx of this.effects){fx.life-=dt;if(fx.kind==='wave')fx.x+=fx.face*750*dt;}
    this.effects=this.effects.filter(fx=>fx.life>0);
    this.advanceTutorial();
    if(this.enemies.every(e=>e.dead)&&!this.clear){this.clear=true;this.clearTimer=1.1;this.emit('roomClear');}
    if(this.clear){this.clearTimer-=dt;if(this.clearTimer<=0){if(this.room===2){this.mode='clear';this.emit('victory');}else if(this.tutorial>= (this.room===0?2:5)){this.portal=true;if(p.x>this.worldWidth-195)this.loadRoom(this.room+1);}}}
  }
  advanceTutorial(){
    const old=this.tutorial;
    if(this.room===0){if(this.stats.moved>150&&this.tutorial===0)this.tutorial=1;if(this.stats.hits>=4&&this.tutorial===1)this.tutorial=2;}
    if(this.room===1){if(this.stats.rises>this.roomBase.rises&&this.tutorial===3)this.tutorial=4;if(this.stats.dodges>this.roomBase.dodges&&this.tutorial===4)this.tutorial=5;}
    if(this.room===2&&this.stats.ults>0&&this.tutorial===6)this.tutorial=7;
    if(old!==this.tutorial)this.emit('tutorial',{step:this.tutorial});
  }
  stepEnemy(e,dt){
    e.age+=dt;e.flash=Math.max(0,e.flash-dt);e.attackCooldown-=dt;
    if(e.dead){e.deathTime+=dt;return;}
    e.x=clamp(e.x+e.kx*dt,80,this.worldWidth-80);e.kx*=Math.exp(-9*dt);
    if(e.z>0||e.vz>0){e.z=Math.max(0,e.z+e.vz*dt);e.vz-=700*dt;if(e.z===0)e.vz=0;}
    if(e.stun>0){e.stun-=dt;if(e.kind!=='boss')e.state='take-hit';return;}
    const p=this.player,dx=p.x-e.x,dy=p.y-e.y,dist=Math.abs(dx);e.face=dx>=0?1:-1;
    if(e.kind==='boss'){
      if(e.hp<e.maxHp*.45&&!e.enraged){e.enraged=true;e.attackCooldown=.25;this.emit('enrage');}
      if(e.state==='attack1'||e.state==='attack2'){
        e.attackAge+=dt;if(e.attackAge>1.25){e.state='idle';e.age=0;e.attackCooldown=e.enraged?1.15:1.8;}return;
      }
      if(dist<640&&e.attackCooldown<=0){
        e.pattern++;e.state=e.pattern%2?'attack1':'attack2';e.age=0;e.attackAge=0;
        if(e.pattern%3===0){for(let i=-1;i<=1;i++)this.hazards.push({x:p.x+i*155,y:p.y,rx:77,ry:85,age:0,delay:e.enraged?.85:1.1,damage:150,hit:false});this.emit('bossAttack',{name:'잿불 낙인'});}
        else if(e.pattern%3===1){this.hazards.push({x:e.x+e.face*170,y:e.y,rx:255,ry:72,age:0,delay:e.enraged?.65:.95,damage:135,hit:false});this.emit('bossAttack',{name:'절멸의 베기'});}
        else{this.hazards.push({x:p.x,y:p.y,rx:120,ry:110,age:0,delay:1.15,damage:180,hit:false});this.emit('bossAttack',{name:'검은 심판'});}
      }else if(dist>210||Math.abs(dy)>40){e.x+=Math.sign(dx)*95*dt;e.y+=Math.sign(dy)*65*dt;e.state='run';}else e.state='idle';
    }else{
      if(e.state==='attack'){
        e.attackAge+=dt;
        if(e.attackAge>.62&&!e.attackHit){e.attackHit=true;if(Math.abs(p.x-e.x)<110&&Math.abs(p.y-e.y)<60)this.damagePlayer(e.kind==='skeleton'?48:35,e.x,e.y);}
        if(e.attackAge>.9){e.state='idle';e.age=0;e.attackCooldown=1.1+this.random()*.7;}return;
      }
      if(dist<100&&Math.abs(dy)<46&&e.attackCooldown<=0){e.state='attack';e.age=0;e.attackAge=0;e.attackHit=false;}
      else if(dist<720&&(dist>72||Math.abs(dy)>22)){
        const speed=e.kind==='goblin'?125:e.kind==='eye'?145:90;e.x+=Math.sign(dx)*speed*dt;e.y+=Math.sign(dy)*80*dt;e.state=e.kind==='skeleton'?'walk':e.kind==='eye'?'flight':'run';
      }else e.state=e.kind==='eye'?'flight':'idle';
    }
    e.y=clamp(e.y,350,520);
  }
  objective(){
    if(this.portal)return {title:'봉인이 풀렸습니다',text:'오른쪽 빛의 문으로 이동하세요.',icon:'move',progress:'다음 구역'};
    const entries=[
      ['검의 기억을 깨우세요','왼쪽 스틱을 움직여 앞으로 이동하세요.','move','1 / 3'],
      ['연속 공격','오른쪽 큰 공격 버튼을 길게 눌러 연속 베기를 사용하세요.','attack','2 / 3'],
      ['성문의 적을 처치하세요','적과 같은 높이에서 공격하세요. 마지막 타격은 적을 밀어냅니다.','attack','3 / 3'],
      ['적을 띄우는 검 · 승천참','승천참으로 적을 띄운 뒤 기본 공격을 연결하세요.','rise','1 / 3'],
      ['위험을 벗어나는 순간','회피 버튼으로 빠르게 이동하세요. 회피 중에는 무적입니다.','dash','2 / 3'],
      ['남은 적을 돌파하세요','파동참은 멀리 있는 적까지 한 번에 벱니다.','wave','3 / 3'],
      ['각성 · 여명의 일섬','각성 버튼을 누르세요. 공격을 적중하면 각성 게이지가 찹니다.','ult','BOSS'],
      ['성소의 주인을 쓰러뜨리세요','붉은 공격 범위에서 벗어나세요. 체력이 낮아지면 보스가 격노합니다.','dash','BOSS'],
    ];const [title,text,icon,progress]=entries[this.tutorial];return {title,text,icon,progress};
  }
  result(){const time=Math.floor(this.stats.time);const rank=this.stats.damageTaken<300&&this.stats.retries===0?'SSS':this.stats.damageTaken<700&&this.stats.retries===0?'SS':this.stats.retries<2?'S':'A';return {...this.stats,rank,timeText:Math.floor(time/60)+':'+String(time%60).padStart(2,'0'),score:Math.max(0,Math.round(this.stats.kills*1200+this.stats.hits*40+this.stats.maxCombo*180+5000-this.stats.damageTaken*2-this.stats.time*8))};}
}
