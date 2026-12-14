// Player alias, purchased SPEC and NPC level columns are independent in
// 405600/405990. Big Game must not replace a purchased bike on level-up.
import {PCCombat,sourceInitialWeapon} from './pc-combat.js?v=city-feedback28';
import {createBikeContactState} from './pc-object-contact.js?v=city-feedback28';
import {playerRiderRemap} from './pc-rider-colors.js?v=0.64';

export function configurePlayerRace(motion,controls,actionData,
  {career=null,level=1,highPower=false,loadout=null}={}) {
  const character=career?.profileIndex??0;
  const specId=loadout?.bike.spec??career?.specId??controls.pc_character_spec(character,highPower?4:level-1);
  const half=controls.pc_character_half(character);
  if(!controls.pc_configure(specId,half)||!motion.pc_motion_configure_spec(specId,half))
    throw new Error('Invalid PC player alias/SPEC configuration');
  motion.pc_motion_reset();controls.pc_race_reset();
  const contact=createBikeContactState(character,specId);
  const weapon=loadout?(loadout.weapon??Number(Boolean(loadout.club))):sourceInitialWeapon(actionData,character,level-1);
  const combat=new PCCombat(actionData,{character,weapon});
  return {character,specId,half,contact,combat,remap:playerRiderRemap(specId)};
}
