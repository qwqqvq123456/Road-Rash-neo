// Stations are 4.8768 m apart. Half widths are in native lateral units.
// The itinerary combines street types. Its Shibuya and tower junctions
// have their own junction artwork with a fixed 500-unit approach.
// Reference sections: MLIT R3 Tokyo census 13604370010 (Akihabara, six lanes);
// Taito Asakusa baseline survey p. 3-68 (Kokusai six, Kaminarimon four, Namiki two).
const streets=[
  // Start of taper, lanes per direction, half width.
  [0,2,500], [160,2,420], [188,1,220], [246,1,210], [363,2,500],
  [445,2,400], [553,1,210], [611,2,395], [705,3,540],
  [854,2,395], [927,3,540], [1034,2,420], [1153,1,210],
  [1235,2,420], [1548,1,210],
];
const taper=18;
const sections=[];
function sectionAt(station){
  const index=Math.max(0,Math.min(streets.at(-1)[0]+taper,station));
  if(sections[index])return sections[index];
  let i=streets.length-1;
  while(streets[i][0]>index)i--;
  const [start,lanes,width]=streets[i];
  const [,oldLanes,oldWidth]=streets[Math.max(0,i-1)];
  const part=Math.min(1,(index-start)/taper),t=part*part*(3-2*part);
  const halfWidth=Math.round(oldWidth+(width-oldWidth)*t);
  const pitch=oldWidth/oldLanes+(width/lanes-oldWidth/oldLanes)*t;
  const laneWidth=oldLanes===lanes?halfWidth/lanes:Math.max(pitch,halfWidth/Math.max(oldLanes,lanes));
  // A merging outer lane stops accepting traffic before it loses car clearance.
  const openLanes=Math.max(1,Math.floor(halfWidth/laneWidth+.015));
  return sections[index]={halfWidth,laneWidth,openLanes};
}
export function edoRoadSection(station){return sectionAt(Math.floor(station));}
export function edoRoadHalfWidth(station){
  const index=Math.floor(station),part=station-index,a=sectionAt(index).halfWidth;
  return part?a+(sectionAt(index+1).halfWidth-a)*part:a;
}
export function edoSidewalkOuter(station,side=1){
  const t=Math.max(0,Math.min(1,(station-1548)/taper));
  const margin=360-270*t*t*(3-2*t);
  if(station<1548){
    // A two-lane local bridge crosses the narrow open Shibuya channel. The
    // approach also tapers the footways so both banks are visible from a bike.
    const t=Math.max(0,Math.min(1,(station-188)/18,(236-station)/14));
    const k=Math.max(0,Math.min(1,(station-720)/15,(763-station)/13));
    return 780-435*t*t*(3-2*t)-132*k*k*(3-2*k);
  }
  const edge=edoRoadHalfWidth(station)+margin;
  const forecourt=side<0?Math.max(0,Math.min(1,(station-1884)/3,(1914-station)/3)):0;
  return edge+(880-edge)*forecourt;
}
export function edoTrafficTarget(station,lane){
  const i=Math.floor(station),a=sectionAt(i).laneWidth;
  const pitch=a+(sectionAt(i+1).laneWidth-a)*(station-i);
  // Keep the original traffic controller's lane IDs. Forward lane zero
  // maps to the Japanese left side, opposing lane -1 to the right side.
  return Math.round(-(lane+.5)*pitch*256);
}
export function edoGridOffset(station,column){
  return Math.round((column%4-1.5)*.5*edoRoadHalfWidth(station)*256);
}
export function edoLaneSegments(station,finish){
  const a=sectionAt(station),b=sectionAt(station+1);
  const count=Math.ceil(Math.max(a.halfWidth/a.laneWidth,b.halfWidth/b.laneWidth)-1e-6);
  const boundary=(section,i)=>Math.sign(i)*Math.min(Math.abs(i)*section.laneWidth,section.halfWidth);
  const segments=[];
  for(let i=-count;i<count;i++){
    const currentLeft=boundary(a,i),currentRight=boundary(a,i+1);
    const previousLeft=boundary(b,i),previousRight=boundary(b,i+1);
    if(currentLeft===currentRight&&previousLeft===previousRight)continue;
    const celId=finish?10:i===0?3:i===-count?1:2;
    segments.push({celId,currentLeft,currentRight,previousLeft,previousRight,
      expandLeftPixels:0,expandRightPixels:0});
  }
  return segments;
}
