const E=(function(){const module={};
const TERR={Canada:['Canada','North America'],Greenland:['Greenland','North America'],USA:['USA','North America'],CentralAmerica:['Central America','North America'],Guianas:['The Guianas','South America'],Brazil:['Brazil','South America'],Andean:['Andean States','South America'],Scandinavia:['Scandinavia','Europe'],BritishIsles:['British Isles','Europe'],Europe:['Mainland Europe','Europe'],NAfrica:['North Africa','Africa'],CAfrica:['Central Africa','Africa'],SAfrica:['South Africa','Africa'],Russia:['Russia','Asia'],China:['China','Asia'],MiddleEast:['Middle East','Asia'],SEAsia:['South East Asia','Asia'],WAus:['Western Australia','Australia'],EAus:['Eastern Australia','Australia']};
const LAND=['Canada-USA','USA-CentralAmerica','CentralAmerica-Guianas','Guianas-Brazil','Guianas-Andean','Brazil-Andean','Europe-China','Europe-Russia','Europe-MiddleEast','Russia-China','China-MiddleEast','China-SEAsia','MiddleEast-SEAsia','MiddleEast-NAfrica','NAfrica-CAfrica','CAfrica-SAfrica','WAus-EAus','Scandinavia-Russia'];
const SEA=['Canada-Greenland','Greenland-Scandinavia','Scandinavia-BritishIsles','Scandinavia-Europe','BritishIsles-Europe','Europe-NAfrica','Brazil-NAfrica','MiddleEast-CAfrica','SAfrica-WAus','SEAsia-WAus','SEAsia-EAus'];
const WRAP=['Canada-Russia','Andean-EAus'];
const KEYS=Object.keys(TERR);
function buildAdj(owner){const adj={};KEYS.forEach(k=>{if(owner[k]!=='X')adj[k]=[];});LAND.concat(SEA,WRAP).forEach(p=>{const[a,b]=p.split('-');if(adj[a]&&adj[b]){adj[a].push(b);adj[b].push(a);}});return adj;}
function bfs(adj,from,to,owner,opp){const dist={[from]:0},q=[from];while(q.length){const v=q.shift();for(const w of adj[v]){if(owner[w]!==opp||w in dist)continue;dist[w]=dist[v]+1;if(w===to)return dist[w];q.push(w);}}return null;}
const RP={};(function(){for(let r=1;r<=3;r++)for(let s=1;s<=2;s++){const out={};const tot=Math.pow(6,r+s);const rec=(arr,n)=>{if(arr.length===n){return [arr.slice()];}let res=[];for(let f=1;f<=6;f++){arr.push(f);res=res.concat(rec(arr,n));arr.pop();}return res;};const As=rec([],r),Ds=rec([],s);for(const a of As){const A=a.slice().sort((x,y)=>y-x);for(const d of Ds){const D=d.slice().sort((x,y)=>y-x);let al=0;const c=Math.min(r,s);for(let i=0;i<c;i++)if(A[i]<=D[i])al++;const key=al+','+(c-al);out[key]=(out[key]||0)+1;}}RP[r+','+s]=Object.entries(out).map(([k,v])=>{const[i,j]=k.split(',').map(Number);return[i,j,v/tot];});}})();
const BC={};
function battle(A,D){const key=A+','+D;if(BC[key])return BC[key];const P=[];for(let a=0;a<=A;a++)P.push(new Float64Array(D+1));P[A][D]=1;for(let a=A;a>=1;a--)for(let d=D;d>=1;d--){const p=P[a][d];if(!p)continue;const r=Math.min(3,a),s=Math.min(2,d);for(const[i,j,q]of RP[r+','+s])P[a-i][d-j]+=p*q;P[a][d]=0;}const w=new Float64Array(A+1),l=new Float64Array(D+1);for(let a=1;a<=A;a++)w[a]=P[a][0];for(let d=1;d<=D;d++)l[d]=P[0][d];return BC[key]={w,l};}
function chain(T0,k,D){const out=new Map(),add=(m,c,p)=>{const key=m+'|'+c;out.set(key,(out.get(key)||0)+p);};let cur=new Map([[T0,1]]);for(let i=1;i<k;i++){const j=i-1,next=new Map();for(const[T,p]of cur){const att=T-1,LB0=T0-j-T;if(att<1){add(j-LB0,j,p);continue;}const bd=battle(att,1);for(let a=1;a<=att;a++)if(bd.w[a]>0)next.set(a,(next.get(a)||0)+p*bd.w[a]);if(bd.l[1]>0)add(j-(LB0+att),j,p*bd.l[1]);}cur=next;}const j=k-1;for(const[T,p]of cur){const att=T-1,LB0=T0-j-T;if(att<1){add(j-LB0,j,p);continue;}const bd=battle(att,D);for(let a=1;a<=att;a++)if(bd.w[a]>0)add(j+D-(LB0+att-a),k,p*bd.w[a]);for(let d=1;d<=D;d++)if(bd.l[d]>0)add(j+(D-d)-(LB0+att),j,p*bd.l[d]);}return[...out].map(([key,p])=>{const[m,c]=key.split('|').map(Number);return[m,c,p];});}
const BONUS={'North America':3,'South America':2,'Europe':3,'Africa':2,'Asia':5,'Australia':1};
function contBonus(owner,player){let b=0;const cont={};KEYS.forEach(k=>{if(owner[k]!=='X')(cont[TERR[k][1]]=cont[TERR[k][1]]||[]).push(k);});for(const c in cont)if(cont[c].every(t=>owner[t]===player))b+=BONUS[c];return b;}
function reinforce(count,cont,extra){return Math.max(3,Math.floor(count/3))+cont+extra;}
function allShortest(adj,from,to,owner,opp){const dist={[from]:0},pred={[from]:[]},q=[from];while(q.length){const v=q.shift();for(const w of adj[v]){if(owner[w]!==opp)continue;if(dist[w]===undefined){dist[w]=dist[v]+1;pred[w]=[v];q.push(w);}else if(dist[w]===dist[v]+1)pred[w].push(v);}}if(dist[to]===undefined)return[];const out=[];(function back(v,tail){if(v===from){out.push([from,...tail]);return;}for(const u of pred[v])back(u,[v,...tail]);})(to,[]);return out;}
function pairWin(bs,rs,ctx){const{owner,adj,nB,nR,pb,pr,second,reinB,reinR0}=ctx;const baseB=nB+pb+reinB;const paths=allShortest(adj,bs,rs,owner,'R');if(paths.length){const k=paths[0].length-1;const dist=chain(pb+1+reinB,k,pr+1);let w=0;const wt=1/paths.length;for(const P of paths){const rc={};for(const[m,c,p]of dist){if(rc[c]===undefined){const o2=Object.assign({},owner);P.slice(1,1+c).forEach(t=>o2[t]='B');rc[c]=reinforce(nR-c,contBonus(o2,'R'),second);}w+=wt*p*(baseB-(nR+pr+rc[c])+m);}}return{w,kB:k,kR:null};}const kR=bfs(adj,rs,bs,owner,'B');const base=baseB-(nR+pr+reinR0);if(!kR)return{w:base,kB:null,kR:null};const dist=chain(pr+1+reinR0,kR,pb+1+reinB);let w=0;for(const[m,c,p]of dist)w+=p*(base-m);return{w,kB:null,kR};}
function solveGame(A){const m=A.length,n=A[0].length;let mn=Infinity;A.forEach(r=>r.forEach(v=>{if(v<mn)mn=v;}));const shift=1-mn;const W=n+m+1;const T=[];for(let i=0;i<m;i++){const row=new Float64Array(W);for(let j=0;j<n;j++)row[j]=A[i][j]+shift;row[n+i]=1;row[W-1]=1;T.push(row);}const z=new Float64Array(W);for(let j=0;j<n;j++)z[j]=-1;const basis=[];for(let i=0;i<m;i++)basis.push(n+i);const eps=1e-12;for(let it=0;it<10000;it++){let e=-1;for(let j=0;j<W-1;j++)if(z[j]<-eps){e=j;break;}if(e<0)break;let r=-1,best=Infinity;for(let i=0;i<m;i++){if(T[i][e]>eps){const ratio=T[i][W-1]/T[i][e];if(ratio<best-1e-15||(Math.abs(ratio-best)<=1e-15&&basis[i]<basis[r])){best=ratio;r=i;}}}if(r<0)throw new Error('unbounded');const pv=T[r][e];for(let j=0;j<W;j++)T[r][j]/=pv;for(let i=0;i<m;i++)if(i!==r&&T[i][e]!==0){const f=T[i][e];for(let j=0;j<W;j++)T[i][j]-=f*T[r][j];}const f=z[e];for(let j=0;j<W;j++)z[j]-=f*T[r][j];basis[r]=e;}const y=new Array(n).fill(0);basis.forEach((b,i)=>{if(b<n)y[b]=T[i][W-1];});const sum=z[W-1];const v=1/sum;const q=y.map(t=>t*v);const p=[];for(let i=0;i<m;i++)p.push(z[n+i]*v);return{value:v-shift,p,q};}
function betweenness(adj){const V=Object.keys(adj),CB={};V.forEach(v=>CB[v]=0);for(const s of V){const S=[],P={},sig={},d={};V.forEach(v=>{P[v]=[];sig[v]=0;d[v]=-1;});sig[s]=1;d[s]=0;const Q=[s];while(Q.length){const v=Q.shift();S.push(v);for(const w of adj[v]){if(d[w]<0){d[w]=d[v]+1;Q.push(w);}if(d[w]===d[v]+1){sig[w]+=sig[v];P[w].push(v);}}}const del={};V.forEach(v=>del[v]=0);while(S.length){const w=S.pop();for(const v of P[w])del[v]+=sig[v]/sig[w]*(1+del[w]);if(w!==s)CB[w]+=del[w];}}V.forEach(v=>CB[v]/=2);return CB;}
function draft(blizz){const owner={};KEYS.forEach(k=>{if(blizz.includes(k))owner[k]='X';});const adj=buildAdj(owner);const bc=betweenness(adj);const cont={};KEYS.forEach(k=>{if(owner[k]!=='X'){(cont[TERR[k][1]]=cont[TERR[k][1]]||[]).push(k);}});const free=()=>KEYS.filter(k=>!owner[k]);let turn=0;while(free().length){const me=turn%2?'R':'B',opp=me==='B'?'R':'B';const c=[];for(const nm in cont){const ts=cont[nm];const f=ts.filter(t=>!owner[t]);if(f.length===1&&ts.length>1&&ts.every(t=>t===f[0]||owner[t]===opp))c.push(f[0]);}const pool=c.length?c:free();pool.sort((a,b)=>bc[a]-bc[b]||a.localeCompare(b));owner[pool[0]]=me;turn++;}return owner;}
function solveAll(owner,settings){const adj=buildAdj(owner);const B=KEYS.filter(k=>owner[k]==='B'),R=KEYS.filter(k=>owner[k]==='R');const nB=B.length,nR=R.length;const pb=settings.start-nB,pr=settings.start-nR;const reinB=reinforce(nB,contBonus(owner,'B'),0),reinR0=reinforce(nR,contBonus(owner,'R'),settings.second);const ctx={owner,adj,nB,nR,pb,pr,second:settings.second,reinB,reinR0};const M=B.map(b=>R.map(r=>pairWin(b,r,ctx)));const A=M.map(row=>row.map(c=>c.w));const sol=solveGame(A);return{B,R,M,A,pb,pr,reinB,reinR0,...sol};}
if(typeof module!=='undefined')module.exports={TERR,KEYS,BC,buildAdj,bfs,battle,chain,pairWin,solveGame,draft,solveAll,betweenness,contBonus,reinforce,allShortest};

return module.exports;})();
let KEYS=E.KEYS,NT=KEYS.length,IDX={};KEYS.forEach((k,i)=>IDX[k]=i);
// ================= Modified betweenness (MODBET) for the territory draft, on every map =================
// MODBET=false: the draft uses plain betweenness (every territory reached counts 1). MODBET=true: reaching a bonus border counts
// (bonus / number of that bonus's borders) + 1. Only the draft uses betweenness, so nothing else changes. All maps share draftBC.
const MODBET=true;
// ================= Seer 7 switches (all need SEER5). Each is independent; SEER7 in sim/duel.js turns all six on together. =================
// BONUS_VALUE: the end-of-look-ahead score counts both sides' bonuses as BV.T extra turns of income, each scaled by its chance to survive
// MULTI_BREAK: attack plans that break 3+ of the opponent's bonuses in one go, and plans that break one of theirs and complete one of Seer's
// SRC_WIDE:    on the big maps, attack plans start from Seer's 3 biggest front stacks instead of 2
// BONUS_GUARD: fortify troops that can't reach the enemy (dead ends, interior) onto the entrances of bonuses Seer holds
// SPLIT_HALF:  where an attack plan splits, Seer may also split the troops in half
// OPEN_THREE:  Seer may open on three stacks (split as evenly as possible), as well as one or two
const BONUS_VALUE=false;
const MULTI_BREAK=false;
const SRC_WIDE=false;
const BONUS_GUARD=false;
const SPLIT_HALF=false;
const OPEN_THREE=false;
// BV.H: how many future turns a held bonus can pay (BONUS_VALUE). A bonus that survives each turn with chance s is worth
// s + s^2 + ... + s^H turns of its bonus, so a safe bonus counts H turns and an exposed one little. (Was a flat 2 x s.)
const BV={H:5,T:2},MB={N:4,E:3};
// BV_HORIZON (Seer 7.1): value a bonus as s + s^2 + ... + s^BV.H turns; off = Seer 7's flat BV.T x s turns
const BV_HORIZON=true;
// FORTRESS (needs SEER5): attack plans that take a bonus, or two neighbouring bonuses together, plus the bottleneck territories that seal it
// off from the rest of the map (which may lie outside the bonuses), leaving a hold-for-sure guard on each bottleneck; and fortify moves onto
// the bottlenecks of a sealed area Seer already holds. FZ.N: such plans tried per starting stack; FZ.REQ: most territories a plan may need to take;
// FZ.CUT: most bottlenecks a sealed area may have.
const FORTRESS=false;
// INCOME_RACE (needs SEER5; replaces BONUS_VALUE when on): the end-of-look-ahead score counts both sides' income. Whoever moves next collects
// their whole income for certain; after that each side gets IR.T more turns of base income (territories / 3), and each held bonus pays again
// for up to IR.H more turns, each turn scaled by its chance to survive (bonusSurvive). Before this, only Seer's own next income counted.
const INCOME_RACE=false;
const IR={T:1,H:2};
// ================= Seer 8 (needs SEER5). SEER8 in sim/duel.js turns these on together with INCOME_RACE and OPEN_THREE. =================
// MULTI_FRONT: deploy options that run several attack plans in one turn, each from its own territory with the exact minimum deploy that makes
//   it certain (any border territory, even a 1-troop Entrance), chosen greedily by gain per troop (and by gain) with no shared territories,
//   up to MF.MAX plans; the rest of the deploy goes on the best single spot. Needs DEPLOY_THREE (it reuses its list of minimum deploys).
// OPEN_SPREAD: the opening model lets a side with several stacks attack from all of them in its first turn (each stack's best plan in turn),
//   for Seer and for the opponent's reply, so spreading over several blocks gets credit for clearing them in parallel.
const MULTI_FRONT=false;
const OPEN_SPREAD=false;
// OPP_SPREAD (with OPEN_BONUS): the opponent's possible openings also include two and three stacks (split as evenly as possible), built from
//   its OPB.OPP best single spots, so Seer's opening is chosen against those as well. Before, the opponent was assumed to open on one stack.
const OPP_SPREAD=false;
const MF={MAX:4};
// JOINT_BREAK (with INCOME_RACE): the other side's deploy can only go to one place, so it can only throw its whole income at one of q's bonuses
//   (the one where that gains it most: bonus x extra break chance). Every other bonus is at risk only from troops already next to it.
//   Without it, each bonus is judged as if the whole income could hit all of them at once, so newly taken blocks all look certain to fall.
const JOINT_BREAK=false;
// BONUS_OPT (needs SEER5): a bonus optimizer, like the elimination optimizer. It lists ways to take each bonus Seer doesn't hold (from each
//   nearby border territory, conquering the bonus with the fewest splits so the main stack finishes on the bonus's most threatened border
//   territory, or on the bottleneck in front of it), each with the exact minimum deploy that makes it certain (or, failing that, the minimum
//   for expected results). Then it picks the set that takes the most bonus troops with the turn's deploy (no shared territories, one plan
//   per start territory), and a second set that does so without opening the opponent's trapped stack: it never takes a territory next to an
//   opponent stack of 4+ that touches none of Seer's. The leftover deploy goes behind the most threatened bonus, so it ends on that border.
//   Both sets join the turn's deploy options, always judged in full.
const BONUS_OPT=false;
const BO2={SRC:3,B:2,ITEMS:40,DEPTH:4};
// HELD_BONUS (needs SEER5): at the end of the look-ahead (after the simulated replies), each bonus a side actually holds counts HB.K more turns (4)
//   of its bonus, for both sides. No guess about whether it could be broken: the look-ahead has already played that out. (Seer 7's
//   BONUS_VALUE instead discounted bonuses by whether the other side *could* break them, which made Seer passive.)
const HELD_BONUS=false;
const HB={K:4};
// LEARNED_LEAF (needs SEER5): Seer's end-of-look-ahead score comes from the evaluation learned from Seer 6 self-play (eval/: features in
//   evalFeatures, weights in LEARNED from eval/model.json): the chance that the side about to move wins, turned into Seer's 0-100 scale.
//   Only on the maps in LEARN.maps (all three; on Supermax it only tied Seer's own score at predicting); elsewhere the usual score. The game sets LEARN.map,
//   LEARN.first (the seat that moved first) and LEARN.turn (the turn about to be judged).
const LEARNED_LEAF=false;
// ================= Seer 9: moves the champion wins with that Seer couldn't make (from the battle diary's flags). All need SEER5. =================
// TRICKLE_FORT: fortify from a stack that can't reach the enemy (no enemy neighbour) onto a border territory of a bonus Seer holds (a bonus
//   territory next to territory outside the bonus), or onto a bottleneck of an area it holds (fortresses), even if that doesn't touch the enemy.
// SPLIT8: an 8-troop split as well as Seer's other sizes: at a split in a plan, 8 into the branch; and at a plan's first attack, either leave 8
//   behind on the starting territory (a guard) or send only 8 forward (a detachment, the stack stays back).
// PAIR_LOOSE: a two- or three-stack opening may put stacks next to the same group of the opponent's territories (that rule is dropped;
//   different bonuses and different groups of Seer's own territories still apply).
// SOFT_UNBLOCK: when Seer's biggest stack is stuck behind its own territories, moving it is one option among the others, not compulsory.
// NO_FORCED_ATTACK: Seer may end its attack phase without attacking at all (before, it always made at least one attack if it could).
const TRICKLE_FORT=false;
const SPLIT8=false;
const PAIR_LOOSE=false;
const SOFT_UNBLOCK=false;
const NO_FORCED_ATTACK=false;
// MIN_LAST: a plan's last capture may move in only the minimum (3), keeping the rest on the territory it attacked from, e.g. taking the last
//   territory of a bonus with 3 while the stack stays on the bonus border, and the fortify stays free for elsewhere. Seer weighs it against moving all.
const MIN_LAST=false;
// ANY_GAIN: Seer takes any option that scores higher, however small the gain (attacking on, fortifying, its model of the opponent's moves).
//   Before, an option had to beat the alternative (usually stopping or not fortifying) by C2.EPS = 0.25.
const ANY_GAIN=false;
// ================= Seer 10: three rules copied from the Move choices table (what the champion does when the move is available). All need SEER5. =================
// NO_STRIP: never fortify troops off an entrance of a bonus Seer holds while that entrance touches the enemy (the champion: 5% of the time,
//   Seer 9: 26%). An entrance is a bonus territory next to territory outside the bonus. Applies in Seer's look-ahead for both sides too.
// GUARD_ENTRANCE: when Seer holds a bonus with an entrance touching the enemy and a stack of 2+ can reach it (not from another such entrance),
//   its fortify goes onto one of those entrances: the best such move (champion 64%, Seer 9: 35%).
// BREAK_BONUS: when Seer touches a bonus the opponent holds and has an attack into it with at least BRK.P chance to win the battle, its turn
//   includes an attack into it: the best plan starting with one, taken before anything else (champion 80%, Seer 9: 46%).
const NO_STRIP=false;
const GUARD_ENTRANCE=false;
const BREAK_BONUS=false;
const BRK={P:0.6};
// entrances of bonuses p holds that touch the enemy
function heldThreatEnts(S,p,ctx){const out=new Set();for(const ct of ctx.conts){if(!ct.m.length||!ct.bonus)continue;let all=true;for(const i of ct.m)if(S.o[i]!==p){all=false;break;}if(!all)continue;
 for(const e of ct.m)if(ctx.adj[e].some(y=>!ct.m.includes(y))&&enemyNbr(S,e,p,ctx))out.add(e);}return out;}
// territories of bonuses the opponent of p holds
function enemyBonusTerr(S,p,ctx){const out=new Set();for(const ct of ctx.conts){if(!ct.m.length||!ct.bonus)continue;let all=true;for(const i of ct.m)if(S.o[i]!==1-p){all=false;break;}if(all)for(const i of ct.m)out.add(i);}return out;}
function breakDeploy(S,p,ctx,r){const EB=enemyBonusTerr(S,p,ctx);if(!EB.size)return null;let best=null;
 for(const w of EB)for(const f of ctx.adj[w]){if(S.o[f]!==p)continue;let x=0;while(x<=r&&!(S.t[f]+x>=2&&bbBattle(S.t[f]+x-1,S.t[w]).p>=BRK.P))x++;if(x>r)continue;
  if(x===0)return null;if(!best||x<best[1]||(x===best[1]&&S.t[f]>S.t[best[0]]))best=[f,x];}return best;}
// GUARD_ENTRANCE's fortify options: moves onto a threatened entrance from any connected stack of 2+ that isn't one itself (plus the partial ones already listed)
function guardMoves(S,p,ctx,moves){const E=heldThreatEnts(S,p,ctx);if(!E.size)return[];const out=moves.filter(m=>E.has(m[1])&&!E.has(m[0])),seen=new Set(out.map(m=>m[0]+','+m[1]));
 for(const e of E){const vis=new Uint8Array(NT);vis[e]=1;const q=[e];for(let qi=0;qi<q.length;qi++)for(const w of ctx.adj[q[qi]]){if(vis[w]||S.o[w]!==p)continue;vis[w]=1;q.push(w);if(S.t[w]>=2&&!E.has(w)&&!seen.has(w+','+e)){seen.add(w+','+e);out.push([w,e]);}}}return out;}
// The look-ahead assumes Seer's fortify will pull the extra troops back out of the captured territory, so "all in" and "minimum in" often score
// the same, though the real fortify is then needed elsewhere. MLB: the minimum-in version wins unless moving all in scores at least this much more.
const MLB=0.25;
const LEARN={map:'sw',first:0,turn:0,maps:['sw','mi','sm']};
let LEARNED={"sw":{"features":["seer6_leaf","troop_share","terr_share","income_share","bonus_me","bonus_op","cards_me","cards_op","next_trade","big_me","big_op","open_me","open_op","trapped_me","trapped_op","singles_me","singles_op","border_me","border_op","me_first","turn","plus3_pending","kill_me","kill_op","annih_me","annih_op","breaks_me","breaks_op"],"mean":[0.4935628515742166,0.45372472863568303,0.41294598800599913,0.39911673163418265,1.7451274362818592,4.512443778110945,1.3490254872563718,2.1049475262368817,5.656371814092953,0.251522314842577,0.23549867466266844,0.2451533823088466,0.24663808695652023,0.01373040179910045,0.018506326836581696,0.7716302248875548,0.811190239880066,0.8020070164917511,0.6544596131934023,0.5298350824587706,5.899250374812594,0.095952023988006,0.36549857271364283,0.40169716341829087,0.8425858200899521,1.2218653073463266,0.7703148425787106,0.34272863568215894],"sd":[0.12195065269635871,0.15529361822106108,0.17350243408540106,0.18080274593496615,2.7250494580790727,3.9212347588413,1.1304341463218686,1.2815456800598648,2.848193204019211,0.13115098874661324,0.12300331465596537,0.1527543453605191,0.15060996276102423,0.04286697256898139,0.04453527498031623,0.1762705977743859,0.11341620697087666,0.22425002998855897,0.25233623757633933,0.49910907410573674,4.847978237501235,0.2945254370688785,0.437216059636653,0.4556269079295376,0.5924556085018655,0.7848744230668646,0.7908891186668042,0.5976619035450689],"weights":[-0.31624667273874635,0.7002659137862731,0.2991320570953912,0.39891155880003226,0.5543521835861492,-0.06890777923182467,0.49505881962705456,-0.8113027452694327,0.33280195881555424,0.14457115086126063,0.27004335792492945,0.23426954265724725,-1.3602202954101812,0.1782952433867503,-0.4016319446085955,-0.1894554445626578,-0.2371658577823064,0.0234060166062183,-0.024475895496003878,0.13061637344173982,0.0003762180596144937,0.1897664910245943,0.09135171832658563,-0.028124028530823915,1.168007308288127,-0.10768721737544924,0.07054015564432256,0.006747034902017282],"bias":0.6148764246233746},"mi":{"features":["seer6_leaf","troop_share","terr_share","income_share","bonus_me","bonus_op","cards_me","cards_op","next_trade","big_me","big_op","open_me","open_op","trapped_me","trapped_op","singles_me","singles_op","border_me","border_op","me_first","turn","plus3_pending","kill_me","kill_op","annih_me","annih_op","breaks_me","breaks_op"],"mean":[0.5079334589041096,0.45944758561643856,0.4467860513698624,0.3970948116438355,2.633904109589041,6.576369863013698,1.2801369863013699,1.9643835616438357,5.021575342465753,0.09930464726027381,0.09156897260274044,0.08627781506849316,0.07940782534246525,0.010630116438356157,0.014147678082191778,0.930425818493153,0.9334877397260312,0.8399933869863032,0.7346200890410977,0.5318493150684932,4.7613013698630136,0.1095890410958904,0.6874060513698617,0.7488636301369865,0.6658090068493187,1.0174565993150706,0.9376712328767123,0.3900684931506849],"sd":[0.16918488151600314,0.18368802906002946,0.18753191057002944,0.25160407191759293,5.497123889753555,7.22768103360099,1.0858441487991355,1.2124208617601222,2.0565332540820465,0.0909109015944249,0.08194275534585377,0.09762681523554063,0.08949136089530707,0.032035057409120424,0.03620155703841957,0.07600561789267912,0.055657990053621154,0.19491154128518298,0.23619837349866862,0.4989845900723422,3.8702689658575986,0.3123768287942842,0.4179825984588794,0.39872611581431,0.738147459276445,0.8610610341585617,0.9908236791402478,0.7523278910040715],"weights":[2.4176980666701398,2.3039221451308536,0.1360660935012996,-0.10477322572747363,0.7063788239798668,0.18383381681981695,0.18122092011055807,-0.5779345020461489,0.4529811921582745,0.4347521938739544,-0.47008797003354946,0.33774762327304936,-0.623238667248141,-0.14306660036238159,-0.38000996745057986,-0.35241367701893667,0.03304260073376312,-0.7124953933583525,0.5024887942593107,-0.1839544958893956,0.3012009914239071,0.7589314575694559,0.22895946752625548,0.003451977046624054,0.8673804816851294,-0.8097982412380982,-0.2637071005131676,1.0866204734921807],"bias":1.3029828564149404},"sm":{"features":["seer6_leaf","troop_share","terr_share","income_share","bonus_me","bonus_op","cards_me","cards_op","next_trade","big_me","big_op","open_me","open_op","trapped_me","trapped_op","singles_me","singles_op","border_me","border_op","me_first","turn","plus3_pending","kill_me","kill_op","annih_me","annih_op","breaks_me","breaks_op"],"mean":[0.5147661200125669,0.46327961985548244,0.44493578385171284,0.4089638422871501,5.552309142318568,9.474709393653786,1.3735469682689287,2.0772855796418472,5.174049638705624,0.12396170279610381,0.11275618598806138,0.12881074458058395,0.11793103675777487,0.07874249450204196,0.10434185045554505,0.8071934055922119,0.8163459535029896,0.5820711467169325,0.4632489066918003,0.5381715362865221,5.167452089224002,0.10053408733898837,0.594912783537544,0.6367406691800197,0.7596200754005685,1.0432740653471606,0.33710336160854537,0.29186302230600064],"sd":[0.17075447445277453,0.18152735499923742,0.1817216705885369,0.24949203758513436,7.908823828717742,9.002595257226657,1.131733544251128,1.2544595595288393,2.6248035397755474,0.0882731509495642,0.0780162081980104,0.09382520450407296,0.08373262228398125,0.1061682203575268,0.1124578518061881,0.14223015548053994,0.10594527221409263,0.22543839509276725,0.20291632918013494,0.49854080456621097,4.253207399294669,0.30071079897786757,0.4463609431538704,0.44530890391505235,0.7367564656172582,0.8310298217571368,0.5067214240899985,0.5191462251651906],"weights":[1.713245106170901,1.3883243809861312,0.12123513383731373,1.3763751275544829,0.8831779382680292,0.15457763056019136,-0.2213623621405225,-0.2827365371436915,-0.12615542710353736,0.23168484438592468,-0.4651095171395315,0.01175120626685831,-0.26286773772654587,-0.22757065813544766,-0.40924245050582264,-0.20681613257046755,0.28916310306425197,-0.32576244341980864,-0.17572213640834614,0.34251939278863575,0.5730107179554309,0.3743786865450183,0.034553200581080995,-0.17044512835636186,0.8950692133914966,-1.118340705629025,0.0706585522661257,0.0700890861243498],"bias":1.0162227550255971}};// {sw:{features,mean,sd,weights,bias}, mi:..., sm:...}, filled from eval/model.json by eval/install_model.py
// Features describing a position, from the point of view of the side about to move ("me"). Used by features.js to build training data,
// and meant to be pasted into the engine later so Seer can use a trained model. Needs the engine's globals: income, enemyNbr, bbBattle,
// tradeVal. meta: {meFirst: true if "me" moves first in the game, turn: 0-based turn number}.
const FEATURES=['seer6_leaf','troop_share','terr_share','income_share','bonus_me','bonus_op','cards_me','cards_op','next_trade',
 'big_me','big_op','open_me','open_op','trapped_me','trapped_op','singles_me','singles_op','border_me','border_op',
 'me_first','turn','plus3_pending','kill_me','kill_op','annih_me','annih_op','breaks_me','breaks_op'];
function evalFeatures(S,me,ctx,meta){const op=1-me,L=ctx.live;
 const side=q=>{let n=0,tr=0,big=0,open=0,trapped=0,singles=0,border=0,bigI=-1;for(const i of L){if(S.o[i]!==q)continue;n++;tr+=S.t[i];if(S.t[i]>big){big=S.t[i];bigI=i;}
   const en=enemyNbr(S,i,q,ctx);if(en)border++;if(S.t[i]===1)singles++;else if(en)open+=S.t[i]-1;else trapped+=S.t[i];}
  let bonus=0;const held=[];for(const ct of ctx.conts){if(!ct.m.length||!ct.bonus)continue;if(ct.m.every(i=>S.o[i]===q)){bonus+=ct.bonus;held.push(ct);}}
  return{n,tr,big,bigI,open,trapped,singles,border,bonus,held,inc:income(S,q,ctx)};};
 const A=side(me),B=side(op),T=Math.max(1,A.tr+B.tr),tv=tradeVal(S.k);
 const cm=S.c?S.c[me]:0,co=S.c?S.c[op]:0;
 // Seer 6's own score at a leaf: its troops + its income + cards, against the opponent's troops + cards
 const m6=A.tr+A.inc+cm*tv/3,o6=B.tr+co*tv/3;
 // the best Balanced Blitz chance that a side's stack, with its whole income deployed, takes the other side's biggest stack
 const kill=(X,Y,q)=>{if(Y.bigI<0)return 0;let best=0;for(const f of ctx.adj[Y.bigI])if(S.o[f]===q){const a=S.t[f]-1+X.inc;if(a>=1){const p=bbBattle(a,S.t[Y.bigI]).p;if(p>best)best=p;}}return best;};
 // how many of the other side's bonuses a side can break next turn with better-than-even odds (its income on one territory next to the bonus)
 const breaks=(X,Y,q)=>{let n=0;for(const ct of Y.held){let ok=false;for(const b of ct.m){for(const f of ctx.adj[b])if(S.o[f]===q){const a=S.t[f]-1+X.inc;if(a>=1&&bbBattle(a,S.t[b]).p>=0.5){ok=true;break;}}if(ok)break;}if(ok)n++;}return n;};
 return[m6/Math.max(1,m6+o6),A.tr/T,A.n/Math.max(1,A.n+B.n),A.inc/Math.max(1,A.inc+B.inc),A.bonus,B.bonus,cm,co,tv,
  A.big/T,B.big/T,A.open/T,B.open/T,A.trapped/T,B.trapped/T,A.singles/Math.max(1,A.n),B.singles/Math.max(1,B.n),A.border/Math.max(1,A.n),B.border/Math.max(1,B.n),
  meta.meFirst?1:0,meta.turn,(!meta.meFirst&&meta.turn===1)?1:0,kill(A,B,me),kill(B,A,op),Math.min(3,(A.open+A.inc)/Math.max(1,B.tr)),Math.min(3,(B.open+B.inc)/Math.max(1,A.tr)),breaks(A,B,me),breaks(B,A,op)];}
function learnedP(S,stm,ctx){const M=LEARNED[LEARN.map],x=evalFeatures(S,stm,ctx,{meFirst:stm===LEARN.first,turn:LEARN.turn});let z=M.bias;for(let i=0;i<x.length;i++)z+=M.weights[i]*(x[i]-M.mean[i])/M.sd[i];return 1/(1+Math.exp(-z));}
// LITE (Seer 6 Lite, needs SEER5): in every imagined turn (optimiseTurn: Seer's own and its picture of the opponent's), each possible attack is
//   first scored cheaply (expected troops destroyed minus troops lost, plus the defenders if it's the opponent's biggest stack) and only the
//   best LT.N are played out, with the greedy rest of the turn's attacks but without the end-of-turn fortify. Changes Seer's moves a little;
//   the other speed changes give exactly the same moves as before.
const LITE=true;
const LT={N:4};
function liteCands(T,p,ctx,opts){if(opts.length<=LT.N)return opts;let eb=-1;for(const i of ctx.live)if(T.o[i]===1-p&&(eb<0||T.t[i]>T.t[eb]))eb=i;
 return opts.map(([f,w],k)=>{const a=T.t[f]-1,d=T.t[w],x=EX(a,d);const won=x.p>=0.5;let g=(won?d:d-x.d)-(won?a-x.a:a);if(w===eb)g+=d;return[g,k];}).sort((u,v)=>v[0]-u[0]||u[1]-v[1]).slice(0,LT.N).sort((u,v)=>u[1]-v[1]).map(([,k])=>opts[k]);}
const FZ={N:4,REQ:8,CUT:3};
// SMART_DICE (needs SEER5): for each real attack, Seer uses whichever dice give it the better chance to win: Balanced Blitz, or true random
// dice rolled to the end (a slow roll that never stops). Its planning still uses Balanced Blitz odds. LAST_DICE: 'bb' or 'true', for the log.
let SMART_DICE=true;// on for every Seer since 10 Dec 2026 (all bots slow-roll when true dice give the better chance)
let LAST_DICE='bb',LAST_SWITCH=null;// LAST_SWITCH: [attackers, defenders] when a slow roll turned into a blitz part-way
const BONUS={'North America':3,'South America':2,'Europe':3,'Africa':2,'Asia':5,'Australia':1};
function rngMk(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
// ---------- map / context ----------
function legalBlizzPairs(){const out=[];for(let i=0;i<NT;i++)for(let j=i+1;j<NT;j++){const o={};KEYS.forEach((k,x)=>o[k]=(x===i||x===j)?'X':'B');const cnt={};KEYS.forEach(k=>{if(o[k]!=='X')cnt[E.TERR[k][1]]=(cnt[E.TERR[k][1]]||0)+1;});if(Object.keys(BONUS).some(c=>(cnt[c]||0)<2))continue;const adj=E.buildAdj(o),live=KEYS.filter(k=>o[k]!=='X'),seen=new Set([live[0]]),q=[live[0]];while(q.length){const v=q.shift();for(const w of adj[v])if(!seen.has(w)){seen.add(w);q.push(w);}}if(seen.size===live.length)out.push([KEYS[i],KEYS[j]]);}return out;}
const PAIRS=legalBlizzPairs();
// betweenness for Seer's draft, the same on every map: shortest paths between all pairs of live territories (Brandes), counting how often
// each territory lies on them. With MODBET, reaching a bonus border counts (bonus / number of that bonus's borders) + 1 instead of 1,
// where a border is a bonus territory next to a live territory outside the bonus.
function draftBC(n,adj,live,conts,contOf){const TW=new Array(n).fill(1);if(MODBET)for(const ct of conts){const bd=ct.m.filter(i=>adj[i].some(j=>contOf(j)!==ct.name));for(const i of bd)TW[i]=1+ct.bonus/bd.length;}
 const bc=new Array(n).fill(0);for(const s of live){const S=[],P=new Array(n),sig=new Array(n).fill(0),d=new Array(n).fill(-1);for(let v=0;v<n;v++)P[v]=[];sig[s]=1;d[s]=0;const Q=[s];while(Q.length){const v=Q.shift();S.push(v);for(const w of adj[v]){if(d[w]<0){d[w]=d[v]+1;Q.push(w);}if(d[w]===d[v]+1){sig[w]+=sig[v];P[w].push(v);}}}const del=new Array(n).fill(0);while(S.length){const w=S.pop();for(const v of P[w])del[v]+=sig[v]/sig[w]*(TW[w]+del[w]);if(w!==s)bc[w]+=del[w];}}for(let v=0;v<n;v++)bc[v]/=2;return bc;}
function makeCtx(blizz){const o={};KEYS.forEach(k=>{if(blizz.includes(k))o[k]='X';});const adjN=E.buildAdj(o);const adj=[];for(let i=0;i<NT;i++)adj.push(adjN[KEYS[i]]?adjN[KEYS[i]].map(k=>IDX[k]):[]);const live=[];for(let i=0;i<NT;i++)if(adjN[KEYS[i]])live.push(i);const conts=[];for(const c in BONUS){const m=live.filter(i=>E.TERR[KEYS[i]][1]===c);conts.push({name:c,m,bonus:BONUS[c]});}const bc=draftBC(NT,adj,live,conts,i=>E.TERR[KEYS[i]][1]);
 // all-pairs distances on playable graph
 const dist=[];for(let s=0;s<NT;s++){const d=new Int8Array(NT).fill(-1);if(adjN[KEYS[s]]){d[s]=0;const q=[s];for(let qi=0;qi<q.length;qi++){const v=q[qi];for(const w of adj[v])if(d[w]<0){d[w]=d[v]+1;q.push(w);}}}dist.push(d);}
 return{blizz,adj,bc,live,conts,dist};}
// ---------- core rules ----------
// Capital Conquest: CAPSET holds the two capital territories (null when off). A capital gives +2 income to whoever holds it,
// and its defender rolls up to 3 dice (never more than its troops).
let CAPSET=null;function isCap(t){return CAPSET!==null&&CAPSET.has(t);}
function income(S,p,ctx){let c=0;for(const i of ctx.live)if(S.o[i]===p)c++;let r=Math.max(3,Math.floor(c/3));for(const ct of ctx.conts){let all=true;for(const i of ct.m)if(S.o[i]!==p){all=false;break;}if(all)r+=ct.bonus;}if(CAPSET!==null)for(const k of CAPSET)if(S.o[k]===p)r+=2;return r;}
function blitz(a,d,rng){while(a>0&&d>0){const na=a>=3?3:a,nd=d>=2?2:1;let a1=0,a2=0,a3=0;for(let i=0;i<na;i++){const r=1+(rng()*6|0);if(r>a1){a3=a2;a2=a1;a1=r;}else if(r>a2){a3=a2;a2=r;}else if(r>a3)a3=r;}let d1=0,d2=0;for(let i=0;i<nd;i++){const r=1+(rng()*6|0);if(r>d1){d2=d1;d1=r;}else if(r>d2)d2=r;}if(a1>d1)d--;else a--;if(na>=2&&nd>=2){if(a2>d2)d--;else a--;}if(d<0)d=0;if(a<0)a=0;}return a*1000+d;}
// true random dice, as in classic Risk: up to 3 attacking dice against up to 2, highest against highest, ties to the defender
const ROLLS=(()=>{const out={};for(let ad=1;ad<=3;ad++)for(let dd=1;dd<=3;dd++){const m=new Map();const n=Math.pow(6,ad+dd);const v=new Array(ad+dd).fill(1);
 for(let c=0;c<n;c++){let x=c;for(let k=0;k<ad+dd;k++){v[k]=1+x%6;x=(x/6)|0;}const A=v.slice(0,ad).sort((p,q)=>q-p),D=v.slice(ad).sort((p,q)=>q-p);let la=0,ld=0;for(let k=0;k<Math.min(ad,dd);k++){if(A[k]>D[k])ld++;else la++;}const key=la+','+ld;m.set(key,(m.get(key)||0)+1/n);}
 out[ad*10+dd]=[...m].map(([k,pr])=>{const[la,ld]=k.split(',').map(Number);return[la,ld,pr];});}return out;})();
const TRC=new Map();
// chance the attacker (a troops attacking) wipes out d defenders with true random dice, rolling to the end
// cap: the defender is a capital and rolls up to 3 dice
function trueP(a,d,cap){if(d<=0)return 1;if(a<=0)return 0;const key=a*4096+d+(cap?1<<26:0);let r=TRC.get(key);if(r!==undefined)return r;r=0;for(const[la,ld,pr]of ROLLS[Math.min(3,a)*10+Math.min(cap?3:2,d)])r+=pr*trueP(a-la,d-ld,cap);TRC.set(key,r);return r;}
// true-dice battle distribution with up to 3 defending dice (a capital), same form as E.battle
const BCC=new Map();function battleCap(A,D){const key=A*4096+D;let R=BCC.get(key);if(R)return R;const P=[];for(let a=0;a<=A;a++)P.push(new Float64Array(D+1));P[A][D]=1;for(let a=A;a>=1;a--)for(let d=D;d>=1;d--){const p=P[a][d];if(!p)continue;for(const[la,ld,q]of ROLLS[Math.min(3,a)*10+Math.min(3,d)])P[a-la][d-ld]+=p*q;P[a][d]=0;}const w=new Float64Array(A+1),l=new Float64Array(D+1);for(let a=1;a<=A;a++)w[a]=P[a][0];for(let d=1;d<=D;d++)l[d]=P[0][d];R={w,l};BCC.set(key,R);return R;}
// Bottom-up pre-warming of E.BC and BCC up to MxM in a single O(M^3) pass (~100ms instead of 6000ms)
let WARM_M=0;
function warmBattles(M){if(WARM_M>=M)return;WARM_M=M;
 for(const cap of[false,true]){const dm=cap?3:2;const W=Array.from({length:M+1},()=>new Array(M+1)),L=Array.from({length:M+1},()=>new Array(M+1));
  for(let a=1;a<=M;a++){const w=new Float64Array(a+1);w[a]=1;W[a][0]=w;L[a][0]=new Float64Array(1);}
  for(let d=1;d<=M;d++){const l=new Float64Array(d+1);l[d]=1;W[0][d]=new Float64Array(1);L[0][d]=l;}
  for(let a=1;a<=M;a++){const ad=a<3?a:3;for(let d=1;d<=M;d++){const dd=d<dm?d:dm,os=ROLLS[ad*10+dd],w=new Float64Array(a+1),l=new Float64Array(d+1);
   for(let oi=0;oi<os.length;oi++){const la=os[oi][0],ld=os[oi][1],q=os[oi][2],pw=W[a-la][d-ld],pl=L[a-la][d-ld];
    for(let k=1;k<pw.length;k++)w[k]+=q*pw[k];for(let k=1;k<pl.length;k++)l[k]+=q*pl[k];}
   W[a][d]=w;L[a][d]=l;const rec={w,l};if(cap)BCC.set(a*4096+d,rec);else E.BC[a+','+d]=rec;}}}}
// rolls true dice one roll at a time; before each roll, if Balanced Blitz now gives the better chance to win, blitzes the rest instead
function trueBlitz(a,d,rng,cap){LAST_SWITCH=null;while(a>0&&d>0){if(trueP(a,d,cap)<=bbBattle(a,d,cap).p){LAST_SWITCH=[a,d];return bbBlitz(a,d,rng,cap);}const os=ROLLS[Math.min(3,a)*10+Math.min(cap?3:2,d)];let u=rng(),k=0;for(;k<os.length-1;k++){u-=os[k][2];if(u<=0)break;}a-=os[k][0];d-=os[k][1];}return a*1000+d;}
// Seer's real attacks: Balanced Blitz, or true random dice when those give the better chance to win (SMART_DICE)
function seerAttack(S,f,t,rng){const a=S.t[f]-1,d=S.t[t],cap=isCap(t);LAST_DICE=tzMap()?'tz':'bb';LAST_SWITCH=null;if(tzMap()||!(SEER5&&SMART_DICE)||a<1||trueP(a,d,cap)<=bbBattle(a,d,cap).p)return attack(S,f,t,rng);
 LAST_DICE='true';const r=trueBlitz(a,d,rng,cap),ra=(r/1000)|0,rd=r%1000;if(rd===0){S.o[t]=S.o[f];S.t[t]=ra;S.t[f]=1;return true;}S.t[f]=1;S.t[t]=rd;return false;}
// True Zero dice (maps with dice:'tz', i.e. Mini-Risk): the expected score of the Balanced Blitz line (+i attacker wins with i left,
// -j defender holds with j left) is rounded to one of its two nearest outcomes, in proportion to the fraction (sp_engine.py Odds.roll_tz)
function tzMap(){return typeof MAP!=='undefined'&&typeof BIG!=='undefined'&&!!BIG[MAP]&&BIG[MAP].dice==='tz';}
function tzExp(a,d){const b=bbBattle(a,d);let e=0,s=0;for(let i=1;i<=a;i++){const q=b.w[i]||0;e+=i*q;s+=q;}for(let j=1;j<=d;j++){const q=b.l[j]||0;e-=j*q;s+=q;}return s?e/s:0;}
function tzPoints(a,d){const ev=tzExp(a,d);let lo=Math.floor(ev),hi=Math.ceil(ev);if(lo===0)lo=-1;if(hi===0)hi=1;lo=Math.max(-d,lo);hi=Math.min(a,hi);return lo===hi?[[lo,1]]:[[hi,(ev-lo)/(hi-lo)],[lo,1-(ev-lo)/(hi-lo)]];}
function tzBlitz(a,d,rng){const s=Math.max(a,d)/150;if(s>1){const r=tzBlitz(Math.max(1,Math.round(a/s)),Math.max(1,Math.round(d/s)),rng),ra=(r/1000)|0,rd=r%1000;return ra?Math.max(1,Math.min(a,Math.round(ra*s)))*1000:Math.max(1,Math.min(d,Math.round(rd*s)));}
 const pts=tzPoints(a,d);const v=pts.length===1||rng()<pts[0][1]?pts[0][0]:pts[1][0];return v>0?v*1000:-v;}
function attack(S,f,t,rng){const r=tzMap()?tzBlitz(S.t[f]-1,S.t[t],rng):bbBlitz(S.t[f]-1,S.t[t],rng,isCap(t)),a=(r/1000)|0,d=r%1000;if(d===0){S.o[t]=S.o[f];S.t[t]=a;S.t[f]=1;return true;}S.t[f]=1;S.t[t]=d;return false;}
function alive(S,p,ctx){for(const i of ctx.live)if(S.o[i]===p)return true;return false;}
function biggest(S,p,ctx){let b=-1,bt=0;for(const i of ctx.live)if(S.o[i]===p&&S.t[i]>bt){bt=S.t[i];b=i;}return b;}
function enemyNbr(S,i,p,ctx){for(const w of ctx.adj[i])if(S.o[w]===1-p)return true;return false;}
function clone(S){return S.c?{o:S.o.slice(),t:S.t.slice(),c:S.c.slice(),k:S.k,cap:S.cap,mv:S.mv}:{o:S.o.slice(),t:S.t.slice()};}
// copy S into an existing board D of the same shape (D made by clone), to reuse scratch boards in hot loops
function cpInto(D,S){D.o.set(S.o);D.t.set(S.t);if(S.c){D.c.set(S.c);D.k=S.k;D.cap=S.cap;D.mv=S.mv;}return D;}
function nearestFront(S,s,p,ctx){const seen=new Uint8Array(NT);seen[s]=1;let q=[s];while(q.length){const nq=[];const hits=[];for(const v of q)for(const w of ctx.adj[v]){if(seen[w]||S.o[w]!==p)continue;seen[w]=1;if(enemyNbr(S,w,p,ctx))hits.push(w);nq.push(w);}if(hits.length)return hits;q=nq;}return[];}
// ---------- Bot 0 ----------
function bot0Turn(S,p,ctx,rng,extra){const s=biggest(S,p,ctx);S.t[s]+=income(S,p,ctx)+extra;for(let g=0;g<200;g++){let f=-1,ft=1;for(const i of ctx.live)if(S.o[i]===p&&S.t[i]>ft&&enemyNbr(S,i,p,ctx)){ft=S.t[i];f=i;}if(f<0)break;let best=[],bt=1e9;for(const w of ctx.adj[f])if(S.o[w]===1-p){if(S.t[w]<bt){bt=S.t[w];best=[w];}else if(S.t[w]===bt)best.push(w);}attack(S,f,best[(rng()*best.length)|0],rng);if(!alive(S,1-p,ctx))return;}const b=biggest(S,p,ctx);if(S.t[b]>1&&!enemyNbr(S,b,p,ctx)){const h=nearestFront(S,b,p,ctx);if(h.length){const d=h[(rng()*h.length)|0];S.t[d]+=S.t[b]-1;S.t[b]=1;}}}
// ---------- centrality helpers ----------
// openness: enemy territories reachable from i through enemy-only paths, weighted 1/steps (closeness to the enemy)
function openness(S,i,p,ctx){const seen=new Uint8Array(NT);seen[i]=1;let q=[i],d=0,sc=0;while(q.length){d++;const nq=[];for(const v of q)for(const w of ctx.adj[v]){if(seen[w]||S.o[w]!==1-p)continue;seen[w]=1;sc+=1/d;nq.push(w);}q=nq;}return sc;}
// ---------- Seer's internal "sensible" policy (used when imagining its own future moves) ----------
function okAttack(a,d){if(d<=2)return a>=3||(d===1&&a>=2);return a>=d*1.05+2;}
function smartAttackPhase(S,p,ctx,rng){for(let g=0;g<200;g++){let bf=-1,bw=-1,bs=-1e9;for(const f of ctx.live){if(S.o[f]!==p||S.t[f]<2)continue;const a=S.t[f]-1;for(const w of ctx.adj[f]){if(S.o[w]!==1-p)continue;const d=S.t[w];if(!okAttack(a,d))continue;const sc=(d>2?50+d:10-d)+0.01*ctx.bc[w]+a*0.001;if(sc>bs){bs=sc;bf=f;bw=w;}}}if(bf<0)break;attack(S,bf,bw,rng);if(!alive(S,1-p,ctx))return;}}
function smartFortify(S,p,ctx,rng){const b=biggest(S,p,ctx);if(b>=0&&S.t[b]>1&&!enemyNbr(S,b,p,ctx)){const h=nearestFront(S,b,p,ctx);if(h.length){let d=h[0],ds=-1;for(const x of h){const s=openness(S,x,p,ctx);if(s>ds){ds=s;d=x;}}S.t[d]+=S.t[b]-1;S.t[b]=1;}}}
function smartTurn(S,p,ctx,rng,extra){let s=biggest(S,p,ctx);if(!enemyNbr(S,s,p,ctx)){let bs=-1;for(const i of ctx.live)if(S.o[i]===p&&enemyNbr(S,i,p,ctx)){const sc=S.t[i]*2+openness(S,i,p,ctx);if(sc>bs){bs=sc;s=i;}}}S.t[s]+=income(S,p,ctx)+extra;smartAttackPhase(S,p,ctx,rng);if(!alive(S,1-p,ctx))return;smartFortify(S,p,ctx,rng);}
// ---------- Seer: look-ahead by imagined play-outs ----------
const CFG={R:300,H:8,G:0.97,M:0.01};
function evalState(S,me,ctx){if(!alive(S,1-me,ctx))return 1;if(!alive(S,me,ctx))return 0;let a=0,b=0;for(const i of ctx.live){if(S.o[i]===me)a+=S.t[i];else b+=S.t[i];}a+=3*income(S,me,ctx);b+=3*income(S,1-me,ctx);return a/(a+b);}
// continue an imagined game: opponent plays Bot-0 style ("as normal"), Seer plays its sensible policy
function playout(S,me,ctx,rng,oppExtra){let ex=oppExtra,g=1;const sm=rng()<0.5;for(let h=0;h<CFG.H;h++){if(sm)smartTurn(S,1-me,ctx,rng,ex);else bot0Turn(S,1-me,ctx,rng,ex);ex=0;if(!alive(S,me,ctx))return 0;smartTurn(S,me,ctx,rng,0);g*=CFG.G;if(!alive(S,1-me,ctx))return g;}return g*evalState(S,me,ctx);}
function seerTurn(S,p,ctx,rng,extra,oppExtraNext,rec){const r=income(S,p,ctx)+extra;
 // DEPLOY: imagine each candidate, finish the turn sensibly, play on, keep the best
 let cands=[];for(const i of ctx.live)if(S.o[i]===p&&enemyNbr(S,i,p,ctx))cands.push([S.t[i]*2+openness(S,i,p,ctx)+0.02*ctx.bc[i],i]);cands.sort((a,b)=>b[0]-a[0]);cands=cands.slice(0,4).map(x=>x[1]);const bg=biggest(S,p,ctx);if(!cands.includes(bg))cands.push(bg);
 let best=cands[0],bv=-1;if(cands.length>1){for(const c of cands){let v=0;for(let k=0;k<CFG.R;k++){const T=clone(S);T.t[c]+=r;smartAttackPhase(T,p,ctx,rng);if(!alive(T,1-p,ctx)){v+=1;continue;}smartFortify(T,p,ctx,rng);v+=playout(T,p,ctx,rng,oppExtraNext);}if(v>bv){bv=v;best=c;}}}S.t[best]+=r;rec&&rec('deploy',best,-1,r);
 // ATTACK: one battle at a time; options are each sensible battle or stopping
 for(let g=0;g<60;g++){let opts=[];for(const f of ctx.live){if(S.o[f]!==p||S.t[f]<2)continue;for(const w of ctx.adj[f])if(S.o[w]===1-p){const a=S.t[f]-1,d=S.t[w];if(a<d*0.6&&d>1)continue;opts.push([a*2-d+0.05*ctx.bc[w]+openness(S,w,p,ctx),f,w]);}}if(!opts.length)break;opts.sort((a,b)=>b[0]-a[0]);opts=opts.slice(0,6);
  let stopV=0;for(let k=0;k<CFG.R;k++){const T=clone(S);smartFortify(T,p,ctx,rng);stopV+=playout(T,p,ctx,rng,oppExtraNext);}
  let bo=null,bov=-1;for(const[,f,w]of opts){let v=0;for(let k=0;k<CFG.R;k++){const T=clone(S);attack(T,f,w,rng);if(!alive(T,1-p,ctx)){v+=1;continue;}smartAttackPhase(T,p,ctx,rng);if(!alive(T,1-p,ctx)){v+=1;continue;}smartFortify(T,p,ctx,rng);v+=playout(T,p,ctx,rng,oppExtraNext);}if(v>bov){bov=v;bo=[f,w];}}
  if(!bo||stopV>bov+CFG.M*CFG.R)break;{const a0=S.t[bo[0]]-1,d0=S.t[bo[1]];const won=attack(S,bo[0],bo[1],rng);rec&&rec('attack',bo[0],bo[1],a0,d0,won);}if(!alive(S,1-p,ctx))return;}
 // FORTIFY: stay put, or move a stack to a connected territory that keeps it open
 let fo=[];const own=ctx.live.filter(i=>S.o[i]===p).sort((a,b)=>S.t[b]-S.t[a]).slice(0,2);for(const s of own){if(S.t[s]<2)continue;const seen=new Uint8Array(NT);seen[s]=1;const q=[s];for(let qi=0;qi<q.length;qi++){const v=q[qi];for(const w of ctx.adj[v]){if(seen[w]||S.o[w]!==p)continue;seen[w]=1;q.push(w);fo.push([openness(S,w,p,ctx)+0.02*ctx.bc[w]+(enemyNbr(S,w,p,ctx)?1:0)+S.t[w]*0.1,s,w]);}}}
 fo.sort((a,b)=>b[0]-a[0]);fo=fo.slice(0,5);let fb=null,fv=0;for(let k=0;k<CFG.R;k++){const T=clone(S);fv+=playout(T,p,ctx,rng,oppExtraNext);}for(const[,s,w]of fo){let v=0;for(let k=0;k<CFG.R;k++){const T=clone(S);T.t[w]+=T.t[s]-1;T.t[s]=1;v+=playout(T,p,ctx,rng,oppExtraNext);}if(v>fv+CFG.M*CFG.R){fv=v;fb=[s,w];}}
 if(fb){const mv=S.t[fb[0]]-1;S.t[fb[1]]+=mv;S.t[fb[0]]=1;rec&&rec('fortify',fb[0],fb[1],mv);}}

// ================= Balanced Blitz (ported from SMG's risk-dice BalancedBattleInfo, default config 0.05 / 1.3 / 0.1 / 1.8) =================
const BB={winCut:0.05,winPow:1.3,outCut:0.1,outPow:1.8};
function nsum(v,target,off,len){let s=0;for(let i=off;i<off+len;i++)s+=v[i];if(target<=0){for(let i=off;i<off+len;i++)v[i]=0;return;}if(s<=0){for(let i=off;i<off+len;i++)v[i]=target/len;return;}const r=target/s;for(let i=off;i<off+len;i++)v[i]*=r;}
const BBC=new Map();
// returns {w,l}: w[i] = chance attacker wins with i troops left (1..a), l[j] = chance defender holds with j left (1..d)
// cap: Balanced Blitz on the capital (up to 3 defending dice) distribution; against 1-2 defenders it equals the normal odds
function bbBattle(a,d,cap){cap=!!cap&&d>=3;const key=a*4096+d+(cap?1<<26:0);let r=BBC.get(key);if(r)return r;const b=cap?battleCap(a,d):E.battle(a,d);
 const A=new Float64Array(a+1),D=new Float64Array(d+1);for(let i=0;i<a;i++)A[i]=b.w[a-i];for(let j=0;j<d;j++)D[j]=b.l[d-j];let pa=0,pd=0;for(let i=1;i<=a;i++)pa+=b.w[i];for(let j=1;j<=d;j++)pd+=b.l[j];A[a]=pd;D[d]=pa;
 const AW=()=>D[d],DW=()=>A[a];
 // 1. win chance cutoff
 {let lose=null,win=null;if(AW()<=BB.winCut){lose=A;win=D;}if(DW()<=BB.winCut){lose=D;win=A;}if(lose){const L=lose===A?a:d,W=win===A?a:d;for(let i=0;i<L;i++)lose[i]=0;lose[L]=1;win[W]=0;nsum(win,1,0,W);}}
 // 2. win chance power
 {let win,lose,tw,tl,WL,LL;if(AW()>DW()){win=A;lose=D;WL=a;LL=d;tw=Math.pow(AW(),BB.winPow);tl=Math.pow(DW(),BB.winPow);}else{win=D;lose=A;WL=d;LL=a;tw=Math.pow(DW(),BB.winPow);tl=Math.pow(AW(),BB.winPow);}const n=1/(tw+tl);tw*=n;tl*=n;nsum(win,tw,0,WL);nsum(lose,tl,0,LL);win[WL]=tl;lose[LL]=tw;}
 // 3. outcome cutoff: trim the luckiest and unluckiest outcomes equally, ordered best-for-attacker to best-for-defender
 {const n=a+d,dist=new Float64Array(n);for(let i=0;i<n;i++)dist[i]=i<a?A[i]:D[d-1-(i-a)];let c=0;for(let i=0;i<n;i++){c+=dist[i];if(c>BB.outCut){dist[i]=c-BB.outCut;break;}dist[i]=0;}c=0;for(let i=n-1;i>=0;i--){c+=dist[i];if(c>BB.outCut){dist[i]=c-BB.outCut;break;}dist[i]=0;}
  for(let i=0;i<n;i++){if(i<a)A[i]=dist[i];else D[d-1-(i-a)]=dist[i];}let ta=0,td=0;for(let i=0;i<a;i++)ta+=A[i];for(let j=0;j<d;j++)td+=D[j];const k=1/(ta+td);ta*=k;td*=k;nsum(A,ta,0,a);nsum(D,td,0,d);A[a]=td;D[d]=ta;}
 // 4. outcome power: boost likely outcomes without changing who wins
 {for(let i=0;i<a;i++)A[i]=Math.pow(A[i],BB.outPow);for(let j=0;j<d;j++)D[j]=Math.pow(D[j],BB.outPow);nsum(A,D[d],0,a);nsum(D,A[a],0,d);}
 const w=new Float64Array(a+1),l=new Float64Array(d+1);for(let i=0;i<a;i++)w[a-i]=A[i];for(let j=0;j<d;j++)l[d-j]=D[j];r={w,l,p:D[d]};BBC.set(key,r);return r;}
// one blitz with Balanced Blitz odds: a single draw over all outcomes
function bbBlitz(a,d,rng,cap){const r=bbBattle(a,d,cap);let u=rng();for(let i=a;i>=1;i--){u-=r.w[i];if(u<=0)return i*1000;}for(let j=1;j<=d;j++){u-=r.l[j];if(u<=0)return j;}return r.p>=0.5?a*1000:d;}

// ================= Seer 2: expected-outcome search, opponent best replies =================
const EXC=new Map();
function EX(a,d){const k=a*4096+d;let r=EXC.get(k);if(r)return r;const b=bbBattle(a,d);let p=0,ea=0,ed=0,pl=0;for(let i=1;i<=a;i++){p+=b.w[i];ea+=i*b.w[i];}for(let j=1;j<=d;j++){pl+=b.l[j];ed+=j*b.l[j];}r={p,a:p>0?Math.max(1,Math.round(ea/p)):0,d:pl>0?Math.max(1,Math.round(ed/pl)):0};EXC.set(k,r);return r;}
function tradeVal(k){return k<5?[4,6,8,10,12][k]:15+5*(k-5);}
// start an imagined turn for q: the previous mover earns its card if it captured, then q trades when it holds 4+ cards
function startTurn(S,q){if(!S.c)return 0;if(S.cap&&S.mv!=null&&S.mv>=0)S.c[S.mv]=Math.min(9,S.c[S.mv]+1);S.cap=0;S.mv=q;if(S.c[q]>=4){const v=tradeVal(S.k);S.k++;S.c[q]-=3;return v;}return 0;}
function cardVal(S,q){if(!S.c)return 0;return(S.c[q]+(S.mv===q&&S.cap?1:0))*tradeVal(S.k)/3;}
function expAttack(S,f,w){const a=S.t[f]-1,d=S.t[w];const x=EX(a,d);if(x.p>=0.5){S.cap=1;S.o[w]=S.o[f];S.t[w]=x.a;S.t[f]=1;return true;}S.t[f]=1;S.t[w]=x.d;return false;}
function troops(S,p,ctx){let s=0;for(const i of ctx.live)if(S.o[i]===p)s+=S.t[i];return s;}
function legalAttacks(S,p,ctx){const out=[];for(const f of ctx.live){if(S.o[f]!==p||S.t[f]<2)continue;for(const w of ctx.adj[f])if(S.o[w]===1-p)out.push([f,w]);}return out;}
function borders(S,p,ctx){const out=[];for(const i of ctx.live)if(S.o[i]===p&&enemyNbr(S,i,p,ctx))out.push(i);return out;}
// a sensible deterministic way to finish a turn
function greedyAttacks(S,p,ctx){let eb=-1,et=0;for(const i of ctx.live)if(S.o[i]===1-p&&S.t[i]>et){et=S.t[i];eb=i;}for(let g=0;g<60;g++){let bf=-1,bw=-1,bg=-1e9;for(const f of ctx.live){if(S.o[f]!==p||S.t[f]<2)continue;const a=S.t[f]-1;for(const w of ctx.adj[f]){if(S.o[w]!==1-p)continue;const d=S.t[w],x=EX(a,d);if(x.p<0.5)continue;let gain=d-(a-x.a);if(w===eb)gain+=d;if(gain>bg){bg=gain;bf=f;bw=w;}}}if(bf<0||bg<-0.5)return;expAttack(S,bf,bw);if(!alive(S,1-p,ctx))return;}}
function fortifyMoves(S,p,ctx){const srcs=ctx.live.filter(i=>S.o[i]===p&&S.t[i]>=2).sort((a,b)=>S.t[b]-S.t[a]).slice(0,2);const out=[];for(const s of srcs){const seen=new Uint8Array(NT);seen[s]=1;const q=[s];for(let qi=0;qi<q.length;qi++){const v=q[qi];for(const w of ctx.adj[v]){if(seen[w]||S.o[w]!==p)continue;seen[w]=1;q.push(w);if(enemyNbr(S,w,p,ctx))out.push([s,w]);}}}return out;}
function doFort(S,s,w){S.t[w]+=S.t[s]-1;S.t[s]=1;}
function greedyFortify(S,p,ctx){const b=biggest(S,p,ctx);if(b<0||S.t[b]<2||enemyNbr(S,b,p,ctx))return;let best=-1,bs=-1;for(const[s,w]of fortifyMoves(S,p,ctx)){if(s!==b)continue;let n=0;for(const x of ctx.adj[w])if(S.o[x]===1-p)n+=1+1/S.t[x];if(n>bs){bs=n;best=w;}}if(best>=0)doFort(S,b,best);}
function finishTurn(S,p,ctx){greedyAttacks(S,p,ctx);if(alive(S,1-p,ctx)){if(FORT3)greedyFortify3(S,p,ctx);else greedyFortify(S,p,ctx);}}
// Seer's objective: its troops + its next reinforcement - opponent troops, at the start of Seer's next turn
// score = Seer's share of all troops (incl. its income and both sides' cards), as a percentage: 100 = opponent eliminated
function leaf(S,me,ctx){const am=alive(S,me,ctx),ao=alive(S,1-me,ctx);if(!am)return 0;if(!ao)return 100;if(typeof capWinLeaf==='function'){const cw=capWinLeaf(S,me);if(cw>=0)return cw;}
 if(SEER5&&LEARNED_LEAF&&LEARNED&&LEARNED[LEARN.map]&&LEARN.maps.includes(LEARN.map)){const stm=S.mv===0||S.mv===1?1-S.mv:1-me,p=learnedP(S,stm,ctx);return 100*(stm===me?p:1-p);}
 if(SEER5&&INCOME_RACE){const nx=S.mv===0||S.mv===1?1-S.mv:1-me;const m=troops(S,me,ctx)+cardVal(S,me)+incomeStream(S,me,ctx,nx===me),o=troops(S,1-me,ctx)+cardVal(S,1-me)+incomeStream(S,1-me,ctx,nx!==me);return 100*m/(m+o);}
 let m=troops(S,me,ctx)+income(S,me,ctx)+cardVal(S,me),o=troops(S,1-me,ctx)+cardVal(S,1-me);
 if(SEER5&&HELD_BONUS){m+=HB.K*heldBonus(S,me,ctx);o+=HB.K*heldBonus(S,1-me,ctx);}
 if(SEER5&&BONUS_VALUE){m+=bonusWorth(S,me,ctx);o+=bonusWorth(S,1-me,ctx);}return 100*m/(m+o);}
// BONUS_VALUE: the bonuses q holds, each times the chance it survives the other side's next turn. Quick estimate: the other side deploys its
// whole income on any one territory touching the bonus, or one step away (beating the territory between first), and attacks a bonus territory
// INCOME_RACE: q's income to come. next = q moves next (collects its whole income now, for certain)
function incomeStream(S,q,ctx,next){let n=0;for(const i of ctx.live)if(S.o[i]===q)n++;const base=Math.max(3,Math.floor(n/3));let v=base*((next?1:0)+IR.T),inc=-1;const held=[];
 for(const ct of ctx.conts){if(!ct.m.length||!ct.bonus)continue;let all=true;for(const i of ct.m)if(S.o[i]!==q){all=false;break;}if(!all)continue;
  if(inc<0)inc=income(S,1-q,ctx);held.push(ct);}
 if(!held.length)return v;
 let surv;if(SEER5&&JOINT_BREAK){const pF=held.map(ct=>1-bonusSurvive(S,q,ctx,ct,inc)),pS=held.map(ct=>1-bonusSurvive(S,q,ctx,ct,0));let tgt=-1,tg=0;held.forEach((ct,j)=>{const g=ct.bonus*(pF[j]-pS[j]);if(g>tg){tg=g;tgt=j;}});surv=held.map((ct,j)=>1-(j===tgt?pF[j]:pS[j]));}
 else surv=held.map(ct=>bonusSurvive(S,q,ctx,ct,inc));
 held.forEach((ct,j)=>{const s=surv[j];let w=next?1:0,p=1;for(let k=0;k<IR.H;k++){p*=s;w+=p;}v+=ct.bonus*w;});return v;}
// chance q's bonus ct survives the other side's next turn (the same estimate as BONUS_VALUE: all of its income next to the bonus, or one step away)
function bonusSurvive(S,q,ctx,ct,inc){let pb=0;for(const b of ct.m)for(const x of ctx.adj[b]){if(ct.m.includes(x))continue;
  if(S.o[x]===1-q){const a=S.t[x]-1+inc;if(a>=1){const p=bbBattle(a,S.t[b]).p;if(p>pb)pb=p;}}
  else for(const e of ctx.adj[x]){if(S.o[e]!==1-q)continue;const a=S.t[e]-1+inc;if(a<1)continue;const r=EX(a,S.t[x]);if(r.p<0.05)continue;const a2=Math.round(r.a)-1;if(a2<1)continue;const p=r.p*bbBattle(a2,S.t[b]).p;if(p>pb)pb=p;}}
 return 1-pb;}
function heldBonus(S,q,ctx){let v=0;for(const ct of ctx.conts){if(!ct.m.length||!ct.bonus)continue;let all=true;for(const i of ct.m)if(S.o[i]!==q){all=false;break;}if(all)v+=ct.bonus;}return v;}
function bonusWorth(S,q,ctx){let v=0,inc=-1;for(const ct of ctx.conts){if(!ct.m.length||!ct.bonus)continue;let all=true;for(const i of ct.m)if(S.o[i]!==q){all=false;break;}if(!all)continue;
  if(inc<0)inc=income(S,1-q,ctx);let pb=0;
  for(const b of ct.m)for(const x of ctx.adj[b]){if(ct.m.includes(x))continue;
   if(S.o[x]===1-q){const a=S.t[x]-1+inc;if(a>=1){const p=bbBattle(a,S.t[b]).p;if(p>pb)pb=p;}}
   else for(const e of ctx.adj[x]){if(S.o[e]!==1-q)continue;const a=S.t[e]-1+inc;if(a<1)continue;const r=EX(a,S.t[x]);if(r.p<0.05)continue;const a2=Math.round(r.a)-1;if(a2<1)continue;const p=r.p*bbBattle(a2,S.t[b]).p;if(p>pb)pb=p;}}
  const s=1-pb;v+=ct.bonus*(!BV_HORIZON?BV.T*s:s>=1?BV.H:s*(1-Math.pow(s,BV.H))/(1-s));}return v;}
const C2={K:4,W:[0.5,0.3,0.2],EPS:ANY_GAIN?0:0.25};
// one player's full turn, choosing deploy, each attack and the fortify to maximise score(S); returns final board
function optimiseTurn(S,p,ctx,deploy,score){const T=clone(S),U=clone(S);T.t[deploy]+=0;for(let g=0;g<40;g++){let opts=legalAttacks(T,p,ctx);if(!opts.length)break;const stop=cpInto(U,T);if(FORT3)greedyFortify3(stop,p,ctx);else greedyFortify(stop,p,ctx);const sv=score(stop);if(SEER5&&LITE)opts=liteCands(T,p,ctx,opts);let bv=-1e9,bo=null;for(const[f,w]of opts){cpInto(U,T);expAttack(U,f,w);let v;if(alive(U,1-p,ctx)){if(SEER5&&LITE)greedyAttacks(U,p,ctx);else finishTurn(U,p,ctx);}v=score(U);if(v>bv){bv=v;bo=[f,w];}}if(!bo||bv<=sv+C2.EPS)break;expAttack(T,bo[0],bo[1]);if(!alive(T,1-p,ctx))return T;}if(FORT3){const af=allowedFortify(T,p,ctx);let fb=null,fv=af.must?-1e9:score(T);for(const[s,w]of af.moves){cpInto(U,T);doFort(U,s,w);const v=score(U);if(v>fv+(af.must?0:C2.EPS)){fv=v;fb=[s,w];}}if(fb)doFort(T,fb[0],fb[1]);return T;}let fb=null,fv=score(T);for(const[s,w]of fortifyMoves(T,p,ctx)){cpInto(U,T);doFort(U,s,w);const v=score(U);if(v>fv+C2.EPS){fv=v;fb=[s,w];}}if(fb)doFort(T,fb[0],fb[1]);return T;}
// opponent's best replies: Seer's value of a board = weighted average over the opponent's top few replies
function replyValue(S0,me,ctx,oppExtra){const op=1-me;if(!alive(S0,op,ctx)||!alive(S0,me,ctx))return leaf(S0,me,ctx);const S=clone(S0);const r=income(S,op,ctx)+oppExtra+startTurn(S,op);const neg=X=>-leaf(X,me,ctx);let ds=borders(S,op,ctx);if(!ds.length)ds=ctx.live.filter(i=>S.o[i]===op);
 const quick=ds.map(d=>{const U=clone(S);U.t[d]+=r;finishTurn(U,op,ctx);return[leaf(U,me,ctx),d];}).sort((a,b)=>a[0]-b[0]).slice(0,C2.K);
 const vals=quick.map(([,d])=>{const U=clone(S);U.t[d]+=r;return leaf(optimiseTurn(U,op,ctx,d,neg),me,ctx);}).sort((a,b)=>a-b);
 let tw=0,v=0;vals.slice(0,C2.W.length).forEach((x,i)=>{v+=C2.W[i]*x;tw+=C2.W[i];});return v/tw;}
// ================= Seer 3: forced unblocking + two-turn fortify lookahead =================
let FORT3=false;
function blockedStacks(S,p,ctx){const out=[];for(const i of ctx.live)if(S.o[i]===p&&S.t[i]>=2&&!enemyNbr(S,i,p,ctx))out.push(i);return out;}
function bordersReachable(S,p,ctx,s){const out=[];const seen=new Uint8Array(NT);seen[s]=1;const q=[s];for(let qi=0;qi<q.length;qi++){const v=q[qi];for(const w of ctx.adj[v]){if(seen[w]||S.o[w]!==p)continue;seen[w]=1;q.push(w);if(enemyNbr(S,w,p,ctx))out.push(w);}}return out;}
// allowed fortifies: if any troops are stuck behind own territory, one of those stacks must move to a border; otherwise stay or move a big stack to another border
// BONUS_GUARD: on top of the usual fortify moves (never when an unblock is forced), move troops that can't reach the enemy
// (in dead ends or behind Seer's own territory) onto an entrance of a bonus Seer holds: a bonus territory next to a territory outside it
function allowedFortify(S,p,ctx){const r=allowedFortify0(S,p,ctx);if(!SEER5||r.must)return r;
 const seen=new Set(r.moves.map(m=>m.join()));
 if(BONUS_GUARD)for(const ct of ctx.conts){if(!ct.m.length||!ct.bonus||!ct.m.every(i=>S.o[i]===p))continue;
  for(const t of ct.m){if(!ctx.adj[t].some(x=>!ct.m.includes(x)&&liveOf(ctx,x)))continue;
   const vis=new Uint8Array(NT);vis[t]=1;const q=[t];while(q.length){const v=q.shift();for(const w of ctx.adj[v]){if(vis[w]||S.o[w]!==p)continue;vis[w]=1;q.push(w);if(S.t[w]>=2&&!enemyNbr(S,w,p,ctx)){const k=w+','+t;if(!seen.has(k)){seen.add(k);r.moves.push([w,t]);}}}}}}
 if(SEER5&&TRICKLE_FORT){const tg=new Set();for(const ct of ctx.conts){if(!ct.m.length||!ct.bonus||!ct.m.every(i=>S.o[i]===p))continue;for(const t of ct.m)if(ctx.adj[t].some(x=>!ct.m.includes(x)&&liveOf(ctx,x)))tg.add(t);}
  for(const F of fortresses(ctx))if([...F.R].every(i=>S.o[i]===p))for(const t of F.cut)if(S.o[t]===p)tg.add(t);
  for(const t of tg){const vis=new Uint8Array(NT);vis[t]=1;const q=[t];for(let qi=0;qi<q.length;qi++){const v=q[qi];for(const w of ctx.adj[v]){if(vis[w]||S.o[w]!==p)continue;vis[w]=1;q.push(w);if(S.t[w]>=2&&!enemyNbr(S,w,p,ctx)){const k=w+','+t;if(!seen.has(k)){seen.add(k);r.moves.push([w,t]);}}}}}}
 if(SEER5&&FORTRESS){const top=ctx.live.filter(i=>S.o[i]===p&&S.t[i]>=2).sort((a,b)=>S.t[b]-S.t[a]).slice(0,2);
  for(const F of fortresses(ctx)){if(![...F.R].every(i=>S.o[i]===p))continue;
   for(const t of F.cut){if(S.o[t]!==p)continue;const vis=new Uint8Array(NT);vis[t]=1;const q=[t];while(q.length){const v=q.shift();for(const w of ctx.adj[v]){if(vis[w]||S.o[w]!==p)continue;vis[w]=1;q.push(w);if(S.t[w]>=2&&(!enemyNbr(S,w,p,ctx)||top.includes(w))){const k=w+','+t;if(!seen.has(k)){seen.add(k);r.moves.push([w,t]);}}}}}}}
 if(SEER5&&NO_STRIP){const E=heldThreatEnts(S,p,ctx);if(E.size)r.moves=r.moves.filter(m=>!E.has(m[0]));}
 return r;}
function liveOf(ctx,i){return ctx.adj[i].length>0;}
// FORTRESS: each bonus, and each pair of neighbouring bonuses, with the fewest territories that cut it off from the rest of the map: its own
// territories or their direct neighbours (everything 2 or more steps away counts as outside). Found with a minimum vertex cut (max flow on split nodes); among cuts of the same size, high-betweenness
// territories are preferred. Areas needing more than FZ.CUT bottlenecks are dropped. Depends only on the map, so it is cached on ctx.
function fortresses(ctx){if(ctx._fz)return ctx._fz;const out=[],n=ctx.adj.length,live=ctx.live;const maxbc=Math.max(1e-9,...live.map(i=>ctx.bc[i]||0));
 const areas=[];const cs=ctx.conts.filter(c=>c.m.length&&c.bonus>0);cs.forEach(c=>areas.push([c]));
 for(let a=0;a<cs.length;a++)for(let b=a+1;b<cs.length;b++)if(cs[a].m.some(i=>ctx.adj[i].some(j=>cs[b].m.includes(j))))areas.push([cs[a],cs[b]]);
 for(const A of areas){const R=new Set(A.flatMap(c=>c.m));const dist=new Array(n).fill(Infinity),q=[...R];R.forEach(i=>dist[i]=0);while(q.length){const v=q.shift();for(const w of ctx.adj[v])if(dist[w]===Infinity){dist[w]=dist[v]+1;q.push(w);}}
  if(!live.some(i=>dist[i]>=2&&dist[i]<Infinity))continue;
  // nodes: in = 2i, out = 2i+1, source = 2n, sink = 2n+1
  const N2=2*n+2,SRC=2*n,SNK=2*n+1,cap=new Map(),adjF=Array.from({length:N2},()=>[]);const INF=1e9;
  const add=(u,v,c)=>{const k=u*N2+v;if(!cap.has(k)){adjF[u].push(v);adjF[v].push(u);cap.set(v*N2+u,cap.get(v*N2+u)||0);}cap.set(k,(cap.get(k)||0)+c);};
  for(const i of live){const far=dist[i]>=2;add(2*i,2*i+1,far?INF:1000-Math.round(100*(ctx.bc[i]||0)/maxbc));if(R.has(i))add(SRC,2*i,INF);if(far)add(2*i+1,SNK,INF);for(const j of ctx.adj[i])add(2*i+1,2*j,INF);}
  let flow=0;for(;;){const prev=new Int32Array(N2).fill(-1);prev[SRC]=SRC;const qq=[SRC];while(qq.length&&prev[SNK]<0){const u=qq.shift();for(const v of adjF[u])if(prev[v]<0&&(cap.get(u*N2+v)||0)>0){prev[v]=u;qq.push(v);}}
   if(prev[SNK]<0)break;let f=Infinity;for(let v=SNK;v!==SRC;v=prev[v])f=Math.min(f,cap.get(prev[v]*N2+v));for(let v=SNK;v!==SRC;v=prev[v]){const u=prev[v];cap.set(u*N2+v,cap.get(u*N2+v)-f);cap.set(v*N2+u,(cap.get(v*N2+u)||0)+f);}flow+=f;if(flow>=INF)break;}
  if(flow>=INF)continue;const seen=new Uint8Array(N2);seen[SRC]=1;const qq=[SRC];while(qq.length){const u=qq.shift();for(const v of adjF[u])if(!seen[v]&&(cap.get(u*N2+v)||0)>0){seen[v]=1;qq.push(v);}}
  const cut=live.filter(i=>seen[2*i]&&!seen[2*i+1]);if(!cut.length||cut.length>FZ.CUT)continue;
  out.push({conts:A,R,cut,cutSet:new Set(cut)});}
 ctx._fz=out;return out;}
function allowedFortify0(S,p,ctx){const r=allowedFortify00(S,p,ctx);if(SEER5&&SOFT_UNBLOCK&&r.must){const fm=fortifyMoves(S,p,ctx),seen=new Set(fm.map(m=>m.join()));for(const m of r.moves)if(!seen.has(m.join()))fm.push(m);return{must:false,moves:fm};}return r;}
function allowedFortify00(S,p,ctx){const bl=blockedStacks(S,p,ctx).sort((a,b)=>S.t[b]-S.t[a]);if(bl.length){const mv=[];for(const s of bl)for(const w of bordersReachable(S,p,ctx,s))mv.push([s,w]);if(mv.length){
 // UNBLOCK_BIG (Seer 5): unblocking is only mandatory when the biggest stack is the blocked one; otherwise the unblocking moves join the normal options
 if(SEER5&&UNBLOCK_BIG){const b=biggest(S,p,ctx);if(b>=0&&enemyNbr(S,b,p,ctx)){const fm=fortifyMoves(S,p,ctx),seen=new Set(fm.map(m=>m.join()));for(const m of mv)if(!seen.has(m.join()))fm.push(m);return{must:false,moves:fm};}}
 // ...and when the biggest stack is the stuck one, it is the one that must move (if it can reach a border)
 if(SEER5&&UNBLOCK_BIG){const b=biggest(S,p,ctx);const own=mv.filter(m=>m[0]===b);if(own.length)return{must:true,moves:own};}
 return{must:true,moves:mv};}}return{must:false,moves:fortifyMoves(S,p,ctx)};}
function borderScore(S,p,ctx,w){let n=0;for(const x of ctx.adj[w])if(S.o[x]===1-p)n+=1+1/S.t[x];return n;}
function greedyFortify3(S,p,ctx){const bl=blockedStacks(S,p,ctx).sort((a,b)=>S.t[b]-S.t[a]);for(const s of bl){const ds=bordersReachable(S,p,ctx,s);if(!ds.length)continue;
 if(SEER5&&QUICK_CLUSTER){doFort(S,s,clusterFortTarget(S,p,ctx,ds));return;}
 let best=ds[0],bs=-1;for(const w of ds){const v=borderScore(S,p,ctx,w);if(v>bs){bs=v;best=w;}}doFort(S,s,best);return;}}
// QUICK_CLUSTER (Seer 5): where the quick forced fortify goes, by the cluster rule: next to the biggest enemy cluster (most territories);
// if tied, the spot touching most territories of that cluster; if still tied, the highest betweenness. Set QUICK_CLUSTER=false for the
// old rule (the border touching the most enemy territories, weaker ones counting a bit more).
const QUICK_CLUSTER=true;
// the same choice as before, computed with reusable typed buffers instead of Maps (it runs inside every imagined attack)
const CFT={id:null,size:null,q:null,n:0};
function clusterFortTarget(S,p,ctx,ds){const op=1-p,N=S.o.length;if(!CFT.id||CFT.n<N){CFT.id=new Int16Array(N);CFT.size=new Int16Array(N);CFT.q=new Int16Array(N);CFT.n=N;}
 const cid=CFT.id,size=CFT.size,q=CFT.q;cid.fill(-1,0,N);let nc=0;
 for(const s0 of ctx.live){if(S.o[s0]!==op||cid[s0]>=0)continue;cid[s0]=nc;let h=0,t=0;q[t++]=s0;let cnt=0;while(h<t){const v=q[h++];cnt++;for(const w of ctx.adj[v])if(S.o[w]===op&&cid[w]<0){cid[w]=nc;q[t++]=w;}}size[nc]=cnt;nc++;}
 let best=ds[0],b0=-1,b1=-1,b2=-1,first=true;const tid=[],tn=[];
 for(const w of ds){tid.length=0;tn.length=0;for(const j of ctx.adj[w])if(S.o[j]===op){const c=cid[j];const x=tid.indexOf(c);if(x<0){tid.push(c);tn.push(1);}else tn[x]++;}
  let sz=0,tc=0;for(let x=0;x<tid.length;x++){const z=size[tid[x]],n=tn[x];if(z>sz||(z===sz&&n>tc)){sz=z;tc=n;}}
  const k2=ctx.bc[w]||0;if(first||sz>b0||(sz===b0&&(tc>b1||(tc===b1&&k2>b2)))){first=false;b0=sz;b1=tc;b2=k2;best=w;}}
 return best;}

function oppReplies(S0,me,ctx,oppExtra){const op=1-me;const S=clone(S0);const r=income(S,op,ctx)+oppExtra+startTurn(S,op);const neg=X=>-leaf(X,me,ctx);let ds=borders(S,op,ctx);if(!ds.length)ds=ctx.live.filter(i=>S.o[i]===op);
 const quick=ds.map(d=>{const U=clone(S);U.t[d]+=r;finishTurn(U,op,ctx);return[leaf(U,me,ctx),d];}).sort((a,b)=>a[0]-b[0]).slice(0,C2.K);
 return quick.map(([,d])=>{const U=clone(S);U.t[d]+=r;const B=optimiseTurn(U,op,ctx,d,neg);return{v:leaf(B,me,ctx),B};}).sort((a,b)=>a.v-b.v).slice(0,C2.W.length);}
function wavg(xs){let tw=0,v=0;xs.forEach((x,i)=>{v+=C2.W[i]*x;tw+=C2.W[i];});return v/tw;}
// value of a board two of Seer's turns ahead: opponent's best replies, Seer's best next turn, opponent's best replies again
function value2(S,me,ctx,oppExtra){if(!alive(S,1-me,ctx)||!alive(S,me,ctx))return leaf(S,me,ctx);const reps=oppReplies(S,me,ctx,oppExtra);return wavg(reps.map(({B:B0})=>{if(!alive(B0,me,ctx)||!alive(B0,1-me,ctx))return leaf(B0,me,ctx);const B=clone(B0);const r=income(B,me,ctx)+startTurn(B,me);let ds=borders(B,me,ctx);if(!ds.length)ds=ctx.live.filter(i=>B.o[i]===me);const val=X=>{return replyValue(X,me,ctx,0);};const ranked=ds.map(d=>{const U=clone(B);U.t[d]+=r;finishTurn(U,me,ctx);return[val(U),d];}).sort((a,b)=>b[0]-a[0]).slice(0,V2D);let best=-1e9;for(const[,bd]of ranked){const U=clone(B);U.t[bd]+=r;const P=optimiseTurn(U,me,ctx,bd,val);const v=replyValue(P,me,ctx,0);if(v>best)best=v;}return best;}));}
let V2D=1;
// three of Seer's turns ahead: opponent's best replies, Seer's best next turn (chosen one turn ahead), then value2
function value3(S,me,ctx,oppExtra){if(!alive(S,1-me,ctx)||!alive(S,me,ctx))return leaf(S,me,ctx);const reps=oppReplies(S,me,ctx,oppExtra);return wavg(reps.map(({B:B0})=>{if(!alive(B0,me,ctx)||!alive(B0,1-me,ctx))return leaf(B0,me,ctx);const B=clone(B0);const r=income(B,me,ctx)+startTurn(B,me);let ds=borders(B,me,ctx);if(!ds.length)ds=ctx.live.filter(i=>B.o[i]===me);const val=X=>{return replyValue(X,me,ctx,0);};let bd=ds[0],bv=-1e9;for(const d of ds){const U=clone(B);U.t[d]+=r;finishTurn(U,me,ctx);const v=val(U);if(v>bv){bv=v;bd=d;}}const U=clone(B);U.t[bd]+=r;const P=optimiseTurn(U,me,ctx,bd,val);return value2(P,me,ctx,0);}));}
// trade now or hold: play this turn both ways, then judge three turns ahead
function seerTradeDecision(S,p,ctx,baseR,tv,bonusSpot,oppExtraNext){FORT3=true;const K0=C2.K,W0=C2.W;C2.K=C4.K;C2.W=C4.W;V2D=C4.D2;try{const val=X=>{return replyValue(X,p,ctx,oppExtraNext);};const run=trade=>{const T=clone(S);let r=baseR;if(trade){r+=tv;T.k++;T.c[p]-=3;if(bonusSpot>=0)T.t[bonusSpot]+=2;}let ds=borders(T,p,ctx);if(!ds.length)ds=ctx.live.filter(i=>T.o[i]===p);let bd=ds[0],bv=-1e9;for(const d of ds){const U=clone(T);U.t[d]+=r;finishTurn(U,p,ctx);const v=val(U);if(v>bv){bv=v;bd=d;}}const U=clone(T);U.t[bd]+=r;const P=optimiseTurn(U,p,ctx,bd,val);const v=C4.TV===3?value3(P,p,ctx,oppExtraNext):value2(P,p,ctx,oppExtraNext);return SEER5&&CARD_ELIM?v*survivalChance(P,p,ctx,oppExtraNext):v;};const yes=run(true),no=run(false);return{trade:yes>=no,yes,no};}finally{FORT3=false;C2.K=K0;C2.W=W0;V2D=1;}}
function seer3Turn(S,p,ctx,rng,extra,oppExtraNext,rec){FORT3=true;try{const r=income(S,p,ctx)+extra;const val=X=>{return replyValue(X,p,ctx,oppExtraNext);};
 let ds=borders(S,p,ctx);if(!ds.length)ds=ctx.live.filter(i=>S.o[i]===p);let bd=ds[0],bv=-1e9;for(const d of ds){const U=clone(S);U.t[d]+=r;finishTurn(U,p,ctx);const v=val(U);if(v>bv){bv=v;bd=d;}}S.t[bd]+=r;rec&&rec('deploy',bd,-1,r);
 for(let g=0;g<60;g++){const opts=legalAttacks(S,p,ctx);if(!opts.length)break;const st=clone(S);greedyFortify3(st,p,ctx);const sv=val(st);let bo=null,ov=-1e9;for(const[f,w]of opts){const U=clone(S);expAttack(U,f,w);let v;if(alive(U,1-p,ctx))finishTurn(U,p,ctx);v=val(U);if(v>ov){ov=v;bo=[f,w];}}if(!bo||ov<=sv+C2.EPS)break;const a0=S.t[bo[0]]-1,d0=S.t[bo[1]];const won=attack(S,bo[0],bo[1],rng);rec&&rec('attack',bo[0],bo[1],a0,d0,won);if(!alive(S,1-p,ctx))return;}
 const af=allowedFortify(S,p,ctx);let fb=null,fv=af.must?-1e9:value2(S,p,ctx,oppExtraNext);for(const[s,w]of af.moves){const U=clone(S);doFort(U,s,w);const v=value2(U,p,ctx,oppExtraNext);if(v>fv+(af.must?0:C2.EPS)){fv=v;fb=[s,w];}}if(fb){const mv=S.t[fb[0]]-1;doFort(S,fb[0],fb[1]);rec&&rec('fortify',fb[0],fb[1],mv);}}finally{FORT3=false;}}

// ================= Seer 4: ~10x search. Opponent considers every deploy; deploy and the best attack candidates judged two turns ahead =================
function seer4Turn(S,p,ctx,rng,extra,oppExtraNext,rec){FORT3=true;const K0=C2.K,W0=C2.W;C2.K=C4.K;C2.W=C4.W;V2D=C4.D2;try{const T0=Date.now();let r=income(S,p,ctx)+extra;const val=X=>{return replyValue(X,p,ctx,oppExtraNext);};const v2=X=>{DEEPN++;return value2(X,p,ctx,oppExtraNext);};DEEPN=0;
 // BREAK_BONUS: with no attack into an opponent's bonus at BRK.P+ yet, first deploy the fewest troops that make one, next to it
 if(SEER5&&BREAK_BONUS){const bd=breakDeploy(S,p,ctx,r);if(bd){S.t[bd[0]]+=bd[1];rec&&rec('deploy',bd[0],-1,bd[1]);r-=bd[1];}}
 const cdp=r>0&&SEER5&&DEPLOY_CHAINS?chainDeploy(S,p,ctx,r,T0,val,v2):null;
 if(cdp){for(const[i,n]of cdp.dep){S.t[i]+=n;rec&&rec('deploy',i,-1,n);}}else if(r>0){let ds=borders(S,p,ctx);if(!ds.length)ds=ctx.live.filter(i=>S.o[i]===p);if(ds.length>C4.DT)ds=ds.map(d=>{const U=clone(S);U.t[d]+=r;finishTurn(U,p,ctx);return[val(U),d];}).sort((a,b)=>b[0]-a[0]).slice(0,C4.DT).map(x=>x[1]);let bd=ds[0],bv=-1e9;for(const d of ds){const U=clone(S);U.t[d]+=r;finishTurn(U,p,ctx);const v=v2(U);if(v>bv){bv=v;bd=d;}}S.t[bd]+=r;rec&&rec('deploy',bd,-1,r);}
 let nAtt=0;if(SEER5&&CHAINS){if(chainAttacks(S,p,ctx,rng,rec,T0,val,v2,cdp?cdp.plans:null))return;}else for(let g=0;g<60;g++){const opts=legalAttacks(S,p,ctx);if(!opts.length)break;const st=clone(S);greedyFortify3(st,p,ctx);
  const scored=opts.map(([f,w])=>{const U=clone(S);expAttack(U,f,w);if(alive(U,1-p,ctx))finishTurn(U,p,ctx);return{v:val(U),f,w,U};}).sort((a,b)=>b.v-a.v);
  if(scored[0].v>=100){const a0=S.t[scored[0].f]-1,d0=S.t[scored[0].w];const won=seerAttack(S,scored[0].f,scored[0].w,rng);S.cap=S.cap||(won?1:0);nAtt++;rec&&rec('attack',scored[0].f,scored[0].w,a0,d0,won);if(!alive(S,1-p,ctx))return;continue;}
  const deep=deepOK(T0);const sv=nAtt?(deep?v2(st):val(st)):-1e9;let bo=null,ov=-1e9;for(const c of scored.slice(0,deep?C4.TOP:1)){const v=deep?v2(c.U):c.v;if(v>ov){ov=v;bo=[c.f,c.w];}}
  if(!bo||(nAtt&&ov<=sv+C2.EPS))break;const a0=S.t[bo[0]]-1,d0=S.t[bo[1]];const won=seerAttack(S,bo[0],bo[1],rng);if(won)S.cap=1;nAtt++;rec&&rec('attack',bo[0],bo[1],a0,d0,won);if(!alive(S,1-p,ctx))return;}
 const af=allowedFortify(S,p,ctx);
 // a move is [s,w] (the whole stack but 1) or [s,w,n] (just n troops, from PARTIAL_FORT)
 const fortDo=(U,m)=>{if(m.length>2){U.t[m[1]]+=m[2];U.t[m[0]]-=m[2];}else doFort(U,m[0],m[1]);};
 const rank=ms=>ms.map(m=>{const U=clone(S);fortDo(U,m);return[val(U),m];}).sort((a,b)=>b[0]-a[0]).slice(0,C4.FT).map(x=>x[1]);
 let moves=af.moves.length>C4.FT?rank(af.moves):af.moves;
 if(SEER5&&PARTIAL_FORT&&!af.must){const pm=partialForts(S,p,ctx,af.moves,oppExtraNext);moves=moves.concat(pm.length>C4.FT?rank(pm):pm);}
 let gForce=false;if(SEER5&&GUARD_ENTRANCE&&!af.must){const gm=guardMoves(S,p,ctx,moves);if(gm.length){moves=gm;gForce=true;}}// GUARD_ENTRANCE: the fortify goes onto a threatened entrance
 const FV=deepOK(T0)?(SEER5&&FORT_CHAINS?(X=>{DEEPN++;return chainValue2(X,p,ctx,oppExtraNext);}):v2):val;let fb=null,fv=(af.must||gForce)?-1e9:FV(S);for(const m of moves){const U=clone(S);fortDo(U,m);const v=FV(U);if(v>fv+((af.must||gForce)?0:C2.EPS)){fv=v;fb=m;}}if(fb){const mv=fb.length>2?fb[2]:S.t[fb[0]]-1;fortDo(S,fb);rec&&rec('fortify',fb[0],fb[1],mv);}}finally{FORT3=false;C2.K=K0;C2.W=W0;V2D=1;}}
const C4={TOP:99,D2:99,K:99,DT:99,FT:99,TV:3,MS:1e12,W:[0.35,0.3,0.2,0.15]};
// lighter search for big maps, so a turn still takes seconds rather than minutes
const C4_FULL={TOP:99,D2:99,K:99,DT:99,FT:99,TV:3,MS:1e12,W:[0.35,0.3,0.2,0.15]},C4_BIG={TOP:2,D2:1,K:4,DT:3,FT:3,TV:2,MS:2500,W:[0.5,0.3,0.2]};
function useSearch(big){Object.assign(C4,big?C4_BIG:C4_FULL);}
// deep-search limit per turn: in the game, the 2.5 s clock on the big maps (C4.MS); in simulations, DEEP_BUDGET deep evaluations instead
// (set by sim/duel.js), so results don't depend on how busy the machine is. 0 = use the clock.
let DEEP_BUDGET=0,DEEPN=0;function deepOK(T0){return DEEP_BUDGET?DEEPN<DEEP_BUDGET:Date.now()-T0<C4.MS;}
function seer2Turn(S,p,ctx,rng,extra,oppExtraNext,rec){const r=income(S,p,ctx)+extra;const val=X=>{return replyValue(X,p,ctx,oppExtraNext);};
 // DEPLOY: every border territory, whole reinforcement
 let ds=borders(S,p,ctx);if(!ds.length)ds=ctx.live.filter(i=>S.o[i]===p);let bd=ds[0],bv=-1e9;for(const d of ds){const U=clone(S);U.t[d]+=r;finishTurn(U,p,ctx);const v=val(U);if(v>bv){bv=v;bd=d;}}S.t[bd]+=r;rec&&rec('deploy',bd,-1,r);
 // ATTACK: every legal blitz, one at a time, versus stopping
 for(let g=0;g<60;g++){const opts=legalAttacks(S,p,ctx);if(!opts.length)break;const st=clone(S);greedyFortify(st,p,ctx);const sv=val(st);let bo=null,ov=-1e9;for(const[f,w]of opts){const U=clone(S);expAttack(U,f,w);let v;if(alive(U,1-p,ctx))finishTurn(U,p,ctx);v=val(U);if(v>ov){ov=v;bo=[f,w];}}if(!bo||ov<=sv+C2.EPS)break;const a0=S.t[bo[0]]-1,d0=S.t[bo[1]];const won=attack(S,bo[0],bo[1],rng);rec&&rec('attack',bo[0],bo[1],a0,d0,won);if(!alive(S,1-p,ctx))return;}
 // FORTIFY: stay, or move a stack to any connected border territory
 let fb=null,fv=val(S);for(const[s,w]of fortifyMoves(S,p,ctx)){const U=clone(S);doFort(U,s,w);const v=val(U);if(v>fv+C2.EPS){fv=v;fb=[s,w];}}if(fb){const mv=S.t[fb[0]]-1;doFort(S,fb[0],fb[1]);rec&&rec('fortify',fb[0],fb[1],mv);}}



// ================= Winning sweep: if Seer can likely wipe you out this turn, it does =================
const SWEEP={N:300,FAILS:12};
function sweepPolicy(S,p,ctx,rng,rec){for(let g=0;g<80;g++){let f=-1,ft=1;for(const i of ctx.live)if(S.o[i]===p&&S.t[i]>ft&&enemyNbr(S,i,p,ctx)){ft=S.t[i];f=i;}if(f<0)return false;let w=-1,wt=1e9;for(const x of ctx.adj[f])if(S.o[x]===1-p&&S.t[x]<wt){wt=S.t[x];w=x;}const a0=S.t[f]-1,d0=S.t[w];const won=seerAttack(S,f,w,rng);if(won)S.cap=1;rec&&rec('attack',f,w,a0,d0,won);if(!alive(S,1-p,ctx))return true;}return false;}
// runs N sweeps; returns win chance and a sample of the boards left when the sweep fails
function sweepTrials(S,p,ctx,rng){let w=0;const fails=[];for(let i=0;i<SWEEP.N;i++){const T=clone(S);if(sweepPolicy(T,p,ctx,rng,null))w++;else if(fails.length<SWEEP.FAILS)fails.push(T);}return{p:w/SWEEP.N,fails};}
function sweepChance(S,p,ctx,rng){return sweepTrials(S,p,ctx,rng).p;}
// Seer 6: no fixed threshold. Sweep if P(win)*100 + (1-P)*(share after a failed sweep, after the opponent's reply) beats the best normal turn's share
function seer5Turn(S,p,ctx,rng,extra,oppExtraNext,rec){const r=income(S,p,ctx)+extra;let ds=borders(S,p,ctx);let best=-1,bp=0,bt=null;for(const d of ds){const T=clone(S);T.t[d]+=r;const tr=sweepTrials(T,p,ctx,rng);if(tr.p>bp){bp=tr.p;best=d;bt=tr;}}
 const ann=SEER5&&ANNIHILATE&&annihTrigger(S,p,ctx,r)?bestAnnih(S,p,ctx,r,rng):null;
 const finish=()=>seer4Turn(S,p,ctx,rng,-income(S,p,ctx),oppExtraNext,rec?(t,f,w,x,y,z)=>{if(!(t==='deploy'&&x===0))rec(t,f,w,x,y,z);}:null);
 const doAnn=()=>{annDeploy(S,ann.cand,rec);rec&&rec('note',-1,-1,Math.round(ann.P*100));if(annAttacks(S,p,ctx,rng,ann.cand,rec))return;return finish();};
 if(ann&&ann.P>=1)return doAnn();
 if(best<0&&!ann)return seer4Turn(S,p,ctx,rng,extra,oppExtraNext,rec);
 let sweepEV=-1e9,aEV=-1e9,normal;FORT3=true;const K0=C2.K,W0=C2.W;C2.K=C4.K;C2.W=C4.W;try{const val=X=>replyValue(X,p,ctx,oppExtraNext);
  if(best>=0){let fv=0;for(const F of bt.fails){const U=clone(F);finishTurn(U,p,ctx);fv+=val(U);}fv=bt.fails.length?fv/bt.fails.length:0;sweepEV=bp*100+(1-bp)*fv;}
  if(ann)aEV=annEV(ann,p,ctx,val);
  let cs=ds;if(cs.length>C4.DT)cs=cs.map(d=>{const U=clone(S);U.t[d]+=r;finishTurn(U,p,ctx);return[val(U),d];}).sort((a,b)=>b[0]-a[0]).slice(0,C4.DT).map(x=>x[1]);
  normal=-1e9;for(const d of cs){const U=clone(S);U.t[d]+=r;const v=val(optimiseTurn(U,p,ctx,d,val));if(v>normal)normal=v;}
 }finally{FORT3=false;C2.K=K0;C2.W=W0;}
 if(Math.max(sweepEV,aEV)<=normal)return seer4Turn(S,p,ctx,rng,extra,oppExtraNext,rec);
 if(ann&&aEV>=sweepEV)return doAnn();
 S.t[best]+=r;rec&&rec('deploy',best,-1,r);rec&&rec('note',-1,-1,Math.round(bp*100));if(sweepPolicy(S,p,ctx,rng,rec))return;
 // the sweep stalled: finish the turn normally with nothing left to deploy
 return finish();}

// ================= Dynamic map registry (maps loaded lazily from maps/*.json) =================
let LAND=[],SEA=[],WRAP=[],SH={};
const N={};
const BIG={};
const BLIZZ_CACHE={};
function bigCtx(M,blizz){const keys=M.keys,n=keys.length,ix={};keys.forEach((k,i)=>ix[k]=i);const dead=new Set(blizz.map(k=>ix[k]));const adj=[];for(let i=0;i<n;i++)adj.push([]);
 M.links.forEach(p=>{const[a,b]=p.split('-').map(s=>ix[M.pre+s]);if(dead.has(a)||dead.has(b))return;adj[a].push(b);adj[b].push(a);});
 const live=[];for(let i=0;i<n;i++)if(!dead.has(i))live.push(i);const conts=[];for(const c in M.bonus)conts.push({name:c,m:live.filter(i=>M.cont[keys[i]]===c),bonus:M.bonus[c]});
 const bc=draftBC(n,adj,live,conts,i=>M.cont[keys[i]]);
 return{blizz,adj,bc,live,conts,dist:[]};}
function bigPairs(M){const keys=M.keys,n=keys.length,out=[];for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)for(let k=j+1;k<n;k++){const c=bigCtx(M,[keys[i],keys[j],keys[k]]);if(c.conts.some(x=>x.m.length<2))continue;const seen=new Set([c.live[0]]),q=[c.live[0]];while(q.length){const v=q.shift();for(const w of c.adj[v])if(!seen.has(w)){seen.add(w);q.push(w);}}if(seen.size===c.live.length)out.push([keys[i],keys[j],keys[k]]);}return out;}
function bigPairs2(M){const keys=M.keys,n=keys.length,out=[];for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const c=bigCtx(M,[keys[i],keys[j]]);if(c.conts.some(x=>x.m.length<2))continue;const seen=new Set([c.live[0]]),q=[c.live[0]];while(q.length){const v=q.shift();for(const w of c.adj[v])if(!seen.has(w)){seen.add(w);q.push(w);}}if(seen.size===c.live.length)out.push([keys[i],keys[j]]);}return out;}
function registerMapData(m){
 if(m.type==='sw'){LAND=m.land;SEA=m.sea;WRAP=m.wrap||[];SH=m.shapes;Object.assign(N,m.nodes);return;}
 const M=Object.assign({},m);const dy=m.labelDy||32;
 M.keys.forEach(k=>{const s=M.shapes[k];N[k]=[s.x,s.y,[M.name[k]],s.x,s.y+dy,'middle'];});
 BIG[m.id]=M;
}
function getBlizzPairs(mapId){
 if(mapId==='sw')return PAIRS;
 const M=BIG[mapId];if(!M||M.noBlizz||!M.blizzCount)return[[]];
 if(!BLIZZ_CACHE[mapId])BLIZZ_CACHE[mapId]=M.blizzCount===3?bigPairs(M):bigPairs2(M);
 return BLIZZ_CACHE[mapId];
}
// opening stack equilibrium on any map: for every pair of stack spots, the exact average troop margin after both first turns, then the zero-sum mix
function placementMix(S0,ctx,first,second){const B=first,R=1-first;const own=p=>ctx.live.filter(i=>S0.o[i]===p);const BS=own(B),RS=own(R),nB=BS.length,nR=RS.length,pb=40-nB,pr=40-nR;
 const reinB=income(S0,B,ctx),reinR0=income(S0,R,ctx)+second,baseB=nB+pb+reinB;
 const sp=(from,to,opp)=>{const dist=new Array(NT).fill(-1),pred=[];for(let i=0;i<NT;i++)pred.push([]);dist[from]=0;const q=[from];while(q.length){const v=q.shift();for(const w of ctx.adj[v]){if(S0.o[w]!==opp)continue;if(dist[w]<0){dist[w]=dist[v]+1;pred[w]=[v];q.push(w);}else if(dist[w]===dist[v]+1)pred[w].push(v);}}if(dist[to]<0)return[];const out=[];(function back(v,tail){if(out.length>40)return;if(v===from){out.push([from,...tail]);return;}for(const u of pred[v])back(u,[v,...tail]);})(to,[]);return out;};
 const A=BS.map(bs=>RS.map(rs=>{const paths=sp(bs,rs,R);if(paths.length){const k=paths[0].length-1,dist=E.chain(pb+1+reinB,k,pr+1);let w=0;for(const P of paths){const rc={};for(const[m,c,p]of dist){if(rc[c]===undefined){const T={o:Int8Array.from(S0.o),t:S0.t};P.slice(1,1+c).forEach(t=>T.o[t]=B);rc[c]=income(T,R,ctx)+second;}w+=p*(baseB-(nR+pr+rc[c])+m)/paths.length;}}return w;}
  const pr2=sp(rs,bs,B),base=baseB-(nR+pr+reinR0);if(!pr2.length)return base;const d2=E.chain(pr+1+reinR0,pr2[0].length-1,pb+1+reinB);let w=0;for(const[m,c,p]of d2)w+=p*(base-m);return w;}));
 const sol=E.solveGame(A);return{B:BS,R:RS,p:sol.p.map(v=>Math.max(0,v)),q:sol.q.map(v=>Math.max(0,v)),value:sol.value};}
// ================= Two-stack opening (TWO_STACK): Seer may split its opening troops over 2 stacks =================
// Set TWO_STACK=false to go back to the single-stack opening exactly as before.
// With it on, Seer's options are every single stack as usual, plus legal 2-stack splits (bigger stack first, troops split as evenly as possible).
// Your options are single stacks, as in the single-stack solver. Same payoff as before: expected troop margin after turns 1-2.
const TWO_STACK=false;
// cluster number of each of p's territories (territories of p joined to each other)
function clusterIds(S,ctx,p){const id=new Int16Array(NT).fill(-1);let n=0;for(const s of ctx.live){if(S.o[s]!==p||id[s]>=0)continue;id[s]=n;const q=[s];for(let qi=0;qi<q.length;qi++){const v=q[qi];for(const w of ctx.adj[v])if(S.o[w]===p&&id[w]<0){id[w]=n;q.push(w);}}n++;}return id;}
// p's options for n opening troops: [[spot,troops]] singles, then [[a,big],[b,small]] pairs
// a 2nd stack at b is legal if b is in a different own cluster from a, or b can attack an enemy cluster a can't;
// and never if b can attack exactly the same enemy territories as a
function stackOptions(S,ctx,p,n,two){const op=1-p;const own=ctx.live.filter(i=>S.o[i]===p);const out=own.map(i=>[[i,n]]);if(!two)return out;
 const mine=clusterIds(S,ctx,p),theirs=clusterIds(S,ctx,op);const nb=i=>ctx.adj[i].filter(x=>S.o[x]===op).sort((x,y)=>x-y);const cl=i=>new Set(nb(i).map(x=>theirs[x]));
 const legal=(a,b)=>{if(nb(a).join()===nb(b).join())return false;if(mine[a]!==mine[b])return true;const ca=cl(a);for(const c of cl(b))if(!ca.has(c))return true;return false;};
 const big=Math.ceil(n/2),small=n-big;if(small<1)return out;
 for(const a of own)for(const b of own){if(a===b)continue;if(big===small){if(b<a)continue;if(legal(a,b)||legal(b,a))out.push([[a,big],[b,small]]);}else if(legal(a,b))out.push([[a,big],[b,small]]);}
 return out;}
// zero-sum game solver for the bigger 2-stack matrices: same LP as E.solveGame (max sum y, A'y<=1), with largest-coefficient pivoting,
// Bland's rule after degenerate pivots, and the smaller side as the LP's constraints. Returns row mix p, column mix q, value.
function solveGame2(A0){const tall=A0.length>A0[0].length;const A=tall?A0[0].map((_,j)=>A0.map(r=>-r[j])):A0;const m=A.length,n=A[0].length;let mn=Infinity;for(const r of A)for(const v of r)if(v<mn)mn=v;const shift=1-mn;const W=n+m+1;
 const T=[];for(let i=0;i<m;i++){const row=new Float64Array(W);for(let j=0;j<n;j++)row[j]=A[i][j]+shift;row[n+i]=1;row[W-1]=1;T.push(row);}const z=new Float64Array(W);for(let j=0;j<n;j++)z[j]=-1;const basis=[];for(let i=0;i<m;i++)basis.push(n+i);
 const eps=1e-9;let degen=0;for(let it=0;it<100000;it++){let e=-1;if(degen<50){let mz=-eps;for(let j=0;j<W-1;j++)if(z[j]<mz){mz=z[j];e=j;}}else{for(let j=0;j<W-1;j++)if(z[j]<-eps){e=j;break;}}if(e<0)break;
  let r=-1,best=Infinity;for(let i=0;i<m;i++){if(T[i][e]>eps){const ratio=T[i][W-1]/T[i][e];if(ratio<best-1e-12||(Math.abs(ratio-best)<=1e-12&&(r<0||basis[i]<basis[r]))){best=ratio;r=i;}}}if(r<0)throw new Error('unbounded');degen=best<1e-12?degen+1:0;
  const pv=T[r][e];const Tr=T[r];for(let j=0;j<W;j++)Tr[j]/=pv;for(let i=0;i<m;i++){if(i===r)continue;const f=T[i][e];if(f===0)continue;const Ti=T[i];for(let j=0;j<W;j++)Ti[j]-=f*Tr[j];}const f=z[e];for(let j=0;j<W;j++)z[j]-=f*Tr[j];basis[r]=e;}
 const y=new Array(n).fill(0);basis.forEach((b,i)=>{if(b<n)y[b]=T[i][W-1];});const sy=y.reduce((a,b)=>a+b,0);const v=1/sy;const q=y.map(t=>Math.max(0,t*v));const p=[];for(let i=0;i<m;i++)p.push(Math.max(0,z[n+i]*v));
 const nz=a=>{const s=a.reduce((x,y)=>x+y,0);return a.map(x=>x/s);};return tall?{p:nz(q),q:nz(p),value:-(v-shift)}:{p:nz(p),q:nz(q),value:v-shift};}
function placementMix2(S0,ctx,first,second,seer){PBC.clear();const B=first,R=1-first;const own=p=>ctx.live.filter(i=>S0.o[i]===p);const nB=own(B).length,nR=own(R).length,pb=40-nB,pr=40-nR;
 const reinB=income(S0,B,ctx),reinR0=income(S0,R,ctx)+second,baseB=nB+pb+reinB;
 const BO=stackOptions(S0,ctx,B,pb,TWO_STACK&&seer===B),RO=stackOptions(S0,ctx,R,pr,TWO_STACK&&seer===R);
 // all shortest paths from one stack to an enemy stack through territories of opp, not passing through the enemy's other stack
 const spC=new Map();const sp=(from,to,opp,block)=>{const key=from+'|'+to+'|'+block;if(spC.has(key))return spC.get(key);const dist=new Array(NT).fill(-1),pred=[];for(let i=0;i<NT;i++)pred.push([]);dist[from]=0;const q=[from];while(q.length){const v=q.shift();for(const w of ctx.adj[v]){if(S0.o[w]!==opp||(block>=0&&w===block&&w!==to))continue;if(dist[w]<0){dist[w]=dist[v]+1;pred[w]=[v];q.push(w);}else if(dist[w]===dist[v]+1)pred[w].push(v);}}let out=[];if(dist[to]>=0)(function back(v,tail){if(out.length>40)return;if(v===from){out.push([from,...tail]);return;}for(const u of pred[v])back(u,[v,...tail]);})(to,[]);spC.set(key,out);return out;};
 const chC=new Map();const ch=(T,k,D)=>{const key=T+'|'+k+'|'+D;if(!chC.has(key))chC.set(key,E.chain(T,k,D));return chC.get(key);};
 const other=(st,i)=>st.length>1?st[1-i][0]:-1;
 // B charges first if any B stack has a path to an R stack, choosing the best stack and target; otherwise R charges, choosing its best
 const cell=(BS,RS)=>{let best=null;
  BS.forEach(([bs,tb])=>RS.forEach(([rs,tr],j)=>{const paths=sp(bs,rs,R,other(RS,j));if(!paths.length)return;const k=paths[0].length-1,dist=ch(tb+1+reinB,k,tr+1);let w=0;for(const P of paths){const rc={};for(const[m,c,p]of dist){if(rc[c]===undefined){const T={o:Int8Array.from(S0.o),t:S0.t};P.slice(1,1+c).forEach(t=>T.o[t]=B);rc[c]=income(T,R,ctx)+second;}w+=p*(baseB-(nR+pr+rc[c])+m)/paths.length;}}if(best===null||w>best)best=w;}));
  if(best!==null)return best;const base=baseB-(nR+pr+reinR0);
  // no B path: B deploys on one stack, then R hits whichever B stack is worst for B
  let bv=null;BS.forEach((_,d)=>{let worst=null;RS.forEach(([rs,tr])=>BS.forEach(([bs,tb],i)=>{const P=sp(rs,bs,B,other(BS,i));if(!P.length)return;const d2=ch(tr+1+reinR0,P[0].length-1,tb+1+(i===d?reinB:0));let w=0;for(const[m,c,p]of d2)w+=p*(base-m);if(worst===null||w<worst)worst=w;}));const v=worst===null?base:worst;if(bv===null||v>bv)bv=v;});return bv;};
 const OPEN=SEER5&&OPEN_BONUS,cellF=(bs,rs)=>OPEN?openValue(S0,ctx,B,R,bs,rs,second):cell(bs,rs);
 const A=BO.map(bs=>RO.map(rs=>cellF(bs,rs)));
 // OPEN_TWO: also try half-and-half openings for Seer, built from its best single spots
 if(OPEN&&OPEN_TWO&&!TWO_STACK&&(seer===B||seer===R)){const iB=seer===B,n=iB?pb:pr,big=Math.ceil(n/2),small=n-big;
  if(small>=1){const singles=iB?BO.map((o,k)=>[A[k].reduce((x,y)=>x+y,0)/A[k].length,o[0][0]]):RO.map((o,k)=>[-A.reduce((x,r)=>x+r[k],0)/A.length,o[0][0]]);
   const top=singles.sort((x,y)=>y[0]-x[0]).slice(0,OPB.TOP2).map(x=>x[1]);
   for(let x=0;x<top.length;x++)for(let y=x+1;y<top.length;y++){if(!openPairOK(S0,ctx,seer,top[x],top[y]))continue;const o=[[top[x],big],[top[y],small]];
    if(iB){BO.push(o);A.push(RO.map(rs=>cellF(o,rs)));}else{RO.push(o);A.forEach((row,k)=>row.push(cellF(BO[k],o)));}}
   // OPEN_THREE: three stacks from the OPB.TOP3 best single spots, every pair passing openPairOK, split as evenly as possible
   if(OPEN_THREE&&Math.floor(n/3)>=1){const t3=top.slice(0,OPB.TOP3),q3=Math.floor(n/3),rm=n-3*q3,sz=[q3+(rm>0?1:0),q3+(rm>1?1:0),q3];
    for(let x=0;x<t3.length;x++)for(let y=x+1;y<t3.length;y++)for(let z=y+1;z<t3.length;z++){if(!openPairOK(S0,ctx,seer,t3[x],t3[y])||!openPairOK(S0,ctx,seer,t3[x],t3[z])||!openPairOK(S0,ctx,seer,t3[y],t3[z]))continue;
     const o=[[t3[x],sz[0]],[t3[y],sz[1]],[t3[z],sz[2]]];if(iB){BO.push(o);A.push(RO.map(rs=>cellF(o,rs)));}else{RO.push(o);A.forEach((row,k)=>row.push(cellF(BO[k],o)));}}}}}
 // OPP_SPREAD: the opponent's two- and three-stack openings, from its OPB.OPP best single spots
 if(OPEN&&OPP_SPREAD&&!TWO_STACK&&(seer===B||seer===R)){const oB=seer!==B,opp=oB?B:R,n=oB?pb:pr;
  const singles=oB?BO.map((o,k)=>o.length===1?[A[k].reduce((x,y)=>x+y,0)/A[k].length,o[0][0]]:null).filter(Boolean):RO.map((o,k)=>o.length===1?[-A.reduce((x,r)=>x+r[k],0)/A.length,o[0][0]]:null).filter(Boolean);
  const top=singles.sort((a,b)=>b[0]-a[0]).slice(0,OPB.OPP).map(x=>x[1]);
  const addO=o=>{if(oB){BO.push(o);A.push(RO.map(rs=>cellF(o,rs)));}else{RO.push(o);A.forEach((row,k)=>row.push(cellF(BO[k],o)));}};
  const b2=Math.ceil(n/2),s2=n-b2;if(s2>=1)for(let x=0;x<top.length;x++)for(let y=x+1;y<top.length;y++)addO([[top[x],b2],[top[y],s2]]);
  const q3=Math.floor(n/3),rm=n-3*q3;if(OPEN_THREE&&q3>=1)for(let x=0;x<top.length;x++)for(let y=x+1;y<top.length;y++)for(let z=y+1;z<top.length;z++)addO([[top[x],q3+(rm>0?1:0)],[top[y],q3+(rm>1?1:0)],[top[z],q3]]);}
 const sol=solveGame2(A);return{B:BO,R:RO,p:sol.p.map(v=>Math.max(0,v)),q:sol.q.map(v=>Math.max(0,v)),value:sol.value,A};}
// ================= Seer 5 (SEER5): the chain method for deploy, attacks and fortify =================
// SEER5=true is Seer 5: deploys, attacks and fortifies use attack chains, as set by DEPLOY_CHAINS, CHAINS and FORT_CHAINS below.
// SEER5=false is Seer 4: none of the three uses chains, whatever those switches say (single-battle attacks, all-in deploy judged with
// the quick finish, fortify judged with value2). Card trades, the winning sweep, the draft and the opening are the same in both.
const SEER5=true;
// ================= Attack chains (CHAINS): Seer picks whole attack plans instead of one attack at a time =================
// Set CHAINS=false to go back to choosing attacks one at a time exactly as before.
// A plan is a list of steps [from, to, move]: move -1 = the whole surviving stack moves in; a number = move just that many
// (at least 3, or all survivors if fewer) and keep the rest behind for further attacks.
const CHAINS=true;
const CH={SRC:2};function planSrcN(){return SEER5&&SRC_WIDE&&C4.MS<1e11?3:CH.SRC;}// stacks considered as chain starts: Seer's biggest border stacks
// cheapest routes from the source territories through enemy territory only: fewest steps, then fewest defenders
function enemyPaths(S,p,ctx,srcs,block){const op=1-p;const dist=new Float64Array(NT).fill(Infinity),prev=new Int16Array(NT).fill(-1),done=new Uint8Array(NT);
 // Dijkstra with a binary heap on (distance, position in ctx.live): the same node order as scanning ctx.live for the smallest distance
 let rank=ctx._rank;if(!rank){rank=ctx._rank=new Int16Array(NT).fill(32767);ctx.live.forEach((i,k)=>rank[i]=k);}
 const hk=[],hv=[];const push=(key,v)=>{let i=hk.length;hk.push(key);hv.push(v);while(i>0){const pa=(i-1)>>1;if(hk[pa]<=key)break;hk[i]=hk[pa];hv[i]=hv[pa];i=pa;}hk[i]=key;hv[i]=v;};
 const pop=()=>{const v=hv[0],lk=hk.pop(),lv=hv.pop();const n=hk.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&hk[c+1]<hk[c])c++;if(hk[c]>=lk)break;hk[i]=hk[c];hv[i]=hv[c];i=c;}hk[i]=lk;hv[i]=lv;}return v;};
 for(const s of srcs){dist[s]=0;}for(const i of ctx.live)if(dist[i]===0)push(rank[i],i);
 while(hk.length){const v=pop();if(done[v])continue;done[v]=1;const bd=dist[v];for(const w of ctx.adj[v]){if(S.o[w]!==op||(block&&block.has(w)))continue;const nd=bd+1000+S.t[w];if(nd<dist[w]){dist[w]=nd;prev[w]=v;push(nd*32768+rank[w],w);}}}
 return{dist,prev};}
function pathTo(D,t){const out=[];for(let v=t;v>=0;v=D.prev[v])out.unshift(v);return out;}
function nearestIn(set,D){let b=-1;for(const i of set)if(D.dist[i]<Infinity&&(b<0||D.dist[i]<D.dist[b]))b=i;return b;}
// play a plan with expected battle outcomes; stops before the first attack expected to fail (force: still make a failing first attack)
// split sizes in a plan step: -1 = move everything, -2 = half (SPLIT_HALF), n = move n (at least the minimum)
function splitM(mv,a){return mv===-1?a:mv===-2?Math.max(Math.min(3,a),Math.round((a+1)/2)):mv===-3?Math.max(Math.min(3,a),a-7):Math.max(Math.min(3,a),Math.min(mv,a));}// -3: leave 8 on the source (SPLIT8)
function simChain(S0,p,ctx,steps,force){const S=clone(S0);let n=0;for(const[f,w,mv]of steps){if(S.o[f]!==p||S.t[f]<2||S.o[w]!==1-p)break;const x=EX(S.t[f]-1,S.t[w]);if(x.p<0.5){if(force&&n===0){n++;S.t[f]=1;S.t[w]=x.d;}break;}n++;S.cap=1;S.o[w]=p;const m=splitM(mv,x.a);S.t[w]=m;S.t[f]=1+x.a-m;if(!alive(S,1-p,ctx))break;}return{S,n};}
// conquer every territory in nodes from s with the fewest splits: a spanning tree with the fewest dead ends (DFS trees, several orders),
// the main stack follows the heaviest branch, and each side branch gets only the troops it needs (3 for a dead end)
function treePlan(S,p,ctx,s,nodes,sure){const nb=v=>ctx.adj[v].filter(w=>nodes.has(w));const rng=rngMk(7);let best=null,bl=1e9;
 for(let tr=0;tr<12;tr++){const kids=new Map(),seen=new Set([s]);const dfs=v=>{kids.set(v,[]);let c=nb(v).filter(w=>!seen.has(w));if(tr===0){const free=x=>nb(x).filter(y=>!seen.has(y)).length;c.sort((a,b)=>free(a)-free(b)||a-b);}else{for(let i=c.length-1;i>0;i--){const j=(rng()*(i+1))|0;[c[i],c[j]]=[c[j],c[i]];}}for(const w of c){if(seen.has(w))continue;seen.add(w);kids.get(v).push(w);dfs(w);}};dfs(s);
  let leaves=0;for(const[v,k]of kids)if(v!==s&&!k.length)leaves++;if(leaves<bl){bl=leaves;best=kids;}}
 const kids=best,hwM=new Map();const hw=v=>{if(hwM.has(v))return hwM.get(v);let m=0;for(const c of kids.get(v))m=Math.max(m,hw(c));m+=v===s?0:S.t[v];hwM.set(v,m);return m;};
 const emit=(v,out)=>{const ks=kids.get(v).slice().sort((a,b)=>hw(a)-hw(b)||b-a);const main=ks.pop();for(const c of ks){out.push([v,c,need(c)]);emit(c,out);}if(main!==undefined){out.push([v,main,-1]);emit(main,out);}return out;};
 const need=c=>{if(!kids.get(c).length)return 3;const sub=emit(c,[]);const ok=m=>{const T=clone(S);T.o[c]=p;T.t[c]=m;return sure?simSure(T,p,ctx,sub):simChain(T,p,ctx,sub).n===sub.length;};if(!ok(999))return 9999;let lo=3,hi=999;while(lo<hi){const mid=(lo+hi)>>1;if(ok(mid))hi=mid;else lo=mid+1;}return lo;};
 return emit(s,[]);}
function chainPlans(S,p,ctx,opt){const op=1-p,plans=[],sure=!!(opt&&opt.sure);
 const srcs=opt&&opt.srcs?opt.srcs:ctx.live.filter(i=>S.o[i]===p&&S.t[i]>=2&&enemyNbr(S,i,p,ctx)).sort((a,b)=>S.t[b]-S.t[a]).slice(0,planSrcN());
 const held=ctx.conts.filter(ct=>ct.m.length&&ct.m.every(i=>S.o[i]===op));
 let stk=-1;for(const i of ctx.live)if(S.o[i]===op&&(stk<0||S.t[i]>S.t[stk]))stk=i;
 const opCl=clusterIds(S,ctx,op);const enemyIn=ct=>ct.m.filter(i=>S.o[i]===op);const conq=ctx.conts.filter(ct=>enemyIn(ct).length);
 for(const s of srcs){const D=enemyPaths(S,p,ctx,[s]);
  const addPath=P=>{const st=[];for(let i=1;i<P.length;i++)st.push([P[i-1],P[i],-1]);if(st.length)plans.push(st);};
  const addTree=nodes=>{if(nodes&&nodes.size)plans.push(treePlan(S,p,ctx,s,nodes,sure));};
  // 1. shortest path to break one of their bonuses, or two in a row
  for(const A of held){const a=nearestIn(A.m,D);if(a<0)continue;const PA=pathTo(D,a);addPath(PA);
   for(const B of held){if(B===A)continue;const D2=enemyPaths(S,p,ctx,[a],new Set(PA));const b=nearestIn(B.m,D2);if(b>=0)addPath(PA.concat(pathTo(D2,b).slice(1)));}}
  // 2. shortest path to their stack, blitzing it
  if(stk>=0&&D.dist[stk]<Infinity)addPath(pathTo(D,stk));
  // 3. fewest splits to conquer a bonus, two bonuses, or a whole cluster of theirs
  const steiner=req=>{const nodes=new Set(),tree=[s];let left=req.slice();while(left.length){const Dx=enemyPaths(S,p,ctx,tree);const t=nearestIn(left,Dx);if(t<0)return null;for(const v of pathTo(Dx,t))if(v!==s&&!nodes.has(v)){nodes.add(v);tree.push(v);}left=left.filter(i=>!nodes.has(i));}return nodes;};
  for(const A of conq)addTree(steiner(enemyIn(A)));
  if(!(opt&&opt.noPairs))for(let i=0;i<conq.length;i++)for(let j=i+1;j<conq.length;j++)addTree(steiner(enemyIn(conq[i]).concat(enemyIn(conq[j]))));
  for(const c of new Set(ctx.adj[s].filter(w=>S.o[w]===op).map(w=>opCl[w]))){const cl=ctx.live.filter(i=>S.o[i]===op&&opCl[i]===c);addTree(new Set(cl));
   // 4. the same cluster except their bottlenecks: their stack and the territories of theirs next to it, which would open their stack
   if(stk>=0&&opCl[stk]===c){const ex=new Set(ctx.adj[stk].filter(w=>S.o[w]===op));ex.add(stk);const rest=new Set(cl.filter(i=>!ex.has(i)));const R=new Set(),q=[s];while(q.length){const v=q.shift();for(const w of ctx.adj[v])if(rest.has(w)&&!R.has(w)){R.add(w);q.push(w);}}addTree(R);}}
  // MULTI_BREAK: break three or more of their bonuses in one plan (the nearest territory of each, fewest splits), and break one of theirs
  // while completing one of Seer's (a bonus where Seer already holds at least half and needs at most MB.E more territories)
  if(SEER5&&MULTI_BREAK&&!(opt&&opt.noPairs)){const tg=held.map(A=>nearestIn(A.m,D)).filter(a=>a>=0).sort((x,y)=>D.dist[x]-D.dist[y]).slice(0,MB.N);
   if(tg.length>=3){for(let i=0;i<tg.length;i++)for(let j=i+1;j<tg.length;j++)for(let k=j+1;k<tg.length;k++)addTree(steiner([tg[i],tg[j],tg[k]]));if(tg.length>3)addTree(steiner(tg));}
   const mine=ctx.conts.filter(ct=>{const e=enemyIn(ct).length;return e>0&&e<=MB.E&&ct.m.length-e>=e;});
   for(const a of tg)for(const C of mine)if(!C.m.includes(a))addTree(steiner([a].concat(enemyIn(C))));}
  // FORTRESS: take a bonus (or two neighbouring bonuses) and its bottlenecks, the fewest-needed areas first; a bottleneck the plan
  // doesn't attack onward from keeps a guard big enough to hold for sure against the opponent's next deploy
  if(SEER5&&FORTRESS&&!(opt&&opt.noPairs)){const H=sureHold(income(S,op,ctx));
   const cand=fortresses(ctx).map(F=>({F,req:[...F.R,...F.cut].filter(i=>S.o[i]===op)})).filter(x=>x.req.length&&x.req.length<=FZ.REQ).sort((a,b)=>a.req.length-b.req.length).slice(0,FZ.N);
   for(const{F,req}of cand){const nodes=steiner(req);if(!nodes||!nodes.size)continue;const pl=treePlan(S,p,ctx,s,nodes,sure);
    for(let k=0;k<pl.length;k++){const w=pl[k][1];if(!F.cutSet.has(w)||pl.slice(k+1).some(x=>x[0]===w))continue;if(pl[k][2]>=0)pl[k][2]=Math.max(pl[k][2],H);}
    plans.push(pl);}}}
 // 5. just one territory for a card, if nothing has been taken yet this turn (move in the minimum, keep the stack)
 if(!S.cap)for(const[f,w]of legalAttacks(S,p,ctx))if((!opt||!opt.srcs||srcs.includes(f))&&EX(S.t[f]-1,S.t[w]).p>=0.5)plans.push([[f,w,3]]);
 return plans;}
// Seer's attack phase with chains: score every plan (expected outcomes, then the usual forced unblocking), judge the best ones deeper,
// play the best plan for real, and plan again after it ends or an attack fails. Returns true if the opponent is eliminated.
function chainAttacks(S,p,ctx,rng,rec,T0,val,v2,extra){let nAtt=0,brkTried=false;
 for(let g=0;g<60;g++){const legal=legalAttacks(S,p,ctx);if(!legal.length)break;
  const seen=new Set(),cands=[];const add=(pl,force)=>{const r=simChain(S,p,ctx,pl,force);if(!r.n)return;const U=r.S;if(alive(U,1-p,ctx))greedyFortify3(U,p,ctx);const key=U.o.join()+'|'+U.t.join();if(seen.has(key))return;seen.add(key);cands.push({steps:pl.slice(0,r.n),U,v:val(U),ml:!!pl.minLast&&r.n===pl.length});};
  for(const pl of(SEER5&&SPLIT_HOLD?holdVariants(S,p,ctx,chainPlans(S,p,ctx)):chainPlans(S,p,ctx)))add(pl,false);if(extra&&(g===0||(SEER5&&DEPLOY_THREE)))for(const pl of extra)add(pl,false);
  if(!cands.length&&!nAtt&&!(SEER5&&NO_FORCED_ATTACK))for(const[f,w]of legal)add([[f,w,-1]],true);// at least one attack per turn (unless NO_FORCED_ATTACK)
  if(!cands.length)break;cands.sort((a,b)=>b.v-a.v);
  const deep=deepOK(T0),mayStop=nAtt||(SEER5&&NO_FORCED_ATTACK);let sv=-1e9;if(mayStop){const st=clone(S);greedyFortify3(st,p,ctx);sv=deep?v2(st):val(st);}
  let bo=null,ov=-1e9;for(const c of cands.slice(0,deep?C4.TOP:1)){const v=(deep?v2(c.U):c.v)+(c.ml?MLB:0);if(v>ov){ov=v;bo=c;}}
  // annihilation within reach mid-turn: take a 100% elimination at once; otherwise take it if its expected value beats the best plan and stopping
  if(SEER5&&ANNIHILATE&&annihTrigger(S,p,ctx,0)){const an=bestAnnih(S,p,ctx,0,rng);if(an&&(an.P>=1||annEV(an,p,ctx,val)>Math.max(ov,sv))){rec&&rec('note',-1,-1,Math.round(an.P*100));const done=annAttacks(S,p,ctx,rng,an.cand,rec);nAtt++;if(done)return true;continue;}}
  // BREAK_BONUS: until Seer has attacked into a bonus the opponent holds this turn, a plan starting with such an attack (BRK.P+ to win) comes first
  const EB=SEER5&&BREAK_BONUS?enemyBonusTerr(S,p,ctx):null;let forced=false;
  if(EB&&EB.size&&!brkTried){const ok=legal.filter(([f,w])=>EB.has(w)&&bbBattle(S.t[f]-1,S.t[w]).p>=BRK.P);
   if(ok.length&&!(bo&&EB.has(bo.steps[0][1]))){let bb=null,bv=-1e9;const isOk=st=>ok.some(([f,w])=>f===st[0]&&w===st[1]);
    for(const c of cands)if(c.steps.length&&isOk(c.steps[0])){const v=deep?v2(c.U):c.v;if(v>bv){bv=v;bb=c;}}
    if(!bb)for(const[f,w]of ok){const r=simChain(S,p,ctx,[[f,w,-1]]);if(!r.n)continue;const U=r.S;if(alive(U,1-p,ctx))greedyFortify3(U,p,ctx);const v=deep?v2(U):val(U);if(v>bv){bv=v;bb={steps:[[f,w,-1]],U};}}
    if(bb){bo=bb;ov=bv;forced=true;}}}
  if(!bo||(!forced&&mayStop&&ov<=sv+C2.EPS))break;
  for(const[f,w,mv]of bo.steps){if(S.o[f]!==p||S.t[f]<2||S.o[w]!==1-p)break;if(EB&&EB.has(w))brkTried=true;const a0=S.t[f]-1,d0=S.t[w];const won=seerAttack(S,f,w,rng);if(won){S.cap=1;if(mv>=0||mv===-2||mv===-3){const a=S.t[w],m=splitM(mv,a);S.t[w]=m;S.t[f]=1+a-m;}}nAtt++;rec&&rec('attack',f,w,a0,d0,won);if(!alive(S,1-p,ctx))return true;if(!won)break;}}
 return false;}

// ================= Deploy for attack chains (DEPLOY_CHAINS): deploy choices come from attack chains =================
// Set DEPLOY_CHAINS=false to go back to deploying everything on the best single border territory, as before.
// For every border territory d and every attack chain starting there, two deploys are considered:
//  - all reinforcements on d;
//  - only the minimum that makes the chain a 100% certainty under Balanced Blitz (minSureDeploy), with the rest on another border territory.
const DEPLOY_CHAINS=true;
const DCH={ALT:2,SCREEN:12,DEEP_BIG:3,DEEP_SMALL:6,PAIR:8};
// DEPLOY_THREE (with DEPLOY_CHAINS): also deploy in up to 3 places - the exact minimum for one plan on one stack, the exact minimum for a
// second plan on another, the rest on the best other border territory. Pairs come from the DCH.PAIR most promising single plans.
// Set DEPLOY_THREE=false for at most 2 places, as before.
const DEPLOY_THREE=true;// other spots tried for the rest; options scored two turns ahead; options judged deeper
// 100% under Balanced Blitz: a battle is sure when BB gives the defender no chance at all (BB rounds a raw hold chance of 5% or less to 0).
// Worst case = the fewest attacker survivors BB still allows.
function sureWin(a,d,cap){if(a<1)return 0;const b=bbBattle(a,d,cap);if(b.p<1-1e-9)return 0;for(let i=1;i<=a;i++)if(b.w[i]>0)return i;return 0;}
// play a plan assuming the worst case at every battle; true if every step is certain
function simSure(S0,p,ctx,steps){const S=clone(S0);for(const[f,w,mv]of steps){if(S.o[f]!==p||S.t[f]<2||S.o[w]!==1-p)return false;const s=sureWin(S.t[f]-1,S.t[w]);if(!s)return false;S.o[w]=p;const m=splitM(mv,s);S.t[w]=m;S.t[f]=1+s-m;}return true;}
// minimum extra troops on src that make the whole plan certain (splits included: a split's move is the minimum that makes its own
// branch certain, worked out the same way when the plan is built in sure mode); null if more than max would be needed.
// More troops never hurt, so a binary search over the deploy finds the minimum.
function minSureDeploy(S,p,ctx,src,steps,max){const ok=x=>{const T=clone(S);T.t[src]+=x;return simSure(T,p,ctx,steps);};if(!ok(max))return null;let lo=0,hi=max;while(lo<hi){const mid=(lo+hi)>>1;if(ok(mid))hi=mid;else lo=mid+1;}return lo;}
// ---- BONUS_OPT ----
// enemy territories to conquer from s so that every territory in req is taken (fewest new territories, nearest first)
function steinerNodes(S,p,ctx,s,req){const nodes=new Set(),tree=[s];let left=req.filter(i=>S.o[i]===1-p);while(left.length){const D=enemyPaths(S,p,ctx,tree);const t=nearestIn(left,D);if(t<0)return null;for(const v of pathTo(D,t))if(v!==s&&!nodes.has(v)){nodes.add(v);tree.push(v);}left=left.filter(i=>!nodes.has(i));}return nodes;}
// a plan from s conquering nodes, whose main stack ends on b: side branches get the minimum that makes them certain (sure) or expected to finish
function spinePlan(S,p,ctx,s,nodes,b,sure){const par=new Map([[s,-1]]),q=[s];for(let k=0;k<q.length;k++){const v=q[k];for(const w of ctx.adj[v])if(nodes.has(w)&&!par.has(w)){par.set(w,v);q.push(w);}}
 if(!par.has(b))return null;for(const v of nodes)if(!par.has(v))return null;
 const kids=new Map();for(const v of q)kids.set(v,[]);for(const v of nodes)kids.get(par.get(v)).push(v);
 const spine=new Set();for(let v=b;v!==-1;v=par.get(v))spine.add(v);
 const hwM=new Map(),hw=v=>{if(hwM.has(v))return hwM.get(v);let m=0;for(const c of kids.get(v))m=Math.max(m,hw(c));m+=S.t[v];hwM.set(v,m);return m;};
 const emitSub=(v,out)=>{const ks=kids.get(v).slice().sort((a,c)=>hw(a)-hw(c)||c-a);const main=ks.pop();for(const c of ks){out.push([v,c,need(c)]);emitSub(c,out);}if(main!==undefined){out.push([v,main,-1]);emitSub(main,out);}return out;};
 const need=c=>{if(!kids.get(c).length)return 3;const sub=emitSub(c,[]);const ok=m=>{const T=clone(S);T.o[c]=p;T.t[c]=m;return sure?simSure(T,p,ctx,sub):simChain(T,p,ctx,sub).n===sub.length;};if(!ok(999))return 9999;let lo=3,hi=999;while(lo<hi){const mid=(lo+hi)>>1;if(ok(mid))hi=mid;else lo=mid+1;}return lo;};
 const out=[];let v=s;while(v!==b){const ks=kids.get(v),nx=ks.find(c=>spine.has(c));for(const c of ks)if(c!==nx){out.push([v,c,need(c)]);emitSub(c,out);}out.push([v,nx,-1]);v=nx;}
 for(const c of kids.get(b)){out.push([b,c,need(c)]);emitSub(c,out);}return out;}
// enemy troops that can reach b next turn: next to it, and half of those one step further
function threatAt(S,p,ctx,b){let t=0;for(const x of ctx.adj[b]){if(S.o[x]===1-p)t+=S.t[x];for(const y of ctx.adj[x])if(y!==b&&S.o[y]===1-p)t+=0.5*S.t[y];}return t;}
// the deploy options: the most bonus troops taken, and the most without opening the opponent's trapped stack
function bonusOpt(S,p,ctx,r){const op=1-p,srcs=borders(S,p,ctx);if(!srcs.length)return[];
 const trapped=ctx.live.filter(i=>S.o[i]===op&&S.t[i]>=4&&!ctx.adj[i].some(j=>S.o[j]===p));const blockers=new Set();for(const i of trapped)for(const j of ctx.adj[i])if(S.o[j]===op)blockers.add(j);
 const fz=typeof fortresses==='function'?fortresses(ctx):[];const items=[];
 for(const ct of ctx.conts){if(!ct.m.length||!ct.bonus||ct.m.every(i=>S.o[i]===p))continue;const req=ct.m.filter(i=>S.o[i]===op);if(!req.length)continue;
  // border territories of the bonus once taken (they face territory Seer doesn't hold), most threatened first, plus the bottleneck in front
  const bs=ct.m.filter(i=>ctx.adj[i].some(j=>!ct.m.includes(j)&&ctx.adj[j].length&&S.o[j]!==p)).sort((a,c)=>threatAt(S,p,ctx,c)-threatAt(S,p,ctx,a)).slice(0,BO2.B);
  for(const F of fz)if(F.conts.length===1&&F.conts[0]===ct)for(const c of F.cut)if(!ct.m.includes(c)&&S.o[c]===op&&!bs.includes(c))bs.push(c);
  if(!bs.length)bs.push(req[0]);
  const near=srcs.map(s0=>{const n=steinerNodes(S,p,ctx,s0,req);return n?{s0,n}:null;}).filter(Boolean).sort((a,c)=>a.n.size-c.n.size||S.t[c.s0]-S.t[a.s0]).slice(0,BO2.SRC);
  for(const{s0}of near)for(const b of bs){const nodes=steinerNodes(S,p,ctx,s0,S.o[b]===op?req.concat([b]):req);if(!nodes)continue;
   for(const sure of[true,false]){const plan=spinePlan(S,p,ctx,s0,nodes,S.o[b]===op?b:[...nodes].pop(),sure);if(!plan||plan.some(st=>st[2]>=9999))continue;
    const x=sure?minSureDeploy(S,p,ctx,s0,plan,r):expDeploy(S,p,ctx,s0,plan,r);if(x===null)continue;
    items.push({bonus:ct.bonus,src:s0,plan,x,terr:new Set([...nodes,s0]),thr:threatAt(S,p,ctx,b),open:[...nodes].some(v=>blockers.has(v))});break;}}}
 const out=[];
 for(const safe of[false,true]){const its=items.filter(it=>!safe||!it.open).sort((a,c)=>c.bonus/(c.x+1)-a.bonus/(a.x+1)).slice(0,BO2.ITEMS);let best=null;const cur=[];
  const rec=(i,bud,val,used,srcU)=>{if(cur.length&&(!best||val>best.val||(val===best.val&&r-bud<best.cost)))best={val,cost:r-bud,set:cur.slice()};if(cur.length>=BO2.DEPTH)return;
   for(let j=i;j<its.length;j++){const it=its[j];if(it.x>bud||srcU.has(it.src))continue;let clash=false;for(const t of it.terr)if(used.has(t)){clash=true;break;}if(clash)continue;
    cur.push(it);const u2=new Set(used);it.terr.forEach(t=>u2.add(t));const s2=new Set(srcU);s2.add(it.src);rec(j+1,bud-it.x,val+it.bonus,u2,s2);cur.pop();}};
  rec(0,r,0,new Set(),new Set());if(!best)continue;
  const dm=new Map();for(const it of best.set)dm.set(it.src,(dm.get(it.src)||0)+it.x);const rest=r-best.cost;if(rest>0){const top=best.set.slice().sort((a,c)=>c.thr-a.thr)[0];dm.set(top.src,(dm.get(top.src)||0)+rest);}
  out.push({dep:[...dm].filter(([,n])=>n>0),plans:best.set.map(it=>it.plan),bonus:best.val,safe});}
 return out;}
function chainDeploy(S,p,ctx,r,T0,val,v2){let ds=borders(S,p,ctx);if(!ds.length)return null;
 // other spots for the rest of a minimum deploy: the best border territories for a plain all-in deploy, by quick share
 const quick=ds.map(e=>{const U=clone(S);U.t[e]+=r;finishTurn(U,p,ctx);return[leaf(U,p,ctx),e];}).sort((a,b)=>b[0]-a[0]).map(x=>x[1]);
 const opts=[],seen=new Set();
 const add=(dep,plan,plans,force)=>{const U=clone(S);for(const[i,n]of dep)U.t[i]+=n;const sim=simChain(U,p,ctx,plan);if(!sim.n)return;const V=sim.S;if(alive(V,1-p,ctx))greedyFortify3(V,p,ctx);const key=V.o.join()+'|'+V.t.join();if(seen.has(key)){if(force){const o=opts.find(o=>o.key===key);if(o)o.force=true;}return;}seen.add(key);opts.push({dep,plan:plan.slice(0,sim.n),plans:plans||[plan],V,q:leaf(V,p,ctx),key,force:!!force});};
 const mins=[];
 for(const d of ds){const T=clone(S);T.t[d]+=r;for(const plan of chainPlans(T,p,ctx,{srcs:[d],sure:true})){add([[d,r]],plan);const x=minSureDeploy(S,p,ctx,d,plan,r);if(x===null||x>=r)continue;
   for(const e of quick.filter(e=>e!==d).slice(0,DCH.ALT))add(x?[[d,x],[e,r-x]]:[[e,r]],plan);
   if(DEPLOY_THREE){const U=clone(S);U.t[d]+=x;const sim=simChain(U,p,ctx,plan);mins.push({d,x,plan,q:leaf(sim.S,p,ctx)});}}}
 // DEPLOY_THREE: two plans' exact minimums on two different stacks, the rest on the best other border territory (up to 3 places)
 if(DEPLOY_THREE){mins.sort((a,b)=>b.q-a.q);const top=mins.slice(0,DCH.PAIR);for(let a=0;a<top.length;a++)for(let b=a+1;b<top.length;b++){const A=top[a],B=top[b];if(A.d===B.d||A.x+B.x>r)continue;
   const rest=r-A.x-B.x,f=quick.find(e=>e!==A.d&&e!==B.d),dep=[];if(A.x)dep.push([A.d,A.x]);if(B.x)dep.push([B.d,B.x]);if(rest>0){if(f===undefined)continue;dep.push([f,rest]);}add(dep,A.plan.concat(B.plan),[A.plan,B.plan]);}}
 // MULTI_FRONT: several plans at once, each with its exact minimum deploy, picked greedily (by gain per troop, and by gain)
 if(SEER5&&MULTI_FRONT&&DEPLOY_THREE&&mins.length>1){const pool=[];for(const m of mins){const U=clone(S);U.t[m.d]+=m.x;const g=m.q-leaf(U,p,ctx);if(g>0)pool.push({m,g,terr:new Set(m.plan.flatMap(st=>[st[0],st[1]]))});}
  for(const order of[(a,b)=>b.g/Math.max(1,b.m.x)-a.g/Math.max(1,a.m.x),(a,b)=>b.g-a.g]){const ch=[],used=new Set(),srcs=new Set();let bud=r;
   for(const c of pool.slice().sort(order)){if(ch.length>=MF.MAX)break;if(c.m.x>bud||srcs.has(c.m.d))continue;let clash=false;for(const t of c.terr)if(used.has(t)){clash=true;break;}if(clash)continue;ch.push(c);bud-=c.m.x;srcs.add(c.m.d);c.terr.forEach(t=>used.add(t));}
   if(ch.length<2)continue;const dm=new Map();for(const c of ch)if(c.m.x)dm.set(c.m.d,(dm.get(c.m.d)||0)+c.m.x);if(bud>0){const f=quick[0];dm.set(f,(dm.get(f)||0)+bud);}
   add([...dm],ch.flatMap(c=>c.m.plan),ch.map(c=>c.m.plan));}}
 // BONUS_OPT: the bonus optimizer's sets, always judged in full (not cut by the quick screen)
 if(SEER5&&BONUS_OPT)for(const o of bonusOpt(S,p,ctx,r))add(o.dep,o.plans.flat(),o.plans,true);
 if(!opts.length)return null;
 opts.sort((a,b)=>b.q-a.q);const sc=opts.filter((o,k)=>k<DCH.SCREEN||o.force).map(o=>(o.v=val(o.V),o)).sort((a,b)=>b.v-a.v);
 const deep=deepOK(T0),nd=C4.MS<1e11?DCH.DEEP_BIG:DCH.DEEP_SMALL;let best=sc[0],bv=-1e9;if(deep){for(const o of sc.slice(0,nd)){const v=v2(o.V);if(v>bv){bv=v;best=o;}}}
 return best;}

// ================= Fortify for attack chains (FORT_CHAINS): fortifies judged by the attack chains they set up =================
// Set FORT_CHAINS=false to go back to judging fortifies with value2 (whose imagined next turn attacks one at a time).
// The fortify options are unchanged (forced unblocking first; otherwise stay, or move one of the 2 biggest stacks to a connected border).
// Each option is judged: your best replies, then Seer's best next turn made of attack chains (all its reinforcements on one border
// territory, then a chain from there, played with expected results), then your best replies to that.
const FORT_CHAINS=true;
const FCH={D:3,TOP:3};// border territories tried for the next-turn deploy; next-turn chains judged against your reply
function chainValue2(S,me,ctx,oppExtra){if(!alive(S,1-me,ctx)||!alive(S,me,ctx))return leaf(S,me,ctx);const reps=oppReplies(S,me,ctx,oppExtra);
 return wavg(reps.map(({B:B0})=>{if(!alive(B0,me,ctx)||!alive(B0,1-me,ctx))return leaf(B0,me,ctx);const B=clone(B0);const r=income(B,me,ctx)+startTurn(B,me);
  const ds=borders(B,me,ctx);if(!ds.length)return replyValue(B,me,ctx,0);
  const top=ds.map(d=>{const U=clone(B);U.t[d]+=r;finishTurn(U,me,ctx);return[leaf(U,me,ctx),d];}).sort((a,b)=>b[0]-a[0]).slice(0,FCH.D).map(x=>x[1]);
  const cands=[];for(const d of top){const T=clone(B);T.t[d]+=r;for(const pl of chainPlans(T,me,ctx,{srcs:[d]})){const sim=simChain(T,me,ctx,pl);if(!sim.n)continue;const V=sim.S;if(alive(V,1-me,ctx))greedyFortify3(V,me,ctx);cands.push({V,q:leaf(V,me,ctx)});}}
  if(!cands.length){const U=clone(B);U.t[top[0]]+=r;greedyFortify3(U,me,ctx);return replyValue(U,me,ctx,0);}
  cands.sort((a,b)=>b.q-a.q);let best=-1e9;for(const c of cands.slice(0,FCH.TOP)){const v=replyValue(c.V,me,ctx,0);if(v>best)best=v;}return best;}));}
// ================= Annihilation (ANNIHILATE): when Seer might finish you off this turn, plan the elimination properly =================
// Set ANNIHILATE=false to go back to the winning sweep alone. Only active in Seer 5 (SEER5).
// Trigger: Seer's open troops (every stack touching your territory, counting what it can attack with) + this turn's deploy > your total troops.
// Plan: split your territories into clusters; give each cluster to one of the Seer stacks touching it (every assignment, up to 3 stacks
// per cluster); each stack conquers its clusters with the fewest splits (treePlan). Deploy: the exact minimum that makes the whole
// elimination 100% under Balanced Blitz if Seer has enough; otherwise a best-effort split, whose real chance is measured with dice runs.
const ANNIHILATE=true;
const ANN={SRC:3,ASSIGN:81,MC:6,N:200,FAILS:12};
function openTroops(S,p,ctx){let n=0;for(const i of ctx.live)if(S.o[i]===p&&S.t[i]>=2&&enemyNbr(S,i,p,ctx))n+=S.t[i]-1;return n;}
function annihTrigger(S,p,ctx,r){return openTroops(S,p,ctx)+r>troops(S,1-p,ctx);}
// minimum extra troops on src for the plan to finish with expected results; null if more than max
function expDeploy(S,p,ctx,src,steps,max){const ok=x=>{const T=clone(S);T.t[src]+=x;return simChain(T,p,ctx,steps).n===steps.length;};if(!ok(max))return null;let lo=0,hi=max;while(lo<hi){const mid=(lo+hi)>>1;if(ok(mid))hi=mid;else lo=mid+1;}return lo;}
function annihCands(S,p,ctx,r){const op=1-p,cid=clusterIds(S,ctx,op),cls=new Map();for(const i of ctx.live)if(S.o[i]===op){if(!cls.has(cid[i]))cls.set(cid[i],[]);cls.get(cid[i]).push(i);}
 const C=[...cls.values()];const srcs=C.map(ts=>{const set=new Set();for(const t of ts)for(const j of ctx.adj[t])if(S.o[j]===p)set.add(j);return[...set].sort((a,b)=>S.t[b]-S.t[a]||a-b).slice(0,ANN.SRC);});
 if(!C.length||srcs.some(x=>!x.length))return[];
 const out=[],asg=new Array(C.length).fill(0);let count=0;
 const build=a=>{const by=new Map();a.forEach((o,k)=>{const s=srcs[k][o];if(!by.has(s))by.set(s,[]);by.get(s).push(...C[k]);});
  const parts=[];for(const[s,ts]of by){const nodes=new Set(ts);const sure=treePlan(S,p,ctx,s,nodes,true),expd=treePlan(S,p,ctx,s,nodes,false);parts.push({s,sure,expd,xs:minSureDeploy(S,p,ctx,s,sure,r),xe:expDeploy(S,p,ctx,s,expd,r)});}
  if(parts.every(q=>q.xs!==null)){const tot=parts.reduce((a,q)=>a+q.xs,0);if(tot<=r){const dep=parts.map(q=>[q.s,q.xs]);dep[0][1]+=r-tot;out.push({sure:true,dep,plans:parts.map(q=>q.sure),slack:r-tot});return;}}
  const need=parts.map(q=>q.xe===null?r+1:q.xe),tot=need.reduce((a,b)=>a+b,0);let dep;
  if(tot<=r){dep=parts.map((q,i)=>[q.s,need[i]]);const left=r-tot,w=parts.map(q=>q.expd.length),wt=w.reduce((a,b)=>a+b,0)||1;let g=0;dep.forEach((d,i)=>{const x=Math.floor(left*w[i]/wt);d[1]+=x;g+=x;});dep[0][1]+=left-g;}
  else{dep=parts.map((q,i)=>[q.s,Math.floor(r*need[i]/tot)]);dep[0][1]+=r-dep.reduce((a,d)=>a+d[1],0);}
  out.push({sure:false,dep,plans:parts.map(q=>q.expd),slack:r-tot});};
 const walk=k=>{if(count>=ANN.ASSIGN)return;if(k===C.length){count++;build(asg.slice());return;}for(let o=0;o<srcs[k].length;o++){asg[k]=o;walk(k+1);}};walk(0);return out;}
function annDeploy(S,cand,rec){for(const[i,n]of cand.dep)if(n>0){S.t[i]+=n;rec&&rec('deploy',i,-1,n);}}
// play the elimination with real dice; stops at the first failed attack; true if you are eliminated
function annAttacks(S,p,ctx,rng,cand,rec){for(const pl of cand.plans)for(const[f,w,mv]of pl){if(S.o[w]===p)continue;if(S.o[f]!==p||S.t[f]<2)return false;const a0=S.t[f]-1,d0=S.t[w];const won=seerAttack(S,f,w,rng);if(won){S.cap=1;if(mv>=0||mv===-2||mv===-3){const a=S.t[w],m=splitM(mv,a);S.t[w]=m;S.t[f]=1+a-m;}}rec&&rec('attack',f,w,a0,d0,won);if(!alive(S,1-p,ctx))return true;if(!won)return false;}return !alive(S,1-p,ctx);}
// best elimination this turn: a 100% plan if one exists (most spare troops), otherwise the best measured chance; with sample failure boards
function bestAnnih(S,p,ctx,r,rng){const cs=annihCands(S,p,ctx,r);if(!cs.length)return null;const sure=cs.filter(c=>c.sure).sort((a,b)=>b.slack-a.slack);if(sure.length)return{P:1,cand:sure[0],fails:[]};
 let best=null;for(const c of cs.sort((a,b)=>b.slack-a.slack).slice(0,ANN.MC)){let w=0;const fails=[];for(let i=0;i<ANN.N;i++){const T=clone(S);annDeploy(T,c,null);if(annAttacks(T,p,ctx,rng,c,null))w++;else if(fails.length<ANN.FAILS)fails.push(T);}if(!best||w/ANN.N>best.P)best={P:w/ANN.N,cand:c,fails};}
 return best&&best.P>0?best:null;}
function annEV(a,p,ctx,val){if(a.P>=1)return 100;let fv=0;for(const F of a.fails){const U=clone(F);finishTurn(U,p,ctx);fv+=val(U);}fv=a.fails.length?fv/a.fails.length:0;return a.P*100+(1-a.P)*fv;}

// ================= Partial fortify (PARTIAL_FORT): an open stack may move or leave behind only part of itself =================
// Set PARTIAL_FORT=false to fortify whole stacks only, as before. Seer 5 only (SEER5).
// For a fortify from a stack that already touches enemy territory, two extra options: leave P behind and move the rest, or move P and
// leave the rest. P = the lesser of half the stack, and the troops needed to hold with 100% certainty under Balanced Blitz against your
// next deploy placed on a 1-troop territory (your deploy + 1 troops, attacking with your deploy). Your deploy = your income, plus the
// second mover's 3 extra on its first turn; cards you might trade are not counted, since Seer can't see your hand.
const PARTIAL_FORT=true;
// fewest defenders that hold with certainty against a attackers (BB rounds a raw attacker win chance of 5% or less to 0)
function sureHold(a){if(a<1)return 1;for(let d=1;d<=999;d++)if(bbBattle(a,d).p<=1e-12)return d;return 999;}
function partialForts(S,p,ctx,moves,oppExtra){const D=sureHold(income(S,1-p,ctx)+oppExtra),out=[],seen=new Set();
 for(const[s,w]of moves){if(!enemyNbr(S,s,p,ctx))continue;const t=S.t[s],P=Math.min(Math.floor(t/2),D);if(P<1)continue;
  for(const n of[t-P,P]){if(n<1||n>=t-0||t-n<1||n===t-1)continue;const k=s+'|'+w+'|'+n;if(seen.has(k))continue;seen.add(k);out.push([s,w,n]);}}
 return out;}

// ================= Unblocking only forced for the biggest stack (UNBLOCK_BIG) =================
// Set UNBLOCK_BIG=false to make unblocking mandatory whenever any stack (2+ troops) is stuck behind Seer's own territory, as before.
// With it on (Seer 5 only): if Seer's biggest stack is stuck, that stack must be moved to a border; if the biggest stack already touches enemy
// territory, unblocking moves are just options alongside staying put and the other fortifies (whole or partial). Applies wherever Seer
// lists fortify options, including the turns it imagines for both players.
const UNBLOCK_BIG=true;

// ================= Split sizes (SPLIT_HOLD) =================
// Set SPLIT_HOLD=false to always split as before (the minimum: 3 into a dead end, or just enough for a side branch with expected results).
// Seer 5 only (SEER5), and only in Seer's real attack phase. Where an attack plan already splits (a dead end, a side branch, or a card
// grab), Seer also considers two other sizes for that split, one split at a time (up to the plan's first 4 splits); no new splits are made:
//  - hold: the troops that would hold for sure under Balanced Blitz against your next deploy on a 1-troop territory (sureHold), only
//    where the split territory still touches enemy territory after the plan (a dead end surrounded by Seer's own territory can't be attacked);
//  - sure branch: the fewest troops that make the split-off branch's own conquest 100% (side branches beyond a dead end; if possible).
const SPLIT_HOLD=true;
function holdVariants(S,p,ctx,plans){const H=sureHold(income(S,1-p,ctx)),out=[];
 for(const pl of plans){// MIN_LAST's copy goes first: when both end in the same position after the look-ahead's fortify, the copy is the one kept
  if(SEER5&&MIN_LAST&&pl.length&&pl[pl.length-1][2]===-1){const v=pl.map(x=>x.slice());v[v.length-1][2]=3;v.minLast=true;out.push(v);}
  out.push(pl);
  // SPLIT8: the first attack either leaves 8 behind on the starting territory, or sends only 8 forward
  if(SEER5&&SPLIT8&&pl.length&&S.t[pl[0][0]]>=11){for(const m of[-3,8]){const v=pl.map(x=>x.slice());v[0][2]=m;out.push(v);}}let n=0;let F=null;
  for(let i=0;i<pl.length&&n<4;i++){const mv=pl[i][2];if(mv<0)continue;n++;const c=pl[i][1],sizes=new Set();
   // a hold-sized garrison only makes sense where the opponent can attack: the split territory must still touch enemy territory after the plan
   if(H>mv){if(!F)F=simChain(S,p,ctx,pl).S;if(F.o[c]===p&&enemyNbr(F,c,p,ctx))sizes.add(H);}
   // the branch's own steps follow the split step: every step that starts inside the branch
   const sub=[],inB=new Set([c]);for(let j=i+1;j<pl.length;j++){if(!inB.has(pl[j][0]))break;sub.push(pl[j]);inB.add(pl[j][1]);}
   if(sub.length){const ok=m=>{const T=clone(S);T.o[c]=p;T.t[c]=m;return simSure(T,p,ctx,sub);};if(ok(999)){let lo=3,hi=999;while(lo<hi){const mid=(lo+hi)>>1;if(ok(mid))hi=mid;else lo=mid+1;}if(lo>mv)sizes.add(lo);}}
   if(SEER5&&SPLIT_HALF)sizes.add(-2);if(SEER5&&SPLIT8)sizes.add(8);
   for(const m of sizes){const v=pl.map(x=>x.slice());v[i][2]=m;out.push(v);}}}
 return out;}

// ================= Card trades weigh elimination odds (CARD_ELIM) =================
// Set CARD_ELIM=false to judge trade-or-hold as before. Seer 5 only (SEER5).
// Held cards are only worth anything if Seer survives to trade them. So each option (trade now / hold) is scored as before, then
// multiplied by Seer's chance of surviving the opponent's next turn: the opponent's best elimination attempt with its income, any second-
// mover bonus, and a card trade if it holds 4+ cards (as Seer imagines trades elsewhere), measured with 200 dice runs (bestAnnih).
const CARD_ELIM=true;
function survivalChance(P,p,ctx,oppExtra){const op=1-p;if(!alive(P,p,ctx))return 0;if(!alive(P,op,ctx))return 1;const r=income(P,op,ctx)+oppExtra+(P.c&&P.c[op]>=4?tradeVal(P.k):0);const a=bestAnnih(P,op,ctx,r,rngMk(9173));return 1-(a?a.P:0);}

// ================= Bonus-aware opening (OPEN_BONUS): opening stack spots judged by bonus plans as well as stack charges =================
// Set OPEN_BONUS=false to score opening spots with the old model only (the first mover charges the enemy stack along the shortest path,
// or the second mover charges back; ordinary dice). Seer 5 only (SEER5). Single stacks only.
// With it on, each pairing of stack spots is scored by a short two-turn search with Balanced Blitz expected outcomes:
//  1. the first mover deploys on its stack and picks its best plan from it (charge the enemy stack, take a continent with the fewest
//     splits, clear a cluster, break a bonus, a card grab - the usual attack chains), or no attack;
//  2. the second mover deploys on its stack (+3 on its first turn) and answers with its best plan, including breaking a new bonus;
//  3. score = troops + next-turn territory income + each held bonus x 2 turns x the chance it survives the other side's all-out attempt
//     to break it (exact Balanced Blitz odds; so two 50/50 holds count the same as one safe hold).
// The first mover maximises the score, the second minimises it; the equilibrium mix over spots is then solved as before.
const OPEN_BONUS=true;
const OPB={KEEP:6};// first-mover plans kept (best by quick score) for the full reply search
function openScore(F,B,R,ctx){if(!alive(F,R,ctx))return 1000;if(!alive(F,B,ctx))return -1000;let held=0;for(const ct of ctx.conts){if(ct.m.every(i=>F.o[i]===B))held+=ct.bonus;else if(ct.m.every(i=>F.o[i]===R))held-=ct.bonus;}return troops(F,B,ctx)-troops(F,R,ctx)+OPB.INC*(income(F,B,ctx)-income(F,R,ctx)+held);}
// chance that q breaks into targets this turn throwing everything at it: its whole deploy either on its biggest stack or on any one of its
// border territories, then blitzing along the cheapest path (fewest steps, then fewest defenders), exact Balanced Blitz odds per battle
const PBC=new Map();function pBreak(S,q,ctx,targets,deploy){const key=q+'|'+deploy+'|'+targets.join()+'|'+S.o.join()+'|'+S.t.join();const hit=PBC.get(key);if(hit!==undefined)return hit;const r=pBreak0(S,q,ctx,targets,deploy);if(PBC.size>200000)PBC.clear();PBC.set(key,r);return r;}
function pBreak0(S,q,ctx,targets,deploy){const tg=new Set(targets);let big=-1;for(const i of ctx.live)if(S.o[i]===q&&(big<0||S.t[i]>S.t[big]))big=i;
 const srcs=new Set(borders(S,q,ctx));if(big>=0)srcs.add(big);let best=0;
 for(const s0 of srcs){const D=enemyPaths(S,q,ctx,[s0]);const t=nearestIn(tg,D);if(t<0)continue;const P=pathTo(D,t);let dist=new Map([[S.t[s0]+deploy-1,1]]);
  for(let k=1;k<P.length&&dist.size;k++){const d=S.t[P[k]],nd=new Map();for(const[a,pa]of dist){if(a<1)continue;const b=bbBattle(a,d);for(let x=1;x<=a;x++)if(b.w[x]>0){const na=k===P.length-1?1:x-1;nd.set(na,(nd.get(na)||0)+pa*b.w[x]);}}dist=nd;}
  let ps=0;for(const[,pa]of dist)ps+=pa;if(ps>best)best=ps;}
 return Math.min(1,best);}
// a held bonus counts two turns of its value, times the chance it survives the other side's all-out attempt to break it
function bonusHold(S,owner,ctx,deploy){let v=0;for(const ct of ctx.conts)if(ct.m.length&&ct.m.every(i=>S.o[i]===owner))v+=2*ct.bonus*(1-pBreak(S,1-owner,ctx,ct.m,deploy));return v;}
function baseInc(S,q,ctx){let c=0;for(const i of ctx.live)if(S.o[i]===q)c++;return Math.max(3,Math.floor(c/3));}
function openValue(S0,ctx,B,R,BS,RS,second){const T={o:Int8Array.from(S0.o),t:Int16Array.from(S0.t),c:Int8Array.from([0,0]),k:0,cap:0,mv:B};for(const[i,n]of BS)T.t[i]+=n;for(const[i,n]of RS)T.t[i]+=n;const rB=income(S0,B,ctx);
 const opts=[],stays=[],seen=new Set();const addB=(Td,pl)=>{const U=pl.length?simChain(Td,B,ctx,pl).S:clone(Td);const key=U.o.join()+'|'+U.t.join();if(seen.has(key))return;seen.add(key);const o={U,q:openScore(U,B,R,ctx)};opts.push(o);if(!pl.length)stays.push(o);};
 // the first mover deploys on one of its stacks and attacks from it (or not)
 for(const[d]of BS){const Td=clone(T);Td.t[d]+=rB;addB(Td,[]);for(const pl of chainPlans(Td,B,ctx,{srcs:[d],noPairs:true}))addB(Td,pl);}
 // OPEN_SPREAD: with several stacks, deploy on one and attack from every stack in turn, each with its best plan
 if(SEER5&&OPEN_SPREAD&&BS.length>1)for(const[d]of BS){let Td=clone(T);Td.t[d]+=rB;for(const[st]of BS){if(Td.o[st]!==B)continue;let bU=null,bq=openScore(Td,B,R,ctx);for(const pl of chainPlans(Td,B,ctx,{srcs:[st],noPairs:true})){const U=simChain(Td,B,ctx,pl).S;const q=openScore(U,B,R,ctx);if(q>bq){bq=q;bU=U;}}if(bU)Td=bU;}
  const key=Td.o.join()+'|'+Td.t.join();if(!seen.has(key)){seen.add(key);opts.push({U:Td,q:openScore(Td,B,R,ctx)});}}
 opts.sort((a,b)=>b.q-a.q);const kept=opts.slice(0,OPB.KEEP);for(const o of stays)if(!kept.includes(o))kept.push(o);
 let best=-1e9;for(const o of kept){const U=o.U;if(!alive(U,R,ctx)){best=Math.max(best,1000);continue;}
  let sts=RS.map(x=>x[0]).filter(i=>U.o[i]===R);if(!sts.length){let st=-1;for(const i of ctx.live)if(U.o[i]===R&&(st<0||U.t[i]>U.t[st]))st=i;sts=[st];}
  const rd=income(U,R,ctx)+second,bB=bonusHold(U,B,ctx,rd);// the first mover's new bonuses, against the reply's all-out attempt
  const score=F=>{if(!alive(F,R,ctx))return 1000;if(!alive(F,B,ctx))return -1000;return troops(F,B,ctx)-troops(F,R,ctx)+OPB.INC*(baseInc(F,B,ctx)-baseInc(F,R,ctx)+bB-bonusHold(F,R,ctx,income(F,B,ctx)));};
  let worst=1e9;for(const st of sts){const U2=clone(U);U2.mv=R;U2.cap=0;U2.t[st]+=rd;worst=Math.min(worst,score(U2));for(const pl of chainPlans(U2,R,ctx,{srcs:[st],noPairs:true})){const v=score(simChain(U2,R,ctx,pl).S);if(v<worst)worst=v;}}
  // OPEN_SPREAD: the reply may also attack from every one of its stacks in turn
  if(SEER5&&OPEN_SPREAD&&sts.length>1)for(const s0 of sts){let U2=clone(U);U2.mv=R;U2.cap=0;U2.t[s0]+=rd;for(const st of sts){if(U2.o[st]!==R)continue;let bV=null,bv=score(U2);for(const pl of chainPlans(U2,R,ctx,{srcs:[st],noPairs:true})){const V=simChain(U2,R,ctx,pl).S;const v=score(V);if(v<bv){bv=v;bV=V;}}if(bV)U2=bV;}worst=Math.min(worst,score(U2));}
  if(worst>best)best=worst;}
 return best;}


// OPEN_TWO (with OPEN_BONUS, Seer 5): Seer may also open with two half stacks (split as evenly as possible, the bigger on the better spot),
// built from its OPB.TOP2 best single spots. The second stack must not be in the same bonus as the first, nor in the same cluster of Seer's
// territories, nor touch any enemy cluster that the first touches. The other side is assumed to open with one stack.
const OPEN_TWO=true;
OPB.TOP2=6;OPB.TOP3=5;OPB.OPP=4;
// OPB.INC: in the opening model, each side's income and held bonuses count this many times (turns of income), instead of once
OPB.INC=1;
function openPairOK(S,ctx,p,a,b){const ca=ctx.conts.find(c=>c.m.includes(a)),cb=ctx.conts.find(c=>c.m.includes(b));if(ca&&ca===cb)return false;
 const mine=clusterIds(S,ctx,p);if(mine[a]===mine[b])return false;if(SEER5&&PAIR_LOOSE)return true;const th=clusterIds(S,ctx,1-p);const ea=new Set(ctx.adj[a].filter(j=>S.o[j]===1-p).map(j=>th[j]));
 for(const j of ctx.adj[b])if(S.o[j]===1-p&&ea.has(th[j]))return false;return true;}
