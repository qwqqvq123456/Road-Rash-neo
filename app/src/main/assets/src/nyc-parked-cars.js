import {nycBridgeAt} from './nyc-bridges.js?v=1.49';

const parkedLooks=['uptown-fit','city-taupe','forest-white','corolla-champagne','metro-hatch',
 'odyssey-graphite','outback-navy','camry-pearl','microvan-blue','civic-silver','golf-estate',
 'highlander-black','tiguan-navy','executive-white','s-class-black','q7-navy'];

export function createNYCParkedCars(data,models){
 const route=data.routeSet.variants[0],cars=[];
 for(let s=data.loop.start+18,n=0;s<data.loop.finish-20;s+=7,n++){
  if(n%5===4||nycBridgeAt(data,s)||data.bridges.some(b=>s>b.firstSample-45&&s<b.lastSample+45)||
    data.cornerTransitions?.some(c=>s>c.first-5&&s<c.last+5)||
    data.nativeTimesIntersections.some(j=>Math.abs(s-j.progress/256)<6)||
    (route.surface[s*6+4]&56)||s>data.timesSquarePaving.first-18&&s<data.timesSquareFork.endSample+18||
    s>data.loop.squareCrossings[0]-12&&s<data.loop.squareCrossings.at(-1)+15)continue;
  const side=s<data.parkApproach.legs[1].end?1:n%2?1:-1;
  const edge=side>0?route.surface[s*6+1]:route.surface[s*6];
  const column=Number(side>0);
  if([s-1,s,s+1].some(i=>route.surface[i*6+4]&56||
    side*(route.surface[i*6+2+column]-route.surface[i*6+column])<235))continue;
  // The parking strip uses the paved inner shoulder, outside active lanes.
  const lateral=(edge+side*98)*256,progress=s*256;
  cars.push({id:'nyc-parked-'+s,kind:'car',parked:true,model:models[0],
   appearanceId:parkedLooks[n%parkedLooks.length],roadRoute:route,progress,previousProgress:progress,
   lateral,previousLateral:lateral,rawSpeed:0,forwardSpeed:0,lateralSpeed:0,steerState:0,
   height:0,previousHeight:0,heading:side<0?0x800000:0,direction:side<0?2:0,routeMask:3,
   randomBytes:[n&255,0,0],contact:{type:16,halfWidth:0x4000,halfLength:115,
    halfHeight:0x2300,response:192,weight:20000}});
 }
 return cars;
}

export function nearbyParkedCars(cars,progress){
 return (cars??[]).filter(car=>car.progress>progress-3*256&&car.progress<progress+34*256);
}

// Each car occupies two adjacent road rows. Build once per race.
export function parkingBayRows(cars){
 const rows=new Map();
 for(const car of cars){
  const station=car.progress>>8,side=Number(car.lateral>0);
  rows.set(station-1,side);rows.set(station,side);
 }
 return rows;
}
