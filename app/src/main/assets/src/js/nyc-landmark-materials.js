// Curtain-wall elevations: physical panel pitch, floor bands and building-
// specific piers. No photographs of unrelated buildings tiled over the mesh.
export const landmarkFacadeSize={
 'hy-30':[64,395],'hy-10':[59,273],'hy-35':[44,308],
 'hy-50':[79,308.2],'hy-55':[59,237.4],'mw-one':[57,303.3],'mw-two':[54,285],
 'city-glass':[24,32],'city-office':[24,32],'city-stone':[24,32],
};
export function landmarkFinishes(renderer){
 const result={};
 for(const [name,[metres,height]] of Object.entries(landmarkFacadeSize)){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=2048;
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const floors=Math.round(height/(name==='hy-50'?5.2:name==='hy-35'?4.1:4.05)),cols=Math.round(metres/1.5);
  const dark=name==='hy-55',stone=name==='hy-35'||name==='city-stone',masonry=name==='city-stone',office=name==='city-office';
  const gradient=c.createLinearGradient(0,0,w,h);
  gradient.addColorStop(0,dark?'#637985':stone?'#b3b9b8':'#9cbdcd');
  gradient.addColorStop(.53,dark?'#344a56':stone?'#7a919d':'#738f9f');
  gradient.addColorStop(1,dark?'#4b616c':stone?'#a4b3b5':'#b3c3ca');
  c.fillStyle=masonry?'#b8ad96':office?'#738084':gradient;c.fillRect(0,0,w,h);
  for(let y=0;y<floors;y++)for(let x=0;x<cols;x++){
   const seed=Math.sin(x*13.17+y*7.73+name.length*3.1);
   c.fillStyle=masonry?`rgba(33,40,39,${.68+seed*.09})`:seed>.96?'rgba(222,218,181,.28)':`rgba(26,48,61,${.025+Math.max(0,seed)*.075})`;
   if(masonry)c.fillRect((x+.19)*w/cols,(y+.18)*h/floors,w/cols*.56,h/floors*.66);
   else c.fillRect(x*w/cols,y*h/floors,w/cols,h/floors);
  }
  // Broad, nonrepeating reflected sky streaks, rather than duplicated towers.
  for(let x=0;!masonry&&x<w;x++){
   c.fillStyle=`rgba(220,234,238,${.028+.025*Math.sin(x*.029)+.02*Math.sin(x*.071)})`;
   c.fillRect(x,0,1,h);
  }
  for(let y=0;!masonry&&y<=floors;y++){
   c.fillStyle=dark?'#203641':'rgba(39,60,71,.70)';c.fillRect(0,y*h/floors,w,Math.max(2,h/height*.12));
   c.fillStyle='rgba(218,226,226,.65)';c.fillRect(0,y*h/floors+2,w,1);
  }
  for(let x=0;!masonry&&x<=cols;x++){
   const major=dark&&x%3===0||stone&&x%2===0;
   c.fillStyle=major?(dark?'#273c45':'#c8c6b9'):'rgba(198,211,216,.85)';
   c.fillRect(x*w/cols,0,major?(dark?4:5):1.25,h);
  }
  if(name==='hy-50'){
   c.fillStyle='#d6d4c9';for(let x=0;x<=8;x++)c.fillRect(x*w/8-3,0,6,h);
   for(const elevation of [105,205,297])c.fillRect(0,(1-elevation/height)*h,w,20);
  }
  const texture=renderer.texture(canvas);renderer.setTextureDetail(texture,0,true);result[name]={texture};
 }
 const roof=document.createElement('canvas');roof.width=roof.height=256;
 const rc=roof.getContext('2d');rc.fillStyle='#8b8b80';rc.fillRect(0,0,256,256);
 rc.strokeStyle='#76786f';rc.lineWidth=1;
 for(let i=0;i<256;i+=32){rc.strokeRect(i,0,32,256);rc.strokeRect(0,i,256,32);}
 for(const [x,y,w,h] of [[20,36,44,24],[101,171,33,45],[172,64,60,31]]){
  rc.fillStyle='#62665e';rc.fillRect(x+4,y+5,w,h);rc.fillStyle='#afb2a6';rc.fillRect(x,y,w,h);
  rc.fillStyle='#5b635c';for(let j=6;j<w-3;j+=9){rc.beginPath();rc.arc(x+j,y+h/2,3,0,Math.PI*2);rc.fill();}
 }
 result.roof={texture:renderer.texture(roof)};
 return result;
}
