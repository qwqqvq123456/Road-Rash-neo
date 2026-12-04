import {GAMEPAD_SOURCES,createGamepadConfig,setGamepadBinding} from './pc-gamepad-input.js?v=0.64';
import {RACE_RESOLUTIONS} from './pc-race-resolution.js?v=0.64';
import {INPUT_ACTIONS,createInputConfig,setInputBinding,inputCodeLabel} from './pc-input-config.js?v=0.64';
import {sourceRestroomAvailability,formatSourcePlayerName} from './pc-player-options.js?v=0.64';
import {createSchmooze,SCHMOOZE_DESCRIPTION} from './pc-schmooze.js?v=0.64';
const $=id=>document.getElementById(id);
const art=name=>`/public/assets/pc/flow/${name}.jpg`;

// Menu labels and descriptions come from the user's PC ENU.DLL; page order and
// layout are based on the supplied screenshots. Career state is supplied by the
// source-derived career module; choosing a portrait never mutates saved cash.
const modes=[
  {id:'thrash',description:'The arcade version of Road Rash. No character selection, no bike shop, no unnecessary gossip. Just pick a race and go.'},
  {id:'big',description:'The whole chimichanga. Five levels of head-splitting speed. Start by choosing an alias, complete with a smelly Rat Bike and a handful of cash.'},
  {id:'mano',description:"It's a fury of head-to-head mayhem as you duke it out with your best friend. Or your worst enemy."},
  {id:'restroom',description:'Take care of pressing business like game options, load and save features, that stuff.'},
];
const characters=[
  {id:'axle',name:'Axle',description:"A model bad boy, cruel and ruthless. Don't try to get on Axle's good side - he doesn't have one."},
  {id:'bose',name:'Bose Jefferson',description:"Don't be fooled by Bose's casual demeanor - his punch feels like a ten-car pileup on your head."},
  {id:'cydney',name:'Cydney Bass',description:"A spoiled rich girl living on the edge. Treat Cyd right or she'll throw a tantrum in your face."},
  {id:'jon',name:'Milwaukee Jon',stats:'Height: 6′2″\nWeight: 215 lbs\nBike: 400cc Corsair Swallow\nCash: $400',description:"An ex-con with a death wish. Jon's daredevil style strikes fear in the hearts of seasoned riders."},
  {id:'pearl',name:'Pearl McKurdy',description:'A competitive and reckless retro-punk. Pearl lives for anarchy on the open road.'},
  {id:'rhonda',name:'Rhonda the Rash',description:'A psychotic with rabies. This former Long Island City resident is as hard as asphalt and twice as rough.'},
  {id:'jim',name:'Slim Jim',description:"Would've been the class clown if he hadn't dropped out. Voted Most Likely to Die Young by classmates."},
  {id:'mike',name:'Teflon Mike',description:'Dropped on his head at an early age, Mike is a gonzo wild man: fearless, unpredictable, brain damaged.'},
];
const courses=[
  {id:'MANHATTAN',label:'Long Island City · Manhattan · Central Park',image:'city',description:'Central Park → Times Square → Brooklyn Bridge → Brooklyn → Manhattan Bridge → Times Square → Central Park.',length:''},
  {id:'CITY',label:'The City',image:'city',description:'Dodge nasty traffic and zombie pedestrians in the urban jungle.',length:'5.3 miles'},
  {id:'MEDLY',label:'The Peninsula',image:'penin',description:'Blast through the traffic-congested suburban wasteland.',length:'5.3 miles'},
  {id:'CANYN',label:'Pacific Highway',image:'pch',description:'Face dead man curves and sheer cliff walls along the narrow coastal highway.'},
  {id:'HIWAY',label:'Sierra Nevada',image:'sierra',description:"Thunder through what's left of the great Northwestern timberland."},
  {id:'NAPA',label:'Napa Valley',image:'napa',description:'Avoid mindless tourists as you sail over the rolling slopes of the wine country.'},
];
// ENU.DLL RT_STRING40..57. Unsupported options remain visibly unavailable.
const restroomOptions=[
  ['load','Load Game','Load a previously saved game from disk.'],
  ['save','Save Game','Save a game in progress to the current save file.'],
  ['saveAs','Save Game As...','Save a game in progress to disk.'],
  ['mode','Game Mode','Toggle among Thrash Mode, Big Game Mode, and Mano-À-Mano Mode.'],
  ['resolution','Race Resolution','Run your race at the blazing speed of 320x240 or the stunning visual realism of 640x480.'],
  ['level','Player Level','Select the current level of play. The higher you go, the harder it gets.'],
  ['name','Player Name','Select the name you wish to be known by.'],
  ['character','Select Character','Choose the character you want to portray during Big Game Mode.'],
  ['jukebox','Jukebox','Select and sample from available background music or check out some exclusive rock videos.'],
  ['sound','Sound Mix','Select volume levels for various sound effects and background sounds.'],
  ['input','Configure Input','Customize the game by associating keyboard and joystick actions to game commands.'],
  ['done','Done','Return to the game.'],
];
const restroomAvailable=new Set(['load','save','saveAs','mode','character','jukebox','sound','done','resolution','level','name','input']);
const shopCategories=[
  {id:'rat',name:'Rat Bikes',description:'Mechanized rodents of the urban jungle, they squeak, they crawl, and they leave droppings behind. Nearly disposable, Rat Bikes are perfect for the frequent crasher.'},
  {id:'sport',name:'Sport Bikes',description:'Featuring the fastest stock machines to hit the street, the Sport Bike class has something for everyone with a fat wallet and an addiction to blurred landscapes.'},
  {id:'super',name:'Super Bikes',description:'The ultimate in high-tech exotic-ware, Super Bikes were conceived for the discerning few who favor functional insanity over more common strains of psychoses.'},
  {id:'street',name:'The Street',description:'Head back outside.'},
];
const money=value=>'$'+Math.trunc(value??0);
const height=value=>Math.floor(value/12)+'\u2032'+value%12+'\u2033';
const bikeLabel=bike=>bike?.modelName??bike?.name?.replace(/^\d+(?:\/\d+)?cc /,'')??'';
const showroomArt=bike=>bike.art.replace(/\.rri$/i,'').replaceAll('/','-').toLowerCase();
const menuBikeName=bike=>bike.menuName??bike.shortName??({banzai:'Banzai',corsair:'Corsair',kamikaze:'Kamikaze',perro:'Perro',killer:'Killer Rat',dmg:'DMG',diablo:'Diablo',stiletto:'Stiletto'}[showroomArt(bike).split('-').at(-1)]??bikeLabel(bike));

export function createFront({onCourseSelect,onRace,onIntro,onBikePreview,onNavigate,onCharacterConfirm,onPurchase,onRestroomAction,getRestroomState,getSchmoozeContext}){
  let schmoozeSession=null;
  let jukeboxList=null,restroomActionSerial=0;
  let inputCapture=null,activeGameMode='thrash',gamepadError='',gamepadFeedback='';
  const restroomPanels=['load','save','sound','jukebox','resolution','level','name','input','gamepad'];
  const panelOpen=()=>restroomPanels.some(id=>!$('restroom-'+id+'-panel').hidden);
  function closePanels(){for(const id of restroomPanels)$('restroom-'+id+'-panel').hidden=true;inputCapture=null;}
  let screen='splash',mode='thrash',character='axle',course='CITY',place='klub',club='board';
  let championship={level:1,qualifiedMask:0},raceRules;
  let career=null,careerData=null,shop='rat',selectedBike=null;
  let restroom='load',restroomReturn='menu',restroomState={sound:true,effectsVolume:1},restroomBusy=false;
  let navigationEpoch=0,introPending=false,introSerial=0,bikePreviewPending=false,bikePreviewSerial=0;
  const names=['splash','menu','character','street','club','schmooze','shop','showroom','purchase','course','restroom'];
  const selected=(selector,key,value)=>document.querySelectorAll(selector).forEach(button=>button.setAttribute('aria-pressed',String(button.dataset[key]===value)));

  function show(name){
    navigationEpoch++;onNavigate?.(name);
    if(name!=='splash'){introPending=false;introSerial++;}
    if(name!=='showroom'){bikePreviewPending=false;bikePreviewSerial++;}
    if(screen==='restroom'&&name!=='restroom')onRestroomAction?.('jukeboxStop');
    screen=name;
    if(name!=='schmooze')schmoozeSession=null;
    for(const entry of names)$(entry+'-screen').hidden=entry!==name;
    document.body.classList.add('menu-active');
    if(name==='course'){
      $('course-character-status').hidden=mode!=='big';
      backToClub.textContent=mode==='big'?'Der Panzer Klub':'Game Mode';
    }
  }
  function enterMenu(){
    if(introPending)return;
    if(!onIntro){show('menu');return;}
    introPending=true;
    const serial=++introSerial,navigation=navigationEpoch;
    Promise.resolve(onIntro()).catch(()=>{}).finally(()=>{
      if(serial!==introSerial)return;introPending=false;
      if(screen==='splash'&&navigation===navigationEpoch)show('menu');
    });
  }
  function chooseMode(id){
    mode=id;selected('[data-mode]','mode',id);
    $('mode-description').textContent=modes.find(item=>item.id===id).description;
    $('mode-notice').hidden=true;
  }
  function enterMode(){
    if(mode==='thrash'){activeGameMode='thrash';chooseCourse(course);show('course');return;}
    if(mode==='big'){chooseCharacter(character);show('character');return;}
    if(mode==='restroom'){showRestroom('menu');return;}
    $('mode-notice').textContent='此模式暂不可进入。';
    $('mode-notice').hidden=false;
  }
  function chooseCharacter(id){
    character=id;const entry=characters.find(item=>item.id===id);
    selected('[data-character]','character',id);
    $('character-screen').style.backgroundImage=`url('${art('char-'+id)}')`;
    $('character-title').textContent=entry.name;
    const source=careerData?.characters?.find(item=>item.id===id);
    const bike=careerData?.bikes?.find(item=>item.specId===source?.initialSpecId);
    $('character-stats').textContent=source?.stats??(source
      ? ['Height: '+height(source.heightInches),'Weight: '+source.weightPounds+' lbs','Bike: '+bikeLabel(bike),'Cash: '+money(source.initialCash)].join('\n')
      : entry.stats??'');
    $('character-description').textContent=source?.description?.replace('ex-New Yorker','former Long Island City resident')??entry.description;
    if(!career)for(const target of ['street-character','club-character','course-character'])$(target).textContent=id[0].toUpperCase()+id.slice(1);
  }
  async function confirmCharacter(){
    if($('confirm-character').disabled)return;
    const navigation=navigationEpoch,chosen=character;
    const result=await onCharacterConfirm?.(character);
    if(result===false||navigation!==navigationEpoch||chosen!==character)return;
    activeGameMode='big';refreshPlayerLabels();choosePlace('klub');show('street');
  }
  function choosePlace(id){
    place=id;selected('[data-place]','place',id);
    const details={klub:['Der Panzer Klub','Hang out with your buds and pick up your next race.'],olley:["Olley's Skoot-A-Rama",'Check out the bikes at the shop.'],home:['Go Home','Return to the game mode menu.']};
    $('street-title').textContent=details[id][0];$('street-description').textContent=details[id][1];
  }
  function enterPlace(){if(place==='klub'){chooseClub('board');show('club');}else if(place==='home')show('menu');else{chooseShop(shop);show('shop');}}
  function chooseClub(id){
    club=id;selected('[data-club]','club',id);$('club-notice').hidden=true;
    const details={schmooze:['Schmooze',SCHMOOZE_DESCRIPTION],board:['Bulletin Board','Sign up for one of the happening races in the area.'],restroom:['Restroom','Take a break from the road.'],street:['The Street','Head back outside.']};
    $('club-title').textContent=details[id][0];$('club-description').textContent=details[id][1];
  }
  function enterClub(){
    if(club==='board'){chooseCourse(course);show('course');return;}
    if(club==='street'){show('street');return;}
    if(club==='restroom'){showRestroom('club');return;}
    if(club==='schmooze'){
      schmoozeSession=createSchmooze({characterId:career?.characterId??character,
        level:career?.level??1,...getSchmoozeContext?.()});
      show('schmooze');advanceSchmooze();$('schmooze-next').focus();
    }
  }
  function advanceSchmooze(){
    const line=schmoozeSession?.next();
    if(!line){show('club');return;}
    $('schmooze-screen').style.backgroundImage=`url('${art(line.portrait)}')`;
    $('schmooze-screen').classList.toggle('pc-schmooze-left',line.layout===0x4850);
    $('schmooze-name').textContent=line.name;
    const dialogue=$('schmooze-line');
    dialogue.setAttribute('data-schmooze-id',String(line.stringId));
    dialogue.textContent=line.text;
    $('schmooze-progress').textContent=`${line.position} / ${line.total}`;
    $('schmooze-next').textContent=line.position===line.total?'Der Panzer Klub':'Next rider';
  }
  function chooseCourse(id){
    course=id;const entry=courses.find(item=>item.id===id);
    selected('[data-course]','course',id);
    $('course-screen').style.backgroundImage=id==='MANHATTAN'?"linear-gradient(90deg,#07151de8,#07151d55),url('/public/assets/manhattan/facades-v1.webp')":`url('${art(entry.image)}')`;
    $('course-name').textContent=entry.label;
    $('course-description').textContent=entry.description;
    $('course-length').textContent=entry.length?'Length: '+entry.length:'';
    refreshChampionship();
    $('course-character-status').hidden=mode!=='big';
    onCourseSelect(id);
  }
  function refreshChampionship(){
    const miles=raceRules?.courses?.[course]?.menuMiles[championship.level-1];
    if(miles!=null)$('course-length').textContent='Length: '+miles.toFixed(1)+' miles';
    if(course==='MANHATTAN'&&miles!=null)$('course-length').textContent='Length: '+(miles*1.609344).toFixed(1)+' km';
    const qualified=(championship.qualifiedMask??0).toString(2).replaceAll('0','').length;
    $('course-level-status').textContent='Level '+championship.level+' / 5 · Qualified '+qualified+' / 5';
    if(course==='MANHATTAN')$('course-level-status').textContent='Bonus race · Separate from the original five-course championship';
    document.querySelectorAll('#course-options [data-course]').forEach(button=>{
      const index=raceRules?.courseOrder.indexOf(button.dataset.course)??-1;
      button.classList.toggle('qualified',index>=0&&Boolean(championship.qualifiedMask&(1<<index)));
    });
  }
  function setChampionship(state,rules){championship=state;raceRules=rules;refreshChampionship();}
  function setCareer(state,data=careerData){
    if(!career&&state)character=state.characterId;
    career=state;careerData=data;
    if(screen==='character')chooseCharacter(character);
    const entry=data?.characters?.find(item=>item.id===state?.characterId);
    const bike=data?.bikes?.find(item=>item.specId===state?.specId);
    const alias=state?.characterId;
    const name=playerDisplayName(entry?.displayName??(alias?alias[0].toUpperCase()+alias.slice(1):''));
    for(const target of ['street-character','club-character','course-character','showroom-character'])$(target).textContent=name;
    document.querySelectorAll('[data-career-level]').forEach(node=>node.textContent='Level '+(state?.level??1));
    document.querySelectorAll('[data-career-cash]').forEach(node=>node.textContent=state?'Cash: '+money(state.cash):'');
    document.querySelectorAll('[data-career-bike]').forEach(node=>node.textContent=bike?'Bike: '+bikeLabel(bike):'');
    $('showroom-cash-trade').textContent=state?'Cash+Trade: '+money(state.cash+Math.floor((bike?.price??0)/2)):'';
    $('showroom-bike').textContent=bike?'Bike: '+bikeLabel(bike):'';
    if(screen==='showroom'&&selectedBike!=null)chooseBike(selectedBike);
    if(screen==='purchase')refreshPurchase();
    if(screen==='restroom')refreshRestroom();
  }
  function useLoadedCareer(state,data=careerData){
    activeGameMode='big';chooseMode('big');character=state.characterId;setCareer(state,data);choosePlace('klub');
    if(screen==='restroom')restroomReturn='street';
  }
  function refreshPlayerLabels(){
    const id=career?.characterId??character;
    const alias=careerData?.characters?.find(item=>item.id===id)?.displayName??characters.find(item=>item.id===id)?.name??'';
    const name=playerDisplayName(alias);
    for(const target of ['street-character','club-character','course-character','showroom-character'])$(target).textContent=name;
  }
  function playerDisplayName(alias){
    // Imported CP1252/19-byte names remain a separate original file value.
    // The ordinary editor keeps its source18-character validation unchanged.
    const imported=restroomState.nativePlayerName;
    if(typeof imported==='string')return imported?(activeGameMode==='big'||activeGameMode==='mano'?`${alias} (A.K.A. ${imported})`:imported):alias;
    return formatSourcePlayerName({mode:activeGameMode,alias,nickname:restroomState.playerName??''});
  }
  function refreshInputBindings(){
    const config=restroomState.inputConfig??createInputConfig('browser');
    for(const button of document.querySelectorAll('[data-input-action]')){
      const action=button.dataset.inputAction;
      button.textContent=action===inputCapture?'按键…（Esc 取消）':config[action].map(inputCodeLabel).join(' / ')||'未分配';
      button.setAttribute('aria-pressed',String(action===inputCapture));
    }
  }
  function setRestroomState(state){restroomState={...restroomState,...state};refreshRestroom();}

  function refreshRestroom(){
    if(getRestroomState)restroomState={...restroomState,...getRestroomState()};
    const canSave=restroomState.canSave??Boolean(career);
    const availability=sourceRestroomAvailability({mode:restroomState.gameMode??activeGameMode,aliasSelected:Boolean(career),hasCurrentSave:Boolean(restroomState.canLoad)});
    refreshPlayerLabels();
    for(const button of document.querySelectorAll('[data-rest]')){
      const id=button.dataset.rest;
      button.disabled=restroomBusy||!restroomAvailable.has(id)||
        (id==='level'&&!availability.level)||
        (id==='jukebox'&&!restroomState.jukeboxTracks?.length)||
        (['save','saveAs'].includes(id)&&!canSave)||(id==='character'&&!career);
    }
    $('restroom-mute').checked=restroomState.sound===false;
    $('restroom-volume').value=String(Math.round((restroomState.effectsVolume??1)*100));
    $('restroom-volume-value').textContent=$('restroom-volume').value+'%';
    const musicStatus=restroomState.raceMusic;
    $('restroom-race-music-status').textContent=musicStatus?.status==='error'
      ?'比赛音乐暂不可用：'+musicStatus.error
      :musicStatus?.status==='loading'?'正在读取比赛音乐…'
      :'比赛音乐使用原盘曲目和采样；缺失声部使用浏览器 GM 音色。';
    for(const [name,field]of [['engine','engineVolume'],['music','musicVolume']]){
      $('restroom-'+name+'-volume').value=String(Math.round((restroomState[field]??1)*100));
      $('restroom-'+name+'-value').textContent=$('restroom-'+name+'-volume').value+'%';
    }
    const pad=restroomState.gamepad??createGamepadConfig();
    $('restroom-gamepad-enabled').checked=pad.enabled;
    $('restroom-gamepad-index').value=String(pad.index);
    for(const axis of ['x','y','r'])$('restroom-gamepad-axis-'+axis).value=String(pad.axisMap[axis]);
    for(const select of document.querySelectorAll('[data-pad-action]'))select.value=String(pad.bindings[select.dataset.padAction]??0);
    $('restroom-gamepad-status').textContent=gamepadError||((restroomState.gamepadStatus??'手柄未启用；可选择端口和按键后启用。')+(gamepadFeedback?' · '+gamepadFeedback:''));
    $('restroom-resolution').value=String(restroomState.resolution??3);
    $('restroom-display-quality').value=restroomState.displayQuality??'sharp';
    $('restroom-level').value=String(restroomState.thrashLevel??1);
    refreshInputBindings();
    $('restroom-current-save').textContent=restroomState.saveLabel??'Save：浏览器手动存档 · Save Game As：原版 .RRS / 加密备份';
    $('restroom-load-slot').disabled=restroomBusy||!restroomState.canLoad;
    $('restroom-load-file').disabled=restroomBusy;
    $('restroom-save-native').disabled=restroomBusy||!canSave;
    $('restroom-save-json').disabled=restroomBusy||!canSave;
    const imported=restroomState.nativePlayerName;
    $('restroom-native-name').hidden=typeof imported!=='string';
    $('restroom-native-name').textContent=typeof imported==='string'?'原版 RRS 名称：'+imported+'。原字节已完整保留；输入新的18字符内名称后才会替换。':'';
    $('restroom-name-apply').disabled=restroomBusy||(typeof imported==='string'&&$('restroom-name').value===imported);
    const tracks=restroomState.jukeboxTracks??[];
    if(tracks!==jukeboxList){
      jukeboxList=tracks;const list=$('jukebox-track');list.replaceChildren();
      for(const track of tracks){const option=document.createElement('option');option.value=String(track.index);option.textContent=track.artist+' — '+track.title;list.appendChild(option);}
    }
    $('jukebox-track').value=String(restroomState.jukeboxTrack??0);
    $('jukebox-status').textContent=restroomState.jukeboxPlaying?'Playing':'选择歌曲试听';
    $('jukebox-play').disabled=restroomBusy||!tracks.length;$('jukebox-stop').disabled=!tracks.length;
  }
  function chooseRestroom(id){
    if(restroom==='jukebox'&&id!=='jukebox')onRestroomAction?.('jukeboxStop');
    restroom=id;selected('[data-rest]','rest',id);
    const entry=restroomOptions.find(item=>item[0]===id);
    $('restroom-title').textContent=entry[1];$('restroom-description').textContent=entry[2];
    $('restroom-notice').hidden=true;
    closePanels();
  }
  function showRestroom(origin='menu'){
    restroomReturn=origin;chooseRestroom(restroom);show('restroom');refreshRestroom();
  }
  async function restroomAction(action,value){
    if(action==='gamepad'||action==='gamepadRefresh'){gamepadError='';gamepadFeedback='';}
    if(restroomBusy&&action!=='jukeboxStop')return;
    const serial=++restroomActionSerial;
    restroomBusy=true;refreshRestroom();
    try{
      const result=await onRestroomAction?.(action,value);
      if(serial!==restroomActionSerial)return;
      if(!result)throw new Error('此功能尚未连接游戏数据。');
      if(result.state)restroomState={...restroomState,...result.state};
      if(result.ok&&action==='load'){
        chooseMode('big');choosePlace('klub');restroomReturn='street';
      }
      $('restroom-notice').textContent=result.message??(result.ok?'完成。':'操作未完成。');
      if((action==='gamepad'||action==='gamepadRefresh')&&!$('restroom-gamepad-panel').hidden){gamepadFeedback=result.message??'';$('restroom-notice').hidden=true;}
      else if(action==='input'&&!$('restroom-input-panel').hidden){$('restroom-input-status').textContent=result.message??'设置已保存。';$('restroom-notice').hidden=true;}
      else if(['resolution','displayQuality'].includes(action)&&!$('restroom-resolution-panel').hidden){$('restroom-resolution-status').textContent=result.message??'设置已保存。';$('restroom-notice').hidden=true;}
      else $('restroom-notice').hidden=false;
    }catch(error){if(serial===restroomActionSerial){if(action==='gamepad')gamepadError=error.message;$('restroom-notice').textContent=error.message;$('restroom-notice').hidden=action==='gamepad';}}
    finally{if(serial===restroomActionSerial){restroomBusy=false;refreshRestroom();}}
  }
  function enterRestroom(){
    const button=[...document.querySelectorAll('[data-rest]')].find(b=>b.dataset.rest===restroom);
    if(button?.disabled)return;
    if(restroom==='done'){show(restroomReturn);return;}
    if(restroom==='mode'){show('menu');return;}
    if(restroom==='character'){chooseMode('big');chooseCharacter(character);show('character');return;}
    if(['resolution','level','name','input'].includes(restroom)){
      $('restroom-'+restroom+'-panel').hidden=false;
      if(restroom==='name')$('restroom-name').value=restroomState.nativePlayerName??restroomState.playerName??'';
      refreshRestroom();return;
    }
    if(restroom==='sound'){$('restroom-sound-panel').hidden=false;refreshRestroom();return;}
    if(restroom==='jukebox'){$('restroom-jukebox-panel').hidden=false;refreshRestroom();return;}
    if(restroom==='load'){$('restroom-load-panel').hidden=false;refreshRestroom();return;}
    if(restroom==='saveAs'){$('restroom-save-panel').hidden=false;refreshRestroom();return;}
    restroomAction(restroom);
  }
  function chooseShop(id){
    shop=id;selected('[data-shop]','shop',id);
    const entry=careerData?.categories?.find(item=>item.id===id)??shopCategories.find(item=>item.id===id);
    $('shop-title').textContent=entry.name;$('shop-description').textContent=entry.description;
  }
  function enterShop(){
    if(shop==='street'){show('street');return;}
    const bikes=careerData?.bikes?.filter(item=>item.category===shop)??[];
    const nav=$('showroom-options');nav.replaceChildren();
    for(const bike of bikes){const button=document.createElement('button');button.type='button';button.dataset.bike=String(bike.specId);button.textContent=menuBikeName(bike);nav.appendChild(button);}
    const backButton=document.createElement('button');backButton.type='button';backButton.dataset.bike='back';backButton.textContent='Showroom';nav.appendChild(backButton);
    install('[data-bike]','bike',id=>chooseBike(id==='back'?'back':Number(id)),enterBike);
    selectedBike=bikes.some(item=>item.specId===selectedBike)?selectedBike:bikes[0]?.specId;
    if(selectedBike!=null)chooseBike(selectedBike);
    else{$('showroom-screen').style.backgroundImage=`url('${art('showroom-'+shop+'-bikes')}')`;$('showroom-title').textContent=shopCategories.find(item=>item.id===shop).name;$('showroom-price').textContent='';}
    $('showroom-notice').hidden=true;show('showroom');
  }
  function chooseBike(specId){
    if(bikePreviewPending&&selectedBike!==specId){
      bikePreviewPending=false;bikePreviewSerial++;onNavigate?.('showroom-selection');
    }
    selectedBike=specId;
    if(specId==='back'){
      selected('[data-bike]','bike','back');$('showroom-screen').style.backgroundImage=`url('${art('showroom-'+shop+'-bikes')}')`;
      $('showroom-title').textContent='Showroom';$('showroom-price').textContent='';return;
    }
    const bike=careerData?.bikes?.find(item=>item.specId===specId);if(!bike)return;
    selected('[data-bike]','bike',String(specId));
    $('showroom-screen').style.backgroundImage=`url('${art(showroomArt(bike))}')`;
    $('showroom-title').textContent=bike.name;$('showroom-title').classList.toggle('long-title',bike.name.length>28);$('showroom-price').textContent='Price: '+money(bike.price);
    $('showroom-notice').hidden=true;
  }
  function enterBike(){
    if(selectedBike==='back'){show('shop');return;}
    if(selectedBike==null||bikePreviewPending)return;
    if(!onBikePreview){refreshPurchase();show('purchase');return;}
    bikePreviewPending=true;
    const serial=++bikePreviewSerial,navigation=navigationEpoch,bike=selectedBike;
    Promise.resolve(onBikePreview(selectedBike)).catch(()=>{}).finally(()=>{
      if(serial!==bikePreviewSerial)return;
      bikePreviewPending=false;
      if(screen!=='showroom'||navigation!==navigationEpoch||selectedBike!==bike)return;
      refreshPurchase();show('purchase');
    });
  }
  function refreshPurchase(){
    const bike=careerData?.bikes?.find(item=>item.specId===selectedBike);if(!bike)return;
    const own=careerData?.bikes?.find(item=>item.specId===career?.specId),available=(career?.cash??0)+Math.floor((own?.price??0)/2);
    $('purchase-screen').style.backgroundImage=`url('${art(showroomArt(bike).replace(/^showroom-/,'bike-'))}')`;
    $('purchase-title').textContent=bike.name;
    $('purchase-description').textContent=bike.description??'';
    $('purchase-quote').textContent='Price: '+money(bike.price)+'\nCash+Trade: '+money(available);
    $('confirm-purchase').disabled=!career||career.specId===selectedBike||available<bike.price;
    $('purchase-notice').hidden=false;
    const message=careerData?.purchaseMessages?.[career?.specId===selectedBike?'owned':'insufficient'];
    $('purchase-notice').textContent=!career?'Choose a rider first.':career.specId===selectedBike||available<bike.price?[message?.title,message?.description].filter(Boolean).join(' '):'Your current bike is included in this trade.';
  }
  async function buyBike(){
    if($('confirm-purchase').disabled)return;
    const result=await onPurchase?.(selectedBike);
    if(result?.ok===false){const message=careerData?.purchaseMessages?.[result.reason];$('purchase-notice').hidden=false;$('purchase-notice').textContent=message?[message.title,message.description].join(' '):result.reason;return;}
    if(result===undefined&&!onPurchase)return;
    show('showroom');chooseBike(selectedBike);
    const message=careerData?.purchaseMessages?.purchased;
    $('showroom-notice').textContent=message?[message.title,message.description].join(' '):'Sold!';$('showroom-notice').hidden=false;
  }
  function back(){
    if(screen==='restroom'){
      if(!$('restroom-gamepad-panel').hidden){$('restroom-gamepad-panel').hidden=true;$('restroom-input-panel').hidden=false;}
      else if(panelOpen()){closePanels();onRestroomAction?.('jukeboxStop');}
      else show(restroomReturn);
    }else if(screen==='schmooze')show('club');
    else if(screen==='course')show(mode==='big'?'club':'menu');
    else if(screen==='purchase')show('showroom');
    else if(screen==='showroom')show('shop');
    else if(screen==='shop')show('street');
    else if(screen==='club')show('street');
    else if(screen==='street')show('character');
    else if(screen==='character')show('menu');
    else if(screen==='menu')show('splash');
  }
  function menuKeys(event){
    if($('front').hidden)return;
    if(['rider-style','animation-action'].includes(event.target?.id))return;
    if((event.key==='Enter'||event.key===' ')&&['game-language','rider-textures','bike-workshop','retry-startup','retry-course','confirm-character'].includes(event.target?.id))return;
    if(inputCapture){
      event.preventDefault();event.stopPropagation?.();
      if(event.key==='Escape'){inputCapture=null;$('restroom-input-status').textContent='';refreshInputBindings();return;}
      try{const next=setInputBinding(restroomState.inputConfig??createInputConfig('browser'),inputCapture,event.code);
        inputCapture=null;$('restroom-input-status').textContent='';restroomAction('input',next);
      }catch(error){$('restroom-input-status').textContent=error.message;}
      refreshInputBindings();return;
    }
    if(event.key==='Escape'){event.preventDefault();back();return;}
    if(screen==='schmooze'){
      if(event.key==='Enter'||event.key===' '){event.preventDefault();if(event.repeat)return;
        if(document.activeElement===$('schmooze-back'))back();else advanceSchmooze();}
      return;
    }
    if(screen==='restroom'&&!$('restroom-name-panel').hidden&&event.key==='Enter'&&event.target===$('restroom-name')){
      event.preventDefault();if(!$('restroom-name-apply').disabled)restroomAction('name',$('restroom-name').value);return;
    }

    if(screen==='restroom'&&panelOpen())return;
    if(screen==='splash'&&(event.key==='Enter'||event.key===' ')){event.preventDefault();enterMenu();return;}
    if(screen==='purchase'){
      if(event.key==='Enter'||event.key===' '){event.preventDefault();if(document.activeElement===$('cancel-purchase'))show('showroom');else buyBike();}else if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();(document.activeElement===$('confirm-purchase')?$('cancel-purchase'):$('confirm-purchase')).focus();}
      return;
    }
    const config={restroom:['[data-rest]',restroom,chooseRestroom,enterRestroom,3],menu:['[data-mode]',mode,chooseMode,enterMode,4],character:['[data-character]',character,chooseCharacter,confirmCharacter,3],street:['[data-place]',place,choosePlace,enterPlace,3],club:['[data-club]',club,chooseClub,enterClub,2],shop:['[data-shop]',shop,chooseShop,enterShop,2],showroom:['[data-bike]',String(selectedBike),id=>chooseBike(id==='back'?'back':Number(id)),enterBike,2],course:['[data-course]',course,chooseCourse,()=>{if(!$('launch-race').disabled)onRace();},3]}[screen];
    if(!config)return;
    const [selector,current,choose,enter,columns]=config;
    if(event.key==='Enter'||event.key===' '){event.preventDefault();enter();return;}
    const buttons=[...document.querySelectorAll(selector)].filter(b=>screen!=='restroom'||!b.disabled),key=selector.match(/data-(\w+)/)[1];
    const index=buttons.findIndex(button=>button.dataset[key]===current);
    const direction=(['character','shop','showroom'].includes(screen)
      ? {ArrowLeft:-columns,ArrowRight:columns,ArrowUp:-1,ArrowDown:1}
      : {ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns})[event.key];
    if(direction===undefined)return;
    event.preventDefault();const target=buttons[Math.max(0,Math.min(buttons.length-1,index+direction))];
    if(target){choose(target.dataset[key]);target.focus({preventScroll:true});}
  }
  function install(selector,key,choose,enter){
    document.querySelectorAll(selector).forEach(button=>button.addEventListener('click',()=>{
      if(button.disabled)return;
      const value=button.dataset[key],active=button.getAttribute('aria-pressed')==='true';
      if(active)enter();else choose(value);
    }));
  }
  const characterNav=$('character-options');
  for(const item of characters){const button=document.createElement('button');button.type='button';button.dataset.character=item.id;button.textContent=item.name;characterNav.appendChild(button);}
  const courseNav=$('course-options');
  for(const item of courses){const button=document.createElement('button');button.type='button';button.dataset.course=item.id;button.textContent=item.label;courseNav.appendChild(button);}
  const restroomNav=$('restroom-options');
  for(const [id,label]of restroomOptions){const button=document.createElement('button');button.type='button';button.dataset.rest=id;button.textContent=label;button.disabled=!restroomAvailable.has(id);restroomNav.appendChild(button);}
  $('restroom-load-slot').onclick=()=>restroomAction('load',null);
  $('restroom-load-file').onclick=()=>{$('restroom-file').value='';$('restroom-file').click();};
  $('restroom-file').onchange=async()=>{const file=$('restroom-file').files?.[0];if(file)await restroomAction('load',file);$('restroom-file').value='';};
  $('restroom-save-native').onclick=()=>restroomAction('saveAs');
  $('restroom-save-json').onclick=()=>restroomAction('saveJSON');
  $('restroom-save-close').onclick=()=>$('restroom-save-panel').hidden=true;
  $('restroom-name').oninput=()=>{$('restroom-name-apply').disabled=restroomBusy||(typeof restroomState.nativePlayerName==='string'&&$('restroom-name').value===restroomState.nativePlayerName);};
  const changeSound=()=>restroomAction('sound',{sound:!$('restroom-mute').checked,effectsVolume:Number($('restroom-volume').value)/100,
    engineVolume:Number($('restroom-engine-volume').value)/100,musicVolume:Number($('restroom-music-volume').value)/100,musicTrack:restroomState.jukeboxTrack??0});
  $('restroom-mute').onchange=changeSound;$('restroom-volume').oninput=changeSound;
  $('restroom-engine-volume').oninput=changeSound;$('restroom-music-volume').oninput=changeSound;
    for(const choice of RACE_RESOLUTIONS){const option=document.createElement('option');option.value=String(choice.id);option.textContent=choice.label;$('restroom-resolution').appendChild(option);}
  $('restroom-display-quality').onchange=()=>restroomAction('displayQuality',$('restroom-display-quality').value);
  $('restroom-resolution-apply').onclick=()=>restroomAction('resolution',Number($('restroom-resolution').value));
  $('restroom-level-apply').onclick=()=>restroomAction('level',Number($('restroom-level').value));
  $('restroom-name-apply').onclick=()=>restroomAction('name',$('restroom-name').value);
  for(const id of ['resolution','level','name','input'])$('restroom-'+id+'-close').onclick=()=>{inputCapture=null;$('restroom-'+id+'-panel').hidden=true;};
  for(const action of INPUT_ACTIONS){
    const row=document.createElement('div');row.className='pc-input-row';
    const label=document.createElement('span');label.textContent=action.label;
    const button=document.createElement('button');button.type='button';button.dataset.inputAction=action.id;
    button.setAttribute('aria-label',action.label+' key');
    button.onclick=()=>{inputCapture=action.id;$('restroom-input-status').textContent='';refreshInputBindings();};
    const clear=document.createElement('button');clear.type='button';clear.textContent='清除';clear.setAttribute('aria-label','Clear '+action.label);
    clear.onclick=()=>{inputCapture=null;$('restroom-input-status').textContent='';restroomAction('input',setInputBinding(restroomState.inputConfig??createInputConfig('browser'),action.id,null));};
    row.appendChild(label);row.appendChild(button);row.appendChild(clear);$('restroom-input-bindings').appendChild(row);
  }
  $('restroom-input-gamepad').onclick=()=>{inputCapture=null;$('restroom-input-panel').hidden=true;$('restroom-gamepad-panel').hidden=false;restroomAction('gamepadRefresh');};
  $('restroom-gamepad-close').onclick=()=>{$('restroom-gamepad-panel').hidden=true;$('restroom-input-panel').hidden=false;};
  const padConfig=()=>restroomState.gamepad??createGamepadConfig();
  const changePad=()=>restroomAction('gamepad',{...padConfig(),enabled:$('restroom-gamepad-enabled').checked,
    index:Number($('restroom-gamepad-index').value),axisMap:Object.fromEntries(['x','y','r'].map(axis=>[axis,Number($('restroom-gamepad-axis-'+axis).value)]))});
  $('restroom-gamepad-enabled').onchange=changePad;$('restroom-gamepad-index').onchange=changePad;
  for(const axis of ['x','y','r']){
    for(let n=0;n<8;n++){const option=document.createElement('option');option.value=String(n);option.textContent='Axis '+n;$('restroom-gamepad-axis-'+axis).appendChild(option);}
    $('restroom-gamepad-axis-'+axis).onchange=changePad;
  }
  for(const action of INPUT_ACTIONS){
    const row=document.createElement('label');row.textContent=action.label;
    const select=document.createElement('select');select.dataset.padAction=action.id;select.setAttribute('aria-label',action.label+' gamepad');
    for(const source of GAMEPAD_SOURCES){const option=document.createElement('option');option.value=String(source.value);option.textContent=source.label;select.appendChild(option);}
    select.onchange=()=>restroomAction('gamepad',setGamepadBinding(padConfig(),action.id,Number(select.value)));
    row.appendChild(select);$('restroom-gamepad-bindings').appendChild(row);
  }
  $('restroom-gamepad-refresh').onclick=()=>restroomAction('gamepadRefresh');
  $('restroom-gamepad-defaults').onclick=()=>restroomAction('gamepad',{...padConfig(),bindings:createGamepadConfig().bindings});
  for(const preset of ['browser','original'])$('restroom-input-'+preset).onclick=()=>{inputCapture=null;$('restroom-input-status').textContent='';restroomAction('input',createInputConfig(preset));};
  $('restroom-panel-close').onclick=()=>$('restroom-load-panel').hidden=true;
  $('restroom-sound-close').onclick=()=>$('restroom-sound-panel').hidden=true;
  $('jukebox-track').onchange=()=>restroomAction('jukeboxSelect',Number($('jukebox-track').value));
  $('jukebox-play').onclick=()=>restroomAction('jukeboxPlay',Number($('jukebox-track').value));
  $('jukebox-stop').onclick=()=>restroomAction('jukeboxStop');
  $('jukebox-video-jessie').onclick=()=>restroomAction('jukeboxVideo',0);
  $('jukebox-video-duel').onclick=()=>restroomAction('jukeboxVideo',1);
  $('jukebox-close').onclick=()=>{onRestroomAction?.('jukeboxStop');$('restroom-jukebox-panel').hidden=true;};
  const backToClub=document.createElement('button');backToClub.type='button';backToClub.textContent='Der Panzer Klub';backToClub.dataset.back='club';courseNav.appendChild(backToClub);
  backToClub.onclick=()=>back();
  $('enter-menu').onclick=enterMenu;
  $('confirm-character').onclick=confirmCharacter;
  $('retry-course').onclick=()=>chooseCourse(course);
  $('schmooze-next').onclick=advanceSchmooze;
  $('schmooze-back').onclick=back;
  $('back-menu').onclick=back;
  $('launch-race').onclick=onRace;
  $('confirm-purchase').onclick=buyBike;$('cancel-purchase').onclick=()=>show('showroom');
  install('[data-rest]','rest',chooseRestroom,enterRestroom);
  install('[data-mode]','mode',chooseMode,enterMode);
  install('[data-character]','character',chooseCharacter,confirmCharacter);
  install('[data-place]','place',choosePlace,enterPlace);
  install('[data-club]','club',chooseClub,enterClub);
  install('[data-shop]','shop',chooseShop,enterShop);
  install('[data-course]','course',chooseCourse,()=>{if(!$('launch-race').disabled)onRace();});
  document.addEventListener('keydown',menuKeys);
  chooseMode(mode);chooseCharacter(character);choosePlace(place);chooseClub(club);chooseShop(shop);
  // The initial course resource is loaded by the game core, after WASM setup.
  const initial=courses.find(item=>item.id===course);$('course-screen').style.backgroundImage=`url('${art(initial.image)}')`;
  selected('[data-course]','course',course);
  return {show,selectedCourse:()=>course,selectedCharacter:()=>character,selectedMode:()=>mode,gameMode:()=>activeGameMode,chooseCourse,setChampionship,setCareer,useLoadedCareer,showRestroom,setRestroomState};
}
