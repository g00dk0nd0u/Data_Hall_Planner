'use strict';
importScripts('./model.js?v=1.5.0','./packing.js?v=1.5.0','./adaptive.js?v=1.5.0','./search.js?v=1.5.0');
self.onmessage=({data})=>{
  p=data.parameters;
  runSearchTurns(createSearch(),msg=>self.postMessage(msg),()=>true,42);
};
