// TT27's bodywork can run several PC engine specifications. The controller
// supplies boost capacity and charge in different units (ticks and 8.8 ticks).
export function boostReading(s){
  if(!s.nitroCapacity)return null;
  const ticks=s.nitroCharge/256;
  return {fill:Math.min(1,Math.max(0,ticks/s.nitroCapacity)),uses:s.nitroUses,
    label:s.nitroActive?'BOOST':!s.nitroUses?'EMPTY':ticks<s.nitroMinimum?'CHARGING':'READY'};
}

export function updateRaceCockpit(state,mph,boost,setText){
  const element=id=>document.getElementById(id);
  setText('modern-gear',String(state.gear+1));
  setText('modern-speed',String(mph));
  setText('modern-distance',element('distance').textContent+' MI');
  setText('modern-rank','P'+state.rank);
  setText('modern-player-name',element('rival-left').textContent);
  setText('modern-rival-name',element('rival-right').textContent);
  setText('modern-gap',element('race-gap').textContent);
  element('modern-boost').hidden=!boost;
  if(boost)setText('modern-boost','N₂O '+boost.uses+' '+boost.label);
  const rpm=Math.min(1,Math.max(0,state.rawRPM/0x12000));
  element('modern-rpm').style.transform='scaleX('+Math.round(rpm*60)/60+')';
  element('modern-opponent-panel').hidden=state.hudMeters.opponent==null;
  element('modern-gap').parentElement.hidden=state.hudMeters.opponent==null;
  for(const key of ['player','bike','opponent']){
    const meter=element('modern-'+key),value=state.hudMeters[key]??0;
    if(meter.value!==value)meter.value=value;
    meter.classList.toggle('critical',value<8);
    meter.classList.toggle('damaged',value>=8&&value<18);
  }
}
