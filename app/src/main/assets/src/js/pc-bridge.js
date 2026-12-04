// ROADRASH.EXE 444630(roadKind3) ->40dac0, root3 via40ccf0.
// All screen arithmetic below stays in the source 320x240 16.16 units.
import {pcAngleOf} from './pc-rider-view.js?v=0.64';
import {bridgeEntryTable} from './pc-bridge-entry-table.js?v=0.64';
const ONE=65536;
const quarter=value=>value&0xffffc000;
const metric=(x,y)=>Math.abs(x)+Math.abs(y)-(Math.min(Math.abs(x),Math.abs(y))>>1);

export function sourceBridgeSource(sample,families,bridgeSlots){
  if(sample.roadKind!==3)return null;
  const key=sample.sectionKey;
  if(key==null||key===255)return null;
  return bridgeSlots?.[families?.[key>>>6]]?.[key&63]??null;
}

// 444630 +b4..e0; constants at465a54 are256,64,512,192,512,256,256,256.
// Six points form the two verticals, two bevels and a flat central roof.
export function sourceBridgeSection(node,scene){
  if(node.sample.roadKind!==3)return null;
  const s=node.sample,width=s.innerRight-s.innerLeft;
  const world=[[s.outerLeft,s.sideHeightLeft],[s.outerLeft,256],
    [s.innerLeft+Math.trunc(Math.imul(width,64)/256),512],
    [s.innerLeft+Math.trunc(Math.imul(width,192)/256),512],
    [s.outerRight,256],[s.outerRight,s.sideHeightRight]];
  return world.map(([x,y])=>{
    const p=scene.project(node.worldX+x,node.worldY+y,node.depth);
    return [Math.round(p.x/scene.sx*ONE)|0,Math.round(p.y/scene.sy*ONE)|0];
  });
}

const fixedPoint=(p,scene)=>[Math.round(p.x/scene.sx*ONE)|0,Math.round(p.y/scene.sy*ONE)|0];
// 444630 +f4/+f8. It is a selected-side projected point, not a random
// midpoint or an average of the two slope endpoints.
export function sourceBridgeMiddle(node,scene){
  if(node.sample.roadKind!==3)return null;
  const right=node.sample.edgeShape[5]>0;
  const p=scene.project(node.worldX+(right?node.sample.outerLeft:node.sample.outerRight),
    node.worldY+512,node.depth);
  const x=fixedPoint(p,scene)[0]+Math.trunc(Math.round(node.scale*ONE)*250/2)*(right?-1:1);
  return {x:(x|0)/ONE*scene.sx,y:p.y};
}
function entryCurve(value){
  if(value<0)return -entryCurve(-value);
  const index=value&511;
  return index<=256?bridgeEntryTable[index]:-entryCurve(256-(value&255));
}
const lerp=(from,to,n)=> (from+Math.trunc((to-from)*n/4))|0;

// 43bef0 ->40d420. Previous means the preceding RNOD in this route,
// not the previous visible camera header. The five filler bands use
// root1(side,variant0); rim/posts use root3 direct child5/child4.
export function sourceBridgeEntranceQuads(a,b,previousSample,scene,source){
  if(!source||a.depth<=60||a.sample.roadKind!==3||b.sample.roadKind!==3||
    previousSample?.roadKind===3||!previousSample||
    !(a.sample.edgeShape[2]>0||a.sample.edgeShape[5]>0))return [];
  const side=a.sample.edgeShape[5]>0?1:0,s=a.sample;
  const p=sourceBridgeSection(a,scene),ground=fixedPoint({x:a.x,y:a.y},scene)[1];
  p[0][1]=ground;p[5][1]=ground;
  const point=(x,y)=>fixedPoint(scene.project(a.worldX+x,a.worldY+y,a.depth),scene);
  const start=[point(s.edgeShape[0],0),point(s.edgeShape[3],0)];
  const end=[point(s.edgeShape[1],s.edgeShape[2]),point(s.edgeShape[4],s.edgeShape[5])];
  const mid=fixedPoint(sourceBridgeMiddle(a,scene),scene),outer=[];
  outer[0]=start[0].slice();outer[5]=start[1].slice();
  if(!side){
    outer[1]=end[0].slice();outer[4]=[mid[0],(mid[1]+Math.trunc((mid[1]-start[1][1])/4))|0];
    outer[2]=[lerp(outer[1][0],mid[0],1),lerp(outer[1][1],mid[1],1)];
    outer[3]=[lerp(outer[1][0],mid[0],3),lerp(outer[1][1],outer[4][1],3)];
  }else{
    outer[4]=end[1].slice();outer[1]=[mid[0],(mid[1]+Math.trunc((mid[1]-start[0][1])/4))|0];
    outer[3]=[lerp(mid[0],outer[4][0],3),lerp(mid[1],outer[4][1],3)];
    outer[2]=[lerp(mid[0],outer[4][0],1),lerp(outer[1][1],outer[4][1],1)];
  }
  const delta=(ground-p[1][1])|0,adjusted=(delta+(delta>>31&3))|0,d=adjusted>>2;
  const inner=[[quarter(p[0][0]-d),quarter(ground)],
    [quarter(p[0][0]-d),quarter(p[1][1])],
    [quarter(p[2][0]),quarter(p[2][1]-d)],
    [quarter(p[3][0]),quarter(p[3][1]-d)],
    [quarter(p[5][0]+d),quarter(p[4][1])],
    [quarter(p[5][0]+d),quarter(ground)]];
  const width=Math.imul(s.outerRight-s.outerLeft,64);
  const angle=pcAngleOf(Math.trunc(width/256),256);
  const half=(Math.trunc((Math.imul(angle,-ONE)+0xc00000)/2)-0x400000)|0;
  const dy=Math.imul(entryCurve(half>>14),adjusted>>10);
  const dx=Math.imul(entryCurve((0x200000-half)>>14),adjusted>>10);
  inner[1][1]=(inner[1][1]-dy)|0;inner[4][1]=(inner[4][1]-dy)|0;
  inner[2][0]=(inner[2][0]-dx)|0;inner[3][0]=(inner[3][0]+dx)|0;
  const result=[],push=(kind,corners,material)=>result.push({kind,side,variant:0,material,
    depth:a.depth,corners:corners.map(([x,y])=>[(x|0)/ONE*scene.sx,(y|0)/ONE*scene.sy])});
  let prevOuter=[(outer[0][0]-0x20000)|0,outer[0][1]],prevInner=inner[0];
  for(let i=0;i<5;i++){
    push('entrance-fill',[prevOuter,outer[i+1],inner[i+1],prevInner]);
    prevOuter=outer[i+1];prevInner=inner[i+1];
  }
  let prevA=[(inner[0][0]-0x14000)|0,inner[0][1]],prevB=[(p[0][0]+0x14000)|0,p[0][1]];
  for(let i=0;i<5;i++){
    const nextA=inner[i+1].slice(),nextB=p[i+1].slice();
    if(i<2)nextA[0]-=0x14000;else nextA[0]+=0x14000;
    if(i===1||i===2){nextA[1]-=0x14000;nextB[1]+=0x14000;}
    if(i===0)nextB[0]+=0x14000;
    if(i>=3)nextB[0]-=0x14000;
    push('entrance-rim',[prevA,nextA,nextB,prevB],source.entrance?.rim);
    prevA=nextA;prevB=nextB;
  }
  for(let i=0;i<2;i++){
    const x=fixedPoint({x:i?a.innerRight:a.innerLeft,y:a.y},scene)[0],endX=p[i?5:0][0];
    const y=fixedPoint(i?a.outerRight:a.outerLeft,scene)[1];
    if(x>0&&x<320*ONE)push('entrance-post',[[x,y],[endX,y],[endX,ground],[x,ground]],source.entrance?.post);
  }
  return result;
}

// The carried values and the midpoint roof split are deliberate: the six
// native faces are not an extruded box, and only face0 snaps to quarter pixels.
export function sourceBridgeQuads(a,b,scene,source){
  if(!source||a.sample.roadKind!==3||b.sample.roadKind!==3||a.depth<=64||
    !(a.sample.edgeShape?.[2]>0||a.sample.edgeShape?.[5]>0))return [];
  const near=sourceBridgeSection(a,scene),far=sourceBridgeSection(b,scene);
  const sourceIndex=a.header?.index??a.index;
  const row=(((sourceIndex&3)+1)>>2),width=320*ONE,result=[];
  let x0=0,y0=0,x1=0,y1=0,x2=0,y2=0,x3=0,y3=0,
    extentX=0,extentY=0,column=0;
  for(let face=0;face<6;face++){
    let visible=false;
    if(face===0){
      x0=far[0][0]+ONE;y0=far[0][1]+ONE;
      x1=far[1][0]+ONE;y1=far[1][1];
      x2=near[1][0];y2=near[1][1];
      x3=near[0][0];y3=near[0][1]+ONE;
      extentX=x0-x3;
      if(extentX>0&&x1>=0){
        visible=true;column=2;extentY=y3-y2;
        x0=quarter(x0);y0=quarter(y0);x3=quarter(x3);y3=quarter(y3);
      }
    }else if(face===1){
      x0=x1;x3=x2;x1=far[2][0];x2=near[2][0];
      y0=y1+ONE;y1=far[2][1]+ONE;y3=y2+ONE;y2=near[2][1];
      if(x1>0&&y0>0){
        visible=true;column=1;
        extentY=metric(x3-x2,y3-y2);extentX=metric(x3-x0,y3-y0);
      }
    }else if(face===2){
      column=0;x0=x1-ONE;y0=y1;x3=x2;y3=y2;
      x1=(far[3][0]+x0)>>1;x2=(near[3][0]+x2)>>1;
      extentX=y1-y2;extentY=x2-x3;
      if(extentX>0&&y1>0)visible=true;
    }else if(face===3){
      x0=far[3][0];x3=near[3][0];y0+=ONE;
      if(extentX>0&&y1>0)visible=true;
    }else if(face===4){
      y1=y0;x2=x3;y2=y3;
      y0=far[4][1];x3=near[4][0];y3=near[4][1];
      x1=x0-ONE;x0=far[4][0]-ONE;
      if(x1<width&&y0>0){
        visible=true;column=1;
        extentY=metric(x3-x2,y3-y2);extentX=metric(x3-x0,y3-y0);
      }
    }else{
      x1=x0;x2=x3;y1=y0-ONE;y2=y3-ONE;
      y0=far[5][1]+ONE;y3=near[5][1]+ONE;
      extentX=x3-x0;
      if(extentX>0&&x0<width){visible=true;column=2;extentY=y3-y2;}
    }
    if(!visible)continue;
    const material=source.rows?.[row]?.[column];
    // Native40dac0 returns immediately on a missing PGLC, not a City fallback.
    if(!material)break;
    result.push({face,row,column,material,depth:a.depth,nativeReverse:face>2,
      nativeMode:1,extentX,extentY,
      corners:[[x0,y0],[x1,y1],[x2,y2],[x3,y3]].map(([x,y])=>
        [x/ONE*scene.sx,y/ONE*scene.sy])});
  }
  return result;
}
