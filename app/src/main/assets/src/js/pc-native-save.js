// Original Windows .RRS:42f000 writer,42f110 reader,42efc0 checksum.
// Binary file compatibility only; no JSON envelope or invented spare fields.
export const NATIVE_RRS_BYTES=0xa0;
export const NATIVE_RRS_MAGIC=0xcafedead;
const byteFields=['playerSlot','aliasMenuId','levelIndex','qualifiedMask','nativeBikeIndex',
  'courseId','finishRankIndex','paddingByte'];
const ansi=new TextDecoder('windows-1252');
const ansiCodes=new Map(Array.from({length:256},(_,i)=>[ansi.decode(Uint8Array.of(i)),i]));
function bytes(input){
  if(input instanceof ArrayBuffer)return new Uint8Array(input);
  if(ArrayBuffer.isView(input))return new Uint8Array(input.buffer,input.byteOffset,input.byteLength);
  throw new TypeError('原版 RRS 必须是二进制数据');
}
function int(value,lo,hi,label){
  if(!Number.isInteger(value)||value<lo||value>hi)throw new RangeError('RRS '+label+' 超出原版字段范围');
  return value;
}
export function nativeRRSChecksum(input){
  const payload=bytes(input);let alternating=0,sum=0,weighted=0;
  for(let i=0,n=payload.length;i<payload.length;i++,n--){
    const value=payload[i];sum=(sum+value)|0;weighted=(weighted+Math.imul(n,value))|0;
    alternating=(alternating+((n&1)?value:-value))|0;
  }
  return (((alternating<<16)|(sum&0xffff))^weighted)>>>0;
}
export function nativeRRSPlayerName(record){
  const name=bytes(record.nicknameBytes);
  if(name.length!==20)throw new RangeError('RRS 姓名字段必须是 20 字节');
  const end=name.indexOf(0);return ansi.decode(end<0?name:name.subarray(0,end));
}
function nicknameBytes(name){
  if(typeof name!=='string')throw new TypeError('RRS 姓名必须是字符串');
  const out=new Uint8Array(20);let i=0;
  for(const char of name){
    const code=ansiCodes.get(char);
    if(code===undefined||code===0||i>=19)throw new RangeError('RRS 姓名必须能用 Windows-1252 编码，且最多 19 字节');
    out[i++]=code;
  }
  return out;
}
export function decodeNativeRRS(input){
  const source=bytes(input);
  if(source.length!==NATIVE_RRS_BYTES)throw new RangeError('原版 RRS 存档长度必须是 160 字节');
  const copy=source.slice(),view=new DataView(copy.buffer);
  if(view.getUint32(4,true)!==NATIVE_RRS_MAGIC)throw new Error('不是原版 Road Rash RRS 存档');
  if(view.getUint32(0,true)!==nativeRRSChecksum(copy.subarray(4)))throw new Error('RRS 存档校验失败');
  const record=Object.fromEntries(byteFields.map((key,i)=>[key,copy[8+i]]));
  record.cash=view.getUint32(16,true);
  record.nicknameBytes=copy.slice(20,40);
  record.relationships=Array.from({length:10},(_,i)=>
    Array.from({length:3},(_,j)=>view.getInt32(40+i*12+j*4,true)));
  return record;
}
export function encodeNativeRRS(record){
  if(!record||typeof record!=='object')throw new TypeError('缺少原版 RRS 字段');
  const out=new Uint8Array(NATIVE_RRS_BYTES),view=new DataView(out.buffer);
  view.setUint32(4,NATIVE_RRS_MAGIC,true);
  for(let i=0;i<byteFields.length;i++)out[8+i]=int(record[byteFields[i]],0,255,byteFields[i]);
  view.setUint32(16,int(record.cash,0,0xffffffff,'cash'),true);
  const name=bytes(record.nicknameBytes);
  if(name.length!==20)throw new RangeError('RRS 姓名字段必须是 20 字节');
  out.set(name,20);
  if(!Array.isArray(record.relationships)||record.relationships.length!==10)
    throw new RangeError('RRS 必须包含 10 组原版关系字段');
  record.relationships.forEach((row,i)=>{
    if(!Array.isArray(row)||row.length!==3)throw new RangeError('RRS 关系记录必须包含 3 个整数');
    row.forEach((value,j)=>view.setInt32(40+i*12+j*4,int(value,-0x80000000,0x7fffffff,'relationship'),true));
  });
  view.setUint32(0,nativeRRSChecksum(out.subarray(4)),true);return out;
}
function character(data,predicate){
  const c=data?.characters?.find(predicate);
  if(!c)throw new RangeError('RRS 角色编号不在原版 Big Game 别名表内');
  return c;
}
export function nativeRRSDefaultRelationships(actionData,profileIndex){
  int(profileIndex,0,8,'profile');
  //4078f0 initializes ten personality rows. The save stores one column
  //from each row, not the player's full relationship row or race scores.
  return [...Array(9).keys(),15].map(index=>{
    const profile=actionData?.combatProfiles?.[index],row=profile?.relationships?.[profileIndex];
    if(profile?.personalityIndex!==(index===15?9:index)||!Array.isArray(row)||row.length!==3)
      throw new TypeError('缺少原版 RRS 关系模板');
    return row.map(value=>int(value,-0x80000000,0x7fffffff,'relationship'));
  });
}
export function parseNativeRRSCareer(data,input){
  const native=decodeNativeRRS(input),c=character(data,item=>item.menuId===native.aliasMenuId);
  int(native.levelIndex,0,4,'level');int(native.qualifiedMask,0,31,'qualifiedMask');
  int(native.nativeBikeIndex,0,14,'bike');int(native.cash,0,0xffffffff,'cash');
  const specId=native.nativeBikeIndex+1;
  if(!data.bikes?.some(b=>b.specId===specId))throw new RangeError('RRS 车型没有对应的原版 SPEC');
  if(!native.nicknameBytes.includes(0))throw new RangeError('RRS 姓名缺少字符串结束符');
  return {career:{characterId:c.id,profileIndex:c.profileIndex,cash:native.cash,specId,
    weapon:c.initialWeapons?.[native.levelIndex]??c.initialWeapon,
    level:native.levelIndex+1,qualifiedMask:native.qualifiedMask,completed:false},
    playerName:nativeRRSPlayerName(native),native};
}
export function encodeNativeRRSCareer(data,actionData,career,{
  playerName='',native=null,relationships=null,courseId,finishRankIndex,
}={}){
  const c=character(data,item=>item.id===career?.characterId);
  if(c.profileIndex!==career.profileIndex)throw new RangeError('RRS 角色与原版 profile 不匹配');
  int(career.level,1,5,'level');int(career.qualifiedMask,0,31,'qualifiedMask');
  int(career.specId,1,15,'SPEC');int(career.cash,0,0xffffffff,'cash');
  const prior=native?.aliasMenuId===c.menuId?native:null;
  let name;
  // Preserve the entire original fixed buffer, including bytes after NUL,
  //when the user has not changed its displayed name.
  if(prior&&nativeRRSPlayerName(prior)===playerName)name=bytes(prior.nicknameBytes).slice();
  else name=nicknameBytes(playerName);
  return encodeNativeRRS({
    playerSlot:prior?.playerSlot??0,aliasMenuId:c.menuId,levelIndex:career.level-1,
    qualifiedMask:career.qualifiedMask,nativeBikeIndex:career.specId-1,
    courseId:courseId??prior?.courseId??0,finishRankIndex:finishRankIndex??prior?.finishRankIndex??0,
    paddingByte:prior?.paddingByte??0,cash:career.cash,nicknameBytes:name,
    relationships:relationships??prior?.relationships??nativeRRSDefaultRelationships(actionData,c.profileIndex),
  });
}
