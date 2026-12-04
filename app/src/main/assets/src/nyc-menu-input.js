// Directional focus follows the rendered layout, including the horizontal photo lineup.
const controls='button:not(:disabled), a[href], summary, input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled)';
const directions={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'};
const defaultFocus={
  street:'.race-enter',prepare:'.event-start button',garage:'[data-nyc="grade"]',showroom:'.showroom-bike',
  'bike-detail':'.garage-purchase button,.garage-technical summary',supply:'[data-nyc="supply"][aria-pressed="true"]',
  postrace:'[data-nyc="prize-standard"],[data-nyc="join-auction"],[data-nyc="leave-auction"]',
  hall:'[data-nyc="consign"],[data-nyc="pass"],[data-nyc="bag"][aria-pressed="true"], #nyc-bid-amount, [data-nyc="next-lot"]',
};

function visibleControls(scope){
  return Array.from(scope.querySelectorAll(controls)).filter(el=>{
    if(!el.getClientRects().length||(el.checkVisibility?!el.checkVisibility():getComputedStyle(el).visibility==='hidden'))return false;
    // Some engines report bounds for descendants of a closed disclosure.
    for(let details=el.closest('details:not([open])');details;details=details.parentElement?.closest('details:not([open])')){
      if(details.querySelector(':scope > summary')!==el)return false;
    }
    return true;
  });
}
function focusKey(el){
  if(el.id)return el.id;
  if(el.dataset.nyc)return [el.dataset.nyc,el.dataset.id,el.dataset.gear].join('|');
  if(el.matches('summary'))return 'details|'+(el.parentElement.dataset.panel||el.parentElement.className);
  if(el.matches('a'))return el.href;
  return el.form?.id+'|'+el.type;
}
function neighbor(origin,available,direction){
  const horizontal=direction==='left'||direction==='right';
  const sign=direction==='left'||direction==='up'?-1:1;
  const rect=origin.getBoundingClientRect();
  const axis=r=>horizontal?(r.left+r.right)/2:(r.top+r.bottom)/2;
  const cross=r=>horizontal?(r.top+r.bottom)/2:(r.left+r.right)/2;
  const crossStart=r=>horizontal?r.top:r.left;
  const crossEnd=r=>horizontal?r.bottom:r.right;
  let best=null,bestScore=Infinity;
  for(const candidate of available){
    if(candidate===origin)continue;
    const other=candidate.getBoundingClientRect();
    const forward=sign*(axis(other)-axis(rect));
    if(forward<2)continue;
    const sideways=Math.abs(cross(other)-cross(rect));
    const gap=Math.max(0,Math.max(crossStart(rect),crossStart(other))-Math.min(crossEnd(rect),crossEnd(other)));
    // Prefer the next control in the same row or column, then the nearest diagonal.
    const score=forward+sideways*.35+gap*3;
    if(score<bestScore){bestScore=score;best=candidate;}
  }
  return best;
}
function focusControl(el){
  if(!el||el===document.activeElement)return;
  el.focus({preventScroll:true});
  el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
}

export function createMenuInput(root){
  const lastFocus=new Map();
  const scope=()=>root.querySelector('dialog[open]')||root;
  const scopeName=panel=>root.dataset.page+'|'+(panel===root?'':panel.querySelector('h2')?.textContent||panel.getAttribute('aria-label'));
  const active=()=>!root.hidden&&!root.inert&&!document.hidden;
  function initial(panel,list){
    const selector=panel===root?defaultFocus[root.dataset.page]:'.prep-slot,.duel-grid button,[data-nyc="catalog-piece"]';
    if(panel!==root){const selected=list.find(el=>el.matches('.duel-grid [aria-pressed="true"]'));if(selected)return selected;}
    return (selector&&list.find(el=>el.matches(selector)))||list[0];
  }
  function focused(panel){return panel.contains(document.activeElement)?document.activeElement.closest(controls):null;}
  function remember(){
    if(!active()||!['keyboard','gamepad'].includes(root.dataset.inputMode))return;
    const panel=scope(),el=focused(panel);
    if(el)lastFocus.set(scopeName(panel),focusKey(el));
  }
  function restore(){
    if(!active()||!['keyboard','gamepad'].includes(root.dataset.inputMode))return;
    const panel=scope(),list=visibleControls(panel),key=lastFocus.get(scopeName(panel));
    focusControl(list.find(el=>focusKey(el)===key)||initial(panel,list));
  }
  function move(direction){
    const panel=scope(),list=visibleControls(panel),from=focused(panel);
    focusControl(from?neighbor(from,list,direction):initial(panel,list));
  }
  function confirmSelection(fromPad){
    const panel=scope(),list=visibleControls(panel),el=focused(panel);
    if(!el){
      const target=initial(panel,list);focusControl(target);
      // Only a harmless navigation target opens before a focus indicator has been shown.
      if(target?.matches('[data-nyc="page"]'))target.click();
    }else if(fromPad&&el.matches('input,select,textarea')){
      const next=list[list.indexOf(el)+1];focusControl(next);
    }else el.click();
  }
  function back(){
    const panel=scope();
    if(panel!==root){panel.querySelector('[data-nyc="close-prep"],[data-nyc="close-index"],[data-nyc="cancel-end"]')?.click();return;}
    const details=focused(panel)?.closest('details[open]');
    if(details){details.open=false;focusControl(details.querySelector('summary'));return;}
    const target=root.querySelector('.auction-exit')||root.querySelector('[data-nyc="leave-auction"],[data-nyc="end-auction"],.street-back');
    target?.click();
  }
  document.addEventListener('keydown',event=>{
    if(!active()||event.defaultPrevented||event.ctrlKey||event.altKey||event.metaKey||event.isComposing)return;
    if(event.target!==document.body&&event.target!==document.documentElement&&!root.contains(event.target))return;
    if(event.key==='Tab'){root.dataset.inputMode='keyboard';return;}
    const direction=directions[event.key],enter=event.key==='Enter',esc=event.key==='Escape';
    if(!direction&&!enter&&!esc&&event.key!==' ')return;
    root.dataset.inputMode='keyboard';
    const el=focused(scope());
    if(direction&&(event.target.isContentEditable||el?.matches('input,select,textarea')))return;
    if((enter||esc)&&event.repeat){event.preventDefault();event.stopPropagation();return;}
    if((enter&&el)||event.key===' ')return; // Focused controls use their native activation and validation.
    event.preventDefault();event.stopPropagation();
    if(direction)move(direction);else if(esc)back();else confirmSelection(false);
  });
  root.addEventListener('pointerdown',()=>{root.dataset.inputMode='pointer';});
  root.addEventListener('pointermove',event=>{
    if(event.pointerType==='mouse'&&(event.movementX||event.movementY)&&root.dataset.inputMode!=='pointer')root.dataset.inputMode='pointer';
  },{passive:true});

  // The Gamepad API exposes button edges only by polling. Keep the loop off
  // while racing, in the background or when no standard controller is connected.
  let timer=null,previous=null,repeatAt=0;
  function stopPad(){cancelAnimationFrame(timer);timer=null;previous=null;}
  function poll(){
    timer=null;
    if(!active()||!document.hasFocus()){stopPad();return;}
    let pad;
    try{pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected&&p.mapping==='standard');}catch{}
    if(!pad){stopPad();return;}
    const down=i=>pad.buttons[i]?.pressed;
    const [x=0,y=0]=pad.axes;
    let dir=down(12)?'up':down(13)?'down':down(14)?'left':down(15)?'right':null;
    if(!dir&&Math.max(Math.abs(x),Math.abs(y))>.6)dir=Math.abs(x)>Math.abs(y)?(x<0?'left':'right'):(y<0?'up':'down');
    const state={index:pad.index,ok:down(0),back:down(1),dir},now=performance.now(),last=previous;
    previous=state;
    if(last&&last.index===state.index){
      const returning=state.back&&!last.back,entering=state.ok&&!last.ok;
      const moving=dir&&(dir!==last.dir||now>=repeatAt);
      if(returning||entering||moving){
        root.dataset.inputMode='gamepad';
        if(returning)back();
        else if(entering)confirmSelection(true);
        else{
          const field=focused(scope());
          if(field?.matches('input[type=range],input[type=number]')&&(dir==='left'||dir==='right')){
            if(dir==='right')field.stepUp();else field.stepDown();
            field.dispatchEvent(new Event('input',{bubbles:true}));
          }else move(dir);
        }
      }
      if(moving)repeatAt=now+(dir===last.dir?145:380);
    }else repeatAt=now+380;
    if(active())timer=requestAnimationFrame(poll);
  }
  function wakePad(){if(timer===null&&active())poll();}
  window.addEventListener('gamepadconnected',wakePad);
  window.addEventListener('gamepaddisconnected',()=>{stopPad();wakePad();});
  window.addEventListener('focus',wakePad);
  window.addEventListener('blur',stopPad);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopPad();else wakePad();});
  return {remember,restore,show:wakePad,hide:stopPad};
}
