/* Pack full IT groups into clear lengths using each rack type's actual width. */
function rackPacker(depth, obstacles, world) {
  const groupWidth = p.gpu*p.gw + p.net*p.nw;
  const minimumWidth = p.net ? Math.min(p.gw,p.nw) : p.gw;
  const counts = new Map();
  const runCache = new Map();
  const allocations = new Map();

  function runs(lo, hi, v, side) {
    const key = [lo,hi,v,side].map(n => n.toFixed(6)).join(',');
    if (runCache.has(key)) return runCache.get(key);
    const blocked = obstacles.filter(o => over(lo,hi,o.u,o.ue) && over(v,v+depth,o.v,o.ve));
    const clear = clearSpans(hi-lo,blocked.map(o => ({u:o.u-lo,ue:o.ue-lo})), 'u','ue')
      .map(([a,b]) => ({lo:lo+a,len:b-a,v,side}))
      .filter(r => r.len>=minimumWidth-E);
    const columnBays = blocked.map(o => {
      const start = Math.max(lo,o.u);
      return world(start,v,Math.min(hi,o.ue)-start,depth);
    });
    const section = {clear,columnBays};
    runCache.set(key,section);
    return section;
  }

  // At a fixed GPU count, only the greatest achievable Network count affects feasibility.
  function capacity(lengths, retainChoices, separate = false) {
    const upper = Math.floor((lengths.reduce((sum,length) => sum+length,0)+E)/groupWidth);
    if (!upper) return {groups:0,choices:[]};
    if (!p.net) return {
      groups:Math.floor(lengths.reduce((sum,length) => sum+Math.floor((length+E)/p.gw),0)/p.gpu),
      choices:[],
    };
    const limit = upper*p.gpu;
    let previous = new Int32Array(limit+1).fill(-1);
    const choices = [];
    let reachable = 0;
    previous[0] = 0;
    for (const length of lengths) {
      const maxGpu = Math.min(limit,Math.floor((length+E)/p.gw));
      const nextReachable = Math.min(limit,reachable+maxGpu);
      const next = new Int32Array(nextReachable+1).fill(-1);
      const choice = retainChoices ? new Int32Array(nextReachable+1) : null;
      const network = Array.from({length:maxGpu+1},(_,i) => Math.floor((length-i*p.gw+E)/p.nw));
      for (let before=reachable; before>=0; before--) {
        if (previous[before] < 0) continue;
        for (let gpu=0; gpu<=maxGpu && before+gpu<=limit; gpu++) {
          const total = previous[before]+(separate && gpu>0 ? 0 : network[gpu]);
          if (total<=next[before+gpu]) continue;
          next[before+gpu] = total;
          if (choice) choice[before+gpu] = gpu;
        }
      }
      if (choice) choices.push(choice);
      previous = next;
      reachable = nextReachable;
    }
    let groups = Math.floor(reachable/p.gpu);
    while (groups>0 && previous[groups*p.gpu]<groups*p.net) groups--;
    return {groups,choices};
  }

  function groupedFaces(available, gpuTarget, netTarget) {
    const faces = [[],[]];
    available.forEach((run,i) => faces[run.side].push(i));

    function capacities(face) {
      const choices = Array(gpuTarget+1);
      for (const reverse of [false,true]) {
        const order = reverse ? [...face].reverse() : face;
        for (let gpuCount=0; gpuCount<=gpuTarget; gpuCount++) {
          let remaining = gpuCount;
          let netCapacity = 0;
          const slots = [];
          for (const i of order) {
            const {len} = available[i];
            const gpu = Math.min(remaining,Math.floor((len+E)/p.gw));
            remaining -= gpu;
            const net = remaining===0 ? Math.floor((len-gpu*p.gw+E)/p.nw) : 0;
            netCapacity += net;
            slots.push({i,gpu,net,reverse});
          }
          if (remaining>0) break;
          if (!choices[gpuCount] || choices[gpuCount].netCapacity<netCapacity) {
            choices[gpuCount] = {netCapacity,slots};
          }
        }
      }
      return choices;
    }

    const [front,back] = faces.map(capacities);
    let best = null;
    for (let frontGpu=gpuTarget; frontGpu>=0; frontGpu--) {
      const backGpu = gpuTarget-frontGpu;
      const a = front[frontGpu];
      const b = back[backGpu];
      if (!a || !b || a.netCapacity+b.netCapacity<netTarget) continue;
      let backNet = Math.min(netTarget,b.netCapacity);
      if (frontGpu===0 && a.netCapacity>=netTarget) backNet = 0;
      const frontNet = netTarget-backNet;
      const mixed = Number(frontGpu>0 && frontNet>0)+Number(backGpu>0 && backNet>0);
      if (!best || mixed<best.mixed) best = {mixed,a,b,frontNet,backNet};
      if (mixed===0) break;
    }
    if (!best) return null;
    const allocation = [];
    for (const [face,target] of [[best.a,best.frontNet],[best.b,best.backNet]]) {
      let remaining = target;
      for (const slot of face.slots) {
        const net = Math.min(remaining,slot.net);
        remaining -= net;
        allocation[slot.i] = {gpu:slot.gpu,net,reverse:slot.reverse};
      }
    }
    return allocation;
  }

  function fillRun(length, adjacentType) {
    if (length<minimumWidth-E) return [0,0];
    const limit = Math.floor((length+E)/p.gw);
    if (!p.net) return [limit,0];
    let best = {gpu:0,net:0,used:0,cluster:-1};
    for (let gpu=0; gpu<=limit; gpu++) {
      const net = Math.floor((length-gpu*p.gw+E)/p.nw);
      const used = gpu*p.gw+net*p.nw;
      // Fill the row first. For equal lengths, extend the adjacent type
      // and avoid introducing two types into a single remaining interval.
      const cluster = Number(!gpu || !net)*2 + Number(adjacentType==='gpu' ? gpu>0 : net>0);
      if (used>best.used+E || (Math.abs(used-best.used)<=E && cluster>best.cluster)) {
        best = {gpu,net,used,cluster};
      }
    }
    return [best.gpu,best.net];
  }

  function allocateBlock(available) {
    const lengths = available.map(run => run.len);
    const allocationKey = available.map(run => run.side+':'+run.len.toFixed(8)).join(',');
    if (allocations.has(allocationKey)) return allocations.get(allocationKey);

    const countKey = lengths.map(length => length.toFixed(8)).sort().join(',');
    if (!counts.has(countKey)) counts.set(countKey,capacity(lengths,false).groups);
    const groups = counts.get(countKey);
    let gpuRemaining = groups*p.gpu;
    let netRemaining = groups*p.net;
    const preferred = p.net && gpuRemaining ? groupedFaces(available,gpuRemaining,netRemaining) : null;
    let separate = false;
    const gpuByRun = [];
    if (p.net && gpuRemaining && !preferred) {
      let solution = capacity(lengths,true,true);
      separate = solution.groups>=groups;
      if (!separate) solution = capacity(lengths,true);
      let remaining = gpuRemaining;
      for (let i=available.length-1; i>=0; i--) {
        gpuByRun[i] = solution.choices[i][remaining];
        remaining -= gpuByRun[i];
      }
    }

    let additionalGpu = 0;
    let additionalNetwork = 0;
    const placements = available.map(({len},i) => {
      const gpu = p.net ? preferred?.[i].gpu ?? gpuByRun[i] ?? 0 :
        Math.min(gpuRemaining,Math.floor((len+E)/p.gw));
      const net = p.net && (!separate || gpu===0) ?
        preferred?.[i].net ?? Math.min(netRemaining,Math.floor((len-gpu*p.gw+E)/p.nw)) : 0;
      const racks = [[gpu,'gpu',p.gw,p.gd],[net,'net',p.nw,p.nd]];
      if (preferred?.[i].reverse) racks.reverse();
      const adjacentType = racks[1][0] ? racks[1][1] : racks[0][0] ? racks[0][1] : undefined;
      const [extraGpu,extraNet] = fillRun(len-gpu*p.gw-net*p.nw,adjacentType);
      const extra = [[extraGpu,'gpu',p.gw,p.gd,true],[extraNet,'net',p.nw,p.nd,true]];
      if (adjacentType==='net') extra.reverse();
      gpuRemaining -= gpu;
      netRemaining -= net;
      additionalGpu += extraGpu;
      additionalNetwork += extraNet;
      return [...racks,...extra].filter(([count]) => count>0);
    });
    const total = lengths.reduce((sum,length) => sum+length,0);
    const result = {groups,total,additionalGpu,additionalNetwork,placements};
    allocations.set(allocationKey,result);
    return result;
  }

  return function pack(layout, includeGeometry = false) {
    let groups = 0;
    let total = 0;
    let additionalGpu = 0;
    let additionalNetwork = 0;
    const R = [];
    const G = [];
    for (const v of layout.ss) {
      const segments = layout.seg.map(([lo,hi]) => [
        runs(lo,hi,v,0),
        runs(lo,hi,v+depth+p.hot,1),
      ]);
      const blocks = p.shareGroups ? [segments.flat()] : segments;
      for (const block of blocks) {
        const available = block.flatMap(section => section.clear).sort((a,b) => a.side-b.side || a.lo-b.lo);
        const fitted = allocateBlock(available);
        groups += fitted.groups;
        total += fitted.total;
        additionalGpu += fitted.additionalGpu;
        additionalNetwork += fitted.additionalNetwork;
        if (!includeGeometry) continue;

        for (const section of block) G.push(...section.columnBays);
        for (const [i,run] of available.entries()) {
          let at = run.lo;
          for (const [count,k,w,d,extra] of fitted.placements[i]) {
            const y = run.v+(run.side===0 ? depth-d : 0);
            for (let n=0; n<count; n++) R.push({...world(at+n*w,y,w,d),k,extra:!!extra});
            at += count*w;
          }
        }
      }
    }
    return {groups,total,additionalGpu,additionalNetwork,R,G};
  };
}
