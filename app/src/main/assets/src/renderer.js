import {drawFuji,fujiReveal,lakeReflection} from './edo-fuji.js?v=fuji34';
import {citySkyUV,streetLightMap,streetUV,riverPetals} from './city-daylight.js?v=sun32';
import {shibuya} from './edo-shibuya.js?v=patrol36';
import {drawEdoStreet} from './edo-scenery.js?v=patrol36';
import {edoLaneSegments,edoRoadSection} from './edo-road-profile.js?v=city-feedback28';
import {drawSquareDetails} from './times-square-buildings.js?v=1.09';
import {nycPlotDetails} from './nyc-plot-details.js?v=arch33';
import {drawLoopGate} from './nyc-loop-course.js?v=1.62';
import {drawSquareReference} from './times-square-look.js?v=1.46';
import {drawReferenceFixture,squareReferenceLabels} from './times-square-furnishing.js?v=1.58';
import {drawNeighborhoodFixture,drawNeighborhoodPaving,neighborhoodAt} from './nyc-neighborhoods.js?v=1.17';
import {billboardShader} from './billboard-motion.js?v=1.06';
import {drawPlazaFixture,grateTexture,streetPoster} from './nyc-plaza-fixtures.js?v=1.20';
import {drawStreetLight} from './nyc-lighting.js?v=1.77';
import {marshalFrame,originalStartPresentation} from './nyc-spectators.js?v=1.99';
import {drawNorthAvenue,drawPlazaShade,avenueCabs,squareScreen,billboardUV} from './times-square.js?v=1.12';
import {nycBridgeAt,drawNYCBridges} from './nyc-bridges.js?v=1.50';
import {bridgeSky,bridgeViewName,drawBridgeReference,drawMidtownLandmark,drawRaceBridgeCity,riverSceneWeight,viewableBridge} from './nyc-bridge-look.js?v=sun32';
import {geoPoint,empireStateSite,empireStreetDetailRange} from './nyc-bridge-landmarks.js?v=1.53';
import {isParkSkylineTower,parkSkylineVisible} from './nyc-park-towers.js?v=1.52';
import {cityCrossFacadeTiles,cityFacadeBoundaryPart} from './pc-city-wall.js?v=0.64';
import {nativeBuildingWalls,projectNativeWall} from './pc-native-building.js?v=1.52';
import {drawTimesStreet,timesStreetSigns} from './manhattan-streets.js?v=1.44';
import {drawParkLandscape} from './nyc-park-landscape.js?v=city35';
import {browserRaceRaster} from './pc-race-resolution.js?v=0.79';
import {riderFrameUV} from './pc-rider-art.js?v=0.66';
import {modernRiderFrame} from './modern-riders.js?v=anim40';
import {patrolFallFrame} from './nyc-patrol-art.js?v=anim40';
import {sourceHUDNeedles,sourceHUDNeedleQuad,sourceHUDMeterBlits} from './pc-hud-readings.js?v=edo-clock20';
import {sourceViewportMaterialMip,sourceMaterialMipUvs} from './pc-material-mip.js?v=0.64';
import {drawReturnStreetGround,returnParkTreeArt} from './nyc-return-streets.js?v=1.54';
// WebGL2 drawing over the ported PC node/actor projection. Material raster
// commands and special road cross-sections are still incomplete.
import {roadLaneSegments} from './pc-road-material.js?v=0.99';
import {selectRidingCell,mountedResidualLean} from './rider-pose.js?v=1.96';
import {riderSpriteRotation} from './pc-rider-view.js?v=0.64';
import {cityGroundQuads,cityFacadeHeight,cityFacadeFront,sourceWorldRasterQuad,CITY_GROUND_COLORS} from './pc-city-ground.js?v=0.64';
import {riderShadowGeometry} from './pc-finish-shadow.js?v=0.64';
import {slopeTerrainQuads,terrainBandVisible} from './pc-terrain.js?v=0.64';
import {sourceBarrierQuads,sourceBarrierDrawOrder,sourceBarrierActorOrder} from './pc-barrier.js?v=0.64';
import {sourceBridgeSource,sourceBridgeQuads,sourceBridgeMiddle,sourceBridgeEntranceQuads} from './pc-bridge.js?v=0.64';
import {sourceTextureRasterQuad} from './pc-source-raster.js?v=0.64';
import {PCImageLoader} from './pc-image-loader.js?v=0.64.1';
import {scaleSprite2x} from './sprite-scale2x.js?v=0.87';
import {manhattanPedestrianAt,nycPersonFrame,pedestrianFallFrame,reserveManhattanRaceLanes,NYC_PEDESTRIAN_SCALE} from './manhattan-pedestrians.js?v=edo-scramble3';
import {sourceInwardTerrainBands,sourceDualTerrainBridge} from './pc-dual-terrain.js?v=0.64';
import {roadsideSpriteGeometry} from './pc-roadside-draw.js?v=0.79';
import {impactCorners} from './nyc-roadside-contact.js?v=city-feedback28';
import {nycCarFrame} from './nyc-car-art.js?v=city-feedback28';
import {drawPursuitHelicopter} from './nyc-pursuit-view.js?v=1.99';
import {createRearTread,rearTreadPhase} from './rear-tyre-tread.js?v=3';
import {rearTyres,tyreSlots} from './rear-tyres-data.js';
const tyreSlotIndex=new Map(tyreSlots.map((slot,index)=>[slot,index]));
const triangleCorners=[0,1,2,0,2,3];
const unitUV=[[0,0],[1,0],[1,1],[0,1]],solidUV=[[0,0],[0,0],[0,0],[0,0]];
const lootBagArt={small:[20,12],medium:[27,16],large:[34,20]};
const rearTyreMaterial=400;
const readOnlyDepth='read-only';
// The dedicated TT27 rear and the new green-bike tuck already fold the
// shoulders over the tank. Other rear-view poses retain a longer upright
// torso. Distances are fractions of the pose height, measured at the helmet.
const tuckDrop={kawasaki:0,tt27:0,bmw:.045,ducati:.073,honda:.085,yamaha:.085,suzuki:.055,
  aurora:.045,candy:.06,tt21:.065,tt1:.075,tt5:.08,tt32:.07,tt10:.075,tt57:.065,
  tt35:.095,tt23:.085,tt12:.07};
function rearTyreParameters(sprite,slot,style,progress,speed,tucked,metresPerSample) {
  const index=tyreSlotIndex.get(slot);
  const bounds=rearTyres[style]?.[sprite.handledMirror?1:0]?.[index];
  if(!bounds)return null;
  const [x0,y0,x1,y1,radius]=bounds;
  const blur=Math.max(0,Math.min(1,(Math.abs(speed)-2400)/7400));
  // At larger bank angles Ride and Tuck share a cell. Keep its cornering
  // silhouette and fold the torso a little less than in the rear view.
  const drop=tucked?(tuckDrop[style]??0)*(slot>=252?1:.65):0;
  return [(x0+x1)/(2*sprite.width),(y0+y1)/(2*sprite.height),
    radius/sprite.width,(y1-y0)/(2*sprite.height),(x1-x0)/(2*sprite.width),
    rearTreadPhase(progress,metresPerSample),blur*blur*(3-2*blur),drop];
}
export class Renderer {
  constructor(canvas,{getRaster=null,mobileArt=false}={}) {
    this.getRaster=getRaster;this.textureDetails=new Map();
    this.mobileArt=mobileArt;
    this.canvas = canvas;this.worldTextureFlags=new Map();this.imageLoader=new PCImageLoader({limit:mobileArt?2:4});
    const gl = this.gl = canvas.getContext('webgl2', {alpha: false, antialias: false});
    if (!gl) throw new Error('当前浏览器未提供 WebGL2。请使用支持 WebGL2 的浏览器再试。');
    const shader = (type, source) => {
      const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const program = this.program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, `#version 300 es
      in vec2 position; in vec2 uv; in vec4 color;
      in vec2 quadOrigin; in vec2 quadU; in vec2 quadV; in vec2 quadUV; in vec4 uvRange; in vec3 material; in float eyeDepth; flat out vec3 paint;
      out vec2 texcoord; out vec2 rasterPosition; out vec4 tint; out vec3 projectedUv;
      flat out vec2 origin; flat out vec2 edgeU; flat out vec2 edgeV; flat out vec2 mixedEdge; flat out vec4 mapping;
      void main(){gl_Position=vec4(position,eyeDepth,1.);texcoord=uv;tint=color;rasterPosition=position;
        projectedUv=vec3(uv,1.)*(1.-eyeDepth);
        paint=material;origin=quadOrigin;edgeU=quadU;edgeV=quadV;mixedEdge=quadUV;mapping=uvRange;}`));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float; uniform sampler2D sources[8]; flat in vec3 paint; uniform sampler2D palette; uniform sampler2D riderRemaps;
      in vec2 texcoord; in vec2 rasterPosition; in vec4 tint; in vec3 projectedUv;
      flat in vec2 origin; flat in vec2 edgeU; flat in vec2 edgeV; flat in vec2 mixedEdge; flat in vec4 mapping;
      out vec4 outColor;
      uniform float daylight;
      uniform float sunX;
      vec4 atmosphere(vec4 base){
        if(daylight==0.||projectedUv.z>=.99)return base;
        // Perspective-correct reciprocal depth is shared by every world
        // surface. Leave the HUD and the opaque sky pass untouched.
        float distance=32./max(projectedUv.z,.00001);
        float mist=.34*distance/(distance+16500.);
        vec3 air=daylight>0.?vec3(1.,.775,.675):vec3(.707,.825,.96);
        vec3 color=max((base.rgb-.28)*1.095+.28,vec3(0.));
        return vec4(mix(color,air,mist),base.a);
      }
      float cross2(vec2 a,vec2 b){return a.x*b.y-a.y*b.x;}
      vec2 quadCoordinates(){
        if(paint.y==-${rearTyreMaterial}.)return texcoord;
        if(paint.z<0.)return projectedUv.xy/projectedUv.z;
        if(mapping.z==0.&&mapping.w==0.)return mapping.xy;
        vec2 h=rasterPosition-origin;
        float k2=cross2(mixedEdge,edgeV),k1=cross2(edgeU,edgeV)+cross2(h,mixedEdge),k0=cross2(h,edgeU);
        float v;
        if(abs(k2)<1e-9){if(abs(k1)<1e-12)return texcoord;v=-k0/k1;}
        else{float d=k1*k1-4.*k2*k0;if(d<0.)return texcoord;
          v=(-k1-sqrt(d))/(2.*k2);if(v<-.001||v>1.001)v=(-k1+sqrt(d))/(2.*k2);}
        vec2 denominator=edgeU+mixedEdge*v,numerator=h-edgeV*v;
        float u=abs(denominator.x)>abs(denominator.y)?numerator.x/denominator.x:numerator.y/denominator.y;
        return mapping.xy+vec2(u,v)*mapping.zw;
      }
      ${billboardShader}
      // Reflected sky and broken bands of sunlight on river and lake surfaces.
      // Limit high-frequency glints to resolvable ripples at this distance.
      vec3 riverLight(vec3 water,vec2 uv,vec2 footprint){
        float across=abs(rasterPosition.x-sunX);
        float light=1./(1.+across*across*13.);
        vec3 sky=daylight>0.?vec3(.95,.62,.55):vec3(.49,.74,.96);
        vec3 glint=daylight>0.?vec3(1.,.74,.42):vec3(1.,.95,.81);
        float t=adSeconds*1.8;
        float swell=sin(uv.y*57.+sin(uv.x*15.+t)*1.9+t);
        float crest=sin(uv.y*113.+uv.x*21.-t)+swell;
        float resolved=1.-smoothstep(.008,.038,footprint.y);
        return mix(water,sky,.23+.24*light)+glint*(.12*light+
          (.15+.87*light)*resolved*smoothstep(1.33,1.97,crest));
      }
      // Mounted sprites are affine quads. Their unused inverse-map attributes
      // carry the pose mask and motion independently for each bike in a batch.
      vec2 poseUV(vec2 tex){return (tex-min(mapping.xy,mapping.xy+mapping.zw))/abs(mapping.zw);}
      // Project a folded torso between helmet and hips. The helmet translates
      // rigidly, the elbows widen slightly, and pixels below the hips stay put.
      vec2 tuckUV(vec2 tex){
        vec2 extent=abs(mapping.zw),uv=poseUV(tex);
        float drop=mixedEdge.y,chin=.14,hips=.44;
        float behindHelmet=clamp((hips-uv.y)/(hips-chin-drop),0.,1.);
        uv.y-=drop*behindHelmet;
        float elbows=smoothstep(.12,.23,uv.y)*(1.-smoothstep(.26,hips,uv.y));
        uv.x=.5+(uv.x-.5)/(1.+.65*drop*elbows);
        return min(mapping.xy,mapping.xy+mapping.zw)+uv*extent;
      }
      uniform sampler2D rearTread;
      vec3 rollRearTyre(vec3 base, vec2 tex){
        vec2 uv=poseUV(tex)-origin;
        float y=uv.y/edgeU.y;
        vec2 p=vec2((uv.x-edgeV.x*y)/edgeU.x,y);
        vec2 p2=p*p;
        float distance4=dot(p2,p2);
        float mask=1.-smoothstep(.56,1.,distance4);
        // Curve the strip around the crown. As the bike advances, tread
        // emerges from the contact patch and rolls up towards the tail.
        vec2 belt=vec2(.5+.5*p.x,1.22*y+.25*y*y*y+edgeV.y);
        vec2 dx=dFdx(belt),dy=dFdy(belt);
        if(distance4>=1.)return base;
        float relief=textureGrad(rearTread,belt,dx,dy).r;
        // Integrate tread along its direction of travel during the exposure.
        // At race speed narrow cuts merge while the tyre crown stays shaded.
        vec2 shutter=vec2(0.,.23*mixedEdge.x);
        float sides=.5*(textureGrad(rearTread,belt-shutter,dx,dy).r+
                        textureGrad(rearTread,belt+shutter,dx,dy).r);
        relief=mix(relief,sides,.65*mixedEdge.x);
        float crown=1.-.35*clamp(p2.x,0.,1.);
        float ambient=clamp(dot(base,vec3(.299,.587,.114)),0.,.35);
        float rubber=crown*(.21+.13*ambient+(relief-.52)*mix(.55,.19,mixedEdge.x));
        return mix(base,vec3(rubber*.97,rubber,rubber*1.025),mask*.94);
      }
      vec4 surface(sampler2D image,vec2 tex,vec2 dx,vec2 dy){
        if(paint.y==-${rearTyreMaterial}.&&mixedEdge.y>0.){
          tex=tuckUV(tex);
          if(poseUV(tex).y<0.)return vec4(0.);
          dx=dFdx(tex);dy=dFdy(tex);
        }
        if(paint.y<=-512.){
          int layoutCode=int(-paint.y)-512;
          float floors=float(layoutCode/512),sourceFloors=float((layoutCode%512)/8);
          float repeats=float(layoutCode%8+1),row=clamp(tex.y,0.,1.)*(floors+.6);
          float y,rate;
          if(row<.3){y=row*.07/.3;rate=.07/.3;}
          else if(row>=floors-.7){rate=.21/1.3;y=.79+(row-floors+.7)*rate;}
          else{rate=.72/(sourceFloors-1.);y=.07+mod(row-.3,sourceFloors-1.)*rate;}
          vec2 slope=vec2(repeats,rate*(floors+.6));
          return textureGrad(image,vec2(fract(tex.x*repeats),y),dx*slope,dy*slope);
        }
        if(paint.y<0.&&paint.y!=-${rearTyreMaterial}.)return billboardPixel(image,tex,dx,dy);
        // Distant Edo crowd sheets have two-texel gutters. Keep the mip
        // footprint and the matte probes inside this character's UV cell.
        vec2 room=vec2(1.);
        if(paint.z==4.){
          vec2 size=vec2(textureSize(image,0));
          vec2 lo=min(mapping.xy,mapping.xy+mapping.zw),hi=max(mapping.xy,mapping.xy+mapping.zw);
          room=max(vec2(0.),min(tex-lo,hi-tex));
          vec2 ratio=max(room,.5/size)/max(abs(dx)+abs(dy),.5/size);
          float rate=min(1.,min(ratio.x,ratio.y));dx*=rate;dy*=rate;
        }
        vec4 pixel=textureGrad(image,tex,dx,dy);
        if(paint.z>0.){vec2 d=1./vec2(textureSize(image,0));
          // Crowd cutouts store premultiplied colours through all mip levels.
          // Probe one visible texel, including when the person is far away.
          if(paint.z>=3.) d=max(d,max(abs(dx),abs(dy)));
          if(paint.z==4.)d=min(d,room/2.5);
          vec4 a=textureGrad(image,tex+vec2(d.x,0),dx,dy),b=textureGrad(image,tex-vec2(d.x,0),dx,dy);
          vec4 c=textureGrad(image,tex+vec2(0,d.y),dx,dy),e=textureGrad(image,tex-vec2(0,d.y),dx,dy);
          if(paint.z>=2.){
            if(paint.z>=3.)pixel.rgb/=max(pixel.a,1./255.);
            // Recover the foreground colour of pale matte pixels from the opaque side
            // of a silhouette. Solid clothing, lettering and isolated thin rods keep their colour.
            vec2 inward=vec2(a.a-b.a,c.a-e.a);
            float edge=min(min(a.a,b.a),min(c.a,e.a));
            if(edge<.85&&length(inward)>.12){
              vec4 inside=textureGrad(image,tex+normalize(inward)*d*2.5,dx,dy);
              if(paint.z>=3.)inside.rgb/=max(inside.a,1./255.);
              float excess=dot(pixel.rgb-inside.rgb,vec3(.299,.587,.114));
              float matte=smoothstep(.04,.27,excess)*smoothstep(.60,.96,inside.a)*(1.-edge);
              pixel.rgb=mix(pixel.rgb,inside.rgb,matte);
            }
          }else if(min(min(a.a,b.a),min(c.a,e.a))>.8)pixel.rgb=clamp(pixel.rgb+paint.z*(pixel.rgb-(a.rgb+b.rgb+c.rgb+e.rgb)*.25),0.,1.);
        }
        if(paint.y==-${rearTyreMaterial}.)pixel.rgb=rollRearTyre(pixel.rgb,tex);
        return pixel;
      }
      void main(){
        vec2 tex=quadCoordinates(),dx=dFdx(tex),dy=dFdy(tex);
        if(paint.x<0.){outColor=atmosphere(tint);return;}
        vec4 pixel;
        switch(int(paint.x)){
          case 0: pixel=surface(sources[0],tex,dx,dy); break;
          case 1: pixel=surface(sources[1],tex,dx,dy); break;
          case 2: pixel=surface(sources[2],tex,dx,dy); break;
          case 3: pixel=surface(sources[3],tex,dx,dy); break;
          case 4: pixel=surface(sources[4],tex,dx,dy); break;
          case 5: pixel=surface(sources[5],tex,dx,dy); break;
          case 6: pixel=surface(sources[6],tex,dx,dy); break;
          case 7: pixel=surface(sources[7],tex,dx,dy); break;
          default:pixel=vec4(1.);
        }
        if(paint.y>0.){int index=int(round(pixel.r*255.));index=int(round(texelFetch(riderRemaps,ivec2(index,int(paint.y)-1),0).r*255.));pixel=vec4(texelFetch(palette,ivec2(index,0),0).rgb,pixel.a);}
        if(pixel.a==0.||(paint.z==4.&&pixel.a<.045))discard;
        if(paint.z==-2.)pixel.rgb=riverLight(pixel.rgb,tex,abs(dx)+abs(dy));
        outColor=atmosphere(pixel*tint);
      }`));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.uniform1iv(gl.getUniformLocation(program,'sources[0]'),[0,3,4,5,6,7,8,9]);
    gl.uniform1i(gl.getUniformLocation(program,'palette'),1);
    gl.uniform1i(gl.getUniformLocation(program,'riderRemaps'),2);
    gl.uniform1i(gl.getUniformLocation(program,'rearTread'),10);
    this.daylightUniform=gl.getUniformLocation(program,'daylight');
    this.sunUniform=gl.getUniformLocation(program,'sunX');
    this.adClock=gl.getUniformLocation(program,'adSeconds');
    this.vertexArray=gl.createVertexArray();
    this.vertexBuffer=gl.createBuffer();
    gl.bindVertexArray(this.vertexArray);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.vertexBuffer);
    for (const [name, size, offset] of [['position',2,0], ['uv',2,8], ['color',4,16],
      ['quadOrigin',2,32],['quadU',2,40],['quadV',2,48],['quadUV',2,56],['uvRange',4,64],['material',3,80],['eyeDepth',1,92]]) {
      const loc=gl.getAttribLocation(program,name); gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,size,gl.FLOAT,false,96,offset);
    }
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    this.white=this.texture(new Uint8Array([255,255,255,255]));
    this.rearTread=createRearTread(this);
    this.clipCorners=Array.from({length:4},()=>[0,0]);
    this.quadMap=new Float32Array(12);
    this.vertexData=new Float32Array(16384);this.vertexLength=0;this.batchStart=0;
    this.slots=[];this.batches=[];this.collectingFrame=false;
    this.activeTexture=this.white; this.activeIndexed=false; this.activeScheme=0; this.palette=this.white; this.riderRemaps=this.white; this.drawCalls=0;
  }
  texture(source,width=1,height=1,mobilePixelBudget=384*384,premultiplied=false) {
    const g=this.gl,t=g.createTexture();g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,t);
    if(source instanceof Uint8Array) g.texImage2D(g.TEXTURE_2D,0,g.RGBA,width,height,0,g.RGBA,g.UNSIGNED_BYTE,source);
    else {
      // Keep the source dimensions used by sprite anchors and UVs. Only the
      // GPU copy is smaller; indexed art and lookup tables stay exact.
      if(this.mobileArt && Number.isFinite(mobilePixelBudget) && source.width*source.height>mobilePixelBudget){
        const scale=Math.min(Math.sqrt(mobilePixelBudget/(source.width*source.height)),1536/Math.max(source.width,source.height));
        const canvas=this.uploadCanvas??=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(source.width*scale));canvas.height=Math.max(1,Math.round(source.height*scale));
        const ctx=canvas.getContext('2d');
        ctx.drawImage(source,0,0,canvas.width,canvas.height);
        source=canvas;
      }
      if(premultiplied)g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
      try { g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,source); }
      finally { if(premultiplied)g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false); }
    }
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
    return t;
  }
  setTextureDetail(texture,value=.35,mipmapped=false){
    const g=this.gl;this.textureDetails.set(texture,value);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,texture);
    if(mipmapped){
      g.generateMipmap(g.TEXTURE_2D);
      if(this.anisotropy===undefined)this.anisotropy=g.getExtension('EXT_texture_filter_anisotropic');
      if(this.anisotropy)g.texParameterf(g.TEXTURE_2D,this.anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,
        this.maxAnisotropy??=Math.min(4,g.getParameter(this.anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    }
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,mipmapped?g.LINEAR_MIPMAP_LINEAR:g.LINEAR);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
  }
  setCutoutTexture(texture){
    this.setTextureDetail(texture,2,true);
  }
  async load(name,indexed=false,version='0.64',detail2x=false,pedestrianCutout=false) {
    const url='/public/assets/'+name+'?v='+version;
    const img=await this.imageLoader.load(url);
    let pixelBudget;
    if(indexed||name.startsWith('pc/'))pixelBudget=Infinity;
    else if(pedestrianCutout==='edo')pixelBudget=name==='edo/profile-walkers.webp'?1280*1280:768*768;
    else if(name.startsWith('custom-bikes/')||name.startsWith('nyc-actions'))pixelBudget=768*768;
    const asset={texture:this.texture(img,1,1,pixelBudget,pedestrianCutout),width:img.width,height:img.height,indexed};
    if(pedestrianCutout)this.setTextureDetail(asset.texture,pedestrianCutout==='edo'?4:3,true);
    if(detail2x&&!indexed){
      try{
        const canvas=this.spriteDetailCanvas??=document.createElement('canvas');
        canvas.width=img.width;canvas.height=img.height;
        const context=canvas.getContext('2d',{willReadFrequently:true});
        context.drawImage(img,0,0);
        const pixels=context.getImageData(0,0,img.width,img.height).data;
        asset.hdTexture=this.texture(scaleSprite2x(pixels,img.width,img.height),img.width*2,img.height*2);
        this.setTextureDetail(asset.hdTexture,0);
      }catch{
        // A platform without a readable 2D canvas can still draw the native frame.
      }
    }
    return asset;
  }
  preparePlazaTextures(){
    this.squareReferenceLabels??=squareReferenceLabels(this);
    this.grateTexture??=grateTexture(this);
    this.posterTexture??=streetPoster(this);
  }
  setPalette(asset){this.palette=asset.texture;}
  setRiderRemaps(asset){this.riderRemaps=asset.texture;}
  flush() {
    if(this.vertexLength>this.batchStart){
      this.batches.push({start:this.batchStart/24,count:(this.vertexLength-this.batchStart)/24,textures:this.slots,depth:this.depthBatch});
      this.slots=[];
      this.batchStart=this.vertexLength;
    }
    if(this.collectingFrame||!this.batches.length)return;
    const g=this.gl;
    g.useProgram(this.program);
    g.uniform1f(this.daylightUniform,this.daylight??0);
    if(this.daylight)g.uniform1f(this.sunUniform,this.sunX);
    g.uniform1f(this.adClock,this.adSeconds??0);
    g.bindVertexArray(this.vertexArray);
    g.bindBuffer(g.ARRAY_BUFFER,this.vertexBuffer);
    g.activeTexture(g.TEXTURE10);g.bindTexture(g.TEXTURE_2D,this.rearTread);
    g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,this.palette);
    g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,this.riderRemaps);
    g.activeTexture(g.TEXTURE0);
    // Upload the ordered geometry once. Texture batches still draw in painter order.
    g.bufferData(g.ARRAY_BUFFER,this.vertexData.subarray(0,this.vertexLength),g.STREAM_DRAW);
    const bound=[];let depthEnabled=false,writeDepth=true;g.depthFunc(g.LEQUAL);
    for(const batch of this.batches){
      if(depthEnabled!==Boolean(batch.depth)){depthEnabled=Boolean(batch.depth);if(depthEnabled)g.enable(g.DEPTH_TEST);else g.disable(g.DEPTH_TEST);}
      const write=batch.depth!==readOnlyDepth;
      if(write!==writeDepth){g.depthMask(write);writeDepth=write;}
      for(let slot=0;slot<batch.textures.length;slot++){
        const texture=batch.textures[slot];
        if(bound[slot]===texture)continue;
        g.activeTexture(g.TEXTURE0+(slot===0?0:slot+2));g.bindTexture(g.TEXTURE_2D,texture);bound[slot]=texture;
      }
      g.drawArrays(g.TRIANGLES,batch.start,batch.count);
    }
    g.activeTexture(g.TEXTURE0);
    if(depthEnabled)g.disable(g.DEPTH_TEST);
    if(!writeDepth)g.depthMask(true);
    this.drawCalls+=this.batches.length;
    this.batches.length=0;this.vertexLength=0;this.batchStart=0;
  }
  quad(points,color=[1,1,1,1],texture=this.white,indexed=false,scheme=0,uvs=unitUV,eyeDepths=null,motion=0,testDepth=Boolean(eyeDepths),rearTyre=null) {
    if(this.depthBatch!==testDepth){this.flush();this.depthBatch=testDepth;}
    let slot=-1;
    if(texture!==this.white){
      slot=this.slots.indexOf(texture);
      if(slot<0){
        if(this.slots.length===8)this.flush();
        slot=this.slots.length;this.slots.push(texture);
      }
    }
    // Negative rows select an animated billboard or a catalog facade layout.
    const paletteRow=indexed?(scheme??0)+1:-motion;
    const terrainTriangle=Boolean(eyeDepths&&(!testDepth||texture===this.streetLight?.texture||texture===this.bridgeGroundTexture||this.perspectiveTextures?.has(texture)));
    const textureDetail=this.textureDetails.get(texture)??0;
    const detail=eyeDepths&&(texture===this.riverTexture||texture===this.lakeTexture)?-2:
      terrainTriangle?-1:indexed||(this.displayQuality==='original'&&textureDetail<3)?0:textureDetail;
    // 0x450720/0x450080 construct one bilinear CCB map for the complete
    // quad. Affine UVs on two independent triangles produced the visible
    // diagonal road patches. Both triangles now invert the same quad map.
    if(texture===this.white)uvs=solidUV;
    const corners=this.clipCorners,map=this.quadMap;
    for(let i=0;i<4;i++){
      corners[i][0]=points[i][0]/this.w*2-1;
      corners[i][1]=1-points[i][1]/this.h*2;
    }
    const [a,b,c,d]=corners;
    for(let axis=0;axis<2;axis++){
      map[axis]=a[axis];
      map[2+axis]=b[axis]-a[axis];
      map[4+axis]=d[axis]-a[axis];
      map[6+axis]=a[axis]-b[axis]+c[axis]-d[axis];
      map[8+axis]=uvs[0][axis];
    }
    map[10]=uvs[1][0]-uvs[0][0];map[11]=uvs[3][1]-uvs[0][1];
    if(rearTyre)map.set(rearTyre,0);
    if(this.vertexLength+144>this.vertexData.length){
      const grown=new Float32Array(this.vertexData.length*2);grown.set(this.vertexData);this.vertexData=grown;
    }
    const data=this.vertexData, depthTest=Boolean(eyeDepths);
    for(const i of triangleCorners){
      const offset=this.vertexLength,corner=corners[i],uv=uvs[i];
      data[offset]=corner[0];data[offset+1]=corner[1];data[offset+2]=uv[0];data[offset+3]=uv[1];
      data[offset+4]=color[0];data[offset+5]=color[1];data[offset+6]=color[2];data[offset+7]=color[3];
      data.set(map,offset+8);
      data[offset+20]=slot;data[offset+21]=paletteRow;data[offset+22]=detail;
      data[offset+23]=depthTest?1-32/Math.max(18,(typeof eyeDepths==='number'?eyeDepths:eyeDepths[i])-(this.depthOrigin??0)):0;
      this.vertexLength+=24;
    }
  }
  rect(x,y,w,h,c){this.quad([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],c);}
  sprite(img,x,y,w,h,lean=0,scheme=0,mirror=false){this.quad([[x+lean,y],[x+w+lean,y],[x+w,y+h],[x,y+h]],[1,1,1,1],img.texture,img.indexed||false,scheme,mirror?[[1,0],[0,0],[0,1],[1,1]]:undefined);}
  draw(track,state,assets) {
    const g=this.gl,canvas=this.canvas;
    const raster=this.getRaster?.()??browserRaceRaster(this.raceResolution,this.displayQuality,
      canvas.clientWidth,canvas.clientHeight,devicePixelRatio||1,this.squareView?1:this.renderScale);
    const {width,height,bufferWidth=width,bufferHeight=height,left=0,bottom=0}=raster;
    if(canvas.width!==bufferWidth||canvas.height!==bufferHeight){canvas.width=bufferWidth;canvas.height=bufferHeight;}
    this.daylight=assets.daySky&&!this.squareView?(track.edo?1:track.custom?.loop?-1:0):0;
    this.riverTexture=this.daylight&&(track.edo?assets.edoArt['river-current']?.texture:assets.nycBridgeMaterials?.water?.texture);
    this.lakeTexture=this.daylight&&track.edo&&assets.edoArt['lake-ripples']?.texture;
    this.depthOrigin=0;
    this.bridgeGroundTexture=assets.nycBridgeMaterials?.['city-ground']?.texture;
    this.adSeconds=(state.tick??0)/60;
    this.w=width;this.h=height;this.drawCalls=0;g.viewport(left,bottom,width,height);
    const w=width,h=height;
    // Passive DOM diagnostics identify a reported paused frame without
    // evaluating game code, moving the player or exposing a debug overlay.
    if(canvas.dataset)Object.assign(canvas.dataset,{pcProgress:String(state.rawProgress),
      pcLateral:String(state.rawLateral),pcCourse:track.id,pcRoute:track.variant?.choices??''});
    const customStatus=typeof document==='undefined'?null:document.getElementById('manhattan-status');if(customStatus)customStatus.hidden=!(track.custom||track.edo);
    if(track.custom&&this.squareView){
      if(bridgeViewName(this.squareView))drawBridgeReference(this,track.custom,assets,state,this.squareView);
      else drawSquareReference(this,track.custom,assets,state,this.squareView);
      return;
    }
    if(canvas.dataset){
      canvas.dataset.worldProjection='PCScene';
      delete canvas.dataset.squareReferenceMode;
      delete canvas.dataset.geographicLandmarks;
    }
    const scene=this.scene.build(track,state,w,h),points=scene.nodes;
    this.depthOrigin=scene.streetView?scene.streetView.depthOrigin*scene.streetView.blend:scene.depthOrigin;
    // 0x443af0 interleaves 0x443cd0 road/city rows with 0x443b40 actors.
    // Keeping every actor in a final overlay lets traffic show through
    // nearer facades. Preserve order inside each source row, then merge.
    const worldCommands=[],groundCommands=[],underDeckCommands=[],edoActorQuads=[];
    let worldDepth=Infinity,worldOrder=0,flatGround=false,underDeck=false;
    const outsideView=p=>p.every(v=>v[0]<0)||p.every(v=>v[0]>w)||p.every(v=>v[1]<0)||p.every(v=>v[1]>h);
    const drawQuad=(...args)=>{
      if(outsideView(args[0]))return;
      (underDeck?underDeckCommands:flatGround?groundCommands:worldCommands).push({depth:worldDepth,order:worldOrder,args});
    };
    // Edo actors are already sorted by their true anchors, farthest first.
    // Test the finished street depth without letting a tyre's ground bias
    // put its whole sprite in front of a nearer actor.
    const drawActorQuad=(...args)=>{
      if(!track.edo){drawQuad(...args);return;}
      if(outsideView(args[0]))return;
      args[8]=readOnlyDepth;
      edoActorQuads.push(args);
    };
    const opacity=(color,alpha)=>alpha===1?color:[color[0],color[1],color[2],color[3]*alpha];
    const sprite=(img,x,y,sw,sh,lean=0,scheme=0,mirror=false)=>drawQuad(
      [[x+lean,y],[x+sw+lean,y],[x+sw,y+sh],[x,y+sh]],[1,1,1,1],img.texture,
      img.indexed||false,scheme,mirror?[[1,0],[0,0],[0,1],[1,1]]:undefined);
    this.lastScene=scene;
    g.clearColor(.35,.36,.40,1);g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    const sunlight=this.daylight?streetLightMap(this,track,assets,scene):null;
    const skyUV=sunlight?citySkyUV(track,scene):undefined;
    if(skyUV)this.sunX=2*((track.edo ? .414 : .594)-skyUV[0][0])/(skyUV[1][0]-skyUV[0][0])-1;
    const sky=texture=>drawQuad([[0,0],[w,0],[w,h],[0,h]],[1,1,1,1],
      sunlight?assets.daySky.texture:texture,false,0,skyUV);
    const horizonScale=h/480,backdropWidth=assets.mountain.width*horizonScale;
    const eastRiver=track.custom&&viewableBridge(track.custom,scene.cameraProgress/256);
    const riverWeight=riverSceneWeight(eastRiver,scene.cameraProgress/256);
    const bridgeDepth=Boolean(eastRiver);
    if(track.custom){
      const top=-40*horizonScale,bottom=top+assets.mountain.height*horizonScale+(scene.skylineLift??0)*scene.sy;
      const left=(w-backdropWidth)/2,right=left+backdropWidth;
      const parkView=track.custom.parkApproach&&state.rawProgress/256<track.custom.parkApproach.legs.at(-1).start;
      const skyBottom=parkView ? .72 : 1;
      if(eastRiver||track.custom.loop){
        sky(sunlight?null:bridgeSky(this));
        underDeck=true;
        let farCity=4e7;
        if(riverWeight<1){
          const names=drawMidtownLandmark(scene,track.custom,w,h,(points,color,material,uv)=>{
            worldDepth=farCity--;
            drawQuad(points.map(p=>[p.x,p.y]),opacity(color,1-riverWeight),assets.nycBridgeMaterials?.[material]?.texture,false,0,uv,points.map(p=>p.depth),0,false);
          });
          if(canvas.dataset)canvas.dataset.geographicLandmarks=[...names].join(',');
        }
        if(eastRiver){
          const names=drawRaceBridgeCity(this,scene,track.custom,eastRiver,(points,color,material,uv)=>{
            worldDepth=farCity--;
            drawQuad(points.map(p=>[p.x,p.y]),opacity(color,riverWeight),assets.nycBridgeMaterials?.[material]?.texture,false,0,uv,points.map(p=>p.depth));
          });
          if(canvas.dataset)canvas.dataset.bridgeRaceLandmarks=[...names].join(',');
        }else if(canvas.dataset)delete canvas.dataset.bridgeRaceLandmarks;
        worldDepth=Infinity;underDeck=false;
      }else{
        if(canvas.dataset)delete canvas.dataset.bridgeRaceLandmarks;
        drawQuad([[left,top],[right,top],[right,bottom],[left,bottom]],
          [1,1,1,1],assets.mountain.texture,false,0,[[0,0],[1,0],[1,skyBottom],[0,skyBottom]]);
      }
    }else if(track.edo){
      sky(assets.edoArt.sky.texture);
      const station=scene.cameraProgress/256;
      const reveal=fujiReveal(station);
      if(reveal<1){
        const roofs=assets.edoArt['urban-roofs'],headings=track.variant.skylineHeadings;
        const index=Math.max(0,Math.min(headings.length-2,Math.floor(station)));
        const heading=headings[index]+(headings[index+1]-headings[index])*(station-index);
        // Distant rooftops rotate with the street heading. Their base is
        // below the vanishing point so the nearer road hides it on hills.
        const width=148*scene.sx,height=width*roofs.height/roofs.width;
        const base=(100+scene.skylineLift)*scene.sy;
        const pan=w/2-heading*256*scene.sx;
        flatGround=true;
        for(let i=Math.floor(-pan/width);pan+i*width<w;i++){
          const x=pan+i*width;
          drawQuad([[x,base-height],[x+width,base-height],[x+width,base],[x,base]],[1,1,1,(1-reveal)*.83],roofs.texture,false,0,
            i%2?[[1,0],[0,0],[0,1],[1,1]]:undefined);
        }
        flatGround=false;
      }
      let fuji;
      if(reveal){
        flatGround=true;
        // Equal depth uses per-vertex UVs along the sloping ridge without
        // writing to the road depth buffer or applying street fog to the sky.
        fuji=drawFuji(station,skyUV,w,h,(points,tint,uv)=>{
          drawQuad(points,tint,assets.edoArt.fuji.texture,false,0,uv,this.depthOrigin+32,0,false);
        });
        flatGround=false;
      }
      drawEdoStreet(scene,track.variant,assets.edoArt,(pts,tint,texture,uv,layer)=>{
        // Composite the opaque pavement first so filtered guardrails and
        // leaves at the kerb blend against the sidewalk at their feet.
        flatGround=layer===-3||assets.edoArt.groundTextures.has(texture);
        worldDepth=Math.min(...pts.map(p=>p.depth))+layer*-2;
        worldOrder=layer;
        const corners=pts.map(p=>[p.x,p.y]);
        drawQuad(corners,tint,texture,false,0,uv??undefined,pts.map(p=>p.depth));
        if(fuji&&this.lakeTexture&&texture===this.lakeTexture&&!outsideView(corners)){
          const reflection=lakeReflection(fuji,corners,(90+scene.skylineLift)*scene.sy,state.motionTick??state.tick??0);
          drawQuad(corners,[.86,.95,1,.51],assets.edoArt.fuji.texture,false,0,reflection,this.depthOrigin+32,0,false);
        }
      },state.motionTick??state.tick??0);
      flatGround=false;worldDepth=Infinity;worldOrder=0;
    }else sprite(assets.mountain,(w-backdropWidth)/2,0,backdropWidth,assets.mountain.height*horizonScale);
    if(riverWeight<1&&(track.custom?.loop||track.custom?.parkApproach&&state.rawProgress/256<track.custom.parkApproach.route.length)){
      const horizonY=(90+scene.skylineLift)*scene.sy-1;
      flatGround=true;
      drawQuad([[0,horizonY],[w,horizonY],[w,h],[0,h]],[.35,.39,.37,1-riverWeight]);
      flatGround=false;
    }
    const white=[1,1,1,1];
    const roadLight=!sunlight?white:track.edo?[1.32,1.21,1.08,1]:[1.21,1.23,1.21,1];
    const {streetView}=scene,returnStreets=track.custom?.returnStreets;
    const streetBlend=streetView?.blend??0;
    const nativeTerrain=track.custom?.loop&&!bridgeDepth&&!streetBlend;
    const crestInView=points.some((node,i)=>i>0&&node.y>points[i-1].y);
    const hillVisible=nativeTerrain&&(crestInView||
      track.custom.loop.hillRanges?.some(([first,last])=>
        points[0].index<=last&&points[0].index+scene.architectureRange>=first));
    let crest=h;
    const nearCrests=hillVisible||track.edo&&crestInView?points.map(node=>(crest=Math.min(crest,node.y))):null;
    if(streetBlend){
      const surfaces={
        block:{color:[.83,.82,.78,1],texture:assets.nycBridgeMaterials?.concrete?.texture},
        street:{color:[.66,.65,.68,1],texture:assets.nycBridgeMaterials?.asphalt?.texture},
        walk:{color:[.57,.56,.53,1],texture:assets.manhattanPlazaPaving?.texture},
        island:{color:[.70,.69,.65,1],texture:assets.nycBridgeMaterials?.stone?.texture},
        lawn:{color:[.37,.51,.33,1],texture:assets.nycBridgeMaterials?.['shore-grass']?.texture},
      };
      flatGround=true;
      worldDepth=1e6;worldOrder=-3;
      const horizon=streetView.project([0,0,1e8]).y;
      drawQuad([[0,horizon],[w,horizon],[w,h],[0,h]],opacity([.38,.40,.39,1],streetBlend));
      drawReturnStreetGround(returnStreets,streetView,(points,skin)=>{
        const {texture,color}=surfaces[skin];
        worldOrder={block:-2,lawn:-1,walk:0,street:1,island:2}[skin];
        drawQuad(points.map(p=>[p.x,p.y]),opacity(color,streetBlend),texture,false,0,points.map(p=>p.uv),points.map(p=>p.eyeDepth),0,false);
      });
      flatGround=false;
    }
    // Road/shoulder450720, rim450580 and facade450080 all enter the
    // same40ffc0 CCB corner conversion. Quantizing only facades separates
    // their foot edges from the unconverted pavement at fractional nodes.
    const drawSurface=(corners,color=white,texture,indexed=false,scheme=0,uvs,nativeFlips,depths)=>{
      //450580/450720 infer CCB direction bits before40ffc0. Facades
      // retain450080's existing bits;40dac0 explicitly overrides both.
      const flipU=nativeFlips?.u??(corners[1][0]<corners[0][0]||corners[2][0]<corners[3][0]);
      const flipV=nativeFlips?.v??(corners[3][1]<corners[0][1]||corners[2][1]<corners[1][1]);
      const base=uvs??[[0,0],[1,0],[1,1],[0,1]];
      const uv=base.map(([u,v])=>[flipU?base[0][0]+base[1][0]-u:u,flipV?base[0][1]+base[3][1]-v:v]);
      if(texture==null||texture===this.white){
        const raster=track.custom?corners:sourceWorldRasterQuad(corners,scene.sx,scene.sy);
        if(raster)drawQuad(raster,color,texture,indexed,scheme,uv);
        return;
      }
      const mipSet=this.worldTextureMips?.get(texture);
      const mip=mipSet?sourceViewportMaterialMip(corners,scene.sx,scene.sy,mipSet.metadata,
        {hiRes:this.raceResolution?.hiRes??true}):undefined;
      if(mipSet&&!mip)return;
      if(mipSet)texture=mipSet.levels[mip.level].texture;
      // Authored city junctions meet these lane tiles along the same world
      // edge. Snapping just the lane to the original PC pixel grid opens a
      // horizontal slit between the two surfaces at some camera distances.
      const raster=track.custom||track.edo?{corners,uvs:uv}:sourceTextureRasterQuad(corners,scene.sx,scene.sy,
        {flags:this.worldTextureFlags?.get(texture)??0,uvs:uv});
      if(raster)drawQuad(raster.corners,color,texture,indexed,scheme,
        mip?sourceMaterialMipUvs(raster.uvs,mip):raster.uvs,depths,0,false);
    };
    const drawFacade=(corners,texture,uvs,tint=white,eyeDepths=null,motion=0)=>{
      if(uvs){
        // Authored wall atlases bind each UV to a particular world corner.
        // Keep that binding at display precision in Manhattan. The original
        // CCB normalizer reassigns a rectangle AFTER swapping its corners;
        // applying it here rotates/mirrors readable modern screen artwork.
        const raster=track.custom?corners:sourceWorldRasterQuad(corners,scene.sx,scene.sy);
        if(raster)drawQuad(raster,tint,texture,false,0,uvs,eyeDepths,motion);
        return;
      }
      // Native 0x418760 skips a scanline when the two X edges coincide.
      // Don't submit a facade that collapses on the native lattice.
      if(track.custom||sourceWorldRasterQuad(corners,scene.sx,scene.sy))
        drawSurface(corners,white,texture,false,0,uvs,{u:false,v:false});
    };
    const facadeSprite=(image,x,y,sw,sh)=>drawFacade([[x,y],[x+sw,y],[x+sw,y+sh],[x,y+sh]],image.texture);
    const sourceMaterial=(node,side,materials,keys,variant)=>{
      const key=keys?.[side];
      if(key==null||key===255)return null;
      const families=node.families??track.families[Math.max(0,Math.min(track.sampleCount-1,node.index))];
      const family=families?.[key>>>6];
      return materials?.get(family+':'+(key&63)+':'+variant);
    };
    const strip=(farInner,farOuter,nearOuter,nearInner,material,tint=white)=>{
      if(!material)return;
      drawSurface([[farInner.x,farInner.y],[farOuter.x,farOuter.y],
        [nearOuter.x,nearOuter.y],[nearInner.x,nearInner.y]],tint,material.texture);
    };
    const branchRank=node=>{
      const row=scene.roadRows?.[node.viewIndex];
      if(row?.length!==2)return 0;
      const secondaryFirst=(row[0].outerRight.x+row[1].outerLeft.x)/2>w/2;
      return secondaryFirst?1-node.branch:node.branch;
    };
    const facadeSource=(node,side)=>{
      if(node?.sample.roadKind!==0)return null;
      const key=node.sample.facadeKeys[side];
      if(key===255)return null;
      const family=(node.families??track.families[Math.max(0,Math.min(track.sampleCount-1,node.index))])?.[key>>>6];
      return assets.facades.get(family)?.get(key&63)??null;
    };
    const facade=(node,side)=>{
      const source=facadeSource(node,side);
      return cityFacadeHeight(source,node.sample.facadeKeys[side])>0?source:null;
    };
    const landmarks=track.custom?.nativeLandmarkZones;
    const landmarkStreet=index=>landmarks?.some(([lo,hi])=>index>=lo&&index<=hi);
    const drawCityGround=(a,b,side,previous)=>{
      if(streetBlend===1||nycBridgeAt(track.custom,a.index))return;
      const source=facadeSource(a,side),facadeHeight=cityFacadeHeight(source,a.sample.facadeKeys[side]);
      const emptyFacade=facadeHeight===0;
      for(const quad of cityGroundQuads(a,b,side,{sx:scene.sx,sy:scene.sy,width:w,height:h,previous,emptyFacade,facadeHeight,facadeTransparent:source?.firstIndexZero===true})){
        if(quad.colorIndex!==undefined){
          if(parcels&&!streetBlend&&(quad.kind==='facade-gap-underfill'||quad.kind==='facade-backing'))continue;
          if(!landmarkStreet(a.index)||(a.sample.roadFlags&32))drawSurface(quad.corners,opacity(CITY_GROUND_COLORS[quad.colorIndex],1-streetBlend));
          continue;
        }
        const material=quad.celId!==undefined?assets.roads.get(quad.celId):
          sourceMaterial(a,side,assets.shoulders,a.sample.sideKeys,quad.sideVariant);
        // Unresolved MSRR residency boundaries retain the existing unknown
        // material gap; they must not abort a race or borrow City artwork.
        if(!material){
          if(quad.celId!==undefined)throw new Error('缺少 PC 路口材质 CEL '+quad.celId);
          continue;
        }
        drawSurface(quad.corners,opacity(white,1-streetBlend),material.texture);
      }
    };
    const parcels=track.custom?.nativeDisplay.sourceBuildingIds;
    const parcelId=(index,side)=>parcels?.[index*2+side]??0;
    const blockPavement=(a,b,side)=>{
      const key=side?'outerRight':'outerLeft',heightKey=side?'sideHeightRight':'sideHeightLeft';
      const sign=side?1:-1,extent=7500,crossing=Boolean(a.sample.roadFlags&32);
      const cornersAt=(node,height)=>[0,extent].map(offset=>scene.project(
        node.worldX+node.sample[key]+sign*offset,node.worldY+height,node.depth));
      const near=cornersAt(a,crossing?0:a.sample[heightKey]),far=cornersAt(b,crossing?0:b.sample[heightKey]);
      const quad=(a,b,color,texture,uvs)=>drawQuad([a[0],a[1],b[1],b[0]].map(p=>[p.x,p.y]),color,texture,false,0,uvs);
      quad(far,near,crossing?[.31,.30,.33,1]:[.70,.70,.69,1],crossing?this.white:granite.texture,
        [[0,0],[extent/256,0],[extent/256,1],[0,1]]);
      if(!crossing){
        // Close the ends of the raised block at street level on both sides of a junction.
        if(track.samples[a.index-1]?.roadFlags&32)quad(near,cornersAt(a,0),[.33,.33,.32,1]);
        if(b.sample.roadFlags&32)quad(far,cornersAt(b,0),[.33,.33,.32,1]);
      }
    };
    const parcelWalls=(a,b,side,wall,id)=>{
      const sign=side?1:-1,key=side?'outerRight':'outerLeft',heightKey=side?'sideHeightRight':'sideHeightLeft';
      const closedAt=index=>{
        const sample=track.samples[index],key=sample?.facadeKeys[side];
        return parcelId(index,side)!==id||!sample||sample.roadKind!==0||Boolean(sample.roadFlags&32)||key>=96;
      };
      const starts=closedAt(a.index-1)||Boolean(a.sample.roadFlags&16);
      const ends=closedAt(b.index)||Boolean(a.sample.roadFlags&8);
      const corner=Math.max(0,Math.min(1,cityFacadeBoundaryPart(a.sample,side)/256));
      const start=(a.sample.roadFlags&16)?corner:(starts ? .30 : 0);
      const end=(a.sample.roadFlags&8)?corner:(ends ? .70 : 1);
      if(end<=start)return;
      const setback=28+((Math.imul(id,2654435761)>>>0)%168);
      const column=(t,out)=>{
        const x0=a.worldX+a.sample[key],x1=b.worldX+b.sample[key];
        const y0=a.worldY+a.sample[heightKey],y1=b.worldY+b.sample[heightKey];
        const x=x0+(x1-x0)*t+sign*(setback+out),y=y0+(y1-y0)*t,depth=a.depth+(b.depth-a.depth)*t;
        return [scene.project(x,y+wall.sourceHeight,depth),scene.project(x,y,depth)].map(p=>[p.x,p.y,p.eyeDepth??depth]);
      };
      const face=(left,right,tint)=>{
        const corners=[left[0],right[0],right[1],left[1]];
        drawFacade(corners,wall.texture,unitUV,tint,corners.map(p=>p[2]));
      };
      face(column(start,0),column(end,0),white);
      const endWall=t=>{
        let edge=column(t,0);
        for(let out=256;out<=1024;out+=256){
          const other=column(t,out);
          face(edge,other,[.72,.74,.76,1]);edge=other;
        }
      };
      if(starts)endWall(start);
      if(ends)endWall(end);
    };
    const plaza=track.custom?.timesSquarePaving,granite=assets.manhattanPlazaPaving;
    const plazaPavement=(a,b)=>Boolean(plaza&&granite&&a.index>=plaza.first&&a.index<plaza.last&&b.index<=plaza.last);
    if(track.custom) {
      const {farStreetRows}=scene,detail=assets.roads.get(6);
      flatGround=true;
      for(const {near,far,lanes,median} of farStreetRows){
        if(nycBridgeAt(track.custom,near.index))continue;
        worldDepth=near.depth;worldOrder=-10;
        const paint=(left,right,farLeft,farRight,height,color,texture,uv)=>{
          const corners=[far.point(farLeft,height),far.point(farRight,height),near.point(right,height),near.point(left,height)];
          // Subpixel far-field bands share their exact projected edges.
          drawQuad(corners.map(p=>[p.x,p.y]),color,texture,false,0,uv);
        };
        if(riverWeight<1&&streetBlend<1)paint(lanes[0][0]-7500,lanes.at(-1)[1]+7500,lanes[0][2]-7500,lanes.at(-1)[3]+7500,
          16,[.34,.35,.38,(1-streetBlend)*(1-riverWeight)]);
        const parkEnd=track.custom.parkApproach?.legs[1].end;
        if(parkEnd&&near.index<parkEnd-5)
          paint(-12000,-910,-12000,-910,19,[.24,.38,.22,1]);
        for(const [left,right,farLeft,farRight,isBroadway] of lanes){
          const paving=isBroadway&&plazaPavement(near,far);
          paint(left,right,farLeft,farRight,0,white,paving?granite.texture:detail?.texture);
          if(!paving&&near.index%4<2){
            const x=(left+right)/2,xFar=(farLeft+farRight)/2;
            paint(x-4,x+4,xFar-4,xFar+4,0,[.66,.63,.53,1]);
          }
        }
        if(median&&plazaPavement(near,far))
          paint(...median,18,white,granite.texture);
      }
    }
    // Source nodes carry the actual inner/outer bounds. All road, facade and
    // actor positions now use 0x443940's same fixed-point perspective table.
    for(let n=points.length-2;n>=0;n--)for(const section of scene.roadSections?.[n]??
      [{a:points[n],b:points[n+1],previous:points[n-1],following:points[n+2]}]){
      const {a,b,previous,following}=section;worldDepth=a.depth;
      flatGround=Boolean(track.custom);
      if(section.terrainBridge){
        const [primary,secondary]=section.terrainBridge;
        const bridge=sourceDualTerrainBridge(primary,secondary,{sx:scene.sx,sy:scene.sy,width:w});
        const material=sourceMaterial(primary,1,assets.edgeMaterials,primary.sample.facadeKeys,2);
        if(bridge&&material)drawSurface(bridge.corners,white,material.texture);
        continue;
      }
      if(section.medianCap){
        if(track.custom?.timesSquareFork)continue;
        //40c150 closes the newly separated City's inward facade across
        // the two headers at this same depth before the side faces.
        const [left,right]=section.medianCap,wall=facade(left,1);
        if(wall?.sourceHeight){
          const top=left.outerRight.y-wall.sourceHeight*left.scale*scene.sy;
          drawFacade([[left.outerRight.x,top],[right.outerLeft.x,top],
            [right.outerLeft.x,right.outerLeft.y],[left.outerRight.x,left.outerRight.y]],wall.texture);
        }
        continue;
      }
      if(section.median){
        // NYC already fills the actual surveyed island below. Both private
        // headers can point at the same full-width road after the merge.
        // The stock median cap would span that entire lane in this last row.
        if(track.custom?.timesSquareFork)continue;
        //43be80 ->43bb30/40c150/41d500 draws the source strip between
        // the two headers, not a building/terrain extended over the fork.
        const [left,right]=section.median,farLeft=left.next,farRight=right.next;
        const count=left.header.splitCount+(left.header.transition===6?1:0);
        if(left.sample.roadKind===0&&count<=2){
          const material=sourceMaterial(left,1,assets.shoulders,left.sample.sideKeys,2);
          strip(farLeft.outerRight,farRight.outerLeft,right.outerLeft,left.outerRight,material);
        }else if(farLeft.y<h&&left.y!==farLeft.y){
          const emit=(fl,fr,nr,nl,index)=>drawSurface([[fl,farLeft.y],[fr,farRight.y],[nr,right.y],[nl,left.y]],
            index===0xf7?[47/255,47/255,71/255,1]:[229/255,225/255,217/255,1]);
          const fl=farLeft.innerRight-6*farLeft.scale*scene.sx,fr=farRight.innerLeft+6*farRight.scale*scene.sx;
          const nl=left.innerRight-6*left.scale*scene.sx,nr=right.innerLeft+6*right.scale*scene.sx;
          if((farLeft.header?.gap??0)>24){
            const fs=12*farLeft.scale*scene.sx,ns=12*left.scale*scene.sx;
            emit(fl+fs,fr-fs,nr-ns,nl+ns,0xf7);
            emit(fl,fl+fs,nl+ns,nl,0xe5);emit(fr-fs,fr,nr,nr-ns,0xe5);
          }else emit(fl,fr,nr,nl,0xe5);
        }
        continue;
      }
      // Main-road back-facing rows do not cull the independent city facade,
      // shoulder and junction commands (0x43bef0). A crest can hide asphalt
      // while the source building and raised shoulder remain visible.
      const roadVisible=a.roadVisible;
      const roadBridge=nycBridgeAt(track.custom,a.index);
      // A raised shoulder may hide a native texture row. The deck itself
      // stays opaque across its whole cross-section all the way to the crest.
      const approachRoad=!roadBridge||Math.min(a.index-roadBridge.firstSample,roadBridge.lastSample-a.index)<=9;
      if(track.custom&&approachRoad&&section.renderRoad!==false){
        if(granite&&!streetBlend&&!roadBridge&&!a.dual){
          // Continue the street bed under the raised pavement. On the outside of
          // a bend the projection can expose its underside between two curb tiles.
          worldOrder=-4;
          const bed=(node,offset)=>scene.project(node.worldX+offset,node.worldY,node.depth);
          const base=[bed(b,b.sample.outerLeft-7500),bed(b,b.sample.outerRight+7500),
            bed(a,a.sample.outerRight+7500),bed(a,a.sample.outerLeft-7500)];
          drawQuad(base.map(p=>[p.x,p.y]),[.35,.34,.35,1]);
          worldOrder=-3;
          for(const side of section.sides??[0,1]){
            if(!track.custom.nativeDisplay.parkBands?.[a.index*2+side]?.length)blockPavement(a,b,side);
          }
        }
        worldOrder=-2;
        const roadCorner=(node,side)=>{
          const key=side?'innerRight':'innerLeft';
          const point=streetView&&scene.project(node.worldX+node.sample[key],node.worldY,node.depth);
          return point?[point.x,point.y]:[node[key],node.y];
        };
        drawQuad([roadCorner(b,0),roadCorner(b,1),roadCorner(a,1),roadCorner(a,0)],[.30,.29,.34,1]);
        worldOrder=0;
      }
      const onBroadwayPlaza=plazaPavement(a,b)&&!(a.dual&&a.branch===1)
        &&!(a.sample.roadFlags&32)&&!track.custom.timesSquareCrosswalks.includes(a.index);
      if(track.edo&&a.index>=shibuya.first&&a.index<shibuya.last)continue;
      const edoCross=track.edo&&[790,1110,1897].find(s=>a.index>=s-3&&a.index<s+3);
      if(edoCross&&roadVisible){
        const v=(a.index-edoCross+3)/6;
        drawSurface([[b.innerLeft,b.y],[b.innerRight,b.y],[a.innerRight,a.y],[a.innerLeft,a.y]],
          roadLight,assets.edoArt['crosswalk-'+(edoRoadSection(edoCross).openLanes*2)].texture,false,0,
          [[0,v+1/6],[1,v+1/6],[1,v],[0,v]],{u:false,v:false});
      }else if(approachRoad&&section.renderRoad!==false&&roadVisible)for(const lane of
        track.edo?edoLaneSegments(a.index,a.sample.sourceFlags36&0x20):roadLaneSegments(a.sample,b.sample)){
        const roadMaterial=onBroadwayPlaza?granite:assets.roads.get(lane.celId);
        const phases=track.edo&&roadMaterial?.phases;
        const material=phases?.[Math.abs(Math.imul(a.index,1597334677)^Math.imul(lane.currentLeft,3812015801))%phases.length]??roadMaterial;
        if(!material)throw new Error('缺少 PC 车道材质 CEL '+lane.celId);
        const nearLeft=scene.project(a.worldX+lane.currentLeft,a.worldY,a.depth);
        const nearRight=scene.project(a.worldX+lane.currentRight,a.worldY,a.depth);
        const farLeft=scene.project(b.worldX+lane.previousLeft,b.worldY,b.depth);
        const farRight=scene.project(b.worldX+lane.previousRight,b.worldY,b.depth);
        const reversed=Boolean(a.sample.roadFlags&0x10);
        let farLeftX=farLeft.x-lane.expandLeftPixels*scene.sx;
        let farRightX=farRight.x+lane.expandRightPixels*scene.sx;
        if(a.sample.roadKind===0&&(a.sample.roadFlags&0x18)){
          // The curb tracks the next node's fractional road edge. If a
          // junction fans out by more than the lane's four-pixel overdraw,
          // close the uncovered wedge with that same outer lane texture.
          if(lane.expandLeftPixels)farLeftX=Math.min(farLeftX,b.innerLeft);
          if(lane.expandRightPixels)farRightX=Math.max(farRightX,b.innerRight);
        }
        if(onBroadwayPlaza){
          const corners=[[farLeftX,farLeft.y],[farRightX,farRight.y],[nearRight.x+lane.expandRightPixels*scene.sx,nearRight.y],[nearLeft.x-lane.expandLeftPixels*scene.sx,nearLeft.y]];
          drawQuad(corners,white,material.texture,false,0,[[lane.previousLeft/256,1],[lane.previousRight/256,1],[lane.currentRight/256,0],[lane.currentLeft/256,0]]);
          continue;
        }
        drawSurface([[farLeftX,farLeft.y],
          [farRightX,farRight.y],
          [nearRight.x+lane.expandRightPixels*scene.sx,nearRight.y],
          [nearLeft.x-lane.expandLeftPixels*scene.sx,nearLeft.y]],roadLight,material.texture,false,0,
          reversed?[[0,1],[1,1],[1,0],[0,0]]:undefined,undefined,
          track.edo?[b.depth,b.depth,a.depth,a.depth]:undefined);
      }
      for(const side of section.sides??[0,1]){
        if(track.edo||nycBridgeAt(track.custom,a.index))continue;
        if(a.sample.roadKind===0&&(a.sample.roadFlags&32)){
          if(!section.shouldersOnly)drawCityGround(a,b,side,previous);continue;
        }
        const top=onBroadwayPlaza?granite:sourceMaterial(a,side,assets.shoulders,a.sample.sideKeys,0);
        const rim=sourceMaterial(a,side,assets.shoulders,a.sample.sideKeys,1);
        let nearInner=side?a.shoulderRight:a.shoulderLeft,farInner=side?b.shoulderRight:b.shoulderLeft;
        const key=side?'innerRight':'innerLeft',sideHeight=side?'sideHeightRight':'sideHeightLeft';
        const roadEdge=node=>scene.project(node.worldX+node.sample[key],node.worldY,node.depth);
        let nearEdge=roadEdge(a),farEdge=roadEdge(b);
        if(assets.parkingRows?.get(a.index)===side){
          // Recess the bay into the sidewalk. Wheels and bay floor both use road height.
          const bayPoint=(node,y)=>scene.project(node.worldX+node.sample[key]+(side?170:-170),node.worldY+y,node.depth);
          const nearKerb=bayPoint(a,0),farKerb=bayPoint(b,0);
          const asphalt=assets.nycBridgeMaterials.asphalt;
          strip(farEdge,farKerb,nearKerb,nearEdge,asphalt,[.55,.54,.57,1]);
          nearInner=bayPoint(a,a.sample[sideHeight]);farInner=bayPoint(b,b.sample[sideHeight]);
          for(const [node,edge,kerb,raised,neighbor] of [[a,nearEdge,nearKerb,nearInner,a.index-1],[b,farEdge,farKerb,farInner,b.index]]){
            if(assets.parkingRows.get(neighbor)!==side)strip(edge,kerb,raised,side?node.shoulderRight:node.shoulderLeft,rim);
          }
          nearEdge=nearKerb;farEdge=farKerb;
        }
        const nearOuter=side?a.outerRight:a.outerLeft,farOuter=side?b.outerRight:b.outerLeft;
        const city=a.sample.roadKind===0;
        // 0x40bde0 tests shoulder y separately from main-road y.
        if(!city||(farInner.y<nearInner.y&&farInner.y<=h))
          strip(farInner,farOuter,nearOuter,nearInner,top);
        const innerNear=side?a.innerRight:a.innerLeft,innerFar=side?b.innerRight:b.innerLeft;
        if(!city||((side?innerFar<=innerNear:innerNear<=innerFar)&&Math.min(farInner.y,nearInner.y)<h)){
          strip(farEdge,farInner,nearInner,nearEdge,rim);
        }
        if(section.shouldersOnly)continue;
        drawCityGround(a,b,side,previous);
        if([1,2,3].includes(a.sample.roadKind)){
          //443d70: only suppress outside ground after the camera is
          // inside a single-road tunnel; approaching its entrance draws it.
          const insideBridge=(scene.roadRows?.[0]?.length??1)===1&&points[0].sample.roadKind===3;
          if(insideBridge&&a.sample.roadKind===3&&b.sample.roadKind===3)continue;
          // 41d260 maps the complete raised roadside to the slope start;
          // the slope and sea/platform have independent crest visibility.
          const nearStart=a.terrain[side][1],farStart=b.terrain[side][1]??farOuter;
          if(nearStart)strip(farOuter,farStart,nearStart,nearOuter,top);
          for(const quad of slopeTerrainQuads(a,b,side,{width:w,height:h,sx:scene.sx,sy:scene.sy,
            bridgeMiddleNear:sourceBridgeMiddle(a,scene),bridgeMiddleFar:sourceBridgeMiddle(b,scene)})){
            const material=quad.kind==='sea'?assets.roads.get(16):
              sourceMaterial(a,side,assets.edgeMaterials,a.sample.facadeKeys,quad.variant);
            if(quad.kind==='sea'&&!material)throw new Error('缺少 PC 海面材质 CEL16');
            if(material)drawSurface(quad.corners,white,material.texture);
          }
          continue;
        }
        // 0x41c390 connects LIHR's three original cross-section bands.
        // The exporter labels their current midpoint geometry baseline: the
        // original global RNG call history is still not reconstructed.
        const nearTerrain=[...a.terrain[side]],farTerrain=[...b.terrain[side]];
        if(nearTerrain.length<2)continue;
        if(a.sample.roadKind===4&&b.sample.roadKind===0){
          //41c390's flat-city successor reuses the current band's X
          // control points at the successor shoulder Y, not one repeated
          // successor outer X which collapses the transition into a wedge.
          const outer=side?b.outerRight:b.outerLeft;
          farTerrain.splice(0,farTerrain.length,outer,...nearTerrain.slice(1).map(p=>({x:p.x,y:outer.y})));
        }
        while(farTerrain.length<nearTerrain.length)farTerrain.push(farTerrain.at(-1));
        if(a.sample.roadKind===4&&a.dual&&side!==a.branch){
          const length=Math.min(3,sourceInwardTerrainBands(a))+1;
          nearTerrain.length=length;farTerrain.length=length;
        }
        if(a.sample.roadKind===4&&!(a.dual&&side!==a.branch)){
          const extend=points=>{
            const last=points.at(-1),previous=points.at(-2),edge=side?w:0;
            points.push({x:side?Math.max(edge,2*last.x-previous.x):Math.min(edge,2*last.x-previous.x),y:previous.y});
          };
          extend(nearTerrain);extend(farTerrain);
        }
        for(let band=nearTerrain.length-2;band>=0;band--){
          if(a.sample.roadKind===4&&!terrainBandVisible(farTerrain[band],farTerrain[band+1],
            nearTerrain[band+1],nearTerrain[band],side,{sx:scene.sx,sy:scene.sy,width:w,clipBottom:a.clipBottom}))continue;
          const variant=a.sample.roadKind===4?Math.min(band,2):(band===0?1:0);
          const material=a.sample.roadKind!==4&&band===0?top:
            sourceMaterial(a,side,assets.edgeMaterials,a.sample.facadeKeys,variant);
          strip(farTerrain[band],farTerrain[band+1],nearTerrain[band+1],nearTerrain[band],material);
        }
      }
      if(section.renderRoad!==false){
        const bridge=sourceBridgeSource(a.sample,a.families,assets.bridgeSlots);
        for(const quad of sourceBridgeQuads(a,b,scene,bridge)){
          const image=assets.bridgeImages?.get(quad.material.file);
          if(image)drawSurface(quad.corners,white,image.texture,false,0,undefined,
            {u:quad.nativeReverse,v:Boolean(quad.nativeMode)});
        }
        const previousSample=previous?.sample??track.dualRoad?.sample(a.roadRoute,a.index-1)??track.samples[a.index-1];
        for(const quad of sourceBridgeEntranceQuads(a,b,previousSample,scene,bridge)){
          const image=quad.kind==='entrance-fill'?sourceMaterial(a,quad.side,assets.edgeMaterials,a.sample.facadeKeys,0):
            assets.bridgeImages?.get(quad.material?.file);
          if(image)drawSurface(quad.corners,white,image.texture);
        }
      }
      // 0x40b8e0 takes height=PGLC[0x16]*16. 0x40c770 draws each facade
      // between consecutive projected nodes at the source outer road edge.
      // 0x40cbb0 adds the visible front face when the farther facade rises
      // above this one. Its signed width uses the farther height and the
      // two source projection scales; it is not an invented building box.
      flatGround=false;
      if(section.facades!==false&&a.sample.roadKind===0&&!(a.sample.roadFlags&0x20))for(const side of section.sides??[0,1]){
        if(nycBridgeAt(track.custom,a.index))continue;
        const wall=facade(a,side),nextWall=facade(b,side);
        const parcel=parcelId(a.index,side);
        if(parcel&&wall&&!a.dual&&!streetBlend){
          parcelWalls(a,b,side,wall,parcel);
          continue;
        }
        const front=nextWall&&cityFacadeFront(a,b,following,side,{sx:scene.sx,sy:scene.sy,width:w,
          nearHeight:wall?.sourceHeight,farHeight:nextWall.sourceHeight});
        if(front)drawFacade(front,nextWall.texture);
        if(!wall?.sourceHeight)continue;
        const boundary=a.facadeBoundary[side];
        const near=(a.sample.roadFlags&16)?boundary:(side?a.outerRight:a.outerLeft);
        const far=(a.sample.roadFlags&8)?boundary:(side?b.outerRight:b.outerLeft);
        // The approach from open terrain can have a detached 6/256-node
        // panel before the cross street. Don't stretch an entire building
        // texture onto these isolated remnants as they pass the camera.
        const previousKind=(previous?.sample??track.samples[a.index-1])?.roadKind;
        const approachStub=(a.sample.roadFlags&8)&&previousKind===4&&
          b.sample.roadKind===0&&(b.sample.roadFlags&32);
        const approachLength=approachStub?cityFacadeBoundaryPart(a.sample,side):256;
        const detachedStub=approachLength>=0&&approachLength<=8;
        // On the exit, keep the shared seam between the cross-street
        // facade and the next longitudinal face even if it's subpixel
        // before quantization. drawFacade drops only zero-area corners.
        if(near&&far&&!detachedStub&&
          (side===0?far.x>near.x:near.x>far.x)){
          const topNear=near.y-wall.sourceHeight*((a.sample.roadFlags&16)?boundary.scale:a.scale)*scene.sy;
          const topFar=far.y-wall.sourceHeight*((a.sample.roadFlags&8)?boundary.scale:b.scale)*scene.sy;
          const uvs=wall.facadeUvs&&side===1?wall.facadeUvs.map(([u,v])=>[1-u,v]):wall.facadeUvs;
          drawFacade([[near.x,topNear],[far.x,topFar],[far.x,far.y],[near.x,near.y]],wall.texture,uvs);
        }
        if((a.sample.roadFlags&16)&&boundary){
          // 0x40c450's cross-street facades have real width and a shared
          // source depth. In this shipped EXE 0x441730 is xor eax,eax;ret,
          // so the first run is four copies of the node key, followed by
          // two-copy runs alternating slot 0 and the prior slot fallback.
          const key=a.sample.facadeKeys[side],family=(a.families??track.families[Math.max(0,a.index)])?.[key>>>6];
          const slots=assets.facades.get(family),maximum=key&63;
          const step=(side?1:-1)*boundary.scale*256*scene.sx;
          let x=boundary.x;
          for(const face of cityCrossFacadeTiles(maximum,slot=>slots?.get(slot),a.cityTileLimit)){
            if(!(side?x<w:x>0))break;
            const faceHeight=face.sourceHeight*boundary.scale*scene.sy;
            facadeSprite(face,x,boundary.y-faceHeight,step,faceHeight);
            x+=step;
          }
        }
      }
    }
    flatGround=false;
    //443c00 places rails in the actor block. Their order depends on
    // camera side and the actor's local position, so a fallen rider on
    // the outside cannot be painted over the near face of the barrier.
    for(const row of scene.roadRows??[])for(const node of row){
      if(!node.next||node.sample.sectionKind!==5)continue;
      const key=node.sample.sectionKey,family=node.families?.[key>>>6];
      const source=assets.rails?.get(family+':'+(key&63));
      if(!source)continue;
      const order=sourceBarrierDrawOrder(node,w);
      for(const side of [0,1])for(const quad of sourceBarrierQuads(node,node.next,side,scene,source)){
        worldDepth=quad.depth;worldOrder=100+branchRank(node)*5+order.indexOf(1+side*2);
        drawSurface(quad.corners,white,source.texture);
      }
    }
    // Authored paving stays on the same projected RNODs, source sidewalk
    // material and depth queue. Fill only the opening between the two roads.
    flatGround=Boolean(track.custom);
    const returnLoop=track.custom?.loop;
    const returnPlazas=[returnLoop?.returnBroadway,returnLoop?.returnDuffy].filter(Boolean);
    if(returnPlazas.length&&granite)for(const row of scene.roadRows??[]){
      const a=row[0],b=a?.next;
      if(row.length!==1||!b)continue;
      if(returnLoop.squareCrossings.some(s=>Math.abs(s-(a.index+b.index)*.5)<1.15))continue;
      const point=(node,x)=>scene.project(node.worldX+x,node.worldY+20,node.depth);
      worldDepth=a.depth;worldOrder=6;
      for(const area of returnPlazas){
        const near=area.edges[a.index-area.first],far=area.edges[b.index-area.first];
        if(!near||!far)continue;
        const bands=Math.ceil(Math.max(near[1]-near[0],far[1]-far[0])/256);
        for(let i=0;i<bands;i++){
          const edge=(span,n)=>span[0]+(span[1]-span[0])*n/bands;
          const f0=edge(far,i),f1=edge(far,i+1),n0=edge(near,i),n1=edge(near,i+1);
          const corners=[point(b,f0),point(b,f1),point(a,n1),point(a,n0)];
          const uv=[[f0/320,b.index*.57],[f1/320,b.index*.57],[n1/320,a.index*.57],[n0/320,a.index*.57]];
          drawSurface(corners.map(p=>[p.x,p.y]),[.91,.90,.88,1],granite.texture,false,0,uv);
        }
      }
    }
    if(track.custom?.timesSquareFork)for(const row of scene.roadRows??[]){
      if(row.length!==2)continue;
      const [left,right]=row,farLeft=left.next,farRight=right.next;
      if(!farLeft||!farRight||left.header.gap<=0)continue;
      const material=plazaPavement(left,farLeft)?granite:
        sourceMaterial(left,1,assets.shoulders,left.sample.sideKeys,0);
      if(!material)continue;
      const width=right.worldX+right.sample.innerLeft-left.worldX-left.sample.innerRight;
      const farWidth=farLeft.dual&&farRight.dual?Math.max(0,farRight.worldX+farRight.sample.innerLeft-farLeft.worldX-farLeft.sample.innerRight):0;
      const corner=(node,offset)=>scene.project(node.worldX+node.sample.innerRight+offset,node.worldY+20,node.depth);
      for(let x=0;x<Math.max(width,farWidth);x+=256){
        const a=Math.min(x,width),b=Math.min(x+256,width),c=Math.min(x,farWidth),d=Math.min(x+256,farWidth);
        const corners=[corner(farLeft,c),corner(farLeft,d),corner(left,b),corner(left,a)].map(p=>[p.x,p.y]);
        worldDepth=left.depth;worldOrder=5;drawSurface(corners,white,material.texture,false,0,[[0,0],[(d-c)/256,0],[(b-a)/256,1],[0,1]]);
      }
    }
    if(landmarks)for(const row of scene.roadRows??[])for(const node of row){
      const next=node.next;
      if(!next||(node.sample.roadFlags&32)||!landmarkStreet(node.index)||nycBridgeAt(track.custom,node.index))continue;
      for(const side of row.length===2?[node.branch]:[0,1]){
        if(granite&&!streetBlend&&!node.dual&&!track.custom.nativeDisplay.parkBands?.[node.index*2+side]?.length)continue;
        const direction=side?1:-1;
        const inner=(n)=>side?n.sample.outerRight:n.sample.outerLeft;
        const at=(n,offset)=>scene.project(n.worldX+offset,n.worldY+16,n.depth);
        const corners=[at(next,inner(next)),at(next,9200*direction),at(node,9200*direction),at(node,inner(node))];
        worldDepth=node.depth;worldOrder=-1;
        drawSurface(corners.map(p=>[p.x,p.y]),[.30,.30,.29,1]);
      }
    }
    if(track.custom?.timesNorthAvenue){
      flatGround=true;
      drawNorthAvenue(scene,track.custom,(points,color)=>{
        worldDepth=points[2].depth-256;worldOrder=7;
        drawQuad(points.map(p=>[p.x,p.y]),color);
      });
    }
    if(track.custom?.nativeTimesCrossStreets){
      const route=track.custom.routeSet.variants[0];
      const asphalt=assets.roads.get(6);
      for(const band of track.custom.nativeTimesCrossStreets){
        const projected=band.map(({progress,lateral})=>scene.actor(progress,lateral*256,21*256,0,512,route));
        if(projected.some(point=>!point))continue;
        worldDepth=Math.min(...projected.map(p=>p.depth))-256;
        worldOrder=8;
        drawSurface(projected.map(p=>[p.x,p.y]),white,asphalt?.texture);
      }
    }
    if(track.custom?.nativeTimesIntersections){
      flatGround=false;
      this.timesSignTexture??=timesStreetSigns(this);
      const streetSurface=(points,color,texture,depth)=>{
        worldDepth=depth-256;
        worldOrder=38;
        const corners=points.map(p=>[p.x,p.y]);
        const eyeDepths=points.map(p=>p.depth);
        if(texture)drawFacade(corners,texture,[[0,0],[1,0],[1,1],[0,1]],white,eyeDepths);
        else drawQuad(corners,color,undefined,false,0,undefined,eyeDepths);
      };
      const count=drawTimesStreet(scene,track.custom,state.tick??0,streetSurface,this.timesSignTexture,Boolean(assets.roadsideImages));
      if(canvas.dataset)canvas.dataset.timesIntersectionCount=String(count);
    }
    if(track.custom?.plazaShade){
      flatGround=true;
      drawPlazaShade(scene,track.custom,(points,color)=>{
        worldDepth=points[2].depth-256;worldOrder=15;
        drawQuad(points.map(p=>[p.x,p.y]),color);
      });
      flatGround=false;
    }
    if(track.custom?.nativePlazaBenches){
      const route=track.custom.routeSet.variants[0];
      for(const {first,last,lateral} of track.custom.nativePlazaBenches){
        const from=Math.max(first,scene.cameraProgress+48),to=Math.min(last,scene.cameraProgress+30*256);
        if(from>=to)continue;
        for(let p=from;p<to;){
          const end=Math.min(to,(Math.floor(p/256)+1)*256);
          const profile=(half,height)=>[[end,-half],[end,half],[p,half],[p,-half]].map(([z,x])=>
            scene.actor(z,(lateral+x)*256,height*256,0,512,route));
          const index=Math.floor(p/256),surface=route.surface;
          const ground=lateral>=surface[index*6]&&lateral<=surface[index*6+1]?0:20;
          const top=profile(41,ground+44),rim=profile(44,ground+41),base=profile(44,ground);
          if([...top,...rim,...base].every(Boolean)){
            worldDepth=top[2].depth-256;worldOrder=20;
            const face=(corners,light)=>drawQuad(corners.map(q=>[q.x,q.y]),[light,light,light,1],
              granite?.benchTexture,false,0,undefined,corners.map(q=>q.depth));
            const lit=granite?.benchTexture?1:.43;
            face(top,lit);
            for(const [i,j] of [[0,3],[1,2],...(p===first?[[3,2]]:[]),...(end===last?[[1,0]]:[])]){
              face([rim[i],rim[j],base[j],base[i]],lit*(i===0?.51:.69));
              face([top[i],top[j],rim[j],rim[i]],lit*.9);
            }
          }
          p=end;
        }
      }
    }
    // Close only each authored building's setback to its own road curb.
    // This prevents an empty-source facade from exposing black underfill
    // between the mapped footprint and the adapted race-sidewalk boundary.
    const sample=state.rawProgress/256, north=track.custom?.parkApproach;
    const empireSite=track.custom?.loop?geoPoint(track.custom,...empireStateSite):null;
    const streetPosition=track.custom?.route[Math.floor(scene.cameraProgress/256)];
    const empireNearby=empireSite&&streetPosition&&
      Math.hypot(empireSite[0]-streetPosition[0],empireSite[1]-streetPosition[1])<=empireStreetDetailRange;
    const parkSkyline=parkSkylineVisible(track.custom,scene.cameraProgress/256);
    const buildingOpacity=building=>building.geographic?streetBlend:
      building.id.startsWith('loop-return-')||building.id.startsWith('finish-')&&returnStreets?.surveyedBins.has(building.parkBIN)
        ?1-streetBlend:1;
    // A street block shares a conservative set of nearby parcels. Keep
    // painter order and perform the precise frustum test on each draw.
    const nativeBuildings=assets.nativeBuildings??[];
    let candidates=nativeBuildings;
    if(track.custom?.loop){
      const block=Math.floor(scene.cameraProgress/(16*256));
      const gx=streetView?Math.floor(streetView.center[0]/128):null;
      const gz=streetView?Math.floor(streetView.center[1]/128):null;
      const cached=this.cityParcelWindow;
      if(cached?.source===nativeBuildings&&cached.block===block&&cached.gx===gx&&cached.gz===gz){
        candidates=cached.items;
      }else{
        candidates=nativeBuildings.filter(building=>{
          if(building.geographic){
            if(!streetView)return false;
            const [x,z]=building.geographic.center,radius=building.geographic.radius+(building.height>2200?455:246);
            return x+radius>=gx*128&&x-radius<=(gx+1)*128&&z+radius>=gz*128&&z-radius<=(gz+1)*128;
          }
          if(!building.range)return true;
          const reach=building.skyline?scene.skylineRange:building.distant?164:31;
          return building.range[1]>=block*16*256&&building.range[0]<((block+1)*16+reach)*256;
        });
        this.cityParcelWindow={source:nativeBuildings,block,gx,gz,items:candidates};
      }
    }
    const visibleBuildings=candidates.filter(building=>{
      if(!buildingOpacity(building))return false;
      if(building.geographic){
        const [x,z]=streetView.center,[a,b]=building.geographic.center;
        return streetView.inView(building.geographic.center,building.geographic.radius)&&Math.hypot(x-a,z-b)<building.geographic.radius+(building.height>2200?455:246);
      }
      // Cull by building location, not camera mode. The first blocks
      // beyond the abutment must already be solid while still on the deck.
      if(building.range&&track.custom?.bridges?.some(b=>
        building.range[0]>=b.firstSample*256&&building.range[1]<=b.lastSample*256))return false;
      if(empireSite&&building.osmId===34633854&&(!empireNearby||!building.landmarkFacade))return false;
      if(parkSkyline&&isParkSkylineTower(building.parkBIN))return false;
      if(building.referenceOnly)return false;
      if(building.viewRange){
        if(sample<building.viewRange[0]||sample>=building.viewRange[1])return false;
      }else if(!track.custom?.loop&&north&&sample<north.legs.at(-1).start)return false;
      return !building.range||(building.range[1]>=scene.cameraProgress&&
        building.range[0]<scene.cameraProgress+(building.skyline?scene.skylineRange:building.distant?scene.architectureRange:31)*256);
    });
    for(const building of visibleBuildings){
      flatGround=Boolean(track.custom);
      if(!building.plotSide)continue;
      const material=sourceMaterial(points[0],0,assets.shoulders,points[0].sample.sideKeys,0);if(!material)continue;
      const footprint=building.footprint,side=building.plotSide;
      const first=Math.min(...footprint.map(p=>p.progress)),last=Math.max(...footprint.map(p=>p.progress));
      const cameraSample=Math.floor(scene.cameraProgress/256);
      const start=Math.max(cameraSample+1,Math.floor(first/256));
      const end=Math.min(cameraSample+(building.sidewalkApron?scene.skylineRange-2:31),Math.ceil(last/256));
      const boundary=index=>{
        const p=Math.min(last,Math.max(first,index*256));
        let nearest=Infinity;
        for(let i=0;i<footprint.length;i++){
          const a=footprint[i],b=footprint[(i+1)%footprint.length];
          if(p<Math.min(a.progress,b.progress)||p>Math.max(a.progress,b.progress))continue;
          const x=a.progress===b.progress?Math.min(side*a.lateral,side*b.lateral):
            side*(a.lateral+(b.lateral-a.lateral)*(p-a.progress)/(b.progress-a.progress));
          const drift=building.sidewalkApron?building.rigidBlock?.offsets[index-building.rigidBlock.first]?.[0]??0:0;
          nearest=Math.min(nearest,x-side*drift);
        }
        return side*(nearest+12);
      };
      const fork=track.custom?.timesSquareFork;
      for(let i=start;i<end;i++){
        if(nycBridgeAt(track.custom,i))continue;
        const curb=n=>side>0?750+(fork?.gapBySample[n]??0):-750;
        const near=curb(i),far=curb(i+1),width=side*(boundary(i)-near),farWidth=side*(boundary(i+1)-far);
        for(let x=0;x<Math.max(width,farWidth);x+=256){
          const a=Math.min(x,Math.max(0,width)),b=Math.min(x+256,Math.max(0,width)),c=Math.min(x,Math.max(0,farWidth)),d=Math.min(x+256,Math.max(0,farWidth));
          const raw=[[i+1,far+side*c],[i+1,far+side*d],[i,near+side*b],[i,near+side*a]];
          const projected=raw.map(([p,l])=>building.sidewalkApron?
            scene.architecture(p*256,l*256,20*256,building.roadRoute):
            scene.actor(p*256,l*256,20*256,0,512,building.roadRoute));
          if(projected.some(p=>!p))continue;
          worldDepth=projected[2].depth-256;worldOrder=5;
          drawSurface(projected.map(p=>[p.x,p.y]),opacity(white,buildingOpacity(building)),material.texture,false,0,
            [[0,0],[(d-c)/256,0],[(b-a)/256,1],[0,1]]);
        }
      }
    }
    const parkBands=track.custom?.nativeDisplay.parkBands,parkGround=assets.manhattanParkGround;
    flatGround=true;
    if(parkBands&&parkGround)for(const row of scene.roadRows??[]){
      const a=row[0],b=a?.next;
      if(row.length!==1||!b||nycBridgeAt(track.custom,a.index))continue;
      if(a.index<track.custom.parkApproach?.legs[1].end&&(a.sample.roadFlags&32))continue;
      for(const side of [0,1]){
        const near=parkBands[a.index*2+side]??[],far=parkBands[b.index*2+side]??[];
        const direction=side?1:-1,tile=768;
        const point=(node,x)=>scene.project(node.worldX+x*direction,node.worldY+18,node.depth);
        // Keep separate park parcels separate: the paved paths and streets
        // between them must not become one large invented lawn.
        const pairs=[],matched=new Set();
        for(const n of near){
          const j=far.findIndex(f=>Math.min(n[1],f[1])>Math.max(n[0],f[0]));
          if(j>=0){pairs.push([n,far[j]]);matched.add(j);}
          else pairs.push([n,[(n[0]+n[1])/2,(n[0]+n[1])/2]]);
        }
        far.forEach((f,j)=>{if(!matched.has(j))pairs.push([[(f[0]+f[1])/2,(f[0]+f[1])/2],f]);});
        worldDepth=a.depth;worldOrder=4;
        for(const [n,f] of pairs){
          const length=Math.max(n[1]-n[0],f[1]-f[0]),steps=Math.max(1,Math.ceil(length/tile));
          for(let k=0;k<steps;k++){
            const x=(v,t)=>v[0]+(v[1]-v[0])*t/steps;
            const f0=x(f,k),f1=x(f,k+1),n0=x(n,k),n1=x(n,k+1);
            const corners=[point(b,f0),point(b,f1),point(a,n1),point(a,n0)].map(p=>[p.x,p.y]);
            drawSurface(corners,[.65,.72,.65,1],parkGround.texture,false,0,[[0,0],[(f1-f0)/tile,0],[(n1-n0)/tile,1],[0,1]]);
          }
        }
      }
    }
    drawParkLandscape(scene,track.custom,(points,color,texture,uv)=>{
      worldDepth=points[2].depth;worldOrder=5;
      drawSurface(points.map(p=>[p.x,p.y]),color,texture,false,0,uv);
    },parkGround,assets.manhattanPlazaPaving);
    flatGround=false;
    const approach=track.custom?.parkApproach;
    const returnPark=track.custom?.loop?.park;
    if(approach&&(scene.cameraProgress/256<approach.legs[1].end||scene.cameraProgress/256>=returnPark-32)){
      const stone=assets.nycBridgeMaterials?.stone?.texture;
      for(const row of scene.roadRows){
        const a=row[0],b=a?.next;
        if(!b)continue;
        const closing=a.index>=returnPark;
        if(!closing&&(a.index<45||b.index>=approach.legs[1].end-5))continue;
        const crossings=closing?track.custom.nativeDisplay.crossings:approach.crossings;
        if(crossings.some(i=>Math.abs(a.index-i)<=1))continue;
        const side=closing?1:-1;
        const point=(node,x,y)=>{
          const p=scene.project(node.worldX+x,node.worldY+y,node.depth);
          return [p.x,p.y];
        };
        worldDepth=a.depth-256;worldOrder=21;
        const faceDepth=closing?null:[b.depth,a.depth,a.depth,b.depth];
        const capDepth=closing?null:[b.depth,b.depth,a.depth,a.depth];
        drawQuad([point(b,side*910,64),point(a,side*910,64),point(a,side*910,18),point(b,side*910,18)],
          [.56,.60,.57,1],stone,false,0,[[1,0],[0,0],[0,.34],[1,.34]],faceDepth);
        drawQuad([point(b,side*944,68),point(b,side*904,68),point(a,side*904,68),point(a,side*944,68)],
          [.63,.64,.59,1],undefined,false,0,undefined,capDepth);
      }
    }
    if(track.custom?.nativePlazaSteps){
      flatGround=false;
      const route=track.custom.routeSet.variants[0];
      const stepGroups=[track.custom.nativePlazaSteps.steps,track.custom.loop?.returnSteps??[]];
      for(const [direction,steps] of stepGroups.entries()){
      for(let i=0;i<steps.length;i++){
        const {points:footprint,height}=steps[i];
        if(footprint.every(([p])=>p<scene.cameraProgress+22||p>scene.cameraProgress+155*256))continue;
        const project=([p,x],y)=>direction?scene.architecture(p,x*256,y*256,route):
          scene.actor(p,x*256,y*256,0,512,route);
        const top=footprint.map(p=>project(p,height));
        if(top.some(p=>!p))continue;
        worldDepth=Math.min(...top.map(p=>p.depth))-256;worldOrder=21;
        const quad=(ps,color)=>drawQuad(ps.map(p=>[p.x,p.y]),color,undefined,false,0,undefined,ps.map(p=>p.depth));
        quad(top,[.76,.042,.085,1]);
        for(const [a,b,y,color] of [[0,3,20,[.22,.12,.15,1]],[1,2,20,[.32,.17,.22,1]],
          [2,3,steps[i+1]?.height??20,[.58,.025,.045,1]]]){
          const lowA=project(footprint[a],y),lowB=project(footprint[b],y);
          if(!lowA||!lowB)continue;
          const surface=[top[a],top[b],lowB,lowA];
          const booth=assets.nativeBuildingImages?.['tkts-47th'];
          if((b===3&&a===2)||!booth||direction)quad(surface,direction&&a!==2?[.21,.28,.30,1]:color);
          else{
            const u0=i/steps.length,u1=(i+1)/steps.length;
            const v=1-(height-20)/262;
            drawFacade(surface.map(p=>[p.x,p.y]),booth.texture,[[u0,v],[u1,v],[u1,1],[u0,1]],
              [.58,.65,.69,1],surface.map(p=>p.depth));
          }
        }
        // The underside reads as shaded glazing, with a thin red glass
        // stringer below the tread edge, instead of a solid red block.
        for(const [a,b] of [[0,3],[1,2]]){
          const pa=project(footprint[a],height-14),pb=project(footprint[b],height-14);
          if(pa&&pb)quad([top[a],top[b],pb,pa],[.91,.065,.11,1]);
          const raisedA=project(footprint[a],height+52),raisedB=project(footprint[b],height+52);
          const sillA=project(footprint[a],height+49),sillB=project(footprint[b],height+49);
          if(raisedA&&raisedB&&sillA&&sillB){
            quad([raisedA,raisedB,top[b],top[a]],[.50,.72,.77,.16]);
            quad([raisedA,raisedB,sillB,sillA],[.65,.70,.68,1]);
            if(i%4===0){
              const foot=[footprint[a][0]+4,footprint[a][1]];
              const cap=project(foot,height+51),base=project(foot,height);
              if(cap&&base)quad([raisedA,cap,base,top[a]],[.45,.49,.49,1]);
            }
          }
        }
        if(direction){
          const a=project(footprint[2],height-2),b=project(footprint[3],height-2);
          if(a&&b)quad([top[2],top[3],b,a],[.93,.47,.43,1]);
        }
        if(i===0){
          const lowA=project(footprint[0],20),lowB=project(footprint[1],20);
          if(lowA&&lowB)quad([top[0],top[1],lowB,lowA],[.29,.21,.23,1]);
          const booth=assets.nativeBuildingImages?.[track.custom.nativePlazaSteps.boothMaterial];
          const windowA=project(footprint[0],72),windowB=project(footprint[1],72);
          if(booth&&windowA&&windowB){
            worldOrder=22;
            drawFacade([top[0],top[1],windowB,windowA].map(p=>[p.x,p.y]),booth.texture,[[0,0],[1,0],[1,1],[0,1]]);
          }
        }
      }
      }
      flatGround=true;
      for(const {progress,center} of track.custom.nativeTimesIntersections??[]){
        if(progress<scene.cameraProgress-245||progress>scene.cameraProgress+31*256)continue;
        const route=track.custom.routeSet.variants[0];
        const project=(p,x)=>scene.architecture(progress+p,(center+x)*256,0,route);
        const left=center?22:-453;
        const marking=(near,far,x0,x1)=>{
          near=Math.max(near,scene.cameraProgress+48-progress);
          if(far<=near)return;
          const polygon=[project(far,x0),project(far,x1),project(near,x1),project(near,x0)];
          if(polygon.some(p=>!p))return;
          worldDepth=polygon[2].depth-257;worldOrder=9;
          drawSurface(polygon.map(p=>[p.x,p.y]),[.79,.78,.73,1]);
        };
        for(const edge of [-207,145]){
          for(let x=left;x<434;x+=92)marking(edge,edge+100,x,x+42);
        }
        marking(-303,-290,left,470);
      }
    }
    if(track.custom?.bridges){
      const bridgeSurface=(points,color,depth,surface={})=>{worldDepth=depth;worldOrder=40;underDeck=Boolean(surface.underDeck);
        const corners=points.map(p=>[p.x,p.y]);
        const depths=bridgeDepth&&!underDeck&&(!flatGround||surface.roadSurface)?points.map(p=>p.depth):null;
        drawQuad(corners,color,assets.nycBridgeMaterials?.[surface.material]?.texture,false,0,surface.uvs,depths);
        if(sunlight&&depths&&surface.roadSurface&&surface.material==='asphalt'&&depth<24*256){
          // Identical positions and LEQUAL reuse the asphalt's depth exactly.
          // Keep the deck and its light in one batch, including banked ramps.
          const map=surface.uvs.map(([u,v])=>streetUV(v*460/256,u*760,sunlight.first));
          drawQuad(corners,[1,1,1,.54*color[3]*Math.min(1,(24-depth/256)/10)],sunlight.texture,
            false,0,map,depths);
        }
        underDeck=false;};
      flatGround=true;drawNYCBridges(scene,track.custom,bridgeSurface,{ground:true,surveyedBanks:Boolean(eastRiver)});
      flatGround=false;drawNYCBridges(scene,track.custom,bridgeSurface);
    }
    flatGround=true;
    drawLoopGate(scene,track.custom,(points,color)=>{
      worldDepth=Math.min(...points.map(p=>p.depth))-256;worldOrder=58;
      drawQuad(points.map(p=>[p.x,p.y]),color);
    });
    flatGround=false;
    flatGround=true;
    drawNeighborhoodPaving(scene,track.custom,(points,color)=>{
      worldDepth=points[2].depth-256;worldOrder=18;
      drawQuad(points.map(p=>[p.x,p.y]),color);
    });
    flatGround=false;
    const streetDepth=!nycBridgeAt(track.custom,scene.cameraProgress/256);
    const drawDetails=(details,alpha)=>{
      if(alpha<=0)return;
      drawSquareDetails(scene,details,(points,color)=>{
        const depths=points.map(p=>p.depth);
        worldDepth=Math.min(...depths)-256;worldOrder=30;
        drawQuad(points.map(p=>[p.x,p.y]),opacity(color,alpha),this.white,false,0,undefined,depths);
      });
    };
    for(const building of visibleBuildings){
      if(building.detailFaces){
        drawDetails(building,buildingOpacity(building));
        continue;
      }
      if(!streetDepth||!track.custom?.loop||!building.range||building.range[0]>=scene.cameraProgress+30*256)continue;
      const details=nycPlotDetails(building);
      if(!details)continue;
      // Fade at the far end of the wall, inside the native 31-station window.
      const distance=(details.end-scene.cameraProgress)/256,alpha=buildingOpacity(building);
      for(const group of [details.roof,details.street]){
        drawDetails(group,alpha*Math.min(1,(group.range-distance)/5));
      }
    }
    let wallCount=0;
    const deckWalls=wall=>{
      if(wall.base>=0||track.custom?.loop)return [wall];
      const below=Math.min(wall.height,-wall.base),v=wall.v1-(wall.v1-wall.v0)*below/wall.height;
      const lower={...wall,height:below,v0:v,underDeck:true};
      return below>=wall.height?[lower]:[lower,{...wall,base:0,height:wall.height-below,v1:v}];
    };
    for(const building of visibleBuildings)for(const originalWall of building.walls??nativeBuildingWalls(building))for(const wall of deckWalls(originalWall))for(const face of projectNativeWall(wall,scene)){
      const corners=face.corners;
      if(corners.every(([x])=>x<-scene.sx)||corners.every(([x])=>x>w+scene.sx)||
         corners.every(([,y])=>y<-scene.sy)||corners.every(([,y])=>y>h+scene.sy))continue;
      if(face.tint){
        worldDepth=face.depth;worldOrder=30;
        drawQuad(corners,opacity(face.tint,buildingOpacity(building)),this.white,false,0,undefined,face.eyeDepths);
        wallCount++;
        continue;
      }
      const screen=squareScreen(face.material,state.tick??0,assets.squareDisplays);
      const image=screen??assets.nativeBuildingImages?.[face.material]??assets.plotFacades?.(face.material);if(!image)continue;
      const uv=screen||face.material==='marriott-lower-screen'?billboardUV(face.material,face.uvs,image,state.tick??0):face.uvs;
      const whitePoint=screen||face.material==='marriott-lower-screen'||face.light==null
        ?white:Array.isArray(face.light)?[...face.light,1]:[face.light,face.light,face.light,1];
      worldDepth=face.depth;worldOrder=30;underDeck=Boolean(wall.underDeck);
      const shaded=sunlight&&!screen&&wall.a.lateral>0;
      const wallTint=shaded?[whitePoint[0]*.76,whitePoint[1]*.83,whitePoint[2]*.94,1]:whitePoint;
      drawFacade(corners,image.texture,uv,opacity(wallTint,buildingOpacity(building)),streetDepth?face.eyeDepths:null,screen?.motion??image.layout??0);
      underDeck=false;wallCount++;
    }
    if(canvas.dataset)canvas.dataset.nativeBuildingWallCount=String(wallCount);
    if(streetBlend){
      const [x,z]=streetView.center;
      for(const {geo,height,style,elevation} of returnStreets.trees){
        if(Math.hypot(geo[0]-x,geo[1]-z)>420||!streetView.inView(geo,height))continue;
        const foot=streetView.local(geo,(elevation-streetView.elevation)*40+5);
        if(foot[2]<320)continue;
        const image=assets.roadsideImages.get(returnParkTreeArt[style]);
        if(!image)continue;
        const base=streetView.project(foot),top=streetView.project([foot[0],foot[1]+height*40,foot[2]]);
        const h=base.y-top.y,w=h*(image.width/image.height)*(scene.sx/scene.sy);
        worldDepth=foot[2];worldOrder=21;
        drawQuad([[base.x-w/2,top.y],[base.x+w/2,top.y],[base.x+w/2,base.y],[base.x-w/2,base.y]],
          opacity(white,streetBlend),image.texture,false,0,undefined,foot[2]);
      }
    }
    const nearSquare=plaza&&scene.cameraProgress/256>plaza.first-34&&scene.cameraProgress/256<plaza.last+3;
    const returnBlocks=returnLoop?.squareCrossings;
    const nearReturn=returnBlocks?.length&&scene.cameraProgress/256>=returnBlocks[0]-18&&
      scene.cameraProgress/256<returnBlocks.at(-1)+4;
    const footShadows=nearSquare||nearReturn||neighborhoodAt(track.custom,scene.cameraProgress/256);
    const footShadow=(x,y,width,height,depth,alpha=1,groundedCar=false)=>{
      if(!(footShadows||groundedCar)||width<3||x+width<0||x-width>w)return;
      if(!this.footShadowTexture){
        const tile=document.createElement('canvas');tile.width=64;tile.height=32;
        const ctx=tile.getContext('2d');ctx.scale(2,1);
        const light=ctx.createRadialGradient(16,16,0,16,16,16);
        light.addColorStop(0,'rgba(18,22,29,.55)');light.addColorStop(.53,'rgba(18,22,29,.29)');light.addColorStop(1,'rgba(18,22,29,0)');
        ctx.fillStyle=light;ctx.fillRect(0,0,32,32);this.footShadowTexture=this.texture(tile);
      }
      drawQuad([[x-width*.52,y-height],[x+width*.53,y-height],[x+width*.67,y+height*.46],[x-width*.37,y+height*.46]],
        opacity(white,alpha),this.footShadowTexture,false,0,undefined,depth+.2);
    };
    const roadside=typeof assets.roadsideActors==='function'?assets.roadsideActors(track,state,scene):assets.roadsideActors??[];
    if(canvas.dataset)canvas.dataset.pcRoadsideCandidates=String(roadside.length);
    const motionTick=state.motionTick??state.tick??0;
    if(track.custom||track.edo)drawPursuitHelicopter(scene,track,state,assets.nycHelicopter,(points,uv,depth)=>{
      worldDepth=depth;worldOrder=40;
      drawQuad(points,white,assets.nycHelicopter.texture,false,0,uv,depth);
    });
    const cabs=track.custom?avenueCabs(track.custom,assets.squareKit,motionTick,scene.cameraProgress):[];
    for(const record of (cabs.length?roadside.concat(cabs):roadside)){
      const tall=record.returnPlaza&&(record.kind==='street-lamp'||record.fixture==='equipment-mast'||record.fixture==='link');
      if(track.custom&&(record.progress<scene.cameraProgress-256||record.progress>scene.cameraProgress+(tall?61:32)*256))continue;
      const angle=assets.nycImpacts?.angle(record,motionTick)??0;
      if(record.kind==='street-lamp'||record.kind==='plaza-fixture'||record.kind==='neighborhood-fixture'||record.kind==='square-reference'){
        worldOrder=record.fixture==='grating'?8:38;
        const foot=angle&&scene.architecture(record.progress,record.lateral,record.height??0,record.roadRoute);
        const face=(points,color,texture)=>{
          const depths=points.map(p=>p.depth);
          worldDepth=Math.min(...depths)-256;
          drawQuad(impactCorners(points.map(p=>[p.x,p.y]),foot,foot?angle:0),color,texture,false,0,undefined,depths);
        };
        if(record.kind==='street-lamp')drawStreetLight(scene,record,face);
        else if(record.kind==='neighborhood-fixture')drawNeighborhoodFixture(scene,record,face);
        else if(record.kind==='square-reference'){
          this.squareReferenceLabels??=squareReferenceLabels(this);
          drawReferenceFixture(scene,record,face,this.squareReferenceLabels);
        }
        else{
          if(record.fixture==='grating')this.grateTexture??=grateTexture(this);
          if(record.fixture==='poster')this.posterTexture??=streetPoster(this);
          drawPlazaFixture(scene,record,face,this.grateTexture,this.posterTexture);
        }
        continue;
      }
      const image=assets.roadsideImages?.get(record.file);
      const point=scene.opponent(record.progress,record.lateral,record.height??0,record.flags??0,record.sourceScale??512,record.roadRoute);
      if(!point?.nearFade)continue;
      const geometry=roadsideSpriteGeometry(record,point,image);if(!geometry)continue;
      worldDepth=streetBlend?point.depth:point.depth-(record.progress&255)-256;worldOrder=20;
      if(record.contactShadow)footShadow(point.x,point.y,geometry.corners[1][0]-geometry.corners[0][0],5*point.unitY,point.depth,point.nearFade);
      drawQuad(impactCorners(geometry.corners,point,angle),opacity(white,point.nearFade),image.texture,image.indexed??false,record.scheme??0,geometry.uv,
        track.custom?point.depth:null);
      if(record.kind==='signal-mast'){
        this.timesSignTexture??=timesStreetSigns(this);
        const [[left,top],[right],[,bottom]]=geometry.corners;
        // Normalized to the cropped reference: project the active lens,
        // street blade and pedestrian display on the same pivot as the pole.
        const patch=(u,v,du,dv,color,texture)=>{
          const x=left+u*(right-left),y=top+v*(bottom-top),dx=du*(right-left),dy=dv*(bottom-top);
          drawQuad(impactCorners([[x,y],[x+dx,y],[x+dx,y+dy],[x,y+dy]],point,angle),opacity(color,point.nearFade),
            texture,false,0,undefined,point.depth-.5);
        };
        const phase=(motionTick+record.phaseOffset)%1560,active=phase<780?0:phase<1380?2:1;
        patch(.951,.623+active*.034,.024,.011,[[1,.15,.08,1],[1,.72,.09,1],[.10,.86,.46,1]][active]);
        patch(.708,.537,.126,.025,white,this.timesSignTexture(record.street).texture);
        patch(.640,.667,.096,.046,white,this.timesSignTexture(active===0?'WALK':'HAND').texture);
      }
    }
    const lootMarker=(x,y,size,alpha,depth)=>{
      const half=size*.5;
      drawQuad([[x-half,y-size],[x+half,y-size],[x,y],[x,y]], [.98,.69,.25,alpha],undefined,false,0,undefined,depth);
    };
    for(const bag of state.loot?.ground??[]){
      const point=scene.actor(bag.progress,bag.lateral,0,0,512,bag.roadRoute);
      if(!point?.nearFade)continue;
      const [sourceWidth,sourceHeight]=lootBagArt[bag.size];
      const half=point.unitX*sourceWidth/2,height=point.unitY*sourceHeight;
      if(half<.8||point.x+half<0||point.x-half>w||point.y-height>h||point.y<0)continue;
      const {x,y,nearFade:alpha,depth}=point,top=y-height;
      worldDepth=streetBlend?depth:depth-(bag.progress&255)-256;worldOrder=90;
      const rect=(left,high,right,bottom,color)=>drawQuad([[left,high],[right,high],[right,bottom],[left,bottom]],
        [...color,alpha],undefined,false,0,undefined,depth);
      const pulse=.73+.20*Math.sin((state.tick??0)*.085+bag.progress*.008);
      const glowX=Math.max(6,point.unitX*43),glowY=Math.max(2.5,point.unitY*12);
      const glowPoint=(angle,scale)=>[x+Math.cos(angle)*glowX*scale,y+Math.sin(angle)*glowY*scale];
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8,b=a+Math.PI/8;
        for(const [outer,inner,opacity] of [[1.21,1,.17],[1,.87,.85],[.87,0,.15]])
          drawQuad([glowPoint(a,outer),glowPoint(b,outer),glowPoint(b,inner),glowPoint(a,inner)],
            [1,.58,.14,opacity*pulse*alpha],undefined,false,0,undefined,depth+.3);
      }
      const beamTop=top-height*1.85;
      drawQuad([[x-half*.2,beamTop],[x+half*.2,beamTop],[x+glowX*.57,y],[x-glowX*.57,y]],
        [1,.64,.19,.26*pulse*alpha],undefined,false,0,undefined,depth+.28);
      drawQuad([[x-half*.14,beamTop+height*.48],[x+half*.14,beamTop+height*.48],[x+half*.36,y],[x-half*.36,y]],
        [1,.77,.34,.40*pulse*alpha],undefined,false,0,undefined,depth+.27);
      drawQuad([[x-half*1.2,y-height*.09],[x+half*1.2,y-height*.09],[x+half,y+height*.12],[x-half,y+height*.12]],
        [.03,.04,.04,.52*alpha],undefined,false,0,undefined,depth+.2);
      rect(x-half*.31,top-height*.21,x+half*.31,top-height*.1,[.13,.14,.16]);
      rect(x-half*.31,top-height*.1,x-half*.20,top,[.08,.09,.1]);
      rect(x+half*.20,top-height*.1,x+half*.31,top,[.08,.09,.1]);
      drawQuad([[x-half*.86,top],[x+half*.8,top],[x+half,y],[x-half,y]], [.04,.045,.052,alpha],undefined,false,0,undefined,depth);
      rect(x-half*.78,top+height*.21,x+half*.72,top+height*.32,[.22,.23,.25]);
      lootMarker(x,top-height*.33,Math.max(3,Math.min(13,half*.56)),alpha,depth-.25);
    }
    worldOrder=0;
    // A vertical billboard extends in front of its anchor. Its lowest visible
    // pixel (rear tyre, shadow or bumper) must sit on top of the depth-tested deck.
    const surfaceDepth=(point,lowest)=>{
      const horizon=(90+scene.skylineLift)*scene.sy;
      const anchorHeight=Math.max(1,point.y-horizon);
      return this.depthOrigin+(point.depth-this.depthOrigin)*anchorHeight/Math.max(anchorHeight,lowest-horizon)-2;
    };
    // The native clip limit belongs to nearer rows. A contact shadow disappears
    // when its tyre is behind that crest. Visible tyres and shadows extend a few
    // pixels ahead of their anchor, so use their native draw order on the near slope.
    const behindCrest=point=>nearCrests&&point.y>nearCrests[point.sourceNode.viewIndex]+.5;
    const actors=(state.rivals??[]).map(rival=>({roadRoute:rival.fall.fallState?(rival.riderRoadRoute??rival.fall.roadRoute??rival.roadRoute):rival.roadRoute,progress:rival.drawProgress??rival.progress,lateral:rival.drawLateral??rival.lateral,
      slot:rival.slot??3,flags:rival.flags??0,bikeStyle:rival.bikeStyle,scheme:rival.remap,height:rival.drawHeight??0,
      groundHeight:rival.fall.fallState?(rival.riderGroundHeight??0):(rival.bikeGroundHeight??0),
      fallState:rival.fall.fallState,fall:rival.fall,action:rival.ridingAction,heading:rival.drawHeading??rival.motion.pc_motion_heading(),
      leanAngle:rival.motion.pc_motion_lean(),motion:rival.motion,combat:rival.combat,isPolice:rival.isPolice,patrol:rival.isPolice&&Boolean(track.edo||track.custom),
      rawSpeed:rival.core.pc_race_raw_speed(),targeted:state.pursuit?.target!=null&&state.pursuit.target===rival.index,hasLoot:state.loot?.carriers.has(rival.index)}));
    // The detached rider and loose bike have independent descriptors and
    // world positions. Source 0x407a90 hides the bike during mounting.
    for(const rival of state.rivals??[])if((!rival.isPolice||track.custom||track.edo)&&rival.fall.fallState)
      actors.push({looseBike:true,patrol:rival.isPolice,roadRoute:rival.roadRoute,fall:rival.fall,progress:rival.bikeProgress??rival.progress,lateral:rival.bikeLateral??rival.lateral,
        height:rival.bikeHeight??0,groundHeight:rival.bikeGroundHeight??0,heading:rival.motion.pc_motion_heading(),leanAngle:0,motion:rival.motion,
        bikeStyle:rival.bikeStyle,scheme:rival.remap});
    let originalMarshal=false;
    for(const object of state.worldActors??[]){
      const world=originalStartPresentation(object,assets.startProgress,assets.spectatorCast,motionTick);
      originalMarshal ||= Boolean(world.model?.startMarshal);
      actors.push({world,roadRoute:world.roadRoute,progress:world.progress,lateral:world.lateral,
        height:world.height??0,heading:world.heading??0,impact:world.starterImpact});
    }
    for(const person of [...(assets.startCrowd??[]),...(assets.squarePeople??[])]){
      if(person.progress<scene.cameraProgress||person.progress>scene.cameraProgress+32*256)continue;
      const world=assets.nycImpacts?.world(person,false,motionTick)??reserveManhattanRaceLanes(person,track.custom);
      if(originalMarshal&&world.model.startMarshal)continue;
      if(world.progress<scene.cameraProgress||world.progress>scene.cameraProgress+32*256)continue;
      actors.push({world,roadRoute:world.roadRoute,progress:world.progress,lateral:world.lateral,
        height:world.height,heading:world.heading,impact:assets.nycImpacts?.angle(person,motionTick)});
    }
    const viewEnd=scene.cameraProgress+32*256;
    const walkers=track.edo&&assets.nycImpacts
      ?assets.nycImpacts.movingPeopleInView(track.variant,scene.cameraProgress,viewEnd)
      :assets.manhattanPedestrians;
    for(const pedestrian of walkers??[]){
      if(pedestrian.progress+pedestrian.travel<scene.cameraProgress||
         pedestrian.progress-pedestrian.travel>viewEnd)continue;
      const world=assets.nycImpacts?.world(pedestrian,true,motionTick)??reserveManhattanRaceLanes(manhattanPedestrianAt(pedestrian,motionTick),track.custom);
      actors.push({world,roadRoute:world.roadRoute,progress:world.progress,lateral:world.lateral,height:world.height,heading:world.heading,impact:assets.nycImpacts?.angle(pedestrian,motionTick)});
    }
    actors.push({isPlayer:true,patrol:Boolean(state.pursuit),roadRoute:state.riderRoadRoute??state.roadRoute,progress:state.rawRiderProgress,lateral:state.rawRiderLateral,
      slot:state.riderSlot,flags:state.riderFlags??0,scheme:state.playerRemap??14,height:state.rawRiderHeight,
      groundHeight:state.fallState?(state.riderGroundHeight??0):(state.bikeGroundHeight??0),
      fallState:state.fallState,fall:assets.playerFall,action:state.riderAction,heading:state.riderHeading??state.heading,leanAngle:state.leanAngle,
      motion:assets.playerMotion,combat:assets.playerCombat,poseDescriptor:state.riderPoseDescriptor});
    if(state.fallState)actors.push({isPlayer:true,patrol:Boolean(state.pursuit),looseBike:true,roadRoute:state.roadRoute,fall:assets.playerFall,progress:state.rawProgress,
      lateral:state.rawLateral,height:state.rawBikeHeight??0,groundHeight:state.bikeGroundHeight??0,heading:state.heading,leanAngle:0,
      motion:assets.playerMotion,scheme:state.playerRemap??14});
    const visibleActors=actors.map(actor=>{
      let project=scene.actor;
      if(track.edo&&actor.looseBike)project=scene.opponent;
      else if(actor.isPlayer)project=scene.rider;
      else if(track.edo&&!actor.world&&!actor.fallState)project=scene.mountedOpponent;
      // Edo's passing subjects share the road perspective, including their
      // painted dimensions and the anchors for feet, tyres and shadows.
      else if(!actor.world||actor.world.kind!=='car')project=scene.opponent;
      else if(actor.world.kind==='car')project=scene.trafficCar;
      return {...actor,project,sourcePoint:project(actor.progress,actor.lateral,actor.height,actor.flags,0x200,actor.roadRoute)};
    }).filter(actor=>actor.sourcePoint)
      .sort((a,b)=>b.sourcePoint.depth-a.sourcePoint.depth);
    let plazaPeople=0;
    const lowerCamera=eastRiver?.id==='manhattan'&&scene.cameraY<195&&
      (state.fallState?state.rawRiderLateral:state.rawLateral)<0;
    for(const actor of visibleActors){
      if(lowerCamera&&!actor.isPlayer&&actor.progress/256>=eastRiver.firstSample+35&&
         actor.progress/256<=eastRiver.lastSample-34&&(actor.lateral>150*256||actor.lateral< -1500*256))continue;
      const sourcePoint=actor.sourcePoint;
      const nycCar=(track.custom||track.edo)&&actor.world?.kind==='car';
      const alpha=actor.isPlayer&&!actor.looseBike?1:sourcePoint.nearFade;
      if(!alpha)continue;
      const tint=opacity(white,alpha);
      // Native actor block n follows road block n-1. The actor list remains
      // sorted by progress within a block (0x438610).
      const edoPerson=track.edo&&actor.world?.kind==='person';
      worldDepth=streetBlend||edoPerson?sourcePoint.depth:sourcePoint.depth-(actor.progress&255)-256;
      const node=sourcePoint.sourceNode;
      worldOrder=100+(node?branchRank(node)*5:0)+
        (node?.sample.sectionKind===5?sourceBarrierActorOrder(node,sourcePoint.sourceLateral,w):2);
      if(actor.world||(actor.isPolice&&!actor.patrol)){
        const view=scene.viewAngles(actor.progress,actor.lateral,actor.heading,0,actor.world?.contact.type??8,actor.roadRoute);
        const modern=nycCar?nycCarFrame(assets.nycCars,actor.world.model?.index,view.viewYaw,actor.world.randomBytes?.[0],actor.world.appearanceId):null;
        const frame=modern??(actor.isPolice?assets.policeFrame({viewYaw:view.viewYaw,rawSpeed:actor.rawSpeed,tick:state.tick,
          action:actor.combat?.active?actor.combat.rows[actor.combat.frame]?.tag:'Ride'}):
          actor.world.kind==='parked-police'?assets.parkedPoliceFrame(actor.world):
            actor.world.model?.startMarshal?(actor.world.fallAge!=null&&actor.world.fallAge<104&&actor.world.model.fallFrames?
              pedestrianFallFrame(actor.world.model.fallFrames,actor.world.fallAge,actor.world.fallSide):
              marshalFrame(actor.world.model,actor.world.action==='Shk'?actor.world.actionTick:state.tick??0)):
            actor.world.model?.nycFrames?nycPersonFrame(actor.world,state.tick??0):
            assets.traffic.sprite(actor.world,{viewYaw:view.viewYaw,tick:state.tick,
              distance:streetBlend===1?0:Math.abs(actor.progress-state.rawProgress)}));
        if(!frame)continue;
        const image=modern?.image??assets.trafficImages?.get(frame.file),flags=frame.flags??0;
        if(!image)continue;
        if(actor.isPolice){
          const shadowImage=assets.policeShadows?.[frame.slot];
          const ground=actor.project(actor.progress,actor.lateral,actor.groundHeight??0,flags,0x200,actor.roadRoute);
          const shadow=riderShadowGeometry(assets.shadowManifest,frame.slot,ground,flags,'cop');
          if(shadow&&shadowImage&&!behindCrest(ground))drawQuad(shadow.points,tint,shadowImage.texture,false,0,shadow.uvs,streetBlend?ground.depth:null);
        }
        const point=actor.project(actor.progress,actor.lateral,actor.height,flags,frame.sourceScale,actor.roadRoute);
        if(!point)continue;
        if((track.custom||edoPerson)&&actor.world?.kind==='person'&&actor.world.model?.nycFrames){
          point.unitX*=NYC_PEDESTRIAN_SCALE;point.unitY*=NYC_PEDESTRIAN_SCALE;
        }
        const mirror=Boolean(frame.mirror||(flags&1)||(actor.world?.fallAge==null&&actor.world?.facingMirror)),sourceX=mirror?frame.canvasWidth-frame.anchorX:frame.anchorX;
        const x=point.x-sourceX*point.unitX,y=point.y-frame.anchorY*point.unitY;
        const width=frame.canvasWidth*point.unitX,height=frame.canvasHeight*point.unitY;
        if(y>=point.clipBottom)continue;
        const bottom=y+height;
        const [left,top,right,base]=frame.uvRect??[0,0,1,1];
        const u0=mirror?right:left,u1=mirror?left:right,v1=top+(base-top)*(bottom-y)/height;
        const texture=actor.world?.kind==='person'&&this.displayQuality!=='original'
          ?image.hdTexture??image.texture:image.texture;
        if(modern&&!behindCrest(point))footShadow(point.x,point.y,width*.92,Math.min(height*.14,11*point.unitY),point.depth,alpha,true);
        if(actor.world?.kind==='person'){
          const lean=Math.sin(actor.impact??0);
          const shadowWidth=(actor.world.model?.startMarshal?point.unitX*31:width*.86)+Math.abs(lean)*height*.77;
          const falling=actor.world.fallAge!=null;
          const center=falling?x+width*.5:point.x;
          if(!behindCrest(point))footShadow(center+lean*height*.44,point.y,shadowWidth,height*.042,point.depth,alpha,falling||Boolean(lean));
        }
        const spriteDepth=bridgeDepth?surfaceDepth(point,bottom):track.edo||track.custom?point.depth:null;
        drawActorQuad(impactCorners([[x,y],[x+width,y],[x+width,bottom],[x,bottom]],point,actor.impact),tint,texture,false,0,
          [[u0,top],[u1,top],[u1,v1],[u0,v1]],spriteDepth);
        if(actor.world?.plaza&&x+width>0&&x<w&&bottom>0&&y<h)plazaPeople++;
        continue;
      }
      let residualLean=0,policeFall=null;
      if(actor.looseBike||actor.fallState){
        const view=scene.viewAngles(actor.progress,actor.lateral,actor.heading,0,actor.looseBike?4:8,actor.roadRoute);
        if(actor.patrol)policeFall=patrolFallFrame(assets,actor,view.viewYaw);
        const cell=policeFall??(actor.looseBike?actor.fall?.bikePose(view):actor.fall?.pose(view));
        if(!cell)continue;
        actor.slot=cell.slot;actor.flags=cell.flags;
      }else{
        const view=scene.viewAngles(actor.progress,actor.lateral,actor.heading,actor.leanAngle,8,actor.roadRoute);
        const cell=actor.poseDescriptor?selectRidingCell({groups:assets.actionData.groups,
          ridingActions:{[actor.action]:actor.poseDescriptor}},actor.action,view):
          actor.combat?.pose(view)??selectRidingCell(assets.actionData,actor.action,view);
        if(cell){actor.slot=cell.slot;actor.flags=cell.flags;residualLean=mountedResidualLean(cell,actor.heading);}
      }
      const tuckAnchor=(track.custom||track.edo)&&assets.tt27TuckRear&&actor.isPlayer&&!actor.patrol&&this.riderStyle==='tt27'&&actor.action===3&&actor.slot===252?
        assets.modernRiders?.tt27?.[3]?.anchor:null;
      const shadowSlot=tuckAnchor?3:actor.slot;
      const shadowImage=(policeFall?assets.policeShadows:assets.riderShadows)?.[shadowSlot];
      if(shadowImage){
        const ground=actor.project(actor.progress,actor.lateral,actor.groundHeight??0,actor.flags,0x200,actor.roadRoute);
        const shadow=riderShadowGeometry(assets.shadowManifest,shadowSlot,ground,actor.flags,policeFall?'cop':'rider');
        if(shadow&&!behindCrest(ground)){
          const depth=bridgeDepth||track.edo?surfaceDepth(ground,Math.max(...shadow.points.map(p=>p[1]))):
            streetBlend?ground.depth:null;
          // A road decal can extend nearer than the back wheel. Check
          // terrain occlusion without writing depth over the bike itself.
          drawQuad(shadow.points,tint,shadowImage.texture,false,0,shadow.uvs,depth,0,track.edo?readOnlyDepth:Boolean(depth));
        }
      }
      const closeArt=Math.abs(actor.progress-state.rawProgress)<14*256;
      const sprite=policeFall??(tuckAnchor?assets.tt27TuckRear:null)??modernRiderFrame(assets,this.riderStyle,actor,closeArt)??
        assets.riderArtwork?.[this.riderTextureMode??'hd']?.[actor.slot]??assets.riders?.[actor.slot];
      const anchor=tuckAnchor??sprite?.anchor??assets.riderAnchors?.[actor.slot];
      if(!sprite||!anchor)continue;
      if(actor.isPlayer&&!actor.looseBike&&canvas.dataset)Object.assign(canvas.dataset,{riderSlot:String(actor.slot),riderArtwork:actor.patrol?'patrol':tuckAnchor?'tt27-tuck-rear':'atlas',riderTextureHeight:String(sprite.height??anchor.height),riderWorldHeight:String(anchor.height)});
      const point=actor.project(actor.progress,actor.lateral,actor.height,actor.flags,0x200,actor.roadRoute);
      if(!point)continue;
      const flip=Boolean(actor.flags&1)&&!sprite.handledMirror;
      const sourceX=flip?anchor.width-anchor.x:anchor.x;
      const left=point.x-sourceX*point.unitX,top=point.y-anchor.y*point.unitY;
      const spriteWidth=anchor.width*point.unitX,spriteHeight=anchor.height*point.unitY;
      if(top>=point.clipBottom)continue;
      const bottom=top+spriteHeight;
      const rotation=residualLean?riderSpriteRotation(actor.motion,residualLean):{sin:0,cos:1};
      const rotate=(x,y)=>{
        const dx=(x-point.x)/scene.sx,dy=(y-point.y)/scene.sy;
        return [point.x+(rotation.cos*dx-rotation.sin*dy)*scene.sx,
          point.y+(rotation.sin*dx+rotation.cos*dy)*scene.sy];
      };
      const spriteDepth=bridgeDepth||track.edo&&!behindCrest(sourcePoint)?surfaceDepth(point,bottom):
        (track.edo||streetBlend||behindCrest(sourcePoint))?point.depth-.5:null;
      // Only atlas-backed mounted racers use these measured frame coordinates.
      const style=tuckAnchor?'tt27':sprite.style;
      const tyre=style&&!actor.patrol&&!actor.fallState&&!actor.looseBike?
        rearTyreParameters(sprite,tuckAnchor?3:actor.slot,style,actor.isPlayer?state.rawProgress:actor.progress,
          actor.isPlayer?state.rawSpeed:actor.rawSpeed,actor.action===3&&!actor.combat?.active,track.custom?.metresPerSample):null;
      drawActorQuad([rotate(left,top),rotate(left+spriteWidth,top),rotate(left+spriteWidth,bottom),rotate(left,bottom)],
        tint,sprite.texture,sprite.indexed!==false,actor.scheme,riderFrameUV(sprite,flip),spriteDepth,tyre?rearTyreMaterial:0,Boolean(spriteDepth),tyre);
      if(actor.patrol&&sprite.beacons&&spriteHeight>scene.sy*4&&!actor.fallState&&!actor.looseBike){
        const phase=(motionTick%48)/6|0;
        if(phase%2===0){
          const side=phase<4?0:1,[u,v]=sprite.beacons[side];
          const x=left+(flip?1-u:u)*spriteWidth,y=top+v*spriteHeight;
          const rx=Math.max(scene.sx*.47,spriteHeight*.026),ry=rx*.55;
          const flash=(radius,color)=>drawActorQuad([rotate(x-rx*radius,y-ry*radius),rotate(x+rx*radius,y-ry*radius),
            rotate(x+rx*radius,y+ry*radius),rotate(x-rx*radius,y+ry*radius)],color,undefined,false,0,undefined,
            track.edo?spriteDepth-.5:bridgeDepth?surfaceDepth(point,bottom)-.5:(streetBlend||behindCrest(sourcePoint))?point.depth-1:null);
          flash(1.3,side?[.05,.47,1,alpha]:[1,.09,.13,alpha]);
          flash(.56,[.98,.98,1,alpha]);
        }
      }
      if(actor.targeted&&!actor.fallState&&spriteHeight>5){
        const x=point.x,y=top-6,d=Math.max(8,Math.min(16,spriteWidth*.45));
        const marker=(r,c)=>drawQuad([[x-r,y-r],[x+r,y-r],[x,y],[x,y]],c,undefined,false,0,undefined,point.depth-.7);
        marker(d+2,[.12,.04,.07,alpha]);
        const danger=state.pursuit.phase==='warning'||state.pursuit.phase==='counter';
        marker(d,danger?[1,.63,.06,alpha]:state.pursuit.inRange?[.13,.9,1,alpha]:[1,.16,.17,alpha]);
      }
      if(actor.hasLoot&&!actor.fallState&&spriteHeight>10)
        lootMarker(point.x,top-5,Math.min(11,Math.max(4,spriteWidth*.24)),alpha,point.depth-.6);
    }
    if(sunlight){
      // Use exactly the same road seams as the driving surface. Draw into
      // street paint before opaque facades, pedestrians and motorcycles.
      flatGround=!!track.custom;
      for(let n=0;n<24;n++){
        const a=points[n],b=points[n+1];
        if(!a.roadVisible||nycBridgeAt(track.custom,a.index))continue;
        const extent=track.edo?780:1050;
        const corners=[],uv=[],depths=[];
        for(const [node,x] of [[b,-extent],[b,extent],[a,extent],[a,-extent]]){
          const p=scene.project(node.worldX+x,node.worldY,node.depth);
          if(!p)break;
          const clip=track.edo?Math.max(0,274-node.depth)/256:0;
          corners.push([p.x,p.y]);uv.push(streetUV(node.index+clip,x,sunlight.first));
          depths.push((p.eyeDepth??node.depth)-1);
        }
        if(corners.length!==4)continue;
        worldDepth=a.depth-(track.edo ? .25 : 256);worldOrder=85;
        drawQuad(corners,[1,1,1,(track.edo ? .48 : .42)*Math.min(1,(24-n)/10)],
          sunlight.texture,false,0,uv,depths,0,readOnlyDepth);
      }
      flatGround=false;
    }
    if(track.edo&&sunlight)riverPetals(scene,motionTick,(corners,tint,depth)=>{
      worldDepth=depth;worldOrder=25;
      drawQuad(corners,tint,this.white,false,0,undefined,depth,0,readOnlyDepth);
    });
    const sortCommands=(a,b)=>b.depth-a.depth||a.order-b.order;
    worldCommands.sort(sortCommands);
    groundCommands.sort(sortCommands);
    underDeckCommands.sort(sortCommands);
    this.collectingFrame=true;
    if(track.custom&&canvas.dataset)canvas.dataset.manhattanPedestrians=String(plazaPeople);
    if(groundCommands.length||underDeckCommands.length){
      const backdrop=worldCommands.shift();
      if(backdrop)this.quad(...backdrop.args);
      for(const command of underDeckCommands)this.quad(...command.args);
      if(bridgeDepth){
        // Geographic background distances and native road depths use
        // different camera projections. Start a fresh depth pass for the deck.
        this.collectingFrame=false;
        this.flush();
        g.clear(g.DEPTH_BUFFER_BIT);
        this.collectingFrame=true;
      }
      for(const command of groundCommands)this.quad(...command.args);
      // Street paint is composed in painter order. Write the solid terrain
      // to the depth buffer before drawing the buildings beyond a hill.
      if(hillVisible){
        let previous;
        const terrainRow=(left,right,depth)=>{
          const row=[left,right].map(p=>[p.x,p.y,(p.eyeDepth??depth)+2]);
          if(previous){
            const strip=[row[0],row[1],previous[1],previous[0]];
            this.quad(strip,[1,1,1,0],this.white,false,0,undefined,strip.map(p=>p[2]));
          }
          previous=row;
        };
        // Use the same parcel width as the far street ground. One shared
        // edge per station keeps the mask continuous across the view ranges.
        for(const node of points){
          const edge=x=>scene.project(node.worldX+x,node.worldY,node.depth);
          terrainRow(edge(node.sample.innerLeft-7500),edge(node.sample.innerRight+7500),node.depth);
        }
        for(const {far} of scene.farStreetRows)
          terrainRow(far.point(far.primary[0]-7500,0),far.point(far.primary[1]+7500,0),far.depth);
      }
    }
    for(const command of worldCommands)this.quad(...command.args);
    for(const args of edoActorQuads)this.quad(...args);
    this.drawDashboard(state,assets);
    this.collectingFrame=false;
    this.flush();
    assets.plotFacades?.endFrame?.();
    if(track.custom?.loop)assets.plotFacades?.prewarm?.(scene.cameraProgress/256);
  }
  drawDashboard(state,assets){
    if(this.riderStyle&&this.riderStyle!=='classic')return;
    const {w,h}=this;
    if(assets.dash){
      const highRes=this.raceResolution?.hiRes??true;
      const dash=!highRes&&assets.dashLow?assets.dashLow:assets.dash;
      const dashHeight=h*(dash.height??119)/(dash===assets.dashLow?240:480);
      const meter=highRes?assets.meterHigh:assets.meterLow;
      if(meter&&state.hudMeters){
        const sx=w/(highRes?640:320),sy=h/(highRes?480:240);
        for(const {x,y,left,top,right,bottom} of sourceHUDMeterBlits(state.hudMeters,{highRes})){
          const x0=x*sx,y0=y*sy,x1=(x+right-left)*sx,y1=(y+bottom-top)*sy;
          const u0=left/meter.width,u1=right/meter.width,v0=top/meter.height,v1=bottom/meter.height;
          this.quad([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],[1,1,1,1],
            meter.texture,false,0,[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]);
        }
      }
      this.sprite(dash,0,h-dashHeight,w,dashHeight);
      if(assets.playerMotion?.pc_motion_sine&&assets.playerMotion?.pc_motion_cosine){
        const sx=w/(highRes?640:320),sy=h/(highRes?480:240);
        for(const needle of sourceHUDNeedles(assets.playerMotion,state,{highRes})){
          const corners=sourceHUDNeedleQuad(needle,sx,sy);
          if(corners)this.quad(corners,needle.color);
        }
      }
    }
  }
}
