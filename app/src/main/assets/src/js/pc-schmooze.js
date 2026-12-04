// PC 41dab7 / 420b50 / 420bb0. No simulation or save mutations.
import data from '../public/assets/pc/schmooze-data.js?v=0.64';
export const SCHMOOZE_DESCRIPTION=data.description;

export function schmoozeText(id){
  return data.strings[id]?.replace(/New York|N\.Y\.C\./g,'Long Island City');
}

export function schmoozeMood({speakerIndex,aliasMenuId,level=1,finishRankIndex=15,
  relationships,relationshipColumn}={}){
  if(!Number.isInteger(speakerIndex)||speakerIndex<0||speakerIndex>7||
     !Number.isInteger(aliasMenuId)||aliasMenuId<1||aliasMenuId>8)
    throw new RangeError('Invalid source Schmooze alias');
  const column=data.profiles[aliasMenuId].relationshipIndex;
  const live=relationshipColumn===column?relationships?.[speakerIndex]:null;
  const row=live??data.profiles[speakerIndex].relationships[column];
  // Native signed int32 subtract/add, followed by signed threshold compares.
  const score=row?((row[1]-row[0]+row[2])|0):0;
  const levelIndex=Math.max(0,Math.min(4,Math.trunc(level)-1));
  const rank=Number.isInteger(finishRankIndex)&&finishRankIndex>=0?finishRankIndex:15;
  const rankAdjustment=rank<4?4-rank:0;
  const lower=(16-rankAdjustment)*1000-levelIndex*1500;
  const upper=(16-rankAdjustment)*2000-levelIndex*3000;
  const category=score<lower?1:score<upper?2:3;
  return {mood:data.moodMap[category],score,column,live:Boolean(live)};
}

export function schmoozeLine({speakerIndex,aliasMenuId,level=1,random=Math.random,...context}){
  const mood=schmoozeMood({speakerIndex,aliasMenuId,level,...context});
  const row=data.rows[Math.max(0,Math.min(4,Math.trunc(level)-1))][speakerIndex];
  const candidates=[row.groups[0][mood.mood],row.groups[1][mood.mood]];
  for(let i=0;i<2;i++)if(row.aliasTargets[i]===aliasMenuId)candidates.push(row.groups[i+2][mood.mood]);
  const stringId=candidates[Math.min(candidates.length-1,Math.max(0,Math.floor(random()*candidates.length)))];
  const letter=data.moodLetters[mood.mood].toLowerCase();
  return {speakerIndex,alias:data.aliases[speakerIndex],name:data.names[speakerIndex],
    stringId,text:schmoozeText(stringId),portrait:`schmooze-${data.aliases[speakerIndex]}-${letter}`,
    layout:data.layouts[speakerIndex*3+mood.mood],...mood};
}

export function createSchmooze({characterId,level=1,random=Math.random,...context}){
  const player=data.aliases.indexOf(characterId);
  if(player<0)throw new RangeError('A Big Game alias is required');
  const remaining=data.aliases.map((_,i)=>i).filter(i=>i!==player);
  let count=0;
  return {next(){
    if(count===4)return null;
    const index=Math.min(remaining.length-1,Math.max(0,Math.floor(random()*remaining.length)));
    const speakerIndex=remaining.splice(index,1)[0];
    count++;
    return {...schmoozeLine({speakerIndex,aliasMenuId:player+1,level,random,...context}),position:count,total:4};
  }};
}
