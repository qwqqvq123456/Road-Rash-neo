//42f000 stores the selected profile's relation column from each persistent
//personality;407990 points named actors at those same personality rows.
import {nativeRRSDefaultRelationships} from './pc-native-save.js?v=0.64';
function copyColumn(value){
  if(!Array.isArray(value)||value.length!==10)throw new RangeError('需要 10 组原版生涯关系');
  return value.map(row=>{
    if(!Array.isArray(row)||row.length!==3||row.some(x=>!Number.isInteger(x)||x< -0x80000000||x>0x7fffffff))
      throw new RangeError('原版生涯关系必须是 10×3 个 int32');
    return row.slice();
  });
}
export class PCNativeRelationships {
  constructor(actionData,profileIndex,column=null){
    if(!Number.isInteger(profileIndex)||profileIndex<0||profileIndex>8)
      throw new RangeError('原版生涯 profile 必须是 0..8');
    this.profileIndex=profileIndex;
    this.column=copyColumn(column??nativeRRSDefaultRelationships(actionData,profileIndex));
  }
  bind(combat){
    const character=combat?.character;
    const row=Number.isInteger(character)&&character>=0&&character<9?character:character===15?9:-1;
    // Generic NPC clones are ephemeral, and must not overwrite personality0.
    if(row<0)return combat;
    if(!Array.isArray(combat.relationships)||combat.relationships.length<=this.profileIndex)
      throw new TypeError('缺少原版 PCCombat 关系行');
    // Source event and decay callbacks mutate three components in place.
    // Keeping this one column live preserves changes across new race actors.
    combat.relationships[this.profileIndex]=this.column[row];
    return combat;
  }
  snapshot(){return copyColumn(this.column);}
}
