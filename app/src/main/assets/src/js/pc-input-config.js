// ROADRASH.EXE 40e690/40e760/40fc70/40fbf0/44fa80.
// Physical browser keyboard adapter. Original commands use the same source
// mask across keyboard, gamepad and player callbacks; host keys stay separate.
export const INPUT_ACTIONS=Object.freeze([
  ['throttle','Accelerate'],['brake','Brake'],['left','Turn left'],
  ['right','Turn right'],['leanLeft','Lean left'],['leanRight','Lean right'],['nitro','Nitro boost'],['punch','Swing / weapon'],['kick','Kick'],['backhand','Backhand / weapon'],['dismount','Dismount']
].map(([id,label])=>Object.freeze({id,label})));
const ids=INPUT_ACTIONS.map(a=>a.id),groups={left:['left','right'],right:['left','right'],leanLeft:['leanLeft','leanRight'],leanRight:['leanLeft','leanRight']};
const legacyIds=['throttle','brake','left','right','punch','kick','backhand'];
export const SOURCE_KEYBOARD_DEFAULT_HEX='0094009600930084006e0085000d0020006400950081';
export const SOURCE_INPUT_SLOT_IDS=Object.freeze(['throttle','brake','left','leanLeft','nitro','punch','kick','backhand','dismount','right','leanRight']);
const special={Backspace:8,Tab:9,Enter:13,NumpadEnter:13,
  ShiftLeft:0x90,ShiftRight:0x90,ControlLeft:0x91,ControlRight:0x91,AltLeft:0x92,AltRight:0x92,
  Space:32,PageUp:0x81,PageDown:0x82,End:0x83,Home:0x84,
  ArrowLeft:0x93,ArrowUp:0x94,ArrowRight:0x95,ArrowDown:0x96,Insert:0x85,Delete:0x86,
  Numpad0:0x85,Numpad1:0x83,Numpad2:0x96,Numpad3:0x82,Numpad4:0x93,Numpad5:0x80,
  Numpad6:0x95,Numpad7:0x84,Numpad8:0x94,Numpad9:0x81,
  NumpadMultiply:42,NumpadAdd:43,NumpadSubtract:45,NumpadDecimal:0x86,NumpadDivide:47,
  Semicolon:59,Equal:61,Comma:44,Minus:45,Period:46,Slash:47,Backquote:96,
  BracketLeft:91,Backslash:92,BracketRight:93,Quote:39};
// Escape cancels source capture. P/R are reserved by this browser host,
// separately from the original game's assignable keyboard range.
export const INPUT_RESERVED_CODES=Object.freeze(['Escape','KeyP','KeyR']);
export function inputInternalCode(code){
  if(typeof code!=='string'||INPUT_RESERVED_CODES.includes(code))return 0;
  if(/^Key[A-Z]$/.test(code))return code.charCodeAt(3)+32;
  if(/^Digit[0-9]$/.test(code))return code.charCodeAt(5);
  return special[code]??0;
}
export function inputCodeLabel(code){
  if(code===null||code===undefined)return 'Unassigned';
  if(/^Key[A-Z]$/.test(code))return code.slice(3);
  if(/^Digit[0-9]$/.test(code))return code.slice(5);
  return {ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',
    ShiftLeft:'Shift',ShiftRight:'Shift',ControlLeft:'Ctrl',ControlRight:'Ctrl',AltLeft:'Alt',AltRight:'Alt'}[code]??code;
}
export function createInputConfig(preset='browser'){
  if(preset!=='browser'&&preset!=='original')throw new RangeError('Unknown input preset');
  return preset==='original'?{throttle:['ArrowUp'],brake:['ArrowDown'],left:['ArrowLeft'],right:['ArrowRight'],
    punch:['Insert'],kick:['Enter','NumpadEnter'],backhand:['Space'],
    leanLeft:['Home'],leanRight:['PageUp'],nitro:['KeyN'],dismount:['KeyD']}:
    {throttle:['ArrowUp','KeyW'],brake:['ArrowDown','KeyS'],left:['ArrowLeft','KeyA'],right:['ArrowRight','KeyD'],
      punch:['Space'],kick:['Enter','NumpadEnter'],backhand:['Insert'],
      leanLeft:['Home','KeyQ'],leanRight:['PageUp','KeyE'],nitro:['KeyN'],dismount:['KeyF']};
}
export function validateInputConfig(value){
  if(!value||typeof value!=='object'||Array.isArray(value)||![ids.length,legacyIds.length].includes(Object.keys(value).length)||
    Object.keys(value).some(k=>!ids.includes(k)))return null;
  const legacy=Object.keys(value).length===legacyIds.length;
  if(legacy&&legacyIds.some(id=>!(id in value)))return null;
  const result={},owners=new Map();
  for(const id of legacy?legacyIds:ids){
    const list=value[id];if(!Array.isArray(list)||list.length>8)return null;
    result[id]=[];
    for(const code of list){
      const key=inputInternalCode(code);if(!key||result[id].includes(code))return null;
      if(owners.has(key)&&owners.get(key)!==id)return null;
      owners.set(key,id);result[id].push(code);
    }
  }
  if(legacy){
    // v0.49 had seven fields. Recognize untouched presets; custom mappings
    // keep all old keys and leave new commands unassigned rather than guess.
    const preset=['browser','original'].map(createInputConfig).find(c=>legacyIds.every(id=>
      JSON.stringify(c[id])===JSON.stringify(value[id])));
    for(const id of ids)if(!(id in result)){
      result[id]=(preset?.[id]??[]).filter(code=>!owners.has(inputInternalCode(code)));
      for(const code of result[id])owners.set(inputInternalCode(code),id);
    }
  }
  return result;
}
export function setInputBinding(value,action,code){
  const config=validateInputConfig(value);
  if(!config||!ids.includes(action))throw new TypeError('Invalid input configuration');
  if(code===null){config[action]=[];return config;}
  const key=inputInternalCode(code);if(!key)throw new RangeError('Unsupported or reserved keyboard key');
  // Original40fbf0 clears the previous assignment; it never swaps. A hit
  // on either Turn half clears both source slots2/9. Browser aliases belong
  // to one command, so all aliases of that prior command are cleared too.
  for(const other of ids)if(other!==action&&config[other].some(c=>inputInternalCode(c)===key)){
    for(const id of groups[other]??[other])config[id]=[];
  }
  config[action]=[code];return config;
}
export function inputHeld(config,pressedCodes,action){
  const wanted=config?.[action];if(!Array.isArray(wanted))return false;
  const keys=new Set(wanted.map(inputInternalCode));
  for(const code of pressedCodes??[])if(keys.has(inputInternalCode(code))&&inputInternalCode(code)!==0)return true;
  return false;
}
export function isInputCode(config,code){
  const key=inputInternalCode(code);return key!==0&&ids.some(id=>config?.[id]?.some(c=>inputInternalCode(c)===key));
}
export function sourceKeyboardDefaults(){
  return Uint8Array.from(SOURCE_KEYBOARD_DEFAULT_HEX.match(/../g),s=>Number.parseInt(s,16));
}
// Exact pointer/index walk from40fbf0, including its pointer jumps when a
// Turn/Lean pair is cleared. A padded original-memory slice is required;
// this low-level evidence helper is not the browser JSON schema.
export function sourceClearInputConflicts(memory,targetSlot){
  if(!(memory instanceof Uint8Array)||memory.length<96||!Number.isInteger(targetSlot)||targetSlot<0||targetSlot>10)
    throw new TypeError('Need a padded source control memory slice and slot0..10');
  const result=memory.slice(),target=targetSlot*2;
  for(let i=0,p=0;i<11;i++,p+=2){
    if(p===target||result[p]!==result[target]||result[p+1]!==result[target+1])continue;
    if(i===9||i===10){result[p]=result[p+1]=0;p-=14;}
    result[p]=result[p+1]=0;
    if(i===2||i===3){result[p+14]=result[p+15]=0;p+=14;}
  }
  return result;
}
// Original44fa80 loops 15 keyboard slots when no joystick binding is used.
// The last four are fixed UI directions; they are outside Controls'22 bytes.
export function sourceKeyboardMask(controlBytes,pressedInternalCodes){
  if(!(controlBytes instanceof Uint8Array)||controlBytes.length<22)throw new TypeError('Need source Controls22 bytes');
  const bytes=new Uint8Array(30);bytes.set(controlBytes.subarray(0,22));
  bytes.set([0,0x94,0,0x96,0,0x93,0,0x95],22);
  const masks=[1,2,4,8,16,32,64,128,256,512,1024,2048,4096,16384,8192];
  let result=0;
  for(const key of pressedInternalCodes)if(key)for(let i=0;i<15;i++)if(bytes[i*2+1]===key)result|=masks[i];
  return result;
}

export const INPUT_ACTION_MASKS=Object.freeze({throttle:1,brake:2,left:4,leanLeft:8,nitro:16,punch:32,kick:64,backhand:128,dismount:256,right:512,leanRight:1024});
export function inputCommandMask(config,pressedCodes){
  let mask=0;for(const action of ids)if(inputHeld(config,pressedCodes,action))mask|=INPUT_ACTION_MASKS[action];return mask;
}
