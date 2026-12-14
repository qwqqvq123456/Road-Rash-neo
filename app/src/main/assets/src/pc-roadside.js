// ROADRASH.EXE 451a90 ->451b60/451e20 ->451cb0 ->44b5f0/44b630.
// RROB's regular roadside stream is independent from randomized RHZD hazards.
import {createCombatRandom} from './pc-combat.js?v=city-feedback28';
export function decodeRoadsideWord(word){
 const duration=word>>>24&15,wide=!!(word&0x20000000),n=word&15;
 const spacing=duration===0?((word&0xf000)>>>8)+n:n;
 return {word:word>>>0,alternate:!!(word&0x80000000),mirror:!!(word&0x40000000),side:word>>>28&1,
  key:word>>>16&255,randomSpacing:!!(word&0x800),copies:(word>>>8&7)+1,size:word>>>4&15,
  duration,stride:duration?(word>>>12&15)+1:1,spacing:wide?(duration?(spacing+4)*256:(spacing+32)*32):spacing*(duration?64:8)};
}
export function sourceRoadsideActors(data,courseId,route,{families,heightAt=()=>0,random=createCombatRandom(1)}={}){
 const course=data.courses?.[courseId];if(!course)return [];
 let base=0;const actors=[],resident=[null,null,null,null];
 for(const segmentId of route.segments){
  const seg=course.segments[segmentId];if(!seg)throw Error('Missing RROB segment '+segmentId);
  let start=0,record=0,end=-1,entry=null,nextLoad=0;
  const loads=seg.loads.filter(x=>x.action===1).map((x,i)=>({...x,order:i})).sort((a,b)=>a.position-b.position||a.order-b.order);
  for(let local=0;local<seg.length;local++){
   while(nextLoad<loads.length&&loads[nextLoad].position<=local){const l=loads[nextLoad++];resident[l.group]=l.familyId;}
   if(local>end){if(record>=seg.words.length)break;start=local;entry=decodeRoadsideWord(seg.words[record++]);end=start+entry.duration*entry.stride;}
   const node=base+local;if((local-start)%entry.stride||(entry.key&63)===63)continue;
   const family=(families?.[node]??resident)[entry.key>>>6],model=data.ordinaryModels?.[family+':'+(entry.key&63)];
   if(!model)continue;
   const side=entry.alternate&&((local-start)&1)===0?1-entry.side:entry.side;
   let lateral=side?route.surface[node*6]-entry.spacing+224:route.surface[node*6+1]+entry.spacing-224;
   for(let copy=0;copy<entry.copies;copy++){
    const sampledHeight=heightAt(node,lateral),ground=sampledHeight>998?0:sampledHeight;
    actors.push({id:`rrob-${segmentId}-${local}-${copy}`,kind:'roadside',progress:node*256+128,lateral:lateral*256,
     height:ground*256,roadRoute:route,model,mirror:entry.mirror,sourceScale:entry.size*64,
     source:{course:courseId,segmentId,localSample:local,record:record-1,sourceOffset:seg.sourceOffset+20+(record-1)*4,word:entry.word,side},contact:{type:0},collisionUnresolved:true});
    const step=entry.randomSpacing?Math.floor(entry.spacing/2)+random()%(entry.spacing-Math.floor(entry.spacing/2)+1):entry.spacing;
    lateral+=side?-step:step;
   }
  }
  base+=seg.length;
 }
 return actors;
}
export function roadsideSprite(actor){
 const image=actor?.model?.slots?.[2];return image?.file?{...image,sourceScale:actor.sourceScale??512,mirror:!!actor.mirror,flags:actor.mirror?1:0}:null;
}
export function roadsideImageFiles(data,actors){return [...new Set((actors??[]).map(a=>roadsideSprite(a)?.file).filter(Boolean))];}
