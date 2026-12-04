// ROADRASH.EXE448f90/4431d0 changes the display palette, including HUD,
// before drawing its pause/dialog. Map each already-composited RGB byte
// through >>1 in sRGB; ordinary CSS brightness(.5) rounds odd bytes up.
const definitions=new WeakMap(),hosts=new WeakMap();let nextId=1;
const NS='http://www.w3.org/2000/svg';
// Pick an interior point of the required8-bit output bin. Chrome's SVG
// lookup can truncate an exact n/255 represented just below its boundary;
// +1/4 byte still rounds OR truncates to n, including all odd inputs.
export function sourceHalfChannelTable(){return Array.from({length:256},(_,i)=>((i>>1)+0.25)/255);}
function definition(doc){
  let current=definitions.get(doc);if(current?.svg.isConnected)return current;
  const svg=doc.createElementNS(NS,'svg');
  svg.setAttribute('class','pc-palette-definitions');svg.setAttribute('width','0');svg.setAttribute('height','0');
  svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
  const defs=doc.createElementNS(NS,'defs'),filter=doc.createElementNS(NS,'filter');
  let id;do{id='pc-source-half-'+nextId++;}while(doc.getElementById(id));
  filter.setAttribute('id',id);filter.setAttribute('color-interpolation-filters','sRGB');
  for(const [name,value]of Object.entries({x:'0',y:'0',width:'1',height:'1'}))filter.setAttribute(name,value);
  const transfer=doc.createElementNS(NS,'feComponentTransfer'),table=sourceHalfChannelTable().join(' ');
  for(const channel of ['R','G','B']){
    const component=doc.createElementNS(NS,'feFunc'+channel);
    component.setAttribute('type','discrete');component.setAttribute('tableValues',table);transfer.appendChild(component);
  }
  const alpha=doc.createElementNS(NS,'feFuncA');alpha.setAttribute('type','identity');transfer.appendChild(alpha);
  filter.appendChild(transfer);defs.appendChild(filter);svg.appendChild(defs);
  (doc.body??doc.documentElement).appendChild(svg);
  current={svg,id};definitions.set(doc,current);return current;
}
export function setSourcePaletteDim(host,enabled){
  if(!host?.ownerDocument)throw new TypeError('Need the canvas/HUD host element');
  if(enabled){
    const {id}=definition(host.ownerDocument);
    if(!hosts.has(host))hosts.set(host,{filter:host.style.getPropertyValue('filter'),priority:host.style.getPropertyPriority('filter')});
    host.style.setProperty('filter','url(#'+id+')');host.setAttribute('data-pc-palette-half','true');
  }else{
    const previous=hosts.get(host);
    if(previous){
      if(previous.filter)host.style.setProperty('filter',previous.filter,previous.priority);
      else host.style.removeProperty('filter');
      hosts.delete(host);
    }
    host.removeAttribute('data-pc-palette-half');
  }
  return Boolean(enabled);
}
