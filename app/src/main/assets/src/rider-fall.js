// The action descriptor clock is ROADRASH.EXE 0x43ae90. The fall-state
// transitions below are the recovered 0x403d60 -> 0x407f30 -> 0x40a600
// path. The independent scalar rider motion is in pc_motion.wasm.
import {selectRidingCell} from './rider-pose.js?v=0.64';
// Source40a600 uses these separate run-direction bits in4b7ed0.
export function riderRunInputMask({forward=false,backward=false,left=false,right=false}={}) {
  return (forward?0x800:0)|(backward?0x1000:0)|(left?0x4000:0)|(right?0x2000:0);
}
export class RiderFall {
  constructor(data,{recoveryTicks=0}={}) {
    this.data=data;
    this.groups=data.groups;
    this.actions=data.fallActions;
    this.recoveryTicks=recoveryTicks;
    this.reset();
  }
  reset() {
    this.detachedRoads?.release();this.roadRoute=null;
    this.fallState=0;this.event=0;this.action=2;this.queued=-1;
    this.fallTicks=-1;this.landingTicks=-1;this.restTicks=-1;
    this.frame=0;this.deadline=-1;this.loops=0;
    this.riderProgress=0;this.riderLateral=0;this.riderSpeed=0;
    this.riderHeight=0;
    this.riderHeading=0;
    this.manualRun=false;
    this.bike={actions:this.actions,action:0,queued:-1,frame:0,deadline:-1,loops:0};
    // ROADRASH.EXE 0x455eb0 uses Visual C++ 1998's rand LCG. Its original
    // global seed/call sequence is not established, so only the local branch
    // distribution is reproduced here.
    this.randomState=Date.now()>>>0;
  }
  setAction(action) {
    if(this.action===action)return;
    this.action=action;this.frame=0;this.deadline=-1;this.loops=0;this.queued=-1;
  }
  rand() {
    this.randomState=(Math.imul(this.randomState,0x343fd)+0x269ec3)>>>0;
    return (this.randomState>>>16)&0x7fff;
  }
  transitionWhileFalling() {
    // ROADRASH.EXE 0x407f30, state +0x2f4 == 1. The height gate is
    // checked before advancing the action descriptor at 0x43ae90.
    if(this.riderSpeed===0) {
      this.fallState=2;this.setAction(36);this.queued=37;return;
    }
    if(this.action===33||this.action===35) {
      if(this.riderHeight>0xfff)return;
      if(this.action===33) {
        this.setAction(34);
        this.queued=this.riderSpeed<0x1f41?
          ((this.rand()&3)===0?30:28):29;
      } else {
        this.setAction(29);this.queued=29;
      }
      return;
    }
    if(this.action===34)return;
    if(this.riderSpeed<0x1b59) {
      if(this.riderSpeed<0x9c4) {this.setAction(36);return;}
      const selected=this.rand();
      if((selected&3)===0||this.action===28||this.action===29) {
        const roll=this.rand()&3;
        this.queued=roll<2?30:roll===2?31:32;
      }
    } else if(this.action!==28&&this.action!==29) {
      this.setAction(29);
    } else {
      this.queued=28;
    }
  }
  enter(event,progress,lateral) {
    if(this.fallState!==0)return false;
    this.fallTicks=-1;this.landingTicks=-1;this.restTicks=-1;
    this.fallState=1;this.event=event;
    this.riderProgress=progress;this.riderLateral=lateral;
    this.queued=-1;
    // 0x403d60: event 2 Rol, 3 Fly, 4/5 Fal, default Fly.
    this.setAction(event===2?29:event===4||event===5?35:33);
    return true;
  }
  advanceAction(tick) {
    let frames=this.actions[String(this.action)];
    if(!frames)return;
    let descriptor=frames[this.frame];
    if(this.deadline<0){
      // Extend only the first prone cell. Every authored getting-up frame
      // still plays, followed by the ordinary pause, run and mount actions.
      const natural=frames.reduce((n,row)=>n+row.durationTicks,0);
      const rest=this.action===36&&this.frame===0?Math.max(0,(this.recoveryTicks??0)-natural):0;
      this.deadline=tick+descriptor.durationTicks+rest;
    }
    while(tick>=this.deadline) {
      const control=descriptor.control&15;
      if(control===0 && this.frame+1<frames.length) {
        this.frame++;
      } else if(control===1 && this.queued<0) {
        this.frame=descriptor.control>>4;
        this.loops++;
      } else if(this.queued>=0) {
        const next=this.queued;
        this.queued=-1;
        this.action=next;this.frame=0;this.loops=0;
        if(!this.actions[String(next)])return;
        frames=this.actions[String(next)];
      } else {
        // An action with no queued successor stays at its final cell until
        // the source state callback selects another action.
        return;
      }
      descriptor=this.actions[String(this.action)][this.frame];
      this.deadline+=descriptor.durationTicks;
    }
  }
  tick(tick,core,progress,lateral,bikeRawSpeed=0,runInput=null) {
    if(!this.fallState)return;
    const roads=runInput?.detachedRoads;
    roads?.ensure();
    // 0x407a90 is the independent bike callback. A moving loose bike
    // starts BFaL/BFaR, then BSpL; a stopped bike displays BStL. State3
    // clears its descriptor while MntL contains the mounting bike.
    if(this.fallState===1||this.fallState===2) {
      if(bikeRawSpeed===0)RiderFall.prototype.setAction.call(this.bike,48);
      else if(this.bike.action<44||this.bike.action>48) {
        RiderFall.prototype.setAction.call(this.bike,46+((this.rand()&1)===0?1:0));
        this.bike.queued=44;
      }
      RiderFall.prototype.advanceAction.call(this.bike,tick);
    }
    // 0x406890 -> 0x43adc0 updates the detached rider, independently of
    // the bike's 0x4395e0 motion. Run uses 0x40a600's target direction.
    this.manualRun=false;
    if(this.fallState===2 && this.action===38 && !runInput?.deferRunControl) {
      // 40a785..40a834 tests the pre-integration position and returns on
      // mount/disabled-bike recovery before considering run direction.
      // A post-step mount would remove this rider from the subsequent
      // contact pass on the very tick it first enters a car's bounds.
      const riderProgress=core.pc_rider_progress(),riderLateral=core.pc_rider_lateral();
      const target=roads?.target()??{progress,lateral};
      if(Math.abs(target.progress-riderProgress)<=(0x4b0>>7) &&
         Math.abs(target.lateral-riderLateral-6000)<0x1771) {
        if((runInput?.bikeCondition??1)!==0) {
          if(roads)roads.mount();else core.pc_rider_mount();
          this.fallState=3;this.setAction(41);this.queued=2;
        } else {
          // Native40a7d5 changes only rider+ec and action37. Preserve
          // contact separation, heading and all other physical fields.
          core.pc_rider_set_contact(riderProgress,riderLateral,0,
            core.pc_rider_lateral_speed(),core.pc_rider_height(),core.pc_rider_vertical_speed());
          this.setAction(37);
        }
      } else if(roads) {
        this.manualRun=!!core.pc_rider_run_input_target(runInput?.mask|0,Number(runInput?.enabled!==false),target.progress,target.lateral);
      } else if(runInput) {
        this.manualRun=!!core.pc_rider_run_input(runInput.mask|0,Number(runInput.enabled!==false));
      } else core.pc_rider_run_toward();
    }
    if(this.fallState!==3){if(roads)roads.step(1);else core.pc_rider_step(1);}
    this.riderProgress=core.pc_rider_progress();
    this.riderLateral=core.pc_rider_lateral();
    this.riderSpeed=core.pc_rider_speed();
    this.riderHeight=core.pc_rider_height();
    this.riderHeading=core.pc_rider_heading();
    // 0x407bd0 dispatches the state callback before 0x407f30 advances
    // the action clock. Keep that ordering for Sprk and Mnt transitions.
    if(this.fallState===2) {
      if(this.action===37 && this.loops>1 && this.queued<0)this.queued=38;
    } else if(this.fallState===3 && this.action!==41) {
      this.reset();return;
    }
    if(this.fallState===1)this.transitionWhileFalling();
    // The cop's loose bike and rider have independent animation clocks.
    // Keep the impact origin across changes of the ordinary rider descriptor.
    this.fallTicks++;
    if(this.action===33||this.action===35){
      this.landingTicks=-1;this.restTicks=-1;
    }else{
      // A cop resolves Lan to FFl immediately. There is no Lan hold to
      // suppress the low-speed check on the next 407f30 callback.
      this.landingTicks++;
      if(this.fallState===2||this.restTicks>=0||(this.landingTicks>0&&this.riderSpeed<0x9c4))
        this.restTicks++;
    }
    this.advanceAction(tick);
  }
  pose(view={}) {
    const descriptor=this.actions[String(this.action)]?.[this.frame];
    if(!descriptor)return null;
    return selectRidingCell({groups:this.groups,ridingActions:{[this.action]:descriptor}},
      this.action,view);
  }
  slot(view={}) {return this.pose(view)?.slot??null;}
  flags(view={}) {return this.pose(view)?.flags??0;}
  bikePose(view={}) {
    if(this.fallState!==1&&this.fallState!==2)return null;
    const descriptor=this.actions[String(this.bike.action)]?.[this.bike.frame];
    if(!descriptor)return null;
    return selectRidingCell({groups:this.groups,ridingActions:{[this.bike.action]:descriptor}},
      this.bike.action,view);
  }
}
