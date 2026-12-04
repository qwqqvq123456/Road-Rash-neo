// ROADRASH.EXE 444fb0/4453f0/445560/415bb0/41c140.
// Native names are ANSI bytes; this browser adapter explicitly supports the
// printable ASCII + Latin-1 subset shared by English Windows ANSI. It does
// not truncate Unicode or pretend a browser string is the original code page.
export const SOURCE_PLAYER_NAME_CAPACITY=20;
export const SOURCE_PLAYER_NAME_MAX=18;
const menuKeys=['load','save','saveAs','mode','resolution','level','name','character'];
const availabilityRows={
  ordinary:'YNNYYNYN',thrash:'YNNYYYYN',bigNew:'YNNYYNYY',
  bigSelected:'YNYYYNYY',bigSaved:'YYYYYNYY',network:'NNNNYYYY',serial:'NNNNYNYY',
};
const sourceNativeBikes=Object.freeze([
  1,0,12,6,9,1,3,12,8,7,2,14,10,9,7,4,14,6,5,7,
  4,3,12,8,7,1,3,10,5,7,1,3,12,8,7,2,14,6,9,7,
  1,3,12,8,7,4,0,13,6,9,1,3,12,8,7,4,0,12,6,9,
  1,3,12,8,7,4,0,13,6,9,1,3,12,8,7,4,0,13,6,9,
]);
export function sourceRestroomAvailability({mode,aliasSelected=false,hasCurrentSave=false,
  networkActive=false,serialActive=false}={}){
  let row=availabilityRows.ordinary;
  if(mode==='thrash')row=availabilityRows.thrash;
  else if(mode==='big')row=!aliasSelected?availabilityRows.bigNew:
    hasCurrentSave?availabilityRows.bigSaved:availabilityRows.bigSelected;
  else if(mode==='mano')row=networkActive?availabilityRows.network:
    serialActive?availabilityRows.serial:availabilityRows.ordinary;
  return Object.fromEntries(menuKeys.map((key,i)=>[key,row[i]==='Y']));
}
export function sourceSelectThrashLevel({mode,profileIndex,level}){
  if(mode!=='thrash')throw new RangeError('Player Level is available only in Thrash Mode');
  if(!Number.isInteger(level)||level<1||level>5)throw new RangeError('Source player level must be 1..5');
  if(!Number.isInteger(profileIndex)||profileIndex<0||profileIndex>15)
    throw new RangeError('Source rider profile must be 0..15');
  // 4453f0 writes only level, qualification byte, and selected native bike.
  // Wallet, alias, nickname and Big Game state are not part of this result.
  return {level,qualifiedMask:0,specId:sourceNativeBikes[profileIndex*5+level-1]+1};
}
export function validateSourcePlayerName(value){
  if(typeof value!=='string'||value.length>SOURCE_PLAYER_NAME_MAX)return null;
  for(const char of value){const c=char.codePointAt(0);
    if(!((c>=32&&c<=126)||(c>=160&&c<=255)))return null;
  }
  return value;
}
export function formatSourcePlayerName({mode,alias,nickname=''}){
  if(typeof alias!=='string'||validateSourcePlayerName(nickname)===null)
    throw new TypeError('Invalid source player display name');
  if(!nickname)return alias;
  return mode==='big'||mode==='mano'?`${alias} (A.K.A. ${nickname})`:nickname;
}
