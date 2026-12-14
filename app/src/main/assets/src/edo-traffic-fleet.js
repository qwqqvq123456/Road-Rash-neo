import {createCombatRandom} from './pc-combat.js?v=city-feedback28';
import {edoRoadSection} from './edo-road-profile.js?v=city-feedback28';

// Every ID is a full turntable. Japanese commuters, commercial vehicles
// and the occasional import share both sides of the road.
const fleet={
  compact:['uptown-fit','metro-hatch','soho-mini','canal-compact','prius','essex-electric'],
  saloon:['camry-pearl','civic-silver','corolla-champagne','accord','city-taupe','es',
    'model3','executive-graphite','executive-white','s-class-black','union-liftback','orchard-fastback'],
  estate:['outback-navy','golf-estate','riverside-estate','lexington-wagon','outback'],
  crossover:['forest-white','crv','bowery-crossover','tiguan-navy','highlander-black','q7-navy','wrangler'],
  van:['microvan-blue','odyssey-graphite','flatbush-minivan','greenpoint-panel','midtown-shuttle','sprinter-panel'],
  delivery:['flatbed-white','chelsea-delivery','transit'],
  sports:['roadster-blue','m4-grey','gt3-red','bleecker-coupe','garnet-evo','aventador-grey','aventador-orange'],
  taxi:['edo-jpn-taxi'],
  bus:['edo-city-bus'],
};
const mix=[
  'compact','van','saloon','crossover','estate','delivery','saloon',
  'taxi','van','saloon','sports','compact','crossover','estate',
  'bus','saloon','delivery','van','compact','estate','saloon','crossover',
];
export const edoFleetDefaults=Object.values(fleet).map(group=>group[0]);
const fallbackById=new Map(Object.values(fleet).flatMap(group=>group.map(id=>[id,group[0]])));
export function edoFallbackVehicle(id){return fallbackById.get(id)??fleet.saloon[0];}

export function createEdoTrafficFleet(seed){
  const random=createCombatRandom(seed);
  // Separate oncoming and following rotations so faster oncoming turnover
  // cannot consume all the vans or taxis that the player might overtake.
  const streams=Array.from({length:3},()=>({cursor:random()%mix.length,decks:{}}));
  const recent=[];
  return (direction,station)=>{
    const stream=streams[direction%2?2:direction/2];
    let group=mix[stream.cursor++%mix.length];
    if(group==='bus'&&(direction%2||station>=1548||edoRoadSection(station).openLanes<2||recent.includes('edo-city-bus')))group='van';
    if(group==='taxi'&&recent.includes('edo-jpn-taxi'))group='compact';
    let deck=stream.decks[group];
    if(!deck?.length){
      deck=stream.decks[group]=[...fleet[group]];
      for(let i=deck.length-1;i>0;i--){
        const j=random()%(i+1);
        [deck[i],deck[j]]=[deck[j],deck[i]];
      }
    }
    // Both directions can spawn in the same frame. Prefer a different
    // visible body even when the two independently shuffled decks overlap.
    const index=deck.findIndex(id=>!recent.includes(id));
    const id=deck.splice(index<0?0:index,1)[0];
    recent.push(id);
    if(recent.length>8)recent.shift();
    return id;
  };
}
