// Player-only finish action: 407f30, 437860, 43ae10/43ae60/43ae90.
// The native one-based finish place <4 selects action5 while mounted.
export class PCFinishPose {
  constructor(data){this.rows=data.finishActions['5'];this.reset();}
  reset(){this.action=-1;this.frame=0;this.deadline=-1;this.queued=-1;}
  get descriptor(){return this.action===5?this.rows[this.frame]:null;}
  step({crossed=false,place=0,fallState=0},tick){
    if(!crossed||place<1||place>=4||fallState){this.reset();return null;}
    // 407f30 starts5 once, then requests5 as its queued successor.
    if(this.action!==5){
      this.action=5;this.frame=0;this.deadline=tick+this.rows[0].durationTicks;
    }else this.queued=5;
    // 43ae90 advances at most one row per native callback.
    if(this.deadline<=tick){
      const control=this.descriptor.control;
      if((control&15)===0)this.frame++;
      else if((control&15)===1&&this.queued===-1)this.frame=control>>4;
      else{this.frame=0;this.queued=-1;}
      this.deadline+=this.rows[this.frame].durationTicks;
    }
    return this.descriptor;
  }
}
