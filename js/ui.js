const HUMAN=0,SEER=1;const START_N=()=>(typeof BIG!=='undefined'&&BIG[MAP]&&BIG[MAP].start)||40;let MAP='sw';let BOT='seer';const NN_MODELS={};let NN_ORDER=[];let NN_DEFAULT='nnbc12';let BOOT_DEF={map:'sw',mode:'caps',bot:'nnbc12'};let MAP_LIST=[],MAP_META={},MAP_NAMES={},MAP_LOADED={};let NN_TOK=0,NN_BUSY=false;
const NNS3=()=>NN_MODELS[BOT]&&typeof nnFmt==='function'&&NNW&&nnFmt()!=='v2';
// your last turn, as the Alpha 4 networks see it: the board when it started and what you deployed
let NN_H=null;const nnHist=()=>NN_H?{hd:Array.from(NN_H.dep),hc:Array.from(S.o,(v,i)=>v!==NN_H.o0[i]?1:0),hdt:Array.from(S.t,(v,i)=>v-NN_H.t0[i])}:null;
const nnCards=p=>{const h=hands[p];return{c:[hands[0].length,hands[1].length],tv:tradeVal(S.k),hand:[0,1,2,3].map(s=>h.filter(c=>c.s===s).length),ht:h.filter(c=>c.t>=0).map(c=>c.t)};};const NNWC={};
// Online 1v1 is in js/online.js, loaded the first time somebody taps Online. online() = an online game is on the board
let NET=null,NET_P=null;const online=()=>!!NET&&NET.on;const PAGE_V=(document.currentScript&&/\?v=\w+/.exec(document.currentScript.src)||[''])[0];
function loadNet(){return NET?Promise.resolve():NET_P||(NET_P=new Promise((ok,no)=>{const s=document.createElement('script'),bad=()=>{NET_P=null;no(new Error('online.js did not load'));};s.src='js/online.js'+PAGE_V;s.onload=()=>NET?ok():bad();s.onerror=bad;document.head.appendChild(s);}));}
const SHOW_ONLINE=false;// online 1v1 is finished but its button is hidden for now: set to true to bring it back
function goOnline(){loadNet().then(()=>NET.open()).catch(e=>{console.error(e);const m=$('msg');m.textContent='Online play could not be loaded. Check your connection and try again.';m.hidden=false;});}
const OPP=()=>online()?NET.opp:NN_MODELS[BOT]?NN_MODELS[BOT].name:(REDK==='seerc1'?'Seer C1':'Seer Bot');let NAME=i=>MAP==='sw'?E.TERR[KEYS[i]][0]:BIG[MAP].name[KEYS[i]];
const $=id=>document.getElementById(id),svg=$('map'),NS='http://www.w3.org/2000/svg';
function el(t,a){const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);return e;}
let deck=[],discard=[],hands=[[],[]],capTurn=false,pickCards=[],hist=[],fortBase=null;
// Troops each side has lost in battle this game (S.lost: [blue, red]), shown at the top of the battle log. Only battles lower a side's total.
const sideTot=(o,t)=>{const r=[0,0];for(let i=0;i<o.length;i++)if(o[i]===0||o[i]===1)r[o[i]]+=t[i];return r;};
function tallyLost(a,b){for(const p of [0,1])S.lost[p]+=Math.max(0,a[p]-b[p]);}
function tallyFrame(k){if(k<1||!frames[k])return;tallyLost(sideTot(frames[k-1].o,frames[k-1].t),sideTot(frames[k].o,frames[k].t));}
function lossText(){const L=S&&S.lost||[0,0];return(blueBot()?'Blue: troops killed ':'Troops killed ')+L[SEER]+' · troops lost '+L[HUMAN];}
function snap(label){if(online()&&!NET.keep(label))return;hist.push({label,net:online()?NET.mark():null,S:{o:Int8Array.from(S.o),t:Int16Array.from(S.t),c:Int8Array.from(S.c),k:S.k,cap:S.cap,mv:S.mv,lost:S.lost.slice()},pool,phase,sel,adjust:adjust?Object.assign({},adjust):null,fortified,capTurn,hands:hands.map(h=>h.slice()),deck:deck.slice(),discard:discard.slice(),baseT:baseT?Int16Array.from(baseT):null,pickCards:pickCards.slice(),fortBase:fortBase?Int16Array.from(fortBase):null,free:free?new Set(free):null,picker,dz:{pc:pendCap,fm:fortMv}});}
function undo(){const h=hist.pop();if(!h)return;S=h.S;pool=h.pool;phase=h.phase;sel=h.sel;adjust=h.adjust;fortified=h.fortified;capTurn=h.capTurn;hands=h.hands;deck=h.deck;discard=h.discard;baseT=h.baseT;pickCards=h.pickCards;fortBase=h.fortBase;free=h.free;picker=h.picker;if(h.dz){pendCap=h.dz.pc;fortMv=h.dz.fm;}hl=null;if(h.net)NET.back(h.net);else say(HUMAN,'You undo '+h.label+'.');render();}
let tgt=-1,ctx=null,S=null,first=0,turnNo=0,phase='setup',free=null,picker=0,pool=0,sel=-1,adjust=null,fortified=false,frames=null,fi=0,timer=null,log=[],amount='all',winner=-1,baseT=null,liveSet=new Set(),hl=null;
// Capital Conquest: CAPS is on for this game; CAPOF[p] = player p's capital (-1 until chosen); capPicker = who chooses next
let CAPS=false,CAPOF=[-1,-1],capPicker=0,capUndo=null,winHow='elimination';const capMk=[],capPoly=[];
// a capital's troop counter: a 12-sided castle (three battlements), centred on the territory's point
const CAP_PTS='-13,10 -13,-15 -7.5,-15 -7.5,-10 -3,-10 -3,-15 3,-15 3,-10 7.5,-10 7.5,-15 13,-15 13,10';
// ----- map drawing -----
let showNames=false,showBonus=false,cardsOpen=false;const flakes=[];
const SW_COL={'North America':'#D9AE1F','South America':'#D8453B','Europe':'#3A6FD8','Africa':'#8A6A3B','Asia':'#2E9E5B','Australia':'#8A3FD1'};
const SW_BONUS={'North America':3,'South America':2,'Europe':3,'Africa':2,'Asia':5,'Australia':1};
function contOf(i){return MAP==='sw'?E.TERR[KEYS[i]][1]:BIG[MAP].cont[KEYS[i]];}
function colOf(c){return MAP==='sw'?SW_COL[c]:BIG[MAP].col[c];}
function addFlake(x,y,s,w){const g=el('g',{});g.style.pointerEvents='none';g.style.display='none';for(let a=0;a<3;a++){const t=a*Math.PI/3,dx=Math.cos(t)*s,dy=Math.sin(t)*s;const l=el('line',{x1:x-dx,y1:y-dy,x2:x+dx,y2:y+dy,'stroke-width':w,'stroke-linecap':'round'});l.style.stroke='var(--ink)';g.appendChild(l);}for(let a=0;a<6;a++){const t=a*Math.PI/3,ex=x+Math.cos(t)*s*0.62,ey=y+Math.sin(t)*s*0.62;for(const d of[-0.6,0.6]){const tt=t+Math.PI+d;const l=el('line',{x1:ex,y1:ey,x2:ex+Math.cos(tt)*s*0.35,y2:ey+Math.sin(tt)*s*0.35,'stroke-width':w*0.8,'stroke-linecap':'round'});l.style.stroke='var(--ink)';g.appendChild(l);}}svg.appendChild(g);return g;}
const shapes=[],circ=[],ctext=[],labels=[],edges=[];let hlLine=null,hlCase=null,hlHead=null;
// the line has a dark edge under it, so it shows up on blue and red alike
function addLine(w){hlCase=el('line',{'stroke-width':w*1.55,'stroke-linecap':'round'});hlLine=el('line',{'stroke-width':w,'stroke-linecap':'round'});hlCase.style.stroke='var(--ink)';hlLine.style.stroke='var(--arrow)';for(const l of[hlCase,hlLine]){l.style.pointerEvents='none';l.style.opacity=0;svg.appendChild(l);}}
// the arrowhead lies above the troop circles; drawn last by both map builders
function addHead(){hlHead=el('polygon',{'stroke-linejoin':'round'});hlHead.style.pointerEvents='none';hlHead.style.fill='var(--arrow)';hlHead.style.stroke='var(--ink)';hlHead.style.display='none';svg.appendChild(hlHead);}
// line from the middle of one circle towards the other; the head's tip touches the target's circle, or sits between the two when they nearly touch
function drawHl(h,D){if(!h||!D){hlCase.style.opacity=hlLine.style.opacity=0;hlHead.style.display='none';return;}
 const u=MAP==='sw'?1:2.6,[x1,y1]=N[KEYS[h[0]]],[x2,y2]=N[KEYS[h[1]]],dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy)||1,rad=i=>(D.t[i]>=100?17:D.t[i]>=10?14.5:12)*u,r1=rad(h[0]),r2=rad(h[1]),gap=L-r1-r2,len=Math.max(8,Math.min(14,(gap/u)+9))*u,half=len/2;
 const tip=gap>=len?L-r2:Math.min(L-r2+(len-gap)/2,L-r2*0.62),base=tip-len,ux=dx/L,uy=dy/L,at=(a,b)=>(x1+ux*a-uy*b)+','+(y1+uy*a+ux*b);
 for(const l of[hlCase,hlLine]){l.setAttribute('x1',x1);l.setAttribute('y1',y1);l.setAttribute('x2',x1+ux*(base+len*0.4));l.setAttribute('y2',y1+uy*(base+len*0.4));l.style.opacity=1;}
 hlHead.setAttribute('points',at(tip,0)+' '+at(base,half)+' '+at(base+len*0.22,0)+' '+at(base,-half));hlHead.setAttribute('stroke-width',1.1*u);hlHead.style.display='';}
function buildSW(){

KEYS.forEach((k,i)=>{const g=el('g',{'stroke-width':0.6,'stroke-linejoin':'round'});g.style.stroke='var(--line)';SH[k].forEach(p=>g.appendChild(el('polygon',{points:p})));svg.appendChild(g);shapes[i]=g;g.addEventListener('click',()=>tap(i));});
function line(p,dash){const[a,b]=p.split('-');const l=el('line',{x1:N[a][0],y1:N[a][1],x2:N[b][0],y2:N[b][1],'stroke-width':0.9});l.style.stroke='var(--line)';l.style.pointerEvents='none';if(dash)l.setAttribute('stroke-dasharray','4 3');svg.appendChild(l);edges.push([IDX[a],IDX[b],l]);}
LAND.forEach(p=>line(p,false));SEA.forEach(p=>line(p,true));
(WRAP.length?WRAP:[['M58 51 H0','Canada','Russia'],['M280 51 H380','Canada','Russia'],['M85 219 V258 H0','Andean','EAus'],['M352 243 H380','Andean','EAus']]).forEach(([d,a,b])=>{const p=el('path',{d,fill:'none','stroke-width':0.9,'stroke-dasharray':'4 3'});p.style.stroke='var(--line)';p.style.pointerEvents='none';svg.appendChild(p);edges.push([IDX[a],IDX[b],p]);});
addLine(3);
KEYS.forEach((k,i)=>{const[x,y]=N[k];const c=el('circle',{cx:x,cy:y,r:9});c.style.pointerEvents='none';const t=el('text',{x,y,'text-anchor':'middle','dominant-baseline':'central','font-size':14,'font-weight':600});t.style.fontFamily='var(--display)';t.style.pointerEvents='none';svg.appendChild(c);const cp=el('polygon',{points:CAP_PTS,'stroke-linejoin':'round'});cp.style.pointerEvents='none';cp.style.display='none';svg.appendChild(cp);capPoly[i]=cp;svg.appendChild(t);circ[i]=c;ctext[i]=t;});
KEYS.forEach((k,i)=>{const[x,y]=N[k];const s=el('text',{x:x+11,y:y-11,'text-anchor':'middle','dominant-baseline':'central','font-size':15,'stroke-width':2.5,'paint-order':'stroke','stroke-linejoin':'round'});s.textContent='★';s.style.fill='var(--gold)';s.style.stroke='var(--ink)';s.style.pointerEvents='none';s.style.display='none';svg.appendChild(s);capMk[i]=s;});
KEYS.forEach((k,i)=>{const[,,ls,lx,ly,an]=N[k];const lab=el('text',{'text-anchor':an,'font-size':10,'stroke-width':3,'paint-order':'stroke','stroke-linejoin':'round'});lab.style.fill='var(--ink)';lab.style.stroke='var(--surface)';lab.style.pointerEvents='none';lab.style.fontFamily='var(--body)';ls.forEach((s,j)=>{const sp=el('tspan',{x:lx,y:ly+j*11,'dominant-baseline':'central'});sp.textContent=s;lab.appendChild(sp);});svg.appendChild(lab);labels[i]=lab;});
addHead();
KEYS.forEach((k,i)=>{const[x,y]=N[k];const h=el('circle',{cx:x,cy:y,r:14,fill:'transparent',tabindex:0,role:'button','aria-label':NAME(i)});h.style.cursor='pointer';h.addEventListener('click',()=>tap(i));h.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tap(i);}});svg.appendChild(h);});
}
function buildBig(M){const P=k=>N[k];
 for(const c in M.out)for(const p of M.out[c]){const o=el('polygon',{points:p,fill:'none','stroke-width':11,'stroke-linejoin':'round'});o.style.stroke='var(--ink)';o.style.pointerEvents='none';svg.appendChild(o);}
 M.keys.forEach((k,i)=>{const g=el('g',{'stroke-width':2.5,'stroke-linejoin':'round'});g.style.cursor='pointer';g.style.stroke='var(--ink)';g.appendChild(el('polygon',{points:M.shapes[k].p}));svg.appendChild(g);shapes[i]=g;g.addEventListener('click',()=>tap(i));});
 for(const p in M.lanes){const[a,b]=p.split('-').map(s=>M.pre+s);const pth=el('path',{d:M.lanes[p],fill:'none','stroke-width':4,'stroke-dasharray':'14 10','stroke-linecap':'round'});pth.style.stroke='var(--muted)';pth.style.pointerEvents='none';svg.appendChild(pth);edges.push([M.keys.indexOf(a),M.keys.indexOf(b),pth]);}
 addLine(7.8);
 M.keys.forEach((k,i)=>{const[x,y]=P(k);const c=el('circle',{cx:x,cy:y,r:18});c.style.pointerEvents='none';const t=el('text',{x,y,'text-anchor':'middle','dominant-baseline':'central','font-size':40,'font-weight':600});t.style.fontFamily='var(--display)';t.style.pointerEvents='none';svg.appendChild(c);const cp=el('polygon',{points:CAP_PTS,'stroke-linejoin':'round'});cp.style.pointerEvents='none';cp.style.display='none';svg.appendChild(cp);capPoly[i]=cp;svg.appendChild(t);circ[i]=c;ctext[i]=t;});
 M.keys.forEach((k,i)=>{const[,,ls,lx,ly,an]=P(k);const lab=el('text',{'text-anchor':an,'font-size':20,'stroke-width':5,'paint-order':'stroke','stroke-linejoin':'round'});lab.style.fill='var(--ink)';lab.style.stroke='var(--surface)';lab.style.pointerEvents='none';lab.style.fontFamily='var(--body)';const sp=el('tspan',{x:lx,y:ly,'dominant-baseline':'central'});sp.textContent=ls[0];lab.appendChild(sp);svg.appendChild(lab);labels[i]=lab;});
 M.keys.forEach((k,i)=>{const[x,y]=P(k);flakes[i]=addFlake(x,y,20,3.5);});
 addHead();
 M.keys.forEach((k,i)=>{const[x,y]=P(k);const h=el('circle',{cx:x,cy:y,r:26,fill:'transparent',tabindex:0,role:'button','aria-label':M.name[k]});h.style.cursor='pointer';h.addEventListener('click',()=>tap(i));h.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tap(i);}});svg.appendChild(h);});}
async function ensureMap(m){if(MAP_LOADED[m])return;const meta=MAP_META[m];if(!meta)throw new Error('Unknown map: '+m);const r=await fetch(meta.file);if(!r.ok)throw new Error(meta.file+': HTTP '+r.status);const data=await r.json();registerMapData(data);MAP_LOADED[m]=true;}
function setMap(m){MAP=m;useSearch(m!=='sw');if(m==='sw'){KEYS=E.KEYS;}else{KEYS=BIG[m].keys;}NT=KEYS.length;IDX={};KEYS.forEach((k,i)=>IDX[k]=i);
 svg.innerHTML='';capMk.length=0;capPoly.length=0;flakes.length=0;shapes.length=0;circ.length=0;ctext.length=0;labels.length=0;edges.length=0;
 if(m==='sw'){svg.setAttribute('viewBox','0 0 380 288');svg.style.minWidth='';buildSW();KEYS.forEach((k,i)=>{flakes[i]=addFlake(N[k][0],N[k][1],7,1.3);});}
 else{svg.setAttribute('viewBox',BIG[m].vb);svg.style.minWidth='';buildBig(BIG[m]);}}
// initial map loaded asynchronously in init()
// ----- helpers -----
function count(p,D){D=D||S;let c=0,t=0;for(const i of ctx.live)if(D.o[i]===p){c++;t+=D.t[i];}return[c,t];}
function connected(a,b){const seen=new Uint8Array(NT);seen[a]=1;const q=[a];while(q.length){const v=q.shift();if(v===b)return true;for(const w of ctx.adj[v])if(!seen[w]&&S.o[w]===HUMAN){seen[w]=1;q.push(w);}}return false;}
// The on-screen evaluation (every trained bot except those marked noEval in bots.json): the red net's value head at the start of each turn, as the bot's share (0..1) of the expected result
const showsEval=M=>!!M&&!M.noEval;
let EVAL=null;
function kappaVal(st,p){let r=null;try{const M=NN_MODELS[BOT];if(!ctx||!S||!showsEval(M)||!NNWC[BOT])return null;withBot(BOT,()=>{if(!nnHas('value'))return;const d=nnDecide(st);if(isFinite(d.value))r=(1+(p===SEER?d.value:-d.value))/2;});}catch(e){r=null;}return r;}
let EVKEY='';
function kappaDraftEval(){if(phase!=='draft'||!free||!free.size||!ctx)return;const key=REDK+':'+free.size+':'+picker;if(key===EVKEY)return;EVKEY=key;const p=picker;
 const o=Array.from(S.o).map((v,i)=>free.has(i)?-2:v),t=o.map(v=>v===-1?0:1);const s=kappaVal({kind:'draft',o,t,p,first:first===p,turn:0},p);EVAL=s==null?null:{s};}
function kappaPlaceEval(){const o=Array.from(S.o),t=o.map(v=>v===-1?0:1);const s=kappaVal({kind:'place',o,t,p:SEER,first:first===SEER,turn:0,r:START_N()-count(SEER)[0]},SEER);EVAL=s==null?null:{s};}
function kappaEval(p){EVAL=null;try{const M=NN_MODELS[BOT];if(!ctx||!S||!showsEval(M)||!NNWC[BOT])return;withBot(BOT,()=>{if(!nnHas('value'))return;
 const d=nnDecide({kind:'deploy',o:S.o,t:S.t,p,first:first===p,turn:turnNo,r:income(S,p,ctx)+(turnNo===1?3:0),cards:nnCards(p),cap:0,hist:p===SEER?histR():null});
 if(isFinite(d.value))EVAL={s:(1+(p===SEER?d.value:-d.value))/2};});}catch(e){EVAL=null;}}
function say(who,text,rmeta){log.push(rmeta?{who,text,rmeta}:{who,text});if(S&&phase!=='replay'){const D=(frames&&fi>=0&&fi<frames.length)?frames[fi]:S;REPLAY.push({o:Int8Array.from(D.o),t:Int16Array.from(D.t),msg:text,hl:D.hl||null,ev:EVAL?EVAL.s:null,ph:phase,tn:['draft','place','capital'].includes(phase)?-1:turnNo,h:[hands[0].length,hands[1].length]});}
 if(online())NET.said(who,text);}
// replay (12 Dec): every logged step keeps a snapshot of the board; at game over, step through them
let REPLAY=[],RPT=null,RPPLAY=false;
const replayMs=()=>botSpeed==='fast'?90:botSpeed==='2x'?400:800;
function startReplay(){if(!REPLAY.length)return;stopReplayTimer();togglePanel('logPanel','logBtn',false);phase='replay';frames=REPLAY;fi=0;RPPLAY=false;drawStrip();render();}
function stopReplayTimer(){clearTimeout(RPT);RPT=null;}
function replayTo(k){RPPLAY=false;stopReplayTimer();fi=Math.max(0,Math.min(REPLAY.length-1,k));render();}
function replayStep(d){replayTo(fi+d);}
// previous / next turn: back goes to the start of this turn first, as on a music player; everything before the first turn counts as one
function replayTurn(d){const t=REPLAY[fi].tn;let k=fi;if(d>0){while(k<REPLAY.length-1&&REPLAY[k].tn<=t)k++;}else{const start=j=>{while(j>0&&REPLAY[j-1].tn===REPLAY[j].tn)j--;return j;};k=start(fi);if(k===fi&&k>0)k=start(k-1);}replayTo(k);}
function replayTick(){if(!RPPLAY)return;if(fi>=REPLAY.length-1){RPPLAY=false;render();return;}fi++;render();RPT=setTimeout(replayTick,replayMs());}
function replayToggle(){RPPLAY=!RPPLAY;stopReplayTimer();if(RPPLAY){if(fi>=REPLAY.length-1)fi=0;render();RPT=setTimeout(replayTick,replayMs());}else render();}
function exitReplay(){stopReplayTimer();RPPLAY=false;frames=null;fi=0;phase='over';render();}
// The strip under the map in a replay is the whole game from left to right: blue above the middle line = the bot's own rating has you ahead, red below = it has itself ahead,
// and the band along the bottom shows whose turn it is. Bots without a rating get the band alone.
function drawStrip(){const V=$('rpSvg');if(!V)return;const n=REPLAY.length,x=k=>n<2?0:Math.min(k,n-1)/(n-1)*1000,rated=REPLAY.some(f=>f.ev!=null);let h='',k=0;
 const rect=(a,b,y,ht,c,o)=>'<rect x="'+a.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+Math.max(0.6,b-a).toFixed(1)+'" height="'+ht.toFixed(1)+'" style="fill:'+c+';opacity:'+o+'"/>';
 while(k<n){let e=k;while(e+1<n&&REPLAY[e+1].tn===REPLAY[k].tn&&REPLAY[e+1].ev===REPLAY[k].ev)e++;const f=REPLAY[k],a=x(k),turnEnds=e+1<n&&REPLAY[e+1].tn!==f.tn,b=x(e+1)-(turnEnds?2:0),p=f.tn<0?-1:f.tn%2===0?first:1-first,c=p<0?'var(--line)':p===HUMAN?'var(--tblue)':'var(--tred)';
  if(rated&&f.ev!=null){const you=1-f.ev,d=Math.abs(you-0.5)*78;h+=you>=0.5?rect(a,b,43-d,Math.max(1,d),'var(--tblue)',0.85):rect(a,b,43,Math.max(1,d),'var(--tred)',0.85);}
  h+=rated?rect(a,b,88,12,c,1):rect(a,b,34,32,c,0.85);k=e+1;}
 if(rated)h+='<line x1="0" x2="1000" y1="43" y2="43" vector-effect="non-scaling-stroke" style="stroke:var(--muted);stroke-width:1"/>';V.innerHTML=h;}
const SYM=['Infantry','Cavalry','Artillery','Wild'];
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;[a[i],a[j]]=[a[j],a[i]];}return a;}
function buildDeck(){deck=ctx.live.map((t,n)=>({t,s:n%3}));deck.push({t:-1,s:3},{t:-1,s:3});shuffle(deck);discard=[];hands=[[],[]];pickCards=[];}
function cardName(c){return c.s===3?'Wild':SYM[c.s]+', '+NAME(c.t);}
function drawCard(p){if(!deck.length){deck=shuffle(discard);discard=[];}if(!deck.length)return;const c=deck.pop();hands[p].push(c);S.c[p]=hands[p].length;say(p,p===HUMAN?'You earn a card: '+cardName(c)+'.':OPP()+' earns a card. It holds '+hands[p].length+'.');}
function isSet(cs){if(cs.length!==3)return false;if(cs.some(c=>c.s===3))return true;const a=cs.map(c=>c.s);return(a[0]===a[1]&&a[1]===a[2])||(a[0]!==a[1]&&a[1]!==a[2]&&a[0]!==a[2]);}
function bonusSpot(cs,p){for(const c of cs)if(c.t>=0&&S.o[c.t]===p)return c.t;return -1;}
function bestSet(p){const h=hands[p];let best=null,bs=-1e9;for(let a=0;a<h.length;a++)for(let b=a+1;b<h.length;b++)for(let c=b+1;c<h.length;c++){const cs=[h[a],h[b],h[c]];if(!isSet(cs))continue;const sc=(bonusSpot(cs,p)>=0?2:0)-cs.filter(x=>x.s===3).length;if(sc>bs){bs=sc;best=[a,b,c];}}return best;}
function doTrade(p,idx){const cs=idx.map(i=>hands[p][i]);const spot=bonusSpot(cs,p);hands[p]=hands[p].filter((_,i)=>!idx.includes(i));discard.push(...cs);const v=tradeVal(S.k);S.k++;S.c[p]=hands[p].length;if(spot>=0){S.t[spot]+=2;if(p===HUMAN&&baseT)baseT[spot]+=2;}return{v,spot,cs};}
function amt(left){return amount==='all'?left:Math.min(left,+amount);}
// ----- flow -----
// the neural bot's weights (nn-sw.js, about 2.7 MB) are loaded the first time it is chosen
function nnEnsure(done){const M=NN_MODELS[BOT];if(NNWC[BOT]){NNW=NNWC[BOT];done();return;}
 const findB=()=>$('startBtn')||[...document.querySelectorAll('#bar button')].find(x=>/^(Start game|Loading|Couldn|Load failed)/.test(x.textContent));
 const key=BOT;let b=findB();const label=t=>{b=findB()||b;if(b){b.textContent=t;b.disabled=/^Loading/.test(t);}const m=$('msg');if(m)m.textContent=t;};label('Loading the network…');
 const fail=e=>{console.error(e);label('Load failed ('+(e&&e.message||e)+') — tap to retry');};
 fetch(M.hdr).then(r=>{if(!r.ok)throw new Error(M.hdr+': HTTP '+r.status);return r.json();}).then(hdr=>fetch(M.bin).then(async r=>{if(!r.ok)throw new Error(M.bin+': HTTP '+r.status);
  const total=+r.headers.get('content-length')||0;if(!r.body||!r.body.getReader)return r.arrayBuffer();const rd=r.body.getReader();const parts=[];let got=0;
  for(;;){const{done:d,value}=await rd.read();if(d)break;parts.push(value);got+=value.length;if(total)label('Loading the network… '+Math.floor(got/total*100)+'%');}
  const buf=new Uint8Array(got);let o=0;for(const p of parts){buf.set(p,o);o+=p.length;}return buf.buffer;}).then(raw=>{if(M.bin.endsWith('.bin'))return raw;label('Loading the network… unpacking');const txt=new TextDecoder().decode(raw).trim();const bin=Uint8Array.from(atob(txt),c=>c.charCodeAt(0));return bin.buffer;}).then(buf=>{NNWC[key]=(M.int8?nnLoadInt8(hdr,buf):nnLoadBin(hdr,buf));label('Start game');done();})).catch(fail);}
// Blue player: "you", or a bot for this map (watch mode). Watched games are not saved to the diary or the logs.
let BLUE='you',FRAME_P=1,NN_R=null;const blueBot=()=>BLUE!=='you';
const BNAME=()=>(NN_MODELS[BLUE]?NN_MODELS[BLUE].name:(BLUE==='seerc1'?'Seer C1':'Seer Bot'))+' (Blue)';
function withBot(k,fn){const sb=BOT,sw=NNW;BOT=k;NNW=NN_MODELS[k]?NNWC[k]:null;try{return fn();}finally{BOT=sb;NNW=sw;}}
const histR=()=>NN_R?{hd:Array.from(NN_R.dep),hc:Array.from(S.o,(v,i)=>v!==NN_R.o0[i]?1:0),hdt:Array.from(S.t,(v,i)=>v-NN_R.t0[i])}:null;
function blueDraft(){return withBot(BLUE,()=>NN_MODELS[BLUE]?(zIsZ()?zDraftPick(S,HUMAN,first,free):nnDraftPick(S,HUMAN,first,free)):seerPick(HUMAN));}
function placeBlue(){const n=START_N()-count(HUMAN)[0];const o=withBot(BLUE,()=>{if(NN_MODELS[BLUE])return zIsZ()?zPlacement(S,HUMAN,first,n,Math.random):nnPlacement(S,HUMAN,first,n,Math.random);
 const mix=placementMix2(S,ctx,first,3,HUMAN);const opts=first===HUMAN?mix.B:mix.R,pr=first===HUMAN?mix.p:mix.q;let r=Math.random()*pr.reduce((a,b)=>a+b,0),k=0;for(;k<pr.length-1;k++){r-=pr[k];if(r<=0)break;}return c1Place(HUMAN,opts[k]);});
 for(const[i,m]of o)S.t[i]+=m;say(HUMAN,BNAME()+' placed '+o.map(([i,m])=>m+' on '+NAME(i)).join(' and ')+'.');confirmPlace();}
function blueTurn(){const p=HUMAN;FRAME_P=HUMAN;phase='seer';frames=[];fi=-1;render();timer=setTimeout(()=>{const extra=turnNo===1?3:0;
 NN_H={o0:Int8Array.from(S.o),t0:Int16Array.from(S.t),dep:new Int16Array(S.t.length)};
 const rec=(type,f,w,x,y,won,meta)=>{let m;const B=BNAME();if(type==='deploy')NN_H.dep[f]+=x;if(type==='la')m=B+' looked ahead: it '+x+'.';else if(type==='note')m=B+' sees a '+(meta&&meta.fin==='cap'?'100% capital win':meta&&meta.fin==='elim'?'100% elimination':x+'% chance to win')+' this turn and goes for it.';else if(type==='deploy')m=B+' deploys '+x+' on '+NAME(f)+'.';else if(type==='attack'){const bp=LAST_DICE==='bb'&&!tzMap()?' ['+Math.round(bbBattle(x,y,isCap(w)).p*100)+'%]':'';m=B+(LAST_DICE==='true'?' slow-rolls ':' attacks ')+NAME(w)+' from '+NAME(f)+', '+x+' against '+y+(LAST_DICE==='true'?' (true dice, '+pct(trueP(x,y,isCap(w)))+' against Blitz '+pct(bbBattle(x,y,isCap(w)).p)+(LAST_SWITCH?'; once it was '+LAST_SWITCH[0]+' against '+LAST_SWITCH[1]+', Blitz gave the better chance, so it blitzed the rest':'')+')':bp)+': '+(won?'takes it with '+S.t[w]+' left.':'fails, and '+NAME(w)+' holds with '+S.t[w]+'.');}else if(type==='roll')m=B+' rolls once on '+NAME(w)+' from '+NAME(f)+', '+x+' against '+y+': now '+(S.t[f]-1)+' against '+S.t[w]+'.';else if(type==='move')m=B+' moves '+x+' into '+NAME(w)+', leaving '+y+' on '+NAME(f)+'.';else m=B+' fortifies '+x+' from '+NAME(f)+' to '+NAME(w)+'.';frames.push({o:Int8Array.from(S.o),t:Int16Array.from(S.t),msg:m,hl:w>=0?[f,w]:null});};
 withBot(BLUE,()=>{const nn=!!NN_MODELS[BLUE],z=nn&&zIsZ();S.mv=p;S.cap=0;let ex=extra;const bs=bestSet(p);
  if(bs){let trade=hands[p].length>=5;if(!trade&&z)trade=zTradeDecision(S,p,first===p,turnNo,zCards(p),zTradeInfo(p,bs));else if(!trade&&nn){trade=nnTradeDecision(S,p,first,turnNo,nnCards(p),histR());if(!trade&&finishTradeHelps(S,p,ctx,income(S,p,ctx)+extra,turnNo))trade=true;}else if(!trade){const d=seerTradeDecision(S,p,ctx,income(S,p,ctx)+extra,tradeVal(S.k),bonusSpot(bs.map(i=>hands[p][i]),p),turnNo===0?3:0);trade=d.trade;}
   if(trade){const r=doTrade(p,bs);ex+=r.v;frames.push({o:Int8Array.from(S.o),t:Int16Array.from(S.t),msg:BNAME()+' trades in '+r.cs.map(c=>c.s===3?'Wild':SYM[c.s]).join(', ')+' for '+r.v+' troops'+(r.spot>=0?', with 2 more on '+NAME(r.spot):'')+'.',hl:null});}
   else frames.push({o:Int8Array.from(S.o),t:Int16Array.from(S.t),msg:BNAME()+' holds its cards instead of trading.',hl:null});}
  if(z)zTurn(S,p,ctx,Math.random,ex,first===p,turnNo,rec,zCards(p));else if(nn)nnTurn(S,p,ctx,Math.random,ex,first===p,turnNo,rec,nnCards(p),histR());else seerTurnX(S,p,ctx,Math.random,ex,turnNo===0?3:0,rec);});
 stepFrame();},40);}
function endBlue(){frames=null;hl=null;if(turnNo>=5&&capWinner()>=0&&alive(S,SEER,ctx)){finish(capWinner(),'capitals');return;}if(!alive(S,SEER,ctx)){finish(HUMAN);return;}if(turnNo>=6&&capWinner()===HUMAN){finish(HUMAN,'capitals');return;}if(S.cap){drawCard(HUMAN);noCardStreak[HUMAN]=0;}else noCardStreak[HUMAN]++;S.cap=0;turnNo++;beginTurn(SEER);}
// Alternating: random for the first game, then the other player moves first each new game (remembered in this browser)
let ALT_LAST=null;function altFirst(){let last=ALT_LAST;try{const v=localStorage.getItem('seerAltFirst');if(v!==null)last=+v;}catch(e){}const f=last===0||last===1?1-last:(Math.random()<0.5?HUMAN:SEER);ALT_LAST=f;try{localStorage.setItem('seerAltFirst',String(f));}catch(e){}return f;}
async function newGame(){const selMap=$('optMap').value;if(!MAP_LOADED[selMap]){try{await ensureMap(selMap);}catch(e){const m=$('msg');if(m)m.textContent='Could not load map ('+e.message+')';return;}}REPLAY=[];EVAL=null;EVKEY='';RPPLAY=false;stopReplayTimer();NN_R=null;capUndo=null;REDK=$('optBot').value;C1_INTENT[0]=C1_INTENT[1]=-1;C1G=null;NN_H=null;zHbReset();NN_TOK++;NN_BUSY=false;BOT=$('optBot').value;BLUE=$('optBlue')?$('optBlue').value:'you';if(NN_MODELS[BLUE]&&!NNWC[BLUE]){const sb=BOT;BOT=BLUE;nnEnsure(()=>{BOT=sb;NNW=NNWC[sb]||null;newGame();});return;}if(!NN_MODELS[BOT])NNW=null;if(NN_MODELS[BOT]){const nm=NN_MODELS[BOT].map||'sw';if(selMap!==nm){const m=$('msg');if(m)m.textContent=NN_MODELS[BOT].name+' only plays '+(MAP_NAMES[nm]||nm)+'. Pick that map, or Seer as the opponent.';return;}if(NNW!==NNWC[BOT]||!NNW){nnEnsure(newGame);return;}}
 clearTimeout(timer);stopTurnTimer();setPause(false,true);frames=null;if(selMap!==MAP)setMap(selMap);turnMs=$('optTimer').value==='off'?0:(+$('optTimer').value)*1000;pendCap=null;fortMv=null;noCardStreak=[0,0];TURN_TELEM={};turnStartMs=0;turnPausedMs=0;pauseAtMs=0;const o=$('optFirst').value;first=o==='you'?HUMAN:o==='seer'?SEER:o==='alt'?altFirst():(Math.random()<0.5?HUMAN:SEER);const PP=getBlizzPairs(MAP);const pair=$('optBlizz').value==='2'?PP[(Math.random()*PP.length)|0]:[];ctx=MAP==='sw'?makeCtx(pair):bigCtx(BIG[MAP],pair);liveSet=new Set(ctx.live);S={o:new Int8Array(NT).fill(-1),t:new Int16Array(NT),c:Int8Array.from([0,0]),k:0,cap:0,mv:-1,lost:[0,0]};free=new Set(ctx.live);buildDeck();hist=[];log=[];turnNo=0;CAPS=!!$('optMode')&&$('optMode').value==='caps';CAPSET=null;CAPOF=[-1,-1];winHow='elimination';sel=-1;adjust=null;winner=-1;hl=null;
 phase='draft';say(-1,(first===HUMAN?(blueBot()?BNAME()+' moves':'You move'):OPP()+' moves')+' first.'+(pair.length?' Blizzards on '+pair.map(k=>NAME(KEYS.indexOf(k))).join(' and ')+'.':''));startDiary(pair);
 if($('optDeal').value==='deal'){const a=[...free];for(let i=a.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;[a[i],a[j]]=[a[j],a[i]];}const fc=Math.ceil(a.length/2);a.forEach((t,i)=>S.o[t]=i<fc?first:1-first);free.clear();startPlace();}
 // Meta: both sides' territories picked alternately as the red bot would draft (a neural bot's own top picks; otherwise Seer's draft rules)
 else if($('optDeal').value==='meta'){const nnm=NNS3();let pk=first;while(free.size){const i=nnm?nnDraftPick(S,pk,first,free):seerPick(pk);S.o[i]=pk;free.delete(i);pk=1-pk;}say(-1,nnm?'Territories picked for both players by '+OPP()+'’s own draft choices.':'Territories picked for both players by Seer’s draft rules.');startPlace();}
 else{phase='draft';picker=first;draftStep();}}
function seerPick(me=SEER){const op=1-me,isFirst=first===me;const byBc=(a,b)=>ctx.bc[a]-ctx.bc[b]||a-b;const lowest=arr=>arr.slice().sort(byBc)[0];
 const info=ctx.conts.filter(ct=>ct.m.length>=2).map(ct=>{const f=ct.m.filter(i=>free.has(i)),taken=ct.m.filter(i=>!free.has(i));return{f,taken,mine:taken.length>0&&taken.every(i=>S.o[i]===me),theirs:taken.length>0&&taken.every(i=>S.o[i]===op)};});
 const blocks=info.filter(c=>c.f.length===1&&c.theirs).map(c=>c.f[0]);
 const completes=info.filter(c=>c.f.length===1&&c.mine).map(c=>c.f[0]);
 // 0: moving first, always complete its own bonus when it can
 // Seer C1: blocking the opponent's bonus comes even before completing its own
 if(c1On(me)&&blocks.length)return lowest(blocks);
 if(isFirst&&completes.length)return lowest(completes);
 // 1: never let the opponent start with a bonus

 if(blocks.length)return lowest(blocks);
 // Seer C1: its central pick (the future capital spot) comes after the two bonus rules above, so it never lets the opponent
 // start with a whole bonus
 if(c1On(me)){const fp=c1FirstPick(me);if(fp>=0)return fp;}
 // 3: two left in a bonus whose other territories are mine (or that has no others): take the lower-betweenness one, forcing them onto the other
 const two=info.filter(c=>c.f.length===2);
 const p2=two.filter(c=>c.mine||c.taken.length===0).map(c=>lowest(c.f));if(p2.length)return lowest(p2);
 // 4: two left in a bonus whose other territories are theirs: take the lower-betweenness one before they leave me the worse one
 const p3=two.filter(c=>c.theirs).map(c=>lowest(c.f));if(p3.length)return lowest(p3);
 // 5: lowest betweenness (Seer C1: the blend with capital betweenness)
 return c1On(me)&&CF.DRAFT?c1Lowest(me):lowest([...free]);}
function draftStep(){if(online()){if(!free.size)startPlace();else{startTurnTimer(picker);render();}return;}if(blueBot()){if(!free.size){startPlace();return;}if(paused){timer=setTimeout(draftStep,300);return;}const p=picker;const i=p===HUMAN?blueDraft():zIsZ()?zDraftPick(S,SEER,first,free):NNS3()?nnDraftPick(S,SEER,first,free):seerPick();S.o[i]=p;free.delete(i);say(p,(p===HUMAN?BNAME():OPP())+' picks '+NAME(i)+'.');picker=1-p;render();timer=setTimeout(draftStep,paceMs(free.size?700:1000));return;}
 while(free.size&&picker===SEER){const i=zIsZ()?zDraftPick(S,SEER,first,free):NNS3()?nnDraftPick(S,SEER,first,free):seerPick();S.o[i]=SEER;free.delete(i);say(SEER,OPP()+' picks '+NAME(i)+'.');picker=HUMAN;}if(!free.size)startPlace();else{startTurnTimer(HUMAN);render();}}
function startPlace(){for(const i of ctx.live)S.t[i]=1;kappaPlaceEval();zHbDraftEnd(S);baseT=Int16Array.from(S.t);pool=START_N()-count(HUMAN)[0];phase='place';if(blueBot()){placeBlue();return;}startTurnTimer(HUMAN);render();}
// two-stack opening (TWO_STACK in the engine): Seer samples a single stack or a legal 2-stack split from the equilibrium mix
// ----- Capital Conquest: capitals are chosen after the placement reveal, first player first -----
// simple rule for bots (step 1): its own territory with the most troops, ties to the higher betweenness
function capRule(p){{const key=p===SEER?REDK:(blueBot()?BLUE:null);if(key&&NN_MODELS[key]&&NN_MODELS[key].c1&&NNWC[key])return withBot(key,()=>{const lg=nnDecide({kind:'capital',o:S.o,t:S.t,p,first:first===p,turn:0,cards:NN_NOCARDS,cap:0,hist:null,cp:CAPOF}).logits;return nnArgmax(lg);});}if(c1On(p)){const ci=C1_INTENT[p]>=0&&S.o[C1_INTENT[p]]===p?C1_INTENT[p]:c1Capital(p);if(ci>=0)return ci;}let b=-1;for(const i of ctx.live)if(S.o[i]===p&&(b<0||S.t[i]>S.t[b]||(S.t[i]===S.t[b]&&ctx.bc[i]>ctx.bc[b])))b=i;return b;}
function afterPlace(){if(!CAPS){beginTurn(first);return;}capPicker=first;hl=null;sel=-1;adjust=null;capStep();}
function undoCap(){if(!capUndo)return;clearTimeout(timer);stopTurnTimer();if(phase==='deploy'&&baseT)S.t=Int16Array.from(baseT);log.length=capUndo.log;delete TURN_EVALS[1];delete TURN_TELEM[1];noCardStreak=[0,0];CAPOF[HUMAN]=-1;CAPOF[SEER]=capUndo.bot;CAPSET=null;if(GAME)delete GAME.capitals;capPicker=HUMAN;phase='capital';hist=[];pool=0;sel=-1;tgt=-1;adjust=null;hl=null;capUndo=null;say(HUMAN,'You undo your capital pick.');render();}
function setCap(p,i){CAPOF[p]=i;say(p,p===HUMAN?(blueBot()?BNAME()+' makes '+NAME(i)+' its capital.':'You make '+NAME(i)+' your capital.'):OPP()+' makes '+NAME(i)+' its capital.');}
function capStep(){if(CAPOF[0]>=0&&CAPOF[1]>=0){CAPSET=new Set(CAPOF);if(GAME){GAME.capitals={you:NAME(CAPOF[HUMAN]),seer:NAME(CAPOF[SEER])};}say(-1,'Each capital gives its holder 2 extra troops a turn and defends with up to 3 dice. From the end of round 3, holding both capitals wins.');beginTurn(first);return;}
 const p=capPicker;phase='capital';if(online()){startTurnTimer(p);render();return;}
 if(blueBot()){if(paused){timer=setTimeout(capStep,300);return;}setCap(p,capRule(p));capPicker=1-p;render();timer=setTimeout(capStep,paceMs(900));return;}
 if(p===SEER){setCap(SEER,capRule(SEER));capPicker=HUMAN;capStep();return;}
 render();}
function capWinner(){if(CAPSET===null)return -1;const a=CAPOF[0],b=CAPOF[1];return S.o[a]===S.o[b]?S.o[a]:-1;}
function confirmPlace2(){if(NNS3()){const o=zIsZ()?zPlacement(S,SEER,first,START_N()-count(SEER)[0],Math.random):nnPlacement(S,SEER,first,START_N()-count(SEER)[0],Math.random);for(const[i,n]of o)S.t[i]+=n;say(SEER,OPP()+' placed '+o.map(([i,n])=>n+' on '+NAME(i)).join(' and ')+'.');afterPlace();return;}const mix=placementMix2(S,ctx,first,3,SEER);const opts=first===SEER?mix.B:mix.R,pr=first===SEER?mix.p:mix.q;let r=Math.random()*pr.reduce((a,b)=>a+b,0),k=0;for(;k<pr.length-1;k++){r-=pr[k];if(r<=0)break;}const o=c1Place(SEER,opts[k]);for(const[i,n]of o)S.t[i]+=n;say(SEER,OPP()+' placed '+o.map(([i,n])=>n+' on '+NAME(i)).join(' and ')+'.');afterPlace();}
function confirmPlace(){if(online()){NET.place();return;}stopTurnTimer();hist=[];if(!blueBot()){const pl=ctx.live.filter(i=>S.o[i]===HUMAN&&S.t[i]>1).sort((a,b)=>S.t[b]-S.t[a]);if(pl.length)say(HUMAN,'You place '+pl.map(i=>(S.t[i]-1)+' on '+NAME(i)).join(', ')+'.');}if(NNS3()||TWO_STACK||(SEER5&&OPEN_BONUS)){confirmPlace2();return;}if(MAP!=='sw'){const mix=placementMix(S,ctx,first,3);const keys=first===SEER?mix.B:mix.R,pr=first===SEER?mix.p:mix.q;let r=Math.random()*pr.reduce((a,b)=>a+b,0),k=0;for(;k<pr.length-1;k++){r-=pr[k];if(r<=0)break;}const spot=keys[k];const n=START_N()-count(SEER)[0];const o=c1Place(SEER,[[spot,n]]);for(const[i,m]of o)S.t[i]+=m;say(SEER,OPP()+' placed '+o.map(([i,m])=>m+' on '+NAME(i)).join(' and ')+'.');afterPlace();return;}const own={};KEYS.forEach((k,i)=>{own[k]=!liveSet.has(i)?'X':(S.o[i]===first?'B':'R');});const res=E.solveAll(own,{start:40,second:3});const keys=first===SEER?res.B:res.R,pr=(first===SEER?res.p:res.q).map(v=>Math.max(0,v));let u=Math.random()*pr.reduce((a,b)=>a+b,0),k=0;for(;k<pr.length-1;k++){u-=pr[k];if(u<=0)break;}const spot=IDX[keys[k]];const n=START_N()-count(SEER)[0];const o=c1Place(SEER,[[spot,n]]);for(const[i,m]of o)S.t[i]+=m;say(SEER,OPP()+' placed '+o.map(([i,m])=>m+' on '+NAME(i)).join(' and ')+'.');afterPlace();}
function boardText(){const side=p=>ctx.live.filter(i=>S.o[i]===p).sort((a,b)=>S.t[b]-S.t[a]).map(i=>NAME(i)+' '+S.t[i]).join(', ');return'  Board. You: '+side(HUMAN)+'. Seer: '+side(SEER)+'. Cards: you '+hands[HUMAN].length+', Seer '+hands[SEER].length+'. Next trade '+tradeVal(S.k)+'.'+(CAPSET?' Capitals: you '+NAME(CAPOF[HUMAN])+', Seer '+NAME(CAPOF[SEER])+'.':'');}
function bonusIncome(S,p,ctx){let b=0;for(const ct of ctx.conts){let all=true;for(const i of ct.m)if(S.o[i]!==p){all=false;break;}if(all)b+=ct.bonus;}return b;}
function turnElapsedSec(){if(!turnStartMs)return null;const now=Date.now(),pm=turnPausedMs+(pauseAtMs?now-pauseAtMs:0);return Math.max(0,Math.round((now-turnStartMs-pm)/1000));}
function logText(){const L=['Risk AI Sandbox battle log'];for(const e of log){if(e.turn){let h=e.turn.toUpperCase();const tm=e.tn&&TURN_TELEM[e.tn];if(tm){const ps=[];if(tm.sec!==undefined)ps.push(tm.sec+'s');if(tm.nc)ps.push('no card');if(ps.length)h+=' ('+ps.join(', ')+')';}L.push('',h);}else if(e.board)L.push(e.board);else{let ln=e.who<0?e.text:(e.who===HUMAN?'You: ':'Seer: ')+e.text.replace(/^(You |Seer Bot |Bot 0 )/,'');if(e.rmeta&&e.rmeta.conf!=null)ln+=' [conf '+e.rmeta.conf+'%]';L.push(ln);}}if(S&&ctx&&phase!=='setup'&&phase!=='draft')L.push('',boardText().trim());return L.join('\n');}
function turnEvalVal(p){if(EVAL&&isFinite(EVAL.s))return+(EVAL.s*100).toFixed(1);try{const M=NN_MODELS[BOT];if(!ctx||!S||!M||!NNWC[BOT])return null;let r=null;withBot(BOT,()=>{if(!nnHas('value'))return;const inc=income(S,p,ctx)+(turnNo===1?3:0);const v=zIsZ()?zValue({kind:'deploy',o:S.o,t:S.t,p,first:first===p,turn:turnNo,cards:zCards(p),hist:zHistOf(ZHB,p),r:inc}):nnDecide({kind:'deploy',o:S.o,t:S.t,p,first:first===p,turn:turnNo,r:inc,cards:nnCards(p),cap:0,hist:p===SEER?histR():null}).value;if(isFinite(v))r=+(((1+(p===SEER?v:-v))/2)*100).toFixed(1);});return r;}catch(e){return null;}}
function fortEvalPair(f,w,n){try{const M=NN_MODELS[BOT];if(!ctx||!S||!M||!NNWC[BOT])return null;let out=null;withBot(BOT,()=>{if(!nnHas('value'))return;const q=HUMAN,nt=turnNo+1,tAfter=S.t,tBefore=Int16Array.from(tAfter);tBefore[f]+=n;tBefore[w]-=n;const cq=[hands[0].length,hands[1].length+(S.cap?1:0)];
 const evalT=tArr=>{const st={o:S.o,t:tArr};const inc=income(st,q,ctx)+(nt===1?3:0);let v;
  if(zIsZ()){const h2=zHistOf((ZHB||[]).concat([{o:Int8Array.from(S.o),t:Int16Array.from(tArr)}]),q);let nl=0;for(let i=0;i<NT;i++)if(S.o[i]===0||S.o[i]===1)nl++;const sh=[nl/3/(nl+2),nl/3/(nl+2),nl/3/(nl+2),2/(nl+2)];v=-zValue({kind:'deploy',o:S.o,t:tArr,p:q,first:first===q,turn:nt,cards:{c:cq,hand:sh.map(x=>cq[q]*x),ht:[],k:S.k},hist:h2,r:inc});}
  else{const cObj=Object.assign({},nnCards(q),{c:cq});v=-nnDecide({kind:'deploy',o:S.o,t:tArr,p:q,first:first===q,turn:nt,r:inc,cards:cObj,cap:0,hist:null}).value;}
  return isFinite(v)?+(((1+v)/2)*100).toFixed(1):null;};
 const a=evalT(tBefore),b=evalT(tAfter);if(a!==null&&b!==null)out=[a,b];});return out;}catch(e){return null;}}
function turnStatText(evPct){const yTr=count(HUMAN)[1],bTr=count(SEER)[1],yInc=income(S,HUMAN,ctx),bInc=income(S,SEER,ctx),yBon=bonusIncome(S,HUMAN,ctx),bBon=bonusIncome(S,SEER,ctx),bNm=OPP();let s='Troops: you '+yTr+', '+bNm+' '+bTr+' · Income: you +'+yInc+(yBon?' (+'+yBon+' bon)':'')+', '+bNm+' +'+bInc+(bBon?' (+'+bBon+' bon)':'');if(evPct!==null){const yEv=+(100-evPct).toFixed(1);s+=' · Eval: '+bNm+' '+evPct+'% (you '+yEv+'%)';}if(noCardStreak[0]>0||noCardStreak[1]>0)s+=' · No-card: you '+noCardStreak[0]+', '+bNm+' '+noCardStreak[1];return s;}
function beginTurn(p){zHbTurn(S,turnNo);kappaEval(p);const evPct=turnEvalVal(p);if(evPct!==null)TURN_EVALS[turnNo+1]=evPct;turnStartMs=Date.now();turnPausedMs=0;pauseAtMs=0;sel=-1;tgt=-1;adjust=null;fortified=false;hl=null;pendCap=null;fortMv=null;timedOut=false;const extra=turnNo===1?3:0;log.push({turn:'Turn '+(turnNo+1)+', '+(p===HUMAN?'you':OPP()+''),tn:turnNo+1});log.push({board:boardText()});log.push({who:-1,text:turnStatText(evPct)});
 if(p===SEER&&online()){FRAME_P=SEER;phase='seer';frames=null;fi=-1;NET.theirTurn();startTurnTimer(SEER);render();}
 else if(p===HUMAN&&blueBot()){blueTurn();}
 else if(p===HUMAN){NN_H={o0:Int8Array.from(S.o),t0:Int16Array.from(S.t),dep:new Int16Array(S.t.length)};hist=[];fortBase=null;capTurn=false;S.mv=HUMAN;S.cap=0;pool=income(S,HUMAN,ctx)+extra;baseT=Int16Array.from(S.t);pickCards=bestSet(HUMAN)||[];phase='deploy';saveGame();startTurnTimer(HUMAN);render();}
 else{FRAME_P=SEER;NN_R={o0:Int8Array.from(S.o),t0:Int16Array.from(S.t),dep:new Int16Array(S.t.length)};phase='seer';frames=[];fi=-1;saveGame();startTurnTimer(SEER);render();timer=setTimeout(()=>{const rec=(type,f,w,x,y,won,meta)=>{if(type==='deploy'&&NN_R)NN_R.dep[f]+=x;let m;if(type==='la')m=OPP()+' looked ahead: it '+x+'.';else if(type==='note')m=OPP()+' sees a '+(meta&&meta.fin==='cap'?'100% capital win':meta&&meta.fin==='elim'?'100% elimination':x+'% chance to win')+' this turn and goes for it.';else if(type==='deploy')m=OPP()+' deploys '+x+' on '+NAME(f)+'.';else if(type==='attack'){const bp=LAST_DICE==='bb'&&!tzMap()?' ['+Math.round(bbBattle(x,y,isCap(w)).p*100)+'%]':'';m=OPP()+(LAST_DICE==='true'?' slow-rolls ':' attacks ')+NAME(w)+' from '+NAME(f)+', '+x+' against '+y+(LAST_DICE==='true'?' (true dice, '+pct(trueP(x,y,isCap(w)))+' against Blitz '+pct(bbBattle(x,y,isCap(w)).p)+(LAST_SWITCH?'; once it was '+LAST_SWITCH[0]+' against '+LAST_SWITCH[1]+', Blitz gave the better chance, so it blitzed the rest':'')+')':bp)+': '+(won?'takes it with '+S.t[w]+' left.':'fails, and '+NAME(w)+' holds with '+S.t[w]+'.');}else if(type==='roll')m=OPP()+' rolls once on '+NAME(w)+' from '+NAME(f)+', '+x+' against '+y+': now '+(S.t[f]-1)+' against '+S.t[w]+'.';else if(type==='move')m=OPP()+' moves '+x+' into '+NAME(w)+', leaving '+y+' on '+NAME(f)+'.';else{const fe=fortEvalPair(f,w,x);m=OPP()+' fortifies '+x+' from '+NAME(f)+' to '+NAME(w)+(fe?' (eval '+fe[0]+'% → '+fe[1]+'%)':'')+'.';}frames.push({o:Int8Array.from(S.o),t:Int16Array.from(S.t),msg:m,hl:w>=0?[f,w]:null,rmeta:meta&&meta.conf!=null?{conf:meta.conf}:null});};LEARN.map=MAP;LEARN.first=first;LEARN.turn=turnNo+1;S.mv=SEER;S.cap=0;let ex=extra;const bs=bestSet(SEER);if(bs){let trade=hands[SEER].length>=5;if(!trade&&zIsZ())trade=zTradeDecision(S,SEER,first===SEER,turnNo,zCards(SEER),zTradeInfo(SEER,bs));else if(!trade&&NNS3()){trade=nnTradeDecision(S,SEER,first,turnNo,nnCards(SEER),nnHist());if(!trade&&finishTradeHelps(S,SEER,ctx,income(S,SEER,ctx)+extra,turnNo))trade=true;}else if(!trade){const d=seerTradeDecision(S,SEER,ctx,income(S,SEER,ctx)+extra,tradeVal(S.k),bonusSpot(bs.map(i=>hands[SEER][i]),SEER),turnNo===0?3:0);trade=d.trade;}if(trade){const r=doTrade(SEER,bs);ex+=r.v;frames.push({o:Int8Array.from(S.o),t:Int16Array.from(S.t),msg:OPP()+' trades in '+r.cs.map(c=>c.s===3?'Wild':SYM[c.s]).join(', ')+' for '+r.v+' troops'+(r.spot>=0?', with 2 more on '+NAME(r.spot):'')+'.',hl:null});}else frames.push({o:Int8Array.from(S.o),t:Int16Array.from(S.t),msg:OPP()+' holds its cards instead of trading.',hl:null});}if(zIsZ())zTurn(S,SEER,ctx,Math.random,ex,first===SEER,turnNo,rec,zCards(SEER));else if(NN_MODELS[BOT])nnTurn(S,SEER,ctx,Math.random,ex,first===SEER,turnNo,rec,NNS3()?nnCards(SEER):null,nnHist());else seerTurnX(S,SEER,ctx,Math.random,ex,turnNo===0?3:0,rec);stepFrame();},40);}}
// Bot turn speed (kept with the other settings): 1x = 0.9 s a move, 2x = half that, Fast = the whole turn in about a second
let botSpeed='1x',stepT=null;const SPEEDS=[['1x','1×'],['2x','2×'],['fast','Fast']];
const frameMs=n=>botSpeed==='fast'?Math.max(16,Math.min(90,1200/Math.max(1,n))):botSpeed==='2x'?450:900;
const paceMs=ms=>botSpeed==='fast'?Math.round(ms/12):botSpeed==='2x'?ms/2:ms;// watched games: territory picks and capitals
function setSpeed(v){if(!SPEEDS.some(x=>x[0]===v))return;botSpeed=v;savePrefs();if(stepT!==null&&stepT===timer&&phase==='seer'&&frames&&fi>=0&&!paused){clearTimeout(timer);timer=stepT=setTimeout(stepFrame,frameMs(frames.length));}
 if(RPPLAY){stopReplayTimer();RPT=setTimeout(replayTick,replayMs());}
 document.querySelectorAll('.spd button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===botSpeed));}
function speedSeg(){const d=document.createElement('div');d.className='seg spd';d.setAttribute('role','group');d.setAttribute('aria-label','Bot speed');for(const[v,l]of SPEEDS){const b=document.createElement('button');b.textContent=l;b.dataset.v=v;b.setAttribute('aria-pressed',v===botSpeed);b.onclick=()=>setSpeed(v);d.appendChild(b);}return d;}
function stepFrame(){stepT=null;if(paused){framePaused=true;return;}fi++;if(fi>=frames.length){FRAME_P===HUMAN?endBlue():endSeer();return;}tallyFrame(fi);if(CAPSET&&turnNo>=6){const fr=frames[fi];if(fr.o[CAPOF[0]]===fr.o[CAPOF[1]]){say(FRAME_P,fr.msg,fr.rmeta);S.o.set(fr.o);S.t.set(fr.t);frames=null;hl=fr.hl;finish(fr.o[CAPOF[0]],'capitals');return;}}say(FRAME_P,frames[fi].msg,frames[fi].rmeta);render();timer=stepT=setTimeout(stepFrame,frameMs(frames.length));}
function endSeer(){stopTurnTimer();frames=null;hl=null;if(!alive(S,HUMAN,ctx)){finish(SEER);return;}if(turnNo>=5&&capWinner()>=0){finish(capWinner(),'capitals');return;}const tn=turnNo+1,tm=TURN_TELEM[tn]||(TURN_TELEM[tn]={});if(S.cap){drawCard(SEER);noCardStreak[SEER]=0;}else{tm.nc=1;noCardStreak[SEER]++;}S.cap=0;turnNo++;beginTurn(HUMAN);}
function finish(w,how){how=how||'elimination';winHow=how;stopTurnTimer();if(['deploy','attack','fortify'].includes(phase)){const tn=turnNo+1,tm=TURN_TELEM[tn]||(TURN_TELEM[tn]={});const sec=turnElapsedSec();if(sec!==null)tm.sec=sec;}if(w===HUMAN&&!blueBot()){settleCapture();}winner=w;phase='over';sel=-1;adjust=null;if(EVAL)EVAL={s:w===SEER?1:0};say(-1,(w===HUMAN?(blueBot()?BNAME()+' wins':'You win'):OPP()+' wins')+(how==='capitals'?' by holding both capitals.':'.'));endDiary(w===HUMAN,how);if(online())NET.over(w,how);render();}
function endTurn(){stopTurnTimer();settleCapture();if(phase==='fortify'&&fortMv&&fortBase){const mv=S.t[fortMv.to]-fortBase[fortMv.to];if(mv>0)say(HUMAN,'You fortify '+mv+' from '+NAME(fortMv.from)+' to '+NAME(fortMv.to)+'.');}const tn=turnNo+1,tm=TURN_TELEM[tn]||(TURN_TELEM[tn]={});const sec=turnElapsedSec();if(sec!==null)tm.sec=sec;if(turnNo>=5&&capWinner()>=0){finish(capWinner(),'capitals');return;}if(capTurn){drawCard(HUMAN);noCardStreak[HUMAN]=0;}else{tm.nc=1;noCardStreak[HUMAN]++;}if(online())NET.turnDone();capTurn=false;turnNo++;beginTurn(SEER);}
// ----- human actions -----
function tap(i){if(!ctx||!liveSet.has(i)||paused||(online()&&NET.locked()))return;
 if(phase==='capital'){if(capPicker===HUMAN&&!blueBot()&&S.o[i]===HUMAN&&CAPOF[HUMAN]<0){if(online()){setCap(HUMAN,i);capPicker=SEER;capStep();return;}capUndo={log:log.length,bot:CAPOF[SEER]};setCap(HUMAN,i);capPicker=SEER;if(CAPOF[SEER]>=0){render();timer=setTimeout(()=>{if(capUndo&&phase==='capital')capStep();},1800);}else capStep();}return;}
 if(phase==='draft'){if(picker===HUMAN&&free.has(i)){snap('your pick of '+NAME(i));S.o[i]=HUMAN;free.delete(i);say(HUMAN,'You pick '+NAME(i)+'.');picker=SEER;draftStep();}return;}
 if(phase==='place'||phase==='deploy'){if(S.o[i]!==HUMAN)return;if(pool>0)snap((phase==='place'?'placing on ':'deploying on ')+NAME(i));const placed=S.t[i]-baseT[i];if(pool===0&&placed===0&&sel===i)return;sel=i;S.t[i]+=pool;const max=placed+pool;pool=0;adjust={kind:'deploy',to:i,min:0,max};render();return;}
 if(phase==='attack'){if(S.o[i]===HUMAN){adjust=null;tgt=-1;hl=null;sel=(i===sel||S.t[i]<2)?-1:i;render();}else if(sel>=0&&ctx.adj[sel].includes(i)){if(tgt===i||sureWin(S.t[sel]-1,S.t[i],isCap(i)))doAttack(sel,i);else{tgt=i;hl=[sel,i];render();}}return;}// a certain blitz goes at once; otherwise pick the target first (odds, Roll or Blitz)
 if(phase==='fortify'){if(fortified||S.o[i]!==HUMAN)return;if(sel<0||!connected(sel,i)){sel=S.t[i]>=2?i:-1;}else if(i===sel)sel=-1;else{snap('your fortify to '+NAME(i));const mv=S.t[sel]-1;adjust={from:sel,to:i,min:1,max:mv,baseTo:S.t[i],kind:'fortify'};S.t[i]+=mv;S.t[sel]=1;fortified=true;fortMv={from:sel,to:i};hl=[sel,i];sel=-1;}render();}}
function doAttack(f,t){snap('your blitz on '+NAME(t));settleCapture();tgt=-1;const a0=S.t[f]-1,d0=S.t[t],bp=tzMap()?'':' ['+Math.round(bbBattle(a0,d0,isCap(t)).p*100)+'%]';const b0=sideTot(S.o,S.t),won=attack(S,f,t,Math.random);tallyLost(b0,sideTot(S.o,S.t));hl=[f,t];adjust=null;
 if(won){capTurn=true;const a=S.t[t];say(HUMAN,'You attack '+NAME(t)+' from '+NAME(f)+', '+a0+' against '+d0+bp+': you take it with '+a+' left.');if(!alive(S,SEER,ctx)){finish(HUMAN);return;}if(turnNo>=6&&capWinner()===HUMAN){finish(HUMAN,'capitals');return;}const mn=Math.min(3,a);if(a>mn){adjust={from:f,to:t,min:mn,max:a,baseTo:0,kind:'capture'};pendCap={f,t,a};}sel=S.t[t]>=2?t:-1;}
 else{say(HUMAN,'You attack '+NAME(t)+' from '+NAME(f)+', '+a0+' against '+d0+bp+': the attack fails, and '+NAME(t)+' holds with '+S.t[t]+'.');sel=-1;}render();}
// Roll (slow roll): one roll of true-random dice, as in Risk: Global Domination. The attacker rolls up to 3 dice (one fewer than its troops),
// the defender up to 2; highest against highest, then the next pair; ties go to the defender. Capturing moves in at least the dice rolled.
function rollOnce(f,t){snap('your roll on '+NAME(t));settleCapture();adjust=null;hl=[f,t];
 const ad=Math.min(3,S.t[f]-1),dd=Math.min(isCap(t)?3:2,S.t[t]),die=()=>1+((Math.random()*6)|0);const A=Array.from({length:ad},die).sort((x,y)=>y-x),D=Array.from({length:dd},die).sort((x,y)=>y-x);
 let la=0,ld=0;for(let k=0;k<Math.min(ad,dd);k++){if(A[k]>D[k])ld++;else la++;}S.t[f]-=la;S.t[t]-=ld;S.lost[HUMAN]+=la;S.lost[SEER]+=ld;
 const res=(la?'you lose '+la:'')+(la&&ld?', ':'')+(ld?'they lose '+ld:'');
 if(S.t[t]<=0){const a=S.t[f]-1;S.o[t]=HUMAN;S.t[t]=a;S.t[f]=1;capTurn=true;tgt=-1;say(HUMAN,'You roll '+A.join('-')+' against '+D.join('-')+' at '+NAME(t)+': '+res+', and take it with '+a+' left.');
  if(!alive(S,SEER,ctx)){finish(HUMAN);return;}if(turnNo>=6&&capWinner()===HUMAN){finish(HUMAN,'capitals');return;}const mn=Math.min(ad,a);if(a>mn){adjust={from:f,to:t,min:mn,max:a,baseTo:0,kind:'capture'};pendCap={f,t,a};}sel=S.t[t]>=2?t:-1;}
 else{say(HUMAN,'You roll '+A.join('-')+' against '+D.join('-')+' at '+NAME(t)+': '+res+' ('+S.t[f]+' against '+S.t[t]+').');if(S.t[f]<2){sel=-1;tgt=-1;hl=null;}}
 render();}
function applyAdjust(v){if(adjust.kind==='deploy'){const i=adjust.to,cur=S.t[i]-baseT[i];S.t[i]=baseT[i]+v;pool+=cur-v;render();return;}S.t[adjust.to]=adjust.baseTo+v;S.t[adjust.from]=1+(adjust.max-v);if(phase==='attack')sel=S.t[adjust.to]>=2?adjust.to:(S.t[adjust.from]>=2?adjust.from:-1);render();}
function resetPool(){sel=-1;adjust=null;let back=0;for(const i of ctx.live)if(S.o[i]===HUMAN){back+=S.t[i]-baseT[i];S.t[i]=baseT[i];}pool+=back;render();}
// ----- render -----
// a bot's line without its name in front, for places where the name is already shown
function bareMsg(t,name){return t.startsWith(name+' ')?t.charAt(name.length+1).toUpperCase()+t.slice(name.length+2):t;}
// Upright phones: when the player boxes would lie over the map, the map moves down below them (as far as there is room)
function fitMap(){const H=svg.parentNode.clientHeight,W=svg.parentNode.clientWidth,vb=svg.viewBox.baseVal;let top=null,mh=0;
 if(ctx&&phase!=='setup'&&vb&&vb.width&&H>0){mh=Math.min(H-12,(W-12)*vb.height/vb.width);const mid=(H-mh)/2,P=$('score');
  if((W+mh*vb.width/vb.height)/2>P.offsetLeft+4){const need=P.offsetTop+P.offsetHeight+6,t=Math.min(need,H-mh-6);if(t>mid+1)top=t;}}
 svg.style.top=top===null?'':top+'px';svg.style.height=top===null?'':mh+'px';}
window.addEventListener('resize',fitMap);
const B_DOCK=document.querySelector('.dock');
function btn(label,fn,cls,dis){const b=document.createElement('button');b.className='btn'+(cls?' '+cls:'');b.textContent=label;b.onclick=fn;if(dis)b.disabled=true;return b;}
function seg(){const d=document.createElement('div');d.className='seg';d.setAttribute('role','group');d.setAttribute('aria-label','Troops per tap');[['1','1'],['5','5'],['all','All']].forEach(([v,l])=>{const b=document.createElement('button');b.textContent=l;b.setAttribute('aria-pressed',amount===v);b.onclick=()=>{amount=v;render();};d.appendChild(b);});return d;}
function tgtOK(){return phase==='attack'&&!paused&&ctx&&S&&sel>=0&&tgt>=0&&S.o[sel]===HUMAN&&S.t[sel]>=2&&S.o[tgt]===SEER&&ctx.adj[sel].includes(tgt);}
function pct(p){return p>=1-1e-9?'100%':p<=0?'0%':p>0.995?'>99%':p<0.005?'<1%':Math.round(p*100)+'%';}
function odds(){const a=S.t[sel]-1,d=S.t[tgt],cap=isCap(tgt),b=bbBattle(a,d,cap);let ea=0,ed=0;for(let i=1;i<=a;i++)ea+=i*b.w[i];for(let j=1;j<=d;j++)ed+=j*b.l[j];const lose=1-b.p;
 return{a,d,p:b.p,left:b.p>0?Math.max(1,Math.round(ea/b.p)):0,def:lose>0.005&&b.p<0.995?Math.max(1,Math.round(ed/lose)):0,dice:tzMap()?null:trueP(a,d,cap)};}
// Capital Conquest: holding both capitals wins from the end of round 3 (turnNo 5 is the last turn of round 3; after it a capture wins at once)
function showCapTag(tn){const T=$('capTag');if(!T)return;T.hidden=!(CAPS&&ctx&&phase!=='setup');if(T.hidden)return;const st=tn>=6?'live':tn>=4?'soon':'off';if(T.dataset.st===st)return;T.dataset.st=st;
 T.innerHTML='<svg viewBox="-14 -16 28 27" aria-hidden="true"><polygon points="'+CAP_PTS+'"/></svg><span>'+(st==='live'?'Live':st==='soon'?'End of R3':'After R3')+'</span>';
 const t=st==='live'?'Capitals are live: holding both wins at once.':st==='soon'?'Last round before capitals are live: whoever holds both when round 3 ends wins.':'Holding both capitals wins from the end of round 3.';T.title=t;T.setAttribute('aria-label',t);}
function showStrip(on){const X=$('rpBox');if(!X)return;X.hidden=!on;if(!on)return;const n=REPLAY.length,f=n<2?0:fi/(n-1),T=$('rpStrip');$('rpCur').style.left='calc(12px + (100% - 24px) * '+f.toFixed(5)+')';T.setAttribute('aria-valuemin',1);T.setAttribute('aria-valuemax',n);T.setAttribute('aria-valuenow',fi+1);T.setAttribute('aria-valuetext','Move '+(fi+1)+' of '+n);
 $('rpPlay').textContent=RPPLAY?'Pause':'Play';$('rpPrev').disabled=$('rpPrevT').disabled=fi<=0;$('rpNext').disabled=$('rpNextT').disabled=fi>=n-1;}
if($('rpBox')){$('rpBtns').appendChild(speedSeg());$('rpPrevT').onclick=()=>replayTurn(-1);$('rpPrev').onclick=()=>replayStep(-1);$('rpPlay').onclick=replayToggle;$('rpNext').onclick=()=>replayStep(1);$('rpNextT').onclick=()=>replayTurn(1);
 const T=$('rpStrip');let drag=false,want=-1;const go=e=>{const r=$('rpSvg').getBoundingClientRect(),k=Math.round(Math.max(0,Math.min(1,(e.clientX-r.left)/Math.max(1,r.width)))*(REPLAY.length-1));if(want<0)requestAnimationFrame(()=>{const w=want;want=-1;if(phase==='replay'&&w!==fi)replayTo(w);});want=k;};
 T.addEventListener('pointerdown',e=>{if(phase!=='replay')return;drag=true;RPPLAY=false;stopReplayTimer();$('rpPlay').textContent='Play';try{T.setPointerCapture(e.pointerId);}catch(_){}go(e);});T.addEventListener('pointermove',e=>{if(drag)go(e);});for(const t of['pointerup','pointercancel'])T.addEventListener(t,()=>{drag=false;});}
document.addEventListener('keydown',e=>{if(phase!=='replay'||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;const k={ArrowLeft:()=>replayStep(-1),ArrowRight:()=>replayStep(1),PageUp:()=>replayTurn(-1),PageDown:()=>replayTurn(1),Home:()=>replayTo(0),End:()=>replayTo(REPLAY.length-1)}[e.key];if(k){e.preventDefault();k();}});
function showOdds(){const O=$('odds'),ok=tgtOK();O.hidden=!ok&&!showBonus;O.classList.toggle('ghost',!ok);if(!ok){O.innerHTML='';O.removeAttribute('aria-label');return;}
 const q=odds();O.innerHTML='<b>'+esc(pct(q.p))+'</b><span class="osub">'+(q.left?'<span>~'+q.left+' left</span>':'')+(q.dice===null?'':'<span>true '+esc(pct(q.dice))+'</span>')+'</span>';
 O.setAttribute('aria-label','Blitz '+q.a+' against '+q.d+': '+pct(q.p)+' to win'+(q.left?', about '+q.left+' left if it wins':'')+(q.def?'; if it fails, about '+q.def+' defend':'')+(q.dice===null?'':'. Rolling true dice to the end: '+pct(q.dice)+' to win')+'.');}
// as in the real game: until the opening placements are revealed, the opponent's territories are grey with a question mark (not when two bots play)
const fogged=()=>(phase==='draft'||phase==='place')&&!blueBot();
function render(){if(NET&&NET.quiet)return;const fog=fogged();kappaDraftEval();if(tgt>=0&&!tgtOK())tgt=-1;const D=frames&&fi>=0&&fi<frames.length?frames[fi]:S;const RP=phase==='replay',tnow=RP?D.tn:turnNo,drafting=phase==='draft'||(RP&&D.ph==='draft');const showHl=frames&&fi>=0&&fi<frames.length?frames[fi].hl:hl;
 KEYS.forEach((k,i)=>{const g=shapes[i],c=circ[i],t=ctext[i];const live=ctx?liveSet.has(i):true;if(capMk[i])capMk[i].style.display='none';if(capPoly[i])capPoly[i].style.display='none';labels[i].style.opacity=live?1:0.45;labels[i].style.display=showNames?'':'none';if(flakes[i])flakes[i].style.display=live?'none':'';const sc=showBonus?colOf(contOf(i)):(MAP==='sw'?'var(--line)':'var(--ink)');g.style.stroke=sc;g.setAttribute('stroke-width',MAP==='sw'?(showBonus?1.8:0.6):(showBonus?6:2.5));
  if(!live){g.style.fill='var(--blizz)';g.style.fillOpacity=1;g.setAttribute('stroke-dasharray','2 2');c.setAttribute('r',0);t.textContent='';return;}
  g.removeAttribute('stroke-dasharray');const o=ctx?D.o[i]:-1;
  if(o<0){g.style.fill='var(--land)';g.style.fillOpacity=1;c.setAttribute('r',0);t.textContent='';return;}
  if(fog&&o===SEER){g.style.fill='var(--fog)';g.style.fillOpacity=1;c.setAttribute('r',0);t.style.fill='#fff';t.textContent='?';return;}
  const col=o===HUMAN?'var(--cblue)':'var(--cred)';g.style.fill=o===HUMAN?'var(--tblue)':'var(--tred)';g.style.fillOpacity=0.8;
  if(drafting){c.setAttribute('r',5*(MAP==='sw'?1:2));c.style.fill=col;c.style.stroke='var(--surface)';c.setAttribute('stroke-width',1.5);t.textContent='';return;}
  const n=D.t[i];c.setAttribute('r',(n>=100?17:n>=10?14.5:12)*(MAP==='sw'?1:2.6));c.style.fill=col;t.style.fill='#fff';t.textContent=n;
  let ring='var(--surface)',rw=1.2;if(i===sel){ring='var(--gold)';rw=3;}else if(phase==='attack'&&i===tgt&&sel>=0){ring='var(--gold)';rw=3;}else if(phase==='attack'&&sel>=0&&o===SEER&&ctx.adj[sel].includes(i)){ring='var(--ink)';rw=2.2;}else if(phase==='fortify'&&!fortified&&sel>=0&&o===HUMAN&&i!==sel&&connected(sel,i)){ring='var(--ink)';rw=2.2;}
  c.style.stroke=ring;c.setAttribute('stroke-width',rw*(MAP==='sw'?1:2.6));
   if(capPoly[i]&&CAPS&&ctx&&CAPOF.includes(i)){const P=capPoly[i],[x,y]=N[KEYS[i]],sc=(n>=100?1.25:n>=10?1.08:0.95)*(MAP==='sw'?1:2.6);P.style.display='';P.style.fill=col;P.style.stroke=ring;P.setAttribute('stroke-width',rw*(MAP==='sw'?1:2.6)/sc);P.setAttribute('transform','translate('+x+','+y+') scale('+sc+')');c.setAttribute('r',0);}});
 for(const[a,b,l]of edges)l.style.opacity=(ctx&&(!liveSet.has(a)||!liveSet.has(b)))?0.15:1;
 drawHl(showHl,D);
 // text
 let ph='',m='';const bar=document.createElement('div');$('setup').hidden=phase!=='setup';
 if(phase==='setup'){ph='New game';m='Choose the setup, then start. You play blue.';bar.appendChild(btn('Battle diary',openDiary));if(SHOW_ONLINE)bar.appendChild(btn('Online',goOnline));bar.appendChild(btn('Start game',newGame,'primary'));}
 else if(phase==='net')[ph,m]=NET.draw(bar);
 else if(phase==='draft'){if(blueBot()){ph='Territory draft';m=(picker===HUMAN?BNAME():OPP())+' is picking. '+free.size+' left.';}else{ph='Pick territories';m='Pick a territory. '+free.size+' left.';}}
 else if(phase==='place'){ph='Place your troops';m=pool>0?pool+' to place.':'';bar.appendChild(btn('Reset',resetPool));bar.appendChild(btn('Confirm placement',()=>{sel=-1;adjust=null;stopTurnTimer();$('msg').textContent=OPP()+' is placing its troops…';$('msg').hidden=false;$('bar').querySelectorAll('button').forEach(b=>b.disabled=true);setTimeout(confirmPlace,30);},'primary',pool>0));}
 else if(phase==='deploy'){ph='Your turn: deploy';m=hands[HUMAN].length>=5?'5 cards: trade a set first.':(pool>0?pool+' to deploy.':'');bar.appendChild(btn('Reset',resetPool));bar.appendChild(btn('Start attacking',()=>{snap('starting your attacks');logDeploy();if(online())NET.flush();if(NN_H)for(const i of ctx.live)if(S.o[i]===HUMAN&&S.t[i]>baseT[i])NN_H.dep[i]=S.t[i]-baseT[i];phase='attack';sel=-1;adjust=null;render();},'primary',pool>0||hands[HUMAN].length>=5));}
 else if(phase==='attack'){ph='Your turn: attack';m=tgtOK()?'Tap '+NAME(tgt)+' again or press Blitz, or Roll for one roll of the dice.':(sel>=0?'Pick a territory to attack.':'');if(tgtOK()){const f=sel,t=tgt;if(!tzMap())bar.appendChild(btn('Roll',()=>rollOnce(f,t)));bar.appendChild(btn('Blitz',()=>doAttack(f,t)));}bar.appendChild(btn('Done attacking',()=>{snap('ending your attacks');settleCapture();tgt=-1;fortBase=Int16Array.from(S.t);phase='fortify';sel=-1;adjust=null;hl=null;render();},'primary'));}
 else if(phase==='fortify'){ph='Your turn: fortify';m='';bar.appendChild(btn('Reset',()=>{if(fortified&&fortBase){S.t=Int16Array.from(fortBase);if(!online())say(HUMAN,'You reset your fortify.');}fortified=false;fortMv=null;hl=null;sel=-1;adjust=null;render();}));bar.appendChild(btn('End turn',endTurn,'primary'));}
 else if(phase==='capital'){ph='Choose capitals';if(capPicker===HUMAN&&!blueBot())m=(CAPOF[SEER]>=0?OPP()+' chose '+NAME(CAPOF[SEER])+'. ':'')+'Tap one of your territories to make it your capital.';else if(capUndo&&CAPOF[HUMAN]>=0)m='You chose '+NAME(CAPOF[HUMAN])+'. '+OPP()+' moves first…';else m=(capPicker===HUMAN?BNAME():OPP())+' is choosing its capital.';}
 else if(phase==='seer'){const WN=FRAME_P===HUMAN?BNAME():OPP();ph=WN+'’s turn';m=fi<0?'Thinking…':bareMsg(frames[fi].msg,WN);if(!blueBot())bar.appendChild(speedSeg());}
 else if(RP){const mover=D.tn<0?-1:D.tn%2===0?first:1-first,who=mover<0?'':mover===HUMAN?(blueBot()?BNAME():'you'):OPP();ph=D.tn<0?'Before turn 1':D.ph==='over'?'End of the game':'Turn '+(D.tn+1)+' of '+(turnNo+1)+': '+who;m=mover<0||who==='you'||D.ph==='over'?D.msg:bareMsg(D.msg,who);bar.appendChild(btn('Exit',exitReplay));}
 else if(phase==='over'){ph='Game over';m=(winner===HUMAN?(blueBot()?BNAME()+' wins':'You win'):OPP()+' wins')+(winHow==='capitals'?' by holding both capitals':'')+' after '+(turnNo+1)+(turnNo===0?' turn.':' turns.');const st=document.createElement('div');st.className='stack';st.appendChild(btn('Watch replay',startReplay));st.appendChild(btn('Restart game',newGame));st.appendChild(btn('New game',quitGame,'primary'));bar.appendChild(st);}
 if(online())[ph,m]=NET.game(bar,ph,m);
 const watching=blueBot()&&['draft','place','capital','seer'].includes(phase);if(watching){bar.appendChild(speedSeg());bar.appendChild(btn('Restart',()=>{stopPlay();newGame();}));}
 const capU=capUndo&&!blueBot()&&((phase==='capital'&&CAPOF[HUMAN]>=0)||(phase==='deploy'&&turnNo===0&&!hist.length));
 if(['draft','place','deploy','attack','fortify'].includes(phase)&&hist.length)bar.appendChild(btn('Undo',undo));else if(capU)bar.appendChild(btn('Undo',undoCap));
 if(paused){bar.innerHTML='';m='Paused.';bar.appendChild(btn('Resume',()=>setPause(false),'primary'));}
 {const B=$('bar'),same=paused||online()?'':watching?'watch':phase==='seer'?'bot':RP?'replay':'';if(!same||B.dataset.same!==same){B.replaceChildren(...bar.childNodes);B.dataset.same=same;}}
 B_DOCK.classList.toggle('play',!!ctx&&!['setup','over','replay'].includes(phase));B_DOCK.classList.toggle('rp',RP);B_DOCK.classList.toggle('net',online());showStrip(RP);$('logBtn').hidden=RP;
 showOdds();
 $('phase').textContent=ph;$('msg').textContent=m;$('msg').hidden=!m;const BN=$('banner');if(phase==='over'){BN.hidden=false;BN.textContent=winner===HUMAN?(blueBot()?BNAME()+' Wins!':'Victory!'):OPP()+' Wins!';BN.className='banner '+(winner===HUMAN?'win':'lose')+(BN.textContent.length>16?' long':'');}else BN.hidden=true;
 const CB=$('cardsBtn');if(ctx&&S&&!['setup','draft','replay'].includes(phase)){CB.hidden=false;CB.textContent=hands[HUMAN].length;CB.setAttribute('aria-label','Your cards: '+hands[HUMAN].length);CB.setAttribute('aria-pressed',cardsOpen);CB.classList.toggle('ready',!!bestSet(HUMAN));}else CB.hidden=true;
 const LG=$('legend');if(showBonus){LG.hidden=false;const B=MAP==='sw'?SW_BONUS:BIG[MAP].bonus;LG.innerHTML=Object.keys(B).map(c=>'<span><i style="border-color:'+colOf(c)+'"></i>'+c+' +'+B[c]+'</span>').join('');}else LG.hidden=true;
 const CP=$('cards');if(ctx&&S&&!['setup','draft','replay'].includes(phase)&&(cardsOpen||(phase==='deploy'&&hands[HUMAN].length>=5))){CP.hidden=false;const canTrade=phase==='deploy';const sel3=pickCards.map(i=>hands[HUMAN][i]).filter(Boolean);const valid=isSet(sel3);
  let html='<div class="cardsrow"><span><b>Your cards</b> '+hands[HUMAN].length+'</span><span><b>'+OPP()+'</b> '+hands[SEER].length+' cards</span><span><b>Next trade</b> '+tradeVal(S.k)+' troops</span></div>';
  html+='<div class="hand">'+(hands[HUMAN].length?hands[HUMAN].map((c,i)=>'<button class="card" data-i="'+i+'" aria-pressed="'+pickCards.includes(i)+'"'+(canTrade?'':' disabled')+'><span class="sym">'+SYM[c.s]+'</span><span class="ter">'+(c.t>=0?NAME(c.t)+(S.o[c.t]===HUMAN?', +2':''):'Any set')+'</span></button>').join(''):'<span class="muted">No cards yet. Capture a territory this turn to earn one.</span>')+'</div>';
  if(canTrade&&hands[HUMAN].length>=3)html+='<div class="bar"><button class="btn'+(valid?' primary':'')+'" id="tradeBtn"'+(valid?'':' disabled')+'>'+(valid?'Trade in for '+tradeVal(S.k)+' troops':'Select 3 cards that make a set')+'</button></div>';
  CP.innerHTML=html;CP.querySelectorAll('.card').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;pickCards=pickCards.includes(i)?pickCards.filter(x=>x!==i):pickCards.concat(i).slice(-3);render();});
  const tb=$('tradeBtn');if(tb)tb.onclick=()=>{snap('your card trade');const r=doTrade(HUMAN,pickCards.slice());pool+=r.v;say(HUMAN,'You trade in '+r.cs.map(c=>c.s===3?'Wild':SYM[c.s]).join(', ')+' for '+r.v+' troops'+(r.spot>=0?', with 2 more on '+NAME(r.spot):'')+'.');pickCards=bestSet(HUMAN)||[];cardsOpen=false;render();};}else CP.hidden=true;
 const live=!!ctx&&!['setup','over','replay'].includes(phase);$('inGame').hidden=!live;$('postGame').hidden=phase!=='over'&&!RP;$('pauseBtn').hidden=!live;$('tbar').hidden=!(live&&turnMs&&phase!=='net');const A=$('adjust');if(adjust&&['attack','fortify','place','deploy'].includes(phase)){A.hidden=false;const r=$('adjRange');r.min=adjust.min;r.max=adjust.max;const v=adjust.kind==='deploy'?S.t[adjust.to]-baseT[adjust.to]:S.t[adjust.to]-adjust.baseTo;r.value=v;$('adjLabel').textContent=adjust.kind==='deploy'?(phase==='place'?'Troops placed on ':'Troops deployed on ')+NAME(adjust.to)+': '+v+' of '+adjust.max:(adjust.kind==='capture'?'Troops moved into ':'Troops moved to ')+NAME(adjust.to)+': '+v+' of '+adjust.max;}else A.hidden=true;
 if(ctx&&phase!=='setup'){const act=phase==='draft'?picker:online()&&NET.locked()?SEER:(['place','deploy','attack','fortify'].includes(phase)?HUMAN:phase==='seer'?FRAME_P:RP&&tnow>=0&&fi<REPLAY.length-1?(tnow%2===0?first:1-first):-1);
  // next turn's troops if the board stays as it is: territories, bonuses and capitals, plus the second mover's 3 extra before its first turn (cards not counted)
  const nextInc=p=>income(D,p,ctx)+((RP?tnow<=0:turnNo===0)&&p!==first?3:0);const cards=p=>RP?D.h[p]:hands[p].length;
  const blk=(p,side)=>{const c=count(p,D),hid=fog&&p===SEER;const st=hid?'???':drafting?c[0]+' territories':c[1]+' troops, '+c[0]+(c[1]>=100?' terr.':' territories');
   return'<div class="pl '+(p===HUMAN?'b':'r')+(side?' right':'')+(act===p?' active':'')+'"><span class="who">'+(side?'2nd: ':'1st: ')+(p===HUMAN?(blueBot()?BNAME():'You'):OPP())+'</span><span class="stat">'+(!drafting&&hands&&hands[p]?'<span class="mc" aria-label="'+cards(p)+' cards">'+cards(p)+'</span>':'')+st+'</span>'
   +(phase==='over'?'':'<span class="inc">'+(act===p?'<em>To move</em>':'')+'<span>'+(drafting||hid||!c[0]||(RP&&D.ph==='over')?'&nbsp;':'<b>+'+nextInc(p)+'</b> next turn')+'</span></span>')+'</div>';};$('score').innerHTML=blk(first,0)+blk(1-first,1);}else $('score').innerHTML='';
 {const E=$('evalBox');const ev=!ctx||phase==='setup'?null:phase==='replay'?(D&&D.ev!=null?D.ev:null):(phase==='over'||!EVAL?null:EVAL.s);
  if(ev==null){E.hidden=true;}else{const sh=p=>p===SEER?ev:1-ev,L=Math.round(100*sh(first)),c=p=>p===HUMAN?'b':'r';E.hidden=false;
   E.setAttribute('aria-label',((NN_MODELS[BOT]&&NN_MODELS[BOT].name)||'The bot')+' rates the game '+L+' to '+(100-L));
   E.innerHTML='<span class="evn '+c(first)+'">'+L+'</span><span class="evt"><i class="'+c(first)+'" style="flex-grow:'+Math.max(L,1)+'"></i><i class="'+c(1-first)+'" style="flex-grow:'+Math.max(100-L,1)+'"></i></span><span class="evn '+c(1-first)+'">'+(100-L)+'</span>';}}
 {const rb=$('roundBox');if(rb){rb.hidden=!(ctx&&phase!=='setup');$('roundN').textContent=Math.floor(Math.max(0,tnow)/2)+1;}showCapTag(tnow);}
 {const cc=$('capCall');if(cc)cc.hidden=!(phase==='capital'&&capPicker===HUMAN&&!blueBot()&&CAPOF[HUMAN]<0);}
 $('lossLine').textContent=lossText();const L=$('log');L.innerHTML='';for(let k=log.length-1;k>=Math.max(0,log.length-80);k--){const e=log[k];if(e.board)continue;const li=document.createElement('li');if(e.flag)li.className='flag';if(e.turn){li.className='turn';li.textContent=e.turn;}else{if(e.who>=0){const d=document.createElement('span');d.className='dot';d.style.background=e.who===HUMAN?'var(--blue)':'var(--red)';li.appendChild(d);}const sp=document.createElement('span');sp.textContent=e.text;li.appendChild(sp);}L.appendChild(li);}
 if(!log.length){const li=document.createElement('li');li.className='muted';li.textContent='Moves from both sides will appear here.';L.appendChild(li);}
 if(NET)NET.menu();fitMap();}
function togglePanel(id,btnId,force){const p=$(id),open=force!==undefined?force:p.hidden;p.hidden=!open;if(btnId)$(btnId).setAttribute('aria-expanded',open);}
$('menuBtn').onclick=()=>togglePanel('menu','menuBtn');
$('logBtn').onclick=()=>togglePanel('logPanel','logBtn');
$('logClose').onclick=()=>togglePanel('logPanel','logBtn',false);
$('quitBtn').onclick=()=>{togglePanel('menu','menuBtn',false);quitGame();};
// ================= Seer C1: Seer 6 Lite plus capital rules (Capital Conquest on Simple World) =================
// Each rule has a switch in CF. With Capital Conquest off, Seer C1 plays exactly as Seer 6 Lite.
//  CAPWIN    in Seer's look-ahead score, a position where one side holds both capitals counts as a win (100) or loss (0) once the
//            round-3 rule applies: from its 3rd turn on (turnNo >= 4), as every scored position is after the opponent's reply.
//  DRAFT     Seer's bonus rules first (never let the opponent start with a whole bonus); then, once, the most central free territory
//            (plain betweenness) as its intended capital spot. Other picks keep Seer's bonus rules; Seer's last rule (lowest betweenness) becomes the lowest blend of ordinary betweenness and capital betweenness
//            (the share of shortest paths to the capital spots that pass through a territory), DRAFT_W of the latter.
//  CAPCHOICE capital: the own territory with the highest of betweenness and eigenvector centrality (each scaled to 0-1), plus TRAP for
//            each bonus it holds at least half of whose every entrance is the capital or next to it. Chosen before placing.
//  PLACE     placement: half its troops on that capital, half on the biggest other stack of Seer's own placement (or the own
//            territory facing most enemies).
//  SURE      from round 3 (each side's 3rd turn), if a deploy and a chain of certain Balanced Blitz wins takes the opponent's capital,
//            do it first, then play the rest of the turn as Seer.
//  SLOW      real attacks slow-roll when true dice give the better chance (Seer's SMART_DICE).
//  DEFEND    after the turn, if the capital is on 1 troop, or the opponent's strongest attack on it next turn takes it with more
//            than SAFE chance, the turn's fortify goes to the capital instead, from the stack that leaves it safest (ties: the most
//            troops on it). A capital on 1 always gets a fortify when any connected stack can move.
const CF={CAPWIN:true,DRAFT:true,DRAFT_W:0.5,CAPCHOICE:true,TRAP:0.5,PLACE:true,SURE:true,SLOW:true,DEFEND:true,SAFE:0.3};
const C1_VERSION='Seer C1';const C1_NOCAPWIN=[false,false];// tests only: switch CAPWIN off for one side
function capWinLeaf(S,me){if(!CF.CAPWIN||CAPSET===null||turnNo<4||C1_NOCAPWIN[me]||!c1On(me))return -1;const a=CAPOF[0],b=CAPOF[1];if(S.o[a]===S.o[b]&&S.o[a]>=0)return S.o[a]===me?100:0;return -1;}
let REDK='seer';const C1_INTENT=[-1,-1];
function c1For(p){return p===SEER?REDK==='seerc1':(typeof blueBot==='function'&&blueBot()&&BLUE==='seerc1');}
function c1On(p){return CAPS&&c1For(p);}
// plain betweenness and eigenvector centrality on the playable graph, scaled to 0-1
let C1G=null;
function c1Graph(){if(C1G&&C1G.ctx===ctx)return C1G;const n=NT,live=ctx.live,adj=ctx.adj;const bc=new Array(n).fill(0);
 for(const s of live){const St=[],P=new Array(n),sig=new Array(n).fill(0),d=new Array(n).fill(-1);for(let v=0;v<n;v++)P[v]=[];sig[s]=1;d[s]=0;const Q=[s];
  while(Q.length){const v=Q.shift();St.push(v);for(const w of adj[v]){if(d[w]<0){d[w]=d[v]+1;Q.push(w);}if(d[w]===d[v]+1){sig[w]+=sig[v];P[w].push(v);}}}
  const del=new Array(n).fill(0);while(St.length){const w=St.pop();for(const v of P[w])del[v]+=sig[v]/sig[w]*(1+del[w]);if(w!==s)bc[w]+=del[w];}}
 let ev=new Array(n).fill(0);for(const i of live)ev[i]=1;for(let it=0;it<100;it++){const nx=new Array(n).fill(0);for(const i of live){nx[i]=ev[i];for(const j of adj[i])nx[i]+=ev[j];}let m=0;for(const i of live)m=Math.max(m,nx[i]);for(const i of live)nx[i]/=m||1;ev=nx;}
 const sc=a=>{let m=0;for(const i of live)m=Math.max(m,a[i]);return a.map(v=>m?v/m:0);};C1G={ctx,bc:sc(bc),ev:sc(ev)};return C1G;}
// capital betweenness: for each territory, the shortest paths from every territory to the given spots that pass through it (0-1)
function c1CapBet(spots){const n=NT,live=ctx.live,adj=ctx.adj,cb=new Array(n).fill(0);
 for(const c of spots){const sig=new Array(n).fill(0),d=new Array(n).fill(-1);sig[c]=1;d[c]=0;const Q=[c],ord=[];while(Q.length){const v=Q.shift();ord.push(v);for(const w of adj[v]){if(d[w]<0){d[w]=d[v]+1;Q.push(w);}if(d[w]===d[v]+1)sig[w]+=sig[v];}}
  // paths s -> c through v: sig_c(v) * (number of shortest paths from v to s that continue away from c), summed over s; done by accumulation
  const del=new Array(n).fill(0);for(let k=ord.length-1;k>=0;k--){const w=ord[k];for(const v of adj[w])if(d[v]===d[w]-1)del[v]+=sig[v]/sig[w]*(1+del[w]);}
  for(const v of live)if(v!==c)cb[v]+=del[v];}
 let m=0;for(const i of live)m=Math.max(m,cb[i]);return cb.map(v=>m?v/m:0);}
function c1Spots(me){const sp=[];if(C1_INTENT[me]>=0)sp.push(C1_INTENT[me]);if(C1_INTENT[1-me]>=0)sp.push(C1_INTENT[1-me]);return sp;}
// draft: the first pick, and the blended last rule (called from seerPick)
function c1FirstPick(me){if(!CF.DRAFT)return -1;if(C1_INTENT[me]>=0)return -1;const G=c1Graph();let b=-1;for(const i of free)if(b<0||G.bc[i]>G.bc[b])b=i;C1_INTENT[me]=b;return b;}
function c1Lowest(me){const G=c1Graph();const sp=c1Spots(me);const cb=sp.length?c1CapBet(sp):null;let b=-1,bs=1e9;for(const i of free){const s=(1-CF.DRAFT_W)*G.bc[i]+(cb?CF.DRAFT_W*cb[i]:0);if(s<bs-1e-12||(Math.abs(s-bs)<=1e-12&&i<b)){bs=s;b=i;}}return b;}
// capital choice
function c1CapScore(p,i){const G=c1Graph();let s=Math.max(G.bc[i],G.ev[i]);
 for(const ct of ctx.conts){if(ct.m.length<1)continue;const mine=ct.m.filter(j=>S.o[j]===p).length;if(mine*2<ct.m.length)continue;
  const ent=ct.m.filter(j=>ctx.adj[j].some(k=>!ct.m.includes(k)));if(ent.length&&ent.every(j=>j===i||ctx.adj[i].includes(j)))s+=CF.TRAP;}return s;}
function c1Capital(p){if(!CF.CAPCHOICE)return -1;let b=-1,bs=-1;for(const i of ctx.live)if(S.o[i]===p){const s=c1CapScore(p,i);if(s>bs){bs=s;b=i;}}return b;}
// placement: half on the capital, half on one other stack
function c1Place(p,o){if(!c1On(p)||!CF.PLACE)return o;const n=o.reduce((a,[,m])=>a+m,0);const cap=c1Capital(p);if(cap<0)return o;C1_INTENT[p]=cap;
 let other=-1;for(const[i]of o.slice().sort((x,y)=>y[1]-x[1]))if(i!==cap){other=i;break;}
 if(other<0){let bs=-1;for(const i of ctx.live)if(S.o[i]===p&&i!==cap){const s=ctx.adj[i].filter(j=>S.o[j]===1-p).length+0.01*c1Graph().bc[i];if(s>bs){bs=s;other=i;}}}
 if(other<0)return[[cap,n]];const h=Math.ceil(n/2);return[[cap,h],[other,n-h]];}
// a deploy and a chain of certain wins that takes `target` (as finishPlan, for one territory)
function c1SurePlan(S,p,R,target){const o=Int8Array.from(S.o),t=Int16Array.from(S.t);const start=new Uint8Array(o.length);for(const i of ctx.live)if(o[i]===p)start[i]=1;
 const dep=new Int16Array(o.length),att=new Uint8Array(o.length),steps=[],seen=new Set();let nodes=0,out=null;const t0=Date.now();
 // steps to the target (big maps keep no distance table in ctx)
 const dT=new Int16Array(o.length).fill(99);dT[target]=0;{const q=[target];for(let qi=0;qi<q.length;qi++)for(const w of ctx.adj[q[qi]])if(dT[w]===99){dT[w]=dT[q[qi]]+1;q.push(w);}}
 function dfs(pool,depth){if(o[target]===p){out={dep:Int16Array.from(dep),steps:steps.slice()};return true;}if(depth>6||++nodes>20000||Date.now()-t0>200)return false;
  const key=pool+'|'+o.join(',')+'|'+t.join(',');if(seen.has(key))return false;seen.add(key);const opts=[];
  for(const w of ctx.live){if(o[w]!==1-p)continue;const cap=isCap(w),need=finMinA(t[w],cap);for(const f of ctx.adj[w]){if(o[f]!==p)continue;const av=t[f]-1;const xs=[];
   if(av>=need)xs.push(0);else if(start[f]&&!att[f]&&av+pool>=need)xs.push(need-av);else continue;if(start[f]&&!att[f]&&pool>xs[0])xs.push(pool);
   for(const x of xs){const a=sureWin(av+x,t[w],cap);if(a)opts.push([(w===target?1000:0)-dT[w]*10+a,f,w,x,a]);}}}
  opts.sort((u,v)=>v[0]-u[0]);for(const[,f,w,x,a]of opts){const of=t[f],ow=t[w],af=att[f];att[f]=1;t[f]+=x;dep[f]+=x;o[w]=p;t[w]=a;t[f]=1;steps.push([f,w,0]);
   if(dfs(pool-x,depth+1))return true;steps.pop();o[w]=1-p;t[w]=ow;t[f]=of;dep[f]-=x;att[f]=af;}return false;}
 dfs(R,0);if(!out)return null;let used=0;for(const i of ctx.live)used+=out.dep[i];if(R>used)out.dep[out.steps[0][0]]+=R-used;return out;}
// the opponent's best chance of taking the capital next turn: all its income on one stack, which then blitzes along the shortest
// path through our territories (up to 3 steps) to the capital: expected survivors carried forward, capital odds at the capital
function c1Danger(S,p,cap,oppX){if(cap<0||S.o[cap]!==p)return 0;const r=income(S,1-p,ctx)+(oppX||0);const par=new Int16Array(NT).fill(-1),dep=new Int8Array(NT).fill(-1);dep[cap]=0;const q=[cap];
 for(let qi=0;qi<q.length;qi++){const v=q[qi];if(dep[v]>=3)continue;for(const w of ctx.adj[v])if(S.o[w]===p&&dep[w]<0){dep[w]=dep[v]+1;par[w]=v;q.push(w);}}
 let worst=0;for(const v of q)for(const f of ctx.adj[v]){if(S.o[f]!==1-p)continue;let a=S.t[f]-1+r,pr=1;
  for(let w=v;w>=0;w=par[w]){if(w===cap){pr*=bbBattle(a,S.t[w],true).p;break;}const x=EX(a,S.t[w]);pr*=x.p;a=x.a-1;if(a<1){pr=0;break;}}if(pr>worst)worst=pr;}return worst;}
function c1Turn(S,p,ctx_,rng,extra,oppX,rec){const sd=SMART_DICE;if(CF.SLOW)SMART_DICE=true;
 const buf=[];const brec=rec?(...a)=>{buf.push({a,o:Int8Array.from(S.o),t:Int16Array.from(S.t),ld:LAST_DICE,ls:LAST_SWITCH});}:null;
 try{const cap=CAPOF[p],ocap=CAPOF[1-p];const R=income(S,p,ctx)+extra;let done=false;
  if(CF.SURE&&turnNo>=4&&ocap>=0&&S.o[ocap]!==p){const pl=c1SurePlan(S,p,R,ocap);
   if(pl){brec&&brec('la',-1,-1,'can take the enemy capital for certain, and does');for(const i of ctx.live)if(pl.dep[i]>0){S.t[i]+=pl.dep[i];brec&&brec('deploy',i,-1,pl.dep[i]);}
    for(const[f,w]of pl.steps){if(S.o[w]===p)continue;const a0=S.t[f]-1,d0=S.t[w];const won=seerAttack(S,f,w,rng);if(won){S.cap=1;}brec&&brec('attack',f,w,a0,d0,won);if(!won)break;}
    if(alive(S,1-p,ctx))seer4Turn(S,p,ctx,rng,-income(S,p,ctx),oppX,brec?(t,f,w,x,y,z)=>{if(!(t==='deploy'&&x===0))brec(t,f,w,x,y,z);}:null);done=true;}}
  if(!done)seer5Turn(S,p,ctx,rng,extra,oppX,brec);
  if(CF.DEFEND&&alive(S,1-p,ctx)&&cap>=0&&S.o[cap]===p){const d0=c1Danger(S,p,cap,oppX),bare=S.t[cap]<=1;
   if(d0>CF.SAFE||bare){// undo the turn's fortify, then pick the fortify that leaves the capital safest, ties to the most troops on it.
    // A capital left on 1 always gets a fortify when any connected stack can move; otherwise Seer's own fortify stays unless one is safer.
    let k=-1;for(let j=buf.length-1;j>=0;j--)if(buf[j].a[0]==='fortify'){k=j;break;}let sf=null;
    if(k>=0){const[,f,w,x]=buf[k].a;S.t[f]+=x;S.t[w]-=x;sf=[f,w,x];buf.splice(k,1);}
    const seen=new Uint8Array(NT);seen[cap]=1;const q=[cap];for(let qi=0;qi<q.length;qi++)for(const w of ctx.adj[q[qi]])if(!seen[w]&&S.o[w]===p){seen[w]=1;q.push(w);}
    const score=m=>{if(m){S.t[m[0]]-=m[2];S.t[m[1]]+=m[2];}const v=[c1Danger(S,p,cap,oppX),-S.t[cap]];if(m){S.t[m[0]]+=m[2];S.t[m[1]]-=m[2];}return v;};
    const better=(u,v)=>u[0]<v[0]-1e-9||(Math.abs(u[0]-v[0])<=1e-9&&u[1]<v[1]);
    // options: Seer's own fortify, no fortify, or a whole connected stack into the capital; Seer's stays unless another is better
    let use=sf,us=score(sf);const opts=[null];for(const s of q)if(s!==cap&&S.t[s]>=2)opts.push([s,cap,S.t[s]-1]);
    for(const m of opts){if(m===use)continue;const v=score(m);if(better(v,us)){use=m;us=v;}}
    // hard rule: never end the turn with the capital on 1 when a connected stack could move into it
    if(-us[1]<=1&&opts.length>1){let bm=null,bv=null;for(const m of opts.slice(1)){const v=score(m);if(!bv||better(v,bv)){bv=v;bm=m;}}use=bm;us=bv;}
    if(use){S.t[use[0]]-=use[2];S.t[use[1]]+=use[2];if(brec)buf.push({a:['fortify',use[0],use[1],use[2]],o:Int8Array.from(S.o),t:Int16Array.from(S.t),ld:LAST_DICE,ls:LAST_SWITCH});}}}
 }finally{SMART_DICE=sd;}
 if(rec&&buf.length){const fo=Int8Array.from(S.o),ft=Int16Array.from(S.t),ld=LAST_DICE,ls=LAST_SWITCH;for(const e of buf){S.o.set(e.o);S.t.set(e.t);LAST_DICE=e.ld;LAST_SWITCH=e.ls;rec(...e.a);}S.o.set(fo);S.t.set(ft);LAST_DICE=ld;LAST_SWITCH=ls;}}
function seerTurnX(S,p,ctx_,rng,extra,oppX,rec){if(c1On(p))return c1Turn(S,p,ctx_,rng,extra,oppX,rec);return seer5Turn(S,p,ctx_,rng,extra,oppX,rec);}
function nnKeys(){return NN_ORDER.filter(k=>NN_MODELS[k]).concat(Object.keys(NN_MODELS).filter(k=>!NN_ORDER.includes(k)));}
const mapHeuristics=m=>!MAP_META[m]||MAP_META[m].heuristics!==false;
// the game mode a bot is made for: the menus only offer the bots for the chosen mode (Seer C1 for Capital Conquest, Seer 6 Lite for World Domination)
const botMode=k=>k==='seerc1'||(NN_MODELS[k]&&NN_MODELS[k].c1)?'caps':'dom';
const trainedFor=(m,md)=>nnKeys().filter(k=>(NN_MODELS[k].map||'sw')===m&&botMode(k)===md);
const botsFor=(m,md)=>trainedFor(m,md).concat(mapHeuristics(m)?[md==='caps'?'seerc1':'seer']:[]);
// settings remembered in this browser: the whole setup, names, bonuses and theme
const PREF_KEY='sandboxPrefs1',PREF_SEL=['Blue','Bot','Map','Mode','First','Deal','Blizz','Timer'];let theme='auto';
function loadPrefs(){try{const p=JSON.parse(localStorage.getItem(PREF_KEY)||'{}');return p&&typeof p==='object'?p:{};}catch(e){return{};}}
function savePrefs(){try{const p={names:showNames,bonuses:showBonus,theme,speed:botSpeed};for(const k of PREF_SEL)p[k]=$('opt'+k).value;localStorage.setItem(PREF_KEY,JSON.stringify(p));}catch(e){}}
function pickOpt(id,v){const e=$(id);if(e&&v!=null&&[...e.options].some(o=>o.value===v&&!o.disabled)){e.value=v;return true;}return false;}
function setTheme(t){theme=t==='dark'||t==='light'?t:'auto';if(theme==='auto')document.documentElement.removeAttribute('data-theme');else document.documentElement.setAttribute('data-theme',theme);const T=$('tTheme');if(T)T.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===theme));}
function fillSel(sel,keys,you){const cur=sel.value;sel.innerHTML=you?'<option value="you">You</option>':'';
 for(const k of keys){const o=document.createElement('option');o.value=k;o.textContent=NN_MODELS[k]?NN_MODELS[k].name:k==='seerc1'?'Seer C1':'Seer 6 Lite';sel.appendChild(o);}
 if([...sel.options].some(o=>o.value===cur))sel.value=cur;else if(!you||cur!=='you')sel.value=keys[0]||'you';}
function fillBots(){const m=$('optMap').value,M=$('optMode');for(const o of M.options)o.disabled=!botsFor(m,o.value).length;
 if(M.selectedOptions[0].disabled)M.value=[...M.options].find(o=>!o.disabled).value;
 const keys=botsFor(m,M.value);fillSel($('optBlue'),keys,true);fillSel($('optBot'),keys,false);}
// a new map: from a trained bot's mode, go to the mode that has a trained bot there; otherwise the mode stays
function mapChosen(){const m=$('optMap').value,M=$('optMode'),other=M.value==='caps'?'dom':'caps';
 if(NN_MODELS[$('optBot').value]&&!trainedFor(m,M.value).length&&trainedFor(m,other).length)M.value=other;fillBots();}
$('optMap').onchange=async()=>{const m=$('optMap').value;mapChosen();savePrefs();if(phase==='setup'){try{await ensureMap(m);if($('optMap').value===m){setMap(m);render();}}catch(e){console.error(e);}}};
$('optMode').onchange=()=>{fillBots();savePrefs();};
for(const k of ['Blue','Bot','First','Deal','Blizz','Timer'])$('opt'+k).onchange=savePrefs;
if($('tTheme'))$('tTheme').onclick=e=>{const b=e.target.closest('button');if(b){setTheme(b.dataset.t);savePrefs();}};
$('tNames').onclick=()=>{showNames=!showNames;$('tNames').setAttribute('aria-pressed',showNames);savePrefs();render();};
$('tBonus').onclick=()=>{showBonus=!showBonus;$('tBonus').setAttribute('aria-pressed',showBonus);savePrefs();render();};
$('cardsBtn').onclick=()=>{cardsOpen=!cardsOpen;render();};
// Closing by a tap elsewhere or Esc. With the menu, diary or a map-covering log open, that tap only closes it: the map under your finger doesn't also act.
// With the card tray open the tap still does its job, as the tray is only a hand to look at. A forced trade (5 cards) keeps the tray open.
const mustTrade=()=>phase==='deploy'&&hands[HUMAN].length>=5;
function closeCards(){if(!cardsOpen||mustTrade())return false;cardsOpen=false;$('cards').hidden=true;$('cardsBtn').setAttribute('aria-pressed',false);return true;}// no redraw: the button being tapped must survive
const logCovers=()=>$('logPanel').offsetWidth>0.6*$('logPanel').parentNode.clientWidth;
let mapMute=0;
document.addEventListener('pointerdown',e=>{const path=e.composedPath(),out=(...ids)=>!ids.some(i=>path.includes($(i)));let shut=false;
 if(!$('menu').hidden&&out('menu','menuBtn')){togglePanel('menu','menuBtn',false);shut=true;}
 if(!$('diaryPanel').hidden&&out('diaryPanel')){togglePanel('diaryPanel',null,false);shut=true;}
 if(!$('logPanel').hidden&&out('logPanel','logBtn')&&logCovers()){togglePanel('logPanel','logBtn',false);shut=true;}
 if(shut)mapMute=performance.now()+800;
 if(cardsOpen&&out('cards','cardsBtn'))closeCards();},true);
document.addEventListener('click',e=>{if(performance.now()<mapMute&&e.composedPath().includes(svg)){e.stopPropagation();e.preventDefault();}mapMute=0;},true);
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;
 if(!$('menu').hidden)togglePanel('menu','menuBtn',false);else if(!$('diaryPanel').hidden)togglePanel('diaryPanel',null,false);else if(!$('logPanel').hidden)togglePanel('logPanel','logBtn',false);else closeCards();});
$('copyBtn').onclick=()=>{const txt=logText(),b=$('copyBtn'),box=$('copyBox');const fallback=()=>{box.hidden=false;box.value=txt;box.focus();box.select();b.textContent='Select and copy below';};let pr;try{pr=navigator.clipboard.writeText(txt);}catch(e){fallback();return;}pr.then(()=>{b.textContent='Copied';setTimeout(()=>b.textContent='Copy battle log',1500);}).catch(fallback);};
$('adjRange').addEventListener('input',e=>{if(adjust)applyAdjust(+e.target.value);});
// troop slider: tap or drag anywhere on the track strip; − / + step by one; Min, Half and Max jump straight there
function setAdj(v){if(!adjust)return;v=Math.max(adjust.min,Math.min(adjust.max,Math.round(v)));applyAdjust(v);}
function adjCur(){return +$('adjRange').value;}
(function(){const tr=$('adjTrack');let drag=false;const at=e=>{const r=$('adjRange').getBoundingClientRect(),th=15;const f=Math.max(0,Math.min(1,(e.clientX-r.left-th)/Math.max(1,r.width-2*th)));setAdj(adjust.min+f*(adjust.max-adjust.min));};
 tr.addEventListener('pointerdown',e=>{if(!adjust)return;drag=true;try{tr.setPointerCapture(e.pointerId);}catch(_){}at(e);e.preventDefault();});
 tr.addEventListener('pointermove',e=>{if(drag&&adjust)at(e);});
 const end=()=>{drag=false;};tr.addEventListener('pointerup',end);tr.addEventListener('pointercancel',end);})();
$('adjMinus').onclick=()=>setAdj(adjCur()-1);$('adjPlus').onclick=()=>setAdj(adjCur()+1);
// Min after a capture is almost always a dead end: keep the attacking stack selected, ready for its next attack
$('adjMin').onclick=()=>{if(!adjust)return;const a=adjust;setAdj(a.min);if(a.kind==='capture'&&phase==='attack'&&S.t[a.from]>=2){sel=a.from;render();}};$('adjMax').onclick=()=>adjust&&setAdj(adjust.max);// Half: after a capture, make the two territories as equal as possible (source keeps 1 + survivors not moved); otherwise half the range
$('adjHalf').onclick=()=>adjust&&setAdj(adjust.kind==='capture'?Math.round((adjust.max+1)/2):(adjust.min+adjust.max)/2);
$('restartBtn').onclick=()=>{togglePanel('menu','menuBtn',false);newGame();};

// ================= Battle diary, turn timer, pause =================
// Every game against a human is saved: a summary (settings, bot version and switches, result, score, flags) in games/<id>
// and the battle log in logs/<id>, both in the artifact's database (owner and editors only), plus a copy in this browser.
// A game is saved as N/A when it starts and again every turn, so a game closed part-way stays N/A.
// Flags mark the human's moves that are outside the moves Seer can consider (the kinds are listed in FLAG_KINDS).
const BOT_VERSION='Seer 6 Lite';
const SWITCHES=()=>({MODBET,TWO_STACK,SEER5,CHAINS,DEPLOY_CHAINS,DEPLOY_THREE,FORT_CHAINS,ANNIHILATE,PARTIAL_FORT,UNBLOCK_BIG,SPLIT_HOLD,CARD_ELIM,OPEN_BONUS,OPEN_TWO,QUICK_CLUSTER,BONUS_VALUE,MULTI_BREAK,SRC_WIDE,BONUS_GUARD,SPLIT_HALF,OPEN_THREE,SMART_DICE,FORTRESS,BV_HORIZON,INCOME_RACE,MULTI_FRONT,OPEN_SPREAD,JOINT_BREAK,OPP_SPREAD,BONUS_OPT,HELD_BONUS,LEARNED_LEAF,TRICKLE_FORT,SPLIT8,PAIR_LOOSE,SOFT_UNBLOCK,NO_FORCED_ATTACK,MIN_LAST,ANY_GAIN,NO_STRIP,GUARD_ENTRANCE,BREAK_BONUS,LEARNED_ON:LEARNED?LEARN.maps.filter(m=>LEARNED[m]).join(','):''});
let GAME=null,TURN_EVALS={},TURN_TELEM={},noCardStreak=[0,0],turnStartMs=0,turnPausedMs=0,pauseAtMs=0,pendCap=null,fortMv=null,timedOut=false;
let turnMs=60000,tLeft=0,tLast=0,tRun=false,tWho=HUMAN,raf=0,paused=false,framePaused=false;
function mapNamesFor(m){if(m==='sw')return E.KEYS.map(k=>E.TERR[k][0]);const M=BIG[m];return M?M.keys.map(k=>M.name[k]):[];}
function logDeploy(){const d=ctx.live.filter(i=>S.o[i]===HUMAN&&S.t[i]>baseT[i]).sort((a,b)=>(S.t[b]-baseT[b])-(S.t[a]-baseT[a]));if(d.length)say(HUMAN,'You deploy '+d.map(i=>(S.t[i]-baseT[i])+' on '+NAME(i)).join(', ')+'.');}
function settleCapture(){if(!pendCap)return;const{f,t,a}=pendCap;pendCap=null;if(S.o[t]!==HUMAN||S.o[f]!==HUMAN)return;const m=S.t[t],left=S.t[f];if(m+left-1!==a)return;if(m!==a)say(HUMAN,'You move '+m+' of '+a+' into '+NAME(t)+', leaving '+left+' on '+NAME(f)+'.');}
// ----- storage -----
const LS_KEY='seerDiary1';let DB=null,dbState='connecting',dbQ=new Map(),dbBusy=false;
function lsAll(){try{return JSON.parse(localStorage.getItem(LS_KEY)||'{}')||{};}catch(e){return{};}}
function lsPut(g,logTxt){let all=lsAll();all[g.id]=Object.assign({},g,{log:logTxt});for(let k=0;k<4;k++){try{localStorage.setItem(LS_KEY,JSON.stringify(all));return;}catch(e){// full: drop the logs of the oldest games already saved to the database
 const old=Object.values(all).filter(x=>x.log&&x.synced&&x.id!==g.id).sort((a,b)=>a.started<b.started?-1:1);if(!old.length)return;old.slice(0,Math.ceil(old.length/2)).forEach(x=>{delete all[x.id].log;});}}}
function dbFlush(){if(!DB||dbBusy)return;dbBusy=true;(async()=>{while(dbQ.size){const[id,x]=dbQ.entries().next().value;dbQ.delete(id);const put=async()=>{await DB.doc('games/'+id).set(x.g);await DB.doc('logs/'+id).set({id,log:x.log});};
  try{await put();markSynced(id,x.g.updated);}catch(e){if(e&&e.code==='unavailable'){await new Promise(r=>setTimeout(r,700+Math.random()*900));try{await put();markSynced(id,x.g.updated);}catch(e2){dbState='error: '+(e2&&e2.code||'unknown');}}else dbState='error: '+(e&&e.code||'unknown');}}dbBusy=false;})();}
function markSynced(id,upd){const all=lsAll();if(all[id]&&all[id].updated===upd){all[id].synced=true;try{localStorage.setItem(LS_KEY,JSON.stringify(all));}catch(e){}}}
function saveGame(){if(!GAME||blueBot())return;GAME.updated=new Date().toISOString();GAME.turns=turnNo+1;let L=logText();if(L.length>200000)L=L.slice(0,200000)+'\n[log cut at 200,000 characters]';const g=JSON.parse(JSON.stringify(GAME));let stored=L;if(typeof RCL!=='undefined'){try{stored=JSON.stringify(RCL.encode(g,L,mapNamesFor(g.map),TURN_EVALS));}catch(e){stored=L;}}lsPut(g,stored);if(DB){dbQ.set(g.id,{g,log:stored});dbFlush();}}
function startDiary(pair){TURN_EVALS={};TURN_TELEM={};noCardStreak=[0,0];if(blueBot()){GAME=null;return;}const o=$('optFirst').value;GAME={id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),started:new Date().toISOString(),updated:'',map:MAP,mapName:MAP_NAMES[MAP],mode:CAPS?'capitals':'domination',
 settings:{firstChoice:o,selection:$('optDeal').value,blizzards:$('optBlizz').value!=='0',timer:turnMs?turnMs/1000+'s':'off'},blizzardTerritories:pair.map(k=>NAME(KEYS.indexOf(k))),
 bot:NN_MODELS[BOT]?{name:NN_MODELS[BOT].name,version:NN_MODELS[BOT].ver,switches:{}}:BOT==='seerc1'?{name:'Seer C1',version:'Seer C1 (Seer 6 Lite plus capital rules)',switches:Object.assign({},CF)}:{version:BOT_VERSION,switches:SWITCHES()},firstMover:first===HUMAN?'you':'seer',result:'na',endedBy:null,turns:0,score:null,flags:[]};saveGame();}
function endDiary(win,how){if(!GAME||GAME.result!=='na')return;GAME.result=win?'win':'loss';GAME.endedBy=how;const a=count(HUMAN),b=count(SEER);GAME.score={you:{troops:a[1],territories:a[0]},seer:{troops:b[1],territories:b[0]}};saveGame();}
(async()=>{try{if(typeof claude==='undefined'||!claude.use){dbState='local';return;}const db=await claude.use('db');if(!db){dbState='off';return;}DB=db;dbState='on';
 // games saved only in this browser (before the database answered, or after an error) go up now
 const all=lsAll();for(const g of Object.values(all))if(!g.synced){const{log:L,synced,...rest}=g;dbQ.set(g.id,{g:rest,log:L||''});}dbFlush();}catch(e){dbState='off';}})();
// ----- menu endings -----
function stopPlay(){clearTimeout(timer);stopTurnTimer();setPause(false,true);frames=null;togglePanel('menu','menuBtn',false);}
function endByMenu(win,restart){if(GAME&&GAME.result==='na'&&ctx&&phase!=='setup'&&phase!=='over'){if(['deploy','attack','fortify'].includes(phase)){settleCapture();}say(-1,win?'You claim victory.':'You resign.');endDiary(win,win?'claimed':'resigned');}
 stopPlay();if(restart)newGame();else quitGame();}
function quitGame(){REPLAY=[];RPPLAY=false;stopReplayTimer();stopPlay();GAME=null;phase='setup';ctx=null;S=null;log=[];hl=null;sel=-1;tgt=-1;adjust=null;render();}
// ends the game with no win or loss: the old one stays in the diary as N/A, which win rates leave out
function endNeutral(restart){if(GAME&&GAME.result==='na'&&ctx&&phase!=='setup'&&phase!=='over')saveGame();stopPlay();if(restart)newGame();else quitGame();}
$('neutralR').onclick=()=>endNeutral(true);$('neutralQ').onclick=()=>endNeutral(false);$('claimR').onclick=()=>endByMenu(true,true);$('resignR').onclick=()=>endByMenu(false,true);$('claimQ').onclick=()=>endByMenu(true,false);$('resignQ').onclick=()=>endByMenu(false,false);
// ----- turn timer: the same time for both sides, on every turn including territory picks and the opening placement. Seer thinks at its
// normal speed, far inside the limit, so its timer is only shown; the human's turn ends when the ribbon reaches the edge -----
function startTurnTimer(who){if(!turnMs)return;tWho=who;tLeft=turnMs;tLast=performance.now();tRun=true;$('ribbon').style.background=who===HUMAN?'var(--tblue)':'var(--tred)';tick();}
function stopTurnTimer(){tRun=false;cancelAnimationFrame(raf);const R=$('ribbon');if(R)R.hidden=true;}
function tick(){cancelAnimationFrame(raf);const R=$('ribbon');if(!tRun){R.hidden=true;return;}const now=performance.now();if(!paused)tLeft-=now-tLast;tLast=now;R.hidden=false;R.style.width=(100*Math.min(1,1-tLeft/turnMs))+'%';
 if(tLeft<=0){if(tWho!==HUMAN){R.style.width='100%';return;}tRun=false;R.hidden=true;timeUp();return;}raf=requestAnimationFrame(tick);}
function timeUp(){
 if(phase==='capital'){if(online()&&capPicker===HUMAN&&CAPOF[HUMAN]<0){say(-1,'Time is up.');tap(capRule(HUMAN));}return;}
 if(phase==='draft'){if(picker!==HUMAN||!free.size)return;const a=[...free],i=a[(Math.random()*a.length)|0];say(-1,'Time is up.');S.o[i]=HUMAN;free.delete(i);say(HUMAN,'You are given '+NAME(i)+'.');picker=SEER;draftStep();return;}
 if(phase==='place'){sel=-1;adjust=null;say(-1,'Time is up.');if(pool>0){let d=-1;for(const i of ctx.live)if(S.o[i]===HUMAN&&S.t[i]>baseT[i]&&(d<0||S.t[i]>S.t[d]))d=i;if(d<0){const B=ctx.live.filter(i=>S.o[i]===HUMAN&&enemyNbr(S,i,HUMAN,ctx));d=B[(Math.random()*B.length)|0];}S.t[d]+=pool;say(HUMAN,'Your '+pool+' unplaced troops go on '+NAME(d)+'.');pool=0;}confirmPlace();return;}
 if(!['deploy','attack','fortify'].includes(phase))return;timedOut=true;sel=-1;adjust=null;say(-1,'Time is up.');
 if(phase==='deploy'){if(hands[HUMAN].length>=5){const bs=bestSet(HUMAN);if(bs){const r=doTrade(HUMAN,bs);pool+=r.v;say(HUMAN,'Your cards are traded in for '+r.v+' troops'+(r.spot>=0?', with 2 more on '+NAME(r.spot):'')+'.');}}
  if(pool>0){let d=-1;for(const i of ctx.live)if(S.o[i]===HUMAN&&S.t[i]>baseT[i]&&(d<0||S.t[i]-baseT[i]>S.t[d]-baseT[d]))d=i;if(d<0){for(const i of ctx.live)if(S.o[i]===HUMAN&&enemyNbr(S,i,HUMAN,ctx)&&(d<0||S.t[i]>S.t[d]))d=i;}if(d<0)d=biggest(S,HUMAN,ctx);S.t[d]+=pool;say(HUMAN,'Your '+pool+' undeployed troops go on '+NAME(d)+'.');pool=0;}logDeploy();}
 endTurn();}
// ----- pause: stops the clock and Seer's moves; the map takes no taps -----
function setPause(v,quiet){if(v&&!paused)pauseAtMs=Date.now();else if(!v&&paused&&pauseAtMs){turnPausedMs+=Date.now()-pauseAtMs;pauseAtMs=0;}paused=v;const b=$('pauseBtn');b.setAttribute('aria-pressed',v);b.setAttribute('aria-label',v?'Resume':'Pause');b.textContent=v?'▶':'❚❚';$('veil').hidden=!v;if(quiet){framePaused=false;return;}if(!v){tLast=performance.now();if(framePaused){framePaused=false;timer=stepT=setTimeout(stepFrame,300);}}if(ctx)render();}
$('pauseBtn').onclick=()=>setPause(!paused);
// ----- diary view -----
const resLabel=g=>g.result==='na'?'N/A':g.result==='win'?(g.endedBy==='claimed'?'Win (claimed)':'Win'):(g.endedBy==='resigned'?'Loss (resigned)':'Loss');
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let diaryGames=[],diaryVer='all';
// a bot's short name for the diary: the saved name, or the version text up to its first bracket, without 'Neural'
const BOT_ALIAS={'Alpha 4':'Alpha SW4','Alpha 5':'Alpha SW5','Alpha SM 3':'Alpha SM3','Alpha SM 4':'Alpha SM4','Alpha SM 4b':'Alpha SM4b','Alpha SM 5':'Alpha SM5','Alpha SM 6':'Alpha SM6','Alpha SM 7':'Alpha SM7','Alpha SM 8':'Alpha SM8','Alpha SM 9':'Alpha SM9','Alpha B C1':'Kappa SW1','Zero SM1 r54':'Zero SM1','Zero SM1 r162':'Zero SM2','Gem MR1':'Zero MR1',
 // names used for a few hours on the night of 24 Dec 2026
 'World Dom Untrained':'Seer 6 Lite','Caps Untrained':'Seer C1','Caps Simple World 11g':'Kappa SW11g','Caps Brazil 3':'Kappa B3','Caps Castle 2':'Kappa CA2','Caps France 2':'Kappa FR2','World Dom Jules Verne 2':'Alpha JV2','World Dom Jules Verne 1':'Alpha JV1','World Dom Supermax 8':'Alpha SM8','World Dom Simple World 5':'Alpha SW5','World Dom Mini-Risk 1':'Zero MR1'};
function botName(g){const n=botName0(g);return BOT_ALIAS[n]||n;}
function botName0(g){if(g&&g.bot&&!g.bot.name&&g.bot.version){for(const k in NN_MODELS)if(NN_MODELS[k].ver===g.bot.version)return NN_MODELS[k].name;}const v=g&&g.bot&&(g.bot.name||g.bot.version)||'?';return String(v).split(' (')[0].replace(/^Neural /,'').trim();}
async function loadDiary(){const byId=new Map();for(const g of Object.values(lsAll()))byId.set(g.id,g);
 if(DB){try{const q=await DB.collection('games').limit(1000).get();for(const d of q.docs){const g=d.data();const l=byId.get(g.id);if(!l||(g.updated||'')>=(l.updated||''))byId.set(g.id,Object.assign({},g,{log:l&&l.log}));}}catch(e){}}
 return[...byId.values()].filter(g=>g&&g.id).sort((a,b)=>a.started<b.started?1:-1);}
async function gameLogRaw(g){if(g.log)return g.log;if(DB){try{const d=await DB.doc('logs/'+g.id).get();if(d.exists)return d.data().log||'';}catch(e){}}return'';}
async function gameLog(g){const raw=await gameLogRaw(g);if(!raw)return'';if(typeof RCL!=='undefined'&&RCL.isRclString(raw)){try{const rec=JSON.parse(raw);const mid=rec.m||g.map||'sw';if(mid!=='sw'&&!MAP_LOADED[mid])await ensureMap(mid);return RCL.decode(rec,mapNamesFor(mid));}catch(e){}}return raw;}
async function gameRcl(g){const raw=await gameLogRaw(g);if(typeof RCL==='undefined')return null;if(raw&&RCL.isRclString(raw)){try{return JSON.parse(raw);}catch(e){}}const mid=g.map||'sw';if(mid!=='sw'&&!MAP_LOADED[mid])await ensureMap(mid);return RCL.encode(g,raw||'',mapNamesFor(mid));}
function copyText(txt,b,label){const box=$('diaryBox');const fb=()=>{box.hidden=false;box.value=txt;box.focus();box.select();b.textContent='Select and copy below';};let pr;try{pr=navigator.clipboard.writeText(txt);}catch(e){fb();return;}pr.then(()=>{b.textContent='Copied';setTimeout(()=>b.textContent=label,1500);}).catch(fb);}
function diaryStats(gs){const rows={};for(const g of gs){const r=rows[g.mapName||g.map]=rows[g.mapName||g.map]||{n:0,w:0,l:0,na:0};r.n++;if(g.result==='win')r.w++;else if(g.result==='loss')r.l++;else r.na++;}return rows;}
function summaryText(gs){const rows=diaryStats(gs),L=['Risk AI Sandbox battle diary: '+gs.length+' games'+(diaryVer==='all'?'':' with '+diaryVer),'Map | Games | Your wins | Bot wins | N/A | Your win % (decided games)'];let T={n:0,w:0,l:0,na:0};
 for(const m in rows){const r=rows[m];['n','w','l','na'].forEach(k=>T[k]+=r[k]);L.push(m+' | '+r.n+' | '+r.w+' | '+r.l+' | '+r.na+' | '+(r.w+r.l?Math.round(100*r.w/(r.w+r.l))+'%':'–'));}
 L.push('All | '+T.n+' | '+T.w+' | '+T.l+' | '+T.na+' | '+(T.w+T.l?Math.round(100*T.w/(T.w+T.l))+'%':'–'));return L.join('\n');}
function renderDiary(){const B=$('diaryBody'),vers=[...new Set(diaryGames.map(botName))];const gs=diaryGames.filter(g=>diaryVer==='all'||botName(g)===diaryVer);
 const store=dbState==='local'?'Games are stored compactly (RCL v1) in this browser. Export as .rcl.jsonl to share or analyse.':dbState==='on'?'Stored compactly (RCL v1) in this browser’s IndexedDB and localStorage.':dbState==='connecting'?'Connecting to storage; saving in this browser meanwhile.':dbState==='off'?'Storage unavailable here; saving in this browser only.':'Storage problem ('+dbState+'); saving in this browser.';
 let h='<p class="muted">'+store+'</p>';
 if(vers.length>1)h+='<label class="muted">Bot version <select id="dVer"><option value="all">All</option>'+vers.map(v=>'<option'+(v===diaryVer?' selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>';
 const rows=diaryStats(gs);let T={n:0,w:0,l:0,na:0};h+='<table class="dtable"><thead><tr><th>Map</th><th>Games</th><th>You</th><th>Bot</th><th>N/A</th><th>Your win %</th></tr></thead><tbody>';
 for(const m in rows){const r=rows[m];['n','w','l','na'].forEach(k=>T[k]+=r[k]);h+='<tr><td>'+esc(m)+'</td><td>'+r.n+'</td><td>'+r.w+'</td><td>'+r.l+'</td><td>'+r.na+'</td><td>'+(r.w+r.l?Math.round(100*r.w/(r.w+r.l))+'%':'–')+'</td></tr>';}
 h+='<tr><td><b>All</b></td><td>'+T.n+'</td><td>'+T.w+'</td><td>'+T.l+'</td><td>'+T.na+'</td><td>'+(T.w+T.l?Math.round(100*T.w/(T.w+T.l))+'%':'–')+'</td></tr></tbody></table><p class="muted">Win % counts decided games only; N/A games (closed part-way) are left out.</p>';
 h+='<div class="bar"><button class="btn" id="dALL">'+expLabel()+'</button><button class="btn" id="dAllMaps">Export all (.rcl.gz)</button><button class="btn" id="dSum">Copy summary</button></div><p class="muted" id="dSMnote" hidden></p>';
 h+=gs.length?'<h2>Games</h2>'+gs.map((g,k)=>{const d=new Date(g.started);const rc=g.result==='na'?'res-na':g.result==='win'?'res-win':'res-loss';
  return'<details class="dgame"><summary>'+d.toLocaleDateString(undefined,{day:'numeric',month:'short'})+' '+d.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'})+' · '+esc(g.mapName||g.map)+(g.mode==='capitals'?' caps':'')+' · <span class="'+rc+'">'+resLabel(g)+'</span> · '+g.turns+' turns</summary>'
  +'<div class="meta">'+esc(botName(g))+' · '+(g.firstMover==='you'?'you moved first':'bot moved first')+(g.capitals?' · capitals: you '+esc(g.capitals.you)+', bot '+esc(g.capitals.seer):'')+'</div><div class="bar"><button class="btn" data-copy="'+k+'">Copy battle log</button><button class="btn" data-rcl="'+k+'">Copy RCL</button></div></details>';}).join(''):'<p class="muted">No games yet. Every game you play against a bot will be saved here.</p>';
 B.innerHTML=h;const V=$('dVer');if(V)V.onchange=()=>{diaryVer=V.value;renderDiary();};
 $('dSum').onclick=()=>copyText(summaryText(gs),$('dSum'),'Copy summary');
 $('dALL').onclick=()=>exportRcl(false);
 $('dAllMaps').onclick=()=>exportRcl(true);
 B.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{const g=gs[+b.dataset.copy];copyText(await gameLog(g)||'(log not found)',b,'Copy battle log');});
 B.querySelectorAll('[data-rcl]').forEach(b=>b.onclick=async()=>{const g=gs[+b.dataset.rcl];const rec=await gameRcl(g);if(!rec){copyText('(log not found)',b,'Copy RCL');return;}const mid=rec.m||'sw';if(mid!=='sw'&&!MAP_LOADED[mid])await ensureMap(mid);copyText(RCL.packFile([rec],{maps:{[mid]:mapNamesFor(mid)}}),b,'Copy RCL');});}
// Export games as gzipped Risk Compact Log (.rcl.jsonl.gz) with Line-1 AI key + territory names; falls back to plain .rcl.jsonl if gzip unsupported.
function expSel(){const mp=$('optMap').value,md=$('optMode')?$('optMode').value:'dom';return {mp,md:md==='caps'?'capitals':'domination'};}
function expLabel(){const {mp,md}=expSel();return 'Export .rcl.gz: '+(MAP_NAMES[mp]||mp)+', '+(md==='capitals'?'Caps':'WD');}
async function gzipText(txt){if(typeof CompressionStream==='undefined')return null;try{const cs=new CompressionStream('gzip');const w=cs.writable.getWriter();w.write(new TextEncoder().encode(txt));w.close();return await new Response(cs.readable).blob();}catch(e){return null;}}
async function exportRcl(allMaps){const b=$(allMaps?'dAllMaps':'dALL'),origLabel=allMaps?'Export all (.rcl.gz)':expLabel(),note=$('dSMnote');b.textContent='Packing logs…';
 const {mp,md}=expSel();
 const target=allMaps?diaryGames:diaryGames.filter(x=>x.map===mp&&(x.mode||'domination')===md);
 const recs=[],mapsObj={};for(const g of target){const r=await gameRcl(g);if(r){recs.push(r);const mid=r.m||'sw';if(!mapsObj[mid]){if(mid!=='sw'&&!MAP_LOADED[mid])await ensureMap(mid);mapsObj[mid]=mapNamesFor(mid);}}}
 const extra=Object.assign(allMaps?{scope:'all'}:{map:mp,mode:md==='capitals'?'caps':'dom'},{maps:mapsObj});
 const txt=RCL.packFile(recs,extra);
 const dateStr=new Date().toISOString().slice(0,10);
 const base=allMaps?('risk-logs-all-'+dateStr+'.rcl.jsonl'):('risk-logs-'+mp+'-'+(md==='capitals'?'caps':'wd')+'-'+dateStr+'.rcl.jsonl');
 let dl=null;try{dl=typeof claude!=='undefined'&&claude.use?await claude.use('downloads'):null;}catch(e){}
 let saved=false,name=base,outBytes=txt.length;
 if(dl){const gz=await gzipText(txt);const blob=gz||new Blob([txt],{type:'application/x-ndjson'});if(gz){name=base+'.gz';outBytes=gz.size;}
  try{await dl.save({filename:name,data:blob});saved=true;}catch(e){}}
 const kb=(outBytes/1024).toFixed(1);
 note.hidden=false;note.textContent=recs.length+' games, '+kb+' KB (RCL v1'+(name.endsWith('.gz')?' gzip':'')+')'+(saved?', saved as '+name+'.':', copied: paste into '+base+'.');
 b.textContent=origLabel;if(!saved)copyText(txt,b,origLabel);}
async function openDiary(){togglePanel('menu','menuBtn',false);togglePanel('diaryPanel',null,true);$('diaryBox').hidden=true;$('diaryBody').innerHTML='<p class="muted">Loading…</p>';diaryGames=await loadDiary();renderDiary();}
$('diaryBtn').onclick=openDiary;$('diaryClose').onclick=()=>togglePanel('diaryPanel',null,false);


// An old copy of the page kept by the browser: fetch the current one, and if it has a newer version, load that (once per version, before a game starts)
async function selfUpdate(){try{const r=await fetch('./',{cache:'reload'});if(!r.ok)return;const v=(/ui\.js(\?v=\w+)/.exec(await r.text())||[])[1];
 if(!v||v===PAGE_V||phase!=='setup'||sessionStorage.getItem('pageUpdate')===v)return;sessionStorage.setItem('pageUpdate',v);location.reload();}catch(e){}}
async function init(){
 selfUpdate();
 const [mRes,bRes]=await Promise.all([fetch('maps.json',{cache:'no-cache'}),fetch('bots.json',{cache:'no-cache'})]);// no-cache: always the current lists, even just after an update
 if(!mRes.ok)throw new Error('maps.json: HTTP '+mRes.status);
 if(!bRes.ok)throw new Error('bots.json: HTTP '+bRes.status);
 MAP_LIST=await mRes.json();
 const bDoc=await bRes.json();
 MAP_META={};MAP_NAMES={};
 const msel=$('optMap');msel.innerHTML='';
 for(const m of MAP_LIST){MAP_META[m.id]=m;MAP_NAMES[m.id]=m.name;const o=document.createElement('option');o.value=m.id;o.textContent=m.name;msel.appendChild(o);}
 NN_ORDER=[];
 for(const bm of (bDoc.models||[])){const{key,...cfg}=bm;NN_MODELS[key]=cfg;NN_ORDER.push(key);}
 if(bDoc.default)BOOT_DEF=bDoc.default;
 NN_DEFAULT=BOOT_DEF.bot||NN_ORDER[0]||'seer';
 $('optDeal').value='draft';$('optFirst').value='alt';
 const P=loadPrefs();setTheme(P.theme);if(SPEEDS.some(x=>x[0]===P.speed))botSpeed=P.speed;showNames=!!P.names;showBonus=!!P.bonuses;$('tNames').setAttribute('aria-pressed',showNames);$('tBonus').setAttribute('aria-pressed',showBonus);
 const map0=(MAP_LIST[0]&&MAP_LIST[0].id)||'sw';let m=MAP_META[P.Map]?P.Map:MAP_META[BOOT_DEF.map]?BOOT_DEF.map:map0;
 try{await ensureMap(m);}catch(e){console.error(e);m=MAP_META[BOOT_DEF.map]&&BOOT_DEF.map!==m?BOOT_DEF.map:map0;await ensureMap(m);}
 msel.value=m;const mine=m===P.Map&&P.Mode;$('optMode').value=mine&&['dom','caps'].includes(P.Mode)?P.Mode:BOOT_DEF.mode||'dom';fillBots();
 if(!(mine&&pickOpt('optBot',P.Bot))&&m===BOOT_DEF.map)pickOpt('optBot',BOOT_DEF.bot);
 if(mine)pickOpt('optBlue',P.Blue);
 for(const k of ['First','Deal','Blizz','Timer'])pickOpt('opt'+k,P[k]);
 setMap(m);render();
 let back=null;try{back=localStorage.getItem('riskOnline:'+sessionStorage.getItem('riskTab'));}catch(e){}if(back)loadNet().then(()=>NET.resume()).catch(console.error);// reloaded during an online game
}
init().catch(e=>{console.error(e);const m=$('msg');if(m)m.textContent='Startup error: '+(e&&e.message||e);});
