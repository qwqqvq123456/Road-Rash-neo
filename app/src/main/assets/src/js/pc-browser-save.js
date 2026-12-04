// Browser persistence adapter. This JSON envelope is not the native .RRS format.
import {validateBrowserOptions} from './pc-browser-options.js?v=0.64';
import {encodeNativeRRS,parseNativeRRSCareer} from './pc-native-save.js?v=0.64';
export const BROWSER_SAVE_FORMAT='roadrash-pc-browser-save';
export const BROWSER_SAVE_VERSION=1;
export const BROWSER_SAVE_MAX_BYTES=65536;

export function validateCareerSnapshot(data,input){
  if(!input||typeof input!=='object'||Array.isArray(input))return null;
  const alias=data.characters.find(c=>c.id===input.characterId);
  if(!alias||input.profileIndex!==alias.profileIndex||!data.bikes.some(b=>b.specId===input.specId)||
    !Number.isSafeInteger(input.cash)||input.cash<0||!Number.isInteger(input.level)||input.level<1||input.level>5||
    !Number.isInteger(input.qualifiedMask)||input.qualifiedMask<0||input.qualifiedMask>31)return null;
  // Legacy career metadata, not a snapshot of a live combat object's weapon.
  // configurePlayerRace always uses the original profile/level initial weapon.
  const weapon=input.weapon??alias.initialWeapons?.[input.level-1]??alias.initialWeapon;
  if(!Number.isInteger(weapon)||weapon<0||weapon>2||
    (input.completed!==undefined&&typeof input.completed!=='boolean')||
    (input.completed&&(input.level!==5||input.qualifiedMask!==0)))return null;
  return {characterId:alias.id,profileIndex:alias.profileIndex,cash:input.cash,specId:input.specId,
    weapon,level:input.level,qualifiedMask:input.qualifiedMask,completed:input.completed??false};
}
export function validateBrowserSoundSettings(input){
  if(input===undefined)return {sound:true,effectsVolume:1};
  if(!input||typeof input!=='object'||typeof input.sound!=='boolean'||
    !Number.isFinite(input.effectsVolume)||input.effectsVolume<0||input.effectsVolume>1)return null;
  const result={sound:input.sound,effectsVolume:input.effectsVolume};
  for(const field of ['engineVolume','musicVolume'])if(input[field]!==undefined){
    if(!Number.isFinite(input[field])||input[field]<0||input[field]>1)return null;
    result[field]=input[field];
  }
  if(input.musicMuted!==undefined){
    if(typeof input.musicMuted!=='boolean')return null;
    result.musicMuted=input.musicMuted;
  }
  if(input.musicTrack!==undefined){
    if(!Number.isInteger(input.musicTrack)||input.musicTrack<0||input.musicTrack>13)return null;
    result.musicTrack=input.musicTrack;
  }
  return result;
}
export function encodeBrowserSave(data,career,settings,preferences,native){
  const state=validateCareerSnapshot(data,career),sound=validateBrowserSoundSettings(settings);
  if(!state)throw new Error('当前生涯数据无效，未保存。');
  if(!sound)throw new Error('声音设置无效，未保存。');
  const options=preferences===undefined?undefined:validateBrowserOptions(preferences);
  if(preferences!==undefined&&!options)throw new Error('游戏设置无效，未保存。');
  let nativeRRS;
  if(native!==undefined&&native!==null){
    const raw=encodeNativeRRS(native),parsed=parseNativeRRSCareer(data,raw);
    if(parsed.career.characterId!==state.characterId)throw new Error('原版 RRS 元数据与当前生涯角色不符。');
    nativeRRS=Array.from(raw);
  }
  return JSON.stringify({format:BROWSER_SAVE_FORMAT,version:BROWSER_SAVE_VERSION,
    sourceSHA256:data.exeSha256,career:state,settings:sound,preferences:options,nativeRRS},null,2);
}
export function parseBrowserSave(data,text){
  if(typeof text!=='string'||text.length>BROWSER_SAVE_MAX_BYTES||
    new TextEncoder().encode(text).byteLength>BROWSER_SAVE_MAX_BYTES)throw new Error('存档过大或格式无效。');
  let file;try{file=JSON.parse(text);}catch{throw new Error('无法读取存档：需要本浏览器版导出的 JSON 文件。');}
  if(file?.format!==BROWSER_SAVE_FORMAT||file.version!==BROWSER_SAVE_VERSION||file.sourceSHA256!==data.exeSha256)
    throw new Error('不是此 PC 浏览器版的存档，或存档版本不兼容。');
  const career=validateCareerSnapshot(data,file.career),settings=file.settings===undefined?null:validateBrowserSoundSettings(file.settings);
  if(!Number.isInteger(file.career?.weapon)||typeof file.career?.completed!=='boolean')
    throw new Error('存档中的武器或通关状态无效。');
  if(!career||!settings)throw new Error('存档中的角色、车型、赛事进度或声音设置无效。');
  const preferences=file.preferences===undefined?undefined:validateBrowserOptions(file.preferences);
  if(file.preferences!==undefined&&!preferences)throw new Error('存档中的游戏设置无效。');
  let native;
  if(file.nativeRRS!==undefined){
    const raw=file.nativeRRS;
    if(!Array.isArray(raw)||raw.length!==160||raw.some(x=>!Number.isInteger(x)||x<0||x>255))
      throw new Error('存档中的原版 RRS 元数据无效。');
    const parsed=parseNativeRRSCareer(data,Uint8Array.from(raw));
    if(parsed.career.characterId!==career.characterId)throw new Error('原版 RRS 元数据与生涯角色不符。');
    native=parsed.native;
  }
  return {...{career,settings},...(preferences?{preferences}:{}),...(native?{native}:{})};
}
