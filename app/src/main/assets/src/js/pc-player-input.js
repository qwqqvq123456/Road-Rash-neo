import {inputCommandMask,INPUT_ACTION_MASKS,inputHeld} from './pc-input-config.js?v=0.64';
import {sourceKeyboardAnalog,sourceKeyboardUiMask} from './pc-gamepad-input.js?v=0.64';
import {sourcePlayerExtraInput} from './pc-player-extra-controls.js?v=0.64';
// 44f800 keyboard first, joystick second. Touch and WASD are explicit
// browser aliases; fixed original walking arrows remain independent of remaps.
export function composePlayerInput(config,pressedCodes,touchActions=[],pad={}){
  const touch=new Set(touchActions),keyboard=sourceKeyboardAnalog(config,pressedCodes);
  let mask=inputCommandMask(config,pressedCodes)|(pad.mask??0);
  for(const action of touch)mask|=INPUT_ACTION_MASKS[action]??0;
  let uiMask=sourceKeyboardUiMask(pressedCodes)|(pad.uiMask??0);
  for(const [action,code,bit]of [['throttle','KeyW',0x800],['brake','KeyS',0x1000],['left','KeyA',0x4000],['right','KeyD',0x2000]]){
    if(touch.has(action)||inputHeld(config,new Set([...pressedCodes].filter(c=>c===code)),action))uiMask|=bit;
  }
  const digitalSteer=touch.has('right')?32:touch.has('left')?0:keyboard.steerRaw;
  const throttleRaw=pad.throttleRaw!=null?pad.throttleRaw:touch.has('throttle')?0:keyboard.throttleRaw;
  return {...sourcePlayerExtraInput(mask),mask,uiMask,throttle:Boolean(mask&1),brake:Boolean(mask&2),
    nitro:Boolean(mask&16),analogEnabled:Boolean(pad.analogEnabled),
    steerRaw:pad.steerRaw!=null?pad.steerRaw:digitalSteer??0,throttleRaw:throttleRaw??-1};
}
