import {treasures,formatMass,formatBand} from './nyc-treasures.js?v=1.92';
const sizes={small:['小包','Small'],medium:['中包','Medium'],large:['大包','Large']};
const qualities=[['普通','Common'],['高级','Fine'],['稀有','Rare'],['神器','Relic']];
export function createLootUI({openBag,cycleHanger,discardBag,onModeChange,hangerCost}){
  const $=id=>document.getElementById(id);
  const label=(zh,en)=>document.documentElement.lang==='en'?en:zh;
  const sizeName=size=>label(...sizes[size]);
  const mode=$('loot-mode'),hanger=$('loot-hanger'),hud=$('loot-hud'),result=$('loot-result');
  const text=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value;};
  mode.checked=new URLSearchParams(location.search).get('loot')==='1';
  mode.onchange=()=>{hanger.disabled=!mode.checked;onModeChange(mode.checked);};
  hanger.disabled=!mode.checked;
  $('loot-cycle').onclick=cycleHanger;
  $('loot-discard').onclick=discardBag;
  let renderedResult='';

  function updateMenu(enabled){
    $('loot-setup').hidden=!enabled;
    if(!enabled)return;
    text('loot-mode-text',label('长岛市搜打撤 · 试玩','Long Island City Loot Run'));
    text('loot-hanger-text',label(`装挂架 · 本局 ${hangerCost} 点`,`Fit retaining rack · ${hangerCost} credits`));
    text('loot-help',label('骑过黑包即可拾取。摔车时挂架保住一包，带到终点才能开。',
      'Ride over black bags to pick them up. The rack secures one in a crash. Reach the finish to open them.'));
  }

  function renderHud(view){
    hud.hidden=!view||Boolean(view.result);
    if(hud.hidden)return;
    const {carried,kg,notice}=view,secured=carried.find(bag=>bag.secured);
    text('loot-weight',label(`${carried.length} 包 · ${kg} kg`,`${carried.length} bags · ${kg} kg`));
    text('loot-secured',secured?label(`挂架 · ${sizeName(secured.size)} #${secured.id}`,`Secured · ${sizeName(secured.size)} #${secured.id}`):
      view.hanger?label('挂架空置','Rack empty'):label('未装挂架','No rack'));
    $('loot-cycle').disabled=!secured||carried.length<2;
    $('loot-discard').disabled=carried.every(bag=>bag.secured);
    text('loot-cycle',label('B 换固定包','B Switch secured'));
    text('loot-discard',label('G 丢最重包','G Drop heaviest'));
    let message='';
    if(notice){
      if(notice.type==='lost')message=label(`掉落 ${notice.count} 包`,`Dropped ${notice.count} bags`);
      else {
        const verbs={picked:['拾取','Picked up'],recovered:['捡回掉落','Recovered'],discarded:['丢弃','Dropped']};
        message=`${label(...verbs[notice.type])} · ${sizeName(notice.size)} · ${notice.kg} kg`;
      }
    }
    text('loot-notice',message);
  }

  function renderResult(view){
    result.hidden=!view?.result||view.result==='busted';
    if(result.hidden){renderedResult='';return;}
    const {carried,fee}=view;
    const signature=JSON.stringify([view.result,fee,carried.map(bag=>[bag.id,bag.value]),document.documentElement.lang]);
    if(signature===renderedResult)return;
    renderedResult=signature;
    const gross=carried.reduce((sum,bag)=>sum+(bag.value??0),0);
    text('loot-result-total',label(`${carried.length} 包带回 · 开出 ${gross} 点 · 挂架 ${fee} 点 · 净收益 ${gross-fee} 点`,
      `${carried.length} extracted · ${gross} earned · Rack ${fee} · Net ${gross-fee}`));
    const rows=carried.map(bag=>{
      const entry=document.createElement('article');
      const title=document.createElement('strong');
      title.textContent=`${sizeName(bag.size)} #${bag.id} · ${bag.kg} kg`;
      const button=document.createElement('button');
      button.type='button';button.className='loot-open';
      button.textContent=bag.value===null?label('开包','Open'):label(`${bag.value} 点`,`${bag.value} credits`);
      button.disabled=bag.value!==null;
      button.onclick=()=>openBag(bag.id);
      const items=document.createElement('ul');
      for(const item of bag.contents){
        const row=document.createElement('li');
        const quality=item.quality===undefined?'':` · ${label(...qualities[item.quality])} · ${item.value}`;
        const product=treasures[item.type],name=product?[product.name,product.en]:['未鉴定','Unidentified'];
        row.textContent=`${label(...name)} · ${item.band?formatBand(item.band):formatMass(item.grams)} · ${label(['小','中','大'][item.size],['S','M','L'][item.size])}${quality}`;
        items.append(row);
      }
      entry.append(title,button,items);
      return entry;
    });
    $('loot-result-bags').replaceChildren(...rows);
  }

  return {updateMenu,renderHud,renderResult,selected:()=>mode.checked,rack:()=>hanger.checked};
}
