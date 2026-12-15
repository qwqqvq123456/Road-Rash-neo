// Playgama Ad standalone v0.3. No SDK traffic until a rider chooses an ad.
export const dailyLimit=3, dailyPoints=100;
export const shanghaiDay=ms=>new Date(ms+8*3600000).toISOString().slice(0,10);
export function dailyCount(profile,day){
  const stamp=profile.dailySponsor;
  return stamp?.day>=day?stamp.count:0;
}
export function creditDaily(profile,day){
  const count=dailyCount(profile,day);
  if(count>=dailyLimit||profile.dailySponsor?.day>day||!Number.isSafeInteger(profile.wallet+dailyPoints))return false;
  profile.dailySponsor={day,count:count+1};
  profile.wallet+=dailyPoints;
  return true;
}

export function recoveryCheckpoint(saved){
  if(!saved||saved.sponsorUsed||saved.arrestPending===undefined)return null;
  const next=structuredClone(saved);
  // Reuse the last safe mounted save, including its wager, cargo and field.
  // Remove nearby officers to prevent another instant arrest.
  next.sponsorUsed=true;
  next.officers=[];
  delete next.police;
  next.wanted={heat:0,assaults:next.arrestPending,escapeTicks:0,lastSeen:next.player.progress,aircraftLagM:0,pending:false};
  delete next.arrestPending;
  return next;
}

export function playVideo(sdk,onShow,grant,{loadMs=12000,showMs=180000}={}){
  return new Promise(resolve=>{
    let done=false,shown=false,earned=false,timer;
    const finish=reason=>{
      if(done)return;
      done=true;clearTimeout(timer);
      resolve(earned?'completed':reason);
    };
    timer=setTimeout(()=>finish('timeout'),loadMs);
    Promise.resolve().then(sdk).then(api=>{
      if(!done)return api.requestOutOfPageAd('rewarded');
    }).then(ad=>{
      if(done)return;
      const show=()=>{
        if(shown||done)return;
        shown=true;
        clearTimeout(timer);
        timer=setTimeout(()=>finish('timeout'),showMs);
        try{ad.show();}catch{finish('error');}
      };
      let rendered=false;
      const renderedOnce=()=>{
        if(!shown||done||rendered)return;
        rendered=true;onShow();
      };
      ad.addEventListener('ready',show);
      ad.addEventListener('rendered',renderedOnce);
      ad.addEventListener('empty',()=>finish('empty'));
      ad.addEventListener('closed',()=>finish('skipped'));
      ad.addEventListener('rewarded',()=>{
        if(done||earned||!shown)return;
        renderedOnce();
        earned=true;
        // Commit before closed, including when the user immediately exits the tab.
        try{grant();}catch{earned=false;finish('error');}
      });
      if(ad.state==='ready')show();
      if(ad.state==='empty'||ad.state==='closed')finish('empty');
    }).catch(()=>finish('error'));
  });
}

// Keep third-party consent separate from optional first-party game statistics.
function askForAds(){
  return new Promise(resolve=>{
    const dialog=document.createElement('dialog');
    dialog.className='ad-choice';
    dialog.setAttribute('aria-labelledby','ad-choice-title');
    dialog.innerHTML=`<form method="dialog">
      <small>PLAYGAMA · 自愿观看</small><h2 id="ad-choice-title">播放奖励广告？</h2>
      <p>同意后，本页会加载 Playgama。为投放和衡量广告，Playgama 及广告合作方可能使用 Cookie，处理 IP 地址、设备信息和广告互动数据，数据可能传至境外。</p>
      <p>不看也能正常游戏。仅在看完后发放游戏内奖励，不能兑换现金。重新打开游戏会再次询问。</p>
      <a href="https://playgama.com/confidential" target="_blank" rel="noopener noreferrer">查看 Playgama 隐私政策 ↗</a>
      <div><button value="cancel" autofocus>暂不观看</button><button value="play">同意并播放</button></div>
    </form>`;
    dialog.addEventListener('close',()=>{dialog.remove();resolve(dialog.returnValue==='play');},{once:true});
    document.body.append(dialog);
    dialog.showModal();
  });
}

function loadSDK(clid){
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='https://playgama.com/ads/v0.3.js?clid='+encodeURIComponent(clid);
    script.async=true;
    script.onerror=()=>{script.remove();reject(Error('SDK unavailable'));};
    window.pgAdsCallbacks??=[];
    window.pgAdsCallbacks.push(async()=>{
      try{await window.pgAds.init();resolve(window.pgAds);}
      catch(error){reject(error);}
    });
    document.head.append(script);
  });
}

export function cityServices(city,mode){
  const consentKey='moto.stats.choice',visitorKey='moto.stats.daily';
  let sdk,config,clock,playing=false,visited=false,adConsent=false;
  const now=()=>config?config.now+performance.now()-clock:Date.now();
  const day=()=>shanghaiDay(now());
  const randomId=()=>crypto.randomUUID().replaceAll('-','');
  const choice=()=>{try{return localStorage.getItem(consentKey);}catch{return 'no';}};
  function track(event,placement='',points=0){
    if(!config||choice()!=='yes')return;
    try{
      const today=day();
      let id=localStorage.getItem(visitorKey);
      if(!id?.startsWith(today+':')){
        id=today+':'+randomId();
        localStorage.setItem(visitorKey,id);
      }
      const body=JSON.stringify({id:randomId(),visitor:id.split(':')[1],city,mode,event,placement,points});
      fetch('/moto-ops/event',{method:'POST',body,headers:{'Content-Type':'application/json'},
        keepalive:true,credentials:'omit',referrerPolicy:'no-referrer'}).catch(()=>{});
    }catch{} // Analytics must never block the game.
  }
  function visit(){
    if(visited||!config||choice()!=='yes')return;
    visited=true;track('visit');
  }
  const ready=fetch('/moto-ops/config',{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',
    signal:globalThis.AbortSignal?.timeout?.(5000)}).then(r=>r.ok?r.json():null).then(c=>{
    if(!Number.isSafeInteger(c?.now))return;
    config=c;clock=performance.now();visit();
  }).catch(()=>{});
  const available=()=>Boolean(config?.clid&&navigator.onLine!==false);
  return {ready,day,available,track,choice,
    untilReset:()=>86400000-(now()+8*3600000)%86400000,
    get stats(){return !!config;},
    privacy(yes){
      try{
        localStorage.setItem(consentKey,yes?'yes':'no');
        if(!yes)localStorage.removeItem(visitorKey);
        visit();return true;
      }catch{return false;}
    },
    async watch(placement,grant){
      if(playing||!available())return 'empty';
      playing=true;
      try{
        if(document.fullscreenElement)await document.exitFullscreen();
        if(!adConsent)adConsent=await askForAds();
        if(!adConsent)return 'cancelled';
        track('request',placement);
        const getSDK=()=>sdk??=loadSDK(config.clid).catch(err=>{sdk=null;throw err;});
        const outcome=await playVideo(getSDK,()=>track('shown',placement),()=>{
          track('completed',placement);
          let value=false;
          try{value=grant();}catch{}
          if(value!==false)track('granted',placement,value);
          else track('save_error',placement);
        });
        if(outcome!=='completed')track(outcome,placement);
        return outcome;
      }catch{track('error',placement);return 'error';}
      finally{playing=false;}
    }
  };
}
