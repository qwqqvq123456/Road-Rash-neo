import {hudsonModelData} from './nyc-hudson-model-data.js?v=1.49';
// The same explicitly UV-mapped Blender meshes are retained as .blend and GLB.
export function addHudsonModel({key,x,z,id,quad,angle}){
 const model=hudsonModelData.find(m=>m.key===key);if(!model)return false;
 const c=Math.cos(angle),s=Math.sin(angle),world=([u,y,v])=>[x+c*u-s*v,y,z+s*u+c*v];
 for(const face of model.faces){
  const vertices=face.p.map(world),uv=face.uv.map(p=>[...p]);vertices.push(vertices[2]);uv.push(uv[2]);
  const color=face.m==='model-roof'?[.24,.29,.31,1]:face.m==='model-metal'?[.72,.78,.79,1]:
    face.m==='model-rail'?[.64,.82,.87,.75]:[1,1,1,1];
  const material=face.m.startsWith('model-30-')||face.m.startsWith('model-10-')?face.m:null;
  quad(vertices,color,material,id,uv,face.detail?250:null);
 }
 return true;
}
