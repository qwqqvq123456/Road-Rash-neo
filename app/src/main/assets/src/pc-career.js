// Big Game economy, ROADRASH.EXE41f630/4215e0/421290/4214e0.
// All transitions return new state; the caller owns persistence and menus.
function characterFor(data,id) {
  const character=data.characters.find(item=>item.id===id);
  if(!character)throw new RangeError('Unknown source career alias');
  return character;
}
function bikeFor(data,id) {
  const bike=data.bikes.find(item=>item.specId===id);
  if(!bike)throw new RangeError('Unknown source career SPEC');
  return bike;
}
export function createCareer(data,characterId) {
  const character=characterFor(data,characterId);
  return {characterId,profileIndex:character.profileIndex,cash:character.initialCash,
    specId:character.initialSpecId,weapon:character.initialWeapon,
    level:1,qualifiedMask:0,completed:false};
}
export function quoteBikePurchase(data,state,specId) {
  const bike=bikeFor(data,specId),current=bikeFor(data,state.specId);
  const tradeIn=Math.floor(current.price/data.tradeInDivisor),available=state.cash+tradeIn;
  const reason=specId===state.specId?'owned':available<bike.price?'insufficient':'purchased';
  return {ok:reason==='purchased',reason,price:bike.price,tradeIn,available,
    cashAfter:reason==='purchased'?available-bike.price:state.cash};
}
export function purchaseBike(data,state,specId) {
  const quote=quoteBikePurchase(data,state,specId);
  return {...quote,state:quote.ok?{...state,cash:quote.cashAfter,specId}:state};
}
export function awardRacePrize(data,state,rank) {
  if(!Number.isInteger(rank)||rank<1||rank>data.prizes.length)
    throw new RangeError('Source race prize rank must be one-based1..15');
  const prize=data.prizes[rank-1]*state.level;
  return {prize,state:{...state,cash:state.cash+prize}};
}
export function chargeCareerPenalty(data,state,kind) {
  if(kind!=='busted'&&kind!=='wrecked')throw new RangeError('Unknown source career penalty');
  const charge=kind==='busted'?data.finePerLevel*state.level:
    Math.floor(bikeFor(data,state.specId).price/data.wreckChargeDivisor);
  // 4214e0 calls41f630 if the wallet cannot meet the charge. That resets
  // the selected alias's cash, starting motorcycle, level and qualifier mask.
  const restarted=state.cash<charge;
  return {charge,restarted,state:restarted?createCareer(data,state.characterId):
    {...state,cash:state.cash-charge}};
}
