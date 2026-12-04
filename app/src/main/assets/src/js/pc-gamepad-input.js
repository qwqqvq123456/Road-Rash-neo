// Original44f800/44f880/44fa00 joystick semantics, with an explicit browser
// hardware adapter. Standard Gamepad axes/buttons are not WinMM calibration.
import {inputInternalCode} from './pc-input-config.js?v=0.64';
export const GAMEPAD_ACTIONS=Object.freeze([
  'throttle','brake','left','leanLeft','nitro','punch','kick','backhand','dismount','right','leanRight'
]);
const masks=[1,2,4,8,16,32,64,128,256,512,1024];
const defaults=[0x25,0x27,0x28,0,0,1,2,0,0,0x26,0];
const pair={left:['left','right'],right:['left','right'],leanLeft:['leanLeft','leanRight'],leanRight:['leanLeft','leanRight']};
export const GAMEPAD_SOURCES=Object.freeze([
  {value:0,label:'None'},
  ...Array.from({length:32},(_,i)=>({value:i+1,label:'Button '+(i+1)})),
  ...['POV up','POV right','POV down','POV left','Y axis −','X axis +','Y axis +','X axis −','R axis +','R axis −']
    .map((label,i)=>({value:33+i,label}))
].map(Object.freeze));
export function createGamepadConfig(){
  return {enabled:false,index:0,axisMap:{x:0,y:1,r:2},
    bindings:Object.fromEntries(GAMEPAD_ACTIONS.map((id,i)=>[id,defaults[i]]))};
}
export function validateGamepadConfig(input){
  if(!input||typeof input!=='object'||Array.isArray(input)||typeof input.enabled!=='boolean'||
    !Number.isInteger(input.index)||input.index<0||input.index>15||!input.axisMap||!input.bindings)return null;
  if(Object.keys(input.axisMap).length!==3||Object.keys(input.bindings).length!==GAMEPAD_ACTIONS.length)return null;
  const axisMap={},bindings={},seen=new Set();
  for(const id of ['x','y','r']){const value=input.axisMap[id];if(!Number.isInteger(value)||value<0||value>7)return null;axisMap[id]=value;}
  for(const id of GAMEPAD_ACTIONS){const value=input.bindings[id];
    if(!Number.isInteger(value)||value<0||value>42||(value!==0&&seen.has(value)))return null;
    if(value)seen.add(value);bindings[id]=value;
  }
  return {enabled:input.enabled,index:input.index,axisMap,bindings};
}
export function setGamepadBinding(input,action,source){
  const config=validateGamepadConfig(input);
  if(!config||!GAMEPAD_ACTIONS.includes(action)||!Number.isInteger(source)||source<0||source>42)
    throw new TypeError('Invalid gamepad binding');
  if(source)for(const other of GAMEPAD_ACTIONS)if(other!==action&&config.bindings[other]===source)
    for(const id of pair[other]??[other])config.bindings[id]=0;
  config.bindings[action]=source;return config;
}
// Original44f880. Output is the source localRaw before44fa00 converts it.
export function sourceJoystickRead(slot,binding,joy){
  if(!Number.isInteger(slot)||slot<0||slot>18||!Number.isInteger(binding)||binding<0||binding>42)
    throw new TypeError('Invalid source joystick slot');
  if(!binding)return {held:false,raw:null};
  if(binding<=32){const held=Boolean((joy.buttons>>>0)&((1<<(binding-1))>>>0));
    return {held,raw:held&&[0,2,9].includes(slot)?(slot===9?0x6400:0):null};}
  if(binding<=36){const held=joy.pov===[0,9000,18000,27000][binding-33];
    return {held,raw:held&&[0,2,9].includes(slot)?(slot===9?0x6400:0):null};}
  const analog=slot===0||slot===2||slot===9,lo=analog?0x6fff:0x3fff,hi=analog?0x8fff:0xbffd;
  let value,raw,held;
  switch(binding){
    case 37:value=joy.y;held=value<=lo;raw=value;break;
    case 38:value=joy.x;held=value>=hi;raw=value-0x7fff;break;
    case 39:value=joy.y;held=value>=hi;raw=value-0x7fff;break;
    case 40:value=joy.x;held=value<=lo;raw=value;break;
    case 41:value=joy.r;held=value>=hi;raw=0xffff-value;break;
    case 42:value=joy.r;held=value<=lo;raw=0x7fff-value;break;
  }
  return {held:Boolean(held),raw:held&&analog?Math.max(0,raw):null};
}
// Browser normalized axes use the source neutral0x7fff; endpoints stay exact.
export function gamepadAxisRaw(value){
  if(!Number.isFinite(value))return 0x7fff;
  value=Math.max(-1,Math.min(1,value));
  return value<=0?Math.round((value+1)*0x7fff):0x7fff+Math.round(value*0x8000);
}
function standardPov(pad){
  if(pad.mapping!=='standard')return 0xffff;
  const pressed=i=>Boolean(pad.buttons?.[i]?.pressed);
  const x=Number(pressed(15))-Number(pressed(14)),y=Number(pressed(13))-Number(pressed(12));
  if(!x&&!y)return 0xffff;
  if(y<0)return x<0?31500:x>0?4500:0;
  if(y>0)return x<0?22500:x>0?13500:18000;
  return x<0?27000:9000;
}
export function pollGamepad(input,pads=[]){
  const config=validateGamepadConfig(input),held=Object.fromEntries(GAMEPAD_ACTIONS.map(id=>[id,false]));
  const analogEnabled=Boolean(config?.enabled&&GAMEPAD_ACTIONS.some(id=>config.bindings[id]!==0));
  const result={connected:false,label:'',held,mask:0,uiMask:0,analogEnabled,throttleRaw:null,steerRaw:null};
  const pad=config?.enabled?pads?.[config.index]:null;
  if(!pad||pad.connected===false)return result;
  result.connected=true;result.label=String(pad.id??'Gamepad '+config.index);
  if(!analogEnabled)return result;
  let buttons=0;for(let i=0;i<32;i++)if(pad.buttons?.[i]?.pressed)buttons=(buttons|(1<<i))>>>0;
  const joy={buttons,pov:standardPov(pad),x:gamepadAxisRaw(pad.axes?.[config.axisMap.x]),
    y:gamepadAxisRaw(pad.axes?.[config.axisMap.y]),r:gamepadAxisRaw(pad.axes?.[config.axisMap.r])};
  GAMEPAD_ACTIONS.forEach((id,slot)=>{
    const state=sourceJoystickRead(slot,config.bindings[id],joy);held[id]=state.held;
    if(!state.held)return;result.mask|=masks[slot];
    if(slot===0)result.throttleRaw=state.raw;
    if(slot===2||slot===9)result.steerRaw=Math.trunc(state.raw/800);
  });
  [37,39,40,38].forEach((binding,i)=>{
    if(sourceJoystickRead(15+i,binding,joy).held)result.uiMask|=[0x800,0x1000,0x4000,0x2000][i];
  });
  result.mask|=result.uiMask;
  return result;
}
// Source44fa80 walks ascending Win32 VKs, then matching slots. These stable
// US physical-code VKs are a browser adapter, not a live GetKeyboardState.
function sourceVk(code){
  if(/^Key[A-Z]$/.test(code))return code.charCodeAt(3);
  if(/^Digit[0-9]$/.test(code))return code.charCodeAt(5);
  if(/^Numpad[0-9]$/.test(code))return 96+Number(code.at(-1));
  return ({Backspace:8,Tab:9,Enter:13,NumpadEnter:13,ShiftLeft:16,ShiftRight:16,
    ControlLeft:17,ControlRight:17,AltLeft:18,AltRight:18,Space:32,
    PageUp:33,PageDown:34,End:35,Home:36,ArrowLeft:37,ArrowUp:38,ArrowRight:39,ArrowDown:40,
    Insert:45,Delete:46,NumpadMultiply:106,NumpadAdd:107,NumpadSubtract:109,NumpadDecimal:110,NumpadDivide:111,
    Semicolon:186,Equal:187,Comma:188,Minus:189,Period:190,Slash:191,Backquote:192,
    BracketLeft:219,Backslash:220,BracketRight:221,Quote:222})[code]??256;
}
export function sourceKeyboardAnalog(config,pressedCodes){
  let throttleRaw=null,steerRaw=null;
  for(const code of [...(pressedCodes??[])].sort((a,b)=>sourceVk(a)-sourceVk(b))){
    const key=inputInternalCode(code);if(!key)continue;
    GAMEPAD_ACTIONS.forEach((id,slot)=>{
      if(!config?.[id]?.some(c=>inputInternalCode(c)===key))return;
      if(slot===0)throttleRaw=0;
      if(slot===2)steerRaw=0;
      if(slot===9)steerRaw=32;
    });
  }
  return {throttleRaw,steerRaw};
}
export function sourceKeyboardUiMask(pressedCodes){
  let mask=0;for(const code of pressedCodes??[]){const key=inputInternalCode(code);
    mask|=({[0x94]:0x800,[0x96]:0x1000,[0x93]:0x4000,[0x95]:0x2000})[key]??0;
  }return mask;
}
