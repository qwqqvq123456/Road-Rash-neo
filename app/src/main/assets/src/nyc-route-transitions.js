// Round the event's mapped street corners without changing station IDs. Physics,
// camera, traffic and the exported mini-game map all consume this same centreline.
const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const heading=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]);
const direction=(a,b)=>{const d=distance(a,b)||1;return [(b[0]-a[0])/d,(b[1]-a[1])/d];};

export function roundNYCCorners(data){
  if(!data.loop||data.cornerTransitions)return data;
  const original=data.route.map(p=>p.slice()),last=original.length-1;
  const candidates=[];
  for(let i=data.loop.start+22;i<data.loop.finish-22;i++){
    if(data.bridges.some(b=>i>b.firstSample-6&&i<b.lastSample+6))continue;
    const angle=wrap(heading(original[i],original[i+1])-heading(original[i-1],original[i]));
    if(Math.abs(angle)<12*Math.PI/180)continue;
    const previous=candidates.at(-1);
    if(previous&&i-previous.last<8){previous.last=i;previous.weight+=Math.abs(angle);previous.sum+=i*Math.abs(angle);}
    else candidates.push({first:i,last:i,weight:Math.abs(angle),sum:i*Math.abs(angle)});
  }
  const transitions=candidates.map(c=>({...c,centre:Math.round(c.sum/c.weight)}));
  const changed=new Set();
  for(const [n,c] of transitions.entries()){
    const previous=transitions[n-1],next=transitions[n+1];
    // Inside the surveyed return blocks a 100 m fillet ran through corner shops.
    const entry=data.loop.squareCrossings[0],exit=data.loop.squareCrossings.at(-1);
    const mapped=c.centre>=entry-30;
    const reach=c.centre>=exit-4?5:mapped?15:22;
    const first=Math.max(c.first-reach,previous?Math.floor((previous.last+c.first)/2)+1:0);
    const end=Math.min(c.last+reach,next?Math.floor((c.last+next.first)/2)-1:last);
    if(end-first<8)continue;
    const a=original[first],b=original[end];
    const u=direction(original[Math.max(0,first-2)],a),v=direction(b,original[Math.min(last,end+2)]);
    let length=0;for(let i=first;i<end;i++)length+=distance(original[i],original[i+1]);
    const handle=Math.min(length*.29,distance(a,b)*.45);
    const p=[a,[a[0]+u[0]*handle,a[1]+u[1]*handle],[b[0]-v[0]*handle,b[1]-v[1]*handle],b];
    // Uniform map-space spacing keeps the camera's velocity steady on the arc.
    const dense=Array.from({length:161},(_,j)=>{
      const t=j/160,s=1-t;
      return [0,1].map(k=>s*s*s*p[0][k]+3*s*s*t*p[1][k]+3*s*t*t*p[2][k]+t*t*t*p[3][k]);
    });
    const lengths=[0];for(let i=1;i<dense.length;i++)lengths.push(lengths.at(-1)+distance(dense[i-1],dense[i]));
    let cursor=1;
    for(let i=first+1;i<end;i++){
      const t=(i-first)/(end-first),arc=lengths.at(-1);
      // Match the approach and departure spacing at both tangencies.
      const at=mapped?length*t+(arc-length)*t*t*(3-2*t):arc*t;
      while(cursor<lengths.length-1&&lengths[cursor]<at)cursor++;
      const f=(at-lengths[cursor-1])/(lengths[cursor]-lengths[cursor-1]||1);
      data.route[i]=dense[cursor-1].map((x,k)=>x+(dense[cursor][k]-x)*f);
    }
    for(let i=Math.max(1,first-5);i<=Math.min(last-1,end+5);i++)changed.add(i);
    c.first=first;c.last=end;c.radiusMetres=handle/.55228475;c.originalTurnDegrees=c.weight*180/Math.PI;
  }
  const point=i=>data.route[Math.max(0,Math.min(last,i))];
  const [sx,sz]=data.parkApproach.scale;
  for(const i of changed){
    data.headings[i]=heading(point(i-2),point(i+2));
    data.gps[i]=[data.origin[0]+point(i)[1]/sz,data.origin[1]+point(i)[0]/sx];
  }
  for(const i of changed){
    const curve=wrap(data.headings[Math.min(last,i+1)]-data.headings[i]);
    for(const route of data.routeSet.variants)route.pairs[i*2]=Math.max(-92,Math.min(92,Math.round(Math.tan(curve)*256)));
  }
  data.cornerTransitions=transitions.map(({first,last,centre,radiusMetres,originalTurnDegrees})=>
    ({first,last,centre,radiusMetres,originalTurnDegrees}));
  Object.assign(data.loop.practice,{'park-south':350,'cadman-turn':2377,'court-turn':2540,'borough-hall':2566,
    'return-slope':data.loop.returnStart+740});
  return data;
}
