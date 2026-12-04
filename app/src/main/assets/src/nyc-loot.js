import {treasures,treasurePools,packageTare,pieceGrams,pieceMassLimits,massBand,weighBag} from './nyc-treasures.js?v=1.92';
import {mapResidentRoad} from './pc-resident-roads.js?v=0.64';

// Playtest values. Shipment tiers are independent of individual item quality.
export const lootRules=Object.freeze({
  hangerCost:30,
  aiCapacity:2,
  sizes:{small:{kg:3,items:5,odds:[60,34,6]},medium:{kg:7,items:7,odds:[42,45,13]},large:{kg:12,items:9,odds:[27,50,23]}},
  brooklynOdds:[0,38,62],
  values:[[40,105],[135,260],[320,620]],
});

const player='player';
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const total=bags=>bags.reduce((sum,bag)=>sum+Math.round(bag.kg*1000),0)/1000;
const {everyday,luxury}=treasurePools;

const luxuryChance=[.11,.30,.62];
const qualityCount=tier=>tier+2;

const typePremium=type=>3*Math.max(0,treasures[type].worth-3);

// Integrate the uniform size and weight rolls over a displayed band, including
// gram rounding. The player and computer bidders use this same reference market.
function poolEvidence(pool,{low,high},knownSize){
  let likelihood=0,premium=0;
  for(const type of pool){
    for(let size=0;size<3;size++){
      if(knownSize!==undefined&&size!==knownSize)continue;
      const [start,end]=pieceMassLimits(type,size);
      const overlap=Math.max(0,Math.min(end,high-.5)-Math.max(start,low-.5));
      const p=overlap/(end-start)/(3*pool.length);
      likelihood+=p;
      premium+=p*typePremium(type);
    }
  }
  return {likelihood,premium};
}

const evidenceCache=new Map();
function tierEvidence(band,size){
  const key=band.low+'-'+size;
  if(!evidenceCache.has(key)){
    const common=poolEvidence(everyday,band,size),lux=poolEvidence(luxury,band,size);
    evidenceCache.set(key,luxuryChance.map(chance=>({
      likelihood:(1-chance)*common.likelihood+chance*lux.likelihood,
      premium:(1-chance)*common.premium+chance*lux.premium,
    })));
  }
  return evidenceCache.get(key);
}

export function rareReferenceRate(bagSize,band){
  const evidence=tierEvidence(band);
  let total=0,rare=0;
  for(const [tier,prior] of lootRules.sizes[bagSize].odds.entries()){
    const weight=prior*evidence[tier].likelihood;
    total+=weight;
    rare+=weight*(qualityCount(tier)-2)/qualityCount(tier);
  }
  return Math.round(100*rare/total);
}

export function estimateAuctionBag(bagSize,publicClues){
  // Each bag has a single hidden shipment tier shared by all its contents.
  const estimates=lootRules.values.map(([min,max])=>(min+max)/2);
  const weights=[...lootRules.sizes[bagSize].odds];
  for(const {band,size,quality} of publicClues){
    const evidence=tierEvidence(band,size);
    for(const [tier,{likelihood,premium}] of evidence.entries()){
      const grades=qualityCount(tier);
      weights[tier]*=likelihood*(quality===undefined?1:quality<grades?1/grades:0);
      if(likelihood)estimates[tier]+=premium/likelihood*(quality===undefined?(grades+1)/2:quality+1);
    }
  }
  const sum=weights.reduce((n,w)=>n+w,0);
  if(!sum)return estimates[0]; // Older imports may use different item distributions.
  return estimates.reduce((n,v,i)=>n+v*weights[i]/sum,0);
}

export function makeLootBag(id,size,random=Math.random,odds=lootRules.sizes[size].odds){
  const items=Math.min(9,lootRules.sizes[size].items+Math.floor(random()*3)-1);
  const roll=random()*100;
  const tier=roll<odds[0]?0:roll<odds[0]+odds[1]?1:2;
  const [minimum,maximum]=lootRules.values[tier];
  const value=minimum+Math.floor(random()*(maximum-minimum+1));
  const contents=Array.from({length:items},()=>{
    const pool=random()<luxuryChance[tier]?luxury:everyday;
    const type=pool[Math.floor(random()*pool.length)],size=Math.floor(random()*3);
    return {type,size,quality:Math.floor(random()*qualityCount(tier)),grams:pieceGrams(type,size,random())};
  });
  const weights=contents.map(item=>treasures[item.type].worth*(1+item.quality)**2*(item.size+2));
  const weight=weights.reduce((sum,n)=>sum+n,0);
  const appraisal=value+contents.reduce((sum,item)=>sum+typePremium(item.type)*(item.quality+1),0);
  let remainder=appraisal;
  for(const [i,item] of contents.entries()){
    item.value=i===items-1?remainder:Math.floor(appraisal*weights[i]/weight);
    remainder-=item.value;
  }
  return weighBag({id,size,tareGrams:packageTare[size],contents,value:appraisal,holder:null,ground:null,opened:false,availableAt:0});
}

function insideRoad(roadRoute,sample,lateral){
  const offset=clamp(sample,0,roadRoute.surface.length/6-1)*6;
  return clamp(lateral,roadRoute.surface[offset]+120,roadRoute.surface[offset+1]-120);
}

export function nycLootSites(data){
  const times=data.landmarks.find(site=>site.id==='times').sample;
  const brooklyn=data.loop.practice['brooklyn-loop']+65;
  const north=data.loop.squareCrossings[1];
  const [primary,...secondary]=data.routeSet.variants;
  const sites=[];
  const add=(sample,lane,size,special=false,split=false)=>{
    const offset=sample*6,progress=sample*256;
    for(const roadRoute of split?[primary,...secondary]:[primary]){
      if(roadRoute!==primary&&mapResidentRoad(primary,roadRoute,progress))continue;
      const left=roadRoute.surface[offset],right=roadRoute.surface[offset+1];
      if(right-left<240)continue;
      const lateral=Math.round(insideRoad(roadRoute,sample,left+(right-left)*lane)*256);
      sites.push({progress,lateral,roadRoute,size,special});
    }
  };
  add(times-49,.55,'small');
  add(times-34,.25,'medium');
  add(times-18,.72,'large');
  add(times+25,.57,'medium',false,true);
  add(times+47,.27,'small',false,true);
  add(brooklyn,.58,'large',true);
  add(north-2,.48,'small');
  add(north+12,.71,'medium');
  add(north+31,.26,'large');
  add(north+53,.59,'medium');
  return sites;
}

function onRoad(location,road){
  const point=mapResidentRoad(location.roadRoute,road,location.progress);
  return point&&{progress:point.progress,lateral:location.lateral+point.lateralDelta};
}

function pickupDistance(bag,actor,previous){
  const spot=bag.ground;
  const current=onRoad(actor,spot.roadRoute);
  if(!current||Math.abs(current.progress-spot.progress)>512)return Infinity;
  const from=previous?onRoad(previous,spot.roadRoute)??current:current;
  const travel=current.progress-from.progress;
  const t=travel&&Math.abs(travel)<256?clamp((spot.progress-from.progress)/travel,0,1):1;
  const dz=from.progress+travel*t-spot.progress;
  const dx=(from.lateral+(current.lateral-from.lateral)*t-spot.lateral)/256;
  return Math.abs(dz)<=58&&Math.abs(dx)<=100?Math.hypot(dx,dz):Infinity;
}

export class NYCLootRun {
  constructor(sites,{hanger=false,carriers=[],random=Math.random}={}){
    this.hanger=hanger;
    const special=sites.find(site=>site.special);
    this.pursuit=special?{roadRoute:special.roadRoute,progress:special.progress+9*256}:null;
    this.bags=sites.map(({size,special,...ground},i)=>({
      ...makeLootBag(i+1,size,random,special?lootRules.brooklynOdds:undefined),ground,
    }));
    for(const holder of carriers){
      const id=this.bags.length+1;
      this.bags.push({...makeLootBag(id,'small',random),holder});
    }
    this.previous=new Map();
    this.protectedId=null;
    this.tick=0;
    this.result=null;
    this.notice=null;
  }

  held(id){return this.bags.filter(bag=>bag.holder===id);}
  weight(id){return total(this.held(id));}

  takePursuitTrigger(progress,roadRoute){
    if(!this.pursuit||this.result)return false;
    const point=mapResidentRoad(this.pursuit.roadRoute,roadRoute,this.pursuit.progress);
    if(!point||progress<point.progress||progress>=point.progress+18*256)return false;
    this.pursuit=null;
    return true;
  }

  drop(bag,actor,offset=0){
    const {roadRoute,progress,lateral}=actor;
    const position=clamp(progress,0,roadRoute.surface.length/6*256-1);
    const side=insideRoad(roadRoute,position>>8,lateral/256+offset);
    bag.ground={roadRoute,progress:position,lateral:Math.round(side*256)};
    bag.holder=null;
    bag.availableAt=this.tick+12;
    bag.formerHolder=actor.id;
    bag.formerHolderDelay=this.tick+180;
  }

  step(actors,tick){
    if(this.result)return;
    this.tick=tick;
    const carried=new Map(actors.map(actor=>[actor.id,this.held(actor.id)]));
    for(const actor of actors){
      if(!actor.fallen||actor.dismounted||this.previous.get(actor.id)?.fallen)continue;
      const dropped=carried.get(actor.id).filter(bag=>bag.id!==this.protectedId);
      dropped.forEach((bag,i)=>this.drop(bag,actor,(i-(dropped.length-1)/2)*125));
      if(actor.id===player&&dropped.length)this.notice={type:'lost',count:dropped.length,tick};
    }
    for(const bag of this.bags){
      if(!bag.ground||tick<bag.availableAt)continue;
      let winner=null,best=Infinity;
      for(const actor of actors){
        if(actor.fallen||actor.finished||actor.id===bag.formerHolder&&tick<bag.formerHolderDelay)continue;
        const owned=carried.get(actor.id);
        if(actor.id!==player&&owned.length>=lootRules.aiCapacity)continue;
        const distance=pickupDistance(bag,actor,this.previous.get(actor.id));
        if(distance<best){best=distance;winner=actor;}
      }
      if(!winner)continue;
      const recovered=bag.formerHolder!=null;
      bag.ground=null;
      bag.holder=winner.id;
      carried.get(winner.id).push(bag);
      if(winner.id===player){
        if(this.hanger&&this.protectedId==null)this.protectedId=bag.id;
        this.notice={type:recovered?'recovered':'picked',size:bag.size,kg:bag.kg,tick};
      }
    }
    this.previous=new Map(actors.map(actor=>[actor.id,actor]));
  }

  cycleHanger(){
    if(!this.hanger||this.result)return;
    const bags=this.held(player);
    if(bags.length<2)return;
    this.protectedId=bags[(bags.findIndex(bag=>bag.id===this.protectedId)+1)%bags.length].id;
  }

  discard(){
    const actor=this.previous.get(player);
    if(this.result||!actor||actor.fallen)return;
    const bag=this.held(player).filter(item=>item.id!==this.protectedId).sort((a,b)=>b.kg-a.kg)[0];
    if(!bag)return;
    this.drop(bag,actor);
    this.notice={type:'discarded',size:bag.size,kg:bag.kg,tick:this.tick};
  }

  settle(result){
    if(this.result)return;
    this.result=result;
    if(result!=='extracted'){
      this.protectedId=null;
      for(const bag of this.held(player))bag.holder=null;
    }
  }

  open(id){
    if(this.result!=='extracted')return false;
    const bag=this.held(player).find(bag=>bag.id===id);
    if(!bag||bag.opened)return false;
    bag.opened=true;
    return true;
  }

  claimSealedBags(){
    if(this.result!=='extracted'||this.claimed)return [];
    this.claimed=true;
    return this.held(player).filter(bag=>!bag.opened).map(({size,kg,tareGrams,contents,value})=>({size,kg,tareGrams,contents,value}));
  }

  snapshot(){
    const held=this.held(player);
    return {
      ground:this.bags.flatMap(bag=>bag.ground?[{...bag.ground,size:bag.size}]:[]),
      carriers:new Set(this.bags.flatMap(bag=>Number.isInteger(bag.holder)?[bag.holder]:[])),
      carried:held.map(bag=>({id:bag.id,size:bag.size,kg:bag.kg,secured:bag.id===this.protectedId,
        contents:this.result==='extracted'?bag.contents.map(({type,size,quality,value,grams})=>
          bag.opened?{type,size,quality,value,grams}:{size,band:massBand(grams)}):[],
        value:bag.opened?bag.value:null})),
      kg:total(held),hanger:this.hanger,fee:this.hanger?lootRules.hangerCost:0,result:this.result,
      notice:this.notice&&this.tick-this.notice.tick<180?this.notice:null,
    };
  }
}
