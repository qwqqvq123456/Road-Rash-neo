import {treasures,restoreBagWeights,massBand} from './nyc-treasures.js?v=1.92';
import {lootRules,makeLootBag,rareReferenceRate,estimateAuctionBag} from './nyc-loot.js?v=1.92';
import {duelRival,raceReceipt,validWager,validRaceReceipt} from './nyc-race-terms.js?v=1.98';

// spec selects one of the 15 existing drivetrain configurations. The style
// key also identifies the matching showroom photo and riding animation.
const garageModels=[
  ['tt27','TT27 街道型',1,'橙黑白 · 轻快上手'],
  ['tt12','TT12 短轴型',5,'蓝白青紫 · 短轴车身'],
  ['tt57','TT57 长途型',9,'深蓝亮橙 · 长途设定'],
  ['tt21','TT21 双桥赛队',7,'红白钴蓝 · 21 号车队贴花'],
  ['tt1','TT1 蓝焰',6,'蓝白红 · 1 号整流罩'],
  ['tt5','TT5 夜光',4,'荧光黄 · 玫红滚边'],
  ['tt32','TT32 赤线',8,'碳黑银灰 · 朱红导流翼'],
  ['tt10','TT10 常青',3,'绿白红 · 圆头复古整流罩'],
  ['tt35','TT35 薄荷',10,'薄荷绿 · 白色尾罩'],
  ['tt23','TT23 黑刃',11,'黑红银 · 尖尾车身'],
  ['kawasaki','青锋',2,'青绿色 · 黑色下整流罩'],
  ['bmw','冰脊',12,'冰白底色 · 红蓝斜纹'],
  ['ducati','绯红',14,'竞速红 · 单色整流罩'],
  ['honda','赤翼',7,'红白双拼 · 银色排气'],
  ['yamaha','深海',9,'海蓝橙 · 金色轮圈'],
  ['suzuki','蓝隼',6,'钴蓝白 · 三角尾灯'],
  ['aurora','极光彗星',15,'青紫荧光 · 折面撞色'],
  ['candy','糖果旋风',13,'桃粉橘红 · 彩色头盔'],
];
// Race-engine benchmarks at 60 Hz, full throttle, level pavement, standard rider.
// Each row holds peak MPH, peak with 12 kg, ticks to 60, ticks from 60 to 100,
// braking ticks to a stop, then the showroom price. Shared drivetrains cost the same.
const benchmarks=[
  [117,102,282,516,136,0],     [112,102,328,672,136,850],   [112,97,289,581,108,950],
  [128,112,258,373,137,2300],  [102,89,320,1070,77,600],    [158,143,230,234,77,15750],
  [148,138,218,249,99,8850],   [166,153,191,191,78,21000],  [148,138,216,255,99,8850],
  [164,148,197,211,91,18300],  [138,128,229,273,99,3600],   [143,133,230,249,186,7650],
  [133,123,251,334,137,3100],  [128,112,243,287,91,2700],   [123,107,258,391,109,1800],
];
export const garageClasses=[
  {grade:'C',name:'街道',min:100},{grade:'B',name:'运动',min:120},
  {grade:'A',name:'竞速',min:140},{grade:'S',name:'高速',min:155},
];
function catalogEntry([style,name,spec,detail]){
  const [top,loaded,launchTicks,rollTicks,brakeTicks,price]=benchmarks[spec-1];
  const band=garageClasses.reduce((current,t)=>top>=t.min?t:current);
  const launch=launchTicks/60,roll=rollTicks/60,brake=brakeTicks/60;
  return {style,name,spec,detail,grade:band.grade,className:band.name,top,loaded,launch,roll,brake,price};
}
const catalog=garageModels.map(catalogEntry).sort((a,b)=>a.price-b.price||a.spec-b.spec);
export const bikes=Object.freeze(Object.fromEntries(catalog.map(bike=>[bike.style,bike])));

export const supplies=Object.freeze({
  rack:{name:'单包挂架',detail:'摔车时保住一只包。可在比赛中换固定目标。',price:lootRules.hangerCost,art:'bag',equippable:true},
  club:{name:'木棍',detail:'近身挥击，适合贴着对手骑行。发车时消耗一根，本局可反复挥击。',price:85,equippable:true,weapon:1},
  chain:{name:'链条',detail:'挥击距离比木棍更远。发车时消耗一条，本局可反复挥击。',price:145,equippable:true,weapon:2},
  probe:{name:'尺寸探针',detail:'私下辨认最多 8 件宝藏，并揭示未知尺寸。',price:18,art:'compass'},
  lens:{name:'品质透镜',detail:'私下辨认最多 5 件宝藏，并揭示未知品质。',price:32,art:'camera'},
  scan:{name:'双重扫描仪',detail:'私下辨认最多 3 件宝藏，补齐未知的大小和品质。',price:44,art:'watch'},
  rare:{name:'珍品探测器',detail:'私下辨认 1 件最高品质宝藏，补齐未知的大小和品质。',price:42,art:'badge'},
});
export const skills=Object.freeze({
  eye:{name:'先知之眼',detail:'开局看 5 件品质，以后每轮再看 2 件。'},
  sense:{name:'珍宝感知',detail:'开局看最高品质的一件，再看 4 件随机宝藏。'},
  alternating:{name:'交替洞察',detail:'首轮查看最多 9 件的一类信息，末轮补齐同批的另一类。'},
  finale:{name:'终局洞悉',detail:'第 3 轮揭示整包品质。'},
  tiers:{name:'层级解析',detail:'首轮看普通藏品尺寸，第 2 轮看高级，末轮看稀有和神器。'},
});
export const auctionRules=Object.freeze({rounds:3,roundMs:30_000,fee:.08,minimumStep:5,start:15});
const player='player';
const bidders=['17','28','41'];
const sortOffers=offers=>Object.entries(offers).sort((a,b)=>b[1].amount-a[1].amount||a[1].order-b[1].order);
const idList=(bag)=>bag.contents.map((_,i)=>i);
const has=(object,key)=>Object.hasOwn(object,key);
const emptyProfile=()=>({wallet:900,nextId:1,bikes:['tt27'],bike:'tt27',owned:{},equipment:{},tools:{},bags:[],stock:[],lot:null,report:null});
const freshSession=()=>({phase:'offer',selected:[],queue:[],purchased:[],auctionNet:0,summary:null});
const copyBag=(bag,id)=>restoreBagWeights({id,size:bag.size,kg:bag.kg,tareGrams:bag.tareGrams,value:bag.value,contents:bag.contents.map(item=>({...item}))});
export function normalizeRiderName(value){
  if(typeof value!=='string')return null;
  const name=value.trim().normalize('NFC');
  if(Array.from(name).length>12||/[\p{C}\p{Zl}\p{Zp}]/u.test(name))return null;
  return name;
}
function validPiece(piece){
  return piece!=null&&Object.hasOwn(treasures,piece.type)&&[0,1,2].includes(piece.size)&&
    [0,1,2,3].includes(piece.quality)&&Number.isSafeInteger(piece.value)&&piece.value>=0;
}

export function validBag(bag){
  if(!Number.isInteger(bag?.id)||!Object.hasOwn(lootRules.sizes,bag.size)||!Number.isSafeInteger(bag.value)||bag.value<0||
    !Array.isArray(bag.contents)||bag.contents.length<1||bag.contents.length>9||!bag.contents.every(validPiece))return false;
  if(bag.tareGrams==null)return bag.kg===lootRules.sizes[bag.size].kg&&bag.contents.every(piece=>piece.grams==null);
  if(!Number.isSafeInteger(bag.tareGrams)||bag.tareGrams<=0||bag.tareGrams>5000)return false;
  let grams=bag.tareGrams;
  for(const piece of bag.contents){
    const {min,max}=treasures[piece.type];
    if(!Number.isInteger(piece.grams)||piece.grams<min||piece.grams>max)return false;
    grams+=piece.grams;
  }
  return bag.kg===grams/1000;
}

export function validProfile(p){
  return p!=null&&Number.isSafeInteger(p.wallet)&&p.wallet>=0&&Number.isSafeInteger(p.nextId)&&p.nextId>=1&&
    (p.riderName===undefined||(typeof p.riderName==='string'&&normalizeRiderName(p.riderName)===p.riderName))&&
    Array.isArray(p.bags)&&p.bags.every(validBag)&&Array.isArray(p.stock)&&p.stock.every(validBag)&&
    Array.isArray(p.bikes)&&has(bikes,p.bike)&&p.bikes.includes(p.bike)&&p.owned&&p.equipment&&p.tools&&
    (p.dailySponsor===undefined||(/^\d{4}-\d\d-\d\d$/.test(p.dailySponsor?.day)&&Number.isInteger(p.dailySponsor.count)&&p.dailySponsor.count>=0&&p.dailySponsor.count<=3))&&
    (p.lastRace==null||validRaceReceipt(p.lastRace))&&
    (p.completedRaces===undefined||(Number.isSafeInteger(p.completedRaces)&&p.completedRaces>=0))&&
    (p.lastRace?.adChoice===undefined||(p.completedRaces>0&&p.lastRace.result==='extracted'&&p.lastRace.prize>0&&
      ['pending','standard','doubled'].includes(p.lastRace.adChoice)&&
      (p.lastRace.adChoice!=='pending'||p.auctionSession?.phase==='offer')))&&
    (p.lastRace?.rewardStarted===undefined||typeof p.lastRace.rewardStarted==='boolean')&&
    (p.pedestrianAssaults===undefined||(Number.isSafeInteger(p.pedestrianAssaults)&&p.pedestrianAssaults>=0))&&
    (p.lastRace?.pedestrianAssaults??0)<=(p.pedestrianAssaults??0)&&
    (p.auctionSession==null||validAuctionSession(p))&&
    (p.streetGift==null||(p.streetGift!=='tt27'&&bikes[p.streetGift]?.grade==='C'&&p.bikes.includes(p.streetGift)));
}

function validAuctionSession(p){
  const s=p.auctionSession,phases=['offer','select','own','guests','summary'];
  const ids=list=>Array.isArray(list)&&new Set(list).size===list.length&&list.every(id=>Number.isSafeInteger(id)&&id>=1&&id<p.nextId);
  if(!phases.includes(s.phase)||!ids(s.selected)||!ids(s.queue)||!ids(s.purchased)||!Number.isSafeInteger(s.auctionNet))return false;
  if(!s.queue.every(id=>s.selected.includes(id)&&p.bags.some(b=>b.id===id)))return false;
  if(s.phase==='select'&&!s.selected.every(id=>p.bags.some(b=>b.id===id)))return false;
  if(s.phase!=='own'&&s.queue.length||s.phase==='offer'&&s.selected.length)return false;
  if(p.lot&&((s.phase!=='own'&&s.phase!=='guests')||
    (s.phase==='own'?(p.lot.id!==s.queue[0]||p.lot.owner!==player):p.lot.owner===player)))return false;
  if(s.phase==='own'&&!s.queue.length&&!p.report)return false;
  if(s.phase!=='summary')return s.summary===null;
  const summary=s.summary;
  return !p.lot&&!p.bags.length&&summary!=null&&Array.isArray(summary.bags)&&
    ids(summary.bags.map(b=>b?.id))&&summary.bags.every(b=>validBag(b)&&['retained','unsold','purchased'].includes(b.source))&&
    summary.total===summary.bags.reduce((sum,b)=>sum+b.value,0)&&summary.auctionNet===s.auctionNet;
}

export function readMarket(storage,key){
  try{
    const p=JSON.parse(storage.getItem(key));
    if(!validProfile(p))return emptyProfile();
    if(p.lot&&(!(p.lot.owner===player?p.bags:p.stock).some(bag=>bag.id===p.lot.id)||p.lot.skill!==null&&!has(skills,p.lot.skill)||
      !p.lot.public||!p.lot.private||!p.lot.offers||!Array.isArray(p.lot.history)||!Array.isArray(p.lot.pattern)||
      !Number.isInteger(p.lot.round)||p.lot.round<1||p.lot.round>5))p.lot=null;
    return p;
  }catch{return emptyProfile();}
}

export class NYCMarket {
  constructor(profile=emptyProfile(),{random=Math.random,now=Date.now,roundMs=auctionRules.roundMs}={}){
    delete profile.adClaims; // Retire the old daily allowance; the wallet already includes prior awards.
    for(const bag of [...profile.bags,...profile.stock,...(Array.isArray(profile.checkpoint?.bags)?profile.checkpoint.bags:[])])if(validBag(bag))restoreBagWeights(bag);
    this.profile=profile;this.random=random;this.now=now;this.roundMs=roundMs;
    // An already running legacy lot keeps its bids, deadline and last round.
    // Its owner and bag are enough to resume the appropriate auction stage.
    if(!profile.auctionSession&&(profile.lot||profile.report&&!profile.checkpoint)){
      const lot=profile.lot,report=profile.report;
      const own=lot?lot.owner===player:report.own,id=lot?.id??report.id;
      profile.auctionSession={...freshSession(),phase:own?'own':'guests',selected:own?[id]:[],queue:own&&lot?[id]:[],
        purchased:!lot&&!own&&report.buyer===player?[id]:[],auctionNet:lot?0:report.change};
    }
    const checkpoint=profile.checkpoint;
    if(checkpoint&&checkpoint.issuedWeapon===undefined){
      // Older saves only recorded the starting club and the current combat weapon.
      checkpoint.issuedWeapon=checkpoint.club?1:checkpoint.weapon===2&&profile.equipment.chain&&profile.owned.chain?2:0;
      this.issueRaceWeapon(checkpoint.issuedWeapon);
    }
    if(profile.lot&&!Number.isSafeInteger(profile.lot.deadline))profile.lot.deadline=now()+this.roundMs;
  }

  acceptBags(bags){
    const p=this.profile;
    for(const bag of bags)p.bags.push(copyBag(bag,p.nextId++));
  }

  canChooseRacePrize(raceNumber){
    const p=this.profile;
    return p.completedRaces===raceNumber&&p.auctionSession?.phase==='offer'&&p.lastRace?.adChoice==='pending';
  }

  markRaceRewardStarted(raceNumber){
    if(!this.canChooseRacePrize(raceNumber))return false;
    this.profile.lastRace.rewardStarted=true;
    return true;
  }

  chooseRacePrize(raceNumber,choice){
    if(!this.canChooseRacePrize(raceNumber)||!['standard','doubled'].includes(choice))return null;
    const p=this.profile,race=p.lastRace;
    if(choice==='doubled'){
      const wallet=p.wallet+race.prize;
      if(!Number.isSafeInteger(wallet))return null;
      p.wallet=wallet;
    }
    race.adChoice=choice;
    return {interstitial:choice==='standard'&&!race.rewardStarted&&raceNumber>=6&&raceNumber%3===0};
  }

  beginAuctionSession(bags){
    const p=this.profile;
    if(p.auctionSession||p.lot)return false;
    this.acceptBags(bags);
    p.stock=['small','medium','large'].map(size=>makeLootBag(p.nextId++,size,this.random));
    p.report=null;p.auctionSession=freshSession();
    return true;
  }

  joinAuction(){
    const p=this.profile,s=p.auctionSession;
    if(s?.phase!=='offer'||p.lastRace?.adChoice==='pending')return false;
    s.phase=p.bags.length?'select':'guests';return true;
  }

  toggleConsignment(id){
    const p=this.profile,s=p.auctionSession;
    if(s?.phase!=='select'||!p.bags.some(bag=>bag.id===id))return false;
    if(s.selected.includes(id))s.selected=s.selected.filter(pick=>pick!==id);
    else s.selected.push(id);
    return true;
  }

  confirmConsignments(){
    const p=this.profile,s=p.auctionSession;
    if(s?.phase!=='select')return false;
    s.queue=p.bags.filter(bag=>s.selected.includes(bag.id)).map(bag=>bag.id);
    s.phase=s.queue.length?'own':'guests';return true;
  }

  advanceAuction(){
    const p=this.profile,s=p.auctionSession;
    if(!s||!p.report||p.lot)return false;
    p.report=null;
    if(s.phase==='own'&&!s.queue.length)s.phase='guests';
    return true;
  }

  settleAuction(){
    const p=this.profile,s=p.auctionSession;
    if(!s||s.phase==='summary'||p.lastRace?.adChoice==='pending')return false;
    // Leaving is a pass for every remaining round of the current lot. Existing
    // offers still stand; no other lot starts, and no new player bid is made.
    while(p.lot)this.resolveRound(null,this.now(),false);
    const bags=p.bags.map(bag=>{
      const unsold=s.phase!=='select'&&s.selected.includes(bag.id)&&!s.queue.includes(bag.id);
      return {...bag,source:s.purchased.includes(bag.id)?'purchased':unsold?'unsold':'retained'};
    });
    const total=bags.reduce((sum,bag)=>sum+bag.value,0);
    s.summary={bags,total,auctionNet:s.auctionNet};s.phase='summary';s.queue=[];
    p.wallet+=total;p.bags=[];p.stock=[];p.report=null;
    return true;
  }

  leaveAuction(){
    if(this.profile.auctionSession?.phase!=='summary')return false;
    delete this.profile.auctionSession;return true;
  }

  loadout(){
    const p=this.profile;
    const weapon=['chain','club'].find(id=>p.equipment[id]&&p.owned[id]);
    return {bike:bikes[p.bike],hanger:Boolean(p.equipment.rack&&p.owned.rack),club:weapon==='club',weapon:weapon?supplies[weapon].weapon:0};
  }

  issueRaceWeapon(weapon){
    const id=['club','chain'].find(key=>supplies[key].weapon===weapon);
    if(!id||!this.profile.owned[id])return false;
    delete this.profile.owned[id];
    delete this.profile.equipment[id];
    return true;
  }

  startOfficialRace(checkpoint,weapon,wager){
    if(!checkpoint||this.profile.auctionSession||wager&&(!validWager(wager)||wager.stake>this.profile.wallet))return false;
    if(wager){
      this.profile.wallet-=wager.stake;
      checkpoint.wager={rival:wager.rival,stake:wager.stake,odds:duelRival(wager.rival).odds};
    }
    this.issueRaceWeapon(weapon);
    this.profile.checkpoint=checkpoint;
    return true;
  }

  finishOfficialRace(result,finishers,bags=[],assaults=0,offerPrizeAd=false){
    const p=this.profile;
    if(!p.checkpoint||p.auctionSession||!['extracted','wrecked','busted'].includes(result)||!Array.isArray(finishers))return null;
    const receipt=raceReceipt(result,finishers,p.checkpoint.wager);
    receipt.pedestrianAssaults=assaults;
    if(!validRaceReceipt(receipt))return null;
    if(result==='extracted'){
      p.completedRaces=(p.completedRaces??0)+1;
      if(offerPrizeAd&&receipt.prize>0)receipt.adChoice='pending';
    }
    p.pedestrianAssaults=Math.min(Number.MAX_SAFE_INTEGER,(p.pedestrianAssaults??0)+assaults);
    p.wallet+=receipt.prize+receipt.returned;
    p.lastRace=receipt;
    delete p.checkpoint;
    this.beginAuctionSession(result==='extracted'?bags:[]);
    return receipt;
  }

  bikeOffer(id){
    const bike=bikes[id],owned=this.profile.bikes.includes(id);
    const gift=!owned&&!this.profile.streetGift&&bike.grade==='C'&&id!=='tt27';
    return {owned,gift,price:gift?0:bike.price};
  }

  purchase(id){
    const p=this.profile,entry=has(bikes,id)?bikes[id]:has(supplies,id)?supplies[id]:null;
    if(!entry||p.lot)return false;
    const offer=has(bikes,id)?this.bikeOffer(id):entry;
    if(p.wallet<offer.price)return false;
    if(has(bikes,id)){
      if(offer.owned)return false;
      if(offer.gift)p.streetGift=id;
      p.bikes.push(id);p.bike=id;
    }else if(entry.equippable){
      if(p.owned[id])return false;
      p.owned[id]=true;this.equip(id);
    }else p.tools[id]=(p.tools[id]??0)+1;
    p.wallet-=offer.price;
    return true;
  }

  equip(id){
    const p=this.profile;
    if(p.lot)return false;
    if(p.bikes.includes(id))p.bike=id;
    else if(has(supplies,id)&&supplies[id].equippable&&p.owned[id]){
      const enable=!p.equipment[id];
      if(enable&&supplies[id].weapon)delete p.equipment[id==='club'?'chain':'club'];
      p.equipment[id]=enable;
    }
    else return false;
    return true;
  }

  start(id,skill=null){
    const p=this.profile,s=p.auctionSession;
    if(!s||p.lot||p.report||skill!==null&&!has(skills,skill))return false;
    const own=s.phase==='own'&&id===s.queue[0];
    if(!own&&s.phase!=='guests')return false;
    const bag=(own?p.bags:p.stock).find(item=>item.id===id);
    if(!bag)return false;
    const owner=own?player:'anon';
    const pattern=idList(bag);
    for(let i=pattern.length-1;i>0;i--){const j=Math.floor(this.random()*(i+1));[pattern[i],pattern[j]]=[pattern[j],pattern[i]];}
    p.report=null;
    p.lot={id,owner,skill,pattern,round:1,deadline:this.now()+this.roundMs,
      order:0,offers:{},history:[],public:{},private:{},alternating:[]};
    this.revealRound(bag);
    return true;
  }

  lotBag(){
    const {lot,bags,stock}=this.profile;
    return lot&&(lot.owner===player?bags:stock).find(bag=>bag.id===lot.id);
  }

  known(i,field){
    const lot=this.profile.lot;
    return (field==='size'&&lot.owner===player)||lot.public[i]?.includes(field)||lot.private[i]?.includes(field);
  }

  reveal(indices,fields,count,source){
    const lot=this.profile.lot;
    let revealed=0;
    for(const i of indices){
      const unknown=fields.filter(field=>source==='public'?!lot.public[i]?.includes(field):!this.known(i,field));
      if(!unknown.length)continue;
      (lot[source][i]??=[]).push(...unknown);
      if(++revealed>=count)break;
    }
    return revealed;
  }

  revealRound(bag){
    const lot=this.profile.lot,{pattern,round,skill}=lot,first=round===1;
    const privateReveal=(ids,fields,max)=>this.reveal(ids,fields,max,'private');
    if(!first)this.reveal(pattern,[round%2?'quality':'size'],round===auctionRules.rounds?2:1,'public');
    if(skill==='eye')privateReveal(pattern,['quality'],first?5:2);
    if(skill==='sense'&&first){
      const best=pattern.reduce((a,b)=>bag.contents[b].quality>bag.contents[a].quality?b:a);
      privateReveal([best],['quality'],1);privateReveal(pattern.filter(i=>i!==best),['quality'],4);
    }
    if(skill==='alternating'){
      const field=lot.owner===player?'quality':'size';
      if(first){lot.alternating=pattern.filter(i=>!this.known(i,field)).slice(0,9);privateReveal(lot.alternating,[field],9);}
      if(round===3)privateReveal(lot.alternating,[field==='quality'?'size':'quality'],9);
    }
    if(skill==='finale'&&round===3)privateReveal(pattern,['quality'],pattern.length);
    if(skill==='tiers')privateReveal(pattern.filter(i=>Math.min(bag.contents[i].quality,2)===round-1),['size'],pattern.length);
  }

  useTool(id){
    const p=this.profile,bag=this.lotBag();
    if(!bag||this.remainingTime()===0||!has(supplies,id)||supplies[id].equippable||!(p.tools[id]>0))return 0;
    const pattern=p.lot.pattern;
    const top=Math.max(...bag.contents.map(item=>item.quality));
    const [indices,fields,count]={probe:[pattern,['size'],8],lens:[pattern,['quality'],5],
      scan:[pattern,['size','quality'],3],rare:[pattern.filter(i=>bag.contents[i].quality===top),['size','quality'],1]}[id];
    // Active appraisal identifies only the slots it checks. Rank slots with
    // missing measurements first, then let the tool identify unmarked slots.
    const needsMeasurement=i=>fields.some(field=>!this.known(i,field));
    const ordered=indices.slice().sort((a,b)=>Number(needsMeasurement(b))-Number(needsMeasurement(a)));
    const revealed=this.reveal(ordered,['type',...fields],count,'private');
    if(revealed)p.tools[id]--;
    return revealed;
  }

  minimum(){const best=sortOffers(this.profile.lot?.offers??{})[0]?.[1].amount;return best==null?auctionRules.start:best+auctionRules.minimumStep;}

  remainingTime(){const lot=this.profile.lot;return lot?Math.max(0,lot.deadline-this.now()):0;}

  expire(){
    const now=this.now();
    let expired=0;
    while(this.profile.lot&&this.profile.lot.deadline<=now){
      this.resolveRound(null,this.profile.lot.deadline,true);
      expired++;
    }
    return expired;
  }

  bid(amount=null){
    const p=this.profile,now=this.now();
    if(!p.lot||now>=p.lot.deadline||amount!==null&&(p.lot.owner===player||!Number.isSafeInteger(amount)||amount<this.minimum()||amount>p.wallet))return false;
    this.resolveRound(amount,now,false);
    return true;
  }

  resolveRound(amount,at,timedOut){
    const lot=this.profile.lot,bag=this.lotBag();
    const leader=sortOffers(lot.offers)[0];
    const previous=leader?.[1].amount??0;
    const current={};
    const offer=(who,value)=>{current[who]=value;lot.offers[who]={amount:value,order:lot.order++};};
    if(amount!==null)offer(player,amount);
    const publicClues=bag.contents.map((item,i)=>({
      band:massBand(item.grams),
      size:lot.public[i]?.includes('size')?item.size:undefined,
      quality:lot.public[i]?.includes('quality')?item.quality:undefined,
    }));
    const estimate=estimateAuctionBag(bag.size,publicClues);
    // Reach the former closing appetite within three rounds, so shortening
    // the auction doesn't silently reduce what owners can earn on a package.
    const stage=Math.min(lot.round-1,auctionRules.rounds-1)/(auctionRules.rounds-1);
    for(const [index,who] of bidders.entries()){
      if(who===leader?.[0])continue;
      const ceiling=Math.round(estimate*(0.64+index*.13+this.random()*.29));
      const willing=Math.round(ceiling*(.44+stage*.48+this.random()*.12));
      const quote=Math.max(previous+auctionRules.minimumStep,auctionRules.start,willing);
      if(quote<=ceiling&&quote>(lot.offers[who]?.amount??0)&&this.random()>.22)offer(who,quote);
    }
    const [first]=sortOffers(lot.offers);
    lot.history.push({round:lot.round,offers:current,timedOut});
    if(lot.round>=auctionRules.rounds)this.close(bag,first);
    else {lot.round++;lot.deadline=at+this.roundMs;this.revealRound(bag);}
  }

  close(bag,winner){
    const p=this.profile,lot=p.lot,price=winner?.[1].amount??0,buyer=winner?.[0]??null;
    const theirs=lot.owner!==player,fee=price?Math.ceil(price*auctionRules.fee):0;
    const change=buyer===null?0:buyer===player?(theirs?-price:-fee):theirs?0:price-fee;
    if(theirs)p.stock=p.stock.filter(item=>item!==bag);
    if(buyer&&theirs&&buyer===player)p.bags.push(bag);
    if(buyer&&buyer!==player&&!theirs)p.bags=p.bags.filter(item=>item!==bag);
    p.wallet+=change;
    const s=p.auctionSession;
    s.auctionNet+=change;
    if(!theirs)s.queue.shift();
    if(theirs&&buyer===player)s.purchased.push(bag.id);
    p.report={id:bag.id,size:bag.size,own:!theirs,buyer,price,value:bag.value,contents:bag.contents,fee,change,round:lot.round,early:false,history:lot.history};
    p.lot=null;
  }

  view(){
    const p=this.profile,bag=this.lotBag(),lot=p.lot;
    const preview=({id,size,kg,tareGrams,contents})=>({id,size,kg,tareGrams,count:contents.length});
    return {wallet:p.wallet,bike:p.bike,bikes:[...p.bikes],owned:{...p.owned},equipment:{...p.equipment},tools:{...p.tools},
      stock:p.auctionSession?.phase==='guests'?p.stock.map(preview):[],bags:p.bags.map(preview),report:p.report,
      auctionSession:p.auctionSession??null,
      lot:bag?{...preview(bag),own:lot.owner===player,round:lot.round,rounds:Math.max(auctionRules.rounds,lot.round),skill:lot.skill,history:lot.history,
        leading:sortOffers(lot.offers)[0]?.[0]??null,highest:Math.max(0,...Object.values(lot.offers).map(offer=>offer.amount)),minimum:this.minimum(),
        contents:bag.contents.map((item,i)=>{
          const info={band:massBand(item.grams)};
          if(this.known(i,'type'))info.type=item.type;
          for(const field of ['size','quality'])if(this.known(i,field)){
            info[field]=item[field];info[field+'Source']=lot.public[i]?.includes(field)?'public':field==='size'&&lot.owner===player?'own':'private';
          }
          if(info.type===undefined&&info.quality===undefined)info.rareRate=rareReferenceRate(bag.size,info.band);
          return info;
        })}:null};
  }
}
