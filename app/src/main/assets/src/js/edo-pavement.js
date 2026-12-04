// UVs run from kerb to shopfront and span one 4.88 m road sample.
export function edoWalkSurface(station){
  if(station>=1550)return 'pavement';
  if([787,792,1107,1112].includes(station))return 'walk-crossing';
  return 'walk-guide';
}

export function edoWalkMaterials(renderer){
  const tile=document.createElement('canvas');
  tile.width=tile.height=256;
  const g=tile.getContext('2d');
  let seed=983;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  g.fillStyle='#777875';g.fillRect(0,0,256,256);
  for(let row=0;row<16;row++){
    for(let col=-1;col<8;col++){
      const x=col*32+(row%2)*16,y=row*16,v=149+Math.floor(random()*10);
      g.fillStyle='rgb('+[v,v-1,v-5].join(',')+')';g.fillRect(x+1,y+1,31,15);
    }
  }
  for(let i=0;i<11000;i++){
    g.fillStyle=i%2?'rgba(49,43,35,.07)':'rgba(247,244,226,.09)';
    g.fillRect(random()*256,random()*256,1,1);
  }
  // At this scale the raised ribs stay visible up close; mipmaps merge
  // them into a single ochre line in the distance.
  const strip=130,band=15;
  for(let y=0;y<256;y+=16){
    g.fillStyle='#a18a51';g.fillRect(strip,y,band,16);
    g.fillStyle='#c2a359';g.fillRect(strip+1,y+1,band-2,14);
    g.fillStyle='#d1b56b';
    for(let x=strip+2;x<strip+band-1;x+=3)g.fillRect(x,y+2,1,12);
  }
  const capture=()=>{
    const texture=renderer.texture(tile);
    renderer.setTextureDetail(texture,0,true);
    renderer.perspectiveTextures.add(texture);
    return {texture};
  };
  const guide=capture();
  // At marked crossings the branch turns towards the kerb. A dotted
  // warning strip ends it just short of the carriageway.
  g.fillStyle='#c2a359';g.fillRect(13,112,strip-13,15);
  g.fillStyle='#d1b56b';
  for(let x=14;x<strip;x+=15)for(let y=114;y<126;y+=3)g.fillRect(x,y,12,1);
  g.fillStyle='#b79b58';g.fillRect(12,87,16,63);g.fillRect(strip,111,band,16);
  g.fillStyle='#dcc579';
  for(let x=14;x<27;x+=4)for(let y=89;y<150;y+=4)g.fillRect(x,y,2,2);
  for(let x=strip+2;x<strip+band;x+=4)for(let y=113;y<126;y+=4)g.fillRect(x,y,2,2);
  const crossing=capture();
  // Low-contrast broken reflections read from a grazing angle without
  // glittering at racing speed. The texture repeats in river coordinates.
  g.fillStyle='#577775';g.fillRect(0,0,256,256);
  for(let i=0;i<4800;i++){
    const x=random()*256,y=random()*256,w=1+random()*14;
    g.fillStyle=i%3?'rgba(173,189,183,.18)':'rgba(37,67,69,.21)';
    g.fillRect(x,y,w,.6+random()*1.2);
    if(x+w>256)g.fillRect(x-256,y,w,1);
  }
  const river=capture(),gl=renderer.gl;
  gl.bindTexture(gl.TEXTURE_2D,river.texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
  return {'walk-guide':guide,'walk-crossing':crossing,'river-water':river};
}
