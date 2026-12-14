// Original player rider callback434660: one recovery pass at43466e..46a1,
// before control gates. Falling players then call407bd0 at4346e8; the
// source non-keyboard/race-state bypass calls it at434943 as well.
import {recoverNpcRider} from './pc-contact-state.js?v=city-feedback28';

export function recoverPlayerRider(contact,fallState,
  {timeStep=1,npcDelegated=fallState!==0}={}){
  if(fallState!==1&&contact.riderHealth<contact.ceiling)
    contact.riderHealth=Math.min(contact.ceiling,contact.riderHealth+timeStep);
  // Keep the source callback boundary explicit. In an active local race,
  // mounted players use only their own pass, while fall2/3 use three total.
  if(npcDelegated)recoverNpcRider(contact,fallState,timeStep);
  return contact.riderHealth;
}
