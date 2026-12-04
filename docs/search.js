'use strict';
function rowLayouts(D,r,obs){let P=2*r+p.hot,b=Math.max(p.edge,p.cold),hi=D-b-P,vs=[...new Map(obs.map(o=>[o.v.toFixed(6),[o.v,o.ve]])).values()],out=new Map();if(hi<b-E)return [];function add(ss){let pat=Array(ss.length).fill('–');for(let [l,h] of vs){let i=ss.findIndex(s=>l>=s-E&&h<=s+r+E||l>=s+r+p.hot-E&&h<=s+P+E);if(i<0)return;let k=l>=ss[i]+r+p.hot-E?'B':'A';pat[i]=pat[i]==='–'||pat[i]===k?k:'AB'}let gaps=ss.slice(1).map((v,i)=>v-ss[i]-P),spread=gaps.length?Math.max(...gaps)-Math.min(...gaps):0,asym=Math.abs(ss[0]-(D-ss.at(-1)-P));out.set(ss.map(x=>x.toFixed(4)).join(','),{ss,pat,gaps,spread,asym})}for(let n=Math.floor((D-2*b+p.cold+E)/(P+p.cold));n>=1;n--){let mx=n===1?p.cold:(D-2*b-n*P)/(n-1);for(let g of uniq([mx,...Array.from({length:Math.max(0,Math.floor((mx-p.cold+E)/.1)+1)},(_,i)=>p.cold+i*.1)])){if(g<p.cold-E)continue;let T=P+g,upper=hi-(n-1)*T;if(upper<b-E)continue;let ints=[[b,upper]];for(let [l,h] of vs){let next=[];for(let i=0;i<n;i++)for(let k of [0,r+p.hot])for(let [a,z] of ints){let A=Math.max(a,h-r-i*T-k),B=Math.min(z,l-i*T-k);if(A<=B+E)next.push([A,B])}ints=next;if(!ints.length)break}for(let [a,z] of ints)for(let s of [a,z,clamp((b+upper)/2,a,z)])add(Array.from({length:n},(_,i)=>s+i*T))}}
if(p.flex){let starts=[b,hi];for(let s=b;s<=hi;s+=.2)starts.push(s);for(let [l,h] of vs)for(let k of [0,r+p.hot])starts.push(l-k,h-r-k,(l+h-r)/2-k);let c=uniq(starts).filter(s=>s>=b-E&&s<=hi+E).map(s=>{let before=0,after=0;for(let [l,h] of vs){if(h<=s+E){before++;after++}else if(l>=s+P-E){}else if(l>=s-E&&h<=s+r+E||l>=s+r+p.hot-E&&h<=s+P+E)after++;else return null}return {s,before,after}}).filter(Boolean),dp=[];for(let i=0;i<c.length;i++){let a=c[i],states=a.before===0?[{ss:[a.s],cost:0}]:[];for(let j=0;j<i;j++){let z=c[j],g=a.s-z.s-P;if(z.after!==a.before||g<p.cold-E)continue;for(let q of dp[j])states.push({ss:[...q.ss,a.s],cost:q.cost+(g-p.cold)**2})}states.sort((a,b)=>b.ss.length-a.ss.length||a.cost-b.cost);dp[i]=states.slice(0,3);if(a.after===vs.length)for(let q of dp[i])add(q.ss)}}let seen=new Map();return [...out.values()].sort((a,b)=>b.ss.length-a.ss.length||a.spread-b.spread||a.asym-b.asym).filter(a=>{let k=a.pat.join('')+':'+(a.spread>.01?'v':'e'),n=seen.get(k)||0;seen.set(k,n+1);return n<4}).slice(0,40)}
function aisleGraph() {
  const nodes=[], edges=[], exits=[], map=new Map(), edgeKeys=new Set();
  function id(u,v){let k=u.toFixed(5)+','+v.toFixed(5);if(!map.has(k)){map.set(k,nodes.length);nodes.push({u,v})}return map.get(k)}function link(u,v,x,y,w,k){let i=id(u,v),j=id(x,y),key=Math.min(i,j)+':'+Math.max(i,j);if(i===j||edgeKeys.has(key))return;edgeKeys.add(key);edges.push({i,j,d:Math.abs(u-x)+Math.abs(v-y),w,k})}
  return {nodes,edges,exits,link,id};
}

// Graph: aisle centre lines, cross aisles, perimeter, and designer-defined door positions only.
function egress(a,r){let {sw,L,D}=a,e=p.edge,P=2*r+p.hot,world=(u,v)=>sw?[p.x0+v,p.y0+u]:[p.x0+u,p.y0+v],ais=[],U=[e/2,...a.mid,L-e/2],V=[e/2,D-e/2],extraU=[],last=0;
for(let s of a.ss){ais.push({v:(last+s)/2,w:s-last},{v:s+r+p.hot/2,w:p.hot});last=s+P}ais.push({v:(last+D)/2,w:D-last});V.push(...ais.map(z=>z.v));let DD=validDoors().map(d=>{let [x,y]=doorPt(d);return sw?{u:y-p.y0,v:x-p.x0,s:{L:'T',R:'B',T:'L',B:'R'}[d.s]}:{u:x-p.x0,v:y-p.y0,s:d.s}});for(let d of DD)if('LR'.includes(d.s))V.push(d.v);else extraU.push(d.u);const {nodes,edges,exits,link,id}=aisleGraph();let vs=uniq(V);for(let i=0;i<U.length;i++)for(let j=1;j<vs.length;j++)link(U[i],vs[j-1],U[i],vs[j],i===0||i===U.length-1?e:p.cw,'cross');for(let v of [e/2,D-e/2]){let us=uniq([...U,...extraU]);for(let j=1;j<us.length;j++)link(us[j-1],v,us[j],v,e,'perimeter')}for(let z of ais){let us=uniq([...U,...(Math.abs(z.v-e/2)<E||Math.abs(z.v-D+e/2)<E?extraU:[])]);for(let j=1;j<us.length;j++)link(us[j-1],z.v,us[j],z.v,z.w,'aisle')}for(let d of DD){let u=d.s==='L'?e/2:d.s==='R'?L-e/2:d.u,v=d.s==='T'?e/2:d.s==='B'?D-e/2:d.v;link(d.u,d.v,u,v,0,'door');exits.push(id(d.u,d.v))}
return assessEgress({nodes,edges,exits,world,L,D,DD,issues:doorIssues()});
}

function assessEgress({nodes,edges,exits,world,L,D,DD,issues}){
let adj=nodes.map(()=>[]);edges.forEach((z,i)=>{adj[z.i].push([z.j,z.d,i]);adj[z.j].push([z.i,z.d,i])});function dist(src,skip=-1){let ds=nodes.map(()=>Infinity),prev=nodes.map(()=>-1),done=new Uint8Array(nodes.length);for(let i of src)ds[i]=0;for(let k=0;k<nodes.length;k++){let j=-1,b=Infinity;for(let i=0;i<ds.length;i++)if(!done[i]&&ds[i]<b){b=ds[i];j=i}if(j<0)break;done[j]=1;for(let [i,w,ix] of adj[j])if(ix!==skip&&ds[i]>b+w+E){ds[i]=b+w;prev[i]=j}}return {ds,prev}}
let d=dist(exits),worst=null;for(let z of edges){if(z.k==='door')continue;let l=d.ds[z.i],h=d.ds[z.j],t=Number.isFinite(l+h)?clamp((z.d+h-l)/2,0,z.d):z.d/2,val=Math.min(l+t,h+z.d-t)+z.w/2;if(!worst||val>worst.val)worst={z,t,val}}if(!worst)return {ok:false,d1:Infinity,d2:Infinity,two:false,route:[]};let {z,t,val:d1}=worst,A=nodes[z.i],B=nodes[z.j],u=A.u+(B.u-A.u)*t/z.d,v=A.v+(B.v-A.v)*t/z.d,route=[world(u,v)],n=d.ds[z.i]+t<=d.ds[z.j]+z.d-t?z.i:z.j;if(Number.isFinite(d1))for(let k=0;k<=nodes.length&&n>=0;k++){route.push(world(nodes[n].u,nodes[n].v));n=d.prev[n]}
let two=new Set(exits).size>=2,d2=Infinity;if(two&&d1<=30+E){d2=0;for(let i=0;i<edges.length;i++){let q=edges[i];if(q.k!=='aisle')continue;let l=dist([q.i],i).ds,h=dist([q.j],i).ds,best=Infinity;for(let x of exits)for(let y of exits)if(x!==y)best=Math.min(best,q.d+Math.max(l[x],h[y])+q.w/2);if(!Number.isFinite(best)){two=false;d2=Infinity;break}d2=Math.max(d2,best)}}let ok=d1<=30+E&&two&&(!p.strict||d2<=30+E)&&!issues.length;let possible=[{u:0,v,dist:u},{u:L,v,dist:L-u},{u,v:0,dist:v},{u,v:D,dist:D-v}].sort((a,b)=>a.dist-b.dist),sug=possible.find(q=>{let pos=q.u===0||q.u===L?q.v:q.u,len=q.u===0||q.u===L?D:L;return pos>=.6&&pos<=len-.6&&!DD.some(d=>Math.hypot(d.u-q.u,d.v-q.v)<1.5)});return {ok,d1,d2,two,route,suggest:sug?world(sug.u,sug.v):null}}

// Visit representative lanes of each cross-aisle count first, then all remaining
// generated lanes. The ordering affects first paint only, not the final search.
function prioritiseLanes(lanes) {
  const groups = new Map();
  for (const lane of lanes) {
    if (!groups.has(lane.mid.length)) groups.set(lane.mid.length,[]);
    groups.get(lane.mid.length).push(lane);
  }
  const out=[];
  for (let i=0;out.length<lanes.length;i++)
    for (const group of groups.values()) if (i<group.length) out.push(group[i]);
  return out;
}

function* visitBatch(batch,f,assess,geometry) {
  f.geom+=batch.length;
  batch.sort((a,b)=>compareLayoutCapacity(a,b)||a.spread-b.spread||a.asym-b.asym);
  for (const plan of batch) yield {plan,assess,geometry};
  f.doneLanes++;
  yield null;
}

function* alignedFamily(sw,f,C) {
  const L=sw?H():W(), D=sw?W():H(), r=Math.max(p.gd,p.net?p.nd:0);
  const rw=p.net?Math.min(p.gw,p.nw):p.gw, P=2*r+p.hot, e=p.edge, b=Math.max(e,p.cold);
  const world=(u,v,w,d)=>sw?{x:p.x0+v,y:p.y0+u,w:d,d:w}:{x:p.x0+u,y:p.y0+v,w,d};
  const obs=C.map(c=>{
    const u=(sw?c.y-p.y0:c.x-p.x0)-p.clear, v=(sw?c.x-p.x0:c.y-p.y0)-p.clear;
    return {u,v,ue:u+(sw?c.d:c.w)+2*p.clear,ve:v+(sw?c.w:c.d)+2*p.clear};
  });
  if(obs.some(o=>o.u<e-E||o.ue>L-e+E||o.v<b-E||o.ve>D-b+E)){f.stage='perimeter';return}
  if(obs.some(o=>o.ve-o.v>r+E)){f.stage='depth';return}
  if(D<2*b+P-E){f.stage='size';return}
  const layouts=rowLayouts(D,r,obs);
  if(!layouts.length){f.stage='module';return}
  const lanes=[], counts=p.cross<0?[0,1,2]:[p.cross], shifts=[0,-.5,.5,-1,1,-1.5,1.5,-2,2,-3,3];
  for(const n of counts){
    const sets=n===0?[[]]:n===1?shifts.map(x=>[x]):shifts.flatMap(x=>shifts.map(y=>[x,y]));
    for(const sh of sets){
      const mid=sh.map((x,i)=>L*(i+1)/(n+1)+x), cuts=mid.map(x=>[x-p.cw/2,x+p.cw/2]);
      const ends=[e,...cuts.flat(),L-e],seg=[];
      for(let i=0;i<ends.length;i+=2)seg.push([ends[i],ends[i+1]]);
      if(seg.some(([a,z])=>z-a<rw-E||z-a>p.maxrun+E)||cuts.some(([a,z])=>obs.some(o=>over(a,z,o.u,o.ue))))continue;
      lanes.push({mid,cuts,seg,rank:seg.reduce((s,[a,z])=>s+Math.floor((z-a+E)/rw),0),shift:sh.reduce((s,x)=>s+Math.abs(x),0)});
    }
  }
  f.lanes=lanes.length;
  f.stage=lanes.length?'group':'cross';
  lanes.sort((a,b)=>b.rank-a.rank||a.shift-b.shift);
  const pack=rackPacker(r,obs,world);
  for(const lane of prioritiseLanes(lanes)){
    const batch=[];
    for(const row of layouts){
      const layout={...row,...lane,sw,L,D}, fit=pack(layout);
      if(fit.groups)batch.push({...layout,...fit});
    }
    if(batch.length)f.stage='egress';
    yield* visitBatch(batch,f,plan=>egress(plan,r),geometry);
  }
  function geometry(a,eg){
    const A=[],HAC=[];let last=0;
    for(const s of a.ss){
      for(const [l,h] of a.seg){
        A.push({...world(l,last,h-l,s-last),k:'cold'},{...world(l,s+r,h-l,p.hot),k:'hot'});
        HAC.push(world(l,s+r+p.hot/2,0,0),world(h,s+r+p.hot/2,0,0));
      }
      last=s+P;
    }
    for(const [l,h] of a.seg)A.push({...world(l,last,h-l,D-last),k:'cold'});
    for(const [l,h] of a.cuts)A.push({...world(l,0,h-l,D),k:'cross'});
    return {...a,...pack(a,true),A,HAC,eg};
  }
}

function planKey(a) {
  return [a.adaptive?'a':'g',a.sw?'Y':'X',a.ss.join(','),a.seg.flat().join(',')].join('|');
}
function orderPlans(a,b) {
  return compareLayoutCapacity(a,b)||a.eg.d1-b.eg.d1||a.spread-b.spread||
    (a.key<b.key?-1:a.key>b.key?1:0);
}
function orderFailures(a,b) {
  const excess=x=>Math.max(0,x.eg.d1-30);
  return excess(a)-excess(b)||compareLayoutCapacity(a,b)||a.eg.d1-b.eg.d1;
}

// One independent iterator for each direction and layout method. Only the best
// ten passing layouts and one reference failure require complete rack geometry.
function createSearch() {
  const top=[], families=[], queue=[];
  let failed=null, revision=0;
  if(area()<=1500+E && W()<=80 && H()<=80){
    const cols=columns(), doors=validDoors(), issues=doorIssues();
    for(const adaptive of [false,true])for(const sw of [false,true]){
      const f={dir:sw?'Y':'X',adaptive,stage:'module',geom:0,checked:0,skipped:0,pass:0,lanes:0,doneLanes:0,started:false,done:false};
      families.push(f);
      queue.push({f,it:adaptive?adaptiveFamily(sw,f,cols,doors,issues):alignedFamily(sw,f,cols)});
    }
  }
  function step(){
    if(!queue.length)return;
    const task=queue.shift(), f=task.f;
    f.started=true;
    const event=task.it.next();
    if(event.done){f.done=true;return}
    queue.push(task);
    if(!event.value)return;
    const {plan,assess,geometry}=event.value;
    // A strictly inferior capacity or slot count cannot enter a full top ten, whatever
    // its travel distance. Equal scores must still undergo the route check.
    if(top.length===10 && compareLayoutCapacity(plan,top[9])>0){f.skipped++;return}
    const eg=assess(plan);f.checked++;
    if(!eg.ok){
      if(!top.length && (!failed||orderFailures({...plan,eg},failed)<0))
        failed=geometry(plan,eg);
      return;
    }
    f.pass++;
    const key=planKey(plan),score={...plan,eg,key};
    if(top.length===10 && orderPlans(score,top[9])>=0 || top.some(x=>x.key===key))return;
    top.push({...geometry(plan,eg),key});
    top.sort(orderPlans);top.length=Math.min(10,top.length);
    failed=null;revision++;
  }
  function stats(){
    const sum=k=>families.reduce((n,f)=>n+f[k],0);
    return {checked:sum('checked'),skipped:sum('skipped'),doneLanes:sum('doneLanes'),
      lanes:sum('lanes'),prepared:families.filter(f=>f.started).length,families:families.length};
  }
  function report(){
    const dirs=!families.length?[]:['X','Y'].map(dir=>{
      const g=families.filter(f=>f.dir===dir), sum=k=>g.reduce((n,f)=>n+f[k],0);
      const geom=sum('geom'),pass=sum('pass'),skipped=sum('skipped');
      return {dir,geom,checked:sum('checked'),pass,skipped,adaptiveGeom:g[1].geom,
        stage:pass?'pass':skipped?'bounded':geom?'egress':g[1].stage};
    });
    return {dirs,bad:[],geom:dirs.reduce((s,d)=>s+d.geom,0),checked:stats().checked};
  }
  return {step,stats,report,top,get done(){return !queue.length},get revision(){return revision},get failed(){return failed}};
}

// The worker owns its own model. The same iterator is time-sliced if the
// host restricts workers, so a blocked worker never disables generation.
function runSearchTurns(job,emit,active,budget=14) {
  let last=-Infinity, sentRevision=0, timer;
  function send(done){
    const changed=sentRevision!==job.revision;
    emit({type:done?'done':'progress',stats:job.stats(),
      ...(changed?{plans:job.top.slice()}:{}),...(done?{failed:job.failed,report:job.report()}:{})});
    sentRevision=job.revision;last=performance.now();
  }
  function tick(){
    if(!active())return;
    try {
      const start=performance.now();
      while(!job.done){
        job.step();
        if(!sentRevision && job.revision)send(false);
        if(performance.now()-start>=budget)break;
      }
      if(job.done){send(true);return}
      if(performance.now()-last>=240)send(false);
      timer=setTimeout(tick,0);
    } catch(e){emit({type:'error',message:String(e.message||e)})}
  }
  timer=setTimeout(tick,0);
  return ()=>clearTimeout(timer);
}
