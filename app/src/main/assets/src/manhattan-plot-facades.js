import {paintParkTower} from './nyc-park-towers.js?v=1.52';
import {nycFacadeChoice} from './nyc-building-catalog.js?v=arch33';
import {manhattanTowerArt} from './manhattan-tower-art.js?v=1.21';

// Unphotographed faces get separate drawings fitted to their mapped frontage.
// A material ID belongs to one face of one plot.
function paintElevation(ctx,w,h,{elevation,stories,metres},random){
  const [form,hue,sat,light,rhythm]=elevation;
  const metal=['curtain','ribbon','fins'].includes(form);
  const tone=(delta,s=sat,hueOffset=0)=>`hsl(${hue+hueOffset},${s}%,${Math.min(94,Math.max(5,light+delta))}%)`;
  const rect=(x,y,width,height,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,width,height);};
  const line=(x,y,xx,yy,color,width=1)=>{ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke();};
  const floors=Math.max(2,Math.min(45,stories));
  const base=h*Math.min(.43,Math.max(.07,(metal?1.55:1.2)/floors));
  const crown=h*(metal?.032:form==='theatre'?.12:.085);
  const floor=(h-base-crown)/floors;
  const bays=Math.max(1,Math.min(30,Math.round(metres/(metal?1.65+rhythm*.33:2.25+rhythm*.39))));
  const bay=w/bays;
  const glass=ctx.createLinearGradient(0,0,w*.66,h);
  glass.addColorStop(0,tone(22,sat+10,-5));glass.addColorStop(.36,tone(4,sat+8,2));
  glass.addColorStop(.76,tone(-12,sat+2));glass.addColorStop(1,tone(-18,sat-1));
  rect(0,0,w,h,metal?glass:tone(4));
  if(metal){
    // Large reflection bands read across a tower instead of repeating in
    // each pane. Three distinct wall assemblies share this daylight.
    for(let i=0;i<6;i++){
      const x=(random()-.2)*w,y=random()*h,span=w*(.18+random()*.5);
      ctx.fillStyle=i%2?'rgba(184,222,248,.12)':'rgba(10,21,37,.18)';
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+span,y+h*.12);
      ctx.lineTo(x+span,y+h*.5);ctx.lineTo(x,y+h*.33);ctx.fill();
    }
    for(let row=0;row<floors;row++){
      const y=crown+row*floor;
      if(form==='ribbon'){
        rect(0,y,w,floor*.47,tone(19,Math.max(3,sat-10)));
        rect(0,y+floor*.42,w,floor*.12,tone(-20));
      }else{
        rect(0,y+floor*.84,w,floor*.16,tone(-8));
        rect(0,y+floor*.82,w,Math.max(.65,floor*.045),tone(form==='fins'?8:0));
      }
      for(let i=0;i<bays;i++){
        const x=i*bay,roll=random();
        if(roll<.2||roll>.93)rect(x+1,y+floor*(form==='ribbon'?.53:.12),bay-2,
          floor*(form==='ribbon'?.46:.69),roll<.2?'rgba(10,17,27,.18)':'rgba(227,202,141,.16)');
        if(form==='ribbon')rect(x,y+floor*.52,Math.max(.6,bay*.06),floor*.48,tone(-17));
      }
    }
    if(form!=='ribbon')for(let i=0;i<bays;i++){
      const x=i*bay,major=i%rhythm===0;
      const thickness=Math.max(.6,bay*(form==='fins'?(major?.20:.095):(major?.075:.035)));
      rect(x,0,thickness,h-base,tone(form==='fins'?21:1,form==='fins'?6:sat));
      if(form==='fins')rect(x+thickness,0,Math.max(.65,thickness*.52),h-base,tone(-24));
    }
  }else{
    const pane=(x,y,ww,hh,arched)=>{
      rect(x-1,y-1,ww+2,hh+2,tone(-17));
      ctx.fillStyle=tone(-27,13,174);
      if(arched){
        ctx.beginPath();ctx.moveTo(x,y+hh);ctx.lineTo(x,y+hh*.26);
        ctx.quadraticCurveTo(x+ww*.5,y-hh*.22,x+ww,y+hh*.26);
        ctx.lineTo(x+ww,y+hh);ctx.fill();
      }else rect(x,y,ww,hh,tone(-26,13,174));
      rect(x+ww*.13,y+hh*.32,ww*.75,hh*.17,'rgba(186,205,220,.23)');
      rect(x+ww*.49,y+hh*.24,.8,hh*.76,tone(-11));
      rect(x-1,y+hh,ww+2,Math.max(.7,floor*.08),tone(22));
    };
    if(['brick','loft','warehouse','brick-fireescape','brownstone'].includes(form))for(let y=0,r=0;y<h-base;y+=Math.max(2.2,floor/5),r++){
      line(0,y,w,y,tone(-7),.55);
      for(let x=(r%2)*bay*.17;x<w;x+=bay*.34)line(x,y,x,y+floor/5,tone(-7),.55);
    }
    for(let row=0;row<floors;row++){
      const y=crown+row*floor;
      if(form==='theatre'&&row>floors*.3&&row<floors*.85)continue;
      if(form==='limestone'||form==='concrete'||row%rhythm===0)
        rect(0,y,w,Math.max(.7,floor*(form==='concrete'?.24:.09)),tone(form==='concrete'?16:-8));
      for(let i=0;i<bays;i++){
        const x=i*bay,pier=(form==='limestone'&&i%rhythm===0)?.32:form==='concrete'?.11:.22;
        const ww=bay*(1-pier*2);
        const industrial=form==='warehouse'||form==='loft';
        pane(x+bay*(industrial?.11:pier),y+floor*.15,industrial?bay*.78:ww,floor*(form==='concrete'?.46:.66),
          (form==='limestone'&&row<2)||form==='terracotta'||form==='castiron');
        if(industrial){
          for(let k=1;k<4;k++)rect(x+bay*.11+bay*.78*k/4,y+floor*.15,.8,floor*.66,tone(-13));
          rect(x+bay*.11,y+floor*.46,bay*.78,1,tone(-13));
        }
        if(form==='castiron'){
          rect(x,y,bay*.10,floor,tone(22));rect(x+bay*.10,y,1,floor,tone(-21));
          rect(x,y+floor*.88,bay,floor*.12,tone(15));
        }
        if(form==='artdeco'){
          rect(x+bay*.02,y,bay*.14,floor,tone(19));rect(x+bay*.84,y,bay*.14,floor,tone(19));
          rect(x+bay*.33,y+floor*.84,bay*.34,floor*.10,tone(-14));
        }
        if(form==='balconies'){
          rect(x+bay*.07,y+floor*.57,bay*.86,floor*.22,'#414849');
          rect(x+bay*.03,y+floor*.82,bay*.94,floor*.11,tone(24));
          for(let k=1;k<6;k++)rect(x+bay*k/6,y+floor*.56,.8,floor*.27,tone(24));
        }
      }
    }
    if(form==='brick-fireescape'||form==='loft'){
      const left=w*.35,right=w*.65;
      for(let row=1;row<floors;row++){
        const y=crown+row*floor;
        rect(left,y,w*.30,Math.max(2,floor*.055),'#262b2b');
        line(left,y-floor*.23,right,y-floor*.23,'#353b3b',1.2);
        for(let k=0;k<8;k++)line(left+w*.30*k/7,y-floor*.23,left+w*.30*k/7,y,'#353b3b',.9);
        const a=row%2?left:right,b=row%2?right:left;
        line(a,y,b,y+floor,'#272d2e',2.5);
        for(let k=1;k<9;k++){const t=k/9;line(a+(b-a)*t-3,y+floor*t,a+(b-a)*t+3,y+floor*t,'#606565',1);}
      }
    }
    if(form==='theatre'){
      const left=w*.12,top=h*.30,band=h*.40;
      rect(left,top,w*.76,band,tone(-15));
      rect(left+w*.018,top+band*.035,w*.724,band*.93,tone(-6));
      for(let i=1;i<5;i++)rect(left+i*w*.152,top+band*.04,1,band*.92,tone(6));
      rect(0,top+band,w,4,tone(22));
    }
    for(const [v,d] of [[.22,-11],[.38,23],[.70,-17],[.84,13]])rect(0,crown*v,w,Math.max(1,crown*.11),tone(d));
  }
  // Individual ground-floor bays: dark display glazing and masonry piers,
  // separated from upper floors by a continuous header and metal sill.
  rect(0,h-base,w,base,tone(metal?-11:11));
  const shops=Math.max(1,Math.round(bays/(metal?2:1.6)));
  for(let i=0;i<shops;i++){
    const cell=w/shops,x=i*cell,edge=cell*(form==='limestone'?.14:.08);
    rect(x+edge,h-base*.79,cell-edge*2,base*.73,tone(-27,14,metal?0:173));
    rect(x+edge+1,h-base*.73,cell-edge*2-2,base*.13,random()>.55?'#939886':'#626e77');
    rect(x+cell*.49,h-base*.79,Math.max(1,cell*.024),base*.73,tone(6));
    rect(x+edge+cell*.10,h-base*.26,cell*.24,base*.12,'rgba(197,170,116,.29)');
    if(['brownstone','castiron','terracotta','brick-fireescape'].includes(form)){
      const awning=['#334a3c','#78352e','#294858','#b8aa84'][i%4];
      rect(x+edge,h-base*.82,cell-edge*2,base*.17,awning);
      for(let k=0;k<6;k++)rect(x+edge+k*(cell-edge*2)/6,h-base*.82,(cell-edge*2)/12,base*.17,'rgba(232,220,193,.25)');
    }
  }
  rect(0,h-base,w,Math.max(1,base*.13),tone(metal?9:16));
  rect(0,h-3,w,3,tone(8));
  for(let i=0;i<1700;i++)rect(random()*w,random()*h,1+random()*1.8,1,
    random()<.5?'rgba(12,14,17,.06)':'rgba(243,236,215,.08)');
}

export function hotelEntranceTexture(renderer,photo){
  const canvas=document.createElement('canvas');
  canvas.width=photo.width;canvas.height=photo.height;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(photo,0,0);
  // Retouch the lettering using bare metal from the same panel. Coordinates
  // are in the original 764 × 508 photograph, directly below the red W.
  ctx.scale(canvas.width/764,canvas.height/508);
  ctx.drawImage(photo,292*canvas.width/764,181*canvas.height/508,
    180*canvas.width/764,3*canvas.height/508,292,156,180,24);
  ctx.font='500 18px sans-serif';ctx.textAlign='center';
  ctx.fillStyle='#fff1d9';ctx.shadowColor='#140f0a';ctx.shadowBlur=2;ctx.shadowOffsetY=1;
  ctx.fillText('W  LONG ISLAND CITY',382,174,220);
  return {texture:renderer.texture(canvas),width:canvas.width,height:canvas.height,indexed:false};
}

export function manhattanPlotFacades(renderer,buildings,catalog=[],cladding=null,{residentLimit=96}={}){
  const descriptions=new Map(),textures=new Map(),used=new Set();
  const blocks=new Map(),catalogWalls=new Map();
  const catalogImages=new Map(catalog.map(item=>{
    const texture=renderer.texture(item.image);renderer.setTextureDetail(texture,0,true);
    return [item.id,{texture,width:item.image.width,height:item.image.height,indexed:false}];
  }));
  const towerArt=manhattanTowerArt(renderer);
  for(const building of buildings)building.wallMaterials.forEach((id,i)=>{
    if(!id.startsWith('plot-'))return;
    const a=building.footprint[i],b=building.footprint[(i+1)%building.footprint.length];
    const useCladding=cladding&&building.parkBIN&&(building.landmarkFacade||building.stories>=16);
    const desc={parkTower:building.parkBIN&&(useCladding||building.landmarkFacade)?{bin:building.parkBIN,tier:building.parkTier,face:i%2}:null,style:building.facadeStyle,stories:building.stories,elevation:building.elevation,
      catalogId:!useCladding&&!building.landmarkFacade&&catalog.length&&(building.catalogEligible??(Math.min(...building.footprint.map(p=>p.progress))>240*256))?nycFacadeChoice(building,catalog).id:null,
      metres:Math.hypot(a.progress-b.progress,a.lateral-b.lateral)*.019};
    if(desc.catalogId){
      const item=catalog.find(r=>r.id===desc.catalogId);
      const repeats=Math.max(1,Math.min(8,Math.round(desc.metres/(item.bays*3.2))));
      // The shader reads the original elevation directly. Pack the target floor
      // count, source floor count and horizontal repeats in the material field.
      const floors=Math.max(1,Math.min(45,desc.stories??item.floors));
      const layout=512+floors*512+item.floors*8+repeats-1;
      catalogWalls.set(id,{...catalogImages.get(item.id),layout});
      return;
    }
    descriptions.set(id,desc);
    const station=building.geographic?.station;
    const first=station??Math.min(...building.footprint.map(p=>p.progress/256));
    const last=station??Math.max(...building.footprint.map(p=>p.progress/256));
    for(let block=Math.floor(first/16);block<=Math.floor(last/16);block++){
      if(!blocks.has(block))blocks.set(block,new Set());
      blocks.get(block).add(id);
    }
  });
  // The event's own LED artwork on the TSX crown. The real 47th Street
  // Palace side and tower above it use separate photographs.
  function tsxCrown(){
    const width=768,height=448,canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#140e33';ctx.fillRect(0,0,width,height);
    const light=ctx.createLinearGradient(50,height,650,0);
    light.addColorStop(0,'#3e12ca');light.addColorStop(.46,'#f22773');light.addColorStop(.73,'#ff6631');light.addColorStop(1,'#ffd073');
    for(let i=0;i<6;i++){
      const x=i*119-135;
      ctx.fillStyle=light;ctx.beginPath();
      ctx.moveTo(x,448);ctx.lineTo(x+106,448);ctx.lineTo(x+369,0);ctx.lineTo(x+310,0);ctx.fill();
    }
    ctx.fillStyle='#120e32';ctx.fillRect(0,68,width,218);
    ctx.fillStyle='#f8eaff';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='900 152px sans-serif';ctx.fillText('TSX',width*.55,163);
    ctx.font='700 33px sans-serif';ctx.fillText('B R O A D W A Y',width*.55,251);
    for(let y=1;y<height;y+=3){ctx.fillStyle='rgba(18,8,34,.16)';ctx.fillRect(0,y,width,1);}
    ctx.strokeStyle='#242038';ctx.lineWidth=6;ctx.strokeRect(0,0,width,height);
    const texture=renderer.texture(canvas);
    renderer.setTextureDetail(texture,0,true);
    return {texture,width,height,indexed:false};
  }
  function duffyFrontage(id){
    const width=512,height=id==='1557-broadway-led'?192:384,canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');
    const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
    const label=(value,x,y,font,c)=>{
      ctx.font=font;ctx.textAlign='center';ctx.fillStyle=c;ctx.fillText(value,x,y);
    };
    if(id==='1557-broadway-led'){
      rect(0,0,width,height,'#111521');
      rect(7,7,498,178,'#9e161b');
      rect(11,123,490,58,'#e24726');
      label('LONG ISLAND CITY',width/2,98,'900 44px sans-serif','#fff1d4');
      label('TIMES SQUARE',width/2,157,'700 28px sans-serif','#fff0bc');
      for(let y=2;y<height;y+=4)rect(8,y,width-16,1,'rgba(43,11,18,.23)');
    }else if(id==='1557-grand-slam'){
      rect(0,0,width,height,'#272a2d');
      rect(0,5,width,19,'#a09a86');
      rect(6,31,500,82,'#15171d');
      label('GRAND SLAM',width/2,92,'900 55px sans-serif','#f85b36');
      for(let i=0;i<7;i++){
        const x=i*73;
        rect(x+4,120,66,249,'#2e4146');
        rect(x+8,128,60,7,'#f4d695');
        rect(x+7,155,62,74,i%3===0?'#54636e':'#584232');
        for(let j=0;j<4;j++){
          rect(x+12,237+j*22,51,2,'#ca9c66');
          for(let k=0;k<3;k++)rect(x+17+k*16,221+j*22,7,15,['#c84c40','#e0c6a3','#566b8e'][(i+j+k)%3]);
        }
        rect(x+36,120,2,248,'#8f938b');
      }
      rect(0,362,width,22,'#24282c');
    }else{
      // Blue vertical fins and the red W over the entrance canopy on W 47th.
      rect(0,0,width,height,'#293e55');
      for(let i=0;i<43;i++){
        const x=i*12,y=(i%7)*4;
        rect(x,0,4,275,['#7e9baa','#9bb0c1','#536e83'][i%3]);
        rect(x+5,y,1,262,'#adc3d2');
      }
      for(const [a,b,c] of [[0,150,90],[180,302,225],[331,485,410]]){
        ctx.fillStyle='#793243';ctx.beginPath();ctx.moveTo(a,135);ctx.lineTo(b,70);ctx.lineTo(c,164);ctx.fill();
      }
      rect(0,253,width,131,'#29363a');
      for(let i=0;i<9;i++){
        const x=i*57;rect(x+2,266,53,97,'#1b3038');
        rect(x+5,282,46,6,i%2?'#b48759':'#736f67');
        rect(x+4,336,47,10,'#6b5140');
      }
      if(id==='1567-w-north'){
        rect(105,253,302,32,'#292734');
        label('W',width/2,232,'800 103px sans-serif','#ec5b61');
        label('W LONG ISLAND CITY  ·  TIMES SQUARE',width/2,276,'600 13px sans-serif','#dfd9ce');
      }else{
        rect(22,245,239,37,'#161923');
        label('DOS CAMINOS',141,270,'700 24px sans-serif','#f0a34b');
      }
      rect(0,370,width,14,'#42484a');
    }
    const texture=renderer.texture(canvas);
    renderer.setTextureDetail(texture,0,true);
    return {texture,width,height,indexed:false};
  }
  const duffyMaterials=new Set(['1557-broadway-led','1557-grand-slam','1567-w-podium','1567-w-north']);
  const get=id=>{
    const wall=catalogWalls.get(id);if(wall)return wall;
    used.add(id);
    // Touch the material in LRU order, without deleting an in-flight texture.
    if(textures.has(id)){const asset=textures.get(id);textures.delete(id);textures.set(id,asset);return asset;}
    if(id==='flatiron-shop'){
      const canvas=document.createElement('canvas');canvas.width=192;canvas.height=128;
      const ctx=canvas.getContext('2d'),glass=ctx.createLinearGradient(0,0,95,128);
      glass.addColorStop(0,'#637578');glass.addColorStop(.42,'#384648');glass.addColorStop(1,'#192326');
      ctx.fillStyle=glass;ctx.fillRect(0,0,192,128);
      ctx.fillStyle='#283234';ctx.fillRect(0,31,192,4);ctx.fillRect(0,119,192,9);
      for(const x of [0,61,126,189]){
        ctx.fillStyle='#282923';ctx.fillRect(x,0,4,128);
        ctx.fillStyle='#99968b';ctx.fillRect(x,0,1,128);
      }
      ctx.fillStyle='#b8ad96';ctx.fillRect(0,0,9,128);ctx.fillRect(0,0,192,8);
      const texture=renderer.texture(canvas);renderer.setTextureDetail(texture,0,true);
      renderer.gl.texParameteri(renderer.gl.TEXTURE_2D,renderer.gl.TEXTURE_WRAP_S,renderer.gl.REPEAT);
      const asset={texture,width:192,height:128,indexed:false};textures.set(id,asset);return asset;
    }
    if(id==='tsx-crown-screen'){
      if(!textures.has(id))textures.set(id,tsxCrown());
      return textures.get(id);
    }
    if(duffyMaterials.has(id)){
      if(!textures.has(id))textures.set(id,duffyFrontage(id));
      return textures.get(id);
    }
    if(textures.has(id))return textures.get(id);
    const architecture=towerArt(id);
    if(architecture){textures.set(id,architecture);return architecture;}
    const record=descriptions.get(id);
    if(!record)return null;
    let seed=2166136261;
    for(const c of id)seed=Math.imul(seed^c.charCodeAt(0),16777619);
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const {style,stories,metres}=record,glass=style==='glass';
    const width=record.elevation?320:192,height=record.elevation?480:320,canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d'),fill=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
    if(record.elevation){
      if(record.parkTower)paintParkTower(ctx,width,height,record,cladding);
      else paintElevation(ctx,width,height,record,random);
      const asset={texture:renderer.texture(canvas),width,height,indexed:false};
      renderer.setTextureDetail(asset.texture,0,true);
      textures.set(id,asset);
      return asset;
    }
    const [hue,sat,light]=({glass:[210,11,39],stone:[39,12,57],brick:[18,21,36],
      brownstone:[24,18,38],metal:[217,6,44]})[style]??[32,12,46];
    const shade=light+random()*14-7,tone=(delta,s=sat)=>`hsl(${hue},${s}%,${shade+delta}%)`;
    fill(0,0,width,height,tone(0));
    for(let i=0;i<1100;i++){
      fill(random()*width,random()*height,1+random()*2,1+random()*3,
        random()<.5?'rgba(20,16,12,.08)':'rgba(240,230,220,.09)');
    }
    const columns=Math.max(1,Math.min(16,Math.round(metres/(glass?2.25:3.8))));
    const floors=Math.max(1,Math.min(44,stories)),floor=height/floors,col=width/columns;
    const border=glass?.09:.19+random()*.12;
    for(let row=0;row<floors;row++){
      const y=row*floor;
      const ground=row===floors-1;
      if(!glass&&row>0)fill(0,y,width,Math.max(1,floor*.075),tone(row%4===0?19:-13));
      for(let c=0;c<columns;c++){
        const x=c*col+col*border,bay=col*(1-2*border);
        const top=y+floor*(ground?.11:glass?.12:.2);
        const pane=floor*(ground?.84:glass?.79:.64);
        fill(x-1,top-1,bay+2,pane+2,tone(glass?12:14));
        const reflection=Math.sin(c*.51+row*.2)*5;
        const tint=random()<.035?`hsl(41,14%,${34+random()*13}%)`:`hsl(${205+random()*14},${8+random()*13}%,${16+random()*10+reflection}%)`;
        fill(x,top,bay,pane,tint);
        const gradient=ctx.createLinearGradient(x,top,x+bay*.2,top+pane);
        gradient.addColorStop(0,'rgba(189,209,224,.34)');
        gradient.addColorStop(.48,'rgba(137,159,171,.07)');
        gradient.addColorStop(1,'rgba(18,23,31,.26)');
        fill(x,top,bay,pane,gradient);
        fill(x,top,bay,Math.max(.6,pane*.08),'rgba(201,217,230,.19)');
        if(bay>5)fill(x+bay*.48,top,1,pane,tone(-10));
        if(!glass&&pane>4)fill(x,top+pane*.64,bay,1,tone(0));
        if(!glass)fill(x-1,top+pane,bay+2,1,tone(16));
      }
    }
    const base=height-floor;
    if(floors>2&&!glass){
      fill(0,base,width,Math.min(5,floor*.16),tone(-10));
      for(let i=0;i<columns;i++)fill(i*col+1,base+floor*.15,Math.max(1,col*.07),floor*.85,tone(11));
    }
    fill(0,0,width,glass?2:4,tone(17));
    const asset={texture:renderer.texture(canvas),width,height,indexed:false};
    renderer.setTextureDetail(asset.texture,0,true);
    textures.set(id,asset);
    return asset;
  };
  // Called after the renderer flushes the frame. New blocks must not keep
  // every previously visited facade resident for the entire 6km course.
  get.endFrame=()=>{
    for(const [id,asset] of textures){
      if(textures.size<=residentLimit)break;
      if(used.has(id)||!id.startsWith('plot-'))continue;
      renderer.textureDetails?.delete(asset.texture);
      renderer.gl.deleteTexture(asset.texture);textures.delete(id);
    }
    used.clear();
  };
  get.residentCount=()=>textures.size;
  // Generate the next block's faces in small idle slices. Turning a corner
  // must not paint and upload dozens of previously hidden facades in one draw.
  let warmStation=-Infinity,warmTask=null,queue=[];
  get.prewarm=station=>{
    if(typeof requestIdleCallback!=='function'||Math.abs(station-warmStation)<4)return;
    warmStation=station;
    const upcoming=new Set();
    for(let block=Math.floor((station-8)/16);block<=Math.floor((station+110)/16);block++)
      for(const key of blocks.get(block)??[])if(!textures.has(key))upcoming.add(key);
    queue=[...upcoming];
    schedule();
  };
  function schedule(){
    if(warmTask!==null||!queue.length||typeof requestIdleCallback!=='function')return;
    warmTask=requestIdleCallback(deadline=>{
      warmTask=null;
      if(deadline.timeRemaining()>1.5||deadline.didTimeout){
        const id=queue.shift();
        if(id&&!textures.has(id))get(id);
      }
      if(queue.length)schedule();
    },{timeout:180});
  }
  return get;
}
