'use strict';
let activeSearch=null, searchGeneration=0, progress=null, pinnedPlan=null;

function endSearch(){
  ++searchGeneration;
  if(activeSearch){
    activeSearch.worker?.terminate();
    activeSearch.cancel?.();
    activeSearch=null;
  }
}
function stopSearch(){
  if(!activeSearch)return;
  endSearch();
  statusKey='stopped';
  render();
}
function renderSearchStatus(){
  const stop=$('stopSearch'),follow=$('followBest');
  stop.hidden=!activeSearch;
  stop.textContent=tr('探索を停止','Stop search');
  follow.hidden=!pinnedPlan || plans.length===0;
  follow.textContent=tr('最新の1位を表示','Show current #1');
  const generate=$('generate');
  generate.hidden=!!activeSearch;
  generate.disabled=!!activeSearch;
  const s=progress,stats=s?tr('避難検証 '+s.checked+' 案','Egress checked: '+s.checked)+
    (s.skipped?tr('・上位に入らない '+s.skipped+' 案',' · Ruled out by rank: '+s.skipped):''):'';
  const lanes=s?.prepared===4 && s.lanes?tr('通路案 '+s.doneLanes+'/'+s.lanes,'Aisles '+s.doneLanes+'/'+s.lanes):'';
  let label;
  if(statusKey==='working')label=plans.length?tr('探索中・暫定案あり','Searching · Provisional results'):
    tr('探索中…','Searching…');
  else if(statusKey==='stopped')label=tr('探索停止・暫定結果','Stopped · Results so far');
  else if(statusKey==='searchError')label=tr('探索中断。再実行してください。','Interrupted. Run again.');
  else if(statusKey==='passed')label=tr('探索完了・上位'+plans.length+'案','Complete · Top '+plans.length+' layouts');
  else if(s?.families===0)label=tr('探索範囲外','Outside search limits');
  else label=t(statusKey);
  const status=$('status');
  if(status.textContent!==label)status.textContent=label;
  status.classList.toggle('bad',['failed','none','searchError'].includes(statusKey));
  $('laneProgress').textContent=lanes;
  $('laneProgress').hidden=!activeSearch || !lanes;
  const counts=$('searchCounts');
  counts.textContent=[lanes,stats].filter(Boolean).join(' · ');
  counts.hidden=!counts.textContent;
  $('diagnosticDetail').hidden=!report && counts.hidden;
}
function startSearch(){
  endSearch();
  const id=searchGeneration,job={worker:null,cancel:null};
  activeSearch=job;
  plans=[];pinnedPlan=null;failed=null;report=null;progress=null;idx=0;
  statusKey='working';mode='plan';render();
  let heard=false;
  const current=()=>id===searchGeneration && activeSearch===job;
  function receive(msg){
    if(!current())return;
    heard=true;
    if(msg.type==='error'){endSearch();statusKey='searchError';render();return}
    progress=msg.stats;
    if(msg.plans){
      plans=msg.plans;
      idx=pinnedPlan?plans.findIndex(z=>z.key===pinnedPlan.key):0;
      if(pinnedPlan && idx>=0)pinnedPlan=plans[idx];
    }
    if(msg.type==='done'){
      failed=msg.failed;report=msg.report;
      statusKey=plans.length?'passed':failed?'failed':'none';
      endSearch();render();
    } else if(msg.plans)render();
    else renderSearchStatus();
  }
  function fallback(){
    if(!current())return;
    job.worker?.terminate();job.worker=null;
    if(heard){receive({type:'error'});return}
    try{job.cancel=runSearchTurns(createSearch(),receive,current,10)}
    catch(e){receive({type:'error'})}
  }
  try{
    const worker=new Worker('./search-worker.js?v=1.5.0');
    job.worker=worker;
    worker.onmessage=event=>receive(event.data);
    worker.onerror=e=>{e.preventDefault();fallback()};
    worker.onmessageerror=()=>receive({type:'error'});
    worker.postMessage({parameters:p});
  }catch(e){fallback()}
}
