import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire(import.meta.url),puppeteer=require(process.env.PUPPETEER_CORE||'puppeteer-core');
const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await page.setViewport({width:1440,height:810,deviceScaleFactor:1});
await page.goto('http://127.0.0.1:4173/?test=1',{waitUntil:'networkidle0'});await page.waitForFunction(()=>window.__game?.ready());
await fs.mkdir('outputs/review',{recursive:true});
await page.screenshot({path:'outputs/review/title-desktop.png'});
await page.setViewport({width:915,height:412,deviceScaleFactor:1,isMobile:true,hasTouch:true});
await page.screenshot({path:'outputs/review/title-phone.png'});
await page.tap('#start');await new Promise(r=>setTimeout(r,2000));
await page.screenshot({path:'outputs/review/combat-phone.png'});
let lastRoom=-1;const active=new Set();const control=async desired=>{for(const k of [...active])if(!desired.has(k)){await page.keyboard.up(k);active.delete(k);}for(const k of desired)if(!active.has(k)){await page.keyboard.down(k);active.add(k);}};
const until=Date.now()+230000;let iteration=0;let result=null;
while(Date.now()<until){
 const s=await page.evaluate(()=>{const g=__game.game;return {mode:g.mode,p:g.player,enemies:g.enemies.filter(e=>!e.dead),room:g.room,tutorial:g.tutorial,portal:g.portal,width:g.worldWidth,hazards:g.hazards,stats:g.stats,intro:g.intro};});
 if(s.room!==lastRoom){console.log('ROOM',s.room,'stats',JSON.stringify(s.stats));lastRoom=s.room;await page.screenshot({path:`outputs/review/room-${s.room}.png`});}
 if(s.mode==='clear'){result=s.stats;await page.screenshot({path:'outputs/review/clear-phone.png'});break;}
 if(s.mode==='defeat'){await page.screenshot({path:'outputs/review/defeat-phone.png'});throw Error('Playthrough failed in room '+s.room);}
 if(s.mode==='pause'){throw Error('Unexpected pause');}
 const desired=new Set();const p=s.p;
 const target=s.enemies.sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
 if(s.portal)desired.add('KeyD');else if(target){if(Math.abs(target.x-p.x)>105)desired.add(target.x>p.x?'KeyD':'KeyA');if(Math.abs(target.y-p.y)>16)desired.add(target.y>p.y?'KeyS':'KeyW');if(Math.abs(target.x-p.x)<155&&Math.abs(target.y-p.y)<55)desired.add('KeyJ');}
 if(s.room>0&&s.intro<=0){if(s.tutorial===3||iteration%23===0){await page.keyboard.press('KeyK');}if(s.tutorial===4){await page.keyboard.press('Space');}if(iteration%31===0)await page.keyboard.press('KeyL');if(s.room===2&&p.gauge>=100)await page.keyboard.press('KeyU');
 const danger=s.hazards.find(h=>!h.hit&&h.delay-h.age<.55&&Math.abs(h.x-p.x)<h.rx&&Math.abs(h.y-p.y)<h.ry);if(danger){desired.delete('KeyD');desired.delete('KeyA');desired.add(p.x<danger.x?'KeyA':'KeyD');if(p.cooldowns.dash<=0&&iteration%2===0)await page.keyboard.press('Space');}}
 if(iteration%100===0)console.log('PROGRESS',s.room,Math.round(p.x),s.enemies.length,Math.round(p.hp));
 await control(desired);await new Promise(r=>setTimeout(r,100));iteration++;
}
await control(new Set());
await fs.writeFile('outputs/review/playtest.json',JSON.stringify({result,errors,iterations:iteration},null,2));
console.log('COMPLETE',JSON.stringify({result,errors}));await browser.close();if(!result||errors.length)process.exit(1);
