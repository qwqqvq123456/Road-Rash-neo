// Longitudinal distances are road samples. One sample = 256 world units = 4.8768 m.
// This condensed route crosses the open Shibuya Stream channel, Kanda at
// Manseibashi and the Sumida between Asakusa and Oshiage in that order.
export const edoRivers=[
  {id:'shibuya-river',name:'涩谷川',bridge:'站南桥',first:212,last:216,outer:345,depth:79,rail:[.31,.36,.35,1]},
  {id:'kanda-river',name:'神田川',bridge:'万世桥',first:737,last:747,outer:648,depth:82,rail:[.33,.39,.34,1]},
  {id:'sumida-river',name:'隅田川',bridge:'吾妻桥',first:1325,last:1358,outer:780,depth:222,rail:[.70,.185,.13,1]},
];
export const edoRiverAt=station=>edoRivers.find(river=>station>=river.first&&station<river.last);
export const edoRiverFrontage=(start,end)=>edoRivers.some(river=>start<river.last+5&&end>river.first-4);
export const edoWaterfrontAt=s=>edoRivers.find(river=>s>=river.first-4&&s<river.last+5);

const light=[1,1,1,1],stone=[.65,.65,.60,1],pavement=[.78,.79,.73,1];
export function loadEdoRiverMaterials(renderer){
  const create=(w,h,draw,repeat=false)=>{
    const tile=document.createElement('canvas');tile.width=w;tile.height=h;
    draw(tile.getContext('2d'));
    const texture=renderer.texture(tile);renderer.setTextureDetail(texture,0,true);
    renderer.perspectiveTextures.add(texture);
    if(repeat){
      const gl=renderer.gl;gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
    }
    return {texture};
  };
  let seed=32194;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  // A transverse stone wall: horizontal masonry courses and a dark tide mark.
  const quay=create(384,128,g=>{
    g.fillStyle='#5b625a';g.fillRect(0,0,384,128);
    for(let row=0;row<8;row++)for(let i=-1;i<9;i++){
      const x=i*48+24*(row%2),y=row*16,v=130+Math.floor(random()*26)-row*4;
      g.fillStyle='rgb('+[v+5,v+7,v]+')';g.fillRect(x+1,y+1,46,14);
      g.fillStyle='rgba(236,233,206,.25)';g.fillRect(x+1,y+1,46,1);
    }
    for(let i=0;i<3800;i++){
      g.fillStyle=i%3?'rgba(39,43,37,.10)':'rgba(226,226,209,.16)';g.fillRect(random()*384,random()*128,1,1);
    }
    const tide=g.createLinearGradient(0,70,0,128);tide.addColorStop(0,'rgba(46,67,60,0)');tide.addColorStop(1,'rgba(34,58,50,.77)');
    g.fillStyle=tide;g.fillRect(0,64,384,64);
  },true);
  return {'river-quay':quay};
}

function waterBus(river,near,project,paint,tick,waterY){
  // A 23 m sightseeing ferry travels across the camera. The roof is below
  // the bridge deck while it passes underneath. Hide the portion behind
  // the bridge fascia by clipping its textured side against the deck edge.
  const z=river.first+(river.last-river.first)*.69;
  if(z-.22<near)return;
  const cx=((tick*1.65+6290)%17800)-8900,base=waterY(z),width=1180,height=width*126/720;
  const left=cx-width/2,right=cx+width/2;
  for(const side of [-1,1]){
    const l=side<0?left:Math.max(left,river.outer),r=side>0?right:Math.min(right,-river.outer);
    if(r<=l)continue;
    const u0=(l-left)/width,u1=(r-left)/width;
    paint([project(z,l,base+height),project(z,r,base+height),project(z,r,base),project(z,l,base)],light,'river-bus',
      [[u0,0],[u1,0],[u1,1],[u0,1]]);
  }
  for(const side of [-1,1]){
    const row=off=>z+side*off;
    paint([project(row(.13),cx-590,base+3),project(row(.26),cx-680,base+3),
      project(row(.68),cx-1260,base+3),project(row(.43),cx-995,base+3)],[.75,.84,.81,.76]);
  }
}

export function drawEdoRivers(near,limit,project,paint,sprite,tick,grade){
  for(const river of edoRivers){
    const {first,last,depth,rail,id,outer}=river;
    if(near>last+18||limit<first-4)continue;
    const long=id==='sumida-river',brick=id==='kanda-river';
    const waterY=s=>grade[first]-depth-grade[Math.floor(s)]-(s%1)*(grade[Math.ceil(s)]-grade[Math.floor(s)]);
    const face=(s,left,right,top,bottom,color,skin=null,uv=null)=>{
      if(s<near||s>limit)return;
      paint([project(s,left,top),project(s,right,top),project(s,right,bottom),project(s,left,bottom)],color,skin,uv);
    };
    const longitudinal=(a,b,x,lo,hi,tint)=>{
      if(a>=b)return;
      paint([project(a,x,hi),project(b,x,hi),project(b,x,lo),project(a,x,lo)],tint);
    };
    // Abutments pinch the stream at the bridge; the banks widen again at the
    // quay. Clip each patch in road space before projection so looking past
    // an abutment still reveals water on the approach and on the deck.
    const mouth=(bank,x)=>{
      const t=Math.min(1,Math.max(0,(Math.abs(x)-outer)/1050));
      return bank+(bank===first?-2.35:2.95)*t;
    };
    function patch(verts,tint,skin,layer=0){
      let clipped=verts;
      for(const [line,side] of [[near,1],[limit,-1]]){
        const n=clipped.length;if(n<3)return;
        const result=[];
        for(let i=0;i<n;i++){
          const a=clipped[(i+n-1)%n],b=clipped[i];
          const ain=(a[0]-line)*side>=0,bin=(b[0]-line)*side>=0;
          if(ain!==bin){
            const t=(line-a[0])/(b[0]-a[0]);
            result.push(a.map((v,k)=>k===0?line:v+(b[k]-v)*t));
          }
          if(bin)result.push(b);
        }
        clipped=result;
      }
      const draw=arr=>paint(arr.map(([z,x,y])=>project(z,x,y)),tint,skin,
        skin?arr.map(([,,,u,v])=>[u,v]):null,layer);
      if(clipped.length===4)draw(clipped);
      else for(let k=1;k<clipped.length-1;k++)draw([clipped[0],clipped[k],clipped[k+1],clipped[k+1]]);
    }
    // Build the riverbed, two vertical quays and their pavements as continuous
    // cross-track strips. The roadway has its own physics and racing surface.
    const tone=long?[.88,1.10,1.21,1]:brick?[.80,.99,1.05,1]:[.85,1.04,1.07,1];
    for(const side of [-1,1]){
      const bands=[outer,outer+1050,18000];
      for(let k=1;k<bands.length;k++){
        const x0=side*bands[k-1],x1=side*bands[k];
        const riverPoint=(z,x)=>[z,x,waterY(z),x/1120+tick%10800/10800,z/4.7];
        const position=(x,f)=>mouth(first,x)+(mouth(last,x)-mouth(first,x))*f;
        const slices=Math.ceil(mouth(last,x1)-mouth(first,x1));
        for(let i=0;i<slices;i++){
          const a=i/slices,b=(i+1)/slices;
          patch([riverPoint(position(x0,b),x0),riverPoint(position(x1,b),x1),
            riverPoint(position(x1,a),x1),riverPoint(position(x0,a),x0)],tone,'river-current');
        }
        for(const bank of [first,last]){
          const inland=bank===first?-1:1,landEnd=bank+(inland<0?-4:5);
          const z0=mouth(bank,x0),z1=mouth(bank,x1),step=long?1.0:.52;
          const terrace=z=>long?waterY(z)+68:16;
          const lip=(z,x,h,v)=>[z,x,h,x/545,v];
          if(inland>0){
            const edge=(z,x,v)=>[z-v*.68,x,waterY(z-v*.68)+1,x/880,z/3.8];
            patch([edge(z0,x0,0),edge(z1,x1,0),edge(z1,x1,1),edge(z0,x0,1)],
              brick?[.69,.72,.70,1]:[.71,.83,.85,1],'river-current',1);
          }
          patch([lip(z0,x0,terrace(z0),0),lip(z1,x1,terrace(z1),0),
            lip(z1,x1,waterY(z1)-10,1),lip(z0,x0,waterY(z0)-10,1)],light,'river-quay');
          const foot=(z,x,y)=>[z,x,y,x/310,z];
          const l0=z0+inland*step,l1=z1+inland*step;
          patch([foot(z0,x0,terrace(z0)),foot(z1,x1,terrace(z1)),foot(l1,x1,terrace(l1)),foot(l0,x0,terrace(l0))],pavement,'pavement',1);
          if(long)patch([lip(l0,x0,16,0),lip(l1,x1,16,0),lip(l1,x1,terrace(l1),1),lip(l0,x0,terrace(l0),1)],light,'river-quay');
          patch([foot(l0,x0,16),foot(l1,x1,16),foot(landEnd,x1,8),foot(landEnd,x0,8)],long?[.62,.65,.54,1]:[.73,.72,.69,1],'pavement',1);
        }
      }
    }
    for(const bank of [first,last]){
      const inland=bank===first?-1:1;
      for(const sign of [-1,1]){
        const cap=16;
        if(inland>0){
          // The river runs past several blocks in each direction. Their facades
          // face the water; varied roofs break the horizon behind cherry crowns.
          const skins=['tile-mansion','wired-glass','balconies','hotel-tile','brick','champagne-glass'];
          for(let i=0;i<12;i++){
            const x=sign*((brick?1480:long?2300:1840)+i*830),width=515+(i*223)%470;
            if(long&&sign<0&&Math.abs(x)>1700&&Math.abs(x)<9000)continue;
            const z=last+8+(i*3%7),h=(long?790:brick?670:620)+(i*521+(sign+1)*100)%1150;
            const l=x-width/2,r=x+width/2,back=z+1.5+i%3*.4,skin=skins[(i+(sign+1))%skins.length];
            const u=width/495,v=h/495,frontUV=[[0,0],[u,0],[u,v],[0,v]];
            face(z,l,r,h,8,[.82,.85,.85,1],skin,frontUV);
            const inner=sign<0?r:l;
            if(back>near&&z<limit){
              const a=Math.max(z,near);
              paint([project(a,inner,h),project(back,inner,h),project(back,inner,8),project(a,inner,8)],[.66,.70,.71,1],skin,
                [[0,0],[(back-a)/2,0],[(back-a)/2,v],[0,v]]);
            }
            face(z,l-5,r+5,h+12,h,[.65,.66,.64,1]);
            if(i%3!==0)face(z+.15,l+width*.2,r-width*.28,h+40+i%4*25,h,[.55,.59,.59,1]);
          }
        }
        // Alternate widths and setbacks; Manseibashi has a mostly built-up bank.
        // Plant the actual riverbanks, extending sideways away from each bridgehead.
        for(let i=0;i<(long?17:brick?6:11);i++){
          if(brick&&sign<0&&inland>0)break;
          const seed=(i*29+(sign+1)*19+(inland+1)*13)%71;
          const x=sign*((long?1300:brick?1190:815)+i*(brick?1070:long?555:460)+seed*2.3);
          const z=mouth(bank,x),s=z+inland*(1.35+(seed%9)*.085),h=(long?469:brick?320:360)+seed*2.2;
          const skin=(i+(inland+1)/2+(sign+1)/2)%2?'sakura-a':'sakura-b';
          sprite(skin,s,x,h,cap);
          // Long, broken reflections start at the opposite waterline. Sample
          // only the canopy, where the pink and green reflect most strongly.
          if(inland<0||s<near||s>limit)continue;
          const width=h*(skin==='sakura-a'?720/467:669/640),reach=long?2.3:brick?1.3:1.45;
          for(const [v0,v1] of [[.18,.40],[.44,.74],[.80,.93]]){
            const t=tick/110+i*1.9,drift=Math.sin(t+v0*17)*16;
            const r=(u,v)=>{const xx=x+(u-.5)*width+drift,zz=mouth(bank,xx)-.15-v*reach;
              return [zz,xx,waterY(zz)+1.2,u,1-v];};
            patch([r(0,v0),r(1,v0),r(1,v1),r(0,v1)],[.69,.79,.76,.29],skin,2);
          }
        }
        if(brick&&inland>0&&sign<0){
          const front=bank+4.25;
          for(let i=0;i<25;i++){
            const r=-1120-i*473,l=r-473;
            face(front,l,r,367,16,light,'river-arches');
            face(front-.018,l,r,379,368,[.50,.48,.43,1]);
            if(i%2===0)face(front,l,r,389,382,[.39,.39,.34,1]);
          }
        }
      }
    }
    const start=Math.max(near,first),end=Math.min(limit,last);
    if(start>=end)continue;
    for(let a=start;a<end;){
      const b=Math.min(end,Math.floor(a)+1);
      for(const side of [-1,1]){
        const x=side*outer;
        longitudinal(a,b,x,-38,21,[.45,.45,.42,1]);
        for(const [low,high] of [[18,24],[50,54],[72,78]])longitudinal(a,b,x-side*3,low,high,rail);
      }
      a=b;
    }
    // The long red bridge has thin open upright balusters, not a solid wall
    // which would hide the water from a rider sitting below the parapet.
    for(const side of [-1,1]){
      const x=side*outer;
      for(let i=Math.ceil((start-first)*4);i<=(end-first)*4;i++){
        const z=first+i*.25,major=i%4===0;
        face(z,x-3,x+3,major?80:72,22,rail);
        if(major)longitudinal(z,Math.min(z+.033,end),x-side*4,20,80,rail);
      }
      for(const z of [first,last]){
        const w=brick?23:long?15:11,h=brick?141:long?98:82;
        face(z,x-w,x+w,h,16,brick?[.50,.48,.41,1]:rail);
        face(z-.010,x-w-3,x+w+3,h+4,h-2,stone);
        if(brick){face(z,x-8,x+8,182,h+4,[.30,.33,.28,1]);face(z-.013,x-6,x+6,178,155,[.91,.86,.69,1]);}
      }
    }
    if(long)waterBus(river,near,project,paint,tick,waterY);
  }
}
