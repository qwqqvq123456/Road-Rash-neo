// Opaque structure and independent display faces for the Times Square skyline.
const solids = {
  'one-times-frame':['#10191f','#2a3439'],
  'one-times-entry-sign':['#153b33','#275a4c'],
  'skywalk-steel':['#39464b','#63727a'],
  'skywalk-side':['#536b76','#acbcc5'],
  'skywalk-north':['#262938','#7a638c'],
  'skywalk-service':['#1d3139','#4e6570'],
  'one-times-mast':['#333b43','#83929c'],
  'paramount-cap':['#6c6554','#9a9177'],
  'paramount-globe':['#3b5958','#76918a'],
  'astor-drum':['#383a38','#77746b'],
  'astor-metal':['#454542','#86827a'],
};

export function manhattanTowerArt(renderer) {
  return id => {
    const simple = solids[id];
    const towerWall = id === 'one-times-north-braced' || id === 'one-times-broadway-wall';
    const stoneWall = id === 'paramount-limestone';
    const astor=id==='astor-aluminum',clock=id==='paramount-clock'||id==='paramount-clock-side';
    if (!simple && !towerWall && !stoneWall && !astor && !clock && !['one-times-ball','1500-studio-reveal','paramount-44th-base'].includes(id)) return null;
    const canvas = document.createElement('canvas');
    canvas.width = stoneWall ? 768 : 256;
    canvas.height = towerWall || stoneWall ? 1024 : 256;
    const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
    const rect = (x,y,width,height,color) => {
      ctx.fillStyle = color;
      ctx.fillRect(x,y,width,height);
    };
    const circle = (x,y,r,color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x,y,r,0,Math.PI*2);
      ctx.fill();
    };
    const line = (x,y,u,v,width,color) => {
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(u,v);
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    };
    if(astor){
      rect(0,0,w,h,'#50504c');
      for(let i=0;i<8;i++){
        const x=i*32,glass=ctx.createLinearGradient(x,0,x+30,0);
        glass.addColorStop(0,'#202a2e');glass.addColorStop(.58,i%3===1?'#556569':'#36454a');
        glass.addColorStop(1,'#253239');
        rect(x+3,0,26,h,glass);rect(x,0,3,h,'#aaa59a');rect(x+28,0,2,h,'#727774');
        for(let j=0;j<4;j++){
          const y=j*64;
          rect(x+4,y+4,23,15,'#3b3c38');
          if((i*11+j*7)%11<2)rect(x+7,y+25,16,20,'#877c61');
          rect(x+4,y+61,24,3,'#86847a');
        }
      }
    }else if (towerWall) {
      const broadway = id === 'one-times-broadway-wall';
      const reflected = ctx.createLinearGradient(0,0,w,h*.24);
      reflected.addColorStop(0,broadway?'#6d828a':'#6798ac');
      reflected.addColorStop(.42,broadway?'#54666d':'#416979');
      reflected.addColorStop(.74,broadway?'#a5b3b5':'#a0b8bd');
      reflected.addColorStop(1,broadway?'#8e9a9c':'#364e60');
      rect(0,0,w,h,reflected);
      const bays=broadway?15:9;
      for (let i=0;i<26;i++) {
        const y=i*h/26;
        rect(0,y,w,2,'#293b44');
        rect(0,y+3,w,3,'#8ca6ac');
        for(let bay=0;bay<bays;bay++){
          const shade=((i*17+bay*19+i*bay)%31)/110;
          rect(bay*w/bays+2,y+6,w/bays-2,h/26-6,`rgba(23,43,51,${shade})`);
        }
        if(!broadway&&i%4===2)rect(w*.57,y+12,w*.36,18,'rgba(194,207,209,.37)');
      }
      for (let i=0;i<bays;i++)rect(i*w/bays,0,2,h,'#384d55');
      for (let i=0;!broadway&&i<5;i++){
        line(4,i*218,w-4,i*218+178,6,'#65767b');
        line(4,i*218+8,w-4,i*218+186,2,'#a8bbc1');
      }
      rect(0,0,7,h,'#30434a');
      rect(w-7,0,7,h,'#adc0c6');
    } else if (id === '1500-studio-reveal') {
      rect(0,0,w,h,'#17222a');
      rect(18,0,w-42,h,'#2a3a43');
      rect(22,18,w-46,17,'#485259');
      for(let i=0;i<7;i++){
        rect(25+i*30,45,24,127,i%2?'#141d24':'#293942');
        rect(25+i*30,178,24,65,'#18252d');
        rect(27+i*30,224,20,3,'#52594c');
      }
      rect(0,169,w,8,'#555e62');
      rect(0,242,w,8,'#384044');
    } else if (stoneWall) {
      rect(0,0,w,h,'#a89370');
      const bays=22, floors=15, bayWidth=w/bays, floorHeight=h/floors;
      for(let i=0;i<bays;i++){
        const x=i*bayWidth;
        rect(x,0,bayWidth-2,h,i%4<2?'#af9a75':'#a28d69');
        rect(x+2,0,3,h,'#bdab86');
        for(let j=0;j<floors;j++){
          const y=j*floorHeight;
          rect(x,y+5,bayWidth-3,2,'#746b5d');
          rect(x+7,y+14,bayWidth-14,floorHeight-26,'#665e51');
          rect(x+10,y+16,bayWidth-19,floorHeight-31,
            ['#26363b','#333a38','#47606a','#474238'][(i*3+j*7+i*j)%4]);
          rect(x+11,y+floorHeight-24,bayWidth-21,1,'#8a948b');
          rect(x+bayWidth*.50,y+17,2,floorHeight-32,'#777164');
          rect(x+6,y+floorHeight-13,bayWidth-11,3,'#ae9e80');
          if(j%5===0)rect(x+3,y+floorHeight-7,bayWidth-4,5,'#b0a188');
        }
      }
      let seed=1389;
      for(let i=0;i<14000;i++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        rect(seed%w,(seed>>>14)%h,1,1,seed&128?'#e8d9ba39':'#352a2529');
      }
    } else if (id === 'paramount-44th-base') {
      rect(0,0,w,h,'#766b58');
      rect(0,14,w,9,'#a9997c');
      rect(0,56,w,6,'#99896d');
      for(let i=0;i<12;i++){
        rect(i*22,61,17,175,i%3===0?'#283035':'#292925');
        rect(i*22+2,72,13,57,i%4===0?'#866c41':'#343534');
        rect(i*22,135,17,3,'#8b7d62');
      }
      rect(0,235,w,12,'#5f574b');
    } else if (clock) {
      const side=id==='paramount-clock-side',cy=side?151:118,r=side?70:92;
      rect(0,0,w,h,'#9e8b66');
      rect(10,0,22,h,'#b9a580');
      rect(227,0,18,h,'#76664c');
      for(let i=1;i<8;i++)rect(12,i*32,235,2,'#5e5749');
      circle(128,cy,r+7,'#d5b985');
      circle(128,cy,r,'#352f27');
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6,x=128+r*.77*Math.sin(a),y=cy-r*.77*Math.cos(a);
        ctx.beginPath();
        for(let j=0;j<10;j++){
          const theta=j*Math.PI/5-Math.PI/2,d=j%2?3.2:7.9;
          const p=[x+d*Math.cos(theta),y+d*Math.sin(theta)];
          if(j===0)ctx.moveTo(...p);else ctx.lineTo(...p);
        }
        ctx.closePath();ctx.fillStyle='#f0dba4';ctx.fill();
      }
      line(128,cy,128+r*.5,cy-r*.44,6,'#eadcc1');
      line(128,cy,128-r*.42,cy-r*.24,7,'#eadcc1');
      circle(128,cy,6,'#d8c8a8');
      rect(0,218,w,7,'#a39778');
    } else if (id === 'one-times-ball') {
      const sheen = ctx.createRadialGradient(94,72,5,128,128,115);
      sheen.addColorStop(0,'#ffffff');
      sheen.addColorStop(.63,'#c7dce5');
      sheen.addColorStop(1,'#607989');
      circle(128,128,111,sheen);
      for(let i=0;i<8;i++)for(let j=0;j<8;j++){
        const x=44+i*24,y=44+j*24;
        if(Math.hypot(x-128,y-128)<101)circle(x,y,4,[ '#f9ffff','#bcc9eb','#f1eada'][((i+1)*(j+1))%3]);
      }
    } else {
      const gradient = ctx.createLinearGradient(0,0,w,h*.4);
      gradient.addColorStop(0,simple[0]);
      gradient.addColorStop(.47,simple[1]);
      gradient.addColorStop(1,simple[0]);
      rect(0,0,w,h,gradient);
      for(let i=1;i<6;i++)rect(w*i/6,0,3,h,'rgba(19,25,30,.45)');
      rect(0,0,w,8,'rgba(195,217,227,.30)');
      rect(0,h-9,w,9,'rgba(14,19,22,.55)');
      if(id==='skywalk-north'){
        rect(35,109,186,47,'#4e3586');
        ctx.font='700 17px sans-serif';
        ctx.fillStyle='#fff0ff';
        ctx.textAlign='center';
        ctx.fillText('TIMES SQUARE SKYWALK',128,139);
      }
      if(id==='one-times-entry-sign'){
        rect(0,33,w,190,'#163d33');
        ctx.font='700 20px sans-serif';
        ctx.fillStyle='#e7f1ee';
        ctx.textAlign='center';
        ctx.fillText('ONE TIMES SQUARE',128,134);
      }
    }
    const texture = renderer.texture(canvas);
    renderer.setTextureDetail(texture,0,true);
    if(id.startsWith('astor-')){
      const gl=renderer.gl;
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
    }
    return {texture,width:w,height:h,indexed:false};
  };
}
