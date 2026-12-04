import {addHudsonBuilding} from './nyc-hudson-architecture.js?v=1.49';
// Geographically placed skyline silhouettes. These are authored race-view
// reconstructions, not photogrammetry. Sources: KPF One Vanderbilt, WSP 53W53,
// Skyscraper Museum Chrysler, and mapped NYC building sites.
export const skylineLandmarks=[
  ['53-west-53','53 West 53',40.76161,-73.97850,320,31,44,'glass'],
  ['chrysler','Chrysler Building',40.75165,-73.97531,319,63,53,'stone'],
  ['one-vanderbilt','One Vanderbilt',40.75307,-73.97855,427,68,62,'glass'],
  ['432-park','432 Park Avenue',40.76157,-73.97183,425.5,28.5,28.5,'stone'],
  ['metlife','MetLife Building',40.75344,-73.97677,246.3,91,49,'office'],
  ['30-rock','30 Rockefeller Plaza',40.75908,-73.97951,260,62,29,'stone'],
  ['bank-america','Bank of America Tower',40.75573,-73.98496,366,64,52,'glass'],
  ['new-york-times','New York Times Building',40.75622,-73.99028,318.8,55,46,'office'],
  ['30-hudson','30 Hudson Yards',40.7539463,-74.0005900,395,64,62,'glass'],
  ['10-hudson','10 Hudson Yards',40.7526859,-74.0015398,272.8,59,61,'glass'],
  ['35-hudson','35 Hudson Yards',40.7546479,-74.0022556,304.8,48,41,'stone'],
  ['citigroup','601 Lexington Avenue',40.75800,-73.97030,278.9,48,48,'office'],
  ['bloomberg','731 Lexington Avenue',40.76170,-73.96820,246,45,42,'glass'],
  ['grand-central','Grand Central Terminal',40.75275,-73.97722,39,91,88,'stone'],
  ['equitable','Equitable Building / 120 Broadway',40.70815,-74.01147,164,94,50,'stone'],
  ['70-pine','70 Pine Street',40.70656,-74.00770,290,38,34,'stone'],
  ['40-wall','40 Wall Street',40.70690,-74.00940,283,45,37,'stone'],
  ['20-exchange','20 Exchange Place',40.70540,-74.00950,226.5,39,35,'stone'],
  ['15-hudson','15 Hudson Yards',40.7534504,-74.0032870,278.6,49,47,'glass'],
  ['50-hudson','50 Hudson Yards',40.7545193,-74.0001188,308.2,79,65,'glass'],
  ['55-hudson','55 Hudson Yards',40.7552307,-74.0017618,237.4,59,54,'office'],
  ['one-manhattan-west','One Manhattan West',40.7527354,-73.9976913,303.3,57,65,'glass'],
  ['two-manhattan-west','Two Manhattan West',40.7520404,-73.9980955,285,54,65,'glass'],
  ['270-park','270 Park Avenue',40.7559783,-73.9759677,423.1,80,54,'office'],
  ['425-park','425 Park Avenue',40.7604553,-73.9710546,273.4,41,47,'glass'],
  ['520-park','520 Park Avenue',40.7640615,-73.9699935,237.7,29,32,'stone'],
  ['metlife-clock','Metropolitan Life Clock Tower',40.7408385,-73.9869306,213.4,23,23,'stone'],
  ['metlife-north','Metropolitan Life North Building',40.7415110,-73.9864869,137,102,85,'stone'],
  ['new-york-life','New York Life Building',40.7427465,-73.9855822,187.5,112,75,'stone'],
  ['penn-one','PENN 1',40.7510985,-73.9919723,229,106,43,'office'],
];

export function addSkylineLandmarks({site,box,loft,quad}){
  const authored=[];
  for(const [key,,lat,lon,height,width,depth,skin] of skylineLandmarks){
    const [x,z]=site(lat,lon),id='landmark-'+key,angle=.506;
    authored.push([x,z]);
    const ring=(y,w=width,d=depth,shift=0)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>
      [x+Math.cos(angle)*(a*w/2+shift)-Math.sin(angle)*b*d/2,y,z+Math.sin(angle)*(a*w/2+shift)+Math.cos(angle)*b*d/2]);
    const tier=(lo,hi,w=width,d=depth,material=skin,shift=0)=>loft(ring(lo,w,d,shift),ring(hi,w,d,shift),material,id);
    if(addHudsonBuilding({key,x,z,height,width,depth,id,loft,quad,box,angle}))continue;
    if(key==='270-park'){
      const levels=[[18,103,1],[103,219,.85],[219,293,.70],[293,361,.54],[361,411,.37],[411,height,.25]];
      for(const [lo,hi,s] of levels)tier(lo,hi,width*s,depth*s);
      for(const u of [-27,-9,9,27]){
        const local=(a,y,v)=>[x+Math.cos(angle)*a-Math.sin(angle)*v,y,z+Math.sin(angle)*a+Math.cos(angle)*v];
        for(const s of [-1,1])quad([local(u-1.8,18,s*depth/2),local(u+1.8,18,s*depth/2),
          local(u*.45+1.8,103,s*depth/2),local(u*.45-1.8,103,s*depth/2)],[.44,.34,.22,1],null,id);
      }
    }else if(key==='metlife-clock'){
      tier(2,145);tier(145,166,width*1.12,depth*1.12);tier(166,183,width*.85,depth*.85);
      loft(ring(183,width*.94,depth*.94),ring(205,2.2,2.2),'masonry',id);tier(205,height,2.3,2.3,'stone');
      for(const side of [-1,1]){
        const point=(u,y,v)=>[x+Math.cos(angle)*u-Math.sin(angle)*v,y,z+Math.sin(angle)*u+Math.cos(angle)*v];
        for(let k=0;k<24;k++){
          const a=k*Math.PI/12,b=(k+1)*Math.PI/12;
          quad([point(0,153,side*(depth*.56+.1)),point(4*Math.cos(a),153+4*Math.sin(a),side*(depth*.56+.1)),
            point(4*Math.cos(b),153+4*Math.sin(b),side*(depth*.56+.1)),point(0,153,side*(depth*.56+.1))],
            [.86,.84,.73,1],null,id);
        }
        quad([point(-.3,153,side*(depth*.56+.2)),point(.3,153,side*(depth*.56+.2)),
          point(.3,156,side*(depth*.56+.2)),point(-.3,156,side*(depth*.56+.2))],[.16,.18,.17,1],null,id);
      }
    }else if(key==='new-york-life'){
      for(const [lo,hi,s] of [[2,62,1],[62,100,.78],[100,132,.55],[132,153,.34]])tier(lo,hi,width*s,depth*s);
      const octagon=(y,w,d)=>Array.from({length:8},(_,i)=>{
        const a=i*Math.PI/4;return [x+Math.cos(a)*w/2,y,z+Math.sin(a)*d/2];
      });
      const low=octagon(153,35,34),high=octagon(height,.5,.5);
      for(let i=0;i<8;i++)quad([low[i],low[(i+1)%8],high[(i+1)%8],high[i]],
        [.70+(i%3)*.05,.53+(i%3)*.04,.20,1],null,id);
    }else if(key==='425-park'){
      tier(2,40);tier(40,127,width*.86,depth*.92);tier(127,244,width*.72,depth*.82);
      for(const shift of [-12,0,12])tier(244,height,2.3,depth*.66,'stone',shift);
    }else if(key.endsWith('manhattan-west')){
      tier(2,22,width*1.14,depth*1.1);
      const a=ring(22),b=ring(height,width*.88,depth*.91,4);
      for(const r of [a,b])for(const i of [0,1,2,3]){
        const corner=r[i],next=r[(i+1)%4];r[i]=corner.map((v,k)=>v*.96+next[k]*.04);
      }
      loft(a,b,'glass',id);
    }else if(['50-hudson','55-hudson','penn-one','metlife-north'].includes(key)){
      tier(2,28,width*1.04,depth*1.04);tier(28,height-8);tier(height-8,height,width*.92,depth*.92);
      if(key==='50-hudson')for(const h of [104,198,285])tier(h,h+3,width*1.015,depth*1.015,'stone');
    }else if(key==='520-park'){
      for(const [lo,hi,s] of [[2,34,1],[34,170,.8],[170,213,.66],[213,230,.49],[230,height,.33]])tier(lo,hi,width*s,depth*s);
    }else if(key==='53-west-53'){
      const levels=[[2,width,depth,0],[46,width,depth,0],[143,27,36,2],[236,20,25,5],[285,12,16,8],[320,.6,1,12]];
      for(let i=1;i<levels.length;i++){
        const [a,w,d,s]=levels[i-1],[b,ww,dd,ss]=levels[i];
        const low=ring(a,w,d,s),high=ring(b,ww,dd,ss);
        loft(low,high,'nouvel',id);
        // The visible diagonal structural web is part of the facade, not
        // an arbitrary triangle painted onto an ordinary rectangular tower.
        for(let face=0;face<4;face++){
          const next=(face+1)%4;
          for(const reverse of [false,true]){
            const p=low[reverse?next:face],q=high[reverse?face:next];
            const dx=(low[next][0]-low[face][0]),dz=(low[next][2]-low[face][2]),l=Math.hypot(dx,dz)||1;
            const offset=[dx/l*.68,0,dz/l*.68];
            quad([p.map((v,k)=>v-offset[k]),p.map((v,k)=>v+offset[k]),q.map((v,k)=>v+offset[k]),q.map((v,k)=>v-offset[k])],
              [.23,.25,.26,1],null,id);
          }
        }
      }
    }else if(key==='chrysler'){
      for(const [lo,hi,s] of [[2,70,1],[70,142,.72],[142,185,.55],[185,215,.47]])tier(lo,hi,width*s,depth*s);
      const crown=[[215,15.6],[228,14],[240,12.4],[251,10.7],[262,8.6],[272,6.1],[282,3.1]];
      const round=(y,r)=>Array.from({length:12},(_,i)=>{
        const t=i*Math.PI/6;return [x+Math.cos(t)*r,y,z+Math.sin(t)*r];
      });
      for(let i=0;i<crown.length-1;i++){
        const [lo,r]=crown[i],[hi,rr]=crown[i+1];
        loft(round(lo,r),round(hi,rr),'office',id);
        for(let k=0;k<12;k++){
          const a=k*Math.PI/6,b=a+.13;
          quad([[x+Math.cos(a)*r,lo+2,z+Math.sin(a)*r],
            [x+Math.cos(b)*r,lo+2,z+Math.sin(b)*r],[x+Math.cos(a+.065)*rr,hi-2,z+Math.sin(a+.065)*rr],
            [x+Math.cos(a+.065)*rr,hi-2,z+Math.sin(a+.065)*rr]],[.17,.23,.27,1],null,id);
        }
      }
      tier(282,292,4.6,4.6,'office');tier(292,319,.8,.8,'office');
    }else if(key==='one-vanderbilt'){
      const levels=[[2,60,1],[60,202,.86],[202,304,.69],[304,349,.49],[349,386,.26],[386,396,.09]];
      for(const [a,b,s] of levels)tier(a,b,width*s,depth*s,skin,(1-s)*7);
      tier(396,height,1,1,'office',6);
    }else if(key==='432-park'){
      let previous=2;
      for(const h of [91,157,223,289,355,height]){
        tier(previous,h-7);tier(h-7,h,width,depth,'ink');previous=h;
      }
    }else if(key==='citigroup'){
      tier(20,230);loft(ring(230),ring(height).map((p,i)=>[p[0],p[1]-(i<2?39:0),p[2]]),skin,id);
      for(const s of [-1,1])box(x+s*16,z,6,6,2,20,'stone',id,angle);
    }else if(key==='grand-central'){
      tier(2,24);tier(24,29,width*.83,depth*.83);tier(29,33,width*.5,depth*.5,'masonry');
      box(x,z,13,8,33,height,'stone',id,angle);
      const p=(u,y,v=-depth/2-.12)=>[x+Math.cos(angle)*u-Math.sin(angle)*v,y,z+Math.sin(angle)*u+Math.cos(angle)*v];
      const face=(a,b,c,d,color)=>quad([p(...a),p(...b),p(...c),p(...d)],color,null,id);
      const stone=[.75,.70,.58,1],glass=[.14,.24,.23,1],bronze=[.50,.45,.28,1];
      for(const u of [-27,0,27]){
        face([u-8,3],[u+8,3],[u+8,15],[u-8,15],glass);
        for(let k=0;k<16;k++){
          const a=k*Math.PI/16,b=(k+1)*Math.PI/16;
          face([u,15],[u+8*Math.cos(a),15+8*Math.sin(a)],[u+8*Math.cos(b),15+8*Math.sin(b)],[u,15],glass);
        }
        for(let j=-6;j<=6;j+=2)face([u+j-.13,3,-depth/2-.18],[u+j+.13,3,-depth/2-.18],
          [u+j+.13,15+Math.sqrt(64-j*j),-depth/2-.18],[u+j-.13,15+Math.sqrt(64-j*j),-depth/2-.18],bronze);
      }
      for(const u of [-39,-16,-12,12,16,39]){
        face([u-1.4,3,-depth/2-.45],[u+1.4,3,-depth/2-.45],[u+1.2,24,-depth/2-.45],[u-1.2,24,-depth/2-.45],stone);
      }
      face([-45,24,-depth/2-.8],[45,24,-depth/2-.8],[45,25,-depth/2-.8],[-45,25,-depth/2-.8],stone);
      // Clock and the central sculptural silhouette distinguish the terminal
      // from a generic box without putting a facade image on the street.
      for(let k=0;k<24;k++){
        const a=k*Math.PI/12,b=(k+1)*Math.PI/12;
        face([0,32,-depth/2-.3],[2.8*Math.cos(a),32+2.8*Math.sin(a),-depth/2-.3],
          [2.8*Math.cos(b),32+2.8*Math.sin(b),-depth/2-.3],[0,32,-depth/2-.3],bronze);
      }
      face([-.12,32,-depth/2-.4],[.12,32,-depth/2-.4],[.12,34,-depth/2-.4],[-.12,34,-depth/2-.4],stone);
      face([0,31.9,-depth/2-.4],[1.8,32.9,-depth/2-.4],[1.7,33.1,-depth/2-.4],[0,32.1,-depth/2-.4],stone);
      for(const u of [-5,0,5]){
        face([u-1.5,34],[u+1.5,34],[u+.8,37],[u-.8,37],stone);
        box(p(u,0)[0],p(u,0)[2],1.3,1.3,37,38.5,'stone',id,angle);
      }
    }else if(key==='metlife'){
      tier(2,26,width*1.04,depth*1.25);tier(26,233);tier(233,height,width*.85,depth*.9);
    }else if(key==='30-rock'){
      // Long limestone slab with a terraced observation roof and shallow side setbacks.
      for(const [lo,hi,w,d,shift] of [[2,38,92,46,0],[38,66,82,38,2],[66,177,78,32,3],
        [177,208,72,30,5],[208,229,62,28,6],[229,248,52,26,8],[248,256,43,21,8],[256,height,31,14,8]])
        tier(lo,hi,w,d,'rockefeller',shift);
    }else if(key==='equitable'){
      // The light courts separate two full-height wings above a common base.
      tier(2,44);const c=Math.cos(angle),s=Math.sin(angle);
      for(const t of [-1,1]){
        const offset=t*depth*.34,px=x-s*offset,pz=z+c*offset;
        box(px,pz,width,depth*.32,44,149,'stone',id,angle);
        box(px,pz,width*1.015,depth*.34,149,153,'stone',id,angle);
        box(px,pz,width*.96,depth*.28,153,height,'stone',id,angle);
      }
      tier(44,157,width*.34,depth*.54);
    }else if(['70-pine','40-wall','20-exchange','35-hudson'].includes(key)){
      for(const [a,b,s] of [[2,height*.35,1],[height*.35,height*.65,.83],[height*.65,height*.86,.61],[height*.86,height*.96,.39]])tier(a,b,width*s,depth*s);
      tier(height*.96,height,width*.11,depth*.11,key==='40-wall'?'masonry':'stone');
    }else if(key==='bank-america'||key==='new-york-times'){
      tier(2,height*.73);loft(ring(height*.73),ring(height*.88,width*.62,depth*.7,7),skin,id);
      tier(height*.88,height,1.1,1.1,'office',7);
    }else{
      tier(2,height*.82);loft(ring(height*.82),ring(height,width*.55,depth*.71,8),skin,id);
      if(key==='30-hudson'){
        const base=ring(335),tip=[base[1][0]+18,335,base[1][2]+7];
        quad([base[0],base[1],tip,tip],[.55,.64,.67,1],null,id);
      }
    }
  }
  return authored;
}
