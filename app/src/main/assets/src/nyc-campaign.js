import {creditDaily,dailyCount,dailyLimit,dailyPoints,recoveryCheckpoint} from './city-rewards.js?v=rewards41';
import {EDO_ID,edoStops,edoKm,drawEdoItinerary} from './edo-course.js?v=city-feedback28';
import {placeVenueCursor,revealMenuPart,travelMenu} from './nyc-menu-motion.js?v=1.90';
import {createMenuInput} from './nyc-menu-input.js?v=2.01';
import {drawRivalBikeStyles} from './modern-riders.js?v=2.01';
import {treasures,treasureCollections,treasureIds,formatMass,formatBand} from './nyc-treasures.js?v=1.92';
import {bikes,garageClasses,supplies,skills,auctionRules,NYCMarket,readMarket,validProfile,normalizeRiderName} from './nyc-market.js?v=rewards41';
import {encodeProgress,decodeProgress,maxProgressBytes,validCheckpoint} from './nyc-progress.js?v=rewards41';
import {openSaveFile,sealSaveFile,saveFileOverhead,SaveFileError} from './save-file.js';
import {duelRivals,duelRival,podiumPrizes,finishBands,finishPrize,stakeStep,stakeCap,stakeLimit} from './nyc-race-terms.js?v=1.98';

const storeKey='moto.nyc.campaign.v1';
const bagNames={small:'小包',medium:'中包',large:'大包'};
const auctionCases={small:'拉链钱袋',medium:'皮革手提包',large:'锁扣旅行箱'};
const caseImage=size=>Object.hasOwn(auctionCases,size)?`<i class="auction-case case-${size}" aria-hidden="true"></i>`:image('bag');
const quality=['普通','高级','稀有','神器'];
const size=['小型','中型','大型'];
const asset='/public/nyc-run/';
function image(key){
  const {sheet,slot}=treasures[key]??{sheet:'keepsakes',slot:10};
  return `<i class="nyc-sprite" data-sheet="${sheet}" aria-hidden="true" style="--sx:${slot%4*100/3}%;--sy:${Math.floor(slot/4)*50}%"></i>`;
}
const button=(action,label,id='',css='',disabled=false)=>`<button type="button" class="${css}" data-nyc="${action}" data-id="${id}" ${disabled?'disabled':''}>${label}</button>`;
const points=n=>`${Number(n).toLocaleString('zh-CN')} 点`;
const pad=n=>String(Number(n)).padStart(3,'0');
const duelResult=r=>!r.wager?'':r.won?`领先 ${duelRival(r.wager.rival).name} · 返还 ${points(r.returned)}（含本金，净赢 ${points(r.returned-r.wager.stake)}）`:
  `对决 ${duelRival(r.wager.rival).name} 未胜 · 损失本金 ${points(r.wager.stake)}`;
const bidder=id=>id==='player'?'你':`匿名席位 ${Number(id)}`;

function itemCard(item,slot){
  const chip=(kind,content)=>{
    const source=item[kind+'Source'],style=['own','public','private'].includes(source)?source:'';
    return content===undefined?'':`<span class="nyc-chip ${style}">${content}</span>`;
  };
  const product=treasures[item.type];
  const contents=product?`${image(product.id)}${button('index',product.name,product.id,'nyc-index')}`:
    `<span class="nyc-seal-number" aria-hidden="true">${String(slot+1).padStart(2,'0')}</span><strong>封存物</strong>`;
  const mass=item.band?formatBand(item.band):formatMass(item.grams);
  const odds=item.rareRate===undefined?'':`<small class="item-odds">稀有及以上 ≈ ${item.rareRate}%</small>`;
  return `<article class="nyc-item ${product?'':'sealed'}">${contents}<strong class="item-mass">${mass}</strong>${odds}<div>${chip('size',size[item.size])}${chip('quality',quality[item.quality])}</div>${item.value===undefined?'':`<b>${points(item.value)}</b>`}</article>`;
}

export function createNYCCampaign(root,{startRace,checkCourse,practice=null,challenge=false,police=false,directLoop=false,edo=false,prepareOnLoad=false,requestCourse,onPageChange,ads,services,onRewardPlayback,musicEnabled,toggleBackgroundMusic}){
  const localOnly=document.documentElement.hasAttribute('data-4399');
  const menuInput=createMenuInput(root);
  let storage;
  try{if(!challenge)storage=localStorage;}catch{}
  const key=storeKey;
  function newChallengeMarket(){
    const market=new NYCMarket(undefined,{roundMs:11_000});
    if(!localOnly){try{market.profile.riderName=readMarket(localStorage,key).riderName||'';}catch{}}
    market.profile.tools.lens=1;
    market.profile.owned.club=true;
    market.profile.equipment.club=true;
    return market;
  }
  const savedProfile=challenge?null:readMarket(storage,key);
  if(localOnly&&savedProfile)delete savedProfile.riderName;
  if(savedProfile?.checkpoint&&!validCheckpoint(savedProfile.checkpoint))delete savedProfile.checkpoint;
  let model=challenge?newChallengeMarket():new NYCMarket(savedProfile);
  const sponsor=services&&!localOnly&&storage&&!practice&&!challenge?services:null;
  const canWatchWeb=()=>!!sponsor?.available();
  const arrested=()=>model.profile.checkpoint?.arrestPending!==undefined;
  function auctionPage(){
    if(arrested())return 'postrace';
    const phase=model.profile.auctionSession?.phase;
    if(!phase)return null;
    return phase==='offer'||phase==='summary'?'postrace':'hall';
  }
  model.expire();
  let page=auctionPage()||(challenge||directLoop?'launch':prepareOnLoad?'prepare':'street');
  let confirmingExit=false;
  let garageGrade=null,bikeChoice=null,supplyChoice=model.loadout().club?'club':'chain',bagChoice=null;
  let supplyReturn='street';
  let draftRival=null,draftStake=50;
  let nextField=null;
  function raceBikes(playerBike){
    if(nextField?.playerBike!==playerBike){
      nextField={playerBike,styles:drawRivalBikeStyles(14,playerBike)};
    }
    return nextField.styles;
  }
  let ready=false,busy=false,error='',message='',skill=null,indexEntry=null,clock=null;
  let finishCourseWait;
  const courseLoaded=new Promise(resolve=>{finishCourseWait=resolve;});
  let previous;
  try{previous=storage?.getItem(key);}catch{}
  function saveIsStale(){
    try{
      if(storage&&storage.getItem(key)!==previous){
        message=localOnly?'另一页已更新本地进度，请刷新后继续。':'另一页已更新存档。可先导出此页进度，或刷新读取最新存档。';
        return true;
      }
    }catch{}
    return false;
  }
  function persist(replace=false){
    if(challenge)return true;
    try{
      if(!storage)throw Error();
      if(!replace&&saveIsStale())return false;
      const raw=JSON.stringify(model.profile);
      storage.setItem(key,raw);previous=raw;
      return true;
    }catch{message=localOnly?'本地进度保存失败，请检查浏览器存储空间。':'浏览器未能写入存档，请导出进度文件。';return false;}
  }
  function readCurrentSettlement(){
    const raw=storage.getItem(key);
    if(raw===previous)return;
    model=new NYCMarket(readMarket(storage,key));
    if(localOnly)delete model.profile.riderName;
    previous=raw;
  }
  // Serialize wallet mutations across tabs. An ad can outlive the original
  // screen; never credit a newly imported save or a different race.
  async function sponsored(action){
    if(!sponsor||busy)return;
    const rescue=action==='rescue',daily=action==='daily';
    const cp=model.profile.checkpoint;
    const round=model.profile.completedRaces;
    if(rescue&&(!arrested()||!ready||!checkCourse(cp)))return;
    if(daily?page!=='street':page!=='postrace')return;
    if(!daily&&!rescue&&!model.canChooseRacePrize(round))return;
    if(!canWatchWeb()){message='当前没有可用广告，请稍后再试。';render();return;}
    busy=true;message='正在请求广告…';render();
    let saved=false,next=null;
    async function decide(){
      if(saveIsStale())return;
      if(daily&&dailyCount(model.profile,sponsor.day())>=dailyLimit){message='今日补给已领完。';return;}
      onRewardPlayback?.(true);
      const outcome=await sponsor.watch(action,()=>{
        if(saveIsStale())return false;
        const before=structuredClone(model.profile);
        let pointsGranted=0;
        if(rescue){
          next=recoveryCheckpoint(cp);
          if(!next)return false;
          model.profile.checkpoint=next;
        }else if(daily){
          if(!creditDaily(model.profile,sponsor.day()))return false;
          pointsGranted=dailyPoints;
        }else{
          if(!model.chooseRacePrize(round,'doubled'))return false;
          pointsGranted=model.profile.lastRace.prize;
        }
        if(!persist()){model.profile=before;return false;}
        saved=true;
        return pointsGranted;
      });
      if(saved){
        if(rescue){
          try{await launchRace(next);}
          catch{message='续跑已保存，请从主菜单继续比赛。';}
        }else message='已加领 '+points(daily?dailyPoints:model.profile.lastRace.prize)+'。';
      }else if(outcome==='completed'){
        if(!saveIsStale())message='未能保存奖励，请检查本机存储空间。';
      }else if(outcome==='cancelled')message='';
      else message=outcome==='skipped'?'广告未看完，未扣次数。':'广告暂不可用，未扣次数。可稍后再试。';
    }
    try{
      if(navigator.locks)await navigator.locks.request('moto.city.sponsor',{ifAvailable:true},lock=>{
        if(lock)return decide();
        message='另一页正在领取奖励。';
      });
      else await decide();
    }catch{message='广告暂不可用，请稍后重试。';}
    finally{
      onRewardPlayback?.(false);busy=false;
      if(!root.hidden){
        try{readCurrentSettlement();}catch{message='浏览器存储不可用，请检查本机设置。';}
        page=auctionPage()||'street';render();
      }
    }
  }
  async function settleRacePrize(choice){
    if(choice==='doubled'&&!localOnly)return sponsored('prize');
    const raceNumber=model.profile.completedRaces;
    if(page!=='postrace'||!model.canChooseRacePrize(raceNumber))return;
    busy=true;
    message='';
    async function decide(){
      readCurrentSettlement();
      if(!model.canChooseRacePrize(raceNumber))return;
      if(choice==='doubled'){
        onRewardPlayback?.(true);
        const playback=ads.showRewarded(()=>{
          readCurrentSettlement();
          if(model.markRaceRewardStarted(raceNumber))persist();
        });
        render();
        const outcome=await playback;
        if(outcome!=='completed'){
          message=outcome==='skipped'?'广告未看完。原名次奖金已保留。':'暂无可播放的广告，可普通结算或稍后重试。';
          return;
        }
        readCurrentSettlement();
      }
      const before=structuredClone(model.profile);
      const decision=model.chooseRacePrize(raceNumber,choice);
      if(!decision)return;
      if(!persist()){model.profile=before;return;}
      if(localOnly&&decision.interstitial)await ads?.showInterstitial();
    }
    try{
      // Keep two tabs on the same receipt from issuing competing ad requests.
      if(navigator.locks){
        await navigator.locks.request(localOnly?'moto.4399.race-settlement':'moto.city.sponsor',{ifAvailable:true},async lock=>{
          if(lock)await decide();
          else message='另一页正在处理本场奖金。';
        });
      }else await decide();
    }catch{message='结算暂时未完成，请重试。';}
    finally{
      if(choice==='doubled')onRewardPlayback?.(false);
      busy=false;
      page=auctionPage()||'street';
      render();
    }
  }
  const picker=localOnly?null:document.createElement('input');
  if(picker){picker.type='file';picker.accept='.motosave,.json,application/json,application/octet-stream';}
  picker?.addEventListener('change',async()=>{
    const file=picker.files[0];if(!file)return;
    picker.value='';
    try{
      if(file.size>maxProgressBytes+saveFileOverhead)throw new SaveFileError('进度文件过大。');
      const {text,legacy}=openSaveFile(new Uint8Array(await file.arrayBuffer()),'nyc',maxProgressBytes,file.name);
      const profile=decodeProgress(text);
      if(profile.checkpoint&&!ready){
        requestCourse?.();
        if(!await courseLoaded)throw Error('赛道加载失败，请刷新后重试。');
      }
      if(profile.checkpoint&&!checkCourse(profile.checkpoint))throw Error('此比赛存档与当前赛道不匹配，请切换到对应城市后载入。');
      const note=legacy?'这是旧版明文存档，无法校验是否改过。仅迁移你信任的备份。\n\n':'';
      if(!window.confirm(note+`载入 ${bikes[profile.bike].name}、余额 ${points(profile.wallet)} 的存档？这会替换本机长岛市进度。`))return;
      // Daily quota belongs to this browser, not to an imported save.
      if(sponsor){
        const current=readMarket(storage,key).dailySponsor;
        if(current)profile.dailySponsor=current;
        else delete profile.dailySponsor;
      }
      const restored=new NYCMarket(profile);restored.expire();
      const old=model;model=restored;
      if(!persist(true)){model=old;render();return;}
      confirmingExit=false;catalogOpen=false;skill=null;indexEntry=null;bagChoice=null;bikeChoice=null;draftRival=null;
      page=auctionPage()||'street';
      message='已载入进度文件。';
    }catch(err){message=err instanceof SaveFileError||err.message.startsWith('赛道加载失败')||err.message.startsWith('此比赛')?err.message:'无法载入此文件，请选择有效的长岛市进度存档。';}
    render();
  });
  function exportFile(){
    if(localOnly)return;
    try{
      const bytes=sealSaveFile(encodeProgress(model.profile),'nyc',maxProgressBytes);
      const url=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
      const link=document.createElement('a');link.href=url;link.download='长岛市环线-'+new Date().toISOString().slice(0,10)+'.motosave';
      document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }catch(err){
      message=err instanceof SaveFileError?err.message:'未能导出存档，请重试。';
      if(root.hidden)document.getElementById('ride-save-status').textContent=message;
      else render();
    }
  }
  const riderName=()=>localOnly?'玩家':model.profile.riderName||'玩家';
  const nameDialog=document.getElementById('nyc-rider-dialog');
  const nameInput=nameDialog?.querySelector('input');
  nameDialog?.querySelector('[data-dismiss]').addEventListener('click',()=>nameDialog.close());
  nameInput?.addEventListener('input',()=>nameInput.setCustomValidity(''));
  nameDialog?.addEventListener('close',()=>{
    root.inert=false;
    root.querySelector('[data-nyc="rename"]')?.focus({preventScroll:true});
  });
  nameDialog?.querySelector('form').addEventListener('submit',event=>{
    event.preventDefault();
    if(localOnly)return;
    const next=normalizeRiderName(nameInput.value);
    if(next===null){
      nameInput.setCustomValidity('请使用最多 12 个可见字符。');nameInput.reportValidity();return;
    }
    const previousName=model.profile.riderName;
    model.profile.riderName=next;
    if(!persist())model.profile.riderName=previousName;
    nameDialog.close();render();
  });
  async function launchRace(checkpoint,wager=null){
    const loadout=checkpoint?{bike:bikes[checkpoint.bike],hanger:checkpoint.hanger,club:checkpoint.club,
      weapon:checkpoint.weapon,issuedWeapon:checkpoint.issuedWeapon,wager:checkpoint.wager}:{...model.loadout(),wager};
    if(police)Object.assign(loadout,{bike:bikes.tt32,weapon:1,club:true,hanger:false,wager:null});
    loadout.rivalStyles=checkpoint?.rivalStyles??raceBikes(loadout.bike.style);
    await startRace(loadout,checkpoint);
    nextField=null;
  }

  function show(next){page=next;root.hidden=false;document.body.classList.add('nyc-front');render();menuInput.show();}
  function hide(){clearTimeout(clock);root.hidden=true;menuInput.hide();onPageChange?.(null);document.body.classList.remove('nyc-front');}
  const exits={street:['garage','supply','prepare'],garage:['street'],supply:['street','prepare'],prepare:['street','supply']};
  const back=()=>page==='supply'&&supplyReturn==='prepare'?button('page','← 返回赛事准备','prepare','street-back'):
    button('page','← 返回主菜单','street','street-back');

  const choice=(action,label,id,current)=>`<button type="button" data-nyc="${action}" data-id="${id}" aria-pressed="${id===current}">${label}</button>`;
  const heading=title=>`<h1 class="nyc-scene-title">${title}</h1>`;

  const homeVenues={
    street:['狂暴之路',edo?'江户市山麓线':'曼哈顿双桥环线',edo?edoKm+' KM':'26.2 KM'],
    garage:['摩托车行','车型展厅',Object.keys(bikes).length+' 款座驾'],
    supply:['道具商店','随车装备','鉴宝工具'],
    hall:['东河拍卖厅','赛后开放',auctionRules.rounds+' 轮竞价'],
    prepare:[edo?'江户市山麓线':'长岛市双桥环线','公路竞速',edo?edoKm+' KM':'26.2 KM']
  };
  let selectedVenue=model.profile.checkpoint?'resume':'street';
  function venueCopy(venue){
    if(venue!=='resume')return homeVenues[venue];
    const checkpoint=model.profile.checkpoint;
    const bags=checkpoint.bags.filter(bag=>bag.holder==='player').length;
    return ['继续比赛',bikes[checkpoint.bike].name,'赛中存档 · 携带 '+bags+' 包'];
  }
  function previewVenue(target){
    if(page!=='street')return;
    const card=target?.closest?.('.race-destinations button');
    if(!card)return;
    const venue=card.dataset.nyc==='continue'?'resume':card.dataset.id;
    const home=card.closest('.race-home');
    if(!home||home.dataset.venue===venue)return;
    selectedVenue=venue;
    home.dataset.venue=venue;
    home.querySelector('.is-current')?.classList.remove('is-current');
    card.classList.add('is-current');
    placeVenueCursor(home);
    const layers=home.previousElementSibling.children;
    const old=layers[0].classList.contains('on-air')?layers[0]:layers[1];
    const next=old===layers[0]?layers[1]:layers[0];
    next.dataset.venue=venue;next.classList.add('on-air');old.classList.remove('on-air');
    const [name,category,detail]=venueCopy(venue);
    home.querySelector('h1').textContent=name;
    home.querySelector('.venue-category').textContent=category;
    home.querySelector('.venue-detail').textContent=detail;
    revealMenuPart(home.querySelector('.venue-caption'),10);
  }
  root.addEventListener('pointerover',event=>{
    if(event.pointerType==='mouse')previewVenue(event.target);
  });
  root.addEventListener('pointermove',event=>{
    if(event.pointerType==='mouse'&&(event.movementX||event.movementY))previewVenue(event.target);
  });
  root.addEventListener('focusin',event=>previewVenue(event.target));
  new ResizeObserver(()=>placeVenueCursor(root.querySelector('.race-home'))).observe(root);

  const disclosure='<small class="sponsor-note">自愿观看 · 播放时将连接 Playgama 广告服务</small>';
  function dailyOffer(){
    if(!canWatchWeb())return '';
    const left=dailyLimit-dailyCount(model.profile,sponsor.day());
    return `<div class="daily-offer">
      ${button('daily',`<span>每日补给 · ${left} / ${dailyLimit} 次可领</span><b>${left?'看广告 +'+points(dailyPoints):'今日已领完'}</b>`,'','sponsor-button',busy||!left)}
      <small>Playgama · 北京时间零点刷新</small></div>`;
  }
  function privacy(){
    if(!services?.stats)return '';
    const choice=services.choice();
    return `<details class="city-privacy" data-panel="stats" ${choice?'':'open'}>
      <summary>游戏统计 · ${choice==='yes'?'已开启':choice?'已关闭':'可选'}</summary>
      <div><span>允许统计访问、比赛和广告完成情况？随机标识每日更换，记录保留 30 天，不上传昵称或存档。</span>
      ${choice!=='yes'?button('stats-yes','允许'):''}${choice!=='no'?button('stats-no',choice?'关闭统计':'不用了'):''}</div></details>`;
  }
  function street(){
    const resume=Boolean(model.profile.checkpoint);
    if(selectedVenue==='resume'&&!resume)selectedVenue='street';
    const [name,category,detail]=venueCopy(selectedVenue);
    const primary=resume?'resume':'prepare';
    const card=(id,label)=>{
      const main=id===primary;
      const active=id===selectedVenue||(main&&selectedVenue==='street');
      const css=[main?'race-enter':'',active?'is-current':''].filter(Boolean).join(' ');
      if(id==='hall')return `<button type="button" data-nyc="auction-preview" data-id="hall" aria-disabled="true" class="${css}"><span>${label}<small class="venue-locked">赛后开放</small></span></button>`;
      return button(id==='resume'?'continue':'page','<span>'+label+'</span>',id==='resume'?'':id,css,id==='resume'&&!ready);
    };
    return `<div class="venue-stage" aria-hidden="true"><i class="venue-photo on-air" data-venue="${selectedVenue}"></i><i class="venue-photo"></i></div>
      ${localOnly?'':'<button type="button" data-nyc="rename" class="nyc-rider-badge" aria-label="修改车手昵称" aria-haspopup="dialog"><span>车手</span><strong></strong><svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m3 13.5-.8 4.3 4.3-.8L17 6.5 13.5 3zM11.5 5l3.5 3.5"/></svg></button>'}
      ${dailyOffer()}
      <section class="race-home" data-venue="${selectedVenue}"><div class="venue-caption"><p><b class="venue-category">${category}</b><span class="venue-detail">${detail}</span></p><h1>${name}</h1></div>
      <nav aria-label="主菜单"><div class="race-destinations">
        ${resume?card('resume','继续比赛'):''}${card('prepare','赛事准备')}
        ${card('garage','摩托车行')}${card('supply','道具商店')}${card('hall','东河拍卖厅')}
        <i class="venue-cursor" hidden aria-hidden="true"></i>
      </div></nav></section>`;
  }

  function garage(){
    return `<section class="garage-directory"><h1>摩托车行</h1>
      <nav class="garage-categories" aria-label="摩托种类">${garageClasses.map(t=>{
        const row=Object.keys(showroomRows[t.grade]);
        const available=row.map(id=>model.bikeOffer(id)).filter(offer=>!offer.owned);
        const hint=!available.length?'已全部拥有':available.some(offer=>offer.gift)?'任选一辆免费领':points(Math.min(...available.map(offer=>offer.price)))+'起';
        return button('grade',`<i>${t.grade}</i><span>${t.name}<small>${hint}</small></span>`,t.grade);
      }).join('')}</nav></section>`;
  }

  // The order is fixed by the photographed lineup, independently of prices.
  const showroomRows={
    C:{tt27:244,tt12:213,kawasaki:211,tt10:232},
    B:{aurora:207,tt5:173,ducati:174,candy:168,tt23:178},
    A:{bmw:215,tt21:167,honda:169,tt57:168,yamaha:181},
    S:{tt1:238,suzuki:217,tt35:222,tt32:223}
  };
  const showroomPhoto=id=>`${asset}showroom-art/${id}.webp?v=1.72`;
  let showroomScroll=0;
  function warmBikePhoto(event){
    const bike=event.target.closest('.showroom-bike');
    if(bike&&page==='showroom'&&!bike.dataset.warmed){
      bike.dataset.warmed='1';
      new Image().src=showroomPhoto(bike.dataset.id);
    }
  }
  root.addEventListener('pointerover',warmBikePhoto);
  root.addEventListener('focusin',warmBikePhoto);
  function showroom(view,close){
    if(close)return bikeDetail(view);
    const layout=showroomRows[garageGrade],row=Object.keys(layout);
    const columns=Object.values(layout).map(width=>width+'fr').join(' ');
    return `${heading(bikes[row[0]].className+'展厅')}
      <div class="showroom-scroll"><nav class="showroom-photo" aria-label="选择摩托" style="--columns:${columns}">
        <img src="${showroomPhoto(garageGrade)}" alt="">
        <div class="showroom-picks">${row.map(id=>{
          const offer=model.bikeOffer(id);
          const label=id===view.bike?'当前座驾':offer.owned?'已拥有':offer.gift?'0 点 · 可选领':points(offer.price);
          return button('bike',`<span>${bikes[id].name}<small>${label}</small></span>`,id,'showroom-bike');
        }).join('')}</div>
      </nav></div><small class="showroom-swipe">左右滑动选车</small>`;
  }

  function bikeDetail(view){
    const bike=bikes[bikeChoice],equipped=view.bike===bike.style;
    const {owned,gift,price}=model.bikeOffer(bikeChoice);
    const shortfall=price-view.wallet;
    const pace=model.profile.lastRace?.place||8;
    const racesToBuy=Math.ceil(shortfall/finishPrize(pace));
    return `<div class="showroom-stage" style="--photo:url('${showroomPhoto(bike.style)}')">
        <div class="showroom-lens"><img class="showroom-angle" src="${showroomPhoto(bike.style)}" alt="${bike.name} 车头右前方近景"></div>
      </div>
      <section class="garage-specs" aria-label="车辆参数与购买">
        <div class="garage-identity"><div class="garage-class"><b>${bike.grade}</b> ${bike.className}组</div>
          <h1>${bike.name}</h1></div>
        <div class="garage-purchase">
          <div class="garage-price"><span>${owned?'持有状态':gift?'街道自选价':'售价'}</span>${owned?'<strong class="garage-owned">已拥有</strong>':
            `<strong>${price.toLocaleString('zh-CN')} <small>点</small></strong>`}</div>
          <div class="garage-balance">余额 <b>${points(view.wallet)}</b></div>
          ${owned?button('equip',equipped?'当前座驾':'设为座驾',bike.style,'primary',equipped):
            button('buy',gift?'免费领车':shortfall>0?`还差 ${points(shortfall)}`:'购买摩托',bike.style,'primary',shortfall>0)}
          ${gift?'<small class="garage-saving">街道组任选一辆免费，领取后立即设为座驾。</small>':
            !owned&&shortfall>0?`<small class="garage-saving">每场跑到第 ${pace} 名，单靠奖金再跑 ${racesToBuy} 场可买。</small>`:''}
        </div>
        <section class="garage-performance" aria-label="车辆性能">
          <dl class="garage-speeds">
            <div><dt>空载极速</dt><dd>${bike.top} <small>MPH</small></dd></div>
            <div><dt>起步 0–60 MPH</dt><dd>${bike.launch.toFixed(2)} <small>秒</small></dd></div>
          </dl>
          <details class="garage-technical"><summary>更多性能参数</summary>
            <dl class="garage-times">
              <div><dt>负载 12 kg 极速</dt><dd>${bike.loaded} <small>MPH</small></dd></div>
              <div><dt>再加速 60–100 MPH</dt><dd>${bike.roll.toFixed(2)} <small>秒</small></dd></div>
              <div><dt>制动 100–0 MPH</dt><dd>${bike.brake.toFixed(2)} <small>秒</small></dd></div>
            </dl>
          </details>
        </section>
      </section>`;
  }

  function returnInGarage(){
    const fromDetail=page==='bike-detail';
    message='';
    show(fromDetail?'showroom':'garage');
    const action=fromDetail?'bike':'grade',id=fromDetail?bikeChoice:garageGrade;
    const target=root.querySelector(`[data-nyc="${action}"][data-id="${id}"]`);
    target?.focus({preventScroll:true});
  }

  const gearCells={rack:0,club:1,probe:2,lens:3,scan:4,rare:5};
  const gearShelves={ride:{name:'随车装备',ids:['club','chain','rack']},auction:{name:'鉴宝工具',ids:['probe','lens','scan','rare']}};
  function gearArt(id){
    if(id==='chain')return '<i class="gear-art chain-art" aria-hidden="true"></i>';
    const cell=gearCells[id];
    return `<i class="gear-art" aria-hidden="true" style="--x:${cell%3*50}%;--y:${Math.floor(cell/3)*100}%"></i>`;
  }

  function supply(view){
    const id=supplyChoice,item=supplies[id],owned=view.owned[id],equipped=view.equipment[id];
    const stock=item.equippable?(owned?(equipped?'已装备':'已拥有'):'未购入'):`库存 ${view.tools[id]??0} 件`;
    const shelfId=item.equippable?'ride':'auction';
    const shelf=gearShelves[shelfId];
    const purchase=owned?button('equip',equipped?'卸下装备':'立即装备',id,'primary'):
      button('buy',view.wallet<item.price?`还差 ${points(item.price-view.wallet)}`:item.equippable?'购买并装备':'购买一件',id,'primary',view.wallet<item.price);
    return `${heading('道具商店')}<div class="gear-counter">
      <div class="gear-display">${gearArt(id)}</div>
      <section class="gear-ticket"><div class="gear-meta"><span>${item.weapon?'单局武器':item.equippable?'载货装备':'拍卖鉴定工具'}</span><b>${stock}</b></div>
      <h2>${item.name}</h2><p>${item.detail}</p>
      ${item.weapon?`<dl><div><dt>相对徒手伤害</dt><dd>${id==='club'?'1.25':'1.50'} ×</dd></div></dl>`:''}
      <div class="ticket-price"><span>售价</span><strong>${points(item.price)}</strong></div>${purchase}</section>
      </div><nav class="gear-stock" aria-label="选择道具">
        <div class="gear-shelves" role="group" aria-label="道具分类">${Object.entries(gearShelves).map(([key,group])=>choice('shelf',group.name,key,shelfId)).join('')}</div>
        <div class="gear-products" role="group" aria-label="${shelf.name}">${shelf.ids.map(key=>choice('supply',
          `${gearArt(key)}<span>${supplies[key].name}</span><small>${view.equipment[key]?'已装备':view.owned[key]?'已拥有':points(supplies[key].price)}</small>`,key,id)).join('')}</div></nav>`;
  }

  const prepTitles={route:'赛道路线',gear:'随车装备',duel:'车手对决',prizes:'完赛奖金'};
  let prepSection=null;

  function prepSlot(view,ids,label){
    const equipped=ids.find(id=>view.owned[id]&&view.equipment[id]);
    const owned=ids.find(id=>view.owned[id]);
    const id=equipped??owned??ids[0],item=supplies[id];
    const title=equipped||owned?item.name:item.weapon?'选购武器':'选购挂架';
    const detail=equipped?'已装备 · 管理':owned?'去装备':points(item.price)+(item.weapon?'起':'');
    return `<button type="button" class="prep-slot" data-nyc="page" data-id="supply" data-gear="${id}">
      ${gearArt(id)}<span><small>${label}</small><strong>${title}</strong></span><b>${detail} ›</b></button>`;
  }

  function duelTerms(view){
    const limit=stakeLimit(view.wallet),rival=limit>=stakeStep?duelRival(draftRival):null;
    const stake=Math.min(draftStake,limit);
    const styles=raceBikes(view.bike);
    return `<p class="event-help">选一位对手，押自己先于对方冲线。</p>
      <div class="duel-grid" role="group" aria-label="选择对手">
        ${duelRivals.map(r=>{
          const bike=bikes[styles[r.id]];
          return `<button type="button" data-nyc="duel" data-id="${r.id}" aria-pressed="${rival?.id===r.id}" ${limit<stakeStep?'disabled':''}>
            <span class="duel-rider-view"><img class="duel-bike" src="/public/assets/custom-bikes/animated/rivals/portraits/${bike.style}.webp" alt=""></span>
            <span class="duel-entry"><strong>${r.name}</strong><span class="duel-bike-name">${bike.name}</span><small>${r.weapon}</small><b>×${r.odds}</b></span>
          </button>`;
        }).join('')}
      </div>
      ${rival?`<div class="duel-stake"><label for="nyc-stake">押注 <output id="nyc-stake-amount" for="nyc-stake">${points(stake)}</output></label>
        <input id="nyc-stake" type="range" min="${stakeStep}" max="${limit}" step="${stakeStep}" value="${stake}" aria-valuetext="${points(stake)}">
        <small>胜出含本金返还 <b id="nyc-return">${points(stake*rival.odds)}</b></small></div>`:''}
      <div class="duel-summary">${rival?button('clear-duel','取消下注'):'<b>本场不下注</b>'}<span>${limit<stakeStep?'余额不足 '+stakeStep+' 点':'单注 '+stakeStep+'–'+limit+' 点'} · 余额 ${points(view.wallet)}</span></div>
      <p class="event-note">每场限一注，最高 ${points(stakeCap)}，发车扣款。落后、未完赛或重开损失本金，续赛保留原注。</p>
      ${model.profile.checkpoint?.wager?'<p class="event-note">开始新比赛会放弃上一场已下的注。</p>':''}`;
  }

  function prepSheet(view){
    if(!prepSection)return '';
    let content;
    switch(prepSection){
      case 'route':
        content=edo?`<figure class="event-map"><canvas class="edo-itinerary-map" width="760" height="236" aria-label="江户市赛道示意图，三条蓝线表示横跨赛道的河流，七处地标列于下方" role="img"></canvas></figure><ol class="edo-itinerary">${edoStops.map(site=>'<li>'+site.name+'</li>').join('')}</ol><p class="event-note">蓝线依次标出涩谷川、神田川和隅田川。江户市为虚构赛道，经过山麓罗森后，沿河口湖骑至大石公园。</p>`:`<figure class="event-map"><img src="${asset}route128.webp" alt="长岛市环线地图，沿百老汇南下，经布鲁克林大桥过河、曼哈顿大桥返程。"></figure>
          <p class="event-help">中央公园出发，途经时代广场，经布鲁克林大桥过河，再从曼哈顿大桥返回。</p>
          <p class="event-note">沿橙色光圈拾取黑包，完赛后可开包或送拍。</p>
          <a class="event-route-photo" href="https://commons.wikimedia.org/wiki/File:Times_Square_looking_south_from_46th_Street.jpeg" target="_blank" rel="noopener"><img src="${asset}route-photo128.webp" alt="">时代广场实景 · 照片来源 ↗</a>`;break;
      case 'gear':
        content=`<div class="event-slots">${prepSlot(view,['club','chain'],'单局武器')}${prepSlot(view,['rack'],'保包挂架')}</div>
          <p class="event-note">武器供本场使用。挂架可在摔车时保住一只包，两项都可以空着发车。</p>`;break;
      case 'prizes':
        content=`<dl class="event-prizes">${podiumPrizes.map((n,i)=>`<div><dt>第${'一二三'[i]}名</dt><dd>${points(n)}</dd></div>`).join('')}
          ${finishBands.map(band=>`<div><dt>第 ${band.first}–${band.last} 名</dt><dd>${points(band.points)}</dd></div>`).join('')}</dl>
          <p class="event-note">未完赛 0 点。带回的包和车手对决另行结算。</p>`;break;
      case 'duel':content=duelTerms(view);break;
    }
    return `<dialog class="event-sheet" aria-labelledby="event-sheet-title"><header><h2 id="event-sheet-title">${prepTitles[prepSection]}</h2>
      ${button('close-prep','完成')}</header><div class="event-sheet-body">${content}</div></dialog>`;
  }

  function closePrep(){
    const section=prepSection;prepSection=null;render();
    root.querySelector(`[data-nyc="prep-section"][data-id="${section}"]`)?.focus({preventScroll:true});
  }

  function prepare(view){
    const bike=bikes[view.bike],{weapon,hanger}=model.loadout();
    const rival=stakeLimit(view.wallet)>=stakeStep?duelRival(draftRival):null;
    const backgroundMusic=musicEnabled();
    const option=(id,value)=>`<button type="button" data-nyc="prep-section" data-id="${id}" aria-haspopup="dialog"><strong>${prepTitles[id]}</strong><small>${value}</small></button>`;
    return `<section class="event-hero ${edo?'edo-hero':''}" aria-label="赛事准备">
      <div class="event-intro"><p class="event-format">${practice?'练习赛':'公路竞速'} <span>／</span> 赛事准备</p>
        <h1>${edo?'江户市<span>山麓线</span>':'长岛市<span>双桥环线</span>'}</h1>
        <div class="event-location"><strong>${edo?edoKm:'26.2'} <small>KM</small></strong><span>${edo?'涩谷 → 河口湖北岸':'中央公园起终点'}</span></div>
        ${practice?'<p class="event-practice"></p>':''}
        <div class="event-bike"><small>当前座驾</small><b>${bike.grade}</b><strong>${bike.name}</strong></div>
        <div class="event-start">${error?button('reload','重试加载','','primary'):
          button('race',busy?'准备摩托…':ready?'开始比赛':'加载赛道…','','primary',!ready||busy)}
          <div class="event-start-options">
            <button type="button" class="event-music" data-nyc="toggle-music" aria-label="背景音乐" aria-pressed="${backgroundMusic}">
              背景音乐 <span aria-hidden="true">${backgroundMusic?'开':'关'}</span>
            </button>
            ${!practice&&!challenge?button('play-police','警察模式','','patrol-enter'):''}
            ${!practice&&!challenge?button('switch-city',edo?'换至长岛市':'换至江户市','','edo-switch'):''}
          </div>
        </div>
      </div>
      <button type="button" class="event-route-link" data-nyc="prep-section" data-id="route" aria-haspopup="dialog">查看路线 <span aria-hidden="true">↗</span></button>
      </section><nav class="event-options" aria-label="赛前选项">
        ${option('gear',(weapon===2?'链条':weapon===1?'木棍':'未带武器')+' · '+(hanger?'已装挂架':'未装挂架'))}
        ${!practice&&!challenge?option('duel',rival?rival.name+' · '+points(Math.min(draftStake,stakeLimit(view.wallet))):'本场不下注')+
          option('prizes','冠军 '+points(podiumPrizes[0])):''}
      </nav>${prepSheet(view)}`;
  }

  function ledger(history){
    if(!history?.length)return '<p class="nyc-muted">首轮结束后公布本轮报价。</p>';
    return `<ol class="nyc-ledger">${history.slice().reverse().map(entry=>`<li><strong>第 ${entry.round} 轮</strong>${entry.timedOut?'<small> · 计时结束</small>':''}<div>${Object.entries(entry.offers).sort((a,b)=>b[1]-a[1]).map(([id,amount])=>`<span>${bidder(id)} <b>${points(amount)}</b></span>`).join('')||'<span>本轮无人加价</span>'}</div></li>`).join('')}</ol>`;
  }

  function stage(view){
    if(view.lot){
      const {lot}=view;
      return `<div class="auction-lot-head">${caseImage(lot.size)}<div class="nyc-stage-title"><small>LOT ${pad(lot.id)}</small><h2>${auctionCases[lot.size]}</h2>${lot.own?'<span class="nyc-owner">我的拍品</span>':''}<span>${bagNames[lot.size]} · ${lot.count} 件 · 毛重 ${formatMass(Math.round(lot.kg*1000))}（包重 ${formatMass(lot.tareGrams)}）</span></div></div>
        <div class="nyc-tray">${lot.contents.map(itemCard).join('')}</div>
        <details class="auction-disclosure" data-panel="clues"><summary>线索怎么看</summary><p class="nyc-legend">罕见度概率取自同型包的同重量档。<span>公示</span><span>私人鉴宝</span>${lot.own?'<span>卖家已知</span>':''}</p></details>`;
    }
    if(view.report){
      const {report:r}=view;
      const title=r.buyer===null?'流拍':r.buyer==='player'?(r.own?'你拍回了自己的包':'你赢得了拍品'):(r.own?'你的拍品已售出':'拍品已成交');
      const known=Number.isSafeInteger(r.value),difference=r.value-r.price;
      const comparison=known&&r.buyer&&!(r.own&&r.buyer==='player')?`<div><dt>买方盈亏</dt><dd class="${difference<0?'loss':'gain'}">${difference>0?'+':''}${points(difference)}</dd></div>`:'';
      return `<div class="nyc-stage-title"><h2>${title}</h2><span>拍品 ${pad(r.id)} · 第 ${r.round} 轮${r.early?'提前':''}结算</span></div><div class="nyc-final-card">${caseImage(r.size)}<dl><div class="nyc-reveal-value"><dt>手提包实际价值</dt><dd>${known?points(r.value):'—'}</dd></div><div><dt>成交价</dt><dd>${r.buyer?points(r.price):'—'}</dd></div>${comparison}<div><dt>拍卖佣金</dt><dd>${points(r.fee)}</dd></div><div><dt>你的账单</dt><dd>${r.change>0?'+':''}${points(r.change)}</dd></div></dl></div>`;
    }

  }

  function bidding(view){
    const {lot}=view;
    const selected=skills[lot.skill];
    const affordable=view.wallet>=lot.minimum;
    return `<div class="nyc-bidding">
      <div class="nyc-clock"><span>第 ${lot.round} / ${lot.rounds} 轮</span><strong role="timer" aria-label="本轮剩余秒数" data-nyc-clock></strong><progress aria-label="本轮剩余时间" max="${model.roundMs}" value="${model.remainingTime()}"></progress></div>
      <div class="nyc-high-bid"><span>${lot.leading?`最高出价 · ${bidder(lot.leading)}`:'起拍价'}</span>${lot.leading?`<strong>${points(lot.highest)}</strong>`:`<strong>${points(lot.minimum)}</strong>`}</div>
      ${lot.own?button('pass',lot.round>=lot.rounds?'查看成交结果':'查看下一轮报价','','primary seller-pass'):`<form id="nyc-bid" data-round="${lot.id}:${lot.round}"><label for="nyc-bid-amount">最低出价 ${points(lot.minimum)}</label><div>
        <input id="nyc-bid-amount" name="amount" type="number" inputmode="numeric" min="${lot.minimum}" max="${view.wallet}" step="1" value="${lot.minimum}" required ${affordable?'':'disabled'}>
        <button type="submit" class="primary" ${affordable?'':'disabled'}>出价</button>
        ${button('pass','不加价','','secondary')}
      </div><div class="nyc-increments" aria-label="调整报价">${[1,5].map(n=>button('raise',`＋${n*auctionRules.minimumStep}`,n*auctionRules.minimumStep,'quiet',view.wallet<lot.minimum+n*auctionRules.minimumStep)).join('')}</div></form>`}
      <details class="nyc-receipt"><summary>报价记录</summary>${ledger(lot.history)}</details>
    </div>
    <details class="auction-disclosure auction-tools" data-panel="tools"><summary>鉴宝道具 <small>持有 ${Object.values(view.tools).reduce((sum,n)=>sum+n,0)} 件</small></summary>
      <div class="nyc-choices nyc-tool-grid" aria-label="鉴宝道具">${Object.entries(supplies).filter(([,item])=>!item.equippable).map(([id,item])=>button('tool',`${item.name} · ${view.tools[id]??0}`,id,'quiet',!(view.tools[id]>0))).join('')}</div>
      <small>${selected?`本场技能 · ${selected.name}`:'鉴宝结果仅自己可见。'}</small></details>`;
  }

  function lotControls(view){
    const bags=view.stock,chosen=bags.find(bag=>bag.id===bagChoice);
    const selected=skills[skill];
    return `<div class="lot-gallery">
      <section class="lot-list"><h2>其他卖家的拍品</h2><div class="lot-cards">${bags.map(bag=>choice('bag',
        `${caseImage(bag.size)}<span class="lot-card-label"><small>LOT ${pad(bag.id)}</small>
        <b>${auctionCases[bag.size]}</b><span>${bag.count} 件 · ${formatMass(Math.round(bag.kg*1000))}</span></span>`,bag.id,bagChoice)).join('')}</div>
        ${bags.length?'':'<p>本场拍品已全部拍完。</p>'}</section>
      <section class="lot-desk"><small>${chosen?'LOT '+pad(chosen.id):'候拍台'}</small><h2>${chosen?auctionCases[chosen.size]:'等待拍品'}</h2>
        <p>${auctionRules.rounds} 轮竞价 · 每轮 ${model.roundMs/1000} 秒 · 佣金 ${auctionRules.fee*100}%</p>
        <details class="auction-disclosure" data-panel="skill"><summary>鉴宝技能 <small>${selected?selected.name:'可选一项'}</small></summary>
          <div class="nyc-choices" aria-label="鉴宝技能">${Object.entries(skills).map(([id,item])=>choice('skill',item.name,id,skill)).join('')}</div>
          ${selected?`<p class="desk-note">${selected.detail}</p>`:''}</details>
        <div class="nyc-actions">${chosen?button('lot','进入竞拍',chosen.id,'primary'):button('end-auction','结束拍卖并结算','','primary')}</div>
      </section></div>`;
  }

  const challengeExits=()=>button('replay','再抢一次','','secondary')+button('full-loop','挑战完整长岛市环线 →','','primary');
  function launch(){
    const title=police?'警察模式 · 限时追缉':challenge?'时代广场抢包':edo?'江户市山麓线':'长岛市双桥环线';
    return `${heading(title)}<div class="nyc-caption"><h2 role="status">${error?'赛道加载失败':'正在准备发车…'}</h2>
      <p>${police?'120 秒内亲手击倒 5 名车手。追到车侧发动攻击，标记变黄时小心反击。':challenge?'从发光的手提包上骑过，赶在 65 秒内撤离。到站后用透镜鉴宝，再决定出价。':edo?'涩谷起跑，终点在富士山麓。':'中央公园起跑，全程 26.2 公里。'}</p>
      <p>↑ 或 W 加速，← → 转向，空格挥击。触屏使用画面上的骑行按钮。</p>
      ${error?button('reload','重新加载','','primary'):''}</div>`;
  }
  let catalogOpen=false,catalogSheet='jewels';
  function collection(){
    const product=treasures[indexEntry];
    const group=treasureCollections.find(entry=>entry.sheet===catalogSheet);
    return `<dialog class="collection-dialog" aria-label="拍品图录">
      <header><h2>${product?product.name:'拍品图录'}${product?'':`<small> ${treasureIds.length} 种</small>`}</h2>${button('close-index',catalogOpen&&product?'返回图录':'关闭')}</header>
      ${product?`<div class="collection-piece">${image(product.id)}<div><p>${product.note}</p><b>${formatMass(product.min)} – ${formatMass(product.max)}</b></div></div>`:
        `<nav class="catalog-groups" aria-label="藏品分类">${treasureCollections.map(g=>choice('catalog-group',g.label,g.sheet,catalogSheet)).join('')}</nav>
        <div class="collection-grid">${group.ids.map(id=>{
          const piece=treasures[id];return button('catalog-piece',`${image(id)}<b>${piece.name}</b><small>${formatMass(piece.min)}–${formatMass(piece.max)}</small>`,id);
        }).join('')}</div>`}</dialog>`;
  }
  function postrace(view){
    if(arrested()){
      const cp=model.profile.checkpoint;
      const here=(cp.course===EDO_ID)===edo;
      return `${heading('被警察截停')}<section class="cargo-desk prize-choice" aria-busy="${busy}">
        <div class="cargo-heading"><div><small>本场仅一次 · 自愿观看</small><h2>返回存档点</h2></div></div>
        <p>从最近一次安全存档处重新出发，恢复当时的名次、手提包和车辆状态，解除当前追捕。放弃续跑将按被捕结算。</p>
        <div class="prize-actions">${button('decline-rescue','结束比赛','','secondary',busy)}
        ${!here?button('resume-city','返回原赛道','','primary',busy):canWatchWeb()?button('rescue','看广告 · 继续比赛','','primary',busy||!ready):''}</div>
        ${canWatchWeb()?disclosure:'<small>广告暂不可用，可直接结束比赛。</small>'}</section>`;
    }
    const {summary}=view.auctionSession;
    const race=!challenge&&model.profile.lastRace;
    const bagCount=view.bags.length;
    const doubled=race?.adChoice==='doubled';
    const rank=race?.place?`第 ${race.place} 名`:race?.result==='busted'?'被捕':race?.result==='wrecked'?'车辆损毁':'';
    const prizeLine=race?.place?`<div><dt>名次奖金 · 已到账</dt><dd>${points(race.prize*(doubled?2:1))}${doubled?` <small>含广告加领 ${points(race.prize)}</small>`:''}</dd></div>`:'';
    if(race?.adChoice==='pending'){
      const canWatch=localOnly?ads&&storage:canWatchWeb();
      return `${heading('赛后结算')}<section class="cargo-desk prize-choice" aria-labelledby="prize-title" aria-busy="${busy}">
        <div class="cargo-heading"><div><small>${rank} · 名次奖金已到账</small><h2 id="prize-title">${points(race.prize)}</h2></div></div>
        <div class="prize-cargo"><span>手提包</span><b>${bagCount} 包待开封</b></div>
        <p>${canWatch?'看完广告可再领一份名次奖金。':''}手提包收益单独结算。</p>
        <div class="prize-actions">${button('prize-standard','普通结算','',canWatch?'secondary':'primary',busy)}
          ${canWatch?button('prize-double',`看广告 · 加领 ${points(race.prize)}`,'','primary',busy):''}</div>${!localOnly&&canWatch?disclosure:''}</section>`;
    }
    if(summary){
      const origins={retained:'留存',unsold:'流拍',purchased:'竞得'};
      return `${heading('离场结算')}<section class="cargo-desk">
        <div class="cargo-heading"><div><small>本场手提包净收益</small><h2>${points(summary.total+summary.auctionNet)}</h2></div>
        ${button('leave-auction','返回主菜单 →','','primary')}</div>
        ${challenge?`<div class="nyc-actions">${challengeExits()}</div>`:''}
        <dl class="prize-breakdown">${prizeLine}<div><dt>公价出售 · ${summary.bags.length} 包</dt><dd>${points(summary.total)}</dd></div>
          <div><dt>拍卖净收支</dt><dd>${summary.auctionNet>0?'＋':''}${points(summary.auctionNet)}</dd></div></dl>
        <div class="cargo-receipts">${summary.bags.map((bag,i)=>`<details ${i===0?'open':''}><summary><b>${origins[bag.source]} · ${auctionCases[bag.size]} #${pad(bag.id)}</b><span>${bag.contents.length} 件 · ${points(bag.value)}</span></summary>
          <ul>${bag.contents.map(item=>`<li>${image(item.type)}<span>${treasures[item.type].name}<small>${formatMass(item.grams)}</small></span><b>${points(item.value)}</b></li>`).join('')}</ul></details>`).join('')}</div></section>`;
    }
    return `${heading('赛后结算')}<section class="cargo-desk">
      <div class="cargo-heading"><div><small>${rank||'本场比赛已结束'}</small><h2>${bagCount?'带回 '+bagCount+' 个手提包':'空手归来'}</h2></div></div>
      <dl class="prize-breakdown">${prizeLine}<div><dt>手提包净收益</dt><dd>${bagCount?'待结算':'0 点'}</dd></div></dl>
      ${race?.pedestrianAssaults?`<p>袭击路人 · 本场 ${race.pedestrianAssaults} 次 · 生涯累计 ${model.profile.pedestrianAssaults} 次</p>`:''}
      ${race?.wager?`<p>${duelResult(race)}</p>`:''}
      <p>${view.bags.length?'进场后可逐包选择送拍。留存的包在离场时开封，按公价出售。':'可以进场竞拍其他卖家的手提包，也可以直接返回主菜单。'}</p>
      <div class="nyc-actions">${button('join-auction','进入拍卖行 →','','primary')}${button('end-auction',view.bags.length?'跳过拍卖 · 按公价出售':'跳过拍卖 · 返回主菜单','','secondary')}</div></section>`;
  }

  function consignments(view){
    const selected=view.auctionSession.selected;
    return `<section class="cargo-desk cargo-selection"><div class="cargo-heading"><div><small>带回 ${view.bags.length} 包</small><h2>选择送拍的手提包</h2></div></div>
      <p>自己的包先拍。留存包在离场时统一开封。</p>
      <div class="cargo-picks">${view.bags.map(bag=>{
        const picked=selected.includes(bag.id);
        return `<button type="button" data-nyc="consign" data-id="${bag.id}" aria-pressed="${picked}">${caseImage(bag.size)}<span><small>#${pad(bag.id)}</small><b>${auctionCases[bag.size]}</b><small>毛重 ${formatMass(Math.round(bag.kg*1000))}</small></span><strong>${picked?'✓ 送拍':'留存'}</strong></button>`;
      }).join('')}</div>
      <div class="cargo-footer"><span>${selected.length} 包送拍 · ${view.bags.length-selected.length} 包留存</span>
      ${button('confirm-consign',selected.length?'开始送拍 →':'前往竞拍 →','','primary')}</div></section>`;
  }

  function hall(view){
    const {lot,report:receipt,auctionSession:session}=view;
    if(!view.stock.some(bag=>bag.id===bagChoice))bagChoice=view.stock[0]?.id??null;
    const phase=lot?'live':receipt?'settled':'lobby';
    const nextOwn=session.queue.find(id=>id!==lot?.id);
    const desk=session.phase==='select'?consignments(view):`<div class="nyc-controls nyc-hall ${phase}">
      ${phase==='lobby'?(session.phase==='own'?button('lot','开始拍卖我的手提包',session.queue[0],'primary'):lotControls(view)):`<section class="nyc-auction-stage" aria-label="拍卖台">${stage(view)}</section>`}
      ${lot?bidding(view):''}
      ${receipt?`<div class="nyc-settlement-actions"><details class="nyc-receipt"><summary>成交记录</summary>${ledger(receipt.history)}</details>
        ${button('next-lot',nextOwn?'拍下一个委托包 →':'查看其他拍品 →','','primary')}</div>`:''}</div>`;
    return `${heading('东河拍卖厅')}${button('catalog','拍品图录','','hall-catalog')}${desk}
      ${button('end-auction','← 退出拍卖行','','street-back auction-exit')}
      ${confirmingExit?`<dialog class="auction-exit-dialog" aria-labelledby="auction-exit-title"><h2 id="auction-exit-title">结束本场拍卖？</h2>
        <p>${lot?'当前包剩余轮次将自动过轮，已出的价仍有效。':''}未开拍的包按公价出售。</p><div class="nyc-actions">
        ${button('cancel-end','继续留场','','secondary')}${button('confirm-end','确认离场并结算','','primary')}</div></dialog>`:''}
      ${catalogOpen||indexEntry!==null?collection():''}`;
  }

  let lastPresentation=null;
  function render(){
    menuInput.remember();
    const oldSheet=root.querySelector('.event-sheet');
    const focused=oldSheet?.contains(document.activeElement)?document.activeElement:null;
    const sheetScroll=oldSheet?.scrollTop??0;
    const panels=root.dataset.page===page?[...root.querySelectorAll('details[data-panel][open]')].map(el=>el.dataset.panel):[];
    const previousForm=root.querySelector('#nyc-bid');
    const draft=previousForm?.elements.amount.value;
    const keepLedger=root.querySelector('.nyc-receipt')?.open;
    const lotScroll=root.querySelector('.lot-cards')?.scrollLeft;
    const view=model.view(),next=page;
    const inShowroom=next==='showroom'||next==='bike-detail';
    if(root.dataset.page==='showroom'){
      showroomScroll=root.querySelector('.showroom-scroll').scrollLeft;
    }
    onPageChange?.(root.hidden?null:next);
    root.dataset.page=next;
    root.innerHTML=`<div class="nyc-shell" data-scene="${next}">
      ${next==='bike-detail'||next==='prepare'?'':`<div class="nyc-wallet"><small>余额</small> ${points(view.wallet)}</div>`}
      ${next==='launch'?launch():next==='street'?street():next==='garage'?garage():inShowroom?showroom(view,next==='bike-detail'):next==='supply'?supply(view):next==='prepare'?prepare(view):next==='postrace'?postrace(view):hall(view)}
      ${inShowroom?button('garage-back',next==='showroom'?'← 返回种类':'← 返回展厅','','street-back'):['garage','supply','prepare'].includes(next)?back():''}
      ${!localOnly&&!challenge&&['street','hall'].includes(next)?`<details class="progress-files" data-panel="files"><summary>进度管理</summary><div class="nyc-file-actions">${button('save','保存进度')}${button('export','导出进度')}${button('import','载入文件','', '',!ready&&!requestCourse)}</div></details>`:''}
      ${next==='street'?privacy():''}
      ${message?`<p class="nyc-status" role="status">${message}</p>`:''}</div>
      <aside class="menu-guide" aria-label="菜单操作">
        <span><kbd class="key-guide">方向键</kbd><kbd class="pad-guide">十字键</kbd>选择</span>
        <span><kbd class="key-guide">Enter</kbd><kbd class="pad-guide">A</kbd>确认</span>
        ${next!=='street'&&next!=='launch'?'<span><kbd class="key-guide">Esc</kbd><kbd class="pad-guide">B</kbd>返回</span>':''}
      </aside>`;
    for(const key of panels){const el=root.querySelector(`details[data-panel="${key}"]`);if(el)el.open=true;}
    const riderBadge=root.querySelector('.nyc-rider-badge strong');
    if(riderBadge)riderBadge.textContent=riderName();
    const dialog=root.querySelector('.collection-dialog,.auction-exit-dialog');
    const practiceLabel=root.querySelector('.event-practice');
    if(practiceLabel)practiceLabel.textContent=practice;
    const sheet=root.querySelector('.event-sheet');
    if(sheet){
      sheet.showModal();
      const diagram=sheet.querySelector('.edo-itinerary-map');if(diagram)drawEdoItinerary(diagram);
      sheet.addEventListener('cancel',event=>{event.preventDefault();closePrep();});
      if(focused?.id)sheet.querySelector('#'+CSS.escape(focused.id))?.focus({preventScroll:true});
      else if(focused?.dataset.nyc)sheet.querySelector(`[data-nyc="${focused.dataset.nyc}"][data-id="${focused.dataset.id??''}"]`)?.focus({preventScroll:true});
      sheet.scrollTop=sheetScroll;
    }
    if(dialog){
      dialog.showModal();
      dialog.addEventListener('cancel',event=>{event.preventDefault();confirmingExit=false;catalogOpen=false;indexEntry=null;render();});
    }
    if(next==='showroom')root.querySelector('.showroom-scroll').scrollLeft=showroomScroll;
    const lotCards=root.querySelector('.lot-cards');
    if(lotCards&&lotScroll)lotCards.scrollLeft=lotScroll;
    if(keepLedger&&root.querySelector('.nyc-receipt'))root.querySelector('.nyc-receipt').open=true;
    const form=root.querySelector('#nyc-bid');
    if(form&&previousForm?.dataset.round===form.dataset.round)form.elements.amount.value=draft;
    menuInput.restore();
    if(next==='street')placeVenueCursor(root.querySelector('.race-home'));
    const presentation={page:next,item:supplyChoice,bag:bagChoice,round:view.lot?.round,
      phase:view.auctionSession?.phase,modal:(sheet||dialog)?.querySelector('h2')?.textContent};
    if(lastPresentation?.page===next){
      if(presentation.modal&&presentation.modal!==lastPresentation.modal)revealMenuPart(sheet||dialog,22);
      if(next==='supply'&&presentation.item!==lastPresentation.item){
        revealMenuPart(root.querySelector('.gear-display'),18);
        revealMenuPart(root.querySelector('.gear-ticket h2'),9);
      }
      if(next==='hall'){
        if(presentation.bag!==lastPresentation.bag)revealMenuPart(root.querySelector('.lot-desk'),13);
        if(presentation.round!==lastPresentation.round)revealMenuPart(root.querySelector('.nyc-high-bid')||root.querySelector('.nyc-final-card'),16);
        if(presentation.phase!==lastPresentation.phase)revealMenuPart(root.querySelector('.lot-gallery'),14);
      }
    }
    lastPresentation=presentation;
    updateClock();
  }

  function expireRounds(){
    if(!model.profile.lot||model.remainingTime()>0)return false;
    if(saveIsStale()){clearTimeout(clock);return true;}
    if(!model.expire())return false;
    message=model.profile.lot?'出价时间到，已进入下一轮。':'出价时间到，拍卖已结算。';
    persist();render();
    return true;
  }

  function updateClock(){
    clearTimeout(clock);
    if(root.hidden||page!=='hall'||!model.profile.lot||expireRounds())return;
    const remaining=model.remainingTime();
    const counter=root.querySelector('[data-nyc-clock]');
    const text=`${Math.ceil(remaining/1000)} 秒`;
    if(counter.textContent!==text)counter.textContent=text;
    counter.closest('.nyc-clock').classList.toggle('urgent',remaining<=6000);
    counter.nextElementSibling.value=remaining;
    clock=setTimeout(updateClock,Math.min(250,remaining));
  }

  function nextRound(amount){
    if(saveIsStale()){render();return;}
    if(expireRounds())return;
    if(model.bid(amount)){persist();message='';}
    else if(expireRounds())return;
    else message='报价超出余额或低于本轮最低价。';
    render();
  }

  root.addEventListener('submit',event=>{
    if(event.target.id!=='nyc-bid')return;
    event.preventDefault();nextRound(Number(new FormData(event.target).get('amount')));
  });
  root.addEventListener('input',event=>{
    if(event.target.id!=='nyc-stake'||!duelRival(draftRival))return;
    draftStake=Number(event.target.value);
    event.target.setAttribute('aria-valuetext',points(draftStake));
    root.querySelector('#nyc-stake-amount').value=points(draftStake);
    root.querySelector('#nyc-return').textContent=points(draftStake*duelRival(draftRival).odds);
  });
  root.addEventListener('click',event=>{
    const target=event.target.closest('[data-nyc]');
    const action=target?.dataset.nyc;
    if(target&&!target.disabled&&!busy&&['page','grade','bike','garage-back'].includes(action)){
      previewVenue(target);
      const back=action==='garage-back'||target.classList.contains('street-back');
      const sourcePage=page;
      travelMenu(root,back,()=>{
        if(page!==sourcePage||root.hidden)return;
        const actual=root.contains(target)?target:[...root.querySelectorAll('button[data-nyc]')].find(button=>
          button.dataset.nyc===action&&button.dataset.id===target.dataset.id&&button.dataset.gear===target.dataset.gear);
        if(actual)return activate(event,actual);
      });
    }else activate(event);
  });
  function syncAuctionTab(){
    if(!storage||root.hidden||!['hall','postrace'].includes(page))return;
    const raw=storage.getItem(key);
    if(raw===previous)return;
    model=new NYCMarket(readMarket(storage,key));previous=raw;
    confirmingExit=false;catalogOpen=false;indexEntry=null;bagChoice=null;
    message='已同步另一页的进度。';
    show(auctionPage()||'street');
  }
  window.addEventListener('storage',event=>{
    if(event.storageArea!==storage||(event.key!==key&&event.key!==null))return;
    if(!busy&&sponsor&&!root.hidden&&page==='street'&&event.key===key){
      readCurrentSettlement();show(auctionPage()||'street');
    }else if(!busy)syncAuctionTab();
  });
  function updateAuction(change){
    if(saveIsStale()){syncAuctionTab();return;}
    const before=structuredClone(model.profile);
    if(!change())return;
    if(!persist()){model.profile=before;render();return;}
    confirmingExit=false;catalogOpen=false;indexEntry=null;
    const next=auctionPage();
    if(!next&&challenge){location.assign(location.pathname);return;}
    show(next||'street');
  }
  function settleAndExit(){
    updateAuction(()=>{
      if(!model.settleAuction())return false;
      const {summary}=model.profile.auctionSession;
      if(!challenge&&!summary.bags.length&&!summary.auctionNet)model.leaveAuction();
      return true;
    });
  }
  function startNextConsignment(){
    const session=model.profile.auctionSession;
    if(session.phase==='own'&&session.queue.length)model.start(session.queue[0],null);
  }
  async function activate(event,trigger){
    if(event.target.matches('.event-sheet')){
      const {left,right,top,bottom}=event.target.getBoundingClientRect();
      if(event.clientX<left||event.clientX>right||event.clientY<top||event.clientY>bottom)closePrep();
      return;
    }
    const target=trigger||event.target.closest('[data-nyc]');if(!target||target.disabled||busy)return;
    const {nyc:action,id}=target.dataset;
    if(action==='toggle-music'&&page==='prepare'){
      const enabled=toggleBackgroundMusic();
      target.setAttribute('aria-pressed',String(enabled));
      target.querySelector('span').textContent=enabled?'开':'关';
      return;
    }
    if(action==='play-police'){location.assign('?run='+(edo?'edo':'nyc-loop')+'&challenge=police');return;}
    if(action==='switch-city'){
      location.assign(edo?'?menu=prepare':'?city=edo&menu=prepare');return;
    }
    message='';
    if(action==='stats-yes'||action==='stats-no'){
      if(!services?.privacy(action==='stats-yes'))message='未能保存统计偏好。';
      root.querySelector('.city-privacy').open=false;render();return;
    }
    if(action==='daily'||action==='rescue'){await sponsored(action);return;}
    if(action==='resume-city'&&arrested()){
      location.assign(model.profile.checkpoint.course===EDO_ID?'?run=edo':'?run=nyc-loop');return;
    }
    if(action==='decline-rescue'&&arrested()){
      updateAuction(()=>model.finishOfficialRace('busted',[],[],model.profile.checkpoint.arrestPending));return;
    }
    if(action==='prize-standard'||action==='prize-double'){
      await settleRacePrize(action==='prize-double'?'doubled':'standard');return;
    }
    if(action==='rename'&&!localOnly&&page==='street'){
      nameInput.value=model.profile.riderName||'';nameInput.setCustomValidity('');
      nameDialog.showModal();root.inert=true;nameInput.focus();nameInput.select();return;
    }
    if(action==='auction-preview'){message='拍卖行在比赛结束后开放。';render();return;}
    if(action==='cancel-end'){confirmingExit=false;render();root.querySelector('.auction-exit')?.focus({preventScroll:true});return;}
    if(action==='end-auction'){
      if(model.profile.lot||model.profile.auctionSession?.queue.length){
        confirmingExit=true;render();
      }else settleAndExit();
      return;
    }
    if(action==='confirm-end'&&confirmingExit){settleAndExit();return;}
    if(action==='leave-auction'){updateAuction(()=>model.leaveAuction());return;}
    if(action==='join-auction'){updateAuction(()=>model.joinAuction());return;}
    if(action==='consign'){updateAuction(()=>model.toggleConsignment(Number(id)));return;}
    if(action==='confirm-consign'||action==='next-lot'){
      updateAuction(()=>{
        const ok=action==='confirm-consign'?model.confirmConsignments():model.advanceAuction();
        if(ok)startNextConsignment();
        return ok;
      });
      return;
    }
    if(action==='lot'){updateAuction(()=>model.start(Number(id),skill));return;}
    if(page==='hall'&&expireRounds())return;
    if(page==='prepare'&&action==='prep-section'&&Object.hasOwn(prepTitles,id)){
      prepSection=id;render();return;
    }
    if(page==='prepare'&&action==='close-prep'){closePrep();return;}
    if(page==='prepare'&&(action==='duel'||action==='clear-duel')){
      draftRival=action==='clear-duel'?null:Number(id);
      render();root.querySelector(`[data-nyc="duel"][data-id="${draftRival??duelRivals[0].id}"]`)?.focus({preventScroll:true});return;
    }
    if(action==='import'){picker?.click();return;}
    if(action==='export'){exportFile();return;}
    if(action==='save'&&!localOnly){if(persist())message='进度已保存在此浏览器。';render();return;}
    if(action==='continue'&&model.profile.checkpoint&&ready){
      const savedEdo=model.profile.checkpoint.course===EDO_ID;
      if(savedEdo!==edo){location.assign(savedEdo?'?run=edo':'?run=nyc-loop');return;}
      busy=true;
      try{await launchRace(model.profile.checkpoint);}catch{message='未能恢复这场比赛。';}
      finally{busy=false;render();}return;
    }
    if(action==='replay'){
      busy=true;error=false;model=newChallengeMarket();confirmingExit=false;indexEntry=null;bagChoice=null;
      show('launch');
      try{await startRace(model.loadout());}catch{error=true;show('launch');}finally{busy=false;}
      return;
    }
    if(action==='full-loop'){location.assign('?run=nyc-loop');return;}
    if(action==='raise'){
      const field=root.querySelector('#nyc-bid-amount');
      const current=Math.max(Number(field.min),Number(field.value)||0);
      field.value=String(Math.min(Number(field.max),current+Number(id)));
      return;
    }
    if(action==='garage-back'){returnInGarage();return;}
    if(action==='grade'&&page==='garage'&&garageClasses.some(t=>t.grade===id)){
      garageGrade=id;showroomScroll=0;show('showroom');
      return;
    }
    if(action==='bike'&&page==='showroom'&&bikes[id]?.grade===garageGrade){
      bikeChoice=id;show('bike-detail');
      return;
    }
    if(action==='shelf'&&page==='supply'&&Object.hasOwn(gearShelves,id)){
      if(!gearShelves[id].ids.includes(supplyChoice))supplyChoice=gearShelves[id].ids[0];
      render();root.querySelector(`[data-nyc="shelf"][data-id="${id}"]`).focus({preventScroll:true});return;
    }
    if(action==='supply'&&Object.hasOwn(supplies,id))supplyChoice=id;
    else if(action==='bag')bagChoice=Number(id);
    else if(action==='skill'&&!model.profile.lot&&Object.hasOwn(skills,id)){
      skill=skill===id?null:id;render();root.querySelector(`[data-nyc="skill"][data-id="${id}"]`).focus({preventScroll:true});return;
    }else if(action==='catalog'){catalogOpen=true;indexEntry=null;}
    else if(action==='catalog-group'&&catalogOpen&&treasureCollections.some(g=>g.sheet===id)){
      catalogSheet=id;indexEntry=null;render();
      root.querySelector('[data-nyc="catalog-group"][aria-pressed=true]')?.focus({preventScroll:true});
      return;
    }
    else if(action==='catalog-piece'&&catalogOpen&&Object.hasOwn(treasures,id))indexEntry=id;
    else if(action==='index'){
      if(model.view().lot?.contents.some(item=>item.type===id))indexEntry=id;
    }
    else if(action==='close-index'){if(indexEntry===null)catalogOpen=false;indexEntry=null;}
    else if(action==='page'){
      if(id==='hall'||!exits[page]?.includes(id))return;
      if(id==='prepare'&&page!=='supply')prepSection=null;
      if(id==='supply'){
        supplyReturn=page;
        if(target.dataset.gear&&Object.hasOwn(supplies,target.dataset.gear))supplyChoice=target.dataset.gear;
      }
      page=id;
      if(id==='prepare'&&!ready)requestCourse?.();
      if(id==='garage')bikeChoice=null;
    }else if(action==='buy'){
      if(saveIsStale()){render();return;}
      model.expire();
      const gift=Object.hasOwn(bikes,id)&&model.bikeOffer(id).gift;
      if(!model.purchase(id))message='余额不足，或装备已拥有。';
      else if(gift)message=`已免费领取${bikes[id].name}，并设为当前座驾。`;
      else message=supplies[id]?(supplies[id].equippable?`${supplies[id].name}已装备。`:`已购入${supplies[id].name}，现有 ${model.profile.tools[id]} 件。`):'已购买并设为当前座驾。';
    }else if(action==='equip')model.equip(id);
    else if(action==='tool'){
      if(saveIsStale()){render();return;}
      const revealed=model.useTool(id);
      message=revealed?`新增 ${revealed} 件宝藏的私人情报。`:'这件道具没有可新增的情报。';
    }else if(action==='pass'){nextRound(null);return;}
    else if(action==='reload'){location.reload();return;}
    else if(action==='race'&&ready){
      busy=true;render();
      const limit=stakeLimit(model.profile.wallet);
      const wager=!practice&&!challenge&&duelRival(draftRival)&&limit>=stakeStep?{rival:draftRival,stake:Math.min(draftStake,limit)}:null;
      try{await launchRace(null,wager);draftRival=null;}
      catch{if(!message)message='发车失败，请再试一次。';show('prepare');}
      finally{busy=false;}
    }
    persist();render();
    if(['supply','bag'].includes(action)){
      const focus=root.querySelector(`[data-nyc="${action}"][data-id="${id}"]`);
      focus?.focus({preventScroll:true});
    }
  }

  persist();show(page);
  function refreshOffers(){
    if(!root.hidden&&!busy&&['street','postrace'].includes(page))render();
  }
  services?.ready.then(()=>{
    if(!services.stats)return;
    refreshOffers();
    if(sponsor){
      window.addEventListener('online',refreshOffers);
      window.addEventListener('offline',refreshOffers);
      const schedule=()=>setTimeout(()=>{refreshOffers();schedule();},sponsor.untilReset()+100);
      schedule();
    }
  });
  if(page==='launch'||page==='prepare'||model.profile.checkpoint)requestCourse?.();
  return {hide,riderName,loadout:()=>model.loadout(),
    saveCheckpoint(checkpoint){
      if(checkpoint&&model.profile.checkpoint?.sponsorUsed)checkpoint.sponsorUsed=true;
      if(checkpoint&&model.profile.checkpoint?.wager)checkpoint.wager=model.profile.checkpoint.wager;
      model.profile.checkpoint=checkpoint;return persist();
    },
    recordRaceStart(weapon,checkpoint,wager){
      if(challenge)return true;
      if(practice){if(!edo){model.issueRaceWeapon(weapon);persist();}return true;}
      const previousProfile=structuredClone(model.profile);
      if(!model.startOfficialRace(checkpoint,weapon,wager))return false;
      if(persist()||(!wager&&!storage))return true;
      model.profile=previousProfile;return false;
    },
    exportFile,
    async autoLaunch(){
      if(page!=='launch'||!ready)return;
      const saved=model.profile.checkpoint;
      if(saved&&!challenge&&!practice&&(saved.course===EDO_ID)!==edo){
        message='另一条赛道还有比赛进度。开始新比赛会替换该进度。';show('prepare');return;
      }
      const checkpoint=!challenge&&!practice?saved:null;
      if(checkpoint&&!checkCourse(checkpoint)){message='旧比赛存档与当前路线不匹配，可从街区重新发车。';show('street');return;}
      await launchRace(checkpoint);
    },
    setReady(ok){ready=ok;error=!ok;finishCourseWait(ok);if(!root.hidden)render();},
    returnToStreet(note=''){if(police){location.assign(edo?'?city=edo&menu=prepare':'?menu=prepare');return;}if(challenge){location.assign(location.pathname);return;}message=note;show('street');},
    afterRace(result,bags,place,finishers,assaults){
      if(practice&&!challenge){message='练习结束。';show(auctionPage()||'street');return;}
      const cp=model.profile.checkpoint;
      if(result==='busted'&&canWatchWeb()&&cp&&!cp.sponsorUsed&&validCheckpoint(cp)&&checkCourse(cp)){
        cp.arrestPending=assaults??0;
        if(persist()){message='';show('postrace');return;}
        delete cp.arrestPending;
      }
      const receipt=challenge?null:model.finishOfficialRace(result,finishers,bags,assaults,Boolean(localOnly&&storage&&ads||canWatchWeb()));
      if(challenge)model.beginAuctionSession(bags);
      confirmingExit=false;catalogOpen=false;indexEntry=null;skill=null;bagChoice=null;message='';
      if(!persist()&&receipt?.adChoice==='pending')delete receipt.adChoice;
      show(auctionPage()||'street');
    }};
}
