// These offsets follow the paved blocks and leave the Broadway event aisle,
// the surveyed Seventh Avenue carriageway and the crosswalks open.
export function plazaFurniture(data,props){
  const result=[],paving=data.timesSquarePaving,route=data.routeSet.variants[0];
  const add=(kind,s,x)=>{
    const p=Math.round(s*256),i=Math.floor(s),ground=route.surface.slice(6*i,6*i+2);
    const level=x>=ground[0]&&x<=ground[1]?0:route.sideHeights[2*i+(x>0?1:0)];
    const shape=props[kind];
    result.push({...shape,id:kind+'-'+p,kind:shape?'authored-street-object':'plaza-fixture',
      fixture:kind,contactShadow:!!shape,progress:p,lateral:x*256,height:level*256,roadRoute:route,
      depthPerMetre:256/data.metresPerSample});
  };
  for(const [i,table] of data.nativeTimesTables.entries())
    add(i%3===0?'bistro-open':'bistro-guests',table.progress/256,table.lateral);
  const layout=[
    [1.8,460,'grating'],[2.8,380,'potted-yew'],[4.2,410,'bistro-guests'],[5.9,400,'chair-cart'],
    [8.8,-405,'grating'],[10.8,530,'rail'],[11.8,434,'bistro-open'],[13.2,512,'potted-serviceberry'],
    [14.3,507,'rail'],[19.6,-394,'grating'],[22.8,530,'poster'],[23.8,410,'potted-grass'],
    [25.4,465,'bistro-guests'],[27.8,450,'rail'],[29.6,500,'chair-cart'],[30.3,400,'potted-yew'],
    [38.8,-480,'poster'],[40.9,-408,'grating'],[47.9,342,'potted-yew'],[60.2,430,'rail'],
    [61.3,565,'bistro-open'],[62.8,430,'rail'],[64.2,550,'potted-serviceberry'],[76.4,-465,'poster'],
    [78.3,-397,'grating'],[80.4,570,'chair-cart'],[82.7,655,'potted-grass'],
    [6.7,475,'waste-station'],[12.5,541,'utility-pedestal'],[24.7,563,'waste-station'],
    [42.6,-564,'waste-station'],[62.2,548,'utility-pedestal'],[71.8,608,'waste-station']
  ];
  for(const [d,x,name] of layout)add(name,paving.first+d,x);
  for(const [i,b] of data.nativePlazaBenches.entries()){
    const width=b.last-b.first,sign=b.lateral<0?1:-1;
    const seats=i%3===0?[.22,.68]:[.47];
    for(const [j,t] of seats.entries()){
      const s=(b.first+t*width)/256,x=b.lateral+sign*14;
      const kind='bench-guest-'+((i+j)%3);
      add(kind,s,x);
      result.at(-1).mirror=sign<0;
    }
  }
  return result;
}

// One shared mipmapped cast-iron texture softens the narrow slots at distance.
export function grateTexture(renderer){
  const c=document.createElement('canvas');c.width=128;c.height=256;
  const g=c.getContext('2d');g.fillStyle='#3c4040';g.fillRect(0,0,128,256);
  for(let i=4;i<125;i+=5){
    g.fillStyle='#1c2225';g.fillRect(i,3,3,250);
    g.fillStyle='#65696a';g.fillRect(i+3,3,1,250);
  }
  for(let j=2;j<256;j+=42){g.fillStyle='#4e5353';g.fillRect(2,j,124,3);}
  const texture=renderer.texture(c);renderer.setTextureDetail(texture,0,true);return texture;
}

export function drawPlazaFixture(scene,record,draw,grate,poster){
  const at=(x,y,z)=>scene.architecture(record.progress+Math.round(z*(record.depthPerMetre??52.5)),
    record.lateral+Math.round(x*91.4*256),record.height+Math.round(y*91.4*256),record.roadRoute);
  const face=(corners,col,texture)=>{if(corners.every(Boolean))draw(corners,col,texture);};
  const steel=[.17,.19,.20,1],edge=[.30,.32,.32,1],front=[.115,.13,.14,1],white=[1,1,1,1];
  const box=(x,z,w,d,b,t)=>{
    const points=y=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]].map(([a,c])=>at(a,y,c));
    const low=points(b),high=points(t);
    face(high,edge);
    for(const k of [0,1,3]){const j=(k+1)%4;face([high[k],high[j],low[j],low[k]],k===0?front:steel);}
  };
  if(record.fixture==='grating'){
    const w=.63,l=1.68;
    face([at(-w,.012,l),at(w,.012,l),at(w,.012,-l),at(-w,.012,-l)],white,grate);return;
  }
  if(record.fixture==='poster'){
    for(const x of [-.42,.42])box(x,0,.08,.12,0,.58);
    box(0,0,1.28,.19,.49,2.42);
    if(poster)face([at(-.57,2.34,-.10),at(.57,2.34,-.10),at(.57,.58,-.10),at(-.57,.58,-.10)],white,poster);
    return;
  }
  if(record.fixture==='utility-pedestal'){
    box(0,0,.45,.56,0,.095);
    box(0,0,.32,.40,.095,.66);
    face([at(-.102,.56,-.203),at(.102,.56,-.203),at(.102,.23,-.203),at(-.102,.23,-.203)],[.32,.35,.35,1]);
    face([at(.054,.46,-.205),at(.085,.46,-.205),at(.085,.37,-.205),at(.054,.37,-.205)],steel);
    return;
  }
  if(record.fixture==='waste-station'){
    for(const x of [-.31,.31]){
      box(x,0,.55,.57,0,.91);
      box(x,0,.57,.59,.91,.97);
      for(let i=-3;i<=3;i++){
        const u=x+i*.064;
        face([at(u-.009,.70,-.288),at(u+.009,.70,-.288),at(u+.009,.13,-.288),at(u-.009,.13,-.288)],edge);
      }
      face([at(x-.145,.87,-.289),at(x+.145,.87,-.289),at(x+.145,.73,-.289),at(x-.145,.73,-.289)],[.069,.08,.085,1]);
      face([at(x-.15,.71,-.289),at(x+.15,.71,-.289),at(x+.15,.67,-.289),at(x-.15,.67,-.289)],
        x<0?[.39,.57,.60,1]:[.44,.45,.42,1]);
    }
    return;
  }
  // Freestanding black tubular pedestrian rail, parallel to the plaza edge.
  const beam=(z0,y0,z1,y1,r,col)=>{
    const a=at(0,y0,z0),b=at(0,y1,z1),off=at(r,y0,z0);
    if(!a||!b||!off)return;
    const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(len<.1)return;
    const thick=Math.max(.28,Math.abs(off.x-a.x)),nx=dy/len*thick,ny=-dx/len*thick;
    const corner=(p,n)=>({...p,x:p.x+n*nx,y:p.y+n*ny});
    draw([corner(a,1),corner(b,1),corner(b,-1),corner(a,-1)],col);
  };
  for(const z of [-1,1]){box(0,z,.44,.10,0,.045);beam(z,.04,z,.97,.025,front);}
  beam(-1,.97,1,.97,.03,edge);beam(-1,.17,1,.17,.023,steel);
  for(let j=-4;j<=4;j++)beam(j*.2,.17,j*.2,.97,.014,front);
}

export function streetPoster(renderer){
  const c=document.createElement('canvas');c.width=240;c.height=368;
  const g=c.getContext('2d');g.fillStyle='#19212f';g.fillRect(0,0,240,368);
  g.fillStyle='#ed6339';g.beginPath();g.arc(159,117,76,0,2*Math.PI);g.fill();
  g.save();g.beginPath();g.rect(0,52,240,150);g.clip();
  for(let j=0;j<9;j++){
    g.strokeStyle=j%2?'#111b29':'#d1aca0';g.lineWidth=j%2?7:1;g.beginPath();
    g.moveTo(-10,145+j*9);g.bezierCurveTo(60,76+j*8,146,203+j*6,254,92+j*4);g.stroke();
  }
  g.restore();g.fillStyle='#f1e6cb';g.font='bold 13px Arial';g.fillText('BROADWAY   /   LIVE',15,24);
  g.font='900 62px Helvetica Neue, Arial';g.fillText('AFTER',11,260);g.fillText('HOURS',11,314);
  g.fillRect(15,331,208,2);g.font='bold 12px Arial';g.fillText('FRI – SUN       9 PM',15,350);
  const texture=renderer.texture(c);renderer.setTextureDetail(texture,0,true);return texture;
}
