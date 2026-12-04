// The archive contains the curved corners of the Fuller Building. Project the
// entire footprint onto one local tangent so its nose survives the turn on 23rd.
export function flatironBuilding(data, building) {
  const plan=building.sourcePolygon;
  const minProgress=Math.min(...building.footprint.map(p=>p.progress));
  const north=plan.reduce((best,p)=>p[1]>best[1]?p:best);
  const sample=Math.round(minProgress/256);
  const [x,z]=data.route[sample],ahead=data.route[sample+1],behind=data.route[sample-1];
  const dx=ahead[0]-behind[0],dz=ahead[1]-behind[1],length=Math.hypot(dx,dz);
  const unit=256/data.metresPerSample;
  const project=([px,pz])=>({
    progress:sample*256+((px-x)*dx+(pz-z)*dz)*unit/length,
    lateral:((px-x)*dz-(pz-z)*dx)*unit/length,
  });
  const mapped=plan.map(project);
  const setback=Math.max(0,820-Math.min(...mapped.map(p=>p.lateral)));
  for(const p of mapped)p.lateral+=setback;

  // Clockwise from the nose, and phase the paired windows equally around it.
  const tip=plan.indexOf(north);
  const outline=mapped.slice(tip).concat(mapped.slice(0,tip));
  const centre=outline.reduce((a,p)=>({progress:a.progress+p.progress/outline.length,
    lateral:a.lateral+p.lateral/outline.length}),{progress:0,lateral:0});
  const outward=outline.map((p,i)=>{
    const a=outline[(i+outline.length-1)%outline.length],b=outline[(i+1)%outline.length];
    const normal=(dx,dz)=>{
      const len=Math.hypot(dx,dz)||1;
      return [dz/len,-dx/len];
    };
    const u=normal(p.lateral-a.lateral,p.progress-a.progress);
    const v=normal(b.lateral-p.lateral,b.progress-p.progress);
    let nx=u[0]+v[0],nz=u[1]+v[1];
    const divisor=Math.max(.6,Math.abs(nx*u[0]+nz*u[1]));
    if(nx*(p.lateral-centre.lateral)+nz*(p.progress-centre.progress)<0){nx=-nx;nz=-nz;}
    return [nx/divisor,nz/divisor];
  });
  // bottom/top in metres, offset perpendicular to the walls, photographed
  // masonry register, vertical repeats. Two arched floors share one order.
  const courses=[
    [0,4.3,0,'flatiron-shop',1], [4.3,14.4,0,'flatiron-rustication',1],
    [14.4,15.0,.24,'flatiron-belt',1], [15,66.8,0,'flatiron-paired',14],
    [66.8,71.3,.08,'flatiron-frieze',1], [71.3,72,.40,'flatiron-belt',1],
    [72,80.4,.10,'flatiron-arcade',1], [80.4,81.2,.40,'flatiron-belt',1],
    [81.2,82.6,.82,'flatiron-eaves',1], [82.6,85.6,-.43,'flatiron-attic',1],
    [85.6,86,.03,'flatiron-belt',1],
  ];
  const stack=courses.map(([base,top,offset,material,rows],i)=>{
    const footprint=outline.map((p,j)=>({lateral:p.lateral+outward[j][0]*offset*unit,
      progress:p.progress+outward[j][1]*offset*unit}));
    return {...building,id:'flatiron-course-'+i,footprint,wallBands:{},wallGroups:[],
      wallMaterials:footprint.map(()=>material),facadeRepeat:{bay:5.6*unit,rows},
      height:(top-base)*40,baseHeight:20+base*40,plotSide:i===0?building.plotSide:0,
      sidewalkApron:i===0&&Boolean(data.loop),
      landmarkFacade:true,skyline:true,distant:true};
  });
  // The low glazed "cowcatcher" continues north from the rounded masonry.
  const nose=outline[0],towardX=nose.lateral-centre.lateral,towardP=nose.progress-centre.progress;
  const len=Math.hypot(towardX,towardP),ux=towardX/len,up=towardP/len;
  const front=[[-1.6,-3.1],[3.3,-2.3],[6.7,-.85],[7,0],[6.7,.85],[3.3,2.3],[-1.6,3.1]]
    .map(([along,across])=>({lateral:nose.lateral+unit*(along*ux-across*up),
      progress:nose.progress+unit*(along*up+across*ux)}));
  const glazed=(id,base,height,material)=>({...building,id,baseHeight:base,height,footprint:front,
    wallGroups:[],wallBands:{},wallMaterials:front.map(()=>material),plotSide:0,landmarkFacade:true});
  stack.push(glazed('flatiron-glass-prow',20,144,'flatiron-shop'),
    glazed('flatiron-prow-cap',164,18,'flatiron-belt'));
  // PC road rows accumulate curvature and elevation. Undo their drift inside
  // this one block so a straight masonry cornice stays straight round the bend.
  const depths=stack.flatMap(part=>part.footprint.map(p=>p.progress/256));
  const first=Math.floor(Math.min(...depths)),last=Math.ceil(Math.max(...depths));
  const pairs=data.routeSet.variants[0].pairs,offsets=[];
  let drift=0,rise=0,bend=0;
  for(let row=first;row<=last;row++){
    offsets.push([drift,rise]);
    drift+=bend;
    rise+=pairs[row*2+1];
    bend+=pairs[(row+1)*2];
  }
  for(const part of stack)part.rigidBlock={first,offsets};
  if(data.loop){
    // Tie the storefronts to the 23rd Street sidewalk even when the skyline
    // renderer sees the lot before the ordinary street rows reach it.
    stack[0].foundationDepth=62;
    stack.at(-2).foundationDepth=62;
  }
  return stack;
}
