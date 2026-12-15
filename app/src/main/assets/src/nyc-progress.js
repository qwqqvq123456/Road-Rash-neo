import {bikes,skills,supplies,validBag,validProfile} from './nyc-market.js?v=rewards41';
import {validWager} from './nyc-race-terms.js?v=1.98';

const format='moto-nyc-campaign';
const integer=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const record=p=>p!==null&&typeof p==='object'&&!Array.isArray(p);
const entries=(p,accept)=>record(p)&&Object.entries(p).every(([k,v])=>accept(k,v));
const bidder=k=>['player','17','28','41'].includes(k);
const historyOk=h=>Array.isArray(h)&&h.length<=5&&h.every(row=>record(row)&&integer(row.round,5)&&
  row.round>0&&entries(row.offers,(k,n)=>bidder(k)&&integer(n)));
const placeOk=p=>record(p)&&integer(p.route,15)&&integer(p.progress,8192*256-1)&&
  Number.isSafeInteger(p.lateral)&&Math.abs(p.lateral)<=4000*256;
const riderOk=r=>placeOk(r)&&['ceiling','riderHealth','bikeHealth'].every(k=>integer(r[k],1000000));
const officerOk=r=>riderOk(r)&&integer(r.speed,65535)&&typeof r.wantedUnit==='boolean'&&
  (r.slotId===15||r.slotId===16&&r.wantedUnit)&&integer(r.weapon,2);
const wantedOk=w=>record(w)&&integer(w.heat,5)&&integer(w.assaults)&&w.assaults>=w.heat&&
  integer(w.escapeTicks,420)&&integer(w.lastSeen,8192*256-1)&&typeof w.pending==='boolean'&&
  Number.isFinite(w.aircraftLagM)&&w.aircraftLagM>=0&&w.aircraftLagM<=100000;
const holderOk=h=>h===null||h==='player'||integer(h,13);
export const maxProgressBytes=4*1024*1024;

export function validCheckpoint(c){
  return record(c)&&(c.course===undefined||c.course==='EDO'||c.course==='MANHATTAN')&&Object.hasOwn(bikes,c.bike)&&typeof c.hanger==='boolean'&&typeof c.club==='boolean'&&
    integer(c.weapon,2)&&(c.issuedWeapon===undefined||integer(c.issuedWeapon,2))&&(c.wager==null||validWager(c.wager))&&
    (c.sponsorUsed===undefined||typeof c.sponsorUsed==='boolean')&&
    (c.arrestPending===undefined||(!c.sponsorUsed&&integer(c.arrestPending)))&&
    integer(c.tick,0x7fffffff)&&riderOk(c.player)&&Array.isArray(c.rivals)&&c.rivals.length===14&&
    (c.rivalStyles===undefined||(Array.isArray(c.rivalStyles)&&c.rivalStyles.length===14&&new Set(c.rivalStyles).size===14&&
      c.rivalStyles.every(id=>typeof id==='string'&&Object.hasOwn(bikes,id)&&id!==c.bike)))&&
    (c.police==null||(riderOk(c.police)&&integer(c.police.speed,65535)))&&
    (c.wanted==null||wantedOk(c.wanted))&&
    (c.officers==null||(Array.isArray(c.officers)&&c.officers.length<=2&&c.officers.every(officerOk)&&
      (c.officers.length<2||c.officers.every(r=>r.wantedUnit)&&c.officers[0].slotId!==c.officers[1].slotId)))&&
    (c.pursuitPending==null||typeof c.pursuitPending==='boolean')&&
    c.rivals.every(r=>riderOk(r)&&typeof r.finished==='boolean'&&integer(r.raceProgress,8192*256))&&
    Array.isArray(c.finishers)&&new Set(c.finishers).size===c.finishers.length&&c.finishers.every(id=>integer(id,13))&&Array.isArray(c.bags)&&c.bags.length<=64&&
    c.bags.every((b,i)=>validBag(b)&&b.id===i+1&&holderOk(b.holder)&&
      (b.ground===null?b.holder!==null:placeOk(b.ground)&&b.holder===null)&&integer(b.availableAt))&&
    (c.protectedId===null||c.bags.some(b=>b.id===c.protectedId&&b.holder==='player'));
}

function validAuction(p){
  if(p.report!=null){
    const r=p.report;
    if(!record(r)||!integer(r.id)||!(r.buyer===null||bidder(r.buyer))||!integer(r.round,5)||
      !['price','fee'].every(k=>integer(r[k]))||!Number.isSafeInteger(r.change)||!historyOk(r.history))return false;
  }
  if(p.lot==null)return true;
  const l=p.lot,bag=(l.owner==='player'?p.bags:p.stock).find(b=>b.id===l.id);
  if(!bag||!['player','anon'].includes(l.owner)||!(l.skill===null||Object.hasOwn(skills,l.skill))||
    !integer(l.round,5)||!l.round||!integer(l.deadline)||!integer(l.order)||!historyOk(l.history))return false;
  const index=n=>integer(n,bag.contents.length-1);
  const intel=rows=>entries(rows,(key,v)=>String(Number(key))===key&&index(Number(key))&&
    Array.isArray(v)&&v.every(f=>['type','quality','size'].includes(f)));
  return Array.isArray(l.pattern)&&l.pattern.length===bag.contents.length&&new Set(l.pattern).size===l.pattern.length&&
    l.pattern.every(index)&&Array.isArray(l.alternating)&&l.alternating.every(index)&&intel(l.public)&&intel(l.private)&&
    entries(l.offers,(k,v)=>bidder(k)&&record(v)&&integer(v.amount)&&integer(v.order));
}

export function encodeProgress(profile){
  return JSON.stringify({format,version:1,profile});
}

export function decodeProgress(text){
  let data;
  try{data=JSON.parse(text);}catch{throw Error('文件内容不是有效的 JSON。');}
  if(data?.format!==format||data.version!==1)throw Error('请选择本游戏导出的长岛市进度文件。');
  const p=data.profile;
  if(!validProfile(p)||(p.equipment.chain&&p.equipment.club)||!p.bikes.every(k=>Object.hasOwn(bikes,k))||
    ![p.owned,p.equipment].every(o=>entries(o,(k,v)=>Object.hasOwn(supplies,k)&&supplies[k].equippable&&typeof v==='boolean'))||
    !entries(p.tools,(k,v)=>Object.hasOwn(supplies,k)&&!supplies[k].equippable&&integer(v))||
    !validAuction(p)||(p.checkpoint!=null&&(!validCheckpoint(p.checkpoint)||!p.bikes.includes(p.checkpoint.bike))))
    throw Error('进度文件中的车库、比赛或拍卖数据不完整。');
  const ids=[...p.bags,...p.stock].map(b=>b.id);
  if(ids.some(id=>!integer(id,p.nextId-1))||new Set(ids).size!==ids.length)throw Error('手提包编号无效。');
  return p;
}
