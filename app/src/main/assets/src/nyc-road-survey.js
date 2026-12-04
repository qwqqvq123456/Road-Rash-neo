// OSM carriageway axes and NYC roadbed spot heights. Native lateral coordinates
// remain local to each roadway for bike contact, traffic and detached riders.
const ease = x => { x = Math.min(1, Math.max(0, x)); return x*x*(3-2*x); };
export function installRoadSurvey(data, survey) {
  if (survey.sampleCount !== data.route.length) throw Error('长岛市道路测点与赛道版本不符');
  const {start,points} = survey.approach;
  const [sx,sy] = data.parkApproach.scale;
  points.forEach(([x,y],i) => {
    data.route[start+i]=[x,y];
    data.gps[start+i]=[data.origin[0]+y/sy,data.origin[1]+x/sx];
  });
  const angle = i => {
    const a=data.route[i-2],b=data.route[i+2];
    return Math.atan2(b[0]-a[0],b[1]-a[1]);
  };
  for (let i=start-4;i<start+points.length+4;i++) {
    data.headings[i]=angle(i);
    const turn=angle(i+3)-angle(i-3);
    for (const route of data.routeSet.variants)
      route.pairs[i*2]=Math.round(Math.atan2(Math.sin(turn),Math.cos(turn))*256/6);
  }
  data.surveyHeights=survey.metres;
  for (const bridge of data.bridges) {
    bridge.axes=survey.axes[bridge.id];
    bridge.upperRise=bridge.id==='manhattan'?survey.upperRiseMetres:0;
    bridge.lateralUnits=256/data.metresPerSample;
  }
}

// Linear between sampled road cross-sections: the projected side axes, the
// upper-deck rise and the vanishing point all agree during approach and exit.
export function bridgeFrame(bridge,sample) {
  if(!bridge?.axes)return null;
  const t=sample-bridge.firstSample, end=bridge.axes.length-1;
  if(t<=-10 || t>=end+10)return null;
  const station=Math.max(0,Math.min(end,t));
  const i=Math.floor(station),f=station-i,a=bridge.axes[i],b=bridge.axes[Math.min(i+1,end)];
  const axis=j=>(a[j]+(b[j]-a[j])*f)*bridge.lateralUnits;
  const mix=ease(Math.min((t+10)/18,(end+10-t)/18));
  const rise=bridge.upperRise*40*ease(Math.min(t/35,(end-t)/34));
  const multi=bridge.id==='manhattan';
  // At Manhattan's fork both centre lines meet. The ramp narrows to a single
  // lane before opening onto the two-lane north upper roadway.
  const separation=axis(1)-axis(0);
  const leftWidth=bridge.lateralUnits*3.45*(multi?3:2);
  const rightWidth=bridge.lateralUnits*3.45*(multi?2:3);
  const space=Math.max(0,separation);
  const fit=Math.min(1,space/((leftWidth+rightWidth)/2+14));
  const centre=(axis(0)+axis(1))/2;
  const halfGap=Math.max(space*.5,(leftWidth+rightWidth)*.125);
  return {mix,rise,multi,left:centre-halfGap,right:centre+halfGap,
    leftScale:leftWidth*Math.max(.48,fit)/1050,rightScale:rightWidth*Math.max(.48,fit)/1050,
    opposite:multi?axis(2):0};
}
export function bridgeWorldX(frame,x) {
  if(!frame)return x;
  // Beyond the outer rail, preserve the scale of the river and shore.
  const outerLeft=frame.multi?-2600:-1700;
  if(x<outerLeft)return bridgeWorldX(frame,outerLeft)+x-outerLeft;
  if(x>1700)return bridgeWorldX(frame,1700)+x-1700;
  let world;
  if(frame.multi && x< -1360) {
    const south=frame.opposite+(x+2000)*frame.rightScale;
    const edge=frame.left+(-1360+675)*frame.leftScale;
    world=x<=-1500?south:edge+(south-edge)*(-1360-x)/140;
  } else if(x<=-150)world=frame.left+(x+675)*frame.leftScale;
  else if(x>=150)world=frame.right+(x-675)*frame.rightScale;
  else {
    const a=frame.left+525*frame.leftScale,b=frame.right-525*frame.rightScale;
    world=a+(b-a)*(x+150)/300;
  }
  return x+(world-x)*frame.mix;
}
// Exact inverse of the piecewise carriageway projector. Physical steelwork
// must not be authored in the widened game lane coordinates.
export function bridgeLateralFromWorld(frame,target){
  if(!frame)return target;
  const knots=[-5000,-2600,-1700,-1500,-1360,-150,150,1700,5000];
  for(let i=1;i<knots.length;i++){
    const a=knots[i-1],b=knots[i],u=bridgeWorldX(frame,a),v=bridgeWorldX(frame,b);
    if(target>=u&&target<=v){
      // The opposite-carriageway blend multiplies two linear terms here.
      if(frame.multi&&a===-1500&&b===-1360){
        let lo=a,hi=b;for(let j=0;j<36;j++){const m=(lo+hi)/2;if(bridgeWorldX(frame,m)<target)lo=m;else hi=m;}
        return (lo+hi)/2;
      }
      return a+(b-a)*(target-u)/(v-u);
    }
  }
  return target<bridgeWorldX(frame,knots[0])?knots[0]+target-bridgeWorldX(frame,knots[0]):
    knots.at(-1)+target-bridgeWorldX(frame,knots.at(-1));
}
export function bridgeDeckY(frame,x) {
  if(!frame?.rise)return 0;
  if(x< -1200)return frame.rise*ease((-1200-x)/300)*ease((x+2850)/300);
  if(x>1600)return frame.rise*ease((1900-x)/300);
  return frame.rise*ease((x+150)/300);
}
