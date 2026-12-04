// Browser persistence adapter; native option rules live in the source modules.
import {createGamepadConfig,validateGamepadConfig} from './pc-gamepad-input.js?v=0.64';
import {DISPLAY_QUALITIES,sourceRaceResolution} from './pc-race-resolution.js?v=0.64';
import {createInputConfig,validateInputConfig} from './pc-input-config.js?v=0.64';
import {validateSourcePlayerName} from './pc-player-options.js?v=0.64';
export function createBrowserOptions(){return {resolution:3,displayQuality:'sharp',playerName:'',inputConfig:createInputConfig('browser'),gamepad:createGamepadConfig()};}
export function validateBrowserOptions(input){
  if(!input||typeof input!=='object'||Array.isArray(input)||!Number.isInteger(input.resolution))return null;
  let resolution;try{resolution=sourceRaceResolution(input.resolution).id;}catch{return null;}
  const displayQuality=input.displayQuality===undefined?'sharp':input.displayQuality;if(!DISPLAY_QUALITIES.includes(displayQuality))return null;
  const playerName=validateSourcePlayerName(input.playerName),inputConfig=validateInputConfig(input.inputConfig);
  const gamepad=input.gamepad===undefined?createGamepadConfig():validateGamepadConfig(input.gamepad);
  if(playerName===null||!inputConfig||!gamepad)return null;
  return {resolution,displayQuality,playerName,inputConfig,gamepad};
}
