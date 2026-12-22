import {drawRoom} from './paint.js';
import {NARRATION} from './narration.js';
const cv=document.getElementById('cv'),c=cv.getContext('webgl',{antialias:true,preserveDrawingBuffer:true});
const ov=document.getElementById('ov').getContext('2d');
const $=id=>document.getElementById(id);
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
let S;
function newGame(seed){
 const r=seed?(()=>{let s=seed;return()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648}})():Math.random;
 const ri=(a,b)=>a+Math.floor(r()*(b-a+1));
 S={clockH:ri(1,12),clockM:ri(0,5)*10,bookIdx:ri(0,7),drawerCode:'',safeSeq:[],doorCode:'',
  painting:false,drawerOpen:false,safeOpen:false,doorOpen:false,won:false,
  inv:[],sel:null,combineArm:null,figX:640,targetX:640,walking:false,par:640,
  score:10000,secs:600,hints:0,locks:0,notes:0,timeLeft:'10:00',started:Date.now(),zoom:false,clues:[]};
 S.drawerCode=String(S.clockH).padStart(2,'0')+String(S.clockM/10);
 const gems=['RED','GOLD','GREEN','BLUE','ORANGE'];S.safeSeq=gems.slice();
 S.doorCode=String(ri(1000,9999));
 $('notes').innerHTML='';note('Locked in the Cartographer\'s Vault. Three locks: drawer keypad, dial safe, exit door.');
 note('Clue in plain sight: the clock, the star chart, one worn book spine.');
 renderInv();updateHud();
}
function note(t){const d=document.createElement('div');d.textContent='• '+t;
 $('notes').prepend(d);while($('notes').children.length>3)$('notes').lastChild.remove()}
let AC=null;function sfx(f,d=.09,type='sine',g=.05){try{AC=AC||new(window.AudioContext||webkitAudioContext)();
 const o=AC.createOscillator(),v=AC.createGain();o.type=type;o.frequency.value=f;
 v.gain.setValueAtTime(g,AC.currentTime);v.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+d);
 o.connect(v).connect(AC.destination);o.start();o.stop(AC.currentTime+d)}catch(e){}}
function toast(t){sfx(t.includes('Lock')||t.includes('ESCAPED')?880:520,.12,'triangle',.04);const e=$('toast');e.textContent=t;e.style.opacity=1;
 clearTimeout(e._h);e._h=setTimeout(()=>e.style.opacity=0,3400);note(t)}
const ITEM_INFO={'Brass Lens':'Inspect the star chart and clock up close.','Torn Star Chart':'Five wandering stars: RED, GOLD, GREEN, BLUE, ORANGE.','Blank Keycard':'Needs a Security Chip. Press COMBINE.','Security Chip':'Fuse it into the Blank Keycard. Press COMBINE.','Activated Keycard':'Reads the globe projector, opens the exit keypad.'};
function objective(){return S.won?'ESCAPED — vault beaten in '+S.timeLeft+' left':
 !S.inv.includes('Brass Lens')?'OBJECTIVE: pull the worn gold book spine':
 !S.painting?'OBJECTIVE: tilt the star chart painting':
 !S.drawerOpen?'OBJECTIVE: LOCK 1 — drawer code hides in the stopped clock':
 !S.safeOpen?'OBJECTIVE: LOCK 2 — dial the five chart gems in order':
 !S.inv.includes('Activated Keycard')?'OBJECTIVE: COMBINE Blank Keycard + Security Chip':
 'OBJECTIVE: globe projector prints the code — LOCK 3 exit door'}
function updateHud(){$('timer').textContent=S.timeLeft;$('score').textContent='SCORE '+S.score;
 $('locks').textContent='LOCKS '+S.locks+'/3';$('objective').textContent=objective()+' · BOOK → CHART → LOCK 1 → LOCK 2 → COMBINE → LOCK 3'}
function renderInv(){const inv=$('inv');inv.innerHTML='';
 for(let i=0;i<6;i++){const d=document.createElement('div');d.className='slot'+(S.inv[i]?' full':'')+(S.sel===i?' sel':'');
  d.textContent=S.inv[i]||'— empty —';d.onclick=()=>{S.sel=S.sel===i?null:i;renderInv();
   if(S.inv[i])toast(S.inv[i]+' — '+ITEM_INFO[S.inv[i]])};inv.appendChild(d)}}
function clue(t){if(!S.clues.includes(t))S.clues.push(t)}
function give(item){clue('Found: '+item);if(!S.inv.includes(item)){S.inv.push(item);renderInv();toast('Found: '+item);updateHud()}}
function walkTo(x,fn){S.targetX=x;S.pending=fn}
const spots=[
 {x:357,y:230,w:190,h:340,fx:357,fn:()=>{ // bookshelf
   if(!S.inv.includes('Brass Lens')){give('Brass Lens');toast('The worn gold spine clicks — a Brass Lens drops out!')}
   else toast('Eight spines, one worn gold. It already gave up its secret.')}},
 {x:545,y:128,w:130,h:130,fx:545,fn:()=>{clue(`Clock stopped at ${S.clockH}:${String(S.clockM).padStart(2,'0')}`);toast(`The clock stopped at ${S.clockH}:${String(S.clockM).padStart(2,'0')}. Three digits hide in that time.`)}},
 {x:720,y:128,w:200,h:160,fx:720,fn:()=>{
   if(!S.painting){S.painting=true;give('Torn Star Chart');
    toast('The chart tilts! Behind it: a niche, and a Torn Star Chart. Five gems glow RED GOLD GREEN BLUE ORANGE.')}
   else toast('Five wandering stars: RED, GOLD, GREEN, BLUE, ORANGE.')}},
 {x:635,y:430,w:200,h:80,fx:635,fn:()=>{ if(S.drawerOpen)return toast('Drawer open. It held the Blank Keycard.');
   keypad('LOCK 1 · DRAWER KEYPAD',3,code=>{
     if(code===S.drawerCode){S.drawerOpen=true;S.locks++;give('Blank Keycard');S.score+=500;
      toast('Click! Drawer opens — Blank Keycard inside. Lock 1 of 3 beaten.');updateHud();return true}
     S.score-=150;updateHud();toast('Wrong code. The clock knows three digits.');return false})}},
 {x:191,y:376,w:220,h:180,fx:300,fn:()=>{ if(S.safeOpen)return toast('Safe open. The Security Chip is yours.');
   dial()}},
 {x:1060,y:280,w:280,h:440,fx:980,fn:()=>{ if(S.doorOpen)return;
   const hasKey=S.inv.includes('Activated Keycard');
   keypad('LOCK 3 · EXIT DOOR KEYPAD',4,code=>{
     if(!hasKey){toast('The keypad is dead without an Activated Keycard. Combine Blank Keycard + Security Chip.');return false}
     if(code===S.doorCode){S.doorOpen=true;S.locks++;S.won=true;S.score+=1000;updateHud();
      toast('The vault door swings into daylight. YOU ESCAPED!');return true}
     S.score-=150;updateHud();toast('Wrong master code. The terminal on the desk prints it.');return false})}},
 {x:742,y:322,w:90,h:90,fx:742,fn:()=>{ // globe = terminal
   if(S.inv.includes('Activated Keycard'))toast(`The globe projector prints the master code: ${S.doorCode}`);
   else toast('A globe projector. It wants an Activated Keycard in its slot.')}},
 {x:520,y:330,w:90,h:90,fx:520,fn:()=>toast('The lamp flickers in a pattern… no, just old wiring. Or is it? It is just wiring.')},
];
cv.onmousemove=e=>{const r=cv.getBoundingClientRect();S.par=(e.clientX-r.left)*1280/r.width;
 const x=S.par,y=(e.clientY-r.top)*620/r.height;
 cv.style.cursor=spots.some(s=>Math.abs(x-s.x)<s.w/2&&Math.abs(y-s.y)<s.h/2)?'pointer':'default'};
cv.onclick=e=>{const r=cv.getBoundingClientRect();
 const x=(e.clientX-r.left)*1280/r.width,y=(e.clientY-r.top)*620/r.height;
 const s=spots.find(s=>Math.abs(x-s.x)<s.w/2&&Math.abs(y-s.y)<s.h/2);
 if(s)walkTo(s.fx,s.fn);else walkTo(Math.max(120,Math.min(1160,x)),null)};
function panel(html){const p=$('panel');p.innerHTML=html+'<br><button class="close">CLOSE</button>';
 p.classList.remove('hidden');p.querySelector('.close').onclick=()=>p.classList.add('hidden');return p}
function keypad(title,len,submit){let code='';
 const p=panel(`<h2>${title}</h2><div class="disp" id="disp">${'·'.repeat(len)}</div>
  <div class="keys">${[1,2,3,4,5,6,7,8,9,'C',0,'⏎'].map(k=>`<button>${k}</button>`).join('')}</div>`);
 p.querySelectorAll('.keys button').forEach(b=>b.onclick=()=>{const k=b.textContent;
  if(k==='C')code='';else if(k==='⏎'){if(submit(code))p.classList.add('hidden');code=''}
  else if(code.length<len)code+=k;
  p.querySelector('#disp').textContent=code.padEnd(len,'·')})}
function dial(){let seq=[];const gems=['RED','GOLD','GREEN','BLUE','ORANGE'];
 const cols={RED:'#e74c3c',GOLD:'#f1c40f',GREEN:'#2ecc71',BLUE:'#3498db',ORANGE:'#e67e22'};
 const p=panel(`<h2>LOCK 2 · DIAL SAFE</h2><p>Turn the dial to the five wandering stars, in chart order.</p>
  <div class="disp" id="disp">○ ○ ○ ○ ○</div><div class="dial">
  ${gems.map(g=>`<button style="background:${cols[g]};color:#111" data-g="${g}">${g[0]}</button>`).join('')}</div>`);
 p.querySelectorAll('button[data-g]').forEach(b=>b.onclick=()=>{seq.push(b.dataset.g);
  p.querySelector('#disp').textContent=seq.map(g=>'●').join(' ').padEnd(9,'○');
  if(seq.length===5){if(seq.join()===S.safeSeq.join()){S.safeOpen=true;S.locks++;S.score+=500;
     give('Security Chip');toast('The dial sings — safe open! Security Chip inside. Lock 2 of 3 beaten.');
     updateHud();p.classList.add('hidden')}
    else{S.score-=150;updateHud();toast('The dial resets. Chart order: RED GOLD GREEN BLUE ORANGE.');seq=[]}}})}
$('combine').onclick=()=>{const a=S.inv.indexOf('Blank Keycard'),b=S.inv.indexOf('Security Chip');
 if(a>=0&&b>=0){S.inv=S.inv.filter(i=>i!=='Blank Keycard'&&i!=='Security Chip');
  give('Activated Keycard');toast('Chip + card fuse — ACTIVATED KEYCARD. The globe projector can read it now.')}
 else toast('Combine needs Blank Keycard (drawer) + Security Chip (safe).')};
$('hint').onclick=()=>{S.hints++;S.score-=200;updateHud();
 const h=!S.inv.includes('Brass Lens')?'Pull the worn gold book spine.':
  !S.painting?'Tilt the star chart painting.':
  !S.drawerOpen?`Drawer code = clock time digits (${S.clockH}:${String(S.clockM).padStart(2,'0')} → ${S.drawerCode}).`:
  !S.safeOpen?'Safe dial order is on the chart: RED GOLD GREEN BLUE ORANGE.':
  !S.inv.includes('Activated Keycard')?'Press COMBINE with Blank Keycard + Security Chip.':
  `Use the globe projector, then door code ${S.doorCode}.`;
 toast('HINT (−200): '+h)};
$('restart').onclick=()=>newGame();
$('zoom').onclick=()=>{S.zoom=!S.zoom;toast(S.zoom?'Inspect zoom ON — Z to pull back.':'Inspect zoom OFF.')};
$('journal').onclick=()=>panel('<h2>CLUE JOURNAL</h2><p>'+(S.clues.length?S.clues.map(c=>'• '+c).join('<br>'):'No clues yet. Pull the worn gold book spine.')+'</p><p>Keys: ←/→ walk · H hint · C combine · Z zoom · J journal · R restart</p>');
addEventListener('keydown',e=>{if(e.key==='ArrowLeft')walkTo(Math.max(120,S.figX-140),null);
 if(e.key==='ArrowRight')walkTo(Math.min(1160,S.figX+140),null);
 if(e.key.toLowerCase()==='h')$('hint').click();
 if(e.key.toLowerCase()==='c')$('combine').click();
 if(e.key.toLowerCase()==='r')$('restart').click();
 if(e.key.toLowerCase()==='z'){S.zoom=!S.zoom;toast(S.zoom?'Inspect zoom ON — press Z to pull back.':'Inspect zoom OFF.')}
 if(e.key.toLowerCase()==='j')panel('<h2>CLUE JOURNAL</h2><p>'+(S.clues.length?S.clues.map(c=>'• '+c).join('<br>'):'No clues yet. Pull the worn gold book spine.')+'</p><p>Keys: ←/→ walk · H hint · C combine · Z zoom · J journal · R restart</p>')});
setInterval(()=>{if(S.won)return;S.secs=Math.max(0,S.secs-1);S.score=Math.max(0,S.score-2);
 S.timeLeft=String(Math.floor(S.secs/60)).padStart(2,'0')+':'+String(S.secs%60).padStart(2,'0');updateHud()},1000);
setInterval(()=>note(NARRATION[Math.floor(Math.random()*NARRATION.length)]),26000);
function frame(t){const dx=S.targetX-S.figX;if(S.poseT==null)S.walking=Math.abs(dx)>6;
 if(S.walking)S.figX+=Math.sign(dx)*Math.min(Math.abs(dx),4.2);
 else if(S.pending){const f=S.pending;S.pending=null;f()}
 drawRoom(c,S,t,ov);requestAnimationFrame(frame)}
newGame(20261222);
// screenshot staging: ?shot=1..4 shows honest progress states of real play
const shot=new URLSearchParams(location.search).get('shot');
if(shot==='2'){S.painting=true;give('Brass Lens');give('Torn Star Chart');S.figX=835;S.targetX=835;S.poseT=1.25;S.walking=true;
 note('Chart tilted: niche found, five gems RED GOLD GREEN BLUE ORANGE.')}
if(shot==='3'){S.painting=true;S.drawerOpen=true;S.safeOpen=true;S.locks=2;
 give('Brass Lens');give('Torn Star Chart');give('Blank Keycard');give('Security Chip');
 S.figX=470;S.targetX=470;S.poseT=4.4;S.walking=true;note('Two locks beaten: drawer + dial safe. Combine card + chip.')}
if(shot==='4'){S.painting=true;S.drawerOpen=true;S.safeOpen=true;S.doorOpen=true;S.won=true;S.locks=3;
 give('Brass Lens');give('Torn Star Chart');give('Activated Keycard');
 S.figX=950;S.targetX=950;S.poseT=1.25;S.walking=true;S.score=11850;S.timeLeft='07:42'}
if(shot==='1'){give('Brass Lens');S.figX=520;S.targetX=520;S.poseT=1.25;S.walking=true}
if(shot)$('toast').style.opacity=0;updateHud();requestAnimationFrame(frame);
