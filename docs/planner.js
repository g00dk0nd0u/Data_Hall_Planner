'use strict';
const $=id=>document.getElementById(id), svg=$('drawing');
const T={genericPreset:['汎用ラック枠','Generic rack slots'],handoff:['設計引継ぎシート','Handoff sheet'],rackSlot:['ラック枠','Rack slot'],projectActions:['保存・読込・初期化','Project files & reset'],assumptions:['設計前提','Assumptions'],planDetail:['配置・IT容量の内訳','Layout & IT breakdown'],diagnosticDetail:['診断の詳細','Diagnostics'],struct:['01 柱グリッド・区画','01 Grid & compartment'],itSpec:['02 ラック・負荷想定','02 Rack & load assumptions'],aisleSpec:['03 通路・避難','03 Aisles & egress'],mep:['04 設備容量','04 MEP capacity'],preset:['ラック想定','Rack scenario'],shareGroups:['同じ対向ラック列内で横断通路をまたぐグループを許容','Allow IT groups across cross aisles within paired rows'],hac:['HAC固定幅 (m)','Fixed HAC width (m)'],cross:['横断通路本数','Cross aisle count'],crossAuto:['自動 / 0–2','Auto / 0–2'],flex:['Cold aisleの部分調整を許容','Allow variable cold aisle spacing'],strict:['反対方向の避難距離も30m以下','Alternative direction also ≤30 m'],mepNote:['0＝未確定。有効容量（冗長系除外）を入力。','0 = unknown. Enter usable capacity after redundancy.'],reset:['初期設定','Reset'],save:['条件保存','Save JSON'],load:['条件読込','Load JSON'],csv:['結果CSV','Export CSV'],svgExport:['図面SVG','Export SVG'],disclaimer:['建築基本計画・基本設計の検討用。1,500㎡・30mは本ツールの固定設計条件。寸法は壁内法面基準。扉は外開きの模式表示です。法令適合、出口先、重複距離、搬入、床荷重、設備実装は別途確認。','Architectural planning and schematic design test fit. Fixed project limits: 1,500 m² and 30 m. Dimensions reference inside wall faces. Exit doors are shown swinging outward. Verify code applicability, downstream exits, common path, logistics, floor loading and MEP separately.'],area:['壁芯面積 / 1,500㎡','Area / 1,500 m²'],capacity:['暫定IT容量','IT capacity (est.)'],racks:['配置ラック数','Fitted racks'],distance:['最大避難距離 / 30m','Max. travel / 30 m'],wallMode:['外形編集','Edit boundary'],doorMode:['扉編集','Edit doors'],planMode:['平面','Plan'],axo:['アクソメ','Axon'],undo:['戻す','Undo'],delDoor:['選択扉削除','Delete selected'],clearDoors:['全扉削除','Clear doors'],doorSelect:['扉を選択','Select door'],doorWidth:['有効幅 (m)','Clear width (m)'],generate:['配置を生成','Generate layouts'],wallHint:['青ハンドルで寸法調整（100 mm刻み）。中央で移動。','Blue handles: resize (100 mm snap). Center: move.'],doorHint:['壁タップで追加。ドラッグで移動。壁の外で離すと削除。','Tap wall to add. Drag to move. Release outside wall to delete.'],doorDrop:['ここで離すと扉を削除','Release to delete door'],doorDeleted:['扉を削除しました。「戻す」で復元できます。','Door deleted. Use Undo to restore it.'],planHint:['緑＝出口・成立経路、赤＝不成立経路。','Green = exits / passing route; red = failed route.'],axoHint:['',''],ready:['条件を設定して生成','Set conditions, then generate.'],changed:['条件変更済み。再生成してください。','Conditions changed. Regenerate.'],working:['配置探索中…','Searching layouts…'],passed:['成立案','Passing layouts'],failed:['扉・避難条件が不成立','Door or egress check failed.'],none:['成立案なし','No passing layout.'],column:['柱','Column'],gpu:['GPU','GPU'],net:['Network','Network'],hot:['Hot','Hot'],cold:['Cold','Cold'],exit:['避難扉（外開き）','Exit door (outward)'],crossLegend:['横断通路','Cross aisle'],unused:['未使用枠','Unused slot'],space:['空間','Space'],power:['電力','Power'],liquid:['液冷','Liquid'],air:['空冷','Air'],unknown:['設備能力未確定','MEP capacity unconfirmed']};
const languageSelect = $('lang');
let lang = languageSelect.value;
const tr = (ja, en) => lang === 'ja' ? ja : en;
const t = key => tr(...(T[key] || [key, key]));
const fields={struct:[['gx','柱スパン X','Grid X',6,20,.1],['gy','柱スパン Y','Grid Y',6,20,.1],['cx','柱断面 X','Column X',.2,3,.1],['cy','柱断面 Y','Column Y',.2,3,.1],['x0','左壁 X','Left wall X',-100,100,.1],['x1','右壁 X','Right wall X',-100,100,.1],['y0','上壁 Y','Top wall Y',-100,100,.1],['y1','下壁 Y','Bottom wall Y',-100,100,.1],['wall','壁厚','Wall thickness',0,1,.1]],itFields:[['gw','GPU幅','GPU width',.4,2,.1],['gd','GPU奥行','GPU depth',.6,2.5,.1],['nw','Network幅','Network width',.4,2,.1],['nd','Network奥行','Network depth',.6,2.5,.1],['gpu','GPU / Group','GPU / Group',1,32,1,''],['net','Network / Group','Network / Group',0,32,1,''],['pk','GPU定格','GPU rated',0,500,1,'kW'],['nk','Network定格','Network rated',0,200,1,'kW'],['peak','GPUピーク','GPU peak',0,1000,1,'kW'],['liq','液冷比率','Liquid share',0,100,1,'%']],aisleFields:[['cold','Cold最小幅','Min. cold aisle',.9,5,.1],['edge','外周通路','Perimeter aisle',.9,5,.1],['cw','横断通路','Cross aisle',1,5,.1],['maxrun','連続列最大長','Max. row length',5,60,1],['clear','柱離隔','Column clearance',0,.5,.05],['minDoor','扉最小幅','Min. door width',.6,2,.1]],mepFields:[['elec','有効IT電力','Usable IT power',0,100,.1,'MW'],['ep','有効ピーク電力','Peak power',0,150,.1,'MW'],['water','有効液冷','Usable liquid',0,100,.1,'MW'],['air','有効空冷','Usable air',0,100,.1,'MW'],['cduN','CDU台数','CDU count',0,100,1,''],['cdu','CDU単機容量','CDU unit capacity',.1,5,.1,'MW'],['pue','PUE','PUE',1,2.5,.05,'']]};
let mode='wall',plans=[],failed=null,report=null,idx=0,doorSel=-1,drag=null,history=[],statusKey='ready';
function remember(){history.push(clone(p));if(history.length>30)history.shift()}function invalidate(){endSearch(); progress=null; pinnedPlan=null; plans=[];failed=null;report=null;idx=0;statusKey='changed'}function selected(){return pinnedPlan || plans[idx] || failed}
function pruneDoorsOutsideBoundary() {
  const selectedDoor = p.doors[doorSel];
  p.doors = p.doors.filter(fitsWall);
  doorSel = p.doors.indexOf(selectedDoor);
}
function nearWall(x,y,w=1.2){let [s,dist]=[['L',Math.abs(x-p.x0)],['R',Math.abs(x-p.x1)],['T',Math.abs(y-p.y0)],['B',Math.abs(y-p.y1)]].sort((a,b)=>a[1]-b[1])[0],h='TB'.includes(s),lo=h?p.x0:p.y0,hi=h?p.x1:p.y1;return {s,v:clamp(snap(h?x:y),lo+w/2,hi-w/2),w,dist}}
function rect(x,y,w,h,f,s='none',sw=.04,attr=''){return `<rect x="${x}" y="${y}" width="${Math.max(0,w)}" height="${Math.max(0,h)}" fill="${f}" stroke="${s}" stroke-width="${sw}" ${attr}/>`}function line(x,y,X,Y,c='#8c9ca4',w=.045,d=''){return `<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" stroke-width="${w}" ${d?`stroke-dasharray="${d}"`:''}/>`}function text(x,y,t,fs=.65,c='#40545f',anchor='middle',attr=''){return `<text x="${x}" y="${y}" font-family="Arial,sans-serif" font-size="${fs}" fill="${c}" text-anchor="${anchor}" ${attr}>${t}</text>`}function dim(x,y,X,Y,label,fs,c='#748690'){let h=Math.abs(X-x)>Math.abs(Y-y);if(Math.hypot(X-x,Y-y)<E)return '';let s=line(x,y,X,Y,c,.045);for(let [a,b] of [[x,y],[X,Y]])s+=line(a-.13,b+.13,a+.13,b-.13,c,.055);return s+(h?text((x+X)/2,y-.16,label,fs,c):text(x-.17,(y+Y)/2,label,fs,c,'middle',`transform="rotate(-90 ${x-.17} ${(y+Y)/2})"`))}
const colors={gpu:'#405b6c',net:'#8fa5b1',hot:'#edd1bd',cold:'#d2e7f2',cross:'#dce8e2'};
// Dimension the clear circulation bands shown by the selected layout. An
// adaptive band may sit away from the wall so its size must come from the plan.
function aisleWidthDimensions(plan,fs,cols){
  const {sw,L,D}=plan;
  const toWorld=(u,v)=>sw?[p.x0+v,p.y0+u]:[p.x0+u,p.y0+v];
  const local=r=>sw?{u:r.y-p.y0,v:r.x-p.x0,du:r.d,dv:r.w}:
    {u:r.x-p.x0,v:r.y-p.y0,du:r.w,dv:r.d};
  const cold=new Map();
  for(const z of plan.A.filter(z=>z.k==='cold').map(local)){
    const key=z.v.toFixed(6)+':'+z.dv.toFixed(6);
    if(!cold.has(key) || cold.get(key).du<z.du)cold.set(key,z);
  }
  const bands=[...cold.values()].sort((a,b)=>a.v-b.v);
  const [start,end]=[
    plan.seg[0][0],plan.seg.at(-1)[1]
  ];
  const endBands=plan.adaptive?
    plan.A.filter(z=>z.k==='cross').map(local).sort((a,b)=>a.u-b.u).filter((_,i,a)=>!i||i===a.length-1):
    [{u:0,v:0,du:start,dv:D},{u:end,v:0,du:L-end,dv:D}];
  const size=Math.max(fs*1.24,(W()+2*(fs*6+1.5))/47), c='#2a4a5d';
  const route=plan.eg.route;
  const keepOut=cols.map(o=>[o.x,o.y,o.x+o.w,o.y+o.d]);
  for(let i=1;i<route.length;i++){
    const [x,y]=route[i-1],[X,Y]=route[i];
    keepOut.push([Math.min(x,X)-.18,Math.min(y,Y)-.18,Math.max(x,X)+.18,Math.max(y,Y)+.18]);
  }
  for(const door of p.doors){
    const [x,y]=doorPt(door), r=door.w/2+.20;
    keepOut.push([x-r,y-r,x+r,y+r]);
  }
  function mark(kind,meters,at){
    if(!(meters>E))return '';
    const label=mm(meters);
    const candidates=[.43,.56,.34,.66,.25,.75,.16,.84].map(at);
    const meas=candidates.map(([a,b])=>{
      const [x,y]=a,[X,Y]=b;
      const vertical=Math.abs(Y-y)>E;
      const half=size*.30*label.length;
      const tx=vertical?clamp(x+.32*size,p.x0+.12,p.x1-2*half-.12):
        clamp((x+X)/2,p.x0+half+.12,p.x1-half-.12);
      const ty=clamp((y+Y)/2+(vertical?0:-.55*size),p.y0+size*.55,p.y1-size*.55);
      const box=[Math.min(x,X,vertical?tx:tx-half)-.15,Math.min(y,Y,ty-size*.56)-.15,
        Math.max(x,X,vertical?tx+2*half:tx+half)+.15,Math.max(y,Y,ty+size*.48)+.15];
      const hits=keepOut.filter(([l,t,r,d])=>over(box[0],box[2],l,r)&&over(box[1],box[3],t,d)).length;
      return {x,y,X,Y,vertical,tx,ty,box,hits};
    }).sort((a,b)=>a.hits-b.hits)[0];
    const {x,y,X,Y,vertical,tx,ty,box}=meas;
    keepOut.push(box);
    const name=kind==='perimeter'?tr('外周通路','Perimeter aisle'):tr('コールドアイル','Cold aisle');
    const tick=Math.min(.22,size*.23);
    return `<g data-aisle-width="${kind}" data-width-mm="${Math.round(meters*1000)}" pointer-events="none" role="img" aria-label="${name}: ${label} mm"><title>${name}: ${label} mm</title>`+
      line(x,y,X,Y,c,.065)+line(x-tick,y+tick,x+tick,y-tick,c,.07)+line(X-tick,Y+tick,X+tick,Y-tick,c,.07)+
      text(tx,ty,label,size,c,vertical?'start':'middle','dominant-baseline="central" paint-order="stroke" stroke="#fff" stroke-width="'+(size*.16)+'" stroke-linejoin="round" font-weight="600"')+'</g>';
  }
  const segment=plan.seg.reduce((a,b)=>b[1]-b[0]>a[1]-a[0]?b:a);
  let s='';
  for(const [i,b] of bands.entries()){
    const [lo,hi]=plan.adaptive?segment:[b.u,b.u+b.du];
    const kind=i===0||i===bands.length-1?'perimeter':'cold';
    s+=mark(kind,b.dv,f=>{const u=lo+(hi-lo)*f;return [toWorld(u,b.v),toWorld(u,b.v+b.dv)]});
  }
  for(const b of endBands)
    s+=mark('perimeter',b.du,f=>{const v=b.v+b.dv*f;return [toWorld(b.u,v),toWorld(b.u+b.du,v)]});
  return s;
}

function drawPlan(a,target=svg,drawMode=mode){let w=W(),h=H(),fs=clamp(Math.max(w,h)*.019,.48,1.1),pad=fs*6+1.5,vx=p.x0-pad,vy=p.y0-pad,vw=w+2*pad,vh=h+2*pad;if(target!==svg||!drag)target.setAttribute('viewBox',`${vx} ${vy} ${vw} ${vh}`);let s=rect(vx,vy,vw,vh,'#f8f9f9')+rect(p.x0,p.y0,w,h,'#e9eeed','#405b6c',.13),g=interior();if(a){for(let z of a.A)s+=rect(z.x,z.y,z.w,z.d,colors[z.k]);for(let z of a.R)s+=rect(z.x,z.y,z.w,z.d,colors[z.k],'#fff',.03,z.extra?'data-extra-rack="true"':'');for(let z of a.G)s+=rect(z.x,z.y,z.w,z.d,'none','#ac846b',.045,'stroke-dasharray=".12 .1"');for(let z of a.HAC)s+=`<circle cx="${z.x}" cy="${z.y}" r=".16" fill="#a87553" stroke="white" stroke-width=".04"/>`}
for(let {v,i} of g.x){s+=line(v,p.y0-pad*.85,v,p.y1+pad*.55,'#91a0a8',.035,'.25 .18')+text(v,p.y0-pad*.88,'X'+i,fs)}for(let {v,i} of g.y){s+=line(p.x0-pad*.85,v,p.x1+pad*.55,v,'#91a0a8',.035,'.25 .18')+text(p.x0-pad*.91,v+fs*.25,'Y'+i,fs)}for(let i=1;i<g.x.length;i++)s+=dim(g.x[i-1].v,p.y0-pad*.59,g.x[i].v,p.y0-pad*.59,mm(p.gx),fs*.93);for(let i=1;i<g.y.length;i++)s+=dim(p.x0-pad*.59,g.y[i-1].v,p.x0-pad*.59,g.y[i].v,mm(p.gy),fs*.93);s+=dim(p.x0,p.y1+pad*.7,p.x1,p.y1+pad*.7,mm(w),fs)+dim(p.x1+pad*.7,p.y0,p.x1+pad*.7,p.y1,mm(h),fs);
// Always dimension to the nearest interior axis intersection, never an exterior axis.
for(let [x,y,sx,sy] of [[p.x0,p.y0,-1,-1],[p.x1,p.y0,1,-1],[p.x0,p.y1,-1,1],[p.x1,p.y1,1,1]]){let z=corner(x,y);if(!z)continue;let X=x+sx*fs*2.2,Y=y+sy*fs*2.2,c='#2477ad';s+=line(x,y,x,Y,c,.045)+line(z.X,z.Y,z.X,Y,c,.045,'.14 .1')+line(x,y,X,y,c,.045)+line(z.X,z.Y,X,z.Y,c,.045,'.14 .1');s+=z.dx>E?dim(x,Y,z.X,Y,mm(z.dx),fs*.89,c):text(x,Y-.13,'0',fs*.89,c);s+=z.dy>E?dim(X,y,X,z.Y,mm(z.dy),fs*.89,c):text(X,y+fs*.75,'0',fs*.89,c);s+=`<circle cx="${z.X}" cy="${z.Y}" r=".12" fill="${c}"/>`}
const cols=columns();
for(let z of cols)s+=rect(z.x,z.y,z.w,z.d,report?.bad.some(o=>Math.abs(o.x-z.x)<E&&Math.abs(o.y-z.y)<E)?'#d58a79':'#90999e','#43535c',.055);
if(a?.eg.route.length){let c=a.eg.ok?'#197456':'#b44134';s+=`<polyline points="${a.eg.route.map(z=>z.join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width=".14" stroke-dasharray=".35 .16" stroke-linejoin="round"/>`;let [x,y]=a.eg.route[0];s+=`<circle cx="${x}" cy="${y}" r=".23" fill="${c}"/>`}
if(a&&!a.eg.ok&&a.eg.suggest&&!doorIssues().length){let [x,y]=a.eg.suggest;s+=`<circle cx="${x}" cy="${y}" r="${fs*.85}" fill="none" stroke="#b44134" stroke-width=".12" stroke-dasharray=".2 .13"/>`+text(x,y-fs,'+',fs*1.2,'#b44134')}
if(a)s+=aisleWidthDimensions(a,fs,cols);
let invalid=new Set(doorIssues().map(z=>z.i));p.doors.forEach((d,i)=>{let [x,y]=doorPt(d),c=invalid.has(i)?'#b44134':'#197456',ang={T:0,R:90,B:180,L:270}[d.s],sz=Math.max(d.w,fs*1.7),r=d.w; // Reflect the swing to the outside while keeping the hinge in place.
s+=`<g data-door-swing="${d.s}" transform="translate(${x} ${y}) rotate(${ang}) scale(1 -1)"><line x1="${-r/2}" y1="0" x2="${r/2}" y2="0" stroke="white" stroke-width=".22"/><line x1="${-r/2}" y1="0" x2="${-r/2}" y2="${r}" stroke="${c}" stroke-width=".10"/><path d="M ${r/2} 0 A ${r} ${r} 0 0 1 ${-r/2} ${r}" fill="none" stroke="${c}" stroke-width=".08"/><line x1="${-r/2}" y1="0" x2="${r/2}" y2="0" stroke="${c}" stroke-width=".15"/><rect x="${-sz/2}" y="${-fs*.22}" width="${sz}" height="${fs*.44}" fill="${c}"/></g>`;let offset=Math.max(fs*1.35,r+fs*.98),bx=x+(d.s==='L'?-offset:d.s==='R'?offset:0),by=y+(d.s==='T'?-offset:d.s==='B'?offset:0);s+=`<circle cx="${bx}" cy="${by}" r="${fs*.88}" fill="${c}" stroke="${doorSel===i?'#152d26':'white'}" stroke-width="${doorSel===i?.14:.06}"/>`+text(bx,by+fs*.29,'D'+(i+1),fs*.82,'white');if(drawMode==='door')s+=rect(x-fs*1.2,y-fs*1.2,fs*2.4,fs*2.4,'transparent','none',0,`data-door="${i}"`)+rect(bx-fs*.9,by-fs*.9,fs*1.8,fs*1.8,'transparent','none',0,`data-door="${i}"`)});
if(!a)s+=text((p.x0+p.x1)/2,(p.y0+p.y1)/2,area().toFixed(1)+' m²',fs*1.7);if(drawMode==='wall'){let X=(p.x0+p.x1)/2,Y=(p.y0+p.y1)/2;for(let [x,y,k] of [[p.x0,p.y0,'nw'],[X,p.y0,'n'],[p.x1,p.y0,'ne'],[p.x0,Y,'w'],[p.x1,Y,'e'],[p.x0,p.y1,'sw'],[X,p.y1,'s'],[p.x1,p.y1,'se'],[X,Y,'move']]){let d=fs*.68;s+=rect(x-d/2,y-d/2,d,d,'white','#2477ad',.1)+rect(x-fs*1.85,y-fs*1.85,fs*3.7,fs*3.7,'transparent','none',0,`data-handle="${k}"`)}}target.innerHTML=s}
function drawAxo(a){let w=W(),h=H(),f=(x,y,z)=>`${(x-y)*.866},${(x+y)*.5-z}`,poly=(r,z=0)=>[f(r.x,r.y,z),f(r.x+r.w,r.y,z),f(r.x+r.w,r.y+r.d,z),f(r.x,r.y+r.d,z)],P=(pts,c,o=1)=>`<polygon points="${pts.join(' ')}" fill="${c}" fill-opacity="${o}" stroke="#fff" stroke-width=".025"/>`,local=r=>({...r,x:r.x-p.x0,y:r.y-p.y0});svg.setAttribute('viewBox',`${-h*.866-2} -4.8 ${(w+h)*.866+4} ${(w+h)*.5+7}`);let s=P(poly({x:0,y:0,w,d:h}),'#e5eae9');for(let r of a.A)s+=P(poly(local(r)),colors[r.k]);let objs=[...a.R.map(r=>({...local(r),z:2.3})),...columns().map(r=>({...local(r),z:3.5,k:'col'})),...a.A.filter(r=>r.k==='hot').map(r=>({...local(r),z:2.4,k:'roof'}))].sort((a,b)=>a.x+a.y+a.w+a.d-b.x-b.y-b.w-b.d);for(let r of objs){let t=poly(r,r.z),b=poly(r);if(r.k==='roof'){s+=P(t,'#c58d6a',.55);continue}s+=P([t[1],t[2],b[2],b[1]],r.k==='col'?'#90999e':colors[r.k])+P([t[2],t[3],b[3],b[2]],r.k==='col'?'#abb4b9':colors[r.k],.85)+P(t,r.k==='col'?'#c7ced2':r.k==='gpu'?'#819aaa':'#b4c6cf')}svg.innerHTML=s}
const genericRackFields={
  gw:['ラック幅','Rack width'],gd:['ラック奥行','Rack depth'],
  pk:['想定ラック負荷（0＝未設定）','Assumed rack load (0 = unset)'],peak:['想定ピーク','Assumed peak'],
};
const groupFields=new Set(['nw','nd','gpu','net','nk']);
function buildFields(){for(let [id,fs] of Object.entries(fields))$(id).innerHTML=fs.map(([k,j,e,min,max,step,unit='m'])=>`<label ${isGeneric()&&groupFields.has(k)?'hidden':''}>${tr(...(isGeneric()&&genericRackFields[k]||[j,e]))} ${unit?'('+unit+')':''}<input data-k="${k}" type="number" min="${k==='pk'&&!isGeneric()?1:min}" max="${max}" step="${step}" value="${p[k]}"></label>`).join('');document.querySelectorAll('[data-k]').forEach(n=>n.onchange=()=>{let v=Number(n.value),k=n.dataset.k;if(!Number.isFinite(v)||n.value===''){sync();return}remember();if(n.type==='number'){v=clamp(v,k==='pk'&&!isGeneric()?1:+n.min,+n.max);if(['x0','x1','y0','y1','gx','gy','cx','cy','wall'].includes(k))v=snap(v);if(['gpu','net','cduN'].includes(k))v=Math.round(v)}p[k]=v;if(k==='x0')p.x0=Math.min(p.x0,p.x1-3);if(k==='x1')p.x1=Math.max(p.x1,p.x0+3);if(k==='y0')p.y0=Math.min(p.y0,p.y1-3);if(k==='y1')p.y1=Math.max(p.y1,p.y0+3);if(['x0','x1','y0','y1'].includes(k))pruneDoorsOutsideBoundary();invalidate();sync();render()})}
function sync(){$('shareGroups').closest('label').hidden=isGeneric();document.querySelectorAll('[data-k]').forEach(n=>n.value=p[n.dataset.k]);$('shareGroups').checked=p.shareGroups;$('flex').checked=p.flex;$('strict').checked=p.strict;$('preset').value=p.preset}
function diagnostics(){if(!report || statusKey==='working' || statusKey==='stopped' || statusKey==='searchError'){$('diagnostics').innerHTML='';return}let a=selected(),s='',item=(name,ok,detail)=>`<div class="diagnostic"><b class="${ok?'good':'bad'}">${ok?'✓':'×'} ${name}</b>${detail}</div>`;s+=item(tr('区画面積','Compartment area'),area()<=1500,area()<=1500?area().toFixed(1)+' m²':tr('超過：壁を縮小してください。','Over limit: reduce boundary.')+' '+(area()-1500).toFixed(1)+' m²');if(W()>80||H()>80)s+=item(tr('探索範囲','Search range'),false,tr('一辺80m以下にしてください。','Limit each dimension to 80 m.'));for(let d of report.dirs){let tips={bounded:tr('上位10案に入らない候補は避難検証を省略。','Candidates ranked below the top ten were not checked for egress.'),perimeter:tr(`${d.n}本の柱が外周通路条件に干渉。壁位置または柱スパンを見直してください。`,`${d.n} columns conflict with perimeter clearance. Adjust boundary or grid.`),depth:tr(`柱＋離隔に${mm(d.need||0)}mm必要。ラック奥行または柱断面を見直してください。`,`Column plus clearance needs ${mm(d.need||0)} mm. Review rack depth or column size.`),size:tr(`必要内法：${mm(d.need||0)}mm以上。`,`Required clear dimension: ${mm(d.need||0)} mm.`),module:tr('固定外形・柱の条件で、必要な通路幅とHACを確保できる列配置が見つかりません。','No row arrangement was found with the required aisles and HAC inside the fixed boundary and grid.'),cross:tr('柱を避けながら指定の通路幅・本数・連続列長を満たす配置が見つかりません。','No arrangement was found that avoids columns and meets the specified aisle width, count and rack run length.'),group:(isGeneric()?tr('ラック枠が収まりません。幅・奥行を確認してください。','No rack slot fits. Review the rack footprint.'):tr('ITグループが収まりません。構成比またはPod長を見直してください。','IT group does not fit. Review rack mix or pod length.')),egress:tr(`幾何候補${d.geom}案、避難検証${d.checked}案。扉・避難条件を見直してください。`,`${d.geom} geometric candidates, ${d.checked} egress checks. Review door locations.`),pass:tr(`${d.pass}案成立。`,`${d.pass} passing layouts.`)+(d.adaptiveGeom?' '+tr('外形を固定して通路・ラック列を調整。','Aisles and rows adjusted within the fixed boundary.'):'')};if(d.stage==='bounded')s+=`<div class="diagnostic"><b>${d.dir} ${tr('方向','direction')}</b>${tips.bounded}</div>`;else s+=item(d.dir+' '+tr('方向','direction'),d.pass>0,tips[d.stage]||'—')}
let issues=doorIssues(),n=validDoors().length;s+=item(tr('扉位置・有効幅','Door locations & clear widths'),n>=2&&!issues.length,issues.length?issues.map(z=>'D'+(z.i+1)+': '+tr(z.j,z.e)).join('<br>'):n<2?tr(`有効出口${n}か所。手動で追加してください。`,`${n} valid exits. Add doors manually.`):tr(`有効出口${n}か所。自動変更なし。`,`${n} valid exits. No automatic changes.`));if(a){if(a.adaptive)s+=item(tr('通路につながる有効出口','Valid exits connected to aisles'),a.eg.connected>=2,`${a.eg.connected} / ${n}`);s+=item(tr('最寄り出口への距離','Nearest-exit travel'),a.eg.d1<=30,Number.isFinite(a.eg.d1)?fmt(a.eg.d1)+' m'+(a.eg.d1>30?' — '+tr('赤い経路周辺の出口配置を見直してください。','Review exit locations near the red route.'):''):tr('経路なし','No connected exit'));s+=item(tr('異なる出口への両方向経路（概略）','Two directions to distinct exits (approx.)'),a.eg.two&&(!p.strict||a.eg.d2<=30),Number.isFinite(a.eg.d2)?fmt(a.eg.d2)+' m':tr('出口条件または最寄り距離の改善後に再判定。','Recheck after improving exits or nearest travel.'));if(!a.eg.ok&&a.eg.suggest&&!issues.length){let [x,y]=a.eg.suggest;s+=`<p class="note bad">${tr('出口検討位置（未検証・手動追加のみ）','Exit location to investigate (untested; manual only)')}: X ${mm(x-p.x0)} / Y ${mm(y-p.y0)} mm ${tr('（左上基準）','from top left')}</p>`}}$('diagnostics').innerHTML=s}
function renderResults(){
  const a=selected();
  $('selectionBar').hidden=!a;
  $('planDetail').hidden=!a;
  if(!a){$('results').innerHTML='';$('planBreakdown').innerHTML='';return}
  const q=power(a);
  const option=a.eg.ok?(idx<0?tr('選択案（上位外）','Selected layout (outside top 10)'):
    tr('選択案 ','Option ')+(idx+1)+' / '+(a.sw?'Y':'X')):tr('不成立の参考配置','Reference layout (failed)');
  $('selectionLabel').textContent=option;
  $('selectionLabel').classList.toggle('bad',!a.eg.ok);
  $('planBreakdown').innerHTML=isGeneric()?`<p class="note">${tr('汎用ラック枠','Generic rack slots')} ${fittedRackCount(a)}
    · ${mm(p.gw)} × ${mm(p.gd)} mm<br>${hasDensity()?tr('想定負荷','Assumed load')+' '+p.pk+' kW/'+tr('枠','slot')+' · '+
    tr('全枠使用時','All slots occupied')+' '+(q.n*q.it).toFixed(3)+' MW · '+tr('入力済み設備上限を反映','With entered MEP limits')+' '+q.mw.toFixed(3)+' MW':
    tr('想定負荷未設定。IT負荷は算出していません。','Rack load unset. No IT load estimate.')}</p>`:`<p class="note">${a.sw?'Y':'X'} / ${a.ss.length} Pods / ${a.mid.length} ${tr('横断通路','cross aisles')}${a.adaptive?' · '+tr('通路・ラック列調整','Adjusted aisles and rows'):''}<br>GPU ${a.groups*p.gpu+a.additionalGpu} / Network ${a.groups*p.net+a.additionalNetwork}<br>${tr('成立ITグループ','Complete IT groups')} ${a.groups}${a.additionalGpu+a.additionalNetwork>0?' · '+tr('グループ外の追加配置','Additional racks outside groups')+' GPU '+a.additionalGpu+' / Network '+a.additionalNetwork+' ('+additionalRackMW(a).toFixed(3)+' MW '+tr('定格','rated')+')':''}<br>${tr('空間IT','Space IT')} ${(q.n*q.it).toFixed(3)} MW; ${q.known?tr('設備制約後','MEP constrained'):t('unknown')} ${q.mw.toFixed(3)} MW<br>${t('liquid')} ${(q.cap*q.li).toFixed(3)} MW / ${t('air')} ${(q.cap*q.air).toFixed(3)} MW / ${tr('施設電力目安','Facility power estimate')} ${(q.mw*p.pue).toFixed(3)} MW<br>${a.adaptive?tr('ラック列間隔','Rack row gaps'):tr('コールドアイル','Cold aisles')} ${a.gaps.map(g=>g.toFixed(2)).join(' / ')||'—'} m</p>`;
  // Keep the summary disclosure state and keyboard focus when a row is chosen.
  const focused=document.activeElement?.closest('[data-plan]');
  const focusedKey=focused?.dataset.key;
  $('results').innerHTML=plans.length?`<table class="results-table"><thead><tr><th>${tr('案','Option')}</th><th>${tr('柱配置','Pattern')}</th><th ${isGeneric()?'aria-sort="descending"':''}>${isGeneric()?tr('枠数','Slots'):tr('ラック','Racks')}</th>${isGeneric()?'':`<th aria-sort="descending" title="${tr('IT容量、ラック数、避難距離の順','Ranked by IT capacity, fitted racks, then travel distance')}">IT MW</th>`}<th>${tr('避難 m','Travel m')}</th></tr></thead><tbody>${plans.map((z,i)=>`<tr data-plan="${i}" data-key="${z.key}" class="${i===idx?'active':''}"><td><button type="button" aria-pressed="${i===idx}">${i+1} / ${z.sw?'Y':'X'}</button></td><td>${z.pat.join(' ')}</td><td>${fittedRackCount(z)}</td>${isGeneric()?'':`<td>${power(z).mw.toFixed(3)}</td>`}<td>${fmt(z.eg.d1)}</td></tr>`).join('')}</tbody></table>`:'';
  document.querySelectorAll('[data-plan]').forEach(n=>{
    n.onclick=()=>{idx=+n.dataset.plan;pinnedPlan=plans[idx];render()};
    if(focusedKey===n.dataset.key)n.querySelector('button').focus({preventScroll:true});
  });
}
function render(){svg.dataset.mode=mode;let a=selected(),q=power(a);$('area').textContent=area().toFixed(1)+' m²';$('area').className='val'+(area()>1500?' bad':'');$('rackMetric').textContent=isGeneric()?tr('配置可能ラック枠','Rack slots'):t('racks');
$('capacityMetric').textContent=isGeneric()?tr('想定IT負荷','IT load scenario'):t('capacity');
$('it').textContent=a&&hasDensity()?q.mw.toFixed(3)+' MW':'—';
$('handoff').disabled=!a||!!activeSearch;$('it').className='val'+(a&&!a.eg.ok?' bad':'');$('racks').textContent=a?fittedRackCount(a):'—';$('distance').textContent=a?fmt(a.eg.d1)+' m':'—';$('distance').className='val'+(a&&!a.eg.ok?' bad':'');$('hint').textContent=t(mode==='wall'?'wallHint':mode==='door'?'doorHint':mode==='axo'?'axoHint':'planHint');$('hint').hidden=!$('hint').textContent;renderSearchStatus();$('legend').innerHTML=[['#90999e','column'],...(isGeneric()?[[colors.gpu,'rackSlot']]:[[colors.gpu,'gpu'],[colors.net,'net']]),[colors.hot,'hot'],[colors.cold,'cold'],[colors.cross,'crossLegend'],['#197456','exit']].map(([c,k])=>`<span><i style="background:${c}"></i>${t(k)}</span>`).join('');$('doorPanel').hidden=mode!=='door';$('doorDropNotice').hidden=mode!=='door'||!drag?.discard;$('doorSelect').innerHTML=`<option value="-1">—</option>`+p.doors.map((d,i)=>`<option value="${i}">D${i+1} / ${d.s} / ${mm(d.v)} mm</option>`).join('');$('doorSelect').value=doorSel;$('delDoor').disabled=doorSel<0;$('doorWidth').disabled=doorSel<0;if(doorSel>=0)$('doorWidth').value=p.doors[doorSel].w;$('doorList').textContent=p.doors.map((d,i)=>`D${i+1}: ${d.s}, ${mm(d.w)} mm`).join(' ｜ ');document.querySelectorAll('[data-mode]').forEach(n=>n.classList.toggle('active',n.dataset.mode===mode));if(mode==='axo'&&a)drawAxo(a);else drawPlan(a);diagnostics();renderResults()}
function applyLanguage(){document.documentElement.lang=lang;languageSelect.setAttribute('aria-label',tr('表示言語','Language'));document.querySelectorAll('[data-t]').forEach(n=>n.textContent=t(n.dataset.t));buildFields();sync();render()}
languageSelect.onchange=()=>{lang=languageSelect.value;applyLanguage()};document.querySelectorAll('[data-mode]').forEach(n=>n.onclick=()=>{mode=n.dataset.mode;render()});$('shareGroups').onchange=()=>{remember();p.shareGroups=$('shareGroups').checked;invalidate();render()};$('flex').onchange=()=>{remember();p.flex=$('flex').checked;invalidate();render()};$('strict').onchange=()=>{remember();p.strict=$('strict').checked;invalidate();render()};$('preset').onchange=()=>{remember();p.preset=$('preset').value;Object.assign(p,isGeneric()?GENERIC_RACK:p.preset==='air'?{gw:.6,gd:1.2,nw:.6,nd:1.2,gpu:1,net:0,pk:10,nk:0,liq:0,hot:1.2,peak:0}:{gw:.8,gd:1.2,nw:.6,nd:1.2,gpu:8,net:8,pk:p.preset==='gb200'?132:142,nk:22,liq:87,hot:2,peak:p.preset==='gb200'?192:0});invalidate();buildFields();sync();render()};
function point(event) {
  const position = svg.createSVGPoint();
  position.x = event.clientX;
  position.y = event.clientY;
  return position.matrixTransform(svg.getScreenCTM().inverse());
}

function dragTarget(event, attribute) {
  const direct = event.target.getAttribute(attribute);
  if (event.pointerType !== 'touch') return direct;

  let closest = direct;
  let distance = 18;
  for (const handle of svg.querySelectorAll('[' + attribute + ']')) {
    const bounds = handle.getBoundingClientRect();
    const offset = Math.hypot(
      event.clientX - (bounds.left + bounds.width / 2),
      event.clientY - (bounds.top + bounds.height / 2)
    );
    if (offset < distance) {
      distance = offset;
      closest = handle.getAttribute(attribute);
    }
  }
  return closest;
}

function outsidePerimeter(x, y) {
  return Math.max(p.x0-x,x-p.x1,p.y0-y,y-p.y1,0);
}

function isDoorDrop(event, x, y) {
  const moved = Math.hypot(event.clientX-drag.clientX,event.clientY-drag.clientY);
  return moved >= 8 && outsidePerimeter(x,y)*drag.scale >= Math.max(12,drag.startOutside+6);
}

function deleteDoor(index) {
  p.doors.splice(index,1);
  doorSel = -1;
  invalidate();
  statusKey = 'doorDeleted';
}

svg.addEventListener('pointerdown', event => {
  if (drag || event.button !== 0 || !['wall', 'door'].includes(mode)) return;

  const { x, y } = point(event);
  const pointerId = event.pointerId;
  if (mode === 'wall') {
    const k = dragTarget(event, 'data-handle');
    if (!k) return;
    remember();
    drag = { k, x, y, old: clone(p), pointerId };
    invalidate();
  } else {
    const target = dragTarget(event, 'data-door');
    if (target !== null) {
      doorSel = Number(target);
      remember();
    } else {
      const door = nearWall(x, y);
      if (door.dist > Math.max(.7, W() * .035)) return;
      remember();
      p.doors.push({ s: door.s, v: door.v, w: door.w });
      doorSel = p.doors.length - 1;
      invalidate();
    }
    const screen = svg.getScreenCTM();
    const scale = Math.hypot(screen.a,screen.b);
    drag = {
      door: doorSel,
      pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
      scale,
      startOutside: outsidePerimeter(x,y)*scale,
      discard: false,
    };
  }
  event.preventDefault();
  svg.setPointerCapture(pointerId);
  render();
});

svg.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.pointerId) return;
  e.preventDefault();
  const { x, y } = point(e);
  if (drag.door !== undefined) {
    if (isDoorDrop(e,x,y)) {
      if (!drag.discard) {
        drag.discard = true;
        render();
      }
      return;
    }
    drag.discard = false;
    const door = nearWall(x, y, p.doors[drag.door].w);
    p.doors[drag.door] = { s: door.s, v: door.v, w: door.w };
    invalidate();
  } else {
    const { old, k } = drag;
    const dx = snap(x - drag.x);
    const dy = snap(y - drag.y);
    if (k === 'move') {
      p.x0 = snap(old.x0 + dx);
      p.x1 = snap(old.x1 + dx);
      p.y0 = snap(old.y0 + dy);
      p.y1 = snap(old.y1 + dy);
      // Door offsets along the walls remain in world coordinates.
    } else {
      if (k.includes('w')) p.x0 = Math.min(snap(old.x0 + dx), old.x1 - 3);
      if (k.includes('e')) p.x1 = Math.max(snap(old.x1 + dx), old.x0 + 3);
      if (k.includes('n')) p.y0 = Math.min(snap(old.y0 + dy), old.y1 - 3);
      if (k.includes('s')) p.y1 = Math.max(snap(old.y1 + dy), old.y0 + 3);
    }
  }
  sync();
  render();
});

function endDrag(event) {
  if (!drag || drag.pointerId !== event.pointerId) return;
  if (drag.k) pruneDoorsOutsideBoundary();
  if (drag.door !== undefined && event.type === 'pointerup') {
    const {x,y} = point(event);
    if (isDoorDrop(event,x,y)) deleteDoor(drag.door);
  }
  drag = null;
  sync();
  render();
}

for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  svg.addEventListener(type, endDrag);
}
$('doorSelect').onchange=()=>{doorSel=+$('doorSelect').value;render()};$('doorWidth').onchange=()=>{if(doorSel>=0){remember();p.doors[doorSel].w=clamp(+$('doorWidth').value||1.2,.6,3);invalidate();render()}};$('delDoor').onclick=()=>{if(doorSel>=0){remember();deleteDoor(doorSel);render()}};$('clearDoors').onclick=()=>{remember();p.doors=[];doorSel=-1;invalidate();render()};$('undo').onclick=()=>{if(history.length){p=history.pop();buildFields();doorSel=-1;invalidate();sync();render()}};$('reset').onclick=()=>{remember();p=clone(ARCH_INIT);buildFields();doorSel=-1;mode='wall';invalidate();sync();render()};
$('generate').onclick=startSearch;
$('stopSearch').onclick=stopSearch;
$('followBest').onclick=()=>{pinnedPlan=null;idx=0;render()};
function download(name,content,type){let u=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),500)}$('save').onclick=()=>download('data-hall-japan.json',JSON.stringify({version:'1.5',parameters:p},null,2),'application/json');$('load').onclick=()=>$('file').click();$('file').onchange=async()=>{try{let f=$('file').files[0];if(!f)return;let x=JSON.parse(await f.text()).parameters;if(!x||!Array.isArray(x.doors))throw Error('Invalid project file');let q=clone(INIT);for(let fs of Object.values(fields))for(let [k,j,e,min,max] of fs){if(typeof x[k]==='number'&&Number.isFinite(x[k]))q[k]=['gpu','net','cduN'].includes(k)?Math.round(clamp(x[k],min,max)):['x0','x1','y0','y1','gx','gy','cx','cy','wall'].includes(k)?snap(clamp(x[k],min,max)):clamp(x[k],min,max)}if(q.x1-q.x0<3||q.y1-q.y0<3)throw Error('Invalid boundary');q.hot=[.9,1.2,1.5,1.8,2].includes(x.hot)?x.hot:2;q.cross=[-1,0,1,2].includes(x.cross)?x.cross:-1;q.flex=!!x.flex;q.strict=!!x.strict;q.shareGroups=x.shareGroups===true;q.preset=['generic','gb200','gb300','air'].includes(x.preset)?x.preset:'gb200';if(q.preset==='generic')Object.assign(q,{gpu:1,net:0,nk:0});else q.pk=Math.max(1,q.pk);q.doors=x.doors.filter(d=>['L','R','T','B'].includes(d.s)&&Number.isFinite(d.v)&&Number.isFinite(d.w)&&d.w>=.6&&d.w<=3).slice(0,100).map(d=>({s:d.s,v:d.v,w:d.w}));remember();p=q;buildFields();doorSel=-1;pruneDoorsOutsideBoundary();invalidate();sync();render()}catch(e){$('status').textContent='Error: '+e.message}finally{$('file').value=''}};$('csv').onclick=()=>{let a=plans.length?plans:failed?[failed]:[],rows=[isGeneric()?'Option,Status,Direction,RackSlots,RackWidth_mm,RackDepth_mm,AssumedRack_kW,AllSlotsIT_MW,WithEnteredLimitsIT_MW,Travel_m,Alternative_m,Area_m2':'Option,Status,Direction,Groups,GPU,Network,SpaceIT_MW,ConstrainedIT_MW,Travel_m,Alternative_m,Area_m2,FittedRacks,AdditionalGPU,AdditionalNetwork,AdditionalRated_MW'];a.forEach((z,i)=>{let q=power(z);if(isGeneric()){rows.push([i+1,z.eg.ok?'PASS':'FAIL',z.sw?'Y':'X',fittedRackCount(z),Math.round(p.gw*1000),Math.round(p.gd*1000),...(hasDensity()?[p.pk,(q.n*q.it).toFixed(3),q.mw.toFixed(3)]:['','','']),fmt(z.eg.d1),fmt(z.eg.d2),area().toFixed(2)].join(','));return}rows.push([i+1,z.eg.ok?'PASS':'FAIL',z.sw?'Y':'X',z.groups,z.groups*p.gpu,z.groups*p.net,(q.n*q.it).toFixed(3),q.mw.toFixed(3),fmt(z.eg.d1),fmt(z.eg.d2),area().toFixed(2),fittedRackCount(z),z.additionalGpu,z.additionalNetwork,additionalRackMW(z).toFixed(3)].join(','))});download('data-hall-results.csv','\ufeff'+rows.join('\n'),'text/csv;charset=utf-8')};$('svgExport').onclick=()=>download('data-hall-view.svg',new XMLSerializer().serializeToString(svg),'image/svg+xml');$('handoff').onclick=exportHandoff;applyLanguage();document.body.classList.remove("preview-only");document.getElementById("previewNotice").hidden=true;
