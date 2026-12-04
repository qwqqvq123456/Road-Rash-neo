// IDs match registerRaceFinish's ordinary rival indices (character profile minus one).
export const duelRivals=Object.freeze([
  {id:1,name:'Cydney',weapon:'徒手',odds:1.5},
  {id:4,name:'Jon',weapon:'木棍',odds:2},
  {id:7,name:'Axle',weapon:'链条',odds:2.5},
]);
// Level-one podium from pc/career.json, plus the New York event bonus.
export const podiumPrizes=Object.freeze([1000,750,500].map(prize=>prize+200));
// Ordinary finishes fund the next bike even when the rider brings no bags home.
export const finishBands=Object.freeze([
  {first:4,last:6,points:550},{first:7,last:10,points:450},{first:11,last:15,points:350},
]);
export function finishPrize(place){
  return podiumPrizes[place-1]??finishBands.find(band=>place>=band.first&&place<=band.last)?.points??0;
}
export const stakeStep=10,stakeCap=200;
export const stakeLimit=wallet=>Math.min(stakeCap,Math.floor(wallet/stakeStep)*stakeStep);
export const duelRival=id=>duelRivals.find(rival=>rival.id===id);
const lockedOdds=wager=>wager.odds??duelRival(wager.rival).odds;
export function validWager(wager){
  return wager!=null&&Boolean(duelRival(wager.rival))&&Number.isInteger(wager.stake)&&
    wager.stake>=stakeStep&&wager.stake<=stakeCap&&wager.stake%stakeStep===0&&
    (wager.odds===undefined||[1.5,2,2.5].includes(wager.odds));
}
export function raceReceipt(result,finishers,wager){
  const finish=finishers.indexOf('player');
  const place=result==='extracted'&&finish>=0?finish+1:0;
  const rivalFinish=wager?finishers.indexOf(wager.rival):-1;
  const won=Boolean(wager&&place&&(rivalFinish<0||finish<rivalFinish));
  return {result,place,prize:finishPrize(place),wager:wager??null,won,
    returned:won?wager.stake*lockedOdds(wager):0};
}
export function validRaceReceipt(r){
  return r!=null&&['extracted','busted','wrecked'].includes(r.result)&&Number.isInteger(r.place)&&
    (r.pedestrianAssaults===undefined||(Number.isSafeInteger(r.pedestrianAssaults)&&r.pedestrianAssaults>=0))&&
    (r.result==='extracted'?r.place>=1&&r.place<=15:r.place===0)&&
    Number.isSafeInteger(r.prize)&&r.prize>=0&&(r.wager===null||validWager(r.wager))&&
    typeof r.won==='boolean'&&(!r.won||(r.wager&&r.place>0))&&
    r.returned===(r.won?r.wager.stake*lockedOdds(r.wager):0);
}
