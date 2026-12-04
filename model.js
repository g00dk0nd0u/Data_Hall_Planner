'use strict';
const E=1e-7,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),snap=x=>Math.round(x*10)/10,over=(a,b,c,d)=>a<d-E&&b>c+E,clone=x=>JSON.parse(JSON.stringify(x)),mm=x=>Math.round(x*1000).toLocaleString('en-US'),uniq=a=>[...new Set(a.map(x=>Math.round(x*1e6)/1e6))].sort((a,b)=>a-b),fmt=x=>Number.isFinite(x)?x.toFixed(2):'—';
const INIT={x0:-2.5,y0:-2.5,x1:33.5,y1:24.5,gx:9,gy:9.6,cx:.8,cy:.8,wall:.2,gw:.8,gd:1.2,nw:.6,nd:1.2,gpu:8,net:8,pk:132,nk:22,liq:87,hot:2,cold:1.5,edge:1.5,cw:2,maxrun:24,clear:.1,minDoor:.9,cross:-1,flex:true,strict:false,shareGroups:true,elec:0,water:0,air:0,ep:0,peak:192,cduN:0,cdu:1.2,pue:1.2,preset:'gb200',doors:[{s:'L',v:-1.3,w:1.2},{s:'L',v:23.3,w:1.2},{s:'R',v:-1.3,w:1.2},{s:'R',v:23.3,w:1.2},{s:'T',v:15.5,w:1.2},{s:'B',v:15.5,w:1.2}]};
// A generic slot is packed as one unit, with no assumed network allocation.
const GENERIC_RACK={gw:.8,gd:1.2,gpu:1,net:0,pk:0,nk:0,liq:0,peak:0,hot:2};
const ARCH_INIT={...INIT,...GENERIC_RACK,preset:'generic'};
let p=clone(ARCH_INIT);
const isGeneric=()=>p.preset==='generic';
const hasDensity=()=>!isGeneric()||p.pk>0;
const W=()=>p.x1-p.x0,H=()=>p.y1-p.y0,area=()=>(W()+p.wall)*(H()+p.wall);
function axes(lo,hi,g){let a=[];for(let i=Math.ceil((lo-E)/g);i*g<=hi+E;i++)a.push({i,v:i*g});return a}function interior(){return {x:axes(p.x0,p.x1,p.gx),y:axes(p.y0,p.y1,p.gy)}}function columns(){let a=[];for(let x=Math.ceil((p.x0-p.cx/2)/p.gx)*p.gx;x-p.cx/2<p.x1-E;x+=p.gx)for(let y=Math.ceil((p.y0-p.cy/2)/p.gy)*p.gy;y-p.cy/2<p.y1-E;y+=p.gy)if(x+p.cx/2>p.x0+E&&y+p.cy/2>p.y0+E)a.push({x:x-p.cx/2,y:y-p.cy/2,w:p.cx,d:p.cy});return a}function corner(x,y){let g=interior();if(!g.x.length||!g.y.length)return null;let a=g.x.reduce((a,b)=>Math.abs(b.v-x)<Math.abs(a.v-x)?b:a),b=g.y.reduce((a,b)=>Math.abs(b.v-y)<Math.abs(a.v-y)?b:a);return {X:a.v,Y:b.v,i:a.i,j:b.i,dx:Math.abs(x-a.v),dy:Math.abs(y-b.v)}}
function doorPt(d){return d.s==='L'?[p.x0,d.v]:d.s==='R'?[p.x1,d.v]:d.s==='T'?[d.v,p.y0]:[d.v,p.y1]}function fitsWall(d) {
  const horizontal = 'TB'.includes(d.s);
  const lo = horizontal ? p.x0 : p.y0;
  const hi = horizontal ? p.x1 : p.y1;
  return d.v-d.w/2 >= lo-E && d.v+d.w/2 <= hi+E;
}
function doorIssues(){let issues=[];p.doors.forEach((d,i)=>{if(!fitsWall(d))issues.push({i,j:'壁端を越える',e:'opening extends beyond wall'});if(d.w<p.minDoor-E)issues.push({i,j:'有効幅不足',e:'insufficient clear width'});for(let k=0;k<i;k++){let b=p.doors[k];if(b.s===d.s&&Math.abs(b.v-d.v)<(b.w+d.w)/2-E)issues.push({i,j:'D'+(k+1)+' と開口重複',e:'overlaps D'+(k+1)},{i:k,j:'D'+(i+1)+' と開口重複',e:'overlaps D'+(i+1)})}});return issues}function validDoors(){let bad=new Set(doorIssues().map(x=>x.i));return p.doors.filter((d,i)=>!bad.has(i))}function power(a){let it=(p.gpu*p.pk+p.net*p.nk)/1000,li=p.gpu*p.pk*p.liq/1e5,air=it-li,peak=p.peak?(p.gpu*p.peak+p.net*p.nk)/1000:0,n=a?.groups||0,limits=[['space',n]];for(let [k,v,d] of [['power',p.elec,it],['liquid',p.water,li],['air',p.air,air],['Peak',p.ep,peak],['CDU',p.cduN?Math.max(0,p.cduN-1)*p.cdu:-1,li]])if((v>0||k==='CDU'&&v>=0)&&d>E)limits.push([k,Math.floor((v+E)/d)]);let cap=Math.min(...limits.map(x=>x[1]));return {it,li,air,peak,n,cap,mw:cap*it,limits,known:p.elec>0&&(li<E||p.water>0&&p.cduN>0)&&(air<E||p.air>0)&&(!peak||p.ep>0)}}
function fittedRackCount(plan) {
  return plan.groups*(p.gpu+p.net)+plan.additionalGpu+plan.additionalNetwork;
}
function compareLayoutCapacity(a, b) {
  if(isGeneric())return fittedRackCount(b)-fittedRackCount(a);
  return power(b).mw-power(a).mw || fittedRackCount(b)-fittedRackCount(a);
}
function additionalRackMW(plan) {
  return (plan.additionalGpu*p.pk+plan.additionalNetwork*p.nk)/1000;
}
