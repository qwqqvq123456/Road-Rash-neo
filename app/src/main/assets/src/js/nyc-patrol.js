// Course distance is measured from the player grid at sample 50. Both NYC
// forks share stationing. Entering a practice start skips earlier beats.
const patrolMetres=[850,3300,6200,9150,12100,15750,19100,23250];
const heatByStar=[0,1,3,5];
const searchRadius=[0,130,210,290];
const escapeDelay=[0,4*60,5*60,7*60];
// 94 HUD MPH advances about 42 course metres/second on a level NYC street.
const helicopterMetresPerSecond=33;

function leavePatrol(rivals,officer){
  officer.removed=true;
  rivals.police.splice(rivals.police.indexOf(officer),1);
}

export class NYCPatrol {
  constructor(course,startProgress,saved=null){
    this.metresPerSample=course.metresPerSample;
    this.stations=patrolMetres.filter(m=>m<course.lengthMetres-350)
      .map(m=>Math.round((50+m/this.metresPerSample)*256));
    this.next=this.stations.findIndex(s=>s>startProgress);
    if(this.next<0)this.next=this.stations.length;
    this.wanted={heat:saved?.heat??0,assaults:saved?.assaults??0,escapeTicks:saved?.escapeTicks??0,
      lastSeen:saved?.lastSeen??startProgress,aircraftLagM:saved?.aircraftLagM??0};
    this.requestUnits=!!saved?.pending;
    this.previousProgress=startProgress;
  }
  get stars(){
    const heat=this.wanted.heat;
    return heat>=5?3:heat>=3?2:heat>=1?1:0;
  }
  snapshot(){
    const stars=this.stars;
    return {stars,assaults:this.wanted.assaults,escapeTicks:this.wanted.escapeTicks,
      escapeRequiredTicks:escapeDelay[stars],escapeRangeM:searchRadius[stars],
      aircraftDistanceM:stars===3?this.wanted.aircraftLagM:null};
  }
  checkpoint(police){
    // The race saves mounted units only. Restore a temporarily dismounted
    // pursuer on resume, while letting a credited knockdown stay defeated.
    const recovering=police.some(cop=>cop.wantedUnit&&!cop.wantedDown&&cop.fall.fallState);
    return {...this.wanted,pending:this.requestUnits||Boolean(this.stars&&recovering)};
  }
  reportAssault(progress){
    const w=this.wanted,previous=this.stars;
    w.assaults++;
    w.heat=Math.min(5,w.heat+1);
    w.escapeTicks=0;
    w.lastSeen=progress;
    if(this.stars===3&&previous!==3)w.aircraftLagM=55;
    this.requestUnits=true;
  }
  loseStar(){
    this.wanted.heat=heatByStar[Math.max(0,this.stars-1)];
    this.wanted.escapeTicks=0;
    this.wanted.aircraftLagM=0;
    this.requestUnits=false;
  }
  defeated(officer,progress){
    if(!this.stars||!officer.wantedUnit||officer.wantedDown)return;
    officer.wantedDown=true;
    this.wanted.lastSeen=progress;
    this.loseStar();
  }
  update(rivals,progress,route,spawnUnit){
    const m=this.metresPerSample/256;
    const gap=cop=>Math.abs(rivals.progressInPlayerRoad(cop,route)-progress)*m;
    const w=this.wanted,stars=this.stars;
    for(const cop of [...rivals.police]){
      if(cop.wantedDown&&(gap(cop)>110||!cop.fall.fallState))leavePatrol(rivals,cop);
      else if(cop.wantedUnit&&!stars&&!cop.wantedDown)leavePatrol(rivals,cop);
    }
    if(this.requestUnits&&stars){
      // A checkpoint patrol within the search area can respond to the call.
      for(const cop of [...rivals.police]){
        if(cop.wantedDown)continue;
        if(gap(cop)>searchRadius[stars])leavePatrol(rivals,cop);
        else cop.wantedUnit=true;
      }
      const needed=Math.min(stars,2);
      for(let i=rivals.police.filter(c=>c.wantedUnit&&!c.wantedDown).length;i<needed;i++){
        if(rivals.police.length>=2)break; // keep a recently defeated officer's fall visible
        const offsetM=i===0?90:-40;
        const at=Math.max(0,Math.min(route.sampleCount*256-1,progress+Math.round(offsetM/m)));
        const j=(at>>8)*6,left=route.surface[j]*256,right=route.surface[j+1]*256;
        if(!spawnUnit(at,Math.round(left+(right-left)*(i===0?.68:.83))))break;
      }
      this.requestUnits=rivals.police.some(c=>c.wantedDown)&&
        rivals.police.filter(c=>c.wantedUnit&&!c.wantedDown).length<needed;
    }
    if(stars){
      const chasers=rivals.police.filter(c=>c.wantedUnit&&!c.wantedDown&&!c.fall.fallState);
      let nearest=chasers.length?Math.min(...chasers.map(gap)):Math.abs(progress-w.lastSeen)*m;
      if(chasers.length&&nearest<=searchRadius[stars])w.lastSeen=progress;
      if(stars===3){
        // A real longitudinal tracker with a finite cruising speed. The
        // player can build separation; it never snaps to the bike's pose.
        w.aircraftLagM=Math.max(0,w.aircraftLagM+(progress-this.previousProgress)*m-helicopterMetresPerSecond/60);
        nearest=Math.min(nearest,w.aircraftLagM);
      }
      w.escapeTicks=nearest>searchRadius[stars]?w.escapeTicks+1:0;
      if(w.escapeTicks>=escapeDelay[stars]){
        this.loseStar();
        if(this.stars===1&&chasers.length>1)
          leavePatrol(rivals,chasers.reduce((a,b)=>gap(a)>gap(b)?a:b));
      }
    }
    this.previousProgress=progress;
  }
  crossed(progress){
    if(this.next>=this.stations.length||progress<this.stations[this.next])return false;
    while(this.next<this.stations.length&&progress>=this.stations[this.next])this.next++;
    return true;
  }
  dispatch(rivals,progress,route){
    const active=rivals.police[0];
    if(!active)return true;
    const gap=Math.abs(rivals.progressInPlayerRoad(active,route)-progress)/256*this.metresPerSample;
    if(gap<450)return false;
    leavePatrol(rivals,active);
    return true;
  }
}
