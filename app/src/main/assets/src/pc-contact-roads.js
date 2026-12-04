// Contacts operate in one RNOD/local8.8 frame (4387a0 / 439390). Expanded
// browser variants can give that same RNOD different header indices/centres.
import {mapResidentRoad} from './pc-resident-roads.js?v=0.64';

// Pure chart translation, including403d60's already captured pre-impact
// rider. Velocities/height are not positions and must not be shifted.
export function rebaseContactBody(body,dz,dx){
  body.progress+=dz;body.lateral+=dx;
  if(Number.isInteger(body.previousProgress))body.previousProgress+=dz;
  if(Number.isInteger(body.previousLateral))body.previousLateral+=dx;
  if(body.fallLaunch)body.fallLaunch={...body.fallLaunch,
    riderSnapshot:{...body.fallLaunch.riderSnapshot,
      progress:body.fallLaunch.riderSnapshot.progress+dz,lateral:body.fallLaunch.riderSnapshot.lateral+dx}};
  return body;
}
export function contactRoadView(body,route){
  if(!body.roadRoute||!route||body.roadRoute===route)return {body,commit(){}};
  const mapped=mapResidentRoad(body.roadRoute,route,body.progress);
  if(!mapped)return null; // Private RNODs on separate roads do not collide.
  const dz=mapped.progress-body.progress,dx=mapped.lateralDelta;
  const view=rebaseContactBody({...body,roadRoute:route},dz,dx);
  view.routeMask=route.collisionMasks?.[mapped.progress>>8]??body.routeMask;
  return {body:view,commit(){
    const {roadRoute,routeMask,...values}=view;
    Object.assign(body,values,{progress:view.progress-dz,lateral:view.lateral-dx});
    if(Number.isInteger(view.previousProgress))body.previousProgress=view.previousProgress-dz;
    if(Number.isInteger(view.previousLateral))body.previousLateral=view.previousLateral-dx;
    if(view.fallLaunch)body.fallLaunch={...view.fallLaunch,riderSnapshot:{...view.fallLaunch.riderSnapshot,
      progress:view.fallLaunch.riderSnapshot.progress-dz,lateral:view.fallLaunch.riderSnapshot.lateral-dx}};
  }};
}
