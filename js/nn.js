// ================= Neural-network players (formats a4, c1, z1) =================
// Supports Float16 (dtype:"f16"), Float32, and Int8 (z1) binary weight files.
const NNB={MOVEIN:[0,0.25,0.5,0.75,1],MOVEIN_BUT:[0,0,0,0,0,2,3],DEP_STEPS:8,KINDS:['deploy','attack','movein','fortify','trade','draft','place','capital'],DEP_SPLIT:0.25};
const nnFmt=()=>{if(NNW&&NNW.__fmt==='z1')return'z1';const n=NNW['inp.weight'].s[1];if(n===59+nnMap().C)return'a4';if(n===59+nnMap().C+18||nnAcc())return'c1';if(n===55)return's3';throw new Error('unknown network format ('+n+' inputs)');};
// 24 Dec (Alpha JV2): 6 more inputs per territory and 4 per attack saying which stacks can reach what; its odds inputs are plain Balanced Blitz
const nnAcc=()=>!!(NNW&&NNW['inp.weight']&&NNW['inp.weight'].s[1]===59+nnMap().C+24);
const nnHas=head=>!!(NNW&&NNW[head+'.0.weight']);
function nnChunk(c,R){const v=[1,2,3,R/4,R/2,3*R/4,R][c];return Math.max(1,Math.min(R,Math.floor(v+0.5)));}
function nnMoveinAmount(c,a,mn){return NNB.MOVEIN_BUT[c]?Math.max(mn,a-NNB.MOVEIN_BUT[c]):mn+Math.round(NNB.MOVEIN[c]*(a-mn));}
// as train.py: steps between territories, and centrality (betweenness, closeness, eigenvector), on the map without the blizzards
const NN_DIST=new Map(),NN_CENT=new Map();
function nnDist(dead){const key=nnMapName()+':'+dead.join(',');let D=NN_DIST.get(key);if(D)return D;const M=nnMap(),N=M.N,dd=new Set(dead);D=[];
 for(let s=0;s<N;s++){const row=new Float32Array(N).fill(9);D.push(row);if(dd.has(s))continue;row[s]=0;const q=[s];for(let qi=0;qi<q.length;qi++){const v=q[qi];for(const w of M.adj[v])if(!dd.has(w)&&row[w]===9){row[w]=row[v]+1;q.push(w);}}}
 NN_DIST.set(key,D);return D;}
function nnCentrality(dead){const key=nnMapName()+':'+dead.join(',');let R=NN_CENT.get(key);if(R)return R;const M=nnMap(),N=M.N,dd=new Set(dead);const live=[];for(let i=0;i<N;i++)if(!dd.has(i))live.push(i);
 const nb=M.adj.map((a,i)=>dd.has(i)?[]:a.filter(j=>!dd.has(j)));const bet=new Float64Array(N),clo=new Float64Array(N);
 for(const s of live){const order=[],preds=new Map(live.map(v=>[v,[]])),sigma=new Map(live.map(v=>[v,0])),dist=new Map(live.map(v=>[v,-1]));sigma.set(s,1);dist.set(s,0);const q=[s];
  for(let qi=0;qi<q.length;qi++){const v=q[qi];order.push(v);for(const w of nb[v]){if(dist.get(w)<0){dist.set(w,dist.get(v)+1);q.push(w);}if(dist.get(w)===dist.get(v)+1){sigma.set(w,sigma.get(w)+sigma.get(v));preds.get(w).push(v);}}}
  const reach=[...dist.values()].filter(d=>d>0);const sr=reach.reduce((a,b)=>a+b,0);clo[s]=reach.length?(reach.length/sr)*(reach.length/Math.max(1,live.length-1)):0;
  const delta=new Map(live.map(v=>[v,0]));for(let k=order.length-1;k>=0;k--){const w=order[k];for(const v of preds.get(w))delta.set(v,delta.get(v)+sigma.get(v)/sigma.get(w)*(1+delta.get(w)));if(w!==s)bet[w]+=delta.get(w);}}
 const n=live.length,norm=n>2?(n-1)*(n-2):1;let eig=new Float64Array(N);for(let i=0;i<N;i++)eig[i]=dd.has(i)?0:1;
 for(let it=0;it<100;it++){const nw=new Float64Array(N);for(let i=0;i<N;i++){if(dd.has(i))continue;let x=eig[i];for(const j of nb[i])x+=eig[j];nw[i]=x;}let m=0;for(const v of nw)m=Math.max(m,v);m=m||1;for(let i=0;i<N;i++)nw[i]/=m;eig=nw;}
 R=[];for(let i=0;i<N;i++)R.push(Float32Array.from([bet[i]/norm,clo[i],eig[i]]));NN_CENT.set(key,R);return R;}
function nnPlaceAmount(c,R){const v=[R,R/2,R/3,R/4,1,2,3][c];return Math.max(1,Math.min(R,Math.floor(v+0.5)));}
const NN_NOCARDS={c:[0,0],tv:0,hand:[0,0,0,0],ht:[]};
let NNW=null,NNM=null;const NN_LOOK=new Map();
// Fast IEEE-754 binary16 -> Float32 lookup table (built once on first f16 load)
let F16_LUT=null;
function f16Lut(){if(F16_LUT)return F16_LUT;const t=new Float32Array(65536);for(let h=0;h<65536;h++){const s=(h>>15)?-1:1,e=(h>>10)&31,m=h&1023;t[h]=e===0?s*Math.pow(2,-14)*(m/1024):e===31?(m?NaN:s*Infinity):s*Math.pow(2,e-15)*(1+m/1024);}return F16_LUT=t;}
function nnLoadBin(hdr,buf){let all;if(hdr.dtype==='f16'){const u16=new Uint16Array(buf),lut=f16Lut();all=new Float32Array(u16.length);for(let i=0;i<u16.length;i++)all[i]=lut[u16[i]];}else{all=new Float32Array(buf);}
 const W={};let o=0;for(const k of hdr.order){const n=hdr.shapes[k].reduce((a,b)=>a*b,1);W[k]={d:all.subarray(o,o+n),s:hdr.shapes[k]};o+=n;}
 if(o!==all.length)throw new Error('weights size mismatch ('+o+' vs '+all.length+')');W.__fmt=hdr.format;NNW=W;return W;}
// Gemini's int8 format (seer-z1-int8-v1): 2-D weights int8 x per-tensor scale, the rest float32; offsets are absolute bytes; map buffers skipped
function nnLoadInt8(hdr,buf){const dv=new DataView(buf),W={};for(const t of hdr.tensors){if(t.buffer)continue;const n=t.shape.reduce((a,b)=>a*b,1),d=new Float32Array(n);
 if(t.dtype==='int8'){const q=new Int8Array(buf,t.offset,n);for(let i=0;i<n;i++)d[i]=q[i]*t.scale;}else for(let i=0;i<n;i++)d[i]=dv.getFloat32(t.offset+4*i,true);W[t.name]={d,s:t.shape};}
 W.__fmt='z1';NNW=W;return W;}
// the map exactly as train.py sees it: full adjacency (blizzards included, switched off by "live"), bonuses in makeCtx's order
const nnMapName=()=>typeof MAP==='undefined'?'sw':MAP;
function nnMap(){const MP=nnMapName();if(NNM&&NNM.map===MP)return NNM;const c=MP==='sw'?makeCtx([]):bigCtx(BIG[MP],[]);const N=NT;const conts=c.conts.filter(x=>x.m.length&&x.bonus);const contOf=new Int8Array(N).fill(-1);conts.forEach((x,ci)=>x.m.forEach(i=>contOf[i]=ci));
 const adj=c.adj.map(a=>a.slice());const adjOut=adj.map((a,i)=>a.filter(j=>contOf[j]!==contOf[i]));NNM={map:MP,N,C:conts.length,conts,contOf,adj,adjOut,bonus:conts.map(x=>x.bonus)};return NNM;}
// the game's Balanced Blitz odds, rounded the way gen.js wrote bb_table.json (a = attacking troops, clamped 0..100)
function nnLook(k,a,d){a=Math.min(100,Math.max(0,Math.round(a)));d=Math.min(100,Math.max(0,Math.round(d)));const key=a*101+d;let r=NN_LOOK.get(key);
 if(!r){if(a<1||d<1)r={P:d<1?1:0,ES:a,ED:d,WS:a};else{const b=bbBattle(a,d);let ew=0,pw=0,el=0,pl=0,ws=0;for(let i=1;i<=a;i++){const q=b.w[i]||0;if(q>0&&!ws)ws=i;ew+=i*q;pw+=q;}for(let j=1;j<=d;j++){const q=b.l[j]||0;el+=j*q;pl+=q;}
  r={P:+b.p.toFixed(6),ES:+(pw?ew/pw:0).toFixed(3),ED:+(pl?el/pl:0).toFixed(3),WS:ws};}NN_LOOK.set(key,r);}return r[k];}
function nnLin(name,x,out){const L=NNW[name+'.weight'],B=NNW[name+'.bias'],O=L.s[0],I=L.s[1],w=L.d,bd=B.d;out=out||new Float32Array(O);const I4=I&~3;
 for(let o=0;o<O;o++){let s0=bd[o],s1=0,s2=0,s3=0;const r=o*I;let i=0;for(;i<I4;i+=4){s0+=w[r+i]*x[i];s1+=w[r+i+1]*x[i+1];s2+=w[r+i+2]*x[i+2];s3+=w[r+i+3]*x[i+3];}let s=s0+s1+s2+s3;for(;i<I;i++)s+=w[r+i]*x[i];out[o]=s;}return out;}
function nnMlp(name,x,hBuf,out){const h=nnLin(name+'.0',x,hBuf);for(let i=0;i<h.length;i++)if(h[i]<0)h[i]=0;return nnLin(name+'.2',h,out);}
function nnCat(...xs){let n=0;for(const x of xs)n+=x.length;const o=new Float32Array(n);let k=0;for(const x of xs){o.set(x,k);k+=x.length;}return o;}
// position -> per-territory features and whole-board features (as train.py's Features), from player p's point of view
// st: {o (-2 = not picked yet), t, p, first (p moved first), turn, r (troops to deploy or place), a, mn (move-in survivors and minimum),
//      kind, cards {c:[hand sizes], tv: next trade value, hand:[Infantry, Cavalry, Artillery, Wild], ht:[territories on own cards]}, cap}
// ---- C1 (Alpha B C1, Capital Conquest): extra odds tables, built like train.py's from the same rounded Balanced Blitz tables
const NNC1={T:null};
function nnC1T(){if(NNC1.T)return NNC1.T;const M=100;if(typeof warmBattles==='function')warmBattles(M);const P=[],Pc=[];for(let a=0;a<=M;a++){P.push(new Float64Array(M+1));Pc.push(new Float64Array(M+1));for(let d=0;d<=M;d++){P[a][d]=nnLook('P',a,d);Pc[a][d]=d<1?1:a<1?0:+bbBattle(a,d,true).p.toFixed(6);}}
 const slow=(P,dm)=>{const tp=[],S=[];for(let a=0;a<=M;a++){tp.push(new Float64Array(M+1));S.push(new Float64Array(M+1));}
  for(let a=0;a<=M;a++)for(let d=0;d<=M;d++){if(d===0){tp[a][d]=S[a][d]=a>0?1:0;continue;}if(a===0)continue;const os=ROLLS[Math.min(3,a)*10+Math.min(dm,d)];let x=0;for(const[la,ld,q]of os)x+=q*tp[a-la][d-ld];tp[a][d]=x;
   if(x<=P[a][d])S[a][d]=P[a][d];else{let y=0;for(const[la,ld,q]of os)y+=q*S[a-la][d-ld];S[a][d]=y;}}return S;};
 const minA=P=>{const r=new Float64Array(M+1);for(let d=1;d<=M;d++){r[d]=M+1;for(let a=1;a<=M;a++)if(P[a][d]>=1-1e-6){r[d]=a;break;}}return r;};
 const hold=P=>{const r=new Float64Array(M+1);for(let a=1;a<=M;a++){r[a]=M+1;for(let d=1;d<=M;d++)if(P[a][d]<=1e-6){r[a]=d;break;}}return r;};
 NNC1.T={P,Pc,SP:slow(P,2),SPc:slow(Pc,3),MINA:minA(P),MINAc:minA(Pc),HOLD:hold(P),HOLDc:hold(Pc)};return NNC1.T;}
const nnCl=v=>Math.min(100,Math.max(0,Math.round(v)));
function nnCapsOf(st){const cp=st.cp||(typeof CAPS!=='undefined'&&CAPS&&typeof CAPOF!=='undefined'?CAPOF:[-1,-1]);return cp;}
// income of one side with a given set of territories (Float32Array of 0/1), bonuses and +2 per capital held
function nnIncSide(M,side,live,caps){let n=0;for(let i=0;i<M.N;i++)n+=side[i];let v=Math.max(3,Math.floor(n/3));for(let c=0;c<M.C;c++){let nl=0,ns=0;for(const i of M.conts[c].m){nl+=live[i];ns+=side[i]*live[i];}if(nl>0&&ns===nl)v+=M.bonus[c];}
 for(const k of caps)if(k>=0&&side[k])v+=2;return v;}
function nnFeatures(st){const M=nnMap(),N=M.N,C=M.C,{o,t,p}=st;const fmt=nnFmt();const me=new Float32Array(N),op=new Float32Array(N),fr=new Float32Array(N),live=new Float32Array(N),tr=new Float32Array(N);
 for(let i=0;i<N;i++){me[i]=o[i]===p?1:0;op[i]=o[i]===1-p?1:0;fr[i]=o[i]===-2?1:0;live[i]=me[i]+op[i]+fr[i];tr[i]=t[i]*live[i];}
 const cd=fmt!=='v2'?(st.cards||NN_NOCARDS):NN_NOCARDS;const htSet=new Set(cd.ht);
 const nLive=new Float32Array(C),nMe=new Float32Array(C),nOp=new Float32Array(C);for(let i=0;i<N;i++){const c=M.contOf[i];if(c<0)continue;nLive[c]+=live[i];nMe[c]+=me[i];nOp[c]+=op[i];}
 const heldMe=[],heldOp=[];for(let c=0;c<C;c++){heldMe.push(nLive[c]>0&&nMe[c]===nLive[c]);heldOp.push(nLive[c]>0&&nOp[c]===nLive[c]);}
 let cMe=0,cOp=0;for(let i=0;i<N;i++){cMe+=me[i];cOp+=op[i];}
 const inc=(cnt,held)=>Math.max(3,Math.floor(cnt/3))+held.reduce((s,h,c)=>s+(h?M.bonus[c]:0),0);let incMe=inc(cMe,heldMe),incOp=inc(cOp,heldOp);
 const CP=fmt==='c1'?nnCapsOf(st):[-1,-1],capm=new Float32Array(N),capo=new Float32Array(N);if(CP[p]>=0)capm[CP[p]]=1;if(CP[1-p]>=0)capo[CP[1-p]]=1;const capany=i=>Math.min(1,capm[i]+capo[i]);
 if(fmt==='c1')for(let i=0;i<N;i++){incMe+=2*capany(i)*me[i];incOp+=2*capany(i)*op[i];}
 const isEnt=new Float32Array(N),ents=new Float32Array(C);for(let i=0;i<N;i++){let x=0;for(const j of M.adjOut[i])x+=live[j];isEnt[i]=x>0?live[i]:0;const c=M.contOf[i];if(c>=0)ents[c]+=isEnt[i];}
 const opp=(i,j)=>(me[i]*op[j]+op[i]*me[j]);const incOf=i=>me[i]*incMe+op[i]*incOp;const r=st.r||0;const emax=new Float32Array(N),bord=new Float32Array(N);
 const F=20+C+(fmt!=='v2'?1:0),nodes=[];
 for(let i=0;i<N;i++){let nbMe=0,nbOp=0,deg=0;for(const j of M.adj[i]){nbMe+=me[j];nbOp+=op[j];deg+=live[j];}
  const border=Math.min(1,me[i]*(nbOp>0?1:0)+op[i]*(nbMe>0?1:0));const c=M.contOf[i];const nl=c>=0?Math.max(1,nLive[c]):1;
  let outNow=0,hitNow=0,hitInc=0,outDep=0;
  for(const j of M.adj[i]){if(!opp(i,j))continue;outNow=Math.max(outNow,nnLook('P',tr[i]-1,tr[j]));hitNow=Math.max(hitNow,nnLook('P',tr[j]-1,tr[i]));
   hitInc=Math.max(hitInc,nnLook('P',tr[j]-1+incOf(j),tr[i]));outDep=Math.max(outDep,nnLook('P',tr[i]-1+r,tr[j]));}
  outDep*=me[i];emax[i]=0;for(const j of M.adj[i])if(opp(i,j))emax[i]=Math.max(emax[i],tr[j]);bord[i]=border;
  const f=new Float32Array(F);
  f.set([me[i],op[i],1-live[i],Math.log1p(tr[i])/4,tr[i]/30,border,(c>=0&&heldMe[c]?1:0)*live[i],(c>=0&&heldOp[c]?1:0)*live[i],deg/6,
   (c>=0?M.bonus[c]/10:0)*live[i],(c>=0?nLive[c]/10:0)*live[i],(c>=0?ents[c]/5:0)*live[i],isEnt[i],(c>=0?nMe[c]/nl:0)*live[i],(c>=0?nOp[c]/nl:0)*live[i],0,
   outNow,hitNow,hitInc,outDep]);f[15]=htSet.has(i)?live[i]:0;if(c>=0)f[20+c]=1;if(fmt!=='v2')f[20+C]=fr[i];nodes.push(f);}
 let sMe=0,sOp=0,mxMe=0,mxOp=0;for(let i=0;i<N;i++){sMe+=tr[i]*me[i];sOp+=tr[i]*op[i];mxMe=Math.max(mxMe,tr[i]*me[i]);mxOp=Math.max(mxOp,tr[i]*op[i]);}
 const glob=new Float32Array(5+6+14+(fmt!=='v2'?3:0));const ki=NNB.KINDS.indexOf(st.kind);if(ki<5)glob[ki]=1;
 const hd=cd.hand,can=(hd[0]+hd[1]+hd[2]+hd[3]>=3&&(hd[3]>=1||Math.max(hd[0],hd[1],hd[2])>=3||Math.min(hd[0],hd[1],hd[2])>=1))?1:0;
 glob.set([incMe/20,incOp/20,sMe/100,sOp/100,mxMe/30,mxOp/30, (st.turn||0)/40,r/20,(st.a||0)/30,(st.mn||0)/3,st.first?1:0,
  cd.c[p]/5,cd.c[1-p]/5,cd.tv/15,hd[0]/5,hd[1]/5,hd[2]/5,hd[3]/5,can,fmt!=='v2'?(st.cap||0):0],5);
 if(fmt!=='v2'){let nf=0,nl=0;for(let i=0;i<N;i++){nf+=fr[i];nl+=live[i];}glob.set([ki===5?1:0,ki===6?1:0,nf/Math.max(1,nl)],25);}
 let globOut=glob;
 if(fmt==='c1'){const turn=st.turn||0;let ncap=0,hm=(c,s)=>{let x=0;for(let i=0;i<N;i++)x+=c[i]*s[i];return Math.min(1,x);};for(let i=0;i<N;i++)ncap+=capany(i);const any=ncap>0?1:0;const md=cOp%3;
  globOut=nnCat(glob,Float32Array.from([ki===7?1:0,turn>=5?any:0,turn>=4?any:0,hm(capm,me)*hm(capo,me),hm(capm,op)*hm(capo,op),hm(capm,me),hm(capo,op),md===0?1:0,md===1?1:0,md===2?1:0,cOp>=12?1:0]));}
 const inHeld=new Float32Array(N),entHeld=new Float32Array(N);for(let i=0;i<N;i++){const c=M.contOf[i];inHeld[i]=(c>=0&&heldMe[c]?1:0)*live[i];entHeld[i]=isEnt[i]*inHeld[i];}
 const out={nodes,glob:globOut,live,N,emax,bord,fmt,inHeld,entHeld,me,op,CP,incMe,incOp};
 if(fmt==='a4'||fmt==='c1'){// centrality, long range (against the other side of each territory's owner), the opponent's last turn
  const dead=[];for(let i=0;i<N;i++)if(o[i]===-1)dead.push(i);const D=nnDist(dead),cent=nnCentrality(dead),H=st.hist;out.extra=[];
  for(let i=0;i<N;i++){const side=me[i]+op[i];let dAny=9,dBig=9,sBig=0,top=-1,topT=-1;
   for(let j=0;j<N;j++){if(!(me[i]*op[j]+op[i]*me[j]))continue;const d=D[i][j];if(d<dAny)dAny=d;if(tr[j]+1>topT){topT=tr[j]+1;top=j;}
    if(tr[j]>=5){if(d<dBig){dBig=d;sBig=tr[j];}else if(d===dBig)sBig=Math.max(sBig,tr[j]);}}
   const dTop=top>=0?D[i][top]:9;
   out.extra.push(nnCat(cent[i],Float32Array.from([dAny/8*side,dBig/8*side,sBig/30*side,dTop/8*side,
    H?H.hd[i]/30*live[i]:0,H?H.hc[i]*live[i]:0,H?H.hdt[i]/30*live[i]:0])));}
  if(fmt==='c1'){// my / their capital, the odds as really played (slow rolls, capital odds), attackers for a certain capture, troops still needed to be safe
   const T=nnC1T(),SPn=nnAcc()?'P':'SP';const L=(n,c,a,d)=>(c?T[n+'c']:T[n])[nnCl(a)][nnCl(d)];
   for(let i=0;i<N;i++){let so=0,sh=0,si=0,am=0;for(const j of M.adj[i]){if(!opp(i,j))continue;so=Math.max(so,L(SPn,capany(j),tr[i]-1,tr[j]));sh=Math.max(sh,L(SPn,capany(i),tr[j]-1,tr[i]));
     si=Math.max(si,L(SPn,capany(i),tr[j]-1+incOf(j),tr[i]));am=Math.max(am,tr[j]-1+incOf(j));}
    const need=(capany(i)?T.MINAc:T.MINA)[nnCl(tr[i])]*live[i]/30;const hold=(capany(i)?T.HOLDc:T.HOLD)[nnCl(am)];const gap=Math.max(0,hold-tr[i])*(am>0?1:0)*(me[i]+op[i])/30;
    out.extra[i]=nnCat(out.extra[i],Float32Array.from([capm[i],capo[i],so,sh,si,need,gap]));}
   if(nnAcc()){out.acc=nnAccess(M,me,op,tr);for(let i=0;i<N;i++)out.extra[i]=nnCat(out.extra[i],out.acc.x[i]);}}}
 return out;}
// stack access (train.py Features.access): a stack can get to every enemy territory joined to it through the enemy's own territories
function nnAccess(M,me,op,tr){const N=M.N,isl=new Int16Array(N).fill(-1),groups=[];// islands: joined territories of one side
 for(let s=0;s<N;s++){const side=me[s]?me:op[s]?op:null;if(!side||isl[s]>=0)continue;const g=groups.length,q=[s];isl[s]=g;for(let k=0;k<q.length;k++)for(const w of M.adj[q[k]])if(side[w]&&isl[w]<0){isl[w]=g;q.push(w);}groups.push(q);}
 const R=[];for(let i=0;i<N;i++){const r=new Uint8Array(N),other=me[i]?op:op[i]?me:null;if(other)for(const j of M.adj[i])if(other[j]&&!r[j])for(const k of groups[isl[j]])r[k]=1;R.push(r);}
 let nMe=0,nOp=0,tm=0,to=0,bm=-1,bo=-1;for(let i=0;i<N;i++){nMe+=me[i];nOp+=op[i];if(tr[i]*me[i]>bm){bm=tr[i]*me[i];tm=i;}if(tr[i]*op[i]>bo){bo=tr[i]*op[i];to=i;}}
 const zero=new Uint8Array(N),rm=nMe?R[tm]:zero,ro=nOp?R[to]:zero,x=[];
 for(let i=0;i<N;i++){let troops=0,terr=0,threat=0;for(let j=0;j<N;j++){if(R[i][j]){troops+=tr[j];terr++;}if(R[j][i]&&tr[j]>threat)threat=tr[j];}
  const can=tr[i]>=2?1:0,side=me[i]*nOp+op[i]*nMe;x.push(Float32Array.from([troops*can/50,terr*can/Math.max(1,side),rm[i],ro[i],(nMe&&i===tm?1:0)+(nOp&&i===to?1:0),threat>=2?threat/30:0]));}
 return{x,isl,groups,tm,to,ro,tr,me,op};}
// per attack, if it takes w: extra troops / territories of mine their biggest stack could then get to (minus what it had if this kills it),
// whether that opens my biggest stack to it, and their troops I could go on to from there
function nnAccessAttack(M,A,w){const N=M.N,{isl,groups,tm,to,ro,tr,me}=A,mg=new Uint8Array(N);for(const j of M.adj[w])if(me[j]&&!mg[j])for(const k of groups[isl[j]])mg[k]=1;
 let opens=0;for(const k of M.adj[to])if(k===w||mg[k])opens=1;const kill=w===to?1:0;let aT=0,aN=0,top=0;
 if(kill){for(let k=0;k<N;k++)if(ro[k]){aT-=tr[k];aN--;}}else if(opens){aN=1;for(let k=0;k<N;k++)if(mg[k]&&!ro[k]){aT+=tr[k];aN++;if(k===tm)top=1;}}
 let on=-tr[w];for(const k of groups[isl[w]])on+=tr[k];return[aT/50,aN/20,top,on/50];}
// the graph body: returns per-territory states h and the board summary g
// the graph body: returns per-territory states h and the board summary g (reusing scratch buffers)
let NN_SCR=null;
function nnScratch(H,H2){if(NN_SCR&&NN_SCR.H===H&&NN_SCR.H2===H2)return NN_SCR;return NN_SCR={H,H2,agg:new Float32Array(H),cat2:new Float32Array(2*H),mlpH:new Float32Array(H2),z:new Float32Array(H),mean:new Float32Array(H),mx:new Float32Array(H)};}
function nnBody(F){const M=nnMap(),N=F.N,H=NNW['inp.bias'].s[0],H2=NNW['layers.0.0.bias'].s[0];let L=0;while(NNW['norms.'+L+'.weight'])L++;if(!L)L=4;
 const sc=nnScratch(H,H2),agg=sc.agg,cat2=sc.cat2,mlpH=sc.mlpH,z=sc.z;
 let h=[];for(let i=0;i<N;i++){const x=nnLin('inp',F.extra?nnCat(F.nodes[i],F.glob,F.extra[i]):nnCat(F.nodes[i],F.glob));if(!F.live[i])x.fill(0);h.push(x);}
 const deg=new Float32Array(N);for(let i=0;i<N;i++){let d=0;for(const j of M.adj[i])d+=F.live[j];deg[i]=Math.max(1,d);}
 let nh=Array.from({length:N},()=>new Float32Array(H));
 for(let l=0;l<L;l++){const g=NNW['norms.'+l+'.weight'].d,b=NNW['norms.'+l+'.bias'].d,gt=NNW.gates?NNW.gates.d[l]:null,lname='layers.'+l;
  for(let i=0;i<N;i++){agg.fill(0);const adj=M.adj[i];for(let ai=0;ai<adj.length;ai++){const hj=h[adj[ai]];for(let k=0;k<H;k++)agg[k]+=hj[k];}
   const invD=1/deg[i];for(let k=0;k<H;k++)agg[k]*=invD;
   const hi=h[i];cat2.set(hi,0);cat2.set(agg,H);
   nnMlp(lname,cat2,mlpH,z);
   const y=nh[i];let mu=0;for(let k=0;k<H;k++){const v=hi[k]+z[k];y[k]=v;mu+=v;}mu/=H;
   let vr=0;for(let k=0;k<H;k++){const d=y[k]-mu;vr+=d*d;}const invSd=1/Math.sqrt(vr/H+1e-5);
   if(F.live[i]){for(let k=0;k<H;k++)y[k]=(y[k]-mu)*invSd*g[k]+b[k];}else{y.fill(0);}
   if(gt!==null){for(let k=0;k<H;k++)y[k]=hi[k]+gt*(y[k]-hi[k]);}}
  const tmp=h;h=nh;nh=tmp;}
 let nl=0;for(let i=0;i<N;i++)nl+=F.live[i];nl=Math.max(1,nl);
 const mean=sc.mean,mx=sc.mx;mean.fill(0);mx.fill(-1e30);
 for(let i=0;i<N;i++){const hi=h[i],lv=F.live[i];for(let k=0;k<H;k++){mean[k]+=hi[k];const v=lv?hi[k]:-1e4;if(v>mx[k])mx[k]=v;}}
 const invL=1/nl;for(let k=0;k<H;k++)mean[k]*=invL;
 cat2.set(mean,0);cat2.set(mx,H);
 const g=nnLin('pool',cat2);for(let k=0;k<H;k++)if(g[k]<0)g[k]=0;return{h,g};}
// one decision. Returns scores (logits): deploy -> one per territory (-Infinity where not the mover's); attack / fortify -> one per
// candidate [from, to] plus a last one for stop / no fortify; movein -> one per size class; also the win estimate (value, -1..1)
function nnDecide(st){const F=nnFeatures(st);const{h,g}=nnBody(F);const out={value:Math.tanh(nnMlp('value',g)[0])};
 const ff9=NNW['fort_pair.0.weight']&&NNW['fort_pair.0.weight'].s[1]%128===9;// SM2: 3 more fortify facts
 const ffOf=(s,w)=>Float32Array.from(ff9?[Math.max(0,st.t[s]-1)/30,F.bord[s],F.bord[w],F.emax[s]/30,F.emax[w]/30,st.t[w]/30,F.entHeld[s],F.entHeld[w],F.inHeld[w]]:[Math.max(0,st.t[s]-1)/30,F.bord[s],F.bord[w],F.emax[s]/30,F.emax[w]/30,st.t[w]/30]);// a4: per-fortify facts
 if(st.kind==='deploy'){out.logits=h.map((hi,i)=>st.o[i]===st.p?nnMlp('deploy',nnCat(hi,g))[0]:-Infinity);if(F.fmt==='a4'||F.fmt==='c1')out.amt=i=>Array.from(nnMlp('dep_amt',nnCat(h[i],g)));}
 else if(st.kind==='attack'){out.logits=st.cand.map(([f,w])=>{const a=st.t[f]-1,d=st.t[w],P=nnLook('P',a,d);
   const base=[P,nnLook('ES',a,d)/30,nnLook('ED',a,d)/30,nnLook('WS',a,d)/30,P>=1-1e-6?1:0];
   if(F.fmt==='c1'){const T=nnC1T(),M=nnMap(),cw=(F.CP[0]===w||F.CP[1]===w)?1:0;const me2=Float32Array.from(F.me),op2=Float32Array.from(F.op);me2[w]=1;op2[w]=0;
    const SP=nnAcc()?[T.P,T.Pc]:[T.SP,T.SPc];base.push(SP[cw][nnCl(a)][nnCl(d)],(cw?T.Pc:T.P)[nnCl(a)][nnCl(d)],(nnIncSide(M,op2,F.live,F.CP)-F.incOp)/5,(nnIncSide(M,me2,F.live,F.CP)-F.incMe)/5,cw);if(F.acc)base.push(...nnAccessAttack(M,F.acc,w));}
   return nnCat(h[f],h[w],g,Float32Array.from(base));});
   // 13 Dec (Kappa SW11g): logits = [blitz j ... | stop | one roll j ...]; one roll j = att_pair(z) + att_one(z), only when st.oneOK
   const zs=out.logits,sc=zs.map(z=>nnMlp('att_pair',z)[0]);out.logits=sc.concat([nnLin('att_stop',g)[0]]);
   if(st.oneOK&&nnHas('att_one'))out.logits=out.logits.concat(zs.map((z,j)=>sc[j]+nnMlp('att_one',z)[0]));
   // 22 Dec (Alpha JV1): a whittle head instead: logits = [attack j ... | stop | whittle j ...], offered only with 3+ troops on both sides (sp_engine.py)
   else if(st.oneOK&&nnHas('att_whittle'))out.logits=out.logits.concat(zs.map((z,j)=>{const[f,w]=st.cand[j];return st.t[f]>=3&&st.t[w]>=3?sc[j]+nnMlp('att_whittle',z)[0]:-Infinity;}));}
 else if(st.kind==='fortify'){if(F.fmt==='a4'||F.fmt==='c1'){out.logits=st.cand.map(([s,w])=>nnMlp('fort_pair',nnCat(h[s],h[w],g,ffOf(s,w)))[0]).concat([nnLin('fort_none',g)[0]]);
   out.amt=s=>Array.from(nnMlp('fort_amt',nnCat(h[s[0]],h[s[1]],g,ffOf(s[0],s[1]))));
   if(NNW.after_w&&st.ctx&&st.cand.length)nnAfterFortify(st,out);}
  else{out.logits=st.cand.map(([s,w])=>nnMlp('fort_pair',nnCat(h[s],h[w],g))[0]).concat([nnLin('fort_none',g)[0]]);
  out.amt=s=>nnMlp('fort_amt',nnCat(h[s[0]],h[s[1]],g));}}
 else if(st.kind==='movein'){out.logits=Array.from(nnMlp('movein',nnCat(h[st.fw[0]],h[st.fw[1]],g)));}
 else if(st.kind==='trade'){out.logits=Array.from(nnMlp('trade',g));}// [hold, trade]
 else if(st.kind==='draft'){out.logits=h.map((hi,i)=>st.o[i]===-2?nnMlp('draft',nnCat(hi,g))[0]:-Infinity);}
 else if(st.kind==='capital'){out.logits=h.map((hi,i)=>st.o[i]===st.p?nnMlp('capital',nnCat(hi,g))[0]:-Infinity);}// C1: which own territory becomes the capital
 else if(st.kind==='place'){const L=[];h.forEach((hi,i)=>{const v=st.o[i]===st.p?nnMlp('place',nnCat(hi,g)):null;for(let c=0;c<7;c++)L.push(v?v[c]:-Infinity);});out.logits=L;}// territory*7 + size
 return out;}
// SM2: the network judges the board each of its top 8 candidate fortifies would leave (and no fortify), from the opponent's side as it
// starts its turn (Alpha's score = minus that estimate); the others get the worst of these; centred; added with the learned weight after_w
function nnAfterFortify(st,out){const K=st.cand.length,q=1-st.p,cd=st.cards||NN_NOCARDS;const idx=[...Array(K).keys()].sort((a,b)=>out.logits[b]-out.logits[a]).slice(0,8);
 const vals=[];for(const k of idx.concat([-1])){const o=Array.from(st.o),t=Array.from(st.t);if(k>=0){const[s,w]=st.cand[k];const n=nnChunk(nnArgmax(out.amt(st.cand[k])),t[s]-1);t[s]-=n;t[w]+=n;}
  const so={kind:'deploy',o,t,p:q,first:!st.first,turn:(st.turn||0)+1,r:income({o,t},q,st.ctx)+((st.turn||0)+1===1?3:0),cards:{c:cd.c,tv:cd.tv,hand:[0,0,0,0],ht:[]},cap:0,hist:null};
  const F=nnFeatures(so);const{g}=nnBody(F);vals.push(-Math.tanh(nnMlp('value',g)[0]));}
 const worst=Math.min(...vals);const aft=new Array(K).fill(worst).concat([vals[vals.length-1]]);idx.forEach((k,j)=>aft[k]=vals[j]);const m=aft.reduce((a,b)=>a+b,0)/aft.length;
 const wgt=NNW.after_w.d[0];out.logits=out.logits.map((v,i)=>v+wgt*(aft[i]-m));out.aft=aft.map(a=>a-m);}
function nnSample(logits,rng){let mx=-Infinity;for(const v of logits)if(v>mx)mx=v;const e=logits.map(v=>v===-Infinity?0:Math.exp(v-mx));let u=(rng||Math.random)()*e.reduce((a,b)=>a+b,0);for(let i=0;i<e.length;i++){u-=e[i];if(u<=0)return i;}return nnArgmax(logits);}
// the opening and trades (s3 networks): a territory pick; the secret placement (sampled, so it varies); trade (true) or hold
function nnDraftPick(S,p,first,free){const o=Array.from(S.o).map((v,i)=>free.has(i)?-2:v),t=o.map(v=>v===-1?0:1);return nnArgmax(nnDecide({kind:'draft',o,t,p,first:first===p,turn:0}).logits);}
// forced openings (as in training, sp_engine.opening force): a model with openMix picks one of its entries at random each game;
// k = 2 or 3: exactly k stacks, each at least min(7, troops / k) on top of its 1, on different territories, at most one per bonus
// (Supermax: except Admin); 0 = its own free placement
function nnPlacement(S,p,first,n,rng){const om=typeof NN_MODELS!=='undefined'&&NN_MODELS[BOT]&&NN_MODELS[BOT].openMix;if(om){const k=om[((rng||Math.random)()*om.length)|0];NN_LAST_OPEN=k;if(k>=1)return nnPlacementForced(S,p,first,n,k,rng);}else NN_LAST_OPEN=null;return nnPlacementFree(S,p,first,n,rng);}
let NN_LAST_OPEN=null;
// placeTop:true: every placement step is the network's favourite (no sampling); the opening type is still random when openMix is set
function nnPlaceTop(){return typeof NN_MODELS!=='undefined'&&!!NN_MODELS[BOT]&&!!NN_MODELS[BOT].placeTop;}
function nnPlacementForced(S,p,first,n,k,rng){const o=Array.from(S.o),t=o.map(v=>v===-1?0:1);let R=n;const add={};const own=ctx.live.filter(i=>o[i]===p);k=Math.min(k,own.length);
 const mn=Math.min(7,Math.floor(R/k)),groups=ctx.conts.filter(c=>c.name!=='Admin'&&c.bonus>0&&c.m.length).map(c=>new Set(c.m)),used=[];
 for(let j=0;j<k;j++){let ok=own.filter(i=>!used.includes(i));const full=groups.filter(g=>used.some(u=>g.has(u)));const ok2=ok.filter(i=>!full.some(g=>g.has(i)));if(ok2.length)ok=ok2;const okS=new Set(ok);
  const lg=nnDecide({kind:'place',o,t,p,first:first===p,turn:0,r:R}).logits.map((v,x)=>okS.has(Math.floor(x/7))?v:-Infinity);const y=nnPlaceTop()?nnArgmax(lg):nnSample(lg,rng);const i=Math.floor(y/7);
  const m=j===k-1?R:Math.max(mn,Math.min(R-mn*(k-j-1),nnPlaceAmount(y%7,R)));t[i]+=m;add[i]=(add[i]||0)+m;R-=m;used.push(i);}
 return Object.entries(add).map(([i,m])=>[+i,m]).sort((a,b)=>b[1]-a[1]);}
function nnPlacementFree(S,p,first,n,rng){const o=Array.from(S.o),t=o.map(v=>v===-1?0:1);let R=n;const add={};
 while(R>0){const lg=nnDecide({kind:'place',o,t,p,first:first===p,turn:0,r:R}).logits;const k=nnPlaceTop()?nnArgmax(lg):nnSample(lg,rng);const i=Math.floor(k/7),m=nnPlaceAmount(k%7,R);t[i]+=m;add[i]=(add[i]||0)+m;R-=m;}
 return Object.entries(add).map(([i,m])=>[+i,m]).sort((a,b)=>b[1]-a[1]);}
function nnTradeDecision(S,p,first,turn,cards,hist){return nnArgmax(nnDecide({kind:'trade',o:S.o,t:S.t,p,first:first===p,turn,cards,cap:0,hist:hist||null}).logits)===1;}
const nnArgmax=a=>{let b=0;for(let i=1;i<a.length;i++)if(a[i]>a[b])b=i;return b;};
function nnTopProb(logits,idx){let mx=-Infinity;for(let i=0;i<logits.length;i++)if(logits[i]>mx)mx=logits[i];if(!isFinite(mx)||logits[idx]===-Infinity)return null;let s=0;for(let i=0;i<logits.length;i++)if(logits[i]>-Infinity)s+=Math.exp(logits[i]-mx);return s>0?Math.round(Math.exp(logits[idx]-mx)/s*100):null;}
function nnLegalAttacks(S,p,ctx){const a=[];for(const f of ctx.live)if(S.o[f]===p&&S.t[f]>=2)for(const w of ctx.adj[f])if(S.o[w]===1-p)a.push([f,w]);return a;}
function nnLegalForts(S,p,ctx){const a=[];for(const s of ctx.live){if(S.o[s]!==p||S.t[s]<2)continue;const seen=new Uint8Array(NT);seen[s]=1;const q=[s];
 for(let qi=0;qi<q.length;qi++)for(const w of ctx.adj[q[qi]]){if(seen[w]||S.o[w]!==p)continue;seen[w]=1;q.push(w);a.push([s,w]);}}return a;}
// a whole turn for player p, played from the network (same events as seer5Turn, so the game shows it the same way).
// Deploy: every territory whose share is at least NNB.DEP_SPLIT gets troops in proportion (usually just the top one).
// Attack: the top choice, until that is "stop". Move-in: the chosen size. Fortify: the top choice; "part" moves half the stack.
// ===== Elimination & Capital Conquest finisher (models with finish:true) =====
// Matches sp_engine.py finish_plan: before the network plays its turn, look for a deploy and a chain of attacks, each a certain
// win with Balanced Blitz odds (planned with the fewest troops each battle can leave).
// - In Capital Conquest from turn >= 5 (player 2's round 3 turn onward), if p holds its own capital and 1-p holds theirs,
//   first check for a certain capture of the enemy capital (up to 6 steps) -> wins immediately / at end of turn.
// - Otherwise (or in World Domination), check for a certain full elimination of all enemy territories this turn.
const FIN={nodes:40000,ms:250,last:null};
const FMA=new Map();function finMinA(d,cap){const key=d*2+(cap?1:0);let a=FMA.get(key);if(a!==undefined)return a;a=1;while(a<2000&&!sureWin(a,d,cap))a++;FMA.set(key,a);return a;}
function capFinishTarget(S,p,turn){if(typeof CAPS==='undefined'||!CAPS||typeof CAPOF==='undefined'||turn<5)return -1;const my=CAPOF[p],op=CAPOF[1-p];return my>=0&&op>=0&&S.o[my]===p&&S.o[op]===1-p?op:-1;}
function finishPlan(S,p,ctx,R,target=-1){if(tzMap())return null;const t0=Date.now();const o=Int8Array.from(S.o),t=Int16Array.from(S.t);const start=new Uint8Array(o.length);
 let enemy=0;for(const i of ctx.live){if(o[i]===p)start[i]=1;else if(o[i]===1-p)enemy++;}if(!enemy)return null;
 if(target>=0&&o[target]!==1-p)return null;
 let dT=null;if(target>=0){dT=new Int16Array(o.length).fill(99);dT[target]=0;const q=[target];for(let qi=0;qi<q.length;qi++)for(const w of ctx.adj[q[qi]])if(dT[w]===99){dT[w]=dT[q[qi]]+1;q.push(w);}}
 const dep=new Int16Array(o.length),att=new Uint8Array(o.length),steps=[],seen=new Set();let nodes=0,out=null;
 function dfs(pool,left){if((target<0&&!left)||(target>=0&&o[target]===p)){out={dep:Int16Array.from(dep),steps:steps.slice()};return true;}
  if(target>=0&&steps.length>=6)return false;
  if(++nodes>FIN.nodes||Date.now()-t0>FIN.ms)return false;const key=pool+'|'+o.join(',')+'|'+t.join(',');if(seen.has(key))return false;seen.add(key);
  const opts=[];for(const w of ctx.live){if(o[w]!==1-p)continue;const cap=isCap(w),need=finMinA(t[w],cap);
   for(const f of ctx.adj[w]){if(o[f]!==p)continue;const av=t[f]-1;const xs=[];if(av>=need)xs.push(0);else if(start[f]&&!att[f]&&av+pool>=need)xs.push(need-av);else continue;if(start[f]&&!att[f]&&pool>xs[0])xs.push(pool);
    for(const x of xs){const a=sureWin(av+x,t[w],cap);if(!a)continue;const ks=[0];if(target<0){for(const v of ctx.adj[f])if(v!==w&&o[v]===1-p){const k=finMinA(t[v],isCap(v));if(a-k>=Math.max(1,Math.min(3,a))&&!ks.includes(k))ks.push(k);}}
     for(const k of ks){const prio=target>=0?((w===target?1000:0)-dT[w]*10+a):a-k+0.001*k;opts.push([prio,f,w,x,a,k]);}}}}
  opts.sort((u,v)=>v[0]-u[0]);
  for(const[,f,w,x,a,k]of opts){const of=t[f],ow=t[w],af=att[f];att[f]=1;t[f]+=x;dep[f]+=x;o[w]=p;t[w]=a-k;t[f]=1+k;steps.push([f,w,k]);
   if(dfs(pool-x,left-1))return true;steps.pop();o[w]=1-p;t[w]=ow;t[f]=of;dep[f]-=x;att[f]=af;if(out===null&&(nodes>FIN.nodes||Date.now()-t0>FIN.ms))return false;}
  return false;}
 dfs(R,enemy);FIN.last={nodes,ms:Date.now()-t0,found:!!out,target};if(!out)return null;
 // any troops not needed go on the first attacker
 let used=0;for(const i of ctx.live)used+=out.dep[i];if(R>used)out.dep[out.steps[0][0]]+=R-used;return out;}
// slow rolling (models with slow:true): true random dice, one roll at a time, whenever they give a better chance to take the
// territory than Balanced Blitz, blitzing the rest once Blitz is better (as Seer 6 Lite does); otherwise an ordinary blitz
const SLOW_ALL=true;// every neural bot slow-rolls when true dice give the better chance (not on True Zero dice maps), except noSlow:true (Alpha JV2)
function nnAtt(S,f,w,rng){const a=S.t[f]-1,d=S.t[w],cap=isCap(w);LAST_SWITCH=null;
 if(tzMap()||NN_MODELS[BOT]&&NN_MODELS[BOT].noSlow||!SLOW_ALL&&(!NN_MODELS[BOT]||!NN_MODELS[BOT].slow)||a<1||trueP(a,d,cap)<=bbBattle(a,d,cap).p){LAST_DICE=tzMap()?'tz':'bb';return attack(S,f,w,rng);}
 LAST_DICE='true';const r=trueBlitz(a,d,rng,cap),ra=(r/1000)|0,rd=r%1000;if(rd===0){S.o[w]=S.o[f];S.t[w]=ra;S.t[f]=1;return true;}S.t[f]=1;S.t[w]=rd;return false;}
// one round of true dice (13 Dec, the att_one head): attacker up to 3 dice, defender up to 2 (3 on a capital); returns true on capture
function nnRollOnce(S,f,w,rng){LAST_DICE='one';LAST_SWITCH=null;const ad=Math.min(3,S.t[f]-1),dd=Math.min(isCap(w)?3:2,S.t[w]),die=()=>1+((rng()*6)|0);
 const A=Array.from({length:ad},die).sort((x,y)=>y-x),D=Array.from({length:dd},die).sort((x,y)=>y-x);let la=0,ld=0;for(let k=0;k<Math.min(ad,dd);k++){if(A[k]>D[k])ld++;else la++;}
 S.t[f]-=la;S.t[w]-=ld;if(S.t[w]<=0){S.o[w]=S.o[f];S.t[w]=S.t[f]-1;S.t[f]=1;return true;}return false;}
function runFinish(S,p,ctx,rng,plan,rec,target=-1){LAST_DICE='bb';LAST_SWITCH=null;rec&&rec('note',-1,-1,100,0,false,{fin:target>=0?'cap':'elim'});for(const i of ctx.live)if(plan.dep[i]>0){S.t[i]+=plan.dep[i];rec&&rec('deploy',i,-1,plan.dep[i]);}
 for(const[f,w,k]of plan.steps){if(S.o[w]===p)continue;const a0=S.t[f]-1,d0=S.t[w];const won=attack(S,f,w,rng);if(won){S.cap=1;const a=S.t[w];const kk=Math.min(k,a-Math.min(3,a));if(kk>0){S.t[w]-=kk;S.t[f]+=kk;}}rec&&rec('attack',f,w,a0,d0,won);if(!won||!alive(S,1-p,ctx)||(target>=0&&S.o[target]===p))break;}}
function finishOn(){return typeof NN_MODELS!=='undefined'&&!!NN_MODELS[BOT]&&!!NN_MODELS[BOT].finish;}
function anyFinishPlan(S,p,ctx,R,turn){const capT=capFinishTarget(S,p,turn);if(capT>=0){const cp=finishPlan(S,p,ctx,R,capT);if(cp)return{plan:cp,target:capT};}const ep=finishPlan(S,p,ctx,R);return ep?{plan:ep,target:-1}:null;}
// a certain capital capture or elimination that needs this turn's trade-in: trade even if the network would hold
function finishTradeHelps(S,p,ctx,R,turn=0){return finishOn()&&!anyFinishPlan(S,p,ctx,R,turn)&&!!anyFinishPlan(S,p,ctx,R+tradeVal(S.k),turn);}
function nnTurn(S,p,ctx,rng,extra,first,turn,rec,cards,hist){if(!NNW)throw new Error('neural network weights not loaded');
 const R=income(S,p,ctx)+extra;if(finishOn()){const fp=anyFinishPlan(S,p,ctx,R,turn);if(fp){runFinish(S,p,ctx,rng,fp.plan,rec,fp.target);return;}}const base={p,first,turn,cards:cards||NN_NOCARDS,hist:hist||null};
 const A4=nnFmt()==='a4'||nnHas('att_whittle')||nnAcc();// deploy in steps and use the 7 fortify sizes, as in training (the Kappa nets still take the older branch)
 if(A4){let left=R;for(let step=0;step<NNB.DEP_STEPS&&left>0;step++){const d=nnDecide({...base,kind:'deploy',o:S.o,t:S.t,r:left});const i=nnArgmax(d.logits);const conf=rec?nnTopProb(d.logits,i):null;
   const n=step===NNB.DEP_STEPS-1?left:nnChunk(nnArgmax(d.amt(i)),left);S.t[i]+=n;left-=n;rec&&rec('deploy',i,-1,n,0,false,conf!=null?{conf}:null);}}
 else{const dl=nnDecide({...base,kind:'deploy',o:S.o,t:S.t,r:R}).logits;let mx=-Infinity;for(const v of dl)if(v>mx)mx=v;const ex=dl.map(v=>v===-Infinity?0:Math.exp(v-mx));const se=ex.reduce((a,b)=>a+b,0);
 let picks=ex.map((v,i)=>[i,v/se]).filter(([,q])=>q>=NNB.DEP_SPLIT).sort((a,b)=>b[1]-a[1]);if(!picks.length)picks=[[nnArgmax(dl),1]];
 const tot=picks.reduce((a,[,q])=>a+q,0);let left=R;const dep=picks.map(([i,q],k)=>{const n=k===picks.length-1?left:Math.round(R*q/tot);left-=n;return[i,n,Math.round(q*100)];});
 for(const[i,n,conf]of dep)if(n>0){S.t[i]+=n;rec&&rec('deploy',i,-1,n,0,false,{conf});}}
 let ones=0;for(let g=0;g<80;g++){const cand=nnLegalAttacks(S,p,ctx);if(!cand.length)break;const d=nnDecide({...base,kind:'attack',o:S.o,t:S.t,cand,cap:S.cap,oneOK:ones<60&&!tzMap()});const y=nnArgmax(d.logits);if(y===cand.length)break;
  const conf=rec?nnTopProb(d.logits,y):null;
  if(y>cand.length&&nnHas('att_whittle')){const[f,w]=cand[y-cand.length-1];ones++;// whittle: true dice, one roll at a time, until either side has under 3 troops (never captures)
   while(S.t[f]>=3&&S.t[w]>=3){const a0=S.t[f]-1,d0=S.t[w];nnRollOnce(S,f,w,rng);rec&&rec('roll',f,w,a0,d0,false,conf!=null?{conf}:null);}continue;}
  if(y>cand.length){const[f,w]=cand[y-cand.length-1];const a0=S.t[f]-1,d0=S.t[w];ones++;g--;const won=nnRollOnce(S,f,w,rng);
   if(won){S.cap=1;const a=S.t[w],mn=Math.min(3,a);if(a>mn){const c=nnArgmax(nnDecide({...base,kind:'movein',o:S.o,t:S.t,a,mn,fw:[f,w],cap:S.cap}).logits);const m=nnMoveinAmount(c,a,mn);S.t[w]=m;S.t[f]=1+a-m;}}
   rec&&rec(won?'attack':'roll',f,w,a0,d0,won,conf!=null?{conf}:null);if(won&&!alive(S,1-p,ctx))return true;continue;}
  const[f,w]=cand[y];const a0=S.t[f]-1,d0=S.t[w];const won=nnAtt(S,f,w,rng);if(won){S.cap=1;const a=S.t[w],mn=Math.min(3,a);
   if(a>mn){const c=nnArgmax(nnDecide({...base,kind:'movein',o:S.o,t:S.t,a,mn,fw:[f,w],cap:S.cap}).logits);const m=nnMoveinAmount(c,a,mn);S.t[w]=m;S.t[f]=1+a-m;}}
  rec&&rec('attack',f,w,a0,d0,won,conf!=null?{conf}:null);if(!alive(S,1-p,ctx))return true;}
 const fc=nnLegalForts(S,p,ctx);if(fc.length){const d=nnDecide({...base,kind:'fortify',o:S.o,t:S.t,cand:fc,cap:S.cap,ctx});const y=nnArgmax(d.logits);
  if(y<fc.length){const conf=rec?nnTopProb(d.logits,y):null;const[s,w]=fc[y];let n;if(A4)n=nnChunk(nnArgmax(d.amt(fc[y])),S.t[s]-1);else{const part=nnArgmax(d.amt(fc[y]))===1;n=part?Math.max(1,Math.ceil((S.t[s]-1)/2)):S.t[s]-1;}S.t[s]-=n;S.t[w]+=n;rec&&rec('fortify',s,w,n,0,false,conf!=null?{conf}:null);}}
 return false;}
// ================= Zero SM1: the Alpha Zero SM network (format z1) and its small search =================
// Raw inputs only (owner, troops, on my card, the last 8 half-turns' troop and owner changes, its bonus and the bonus's value, plus the
// whole-board numbers), 8 rounds along borders, no gates. It plays as in its training tests: Gumbel search without exploration on the
// draft (2 trials), the opening placement as a whole plan (64), card trades (2), deploy steps (2) and fortifies (8); attacks and move-ins
// are the network's top choice. Port of nn/z1feat.py, z1net.py, gumbel.py and az_policy.py.
const ZK=['deploy','attack','movein','fortify','trade','draft','place'];
const ZS={open:64,fort:8,deploy:2,trade:2,draft:1,draftLate:8,draftSplit:0.75,CV:50,CS:0.1,MAXPLACE:12,PLANS:8};// draft: 1 trial for the first 3/4 of the picks, then 8
const zIsZ=()=>!!(NNW&&NNW.__fmt==='z1');
let ZHB=null,ZHB_T=-2;// the board at every half-turn boundary, oldest first ({o,t}); the last 9 are kept
function zHbReset(){ZHB=null;ZHB_T=-2;}
function zHbDraftEnd(S){ZHB=[{o:Int8Array.from(S.o),t:Int16Array.from(S.t)}];ZHB_T=-1;}
function zHbTurn(S,turn){if(!ZHB||ZHB_T===turn)return;ZHB.push({o:Int8Array.from(S.o),t:Int16Array.from(S.t)});if(ZHB.length>9)ZHB.shift();ZHB_T=turn;}
function zHistOf(boards,p){const N=NT,h=new Int8Array(N*16);if(!boards)return h;const nb=boards.length;
 for(let k=0;k<8;k++){const e=nb-1-k,s=e-1;if(s<0)break;const B0=boards[s],B1=boards[e];
  for(let i=0;i<N;i++){let d=B1.t[i]-B0.t[i];d=d>127?127:d<-127?-127:d;h[i*16+2*k]=d;if(B1.o[i]!==B0.o[i])h[i*16+2*k+1]=B1.o[i]===p?1:B1.o[i]===1-p?-1:0;}}
 return h;}
// st: {kind, o (-2 = not picked yet), t, p, first (p moved first), turn, r, a, mn, cards {c, hand, ht, k}, cap, hist (Int8Array N*16)}
function zInput(st){const M=nnMap(),N=M.N,C=M.C,p=st.p,cd=st.cards||{c:[0,0],hand:[0,0,0,0],ht:[],k:0};const ht=new Set(cd.ht||[]);
 const g=new Float32Array(19);g[ZK.indexOf(st.kind)]=1;g[7]=(st.turn||0)/40;g[8]=st.first?1:0;g[9]=(st.r||0)/20;g[10]=(st.a||0)/30;g[11]=(st.mn||0)/3;
 for(let j=0;j<4;j++)g[12+j]=(cd.hand[j]||0)/5;g[16]=(cd.c[1-p]||0)/5;g[17]=(cd.k||0)/10;g[18]=st.cap?1:0;
 const H=st.hist,X=[],live=new Float32Array(N);
 for(let i=0;i<N;i++){const v=st.o[i];const code=v===p?1:v===1-p?2:v===-2?3:0;live[i]=code?1:0;const x=new Float32Array(23+C+19);x[code]=1;x[4]=st.t[i]/30;x[5]=ht.has(i)?1:0;
  if(H)for(let k=0;k<16;k++)x[6+k]=k%2===0?H[i*16+k]/30:H[i*16+k];const c=M.contOf[i];if(c>=0){x[22+c]=1;x[22+C]=M.bonus[c]/10;}x.set(g,23+C);X.push(x);}
 return{X,live,N};}
function zBody(I){const M=nnMap(),N=I.N,H=NNW['inp.bias'].s[0];let L=0;while(NNW['norms.'+L+'.weight'])L++;
 let h=[];for(let i=0;i<N;i++){const x=nnLin('inp',I.X[i]);if(!I.live[i])x.fill(0);h.push(x);}
 const deg=new Float32Array(N);for(let i=0;i<N;i++){let d=0;for(const j of M.adj[i])d+=I.live[j];deg[i]=Math.max(1,d);}
 for(let l=0;l<L;l++){const gw=NNW['norms.'+l+'.weight'].d,gb=NNW['norms.'+l+'.bias'].d;const nh=[];
  for(let i=0;i<N;i++){if(!I.live[i]){nh.push(new Float32Array(H));continue;}const agg=new Float32Array(H);for(const j of M.adj[i]){const hj=h[j];for(let k=0;k<H;k++)agg[k]+=hj[k];}
   for(let k=0;k<H;k++)agg[k]/=deg[i];const z=nnMlp('layers.'+l,nnCat(h[i],agg));const y=new Float32Array(H);let mu=0;for(let k=0;k<H;k++){y[k]=h[i][k]+z[k];mu+=y[k];}mu/=H;
   let v=0;for(let k=0;k<H;k++)v+=(y[k]-mu)*(y[k]-mu);v/=H;const sd=Math.sqrt(v+1e-5);for(let k=0;k<H;k++)y[k]=(y[k]-mu)/sd*gw[k]+gb[k];nh.push(y);}
  h=nh;}
 let nl=0;for(let i=0;i<N;i++)nl+=I.live[i];nl=Math.max(1,nl);const mean=new Float32Array(H),mx=new Float32Array(H).fill(-1e30);
 for(let i=0;i<N;i++)for(let k=0;k<H;k++){mean[k]+=h[i][k];const v=I.live[i]?h[i][k]:-1e4;if(v>mx[k])mx[k]=v;}for(let k=0;k<H;k++)mean[k]/=nl;
 const g=nnLin('pool',nnCat(mean,mx));for(let k=0;k<H;k++)if(g[k]<0)g[k]=0;return{h,g};}
const zValue=st=>{const{g}=zBody(zInput(st));return Math.tanh(nnMlp('value',g)[0]);};
function zDecide(st){const{h,g}=zBody(zInput(st));const out={value:Math.tanh(nnMlp('value',g)[0])},o=st.o,p=st.p;
 if(st.kind==='deploy'){out.logits=h.map((hi,i)=>o[i]===p?nnMlp('deploy',nnCat(hi,g))[0]:-Infinity);out.amt=i=>Array.from(nnMlp('dep_amt',nnCat(h[i],g)));}
 else if(st.kind==='draft')out.logits=h.map((hi,i)=>o[i]===-2?nnMlp('draft',nnCat(hi,g))[0]:-Infinity);
 else if(st.kind==='place'){const L=[];h.forEach((hi,i)=>{const v=o[i]===p?nnMlp('place',nnCat(hi,g)):null;for(let c=0;c<7;c++)L.push(v?v[c]:-Infinity);});out.logits=L;}
 else if(st.kind==='trade')out.logits=Array.from(nnMlp('trade',g));
 else if(st.kind==='attack')out.logits=st.cand.map(([f,w])=>nnMlp('att_pair',nnCat(h[f],h[w],g))[0]).concat([nnLin('att_stop',g)[0]]);
 else if(st.kind==='fortify'){out.logits=st.cand.map(([s,w])=>nnMlp('fort_pair',nnCat(h[s],h[w],g))[0]).concat([nnLin('fort_none',g)[0]]);out.amt=k=>Array.from(nnMlp('fort_amt',nnCat(h[st.cand[k][0]],h[st.cand[k][1]],g)));}
 else if(st.kind==='movein')out.logits=Array.from(nnMlp('movein',nnCat(h[st.fw[0]],h[st.fw[1]],g)));
 return out;}
function zLsm(a){let m=-Infinity;for(const v of a)if(v>m)m=v;let s=0;for(const v of a)if(v>-1e30)s+=Math.exp(v-m);const ls=Math.log(s);return a.map(v=>v>-1e30?v-m-ls:-Infinity);}
const zLse=(a,b)=>{if(a<b)[a,b]=[b,a];return b===-Infinity?a:a+Math.log1p(Math.exp(b-a));};
// Gumbel root search without exploration noise: the top m by logit are each judged once; returns the chosen index
function zSearch(logits,m,evaluate,vroot){const n=logits.length;if(n<2)return 0;const order=[...Array(n).keys()].sort((a,b)=>logits[b]-logits[a]);
 const cand=order.slice(0,Math.max(1,Math.min(m,n))).filter(a=>logits[a]>-1e30);if(cand.length<2)return cand[0];const vals=evaluate(cand);
 const lp=zLsm(logits),pi=lp.map(v=>v>-1e30?Math.exp(v):0);let vp=0,sq=0;cand.forEach((a,j)=>{vp+=pi[a];sq+=pi[a]*vals[j];});
 const vmix=vp>0?(vroot+cand.length/vp*sq)/(1+cand.length):vroot;const q=new Array(n).fill(vmix);cand.forEach((a,j)=>q[a]=vals[j]);
 let lo=Infinity,hi=-Infinity;for(const v of q){if(v<lo)lo=v;if(v>hi)hi=v;}const span=Math.max(hi-lo,1e-8),sc=(ZS.CV+1)*ZS.CS;
 let best=cand[0],bv=-Infinity;for(const a of cand){const v=logits[a]+sc*(q[a]-lo)/span;if(v>bv){bv=v;best=a;}}return best;}
const zNoCards={c:[0,0],hand:[0,0,0,0],ht:[],k:0};
const zCards=p=>({...nnCards(p),k:S.k});
function zDraftPick(S,p,first,free){const o=Array.from(S.o).map((v,i)=>free.has(i)?-2:v),t=o.map(v=>v===-1?0:1),fl=[...free];const nAll=o.filter(v=>v!==-1).length;
 const mD=(nAll-fl.length)>=ZS.draftSplit*nAll?ZS.draftLate:ZS.draft;
 const out=zDecide({kind:'draft',o,t,p,first:first===p,turn:0,cards:zNoCards});const L=fl.map(i=>out.logits[i]);
 const a=zSearch(L,mD,cand=>cand.map(j=>{const o2=o.slice();o2[fl[j]]=p;if(fl.length-1>0)return -zValue({kind:'draft',o:o2,t,p:1-p,first:first===1-p,turn:0,cards:zNoCards});
  const R=40-o2.filter(v=>v===p).length;return zValue({kind:'place',o:o2,t,p,first:first===p,turn:0,cards:zNoCards,r:R});}),out.value);
 return fl[a];}
function zSamplePlans(o,t0,me,first,R0,K,rng){const plans=[];for(let k=0;k<K;k++)plans.push({t:Array.from(t0),R:R0,lp:0,steps:[]});
 for(let step=0;step<ZS.MAXPLACE;step++){const live=plans.filter(pl=>pl.R>0);if(!live.length)break;
  for(const pl of live){let lg=zDecide({kind:'place',o,t:pl.t,p:me,first:first===me,turn:0,cards:zNoCards,r:pl.R}).logits;
   if(step===ZS.MAXPLACE-1)lg=lg.map((v,a)=>a%7===0?v:-Infinity);const lp=zLsm(lg);let u=rng(),act=-1;for(let a=0;a<lp.length;a++){if(lp[a]<-50)continue;u-=Math.exp(lp[a]);if(u<0){act=a;break;}}
   if(act<0)act=nnArgmax(lp);const i=Math.floor(act/7),m=nnPlaceAmount(act%7,pl.R);pl.steps.push(act);pl.lp+=lp[act];pl.t[i]+=m;pl.R-=m;}}
 return plans;}
function zPlacement(S,p,first,R,rng){rng=rng||Math.random;const o=Array.from(S.o),t=o.map(v=>v===-1?0:1),q=1-p;
 const mine=zSamplePlans(o,t,p,first,R,ZS.PLANS,rng);const byKey=new Map();for(const pl of mine){const key=pl.t.join(',');const e=byKey.get(key);if(e)e.lp=zLse(e.lp,pl.lp);else byKey.set(key,{...pl});}
 const cands=[...byKey.values()];let ch=0;
 if(cands.length>1){const Rq=40-o.filter(v=>v===q).length,J=Math.max(1,Math.floor(ZS.open/cands.length));const opp=zSamplePlans(o,t,q,first,Rq,J,rng);
  const dEnd={o:Int8Array.from(o),t:Int16Array.from(t)};const root=zValue({kind:'place',o,t,p,first:first===p,turn:0,cards:zNoCards,r:R});
  ch=zSearch(cands.map(c=>c.lp),ZS.open,idx=>idx.map(a=>{let s=0;for(const op of opp){const tt=o.map((v,i)=>v===p?cands[a].t[i]:v===q?op.t[i]:0);
    const v=zValue({kind:'deploy',o,t:tt,p:first,first:true,turn:0,cards:zNoCards,hist:zHistOf([dEnd,{o:Int8Array.from(o),t:Int16Array.from(tt)}],first),r:income({o,t:tt},first,ctx)});s+=p===first?v:-v;}
   return s/opp.length;}),root);}
 const add={};for(let i=0;i<o.length;i++)if(o[i]===p&&cands[ch].t[i]>1)add[i]=cands[ch].t[i]-1;
 return Object.entries(add).map(([i,m])=>[+i,m]).sort((a,b)=>b[1]-a[1]);}
// what trading set bs would do: its value, the territory that gets the 2 extra troops, the hand left
function zTradeInfo(p,bs){const cs=bs.map(i=>hands[p][i]);const left=hands[p].filter((_,i)=>!bs.includes(i));
 return{tv:tradeVal(S.k),plus2:bonusSpot(cs,p),hand:[0,1,2,3].map(s=>left.filter(c=>c.s===s).length),ht:left.filter(c=>c.t>=0).map(c=>c.t)};}
function zTradeDecision(S,p,first,turn,cards,ti){const hist=zHistOf(ZHB,p);const base={p,first,turn,hist};const out=zDecide({...base,kind:'trade',o:S.o,t:S.t,cards});
 const R=income(S,p,ctx)+(turn===1?3:0);
 return zSearch(out.logits,ZS.trade,cand=>cand.map(a=>{if(a===0)return zValue({...base,kind:'deploy',o:S.o,t:S.t,cards,r:R});const t2=Int16Array.from(S.t);if(ti.plus2>=0)t2[ti.plus2]+=2;
   const c2=cards.c.slice();c2[p]-=3;return zValue({...base,kind:'deploy',o:S.o,t:t2,cards:{c:c2,hand:ti.hand,ht:ti.ht,k:(cards.k||0)+1},r:R+ti.tv});}),out.value)===1;}
// a whole turn for player p (after any trade); extra = the second mover's 3 plus any trade
function zTurn(S,p,ctx,rng,extra,first,turn,rec,cards){if(!NNW)throw new Error('neural network weights not loaded');
 const hist=zHistOf(ZHB,p),base={p,first,turn,cards,hist};let left=income(S,p,ctx)+extra;
 for(let step=0;step<NNB.DEP_STEPS&&left>0;step++){const last=step===NNB.DEP_STEPS-1;const d=zDecide({...base,kind:'deploy',o:S.o,t:S.t,r:left});
  const own=[];for(let i=0;i<NT;i++)if(S.o[i]===p)own.push(i);const lt=zLsm(own.map(i=>d.logits[i]));const groups=[],where=new Map();
  own.forEach((i,j)=>{const la=zLsm(d.amt(i));for(let c=0;c<7;c++){const m=last?left:nnChunk(c,left),key=i*1000+m;const g=where.get(key);
   if(g!==undefined){groups[g].l=zLse(groups[g].l,lt[j]+la[c]);if(la[c]>groups[g].bl){groups[g].bl=la[c];groups[g].c=c;}}else{where.set(key,groups.length);groups.push({i,m,l:lt[j]+la[c],c,bl:la[c]});}}});
  const k=zSearch(groups.map(x=>x.l),ZS.deploy,cand=>cand.map(a=>{const t2=Int16Array.from(S.t);t2[groups[a].i]+=groups[a].m;const R2=left-groups[a].m;
   return zValue({...base,kind:R2>0?'deploy':'attack',o:S.o,t:t2,r:R2});}),d.value);
  const{i,m}=groups[k];const conf=rec?Math.round(Math.exp(groups[k].l)*100):null;S.t[i]+=m;left-=m;rec&&rec('deploy',i,-1,m,0,false,conf!=null?{conf}:null);}
 for(let n=0;n<200;n++){const cand=nnLegalAttacks(S,p,ctx);if(!cand.length)break;const d=zDecide({...base,kind:'attack',o:S.o,t:S.t,cand,cap:S.cap});const y=nnArgmax(d.logits);if(y===cand.length)break;
  const conf=rec?nnTopProb(d.logits,y):null;
  const[f,w]=cand[y];const a0=S.t[f]-1,d0=S.t[w];const won=nnAtt(S,f,w,rng);if(won){S.cap=1;const a=S.t[w],mn=Math.min(3,a);
   if(a>mn){const c=nnArgmax(zDecide({...base,kind:'movein',o:S.o,t:S.t,a,mn,fw:[f,w],cap:1}).logits);const m=nnMoveinAmount(c,a,mn);S.t[w]=m;S.t[f]=1+a-m;}}
  rec&&rec('attack',f,w,a0,d0,won,conf!=null?{conf}:null);if(!alive(S,1-p,ctx))return true;}
 const fc=nnLegalForts(S,p,ctx);if(fc.length){const d=zDecide({...base,kind:'fortify',o:S.o,t:S.t,cand:fc,cap:S.cap});const lp=zLsm(d.logits),K=fc.length;const groups=[],where=new Map();
  for(let k=0;k<K;k++){const la=zLsm(d.amt(k)),av=S.t[fc[k][0]]-1;for(let c=0;c<7;c++){const n=nnChunk(c,av),key=k*1000+n;const g=where.get(key);
   if(g!==undefined){groups[g].l=zLse(groups[g].l,lp[k]+la[c]);}else{where.set(key,groups.length);groups.push({k,n,l:lp[k]+la[c]});}}}
  groups.push({k:K,n:0,l:lp[K]});const q=1-p,cq=cards.c.slice();if(S.cap)cq[p]+=1;let nl=0;for(let i=0;i<NT;i++)if(S.o[i]===0||S.o[i]===1)nl++;
  const sh=[nl/3/(nl+2),nl/3/(nl+2),nl/3/(nl+2),2/(nl+2)],cdq={c:cq,hand:sh.map(x=>cq[q]*x),ht:[],k:cards.k||0};
  const g=zSearch(groups.map(x=>x.l),ZS.fort,cand=>cand.map(a=>{const t2=Int16Array.from(S.t);const{k,n}=groups[a];if(k<K){t2[fc[k][0]]-=n;t2[fc[k][1]]+=n;}
   const h2=zHistOf((ZHB||[]).concat([{o:Int8Array.from(S.o),t:t2}]),q);return -zValue({kind:'deploy',o:S.o,t:t2,p:q,first:!first,turn:turn+1,cards:cdq,hist:h2,r:income({o:S.o,t:t2},q,ctx)+(turn+1===1?3:0)});}),d.value);
  const{k,n}=groups[g];if(k<K){const conf=rec?Math.round(Math.exp(groups[g].l)*100):null;const[s,w]=fc[k];S.t[s]-=n;S.t[w]+=n;rec&&rec('fortify',s,w,n,0,false,conf!=null?{conf}:null);}}
 return false;}
