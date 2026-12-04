//446ae0/41c1b0 left player label;446b80/446bf0 right selected rider label.
//402e10/402d60 choose the ordinary generic name pool once per source race.
const short=value=>Array.from(String(value??'')).slice(0,39).join('');
export function sourceHUDPlayerLabel(data,{mode='thrash',nickname='',aliasMenuId=0,playerSlot=0,demo=false}={}){
  if(demo)return short(data.demo);
  if(nickname)return short(nickname);
  if(mode==='big'){
    if(!Number.isInteger(aliasMenuId)||!data.aliases[aliasMenuId])throw new RangeError('Invalid original HUD alias');
    return short(data.aliases[aliasMenuId]);
  }
  return short(data.player+' '+((playerSlot|0)+1));
}
export function sourceHUDGenericNames(data,courseId,randomValue){
  const names=randomValue===42?data.honestPhil:randomValue===69?data.veldaar:data.generic[courseId];
  if(!names||names.length!==6)throw new RangeError('Unknown original HUD course/name pool');
  return names.slice();
}
export function sourceHUDOpponentLabel(data,{relationshipIndex,courseId='CITY',genericNames=null,
  randomValue,policeOrdinal=0,remoteName}={}){
  if(remoteName!==undefined)return short(remoteName);
  if(!Number.isInteger(relationshipIndex)||relationshipIndex<0||relationshipIndex>15)
    throw new RangeError('Invalid original HUD relationship index');
  if(relationshipIndex<9)return short(data.relationships[relationshipIndex]);
  if(relationshipIndex===9)return short(data.police[(policeOrdinal|0)&7]);
  return short((genericNames??sourceHUDGenericNames(data,courseId,randomValue))[relationshipIndex-10]);
}
