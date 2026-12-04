// Register a photographed plane to a wall's existing rectangular UV space.
// The four source corners are ordered top-left, top-right, bottom-right, bottom-left.
export function facadePhotoProjection([[ax,ay],[bx,by],[cx,cy],[dx,dy]]) {
  const ex=bx-cx,ey=by-cy,fx=dx-cx,fy=dy-cy;
  const rx=ax-bx+cx-dx,ry=ay-by+cy-dy;
  const determinant=ex*fy-ey*fx;
  if(Math.abs(determinant)<1e-10)throw new Error('Invalid facade photo corners');
  const g=(rx*fy-ry*fx)/determinant,h=(ex*ry-ey*rx)/determinant;
  return (u,v)=>{
    const w=1+g*u+h*v;
    return [(ax+(bx-ax+g*bx)*u+(dx-ax+h*dx)*v)/w,
            (ay+(by-ay+g*by)*u+(dy-ay+h*dy)*v)/w];
  };
}

// A curved billboard is unrolled along matching vertical edges. Using the
// same v along both edges keeps the photographed text continuous at joins.
export function facadePhotoStripProjection([a,b,c,d]){
  return (u,v)=>[0,1].map(i=>(a[i]+(d[i]-a[i])*v)*(1-u)+(b[i]+(c[i]-b[i])*v)*u);
}

export async function loadManhattanFacadePhotos(renderer,records,version) {
  const sources=new Map();
  return Promise.all(records.map(async record=>{
    if(record.preparedFile){
      const image=await renderer.imageLoader.load('/public/assets/manhattan/'+record.preparedFile+'?v='+version);
      return facadeTexture(renderer,image,record);
    }
    if(!sources.has(record.file))sources.set(record.file,renderer.imageLoader.load('/public/assets/manhattan/'+record.file+'?v='+version));
    const image=await sources.get(record.file);
    const [width,height]=record.textureSize;
    const [refWidth,refHeight]=record.referenceSize;
    const strips=record.strips??[{end:1,corners:record.corners}];
    const points=strips.flatMap(strip=>strip.corners);
    const left=Math.floor(Math.min(...points.map(([x])=>x))*image.width/refWidth);
    const top=Math.floor(Math.min(...points.map(([,y])=>y))*image.height/refHeight);
    const right=Math.ceil(Math.max(...points.map(([x])=>x))*image.width/refWidth);
    const bottom=Math.ceil(Math.max(...points.map(([,y])=>y))*image.height/refHeight);
    const source=document.createElement('canvas');
    source.width=right-left;source.height=bottom-top;
    const sourceContext=source.getContext('2d',{willReadFrequently:true});
    sourceContext.drawImage(image,left,top,source.width,source.height,0,0,source.width,source.height);
    const input=sourceContext.getImageData(0,0,source.width,source.height).data;
    const projections=strips.map(({corners,end},i)=>({
      start:strips[i-1]?.end??0,end,
      project:(record.strips?facadePhotoStripProjection:facadePhotoProjection)(
        corners.map(([x,y])=>[x*image.width/refWidth-left,y*image.height/refHeight-top]))
    }));
    const columns=Array.from({length:width},(_,x)=>{
      const u=(x+.5)/width,strip=projections.find(p=>u<p.end);
      return [strip.project,(u-strip.start)/(strip.end-strip.start)];
    });
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const context=canvas.getContext('2d'),output=context.createImageData(width,height);
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const [project,u0]=columns[x];
      const [px,py]=project(u0,(y+.5)/height);
      const sx=Math.max(0,Math.min(source.width-1.001,px-.5)),sy=Math.max(0,Math.min(source.height-1.001,py-.5));
      const ix=Math.floor(sx),iy=Math.floor(sy),u=sx-ix,v=sy-iy;
      const a=(iy*source.width+ix)*4,b=a+source.width*4,out=(y*width+x)*4;
      for(let c=0;c<3;c++)output.data[out+c]=(input[a+c]*(1-u)+input[a+c+4]*u)*(1-v)+(input[b+c]*(1-u)+input[b+c+4]*u)*v;
      output.data[out+3]=255;
    }
    context.putImageData(output,0,0);
    return facadeTexture(renderer,canvas,record);
  }));
}

function facadeTexture(renderer,source,record) {
  const texture=renderer.texture(source);
  renderer.setTextureDetail(texture,0,true);
  if(record.tile){
    const g=renderer.gl;
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.REPEAT);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.REPEAT);
  }
  const [width,height]=record.textureSize;
  return {texture,width,height,indexed:false};
}
