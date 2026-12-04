/* Fit rack rows and circulation inside the designer's fixed walls. */
function clearSpans(length, obstacles, start, end) {
  const spans = [];
  let cursor = 0;
  for (const obstacle of [...obstacles].sort((a, b) => a[start] - b[start])) {
    const lo = clamp(obstacle[start], 0, length);
    const hi = clamp(obstacle[end], 0, length);
    if (lo > cursor + E) spans.push([cursor, lo]);
    cursor = Math.max(cursor, hi);
  }
  if (cursor < length - E) spans.push([cursor, length]);
  return spans;
}

function clearStrip(spans, lo, hi, width, target = (lo + hi) / 2) {
  let best = null;
  for (const [a, b] of spans) {
    const first = Math.max(a, lo) + width / 2;
    const last = Math.min(b, hi) - width / 2;
    if (first > last + E) continue;
    const v = clamp(target, first, last);
    if (!best || Math.abs(v - target) < Math.abs(best.v - target)) best = {v, width};
  }
  return best;
}

function traverseOptions(spans, width, lo, hi, target, limit = 6) {
  const positions = [];
  for (const [a, b] of spans) {
    const first = Math.max(lo, a + width / 2);
    const last = Math.min(hi, b - width / 2);
    if (first <= last + E) positions.push(first, last, clamp(target, first, last));
  }
  return uniq(positions).sort((a, b) => Math.abs(a - target) - Math.abs(b - target)).slice(0, limit);
}

function adaptiveLanes(L, obstacles, rackWidth) {
  const spans = clearSpans(L, obstacles, 'u', 'ue');
  const endWidth = p.edge;
  const first = traverseOptions(spans, endWidth, 0, L, 0);
  const last = traverseOptions(spans, endWidth, 0, L, L);
  if (!first.length || !last.length) return [];

  const lanes = new Map();
  const counts = p.cross < 0 ? [0, 1, 2] : [p.cross];
  for (const n of counts) {
    const trim = Math.max(0, last[0] - first[0] - endWidth - n * p.cw - (n + 1) * p.maxrun);
    const left = uniq([...first.slice(0, 3), ...[.5, 1].flatMap(f =>
      traverseOptions(spans, endWidth, first[0] + trim * f, L, first[0] + trim * f, 2)
    )]);
    const right = uniq([...last.slice(0, 3), ...[.5, 1].flatMap(f =>
      traverseOptions(spans, endWidth, 0, last[0] - trim * f, last[0] - trim * f, 2)
    )]);
    for (const l of left) for (const h of right) {
      const start = l + endWidth / 2;
      const end = h - endWidth / 2;
      const length = end - start - n * p.cw;
      if (length < (n + 1) * rackWidth - E || length > (n + 1) * p.maxrun + E) continue;

      function place(cuts, from) {
        const remaining = n - cuts.length;
        if (remaining === 0) {
          if (end - from < rackWidth - E || end - from > p.maxrun + E) return;
          const seg = [];
          let at = start;
          for (const center of cuts) {
            seg.push([at, center - p.cw / 2]);
            at = center + p.cw / 2;
          }
          seg.push([at, end]);
          const key = [l, ...cuts, h].join(',');
          const rank = seg.reduce((sum, [a,b]) => sum + Math.floor((b-a+E)/rackWidth), 0);
          lanes.set(key, {left:l, right:h, mid:cuts, seg, rank, shift:l + L - h});
          return;
        }
        const lo = Math.max(from + rackWidth + p.cw / 2, end - remaining * p.maxrun - (remaining - .5) * p.cw);
        const hi = Math.min(from + p.maxrun + p.cw / 2, end - remaining * rackWidth - (remaining - .5) * p.cw);
        const target = from + (end - from - remaining * p.cw) / (remaining + 1) + p.cw / 2;
        for (const center of traverseOptions(spans, p.cw, lo, hi, target, 5)) {
          place([...cuts, center], center + p.cw / 2);
        }
      }
      place([], start);
    }
  }
  return counts.flatMap(n => [...lanes.values()].filter(lane => lane.mid.length === n)
    .sort((a,b) => b.rank-a.rank || a.shift-b.shift));
}

function adaptiveRows(D, depth, obstacles) {
  const spans = clearSpans(D, obstacles, 'v', 've');
  const podDepth = 2 * depth + p.hot;
  const edge = Math.max(p.edge, p.cold);
  const maxStart = D - edge - podDepth;
  if (maxStart < edge - E) return [];

  const position = [edge, maxStart];
  for (let v = edge; v <= maxStart; v += .2) position.push(v);
  for (const [a,b] of spans) {
    for (const offset of [depth, depth + p.hot, podDepth + p.cold, -p.cold, -edge, podDepth + edge]) {
      position.push(a-offset, b-offset);
    }
  }
  const starts = uniq(position).filter(v => v >= edge-E && v <= maxStart+E &&
    clearStrip(spans, v+depth, v+depth+p.hot, p.hot));
  const rows = new Map();
  const add = ss => {
    const first = clearStrip(spans, 0, ss[0], edge);
    const last = clearStrip(spans, ss.at(-1)+podDepth, D, edge);
    if (!first || !last) return;
    const aisles = [{...first, kind:'cold'}];
    const gaps = [];
    for (const [i, v] of ss.entries()) {
      aisles.push({v:v+depth+p.hot/2, width:p.hot, kind:'hot'});
      if (i === ss.length-1) break;
      const strip = clearStrip(spans, v+podDepth, ss[i+1], p.cold);
      if (!strip) return;
      gaps.push(ss[i+1]-v-podDepth);
      aisles.push({...strip, kind:'cold'});
    }
    aisles.push({...last, kind:'cold'});
    const pat = ss.map(v => {
      const firstRow = obstacles.some(o => over(v,v+depth,o.v,o.ve));
      const secondRow = obstacles.some(o => over(v+depth+p.hot,v+podDepth,o.v,o.ve));
      return (firstRow ? 'A' : '') + (secondRow ? 'B' : '') || '–';
    });
    const spread = gaps.length ? Math.max(...gaps)-Math.min(...gaps) : 0;
    const asym = Math.abs(ss[0] - (D-ss.at(-1)-podDepth));
    rows.set(ss.map(v => v.toFixed(5)).join(','), {ss, aisles, gaps, pat, spread, asym});
  };

  for (const start of starts) add([start]);
  const maximum = Math.floor((D-2*edge+p.cold+E)/(podDepth+p.cold));
  if (p.flex) {
    const chains = [];
    for (const [i, v] of starts.entries()) {
      const best = new Map();
      if (clearStrip(spans, 0, v, edge)) best.set(1, [{ss:[v], score:0}]);
      for (let j=0; j<i; j++) {
        const gap = v-starts[j]-podDepth;
        if (gap < p.cold-E || !clearStrip(spans, starts[j]+podDepth, v, p.cold)) continue;
        for (const [size, options] of chains[j]) {
          const current = best.get(size+1) || [];
          for (const option of options) {
            const score = option.score + (gap-p.cold)**2;
            if (current.length < 2 || score < current.at(-1).score) {
              current.push({ss:[...option.ss, v], score});
              current.sort((a,b) => a.score-b.score);
              current.length = Math.min(current.length, 2);
            }
          }
          best.set(size+1, current);
        }
      }
      chains.push(best);
      if (clearStrip(spans, v+podDepth, D, edge)) {
        for (const options of best.values()) for (const option of options) add(option.ss);
      }
    }
  }

  // Regular pitch is also available when variable cold aisle spacing is disabled.
  for (let n=2; n<=maximum; n++) {
    const maxGap = (D-2*edge-n*podDepth)/(n-1);
    const gaps = uniq([p.cold, maxGap, ...Array.from(
      {length:Math.max(0, Math.floor((maxGap-p.cold+E)/.2))}, (_,i) => p.cold+i*.2
    )]);
    for (const gap of gaps) {
      for (const start of starts) {
        if (start+(n-1)*(podDepth+gap) > maxStart+E) break;
        const ss = Array.from({length:n}, (_,i) => start+i*(podDepth+gap));
        if (ss.every(v => clearStrip(spans, v+depth, v+depth+p.hot, p.hot))) add(ss);
      }
    }
  }

  const groups = new Map();
  for (const row of [...rows.values()].sort((a,b) => a.spread-b.spread || a.asym-b.asym)) {
    const options = groups.get(row.ss.length) || [];
    const fingerprint = row.pat.join(',')+':'+Math.round(row.ss[0]*2);
    if (options.length < 20 && !options.some(entry => entry.fingerprint === fingerprint)) {
      options.push({...row, fingerprint});
      groups.set(row.ss.length, options);
    }
  }
  return [...groups.values()].flat();
}

function adaptiveEgress(plan, obstacles, doors, issues) {
  const {L,D,sw,left,right,aisles,mid} = plan;
  const world = (u,v) => sw ? [p.x0+v,p.y0+u] : [p.x0+u,p.y0+v];
  const {nodes,edges,exits,link,id} = aisleGraph();
  const cross = [left,...mid,right].map((u,i) =>
    ({u,width:i===0 || i===mid.length+1 ? p.edge : p.cw, stops:aisles.map(a => a.v)}));
  const long = aisles.map(a => ({...a, stops:cross.map(c => c.u)}));
  const connected = [];
  const doorPoints = doors.map(d => {
    const [x,y] = doorPt(d);
    return sw ? {u:y-p.y0,v:x-p.x0,s:{L:'T',R:'B',T:'L',B:'R'}[d.s],w:d.w} :
      {u:x-p.x0,v:y-p.y0,s:d.s,w:d.w};
  });
  const clear = (u,ue,v,ve) => !obstacles.some(o => over(u,ue,o.u,o.ue) && over(v,ve,o.v,o.ve));
  for (const door of doorPoints) {
    const approach = Math.min(door.w,p.edge)/2;
    const side = door.s==='L' || door.s==='R';
    if (side) {
      const c = door.s==='L' ? cross[0] : cross.at(-1);
      const v = clamp(door.v, aisles[0].v, aisles.at(-1).v);
      if (!clear(Math.min(door.u,c.u),Math.max(door.u,c.u),door.v-approach,door.v+approach)) continue;
      c.stops.push(v,door.v);
      link(door.u,door.v,c.u,door.v,0,'door');
    } else {
      const a = door.s==='T' ? long[0] : long.at(-1);
      if (!clear(door.u-approach,door.u+approach,Math.min(a.v,door.v),Math.max(a.v,door.v))) continue;
      const u = clamp(door.u,left,right);
      if (Math.abs(door.u-u)>E && !clear(Math.min(door.u,u),Math.max(door.u,u),a.v-a.width/2,a.v+a.width/2)) continue;
      a.stops.push(u,door.u);
      link(door.u,door.v,door.u,a.v,0,'door');
    }
    exits.push(id(door.u,door.v));
    connected.push(door);
  }
  for (const c of cross) {
    const stops = uniq(c.stops);
    for (let i=1; i<stops.length; i++) link(c.u,stops[i-1],c.u,stops[i],c.width,'cross');
  }
  for (const a of long) {
    const stops = uniq(a.stops);
    for (let i=1; i<stops.length; i++) link(stops[i-1],a.v,stops[i],a.v,a.width,'aisle');
  }
  return {...assessEgress({nodes,edges,exits,world,L,D,DD:doorPoints,issues}), connected:connected.length};
}

function* adaptiveFamily(sw, f, columns, doors, issues) {
  const L = sw ? H() : W();
  const D = sw ? W() : H();
  const width = p.net ? Math.min(p.gw,p.nw) : p.gw;
  const depth = Math.max(p.gd,p.net?p.nd:0);
  const world = (u,v,w,d) => sw ? {x:p.x0+v,y:p.y0+u,w:d,d:w} : {x:p.x0+u,y:p.y0+v,w,d};
  const obstacles = columns.map(column => {
    const u = (sw ? column.y-p.y0 : column.x-p.x0)-p.clear;
    const v = (sw ? column.x-p.x0 : column.y-p.y0)-p.clear;
    return {u,v,ue:u+(sw?column.d:column.w)+2*p.clear,ve:v+(sw?column.w:column.d)+2*p.clear};
  });
  const lanes = adaptiveLanes(L,obstacles,width);
  const pack = rackPacker(depth,obstacles,world);
  f.lanes = lanes.length;
  f.stage = 'cross';
  const cache = new Map();
  for (const lane of prioritiseLanes(lanes)) {
    const active = obstacles.filter(o => over(lane.left,lane.right,o.u,o.ue));
    const key = [...new Set(active.map(o => o.v.toFixed(6)+','+o.ve.toFixed(6)))].sort().join(';');
    if (!cache.has(key)) cache.set(key,adaptiveRows(D,depth,active));
    const rows = cache.get(key);
    if (rows.length && f.stage !== 'egress') f.stage = 'group';
    else if (f.stage==='cross') f.stage='module';
    const batch = [];
    for (const row of rows) {
      const layout = {...row,...lane,sw,L,D,adaptive:true};
      const fit=pack(layout);
      if (fit.groups) batch.push({...layout,...fit});
    }
    if (batch.length) f.stage='egress';
    yield* visitBatch(batch,f,plan=>adaptiveEgress(plan,obstacles,doors,issues),geometry);
  }
  function geometry(plan,eg) {
    const A = plan.aisles.map(a => ({
      ...world(plan.left,a.v-a.width/2,plan.right-plan.left,a.width),k:a.kind
    }));
    const v0 = plan.aisles[0].v-plan.aisles[0].width/2;
    const v1 = plan.aisles.at(-1).v+plan.aisles.at(-1).width/2;
    for (const u of [plan.left,...plan.mid,plan.right]) {
      const w = u===plan.left || u===plan.right ? p.edge : p.cw;
      A.push({...world(u-w/2,v0,w,v1-v0),k:'cross'});
    }
    const HAC = plan.aisles.filter(a => a.kind==='hot').flatMap(a =>
      plan.seg.flatMap(([l,h]) => [world(l,a.v,0,0),world(h,a.v,0,0)]));
    return {...plan,...pack(plan,true),A,HAC,eg};
  }
}
