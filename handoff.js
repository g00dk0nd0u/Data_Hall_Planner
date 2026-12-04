'use strict';

function exportHandoff(){
  const a=selected();
  if(!a||activeSearch)return;
  const drawing=svg.cloneNode(false);
  drawing.removeAttribute('id');
  drawPlan(a,drawing,'plan');
  const image=new XMLSerializer().serializeToString(drawing);
  const q=power(a), m=x=>Number.isFinite(x)?fmt(x)+' m':'—';
  const scenario=isGeneric()?t('genericPreset'):$('preset').selectedOptions[0].textContent;
  const txt=(j,e)=>tr(j,e);
  const load=hasDensity()?(q.n*q.it).toFixed(3)+' MW':txt('未設定','Unset');
  const status=!a.eg.ok?txt('不成立の参考案','Reference layout: checks failed'):
    statusKey==='stopped'?txt('暫定案（探索停止）','Provisional layout (search stopped)'):txt('選択案・探索完了','Selected layout · Search complete');
  const rows=[
    [txt('結果','Result'),status+' / '+(a.sw?'Y':'X')],
    [txt('内法寸法','Inside wall faces'),mm(W())+' × '+mm(H())+' mm'],
    [txt('壁芯面積','Compartment area'),area().toFixed(1)+' m² / 1,500 m²'],
    [txt('柱ピッチ・断面','Column grid / size'),mm(p.gx)+' × '+mm(p.gy)+' / '+mm(p.cx)+' × '+mm(p.cy)+' mm'],
    [txt('ラック想定','Rack scenario'),scenario+' · '+fittedRackCount(a)+' '+txt('枠','slots')],
    [txt('ラック外形','Rack footprint'),isGeneric()?mm(p.gw)+' × '+mm(p.gd)+' mm':
      'GPU '+mm(p.gw)+' × '+mm(p.gd)+' / Network '+mm(p.nw)+' × '+mm(p.nd)+' mm'],
    [txt('最小通路幅（入力）','Minimum aisle widths (input)'),
      txt('コールド・外周・横断','Cold / perimeter / cross')+' · '+[p.cold,p.edge,p.cw].map(mm).join(' / ')+' mm'],
    [txt('区画出口までの最長距離（概略）','Max. travel to room exit (approx.)'),m(a.eg.d1)+' / 30 m'],
    [txt('反対方向の経路（概略）','Alternative direction (approx.)'),
      m(a.eg.d2)+' · '+(p.strict?txt('30 m制限あり','30 m limit enabled'):txt('30 m制限なし','30 m limit not applied'))],
    [txt('IT負荷想定','IT load scenario'),hasDensity()?(isGeneric()?p.pk+' kW/'+txt('枠','slot')+' · ' : '')+load:load],
  ];
  if(hasDensity()){
    rows.push([txt('入力済み設備上限を反映','With entered MEP limits'),
      q.mw.toFixed(3)+' MW · '+txt('液冷想定','Liquid share')+' '+p.liq+'% · '+(q.known?txt('設備入力あり','MEP limits entered'):txt('設備条件に未入力あり','Some MEP limits unset'))]);
  }
  const doors=p.doors.map((d,i)=>{
    const [x,y]=doorPt(d);
    return 'D'+(i+1)+': X '+mm(x-p.x0)+' / Y '+mm(y-p.y0)+' · '+mm(d.w)+' mm';
  }).join('<br>')||'—';
  const issue=doorIssues().map(z=>'D'+(z.i+1)+': '+tr(z.j,z.e)).join(' · ');
  const html=`<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${t('handoff')} | Data Hall Planner</title><style>
  body{max-width:930px;margin:1.3rem auto;padding:0 1rem;color:#26343d;font:15px/1.5 system-ui,sans-serif}
  h1{font-size:1.5rem;margin:.25em 0}h2{font-size:1rem;margin:1em 0 .3em}
  p{margin:.25em 0 .7em}.legend{display:flex;gap:.3em 1em;flex-wrap:wrap;font-size:.9em}.legend i{display:inline-block;width:.75em;height:.75em;margin-right:.25em}
  svg{display:block;width:100%;height:auto;max-height:62vh;border:1px solid #d5dce0}
  table{width:100%;border-collapse:collapse}th,td{padding:.3em .5em;text-align:left;border-bottom:1px solid #d5dce0}
  th{width:44%}tr,svg{break-inside:avoid}@media print{body{font-size:10pt;margin:0;padding:0}svg{max-height:125mm}}
  </style><h1>${t('handoff')}</h1><p>${txt('建築基本計画・基本設計｜配置検討','Architectural planning & schematic design · Test fit')}</p>
  ${image}<p class="legend">${$('legend').innerHTML}</p><h2>${txt('配置と設計前提','Layout and assumptions')}</h2>
  <table><tbody>${rows.map(([k,v])=>`<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join('')}</tbody></table>
  <h2>${txt('出口位置・有効幅','Exit positions and clear widths')}</h2>
  <p>${txt('左上内法角を原点（Xは右、Yは下）。扉は外開き。','Origin at inside top-left corner (X right, Y down). Doors swing outward.')}<br>${doors}${issue?'<br>'+issue:''}</p>
  <h2>${txt('フィットアウト側で確認する項目','Fit-out coordination items')}</h2>
  <p>${txt('機器外形・ラック構成、配線、搬入・保守クリアランス、床荷重、CDU等の設備スペース、給電・冷却条件。',
    'Confirm equipment footprint and rack mix, cabling, delivery and service clearances, floor loading, CDU and other plant space, IT power and cooling.')}</p>
  <p>${t('disclaimer')}</p></html>`;
  download('data-hall-handoff.html',html,'text/html;charset=utf-8');
}
