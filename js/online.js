// Online 1v1: two people, each on their own device. Meeting works as in Make No Treaty: every open game sits in one of a few numbered
// places, the lobby knocks on all of them, and the free PeerJS service (peerjs.com) introduces the two devices, which then talk to each
// other directly. Nothing is loaded or sent anywhere until somebody taps Online.
//
// Both players see themselves as blue (HUMAN) and the other one as red (SEER). Whoever is to move plays on their own device, with the same
// taps, dice and cards as against a bot. Each finished action becomes a step: the board after it and its line in the log. The other device
// shows the steps one by one, like a bot's moves. Both devices keep every step, so after a dropped connection or a reloaded page each side
// only sends what the other one is missing. Only the player to move adds steps, so the two lists never disagree. The opening placement
// is done by both at once and shown when both have confirmed. What the other player has seen (picks, confirmed troops, dice) can't be undone.
NET=(()=>{'use strict';
const V=1;// goes up when an older page can no longer play a newer one: each version has its own list of open games
const SLOTS=6,ADDR=i=>'risk1v1-v'+V+'-'+i,BEAT=2000,HOURS=3600e3;
const FIELDS={mode:{dom:'World Domination',caps:'Capital Conquest'},first:{random:'Random',host:'You',guest:'Opponent',alt:'Alternating'},
 deal:{draft:'Manual',deal:'Random',meta:'Meta'},blizz:{on:'On',off:'Off'},timer:{60:'60 seconds',off:'Off'}};
const LABEL={map:'Map',mode:'Game mode',first:'Who moves first',deal:'Territory selection',blizz:'Blizzards',timer:'Turn timer'};
const OFFLINE='The introduction service could not be reached. Check your connection.';
const me={on:false,opp:'',quiet:false,open:()=>lobby(),resume,said,flush,turnDone,over,place,locked,keep,mark,back,theirTurn,draw,game,menu};

let view='',note='',run=0;// the screens before a game: lobby, new, wait, join
let peer=null,conn=null,slot=null,linked=false,miss=0,lostAt=0,dialing=null,beatT=null;
let found=new Map(),joining=null,joinT=null,lobT=null,up=false,busy='',busyT=null,seat=null;const watchers=new Set();
let told=false,G=null;// the game: my role (0 opened it, 1 joined), its private address, settings, score, opening and every step so far
let buf=[],queue=[],qT=null,loading=false,dealing=false,line='',gone=false;

// ---------- small helpers ----------
const rnd=n=>{let s='';while(s.length<n)s+=Math.random().toString(36).slice(2);return s.slice(0,n);};
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const post=(c,m)=>{try{if(c&&c.open)c.send(m);}catch(e){console.warn(e);}},send=m=>post(conn,m);
const shut=c=>{try{if(c)c.close();}catch(e){}},kill=p=>{try{if(p)p.destroy();}catch(e){}};
// names come from the other device: letters, figures and a few marks only, so they are safe anywhere on the page
const clean=n=>[...String(n==null?'':n).replace(/[^\p{L}\p{M}\p{N} ._'’-]/gu,'').replace(/\s+/g,' ').trim()].slice(0,12).join('').trim();
let nameNow=null;const who=()=>{try{return JSON.parse(localStorage.getItem('nt-who'))||{};}catch(e){return{};}};// the same name as in Make No Treaty
const setName=n=>{nameNow=n;try{localStorage.setItem('nt-who',JSON.stringify(Object.assign(who(),{name:n})));}catch(e){}};
const nameOf=()=>clean(nameNow!==null?nameNow:who().name),myName=()=>nameOf()||'Somebody';
const lib=()=>window.Peer?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='vendor/peerjs.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s);});
// window.NETOPT points the tests at a local introduction service
function mk(id,o){const a=Object.assign({},window.NETOPT||{},o||{}),p=id?new Peer(id,a):new Peer(a);p.on('error',e=>{if(p.err)p.err(e);});return p;}
let lockS=null;// phones dim and lock after half a minute, which would drop the connection
async function awake(on){try{if(on){if(!lockS&&!document.hidden&&navigator.wakeLock){lockS=await navigator.wakeLock.request('screen');lockS.addEventListener('release',()=>{lockS=null;});}}else if(lockS){const l=lockS;lockS=null;await l.release();}}catch(e){}}

// ---------- the game kept in this browser, so that a reloaded page carries on ----------
const KEEP='riskOnline:';let TAB='',KEY='';function tabNo(t){TAB=t;KEY=KEEP+t;try{sessionStorage.setItem('riskTab',t);}catch(e){}}
{let t=null;try{t=sessionStorage.getItem('riskTab');}catch(e){}tabNo(t||rnd(10));}
// a reloaded tab keeps its number, but so does a copy made with Duplicate tab: a copy hears from the original and takes a new number
const alone=new Promise(ok=>{let ch;const self=rnd(8);try{ch=new BroadcastChannel('riskTab');}catch(e){ok();return;}
 ch.onmessage=e=>{const m=e.data||{};if(m.ask===TAB&&m.from!==self)ch.postMessage({taken:TAB,to:m.from});else if(m.to===self&&m.taken===TAB){tabNo(rnd(10));ok();}};ch.postMessage({ask:TAB,from:self});setTimeout(ok,250);});
let kept=false;
function save(closing){if(!G||!G.g||gone)return;try{localStorage.setItem(KEY,JSON.stringify(Object.assign({v:V,at:Date.now(),shut:!!closing},G)));kept=true;}catch(e){kept=false;}}
function forget(k){try{localStorage.removeItem(k||KEY);}catch(e){}if(!k)kept=false;}
// unfinished games whose page was closed: the lobby offers to rejoin them
function unfinished(){const out=[];try{for(const k of Object.keys(localStorage)){if(!k.startsWith(KEEP)||k===KEY)continue;let s=null;try{s=JSON.parse(localStorage.getItem(k));}catch(e){}
 if(!s||!s.st||Date.now()-s.at>3*HOURS||(s.over&&s.shut)){localStorage.removeItem(k);continue;}if(s.v===V&&!s.over&&(s.shut||Date.now()-s.at>60000))out.push([k,s]);}}catch(e){}return out;}
const fresh=(role,key,cfg,opp)=>({role,key,tok:rnd(16),cfg,opp,score:[0,0],counted:0,g:0,st:null,steps:[],mine:null,theirs:null,rdy:false,again:[0,0],over:null,guest:null});

// ---------- the screens before a game ----------
const okCfg=c=>!!c&&typeof c==='object'&&has(MAP_META,c.map)&&Object.keys(FIELDS).every(k=>has(FIELDS[k],c[k]));
function lastCfg(){let p=null;try{p=JSON.parse(localStorage.getItem('sandboxNet1')||'null');}catch(e){}if(okCfg(p))return p;
 const f=$('optFirst').value;return{map:$('optMap').value,mode:$('optMode').value,first:f==='you'?'host':f==='seer'?'guest':f,deal:$('optDeal').value,blizz:$('optBlizz').value==='2'?'on':'off',timer:$('optTimer').value};}
const title=c=>MAP_NAMES[c.map]+', '+FIELDS.mode[c.mode];
function details(c,host){const t=[{draft:'Manual selection',deal:'Random territories',meta:'Meta territories'}[c.deal],
 {random:'random first move',alt:'alternating first move',host:(host||'you')+(host?' moves first':' move first'),guest:host?'you move first':'opponent moves first'}[c.first],c.blizz==='on'?'blizzards':'no blizzards',c.timer==='off'?'no timer':c.timer+'-second turns'];return t.join(' · ');}
function page(html){let P=$('net');if(!P){P=document.createElement('section');P.id='net';P.className='setup';$('setup').after(P);}P.innerHTML=html;P.scrollTop=0;P.hidden=false;return P;}
function screen(v,msg){view=v;note=msg||'';phase='net';}
function homeMap(){const m=$('optMap').value;if(m!==MAP)ensureMap(m).then(()=>{if(phase==='setup'){setMap(m);render();}}).catch(console.error);}
function home(){closeAll();G=null;me.on=false;awake(false);view='';phase='setup';render();homeMap();}
function named(f){if(nameOf()){f();return;}const N=$('netName');if(N){note='Type your name first, so the other player knows who you are.';render();N.classList.add('ask');N.focus();}}
function lobby(msg){closeAll();G=null;me.on=false;screen('lobby',msg);
 page('<h2>Online 1v1</h2><label class="netname" for="netName">Your name<input id="netName" maxlength="12" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="words" enterkeyhint="done" value="'+esc(nameOf())+'"></label><div class="netlist" id="netList"></div>'
  +'<p class="muted netsmall">You are connected to each other directly, with an introduction from peerjs.com. Wifi works best.</p>');
 $('netName').oninput=e=>{setName(e.target.value.trim());e.target.classList.remove('ask');if(note){note='';render();}};$('netName').onkeydown=e=>{if(e.key==='Enter')e.target.blur();};$('netName').onblur=()=>scrollTo(0,0);// an iPhone can leave the page shifted after its keyboard
 render();browse();}
function newGameForm(){closeAll();G=null;screen('new');const c=lastCfg(),opt=(k,v,t)=>'<option value="'+esc(v)+'"'+(c[k]===v?' selected':'')+'>'+esc(t)+'</option>';
 const P=page('<h2>New online game</h2><div class="setgrid">'+Object.keys(LABEL).map(k=>'<label>'+LABEL[k]+'<select data-k="'+k+'">'+(k==='map'?MAP_LIST.map(m=>opt(k,m.id,m.name)):Object.keys(FIELDS[k]).sort((a,b)=>k==='timer'?(a==='off')-(b==='off'):0).map(v=>opt(k,v,FIELDS[k][v]))).join('')+'</select></label>').join('')+'</div>');
 const show=async()=>{const m=readForm().map;try{await ensureMap(m);if(view==='new'&&readForm().map===m&&MAP!==m){setMap(m);render();}}catch(e){console.error(e);}};
 P.onchange=()=>{if(view!=='new')return;try{localStorage.setItem('sandboxNet1',JSON.stringify(readForm()));}catch(e){}show();};render();show();}
function readForm(){const c={};$('net').querySelectorAll('select[data-k]').forEach(s=>{c[s.dataset.k]=s.value;});return c;}
// the lobby: knock on every place, list the games that answer
async function browse(){const mine=++run,here=()=>mine===run&&view==='lobby',state=Array(SLOTS).fill(''),wait=new Map();let off=false,shown=null;
 const draw=()=>{const L=$('netList');if(!here()||!L)return;const row=(a,name,c,more,word,dis)=>'<button class="netgame" '+a+(dis?' disabled':'')+'><span><b>'+esc(name)+'</b><span>'+esc(title(c))+'</span><small>'+esc(more)+'</small></span><i>'+word+'</i></button>';
  let h=unfinished().map(([k,s])=>row('data-k="'+esc(k)+'"','Your game against '+s.opp,s.cfg,s.steps.length?'Turn '+(s.steps[s.steps.length-1].tn+1):'Just started','Rejoin')).join('')+[...found].sort((a,b)=>a[0]-b[0]).map(([i,x])=>row('data-s="'+i+'"',x.name,x.cfg,details(x.cfg,x.name),x.busy?'Taken':'Join',x.busy)).join('');
  if(!found.size)h+='<p class="muted">'+(off?OFFLINE:!state.every(Boolean)?'Looking for open games…':state.includes('blocked')?'There may be a game that this network can’t reach. If somebody is waiting for you, try wifi, or give it a minute.':'Nobody is waiting right now. Open a game and it will appear here for everyone else.')+'</p>';
  if(h===shown)return;shown=h;L.innerHTML=h;L.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.k)resume(b.dataset.k).then(ok=>{if(!ok)lobby('That game can no longer be rejoined.');});else named(()=>join(+b.dataset.s));};};
 draw();stale(here).then(y=>{if(y)run++;});
 try{await lib();}catch(e){off=true;draw();return;}if(!here())return;
 const p=peer=mk();
 const drop=(i,s)=>{const w=wait.get(i);if(w){clearTimeout(w.t);wait.delete(i);}found.delete(i);state[i]=s;draw();};
 const knock=i=>{if(!here()||!p.open||p.disconnected||p.destroyed||found.has(i)||wait.has(i))return;const c=p.connect(ADDR(i),{reliable:true});if(!c)return;
  const w={c,t:setTimeout(()=>{if(wait.get(i)===w){drop(i,'blocked');shut(c);}},11000)};wait.set(i,w);const ours=()=>wait.get(i)===w||(found.has(i)&&found.get(i).c===c);
  c.on('data',m=>{if(!m||typeof m!=='object')return;if(joining&&joining.c===c)return answered(m);if(!here()||!ours())return;if(m.t==='bye')return drop(i,'none');
   if(m.t==='info'&&okCfg(m.cfg)){clearTimeout(w.t);wait.delete(i);state[i]='none';found.set(i,{c,name:clean(m.name)||'Somebody',cfg:m.cfg,busy:!!m.busy,at:Date.now()});draw();}});
  c.on('close',()=>{if(joining&&joining.c===c&&view==='join'&&!G)lobby('That game has just closed.');else if(here()&&ours())drop(i,'none');});};
 const all=()=>{for(let i=0;i<SLOTS;i++)knock(i);};
 p.on('open',()=>{off=false;all();});
 p.err=e=>{if(!here())return;const m=/risk1v1-v\d+-(\d+)/.exec(e.message||'');if(e.type==='peer-unavailable'){const w=m&&wait.get(+m[1]);if(w){drop(+m[1],'none');shut(w.c);}}else{off=true;draw();}};
 clearInterval(lobT);lobT=setInterval(()=>{if(!here())return;if(p.destroyed){browse();return;}if(p.disconnected){wake();return;}for(const[i,x]of found)if(Date.now()-x.at>9000){drop(i,'none');shut(x.c);}all();draw();},4000);}
// an old page can't see the games of a new one, so say so rather than show an empty list
async function stale(here){try{const t=await(await fetch('js/online.js',{cache:'no-store'})).text(),m=/const V=(\d+)/.exec(t);if(!m||+m[1]<=V||!here())return false;
 $('netList').innerHTML='<p>There’s a new version of the page. You need it to see everybody’s games.</p><button class="btn" id="netFresh">Get the new version</button>';$('netFresh').onclick=()=>location.reload();return true;}catch(e){return false;}}
function join(i){const x=found.get(i);if(!x)return;if(!x.c.open)return lobby('That game has just closed.');joining=x;screen('join');awake(true);page('<h2>Online 1v1</h2><p class="netset"><b>'+esc(x.name)+'</b><span>'+esc(title(x.cfg))+'</span><small>'+esc(details(x.cfg,x.name))+'</small></p>');render();
 post(x.c,{t:'join',name:myName()});clearTimeout(joinT);joinT=setTimeout(()=>lobby('That game could not be reached. Some mobile networks block it, so try wifi.'),25000);}
function answered(m){if(view!=='join')return;if(m.t==='bye')return lobby('That game has just closed.');if(G)return;if(m.t==='full')return lobby('Somebody else got there first.');
 if(m.t==='go'&&typeof m.key==='string'&&/^risk1v1-[a-z0-9]{8,40}$/.test(m.key)){G=fresh(1,m.key,joining.cfg,joining.name);me.opp=G.opp;for(const x of found.values())if(x!==joining)shut(x.c);startBeat();dial();}}
async function openGame(c){const cfg=c||readForm();if(!okCfg(cfg))return;if(BIG[cfg.map]&&BIG[cfg.map].noBlizz)cfg.blizz='off';closeAll();screen('wait');awake(true);const g=G=fresh(0,'risk1v1-'+rnd(16),cfg,'');
 page('<h2>Your game is open</h2><p class="netset"><b>'+esc(title(cfg))+'</b><small>'+esc(details(cfg))+'</small></p><p class="muted">It’s on the list under Online, and anybody can tap to join. Keep this page open while you wait.</p>');render();
 try{await lib();}catch(e){if(G===g)lobby(OFFLINE);return;}if(G!==g||view!=='wait')return;listen();const first=()=>G===g&&view==='wait'&&!slot;peer.on('open',()=>{if(first())claim(0);});peer.err=()=>{if(first())lobby(OFFLINE);};startBeat();}
// the numbered place on the list, given back as soon as the game starts
function claim(n){const p=slot=mk(ADDR(n));let ready=false;p.on('open',()=>{if(p!==slot)return;ready=up=true;render();});
 p.err=e=>{if(p!==slot)return;if(e.type==='unavailable-id'){const next=ready?0:n+1;kill(p);if(next<SLOTS)claim(next);else lobby('All the places for open games are taken. Join one of those, or try again in a minute.');}else if(!ready){kill(p);lobby(OFFLINE);}};
 p.on('connection',c=>{c.on('open',()=>{if(p!==slot||watchers.size>30)return shut(c);watchers.add(c);post(c,info());});c.on('close',()=>{watchers.delete(c);if(c===seat)freeSeat();});
  c.on('data',m=>{if(p!==slot||!G||!m)return;if(m.t==='bye'&&c===seat)return freeSeat();if(m.t!=='join')return;if(busy)return post(c,{t:'full'});busy=clean(m.name)||'Somebody';seat=c;post(c,{t:'go',key:G.key});clearTimeout(busyT);busyT=setTimeout(freeSeat,20000);tell();render();});});}
function freeSeat(){clearTimeout(busyT);busy='';seat=null;if(slot){tell();render();}}// they changed their mind, or never got through
const info=()=>({t:'info',name:myName(),cfg:G.cfg,busy:!!busy}),tell=()=>{if(slot&&G)for(const c of watchers)post(c,info());};
function closeSlot(started){clearTimeout(busyT);busy='';up=false;const p=slot,s=seat;slot=seat=null;for(const c of watchers)if(!started||c!==s)post(c,{t:'bye'});watchers.clear();if(p)setTimeout(()=>kill(p),400);}
function draw(bar){
 if(view==='new'){bar.append(btn('Back',()=>lobby()),btn('Open game',()=>openGame(),'primary'));return['New online game','Choose the setup, then open the game. You each see yourself as blue.'];}
 if(view==='wait'){bar.append(btn('Close game',newGameForm));return['Online 1v1',busy?busy+' is joining…':up?'Waiting for somebody to join…':'Putting your game on the list…'];}
 if(view==='join'){bar.append(btn('Cancel',()=>{if(joining)post(joining.c,{t:'bye'});send({t:'bye'});lobby();}));return['Online 1v1','Joining '+(joining?joining.name+'’s':'the')+' game…'];}
 bar.append(btn('Back',home),btn('New online game',()=>named(newGameForm),'primary'));return['Online 1v1',note||'Join somebody who is waiting, or open a game and wait for them.'];}

// ---------- the line between the two devices ----------
function closeAll(){run++;clearInterval(beatT);clearInterval(lobT);clearTimeout(joinT);clearTimeout(qT);qT=null;queue=[];buf=[];loading=dealing=gone=false;closeSlot();const old=[...found.values()].map(x=>x.c);found=new Map();joining=null;
 const c=conn,p=peer;conn=peer=dialing=null;linked=false;miss=lostAt=0;if(c||p)setTimeout(()=>{shut(c);old.forEach(shut);kill(p);},400);}// a moment later, so that a last word still goes out
function startBeat(){clearInterval(beatT);beatT=setInterval(beat,BEAT);}
function beat(){if(!G||gone)return;if(document.hidden&&tRun)tick();
 if(kept&&me.on){let k=1;try{k=localStorage.getItem(KEY);}catch(e){}if(!k){closeAll();G=null;me.on=false;quitGame();lobby('That game is now open in another tab.');return;}}
 if(G.role===0)listen();else if(!linked)dial();
 if(slot){if(slot.destroyed)claim(0);else if(slot.disconnected)wake();tell();}
 if(conn&&conn.open){send({t:'hi',g:G.g,n:G.steps.length,w:locked()?1:0});if(linked&&++miss>=4)lost();}
 if(!linked&&me.on&&lostAt&&!told&&Date.now()-lostAt>20000){told=true;render();}}
// the player who opened the game keeps a private address for it; the other one dials it, now and after every drop
function listen(){if(peer&&!peer.destroyed){if(peer.disconnected)wake();return;}const p=peer=mk(G.key,{token:G.tok});
 p.on('connection',c=>{c.on('data',m=>{if(p===peer)got(c,m);});c.on('close',()=>{if(conn===c){conn=null;lost();}});});}
function dial(){if(linked||dialing||!G||G.role!==1)return;if(!peer||peer.destroyed)peer=mk();
 peer.err=e=>{if(e.type==='peer-unavailable'&&!String(e.message).includes(G?G.key:'-'))return;const c=dialing;dialing=null;shut(c);};if(peer.disconnected)return wake();if(!peer.open)return;
 const c=peer.connect(G.key,{reliable:true});if(!c)return;dialing=c;const t=setTimeout(()=>{if(dialing===c){dialing=null;shut(c);}},10000);
 c.on('open',()=>{clearTimeout(t);if(dialing!==c)return shut(c);dialing=null;take(c);send(hello());});
 c.on('data',m=>got(c,m));c.on('close',()=>{clearTimeout(t);if(dialing===c)dialing=null;if(conn===c){conn=null;lost();}});}
function take(c){const old=conn;conn=c;miss=0;linked=true;lostAt=0;if(old&&old!==c)shut(old);}
function lost(){if(linked){linked=false;lostAt=Date.now();told=false;}if(G&&G.role===1&&!gone)dial();if(me.on)render();}
function wake(){for(const p of[peer,slot])try{if(p&&p.disconnected&&!p.destroyed)p.reconnect();}catch(e){}}// phones cut the line when you switch apps
const hello=answer=>({t:'hey',v:V,r:answer?1:0,id:G.role?G.tok:'',name:myName(),g:G.g,n:G.steps.length,rdy:!!G.mine,ag:G.again[0],ov:G.over&&G.over.w===1&&G.over.how==='resigned'?1:0});
function got(c,m){if(!G||gone||!m||typeof m!=='object')return;if(c!==conn){if(G.role!==0||m.t!=='hey')return;if(G.guest&&m.id!==G.guest)return post(c,{t:'bye'});G.guest=String(m.id);take(c);}
 miss=0;if(!linked){linked=true;lostAt=0;if(me.on)render();}try{if(has(ON,m.t))ON[m.t](m);}catch(e){console.error(e);}}
const pushSteps=n=>{for(let k=Math.max(0,n|0);k<G.steps.length;k++)send({t:'s',g:G.g,n:k,d:G.steps[k]});};
// send what the other player is missing; m says which game they are in and how many steps they have
function fill(m){if(m.g!==G.g){if(G.role!==0||!G.g)return;send({t:'start',st:G.st,sc:G.score});pushSteps(0);}else pushSteps(m.n);if(G.mine){send({t:'rdy',g:G.g});if(G.rdy)send({t:'pl',g:G.g,p:G.mine});}}
let behind='';
const ON={
 // every beat says how far they have got. If they are behind and still in the same place a beat later, something was lost on the way
 hi(m){const b=G.g&&!dealing&&(m.g!==G.g?G.role===0:(m.n|0)<G.steps.length||(!!m.w&&!!G.mine)),k=b?m.g+':'+m.n+':'+m.w:'';if(b&&k===behind){fill(m);behind='';}else behind=k;},
 // who I am and how far I have got. The one who dialled speaks first, the other answers, and each sends what the other is missing
 hey(m){if(m.v!==V){send(hello(1));leave();lobby('One of you has an older version of the page. Both of you should reload it.');return;}
  G.opp=me.opp=clean(m.name)||'Opponent';
  if(G.role===0&&!m.r){if(slot)closeSlot(true);send(hello(1));if(!G.g){deal();return;}}
  const same=m.g===G.g&&G.g;if(same&&m.rdy)G.rdy=true;fill(m);if(same){G.again[1]=m.ag?1:0;if(m.ov)ON.res(m);if(G.over&&G.role===0&&G.again[0]&&G.again[1])deal();}
  save();if(me.on)render();},
 start(m){const st=m.st;if(G.role!==1||!okStart(st)||st.g<=G.g)return;clearTimeout(joinT);if(joining){shut(joining.c);joining=null;}
  opening(st);G.score=[m.sc[1]|0,m.sc[0]|0];save();begin(st);},
 s(m){if(m.g!==G.g||!okStep(m.d))return;const n=m.n|0,L=G.steps.length;if(n<L)return;if(n>L){send(hello(G.role===0?1:0));return;}G.steps.push(m.d);save();queue.push(m.d);pump();},
 rdy(m){if(m.g!==G.g)return;G.rdy=true;if(G.mine)send({t:'pl',g:G.g,p:G.mine});save();render();},
 pl(m){if(m.g!==G.g||G.theirs||phase!=='place'||!okPlace(m.p))return;if(!G.rdy&&G.mine)send({t:'pl',g:G.g,p:G.mine});G.rdy=true;G.theirs=m.p;save();reveal();},
 res(m){if(m.g===G.g&&me.on&&!G.over)endNow(0,'resigned');},
 again(m){if(m.g!==G.g)return;G.again[1]=1;save();if(G.role===0&&G.again[0])deal();else render();},
 away(){lost();},
 bye(){if(!me.on){if(G.role===1)lobby('That game has just closed.');else openGame(G.cfg);return;}gone=true;linked=false;clearInterval(beatT);forget();if(!G.over)endNow(0,'left');else render();}};

// ---------- checks on what arrives ----------
const ints=(a,n)=>Array.isArray(a)&&(n===undefined||a.length===n)&&a.every(v=>Number.isInteger(v)&&Math.abs(v)<1e5);
const okStart=s=>!!s&&Number.isInteger(s.g)&&(s.f===0||s.f===1)&&okCfg(s.cfg)&&Number.isInteger(s.n)&&Array.isArray(s.bz)&&s.bz.every(k=>typeof k==='string')&&ints(s.dk)&&(s.own===null||ints(s.own,s.n));
const okStep=s=>!!s&&G.st&&['pick','cap','place','act','note','end','over'].includes(s.k)&&(s.a===0||s.a===1)&&ints(s.b,G.st.n)&&ints(s.ls,2)&&ints(s.cp,2)&&ints(s.nc,2)&&Number.isInteger(s.tn)&&(s.m===undefined||(typeof s.m==='string'&&s.m.length<5000))&&(!s.hl||(ints(s.hl,2)&&s.hl.every(i=>i>=0&&i<G.st.n)))&&(!s.x||(Array.isArray(s.x.h)&&s.x.h.length===2&&s.x.h.every(h=>ints(h))&&ints(s.x.d)&&ints(s.x.u)&&Number.isInteger(s.x.k)));
const okPlace=p=>Array.isArray(p)&&p.every(x=>ints(x,2)&&x[1]>0&&S.o[x[0]]===SEER)&&p.reduce((a,x)=>a+x[1],0)===START_N()-count(SEER)[0];

// ---------- steps ----------
// b: every territory from the mover's side: 0 empty or blizzard, troops+1 theirs, minus that the other player's. Pairs are [mover, other]. x: the cards, when they changed
const card=c=>c.t*4+c.s,uncard=v=>{const s=((v%4)+4)%4;return{t:(v-s)/4,s};},turn2=(a,same)=>same?[a[0],a[1]]:[a[1],a[0]];
function pack(k,text,p){const own=p===HUMAN,s={k,a:own?G.role:1-G.role,b:Array.from(S.o,(o,i)=>o<0?0:(o===p?1:-1)*(S.t[i]+1)),ls:turn2(S.lost,own),cp:turn2(CAPOF,own),nc:turn2(noCardStreak,own),ct:capTurn?1:0,tn:turnNo};
 if(text)s.m=text;if(hl)s.hl=[hl[0],hl[1]];if(k==='end'||/^(You trade in|Your cards are traded|You earn a card)/.test(text||''))s.x={h:turn2(hands,own).map(h=>h.map(card)),d:deck.map(card),u:discard.map(card),k:S.k};return s;}
function load(s,own){s.b.forEach((v,i)=>{S.o[i]=v===0?-1:(v>0)===own?HUMAN:SEER;S.t[i]=v?Math.abs(v)-1:0;});S.lost=turn2(s.ls,own);CAPOF=turn2(s.cp,own);noCardStreak=turn2(s.nc,own);capTurn=own&&!!s.ct;
 if(s.x){hands=turn2(s.x.h,own).map(h=>h.map(uncard));deck=s.x.d.map(uncard);discard=s.x.u.map(uncard);S.k=s.x.k;S.c[0]=hands[0].length;S.c[1]=hands[1].length;}free=new Set(ctx.live.filter(i=>S.o[i]<0));}
// the mover's log line, told from the other side; written like a bot's lines, so the log tools read both the same way
function third(t,n,cards){let m;
 if((m=/^You attack (.*): you take it with (\d+) left\.$/.exec(t)))return n+' attacks '+m[1]+': takes it with '+m[2]+' left.';
 if((m=/^You attack (.*): the attack fails, and (.*)$/.exec(t)))return n+' attacks '+m[1]+': fails, and '+m[2];
 if((m=/^You roll (.*?): (.*)$/.exec(t)))return n+' rolls '+m[1]+': '+m[2].replace(/(you|they) lose/g,(_,w)=>(w==='you'?'they':'you')+' lose').replace(', and take it with',', and they take it with');
 if((m=/^You move (\d+) of \d+ into (.*)$/.exec(t)))return n+' moves '+m[1]+' into '+m[2];
 if((m=/^You place (.*)$/.exec(t)))return n+' placed '+m[1].replace(/, (?=\d)/g,' and ');
 if((m=/^You make (.*) your capital\.$/.exec(t)))return n+' makes '+m[1]+' their capital.';
 if(/^You earn a card/.test(t))return n+' earns a card and now has '+cards+'.';
 if(/^You are given /.test(t))return t.replace('You are',n+' is');
 if(/^Your /.test(t))return t.replace('Your',n+'’s');
 if((m=/^You (pick|deploy|trade) (.*)$/.exec(t)))return n+' '+m[1]+'s '+m[2];
 if((m=/^You fortify (.*)$/.exec(t)))return n+' fortifies '+m[1];
 return n+': '+t;}
function commit(s){G.steps.push(s);save();send({t:'s',g:G.g,n:G.steps.length-1,d:s});}
// every log line of mine passes here. During the deployment nothing goes out until Start attacking, so it can all still be undone
function said(p,text){if(me.quiet||!G||G.over||phase==='place')return;let k;if(p===HUMAN)k=phase==='draft'?'pick':phase==='capital'?'cap':'act';else if(text==='Time is up.')k='note';else return;
 const s=pack(k,text,HUMAN);if(phase==='deploy')buf.push(s);else{flush();commit(s);}}
function flush(){const b=buf;buf=[];if(G&&!G.over)b.forEach(commit);}
function turnDone(){flush();if(G&&!me.quiet)commit(pack('end','',HUMAN));}
// called when a game is over on this screen, however it ended
function over(w,how){if(!G)return;if(!G.over){flush();const s=pack('over','',HUMAN);s.w=w===HUMAN?0:1;s.how=how;G.over={w:s.w,how};commit(s);}if(G.counted!==G.g){G.counted=G.g;G.score[G.over.w]++;}buf=[];if(!me.quiet)save();}
function pump(){if(qT||loading||!queue.length||!G)return;const s=queue.shift();const q=queue.length;let d=s.k==='note'||/^You earn/.test(s.m||'')?600:s.k==='act'?900:0;d=Math.min(d,q>6?120:q>3?300:q>1?600:900);
 try{apply(s);}catch(e){console.error(e);}if(d)qT=setTimeout(()=>{qT=null;pump();},d);else pump();}
function apply(s){const own=s.a===G.role;if(s.k!=='act'&&s.k!=='note')stopTurnTimer();load(s,own);hl=s.hl||null;
 if(s.k==='note'){say(-1,own?s.m:me.opp+' ran out of time.');if(!own)line=me.opp+' ran out of time.';}
 else if(s.m){const t=own?s.m:third(s.m,me.opp,hands[SEER].length);say(own?HUMAN:SEER,t);if(!own)line=bareMsg(t,me.opp);}
 if(s.k==='pick'){picker=own?SEER:HUMAN;draftStep();}
 else if(s.k==='cap'){capPicker=own?SEER:HUMAN;capStep();}
 else if(s.k==='place'){if(s.a!==G.st.f){G.mine=G.theirs=null;G.rdy=false;hist=[];sel=-1;adjust=null;pool=0;afterPlace();}}
 else if(s.k==='end'){if(noCardStreak[own?HUMAN:SEER])(TURN_TELEM[s.tn+1]=TURN_TELEM[s.tn+1]||{}).nc=1;turnNo=s.tn+1;beginTurn(own?SEER:HUMAN);}
 else if(s.k==='over'){const w=own?s.w:1-s.w;G.over={w:w?1:0,how:String(s.how)};finish(w?SEER:HUMAN,G.over.how);}
 else{if(own){phase='attack';sel=-1;adjust=null;pool=0;}render();}}
function endNow(w,how){clearTimeout(qT);qT=null;queue=[];buf=[];clearTimeout(timer);G.over={w,how};pre=['draft','place','capital'].includes(phase);say(-1,how==='left'?me.opp+' has left the game.':w?'You resign.':me.opp+' resigns.');finish(w?SEER:HUMAN,how);}
let pre=false;

// ---------- a game ----------
// the board and everything around it, empty and ready; the same steps as the page's own newGame
async function prepare(c,bz,f){await ensureMap(c.map);if(!G)return;clearTimeout(timer);stopTurnTimer();setPause(false,true);stopReplayTimer();togglePanel('logPanel','logBtn',false);togglePanel('diaryPanel',null,false);togglePanel('menu','menuBtn',false);
 RPPLAY=false;REPLAY=[];EVAL=null;EVKEY='';NN_R=NN_H=null;capUndo=null;BOT=REDK='online';BLUE='you';NNW=null;C1_INTENT[0]=C1_INTENT[1]=-1;C1G=null;zHbReset();NN_TOK++;NN_BUSY=false;GAME=null;TURN_EVALS={};TURN_TELEM={};
 frames=null;fi=0;if(MAP!==c.map)setMap(c.map);turnMs=c.timer==='off'?0:+c.timer*1000;turnStartMs=turnPausedMs=pauseAtMs=0;pendCap=fortMv=null;noCardStreak=[0,0];
 first=f===G.role?HUMAN:SEER;ctx=MAP==='sw'?makeCtx(bz):bigCtx(BIG[MAP],bz);liveSet=new Set(ctx.live);S={o:new Int8Array(NT).fill(-1),t:new Int16Array(NT),c:Int8Array.from([0,0]),k:0,cap:0,mv:-1,lost:[0,0]};
 free=new Set(ctx.live);hands=[[],[]];discard=[];pickCards=[];cardsOpen=false;hist=[];log=[];turnNo=0;CAPS=c.mode==='caps';CAPSET=null;CAPOF=[-1,-1];winHow='elimination';winner=-1;
 sel=tgt=-1;adjust=null;hl=null;pool=0;baseT=fortBase=null;fortified=capTurn=timedOut=false;pre=false;line='';}
function opening(st){G.g=st.g;G.st=st;G.cfg=st.cfg;G.steps=[];G.mine=G.theirs=null;G.rdy=false;G.again=[0,0];G.over=null;clearTimeout(qT);qT=null;queue=[];buf=[];}
// the player who opened the game deals: who moves first, blizzards, the order of the cards, and the territories unless they are picked by hand
async function deal(){if(dealing)return;dealing=true;const g=G,c=g.cfg;try{
  const f=c.first==='host'?0:c.first==='guest'?1:c.first==='alt'&&g.st?1-g.st.f:Math.random()<0.5?0:1;await ensureMap(c.map);if(G!==g)return;
  const P=getBlizzPairs(c.map),bz=c.blizz==='on'?P[(Math.random()*P.length)|0]:[];await prepare(c,bz,f);if(G!==g)return;buildDeck();let own=null;
  if(c.deal!=='draft'){if(c.deal==='deal'){const a=shuffle([...free]),n=Math.ceil(a.length/2);a.forEach((t,i)=>{S.o[t]=i<n?first:1-first;});}else{let p=first;while(free.size){const i=seerPick(p);S.o[i]=p;free.delete(i);p=1-p;}}own=Array.from(S.o,o=>o<0?0:o===HUMAN?1:-1);}
  const st={g:g.g+1,cfg:c,f,bz,n:NT,dk:deck.map(card),own};opening(st);save();send({t:'start',st,sc:G.score});await begin(st);
 }catch(e){console.error(e);}finally{dealing=false;}}
async function begin(st){const g=G;loading=true;try{await prepare(st.cfg,st.bz,st.f);}catch(e){console.error(e);if(G===g){leave();lobby('The map could not be loaded. Check your connection.');}return;}
 if(G!==g||G.st!==st)return;if(NT!==st.n){leave();lobby('One of you has an older version of the page. Both of you should reload it.');return;}
 deck=st.dk.map(uncard);me.on=true;view='';phase='draft';say(-1,(first===HUMAN?'You move':me.opp+' moves')+' first.'+(st.bz.length?' Blizzards on '+st.bz.map(k=>NAME(KEYS.indexOf(k))).join(' and ')+'.':''));
 if(st.own){st.own.forEach((v,i)=>{if(v)S.o[i]=(v>0)===(G.role===0)?HUMAN:SEER;});free.clear();if(st.cfg.deal==='meta')say(-1,'Territories picked for both players by Seer’s draft rules.');startPlace();}else{picker=first;draftStep();}
 loading=false;pump();}
// the opening placement: say when it is ready, send it when both are, then show both
function locked(){return phase==='place'&&!!G&&!!G.mine;}
function put(p){for(const[i,n]of p)S.t[i]+=n;}
function place(){stopTurnTimer();G.mine=ctx.live.filter(i=>S.o[i]===HUMAN&&S.t[i]>1).map(i=>[i,S.t[i]-1]);hist=[];sel=-1;adjust=null;pool=0;hl=null;save();send({t:'rdy',g:G.g});if(G.rdy)send({t:'pl',g:G.g,p:G.mine});render();if(G.theirs)reveal();}
function reveal(){if(!G.mine||!G.theirs||phase!=='place')return;for(const i of ctx.live)S.t[i]=1;const two=[first,1-first].map(p=>{const L=(p===HUMAN?G.mine:G.theirs).slice().sort((a,b)=>b[1]-a[1]||a[0]-b[0]);put(L);return pack('place','You place '+L.map(([i,n])=>n+' on '+NAME(i)).join(', ')+'.',p);});G.steps.push(...two);save();two.forEach(apply);}
function theirTurn(){const n=income(S,SEER,ctx)+(turnNo===1?3:0);line=n+' troops to deploy.';}
// undo: only what the other player hasn't seen
function keep(label){if(/^(your (pick|blitz|roll)|starting)/.test(label)){hist=[];return false;}if(label==='ending your attacks'){settleCapture();adjust=null;}return true;}
function mark(){return{b:buf.length,l:log.length,r:REPLAY.length};}
function back(m){buf.length=Math.min(buf.length,m.b);log.length=m.l;REPLAY.length=m.r;}
function resign(){if(!G||G.over)return;send({t:'res',g:G.g});endNow(1,'resigned');}
function rematch(){if(!G||gone||G.again[0])return;G.again[0]=1;save();send({t:'again',g:G.g});if(G.role===0&&G.again[1])deal();else render();}
function leave(){if(G)send({t:'bye'});forget();closeAll();G=null;me.on=false;me.quiet=false;awake(false);quitGame();homeMap();}
// a reloaded page, or Rejoin in the lobby: play every step again at once, then find the other player
async function resume(key){let s=null;await alone;if(!key)key=KEY;try{s=JSON.parse(localStorage.getItem(key)||'null');}catch(e){}if(!s||s.v!==V||!okStart(s.st)||Date.now()-s.at>3*HOURS){forget(key);return false;}
 closeAll();const g=G=fresh(s.role,s.key,s.cfg,s.opp);for(const k of Object.keys(g))if(has(s,k))g[k]=s[k];me.opp=clean(g.opp)||'Opponent';if(key!==KEY)forget(key);me.quiet=true;
 try{await begin(g.st);if(G!==g)return true;for(const x of g.steps)apply(x);if(g.over&&phase!=='over')endNow(g.over.w,g.over.how);if(locked())put(g.mine);}catch(e){console.error(e);me.quiet=false;leave();return false;}
 me.quiet=false;stopTurnTimer();if(locked())pool=0;else if(phase!=='over')startTurnTimer(myMove()?HUMAN:SEER);lostAt=Date.now();told=false;save();render();awake(true);
 const on=async()=>{try{await lib();}catch(e){if(G===g)setTimeout(on,4000);return;}if(G!==g)return;startBeat();beat();};on();return true;}
const myMove=()=>phase==='draft'?picker===HUMAN:phase==='capital'?capPicker===HUMAN&&CAPOF[HUMAN]<0:phase==='place'?!locked():['deploy','attack','fortify'].includes(phase);

// ---------- what the page shows ----------
// the words and buttons under the map, where they differ from a game against a bot
function game(bar,ph,m){const o=me.opp,dropped=!linked&&!gone&&lostAt&&Date.now()-lostAt>20000;
 if(phase==='draft')m=picker===SEER?o+' is picking. '+free.size+' left.':(line?o+' '+line.charAt(0).toLowerCase()+line.slice(1)+' ':'')+m;
 else if(phase==='place'){if(locked()){bar.replaceChildren();m='Waiting for '+o+' to place…';}else if(G.rdy)m=(m?m+' ':'')+o+' is ready.';}
 else if(phase==='capital'&&capPicker===SEER)m=(CAPOF[HUMAN]>=0?'You chose '+NAME(CAPOF[HUMAN])+'. ':'')+o+' is choosing a capital.';
 else if(phase==='seer'){bar.replaceChildren();m=line;}
 else if(phase==='over'){const w=winner===HUMAN,s=G.score,b=document.createElement('div');b.className='stack';
  if(winHow==='resigned'||winHow==='left')m=w?o+(winHow==='left'?' left':' resigned')+', so you win'+(pre?'.':' after '+(turnNo+1)+(turnNo?' turns.':' turn.')):'You resigned.';if(s[0]+s[1]>1)m+=' That makes it '+s[0]+' to '+s[1]+'.';
  if(gone&&winHow!=='left')m+=' '+o+' has left.';else if(!gone&&G.again[1]&&!G.again[0])m+=' '+o+' wants a rematch.';
  b.append(btn('Watch replay',startReplay),btn('Leave',leave),btn(G.again[0]&&!gone?'Waiting for '+o+'…':'Rematch',rematch,'primary',gone||!!G.again[0]));bar.replaceChildren(b);return[ph,m];}
 if(dropped&&!myMove()&&phase!=='replay'){m='The connection to '+o+' has dropped. The game carries on when they’re back.';bar.replaceChildren(btn('Leave game',leave));}
 return[ph,m];}
const TITLE=document.title;let armT=null;
function menu(){const P=$('net');if(P)P.hidden=phase!=='net';let M=$('netMenu'),C=$('netChip');
 if(me.on&&!M){M=document.createElement('div');M.id='netMenu';M.className='grid2';const two=(id,text,ask,fn)=>{const b=btn(text,()=>{if(b.dataset.arm){off();togglePanel('menu','menuBtn',false);fn();return;}off();b.dataset.arm=1;b.textContent=ask;clearTimeout(armT);armT=setTimeout(off,3000);}),off=()=>{for(const x of M.children){delete x.dataset.arm;x.textContent=x.dataset.t;}};b.id=id;b.dataset.t=text;return b;};
  M.append(two('netResign','Resign','Tap again to resign',resign),two('netLeave','Leave game','Tap again to leave',leave));$('inGame').before(M);}
 if(me.on&&!C){C=document.createElement('div');C.id='netChip';C.className='round netchip';C.setAttribute('role','status');$('odds').before(C);}
 if(M){M.hidden=!me.on;$('netResign').hidden=phase==='over'||phase==='replay';}
 if(C){C.hidden=!me.on||linked||gone||phase==='replay';C.textContent='Reconnecting to '+me.opp+'…';}
 if(me.on){$('inGame').hidden=$('postGame').hidden=$('pauseBtn').hidden=true;}
 document.title=me.on&&myMove()?'Your move · '+TITLE:TITLE;}
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;wake();if(G)awake(true);if(linked)miss=Math.max(miss,2);else if(G&&G.role===1)dial();});
addEventListener('pagehide',()=>{if(slot)for(const c of watchers)post(c,{t:'bye'});if(G){send({t:'away'});save(true);}});
addEventListener('pageshow',e=>{if(e.persisted&&G)save();});
return me;})();
