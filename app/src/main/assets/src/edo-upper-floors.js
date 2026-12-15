import {EDO_STOREY_PITCH as pitch} from './edo-building-scale.js';

const shadow=[.23,.24,.26,1],metal=[.32,.34,.35,1],trim=[.74,.73,.65,1];
const sun=[1.16,1.04,.94,1],cool=[.74,.78,.88,1];
const glass=['glass-atrium','split-office','pencil-office'];

export function upperMaterials(renderer){
  const signs={};
  for(const [id,text,bg,ink] of [
    ['business-hotel','江戸ホテル','#163c61','#fff9df'],
    ['station-hotel','桜ホテル','#fff3d6','#9c2a3f']
  ]){
    const canvas=document.createElement('canvas');canvas.width=128;canvas.height=640;
    const c=canvas.getContext('2d');
    c.fillStyle='#54565b';c.fillRect(0,0,128,640);
    c.fillStyle=bg;c.fillRect(5,5,118,630);
    c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';
    c.font='bold 89px sans-serif';
    [...text].forEach((ch,i)=>c.fillText(ch,64,44+(i+.5)*510/text.length));
    c.fillRect(20,561,88,3);c.font='bold 24px sans-serif';c.fillText('HOTEL',64,598);
    const texture=renderer.texture(canvas);
    renderer.setTextureDetail(texture,0,true);
    renderer.perspectiveTextures.add(texture);
    signs[id]={texture};
  }
  // A repeatable kawara roof. The glazed ridge and the shadow under the
  // lip of each course stay aligned as a near face is clipped.
  const roof=document.createElement('canvas');roof.width=roof.height=256;
  const ctx=roof.getContext('2d');
  for(let x=0;x<256;x+=16){
    const ridge=ctx.createLinearGradient(x,0,x+16,0);
    ridge.addColorStop(0,'#3a3e42');ridge.addColorStop(.27,'#55595a');
    ridge.addColorStop(.65,'#373939');ridge.addColorStop(.78,'#94969a');ridge.addColorStop(1,'#353939');
    ctx.fillStyle=ridge;ctx.fillRect(x,0,16,256);
  }
  for(let y=0;y<256;y+=16){
    ctx.fillStyle='#d1d7dc66';ctx.fillRect(0,y,256,1);
    ctx.fillStyle='#13151b88';ctx.fillRect(0,y+1,256,3);
  }
  const texture=renderer.texture(roof);
  renderer.setTextureDetail(texture,0,true);
  renderer.perspectiveTextures.add(texture);
  const gl=renderer.gl;
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
  return {...signs,kawara:{texture}};
}

// All relief is measured from the actual setback of this tier. Use the same
// parcel chord, storey pitch and clipped texture origin as the wall behind it.
export function drawUpperFloors(model,sign,a,b,x,low,top,near,project,paint){
  const flats=model.wall==='balconies'||model.wall==='tile-mansion';
  const hotel=model.id==='business-hotel'||model.id==='station-hotel';
  if(!flats&&!hotel&&!glass.includes(model.id))return;
  const s=Math.max(a,near),point=(z,d,h)=>project(z,x-sign*d,h);
  const colour=sign>0?trim:[.53,.56,.6,1];
  const overhang=(h,d,t)=>{
    const edge=(z,y)=>point(z,d,y);
    paint([edge(s,h),edge(b,h),edge(b,h-t),edge(s,h-t)],colour);
    paint([edge(s,h-t),edge(b,h-t),point(b,0,h-t),point(s,0,h-t)],shadow);
    if(a>=near)paint([point(a,0,h),edge(a,h),edge(a,h-t),point(a,0,h-t)],metal);
  };
  if(top-low<pitch*.95)return;
  overhang(top,flats?59:24,16);
  if(flats){
    // Use the railing strip of the original two-storey wall plate over
    // a projecting floor slab. The dark return closes the exposed end.
    const u=z=>256*(sign<0?z-a:b-z)/(pitch*2);
    const tiled=model.wall==='tile-mansion',d=tiled?58:68;
    for(let h=low+8;h+pitch<=top+8.1;h+=pitch){
      overhang(h+8,d,14);
      const v=tiled?.33:.307,end=tiled?.499:.48;
      paint([point(s,d,h+74),point(b,d,h+74),point(b,d,h+8),point(s,d,h+8)],
        sign>0?sun:cool,model.wall,[[u(s),v],[u(b),v],[u(b),end],[u(s),end]]);
      if(a>=near)paint([point(a,0,h+74),point(a,d,h+74),point(a,d,h+8),point(a,0,h+8)],metal);
    }
  }else if(hotel){
    if(b-a<1.35||top-low<5*pitch)return;
    const z=a+.17;
    if(z<near)return;
    const high=top-68,foot=high-462,left=sign<0?5:98,right=103-left;
    paint([point(z,left,high),point(z,right,high),point(z,right,foot),point(z,left,foot)],
      sun,model.id,[[0,0],[1,0],[1,1],[0,1]]);
    paint([point(z,98,high),point(z+.085,98,high),point(z+.085,98,foot),point(z,98,foot)],metal);
    paint([point(z,5,foot),point(z,98,foot),point(z+.085,98,foot),point(z+.085,5,foot)],shadow);
  }else if(top-low>=pitch*2){
    // Align vertical sun fins with the glazing module, including mirrored bays.
    for(let offset=0;offset<(b-a)*256-12;offset+=pitch*2){
      const z=sign<0?a+offset/256:b-(offset+12)/256;
      if(z<near)continue;
      paint([point(z,0,top),point(z,29,top),point(z,29,low),point(z,0,low)],metal);
      paint([point(z,29,top),point(z+12/256,29,top),point(z+12/256,29,low),point(z,29,low)],colour);
    }
  }
}
