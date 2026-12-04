// The race passes the viewpoint at Akabanebashi. The tower itself stands
// several blocks away. Metres here convert to the race's native road space.
const metresPerSample=4.8768, unitsPerMetre=256/metresPerSample;
const viewpoint=420, centre=502, offset=-110;
export const tokyoTower={id:'tower',s:centre,x:offset*unitsPerMetre,h:333*unitsPerMetre};
export const towerJunction={start:417.75,end:422.25};
const full=[[0,0],[1,0],[1,1],[0,1]],white=[1,1,1,1];
const mesh=[];
const rotation=22*Math.PI/180,cos=Math.cos(rotation),sin=Math.sin(rotation);
const corner=(x,z,y)=>[x*cos-z*sin,z*cos+x*sin,y];
const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
function ring(base,top,lower,upper,skin,tint=[1,1,1],repeats=1){
  for(let i=0;i<4;i++){
    const [x,z]=corners[i],[u,v]=corners[(i+1)%4];
    const shade=[1,.87,.72,.8][i];
    mesh.push({points:[corner(x*upper,z*upper,top),corner(u*upper,v*upper,top),
      corner(u*lower,v*lower,base),corner(x*lower,z*lower,base)],
      skin,color:[...tint.map(c=>c*shade),1],uv:[[0,0],[repeats,0],[repeats,1],[0,1]]});
  }
}
// The inward sweep of the feet, two enclosed observation decks and the
// stepped antenna keep their proportions from every direction.
const bays=[[0,48,34,33,'open'],[34,33,60,24,'arch'],[60,24,90,17,'truss'],
  [90,17,116,11.7,'truss'],[116,11.7,143,8.8,'truss'],
  [143,15,145,16,'edge'],[145,16,151,16,'glass'],[151,16,152.5,15.8,'edge'],
  [152.5,15.8,155,13,'edge'],[155,7.7,180,6.4,'truss'],
  [180,6.4,200,5.5,'ivory'],[200,5.5,222,4.3,'truss'],[222,4.3,246,3.45,'ivory'],
  [246,5.5,247.5,6.4,'edge'],[247.5,6.4,250,6.4,'glass'],[250,6.4,253.5,4.15,'edge'],
  [253.5,2.4,267,1.9,'truss'],[267,1.9,284,1.5,'ivory'],[284,1.5,299,1.1,'mast'],
  [299,1.1,315,.75,'edge'],[315,.75,333,.33,'mast']];
for(const [base,lo,top,hi,part] of bays)ring(base,top,lo,hi,'tower-'+part);
ring(0,15,28,28,'stone',[.84,.83,.78],8);
ring(15,18,28.6,28.6,'tower-edge');
ring(18,20,26,25.8,'tower-glass');
ring(20,144,2.45,2.45,'tower-mast',[.76,.75,.73]);
ring(155,246,1.15,.85,'tower-edge',[.86,.82,.8]);

export function loadTowerMaterials(renderer){
  const textures={};
  for(const name of ['open','arch','truss','ivory','glass','edge','mast']){
    const tile=document.createElement('canvas');tile.width=tile.height=256;
    const ctx=tile.getContext('2d');
    const pale=name==='ivory',lower=name==='open'||name==='arch';
    if(lower||name==='truss'||pale){
      const outline=pale?'#9c9390':'#993519',face=pale?'#f4e6dc':'#ed632e';
      // A steel angle has a bright outer flange and a recessed, shaded web.
      const beam=(x,y,u,v,w)=>{
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.strokeStyle=outline;ctx.lineWidth=w;ctx.stroke();
        ctx.beginPath();ctx.moveTo(x-.45,y-.5);ctx.lineTo(u-.45,v-.5);ctx.strokeStyle=face;ctx.lineWidth=w*.58;ctx.stroke();
      };
      if(lower){
        // Only the feet reach the ground. The raised arch ties the legs
        // above the low Foot Town complex.
        const open=name==='open',t= open?53:90,b=open?25:53;
        for(let side=0;side<2;side++){
          const at=x=>side?256-x:x;
          const edge=y=>t+(b-t)*y/256;
          for(let r=0;r<4;r++){
            const y=r*64,k=y+64;
            beam(at(2),y,at(edge(k)),k,3.2);beam(at(edge(y)),y,at(2),k,3.2);
            beam(at(0),y,at(edge(y)),y,4.2);
          }
          beam(at(b),256,at(t),0,8);beam(at(2),256,at(2),0,9);
        }
        if(!open){
          for(let x=0;x<256;x+=32){
            const arch=u=>13+90*Math.pow(Math.abs(u-128)/128,1.64);
            beam(x,1,x+32,arch(x+32),3);beam(x,arch(x),x+32,1,3);
            beam(x,arch(x),x+32,arch(x+32),5);
          }
          beam(0,2,256,2,5);
        }
      }else{
        for(let y=0;y<256;y+=128){
          beam(0,y,256,y+128,9);beam(256,y,0,y+128,9);
          beam(0,y,128,y+128,3);beam(256,y,128,y+128,3);
          beam(0,y,256,y,6);beam(0,y+64,256,y+64,3);
        }
        beam(3,0,3,256,14);beam(253,0,253,256,14);
      }
    }else if(name==='glass'){
      const sky=ctx.createLinearGradient(0,0,0,256);sky.addColorStop(0,'#647c8b');sky.addColorStop(.45,'#a3aab0');sky.addColorStop(1,'#405057');
      ctx.fillStyle=sky;ctx.fillRect(0,0,256,256);
      for(let x=0;x<256;x+=16){ctx.fillStyle='#53585b';ctx.fillRect(x,0,2,256);}
      ctx.fillStyle='#d6cec0';ctx.fillRect(0,0,256,20);ctx.fillRect(0,120,256,9);ctx.fillRect(0,234,256,22);
    }else{
      const metal=ctx.createLinearGradient(0,0,256,0);
      if(name==='mast'){metal.addColorStop(0,'#913819');metal.addColorStop(.42,'#f88a53');metal.addColorStop(1,'#ca4822');}
      else{metal.addColorStop(0,'#bab4ad');metal.addColorStop(.42,'#f6ebdd');metal.addColorStop(1,'#c5bcb1');}
      ctx.fillStyle=metal;ctx.fillRect(0,0,256,256);
    }
    const texture=renderer.texture(tile);
    renderer.setTextureDetail(texture,0,true);
    renderer.perspectiveTextures.add(texture);
    textures['tower-'+name]={texture};
  }
  return textures;
}

const fixedSites=new WeakMap();
function towerAnchor(route){
  if(fixedSites.has(route))return fixedSites.get(route);
  // A single level foundation, aligned with the straight sightline from
  // the crossing. The race bends away to the east beyond the junction.
  const first=viewpoint,last=centre+17;
  const drift=[0],ground=[0];
  let heading=0;
  for(let s=first;s<last;s++){
    heading+=route.pairs[s*2];
    drift.push(drift.at(-1)+heading);
    ground.push(ground.at(-1)+route.pairs[s*2+1]);
  }
  const interp=(table,s)=>{
    const i=Math.floor(s)-first,t=s-Math.floor(s);
    return table[i]+(table[i+1]-table[i])*t;
  };
  const origin=interp(ground,centre);
  const faces=mesh.map(face=>({...face,points:face.points.map(([x,z,h])=>{
    const s=centre+z/metresPerSample;
    return [s,(offset+x)*unitsPerMetre-interp(drift,s),h*unitsPerMetre+origin-interp(ground,s)];
  })}));
  fixedSites.set(route,faces);
  return faces;
}

export function drawTokyoTower(route,near,project,paint){
  if(near>centre+15||near<centre-244)return;
  for(const face of towerAnchor(route)){
    if(face.points.some(([s])=>s<near))continue;
    paint(face.points.map(([s,x,y])=>project(s,x,y)),face.color,face.skin,face.uv);
  }
}

export function drawTowerJunction(near,limit,project,paint,sprite){
  const {start,end}=towerJunction;
  if(near>438||limit<408)return;
  const flat=(a,b,x,z,h,color,skin,uv,layer=0)=>{
    if(b<=near||a>=limit)return;
    const l=Math.max(a,near);
    paint([project(b,x,h),project(b,z,h),project(l,z,h),project(l,x,h)],color,skin,uv,layer);
  };
  const asphalt=[.27,.28,.3,1],stone=[.77,.78,.76,1],stripe=[.85,.85,.79,1];
  // A path through the grass and a second row of trees give the park
  // depth while preserving the line of sight to the lattice and Foot Town.
  for(let s=424;s<439;s++){
    const l=Math.max(s,near),r=s+1;
    if(l>=r||s>=limit)continue;
    const x=z=>-1280-(z-424)*79;
    paint([project(l,x(l),15),project(r,x(r),15),project(r,x(r)-124,15),project(l,x(l)-124,15)],
      [.63,.6,.55,1],null,full,1);
  }
  for(const [s,x,h] of [[425,-1850,490],[428,-2490,660],[431,-1575,430],[433,-2730,585],
    [436,-2130,670],[438,-3030,525]])sprite('zelkova',s,x,h,14);
  for(const sign of [-1,1]){
    const x=sign*500,outer=sign*7800;
    flat(start,end,x,outer,17,asphalt,null,full,2);
    for(const s of [start-.7,end])flat(s,s+.7,x,outer,18,stone,null,full,1);
    for(let z=905;z<6600;z+=320)flat(viewpoint-.075,viewpoint+.075,sign*z,sign*(z+155),18,stripe,null,full,3);
    for(let s=start+.2;s<end-.24;s+=.4)flat(s,s+.21,sign*640,sign*790,18,stripe,null,full,3);
    // Street trees at the park boundary and traffic heads frame the opening.
    for(const s of [409,414,426,431,437]){
      if(sign>0&&s!==414&&s!==426)continue;
      sprite('zelkova',s,sign*(920+(Math.floor(s)%3)*65),455+(s%4)*43,15);
    }
    sprite('signal',sign<0?start-.8:end+.8,sign*580,315);
  }
}
