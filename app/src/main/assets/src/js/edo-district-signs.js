// Original printed signs for the two commercial districts. The scene mounts
// these on street furniture or on a tenant's wall, in world coordinates.
export const akibaTenants=[
  ['ラジオ商会','RADIO • HOBBY','#eabf32','#9e2022'],
  ['ゲーム館','GAME CENTER','#b73135','#fff2da'],
  ['音響専門','AUDIO LAB','#1f4a78','#fff3d5'],
  ['電子部品','PARTS CENTER','#e9e4d7','#9c3428'],
  ['模型のお店','HOBBY SHOP','#297d85','#ffe9aa'],
  ['電器本店','ELECTRONICS','#b45827','#fff2d7'],
];
export const tenantUV=i=>[[i/6+.004,.004],[(i+1)/6-.004,.004],[(i+1)/6-.004,.996],[i/6+.004,.996]];
export const flagUV=i=>[[i/3+.005,.005],[(i+1)/3-.005,.005],[(i+1)/3-.005,.995],[i/3+.005,.995]];
export function districtSignMaterials(renderer){
  const make=(width,height,draw)=>{
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    draw(canvas.getContext('2d'));
    const texture=renderer.texture(canvas);
    renderer.setTextureDetail(texture,0,true);renderer.perspectiveTextures.add(texture);
    return {texture};
  };
  const type='"Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';
  const letters=(g,word,x,start,end,size,maxWidth)=>{
    g.font='bold '+size+'px '+type;
    [...word].forEach((letter,i)=>g.fillText(letter,x,start+(end-start)*(i+.5)/word.length,maxWidth));
  };
  const tenants=make(768,512,g=>{
    akibaTenants.forEach(([name,foot,paper,ink],i)=>{
      const x=i*128;
      g.fillStyle='#535752';g.fillRect(x,0,128,512);
      g.fillStyle=paper;g.fillRect(x+3,3,122,506);
      for(let y=5;y<504;y+=4){g.fillStyle='rgba(60,50,40,.045)';g.fillRect(x+4,y,120,1);}
      g.textAlign='center';g.textBaseline='middle';g.fillStyle=ink;
      letters(g,name,x+64,37,420,95,109);
      g.fillStyle=ink;g.fillRect(x+7,427,114,60);g.fillStyle=paper;
      g.font='bold 19px sans-serif';g.fillText(foot,x+64,459,106);
    });
  });
  const flags=make(384,170,g=>{
    const graphics=[['#3b536b','#ede5d3','電気街'],['#a63835','#f7edd6','秋葉原'],['#55716a','#f6e0a3','春まつり']];
    graphics.forEach(([paper,ink,word],i)=>{
      const x=i*128;g.fillStyle=paper;g.fillRect(x,0,128,170);
      const fold=g.createLinearGradient(x,0,x+128,6);
      fold.addColorStop(0,'#0003');fold.addColorStop(.42,'#fff1');fold.addColorStop(.8,'#0001');fold.addColorStop(1,'#fff2');
      g.fillStyle=fold;g.fillRect(x,0,128,170);
      g.textAlign='center';g.textBaseline='middle';g.fillStyle=ink;
      g.font='bold 15px sans-serif';g.fillText('AKIHABARA',x+64,18,111);
      letters(g,word,x+65,38,150,35,96);
      g.fillRect(x+18,154,92,1.5);
    });
  });
  const gate=make(512,74,g=>{
    const band=g.createLinearGradient(0,0,0,74);
    band.addColorStop(0,'#af6f86');band.addColorStop(.13,'#71394f');band.addColorStop(.74,'#98466b');band.addColorStop(1,'#462b39');
    g.fillStyle=band;g.fillRect(0,0,512,74);g.fillStyle='#f7ebdb';g.textAlign='center';g.textBaseline='middle';
    g.font='bold 40px '+type;g.fillText('渋谷センター街',256,30,460);
    g.font='bold 14px sans-serif';g.fillText('S H I B U Y A   C E N T E R – G A I',256,60,470);
  });
  const signals=make(192,64,g=>{
    const lenses=[['#232b23','#17201b'],['#ffef69','#dc940b'],['#ff875f','#dd261c']];
    lenses.forEach(([face,rim],i)=>{
      const cx=i*64+32,cy=32;
      g.save();g.beginPath();g.ellipse(cx,cy,30,29,0,0,Math.PI*2);g.clip();
      const fill=g.createRadialGradient(cx-5,cy-3,2,cx,cy,30);
      fill.addColorStop(0,face);fill.addColorStop(1,rim);g.fillStyle=fill;g.fillRect(cx-32,0,64,64);
      g.fillStyle='#120f142f';
      for(let y=4;y<62;y+=4)for(let x=4+(y%8?2:0);x<62;x+=4)g.fillRect(i*64+x,y,1.4,1.4);
      g.restore();
    });
  });
  const radioMarket=make(768,128,g=>{
    const finish=g.createLinearGradient(0,0,0,128);
    finish.addColorStop(0,'#485357');finish.addColorStop(.07,'#c6c4ae');
    finish.addColorStop(.12,'#eee9d6');finish.addColorStop(.92,'#e6dec8');
    finish.addColorStop(1,'#646760');
    g.fillStyle=finish;g.fillRect(0,0,768,128);
    g.fillStyle='#852e2c';g.fillRect(8,17,12,92);
    g.textAlign='center';g.textBaseline='middle';g.fillStyle='#a03029';
    g.font='bold 65px '+type;g.fillText('秋葉原ラジオセンター',386,58,720);
    g.font='bold 16px '+type;g.fillStyle='#3b4744';
    g.fillText('電 子 部 品   ・   無 線   ・   オ ー デ ィ オ',383,101);
  });
  return {'akiba-tenants':tenants,'akiba-flags':flags,'shibuya-arch':gate,'junction-lenses':signals,'radio-market':radioMarket,
    ...shibuyaDisplays(make,type)};
}

function shibuyaDisplays(make,type){
  const cityVision=make(640,256,g=>{
    const panel=g.createLinearGradient(0,0,640,20);
    panel.addColorStop(0,'#dbe1e2');panel.addColorStop(.52,'#f5eee8');panel.addColorStop(1,'#dadcdb');
    g.fillStyle='#303b43';g.fillRect(0,0,640,256);
    g.fillStyle=panel;g.fillRect(5,5,630,245);
    g.textBaseline='middle';g.textAlign='center';g.fillStyle='#303139';
    g.font='18px '+type;g.fillText('渋谷スクランブル交差点から',320,78);
    g.font='bold 64px Arial,sans-serif';g.fillStyle='#b8474d';g.fillText('LIVE',217,132);
    g.fillStyle='#343639';g.fillText('JAPAN',399,132);
    g.font='14px Arial,sans-serif';g.fillText('SHIBUYA CITY VISION',320,180);
    for(let x=46;x<640;x+=46){g.fillStyle='#7377773a';g.fillRect(x,5,1.3,245);}
    for(let y=15;y<250;y+=4){g.fillStyle='#5c63700e';g.fillRect(5,y,630,1);}
  });
  const modi=make(768,384,g=>{
    const aluminum=g.createLinearGradient(0,0,768,10);
    aluminum.addColorStop(0,'#a3a8af');aluminum.addColorStop(.34,'#e5e3de');aluminum.addColorStop(.75,'#e0e1df');aluminum.addColorStop(1,'#959fa7');
    g.fillStyle=aluminum;g.fillRect(0,0,768,384);
    for(let x=6;x<768;x+=38){g.fillStyle='#65696d30';g.fillRect(x,0,1,384);}
    g.strokeStyle='#262931';g.lineWidth=8;g.beginPath();g.moveTo(289,139);g.lineTo(289,80);g.quadraticCurveTo(379,172,470,80);g.lineTo(470,139);g.stroke();
    g.fillStyle='#282b31';g.textBaseline='middle';g.textAlign='center';
    g.font='bold 82px Arial,sans-serif';g.fillText('MODI',384,224);g.font='bold 20px Arial,sans-serif';g.fillText('OIOI GROUP',384,283);
  });
  const roofPair=make(512,256,g=>{
    for(const [i,color] of ['#558e9b','#ce8593'].entries()){
      const x=i*256;
      g.fillStyle='#44494a';g.fillRect(x,0,256,256);
      g.fillStyle=color;g.fillRect(x+4,5,248,247);
      g.fillStyle='#f5eee5';g.textAlign='center';g.textBaseline='middle';
      g.font='bold 20px '+type;g.fillText('のどに、うるおい',x+128,61);
      g.font='bold 60px '+type;g.fillText('龍角散',x+128,122);
      g.font='bold 32px '+type;g.fillText('ダイレクト',x+128,176);
      for(let y=7;y<249;y+=5){g.fillStyle='#4b3c3512';g.fillRect(x+4,y,248,1);}
    }
  });
  return {'shibuya-city-vision':cityVision,'shibuya-modi-crown':modi,'shibuya-roof-pair':roofPair};
}
