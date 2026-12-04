import {loopElevationSurvey as survey} from './nyc-loop-elevations-data.js?v=1.47';
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};

// Race distance in metres: summit, approach length, descent length, rise,
// and whether the crest breaks sharply enough to unload the suspension.
const hills=[
  [620,220,180,16,false], [1560,150,130,15,true],
  [2910,250,190,19,false], [4770,210,170,16,false],
  [5520,240,170,19,false], [5890,160,140,19,true],
  [6250,205,175,21,false], [6650,165,145,19,true], [7040,210,170,17,false],
  [8040,250,210,22,false], [8760,170,135,16,true],
  [12640,220,185,20,false], [13720,155,140,17,true], [14910,215,190,19,false],
  [18850,235,170,19,false], [20730,170,155,18,true], [22270,215,200,20,false],
];

function addRaceHills(data){
  const {loopHeights,metresPerSample,loop}=data;
  loop.hillRanges=[];
  for(const [distance,approach,descent,rise,sharp] of hills){
    const summit=loop.start+Math.round(distance/metresPerSample);
    const first=summit-Math.floor(approach/metresPerSample);
    const last=summit+Math.floor(descent/metresPerSample);
    loop.hillRanges.push([first,last]);
    const profile=i=>{
      const t=i<=summit?(i-first)/(summit-first):(last-i)/(last-summit);
      return rise*(sharp?t-Math.sin(Math.PI*t)/Math.PI:ease(t));
    };
    for(let i=first;i<=last;i++){
      // Round the break over adjoining road segments. At low speed the wheel
      // stays planted, while momentum carries a fast bike over the downslope.
      loopHeights[i]+=sharp&&i===summit
        ?(profile(i-1)+6*profile(i)+profile(i+1))/8:profile(i);
    }
  }
  loop.practice['broadway-hills']=loop.start+Math.round(5400/metresPerSample);
}

export function installLoopElevations(data){
  if(!data.loop)return data;
  if(survey.sampleCount!==data.route.length)throw Error('长岛市环线高程测点与路线版本不符');
  const ranges=[[data.bridges[0].lastSample+8,data.bridges[1].firstSample-16],
    [data.loop.returnStart+20,data.loop.park-28]];
  for(const [first,last] of ranges)for(let i=first;i<=last;i++){
    const j=Math.floor(i/survey.stride),t=i/survey.stride-j;
    const measured=survey.metres[j]+(survey.metres[j+1]-survey.metres[j])*t;
    // Blend into the existing surveyed bridge deck and the closing park leg.
    // The two carriageways, finish and existing station IDs remain shared.
    const mix=ease(Math.min((i-first)/55,(last-i)/55));
    data.loopHeights[i]+=(measured-data.loopHeights[i])*mix;
  }
  // The old synthetic Flatbush join contained a ten-percent final ramp.
  // Spread that height change across the approach, keeping deck endpoints.
  const first=data.bridges[0].lastSample,last=data.bridges[1].firstSample;
  const limit=data.metresPerSample*.06;
  for(const direction of [1,-1]){
    const indices=Array.from({length:last-first-1},(_,i)=>direction>0?first+i+1:last-i-1);
    for(const i of indices){
      const neighbor=data.loopHeights[i-direction];
      data.loopHeights[i]=Math.max(neighbor-limit,Math.min(neighbor+limit,data.loopHeights[i]));
    }
  }
  data.elevationSurvey={source:survey.source,points:survey.surveyPoints,ranges};
  addRaceHills(data);
  return data;
}
