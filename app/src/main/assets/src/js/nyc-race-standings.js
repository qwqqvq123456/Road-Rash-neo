export function standingsRows(field,playerProgress,playerName,opponentId,finishers,opponentName){
  const mask=field.variant?.collisionMasks?.[playerProgress>>8]??3;
  const entries=[{id:'player',name:playerName,progress:playerProgress}];
  for(const rival of field.items){
    entries.push({id:rival.index,name:opponentName(rival),
      progress:field.rankingProgress(rival,mask)});
  }
  const finishPlace=new Map(finishers.map((id,i)=>[id,i]));
  entries.sort((a,b)=>{
    const aPlace=finishPlace.get(a.id)??Infinity,bPlace=finishPlace.get(b.id)??Infinity;
    if(aPlace!==bPlace)return aPlace-bPlace;
    return b.progress-a.progress;
  });
  return entries.map((entry,index)=>({...entry,place:index+1})).filter(entry=>
    entry.place<=3||entry.id==='player'||entry.id===opponentId);
}

export function createRaceStandings(root){
  const list=root.querySelector('ol'),doc=root.ownerDocument;
  let nextUpdate=0,lastKey='';
  function reset(){
    root.hidden=true;nextUpdate=0;lastKey='';
  }
  function update(time,field,progress,playerName,opponentId,finishers,opponentName){
    if(time<nextUpdate)return;
    nextUpdate=time+150;
    const rows=standingsRows(field,progress,playerName,opponentId,finishers,opponentName);
    const key=JSON.stringify([rows.map(r=>[r.id,r.place]),playerName,opponentId]);
    if(lastKey===key)return;
    lastKey=key;
    list.replaceChildren(...rows.map(({id,name,place},i)=>{
      const row=doc.createElement('li'),rank=doc.createElement('b'),label=doc.createElement('span');
      row.value=place;
      if(i&&rows[i-1].place+1<place)row.classList.add('standings-gap');
      rank.textContent=String(place).padStart(2,'0');
      label.textContent=name;row.append(rank,label);
      if(id==='player'||id===opponentId){
        const self=id==='player',tag=doc.createElement('small');
        row.classList.add(self?'standings-self':'standings-opponent');
        tag.textContent=self?'YOU':'下注';
        if(self)tag.lang='en';
        row.append(tag);
      }
      return row;
    }));
    root.hidden=false;
  }
  return {reset,update};
}
