// Keep transactions and race loading synchronous. Only navigating between menu
// pages uses a browser snapshot, so the departing and arriving scenes can overlap.
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease='cubic-bezier(.18,.78,.22,1)';
let ongoing=null;

export function travelMenu(root,back,update){
  ongoing?.skipTransition();
  if(reduce()||!document.startViewTransition){
    update();
    if(!reduce())root.querySelector('.nyc-shell')?.animate([
      {opacity:.45,transform:`translateX(${back?-22:22}px)`},{opacity:1,transform:'none'}
    ],{duration:210,easing:ease});
    return;
  }
  const html=document.documentElement;
  html.dataset.nycTravel=back?'back':'forward';
  const transition=document.startViewTransition(update);
  ongoing=transition;
  transition.ready.catch(()=>{}); // Rapid navigation can skip the outgoing snapshot.
  transition.finished.finally(()=>{
    if(ongoing!==transition)return;
    ongoing=null;delete html.dataset.nycTravel;
  }).catch(()=>{});
}

export function revealMenuPart(element,distance=16){
  if(!element||reduce())return;
  element.getAnimations().filter(animation=>animation.id==='nyc-reveal').forEach(animation=>animation.cancel());
  const animation=element.animate([
    {opacity:.4,transform:`translateY(${distance}px)`},{opacity:1,transform:'translateY(0)'}
  ],{duration:245,easing:ease});
  animation.id='nyc-reveal';
}

export function placeVenueCursor(home){
  const rail=home?.querySelector('.race-destinations');
  const card=rail?.querySelector('.is-current');
  if(!card)return;
  const cursor=rail.querySelector('.venue-cursor');
  cursor.style.width=card.offsetWidth+'px';
  cursor.style.height=card.offsetHeight+'px';
  cursor.style.transform=`translate(${card.offsetLeft}px,${card.offsetTop}px)`;
  cursor.hidden=false;
}
