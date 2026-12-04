// ROADRASH.EXE4460c0/446190: local single-player normal Bob colors.
// Player colors follow the currently owned native bike index, not the alias.
export function playerRiderRemap(specId) {
  if(!Number.isInteger(specId)||specId<1||specId>15)
    throw new RangeError('Source player SPEC must be1..15');
  return specId-1;
}

export function opponentRiderRemap(slot,playerSpecId) {
  if(!Number.isInteger(slot)||slot<1||slot>14)
    throw new RangeError('Source ordinary opponent slot must be1..14');
  return slot===playerRiderRemap(playerSpecId)?0:slot;
}
