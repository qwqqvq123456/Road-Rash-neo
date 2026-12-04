// These are the original actors with their matching rear gaits and falls.
// Selecting identities from the shared action library keeps unused New York
// spectators, dogs, street performers and their textures out of this cast.
const wardrobes=[
  ['nyc-street144',['midtown-1','midtown-2','midtown-3','midtown-4','midtown-5','midtown-7','midtown-8','office-5','office-6']],
  ['nyc-cast111',['midtown-01','midtown-02','midtown-03','midtown-05','midtown-08','midtown-09','nomad-02','nomad-03','flatiron-02','flatiron-09','union-04']],
  ['nyc-people',['commuter','office-commuter','orange-pack']],
];

export function edoCommuterCast(actions,walkers){
  const crowd=[];
  for(const [family,identities] of wardrobes){
    for(const name of identities){
      const key=family+'/'+name,poses=actions.get(key);
      if(poses?.length!==12)throw Error('Missing commuter action sheet: '+key);
      crowd.push({id:'edo-commuter-'+name,standingOnly:true,nycFrames:[poses.standing??poses[0]],streetActions:poses});
    }
  }
  // Both complete walking sheets already include four contact/ground poses.
  for(const name of ['briefcase','coat']){
    const model=walkers[name];
    if(model?.nycFrames?.length!==12||model.fallStart!==8)throw Error('Missing commuter walker: '+name);
    crowd.push({...model,id:'edo-commuter-'+name});
  }
  return crowd;
}
