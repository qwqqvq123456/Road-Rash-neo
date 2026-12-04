// Positions use the same road coordinates and foot anchors as the rider.
import {lampSite} from './nyc-lighting.js?v=1.07';
import {nycBridgeAt} from './nyc-bridges.js?v=1.49';

export function avenueScenery(data,original,kit){
  const props=kit.props, route=data.routeSet.variants[0], result=[...original];
  const treeNames=['plane-tree','honeylocust','zelkova'];
  const fork=data.timesSquareFork;
  const place=(name,s,lateral,mirror=false)=>{
    result.push({...props[name],id:name+'-'+s,progress:Math.round(s*256),lateral:lateral*256,
      mirror,height:20*256,roadRoute:route,kind:'authored-street-object'});
  };
  const nearIntersection=(s,radius)=>data.nativeTimesIntersections.some(j=>Math.abs(j.progress/256-s)<radius);
  for(let s=58,i=0;s<data.finishSample-10;s+=9,i++){
    if(nycBridgeAt(data,s)||nearIntersection(s,2.3)||route.surface[s*6+4]&32)continue;
    const gap=fork.gapBySample[s]??0;
    const side=i%2?1:-1;
    const park=s<(data.parkApproach?.legs[1].end??0);
    result.push(lampSite(data,s,side,park&&side<0));
    if(i%3===1&&!gap&&(s<data.timesSquarePaving.first-18||s>data.timesSquarePaving.last)){
      const x=-side*699;
      result.push({id:'tree-guard-'+s,kind:'plaza-fixture',fixture:'grating',
        progress:(s+2)*256,lateral:x*256,height:route.sideHeights[(s+2)*2+(x>0?1:0)]*256,roadRoute:route});
      place(treeNames[(i+1)%3],s+2,x);
    }
  }
  // Street musicians and small groups stand along the outer edge. The
  // surveyed tables and planter positions share one furniture layout.
  const paving=data.timesSquarePaving;
  for(let s=paving.first+6,i=0;s<paving.last;s+=8.7,i++){
    if(nearIntersection(s,1.7))continue;
    const name=['visitors','sax-player','cafe-pair'][i%3];
    place(name,s,(s>fork.startSample?-1:1)*(510+(i%3)*70),i%3===1);
  }
  // A second planting cluster by the exit to the Theatre District.
  place('shrub-planter',paving.last-2.9,-510);
  return result;
}
