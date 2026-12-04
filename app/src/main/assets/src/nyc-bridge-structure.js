// Dimensions in the riding projection's bridge coordinates. The same geometry
// is used from the road, centre promenade, Dumbo and the riverbank.
const granite=[.97,.91,.81,1], coolStone=[.70,.72,.70,1], blue=[.48,.62,.66,1], navy=[.25,.36,.41,1], gold=[.74,.75,.67,1];
const tone=(c,k)=>c.map((v,i)=>i===3?v:Math.min(1,v*k));

export const brooklynSaddle=2500;

export function brooklynTower({quad,box,beam,station,detail,ground,openings,outer}){
  const front=station-408,back=station+408;
  const [[west,innerWest],[innerEast,east]]=openings;
  const piers=[[outer[0],west],[innerWest,innerEast],[east,outer[1]]];
  for(const [i,[left,right]] of piers.entries()){
    // The pier faces up to rider height stop at the measured clear openings.
    const footing=[left-(i===0?46:0),right+(i===2?46:0)];
    box(front-48,back+48,...footing,ground-158,108,coolStone,'stone');
    box(front-33,back+33,left,right,106,210,tone(granite,.89),'stone');
    box(front,back,left,right,205,2590,granite,'stone');
    for(const x of [left+20,right-43]){
      box(front-30,back+26,x,x+23,210,2540,tone(granite,.91),'stone');
    }
    for(const [y,depth,width] of [[212,25,0],[360,17,0],[2045,14,15],[2377,28,27],[2522,52,38]]){
      box(front-depth,back+depth,left-width,right+width,y,y+24,tone(granite,1.04),'stone');
    }
    box(front-63,back+63,left-50,right+50,2546,2600,granite,'stone');
    box(front-36,back+36,left-22,right+22,2600,2620,tone(granite,.92),'stone');
  }
  for(const [left,right] of openings){
    const width=right-left,middle=(left+right)/2,R=width*.82;
    const rise=x=>Math.sqrt(Math.max(0,R*R-(R-width/2+Math.abs(x-middle))**2));
    const arch=x=>1008+865*rise(x)/rise(middle);
    const steps=detail?32:20;
    for(let k=0;k<steps;k++){
      const a=left+width*k/steps,b=left+width*(k+1)/steps,ya=arch(a),yb=arch(b);
      const uv=[[a/520,0],[b/520,0],[b/520,(2580-yb)/475],[a/520,(2580-ya)/475]];
      for(const p of [front,back]){
        quad([[p,a,2580],[p,b,2580],[p,b,yb],[p,a,ya]],p===front?granite:coolStone,'stone',uv);
        const inset=p===front?-9:9,weight=1-(k%5)*.023;
        quad([[p+inset,a,ya+86],[p+inset,b,yb+86],[p+inset,b,yb],[p+inset,a,ya]],
          tone(granite,weight),'archStone');
        if(detail&&k%2===0)beam([p+inset,a,ya],[p+inset,a-12*Math.sign(a-middle),ya+86],2.6,[.42,.43,.40,1],null);
      }
      quad([[front,a,ya],[front,b,yb],[back,b,yb],[back,a,ya]],tone(coolStone,.68),'stone',
        [[a/520,0],[b/520,0],[b/520,2],[a/520,2]]);
    }
    for(const [y,depth] of [[2090,12],[2377,28],[2522,47],[2570,51]])
      box(front-depth,back+depth,left-8,right+8,y,y+26,granite,'stone');
  }
  const staff=(innerWest+innerEast)/2;
  beam([station,staff,2610],[station,staff,2960],6,[.64,.64,.59,1],null);
  for(let j=0;j<7;j++){
    const y=2940-j*17;
    quad([[station,staff+4,y],[station+37,staff+177,y-28],[station+37,staff+177,y-45],[station,staff+4,y-17]],
      j%2?[.88,.86,.80,1]:[.59,.13,.14,1]);
  }
  quad([[station-1,staff+4,2942],[station+18,staff+77,2930],[station+18,staff+77,2872],[station-1,staff+4,2882]],[.18,.23,.38,1]);
}

// Manhattan steelwork is authored in physical cross-section units (52.49/m),
// independently of the separate lane-contact coordinate systems.
function finial({box,quad},station,x,y){
  box(station-57,station+57,x-57,x+57,y,y+65,blue,'steel');
  box(station-66,station+66,x-66,x+66,y+64,y+83,gold,'steel');
  box(station-32,station+32,x-32,x+32,y+83,y+167,navy,'steel');
  const ring=(h,r)=>Array.from({length:20},(_,i)=>{
    const a=i*Math.PI/10;return [station+Math.sin(a)*r,x+Math.cos(a)*r,h];
  });
  for(let j=0;j<12;j++){
    const a=-Math.PI/2+j*Math.PI/12,b=a+Math.PI/12;
    const low=ring(y+225+58*Math.sin(a),Math.max(.1,58*Math.cos(a))),
      high=ring(y+225+58*Math.sin(b),Math.max(.1,58*Math.cos(b)));
    for(let i=0;i<20;i++)quad([high[i],high[(i+1)%20],low[(i+1)%20],low[i]],tone(blue,.72+.24*(i%5)/4),'steel');
  }
}
export const manhattanTowerProfile={columns:[-900,-340,340,900],flange:60,
  halfOpening:280,roadHalfOpening:280,crossheadHalfWidth:990,top:3500,finialTop:3823,
  upperArch:{spring:2360,rise:530,thickness:70},lowerArch:{spring:-780,rise:570,thickness:70}};
export function manhattanPointedArch(x,half,bottom,rise){
  const radius=half*1.64,offset=radius-half;
  return bottom+rise*Math.sqrt(Math.max(0,radius*radius-(offset+Math.min(half,Math.abs(x)))**2))/
    Math.sqrt(radius*radius-offset*offset);
}
export function manhattanTower(mesh){
  const {quad,box,beam,station,detail,ground}=mesh;
  const front=station-154,back=station+171,{top,columns,halfOpening,crossheadHalfWidth:cap}=manhattanTowerProfile;
  for(const x of columns){
    box(front-64,back+64,x-110,x+110,ground-100,ground+150,[.69,.67,.59,1],'stone');
    box(front,back,x-41,x+41,ground+130,top,blue,'steel');
    for(const p of [front,back]){
      box(p-21,p+21,x-60,x+60,ground+130,top,navy,'steel');
      if(detail)for(const dx of [-43,43])beam([p-23,x+dx,ground+150],[p-23,x+dx,top],5,gold,null);
    }
    for(const [h,w] of [[-190,68],[2980,69],[3260,71],[3480,78]])
      box(front-30,back+30,x-w,x+w,h,h+32,blue,'steel');
    if(detail)for(const p of [front-24,back+24])for(let h=500;h<3420;h+=280){
      box(p-2,p+2,x-52,x+52,h,h+7,navy,'steel');
      for(const dx of [-45,45])box(p-4,p+4,x+dx-2.5,x+dx+2.5,h-5,h+12,gold,'steel');
    }
    finial(mesh,station,x,3540);
  }
  for(const [a,b] of [[columns[0],columns[1]],[columns[2],columns[3]]]){
    for(const [start,end,step] of [[600,2980,340],[ground+180,-450,380]])
      for(let lo=start;lo+step<=end+1;lo+=step)for(const p of [front,back]){
        const hi=lo+step;
        box(p-19,p+19,a+45,b-45,lo,lo+27,blue,'steel');
        beam([p,a+58,lo+27],[p,b-58,hi],19,blue,'steel');
        beam([p,b-58,lo+27],[p,a+58,hi],20,navy,'steel');
      }
  }
  for(const p of [front,back]){
    for(const y of [2980,3260,3480])box(p-32,p+32,-cap,cap,y,y+39,y===3480?gold:blue,'steel');
    for(let x=-900;x<900;x+=180){
      beam([p,x,3019],[p,x+180,3260],16,blue);
      beam([p,x,3260],[p,x+180,3019],16,navy);
      box(p-13,p+13,x-6,x+6,3299,3479,navy,'steel');
    }
    for(const {spring,rise,thickness} of [manhattanTowerProfile.upperArch,manhattanTowerProfile.lowerArch]){
      const arch=x=>manhattanPointedArch(x,halfOpening,spring,rise),beamY=spring>0?2980:-140;
      for(let i=0;i<32;i++){
        const a=-halfOpening+2*halfOpening*i/32,b=-halfOpening+2*halfOpening*(i+1)/32,ya=arch(a),yb=arch(b);
        quad([[p,a,ya+thickness],[p,b,yb+thickness],[p,b,yb],[p,a,ya]],blue,'steel');
        beam([p,a,ya],[p,b,yb],9,navy);
        if(p===front)quad([[front,a,ya],[front,b,yb],[back,b,yb],[back,a,ya]],tone(navy,.82),'steel');
        // Spandrel posts connect the arch extrados to the cross girder.
        if(i%4===0&&beamY>ya+thickness+10)
          beam([p,a,ya+thickness],[p,a,beamY],12,navy);
      }
    }
  }
  // The lower portal's crown meets the floorbeam, never a free-standing arch.
  box(front-35,back+35,-cap,cap,-140,-91,blue,'steel');
  for(const p of [front-36,back+36])box(p-10,p+10,-cap,cap,3458,3475,gold,'steel');
}
