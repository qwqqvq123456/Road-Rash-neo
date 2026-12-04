// Motion in the continuous UV space of a complete LED screen. Alpha in these
// campaign textures stores label coverage; RGB is the unlettered photograph.
export const billboardShader = `
uniform float adSeconds;

float pulseBand(float x, float center, float width) {
  return 1.0-smoothstep(0.0,width,abs(x-center));
}

vec3 fizz(vec2 uv, float aspect, float t) {
  vec2 p=uv*vec2(aspect,1.0)*7.0;
  float column=floor(p.x);
  p.y+=t*(0.68+0.38*fract(column*0.618))+column*3.14;
  vec2 cell=floor(p), local=fract(p);
  float seed=fract(dot(cell,vec2(0.417,0.632)));
  vec2 center=vec2(0.27+0.45*seed,0.48+0.14*sin(cell.x+t));
  vec2 delta=local-center;
  float radius=0.09+0.12*seed;
  float body=length(delta);
  float rim=pulseBand(body,radius,0.045);
  float glint=1.0-smoothstep(0.012,0.065,length(delta+vec2(radius*0.45)));
  return vec3(0.40,0.86,1.0)*(0.30*rim+0.62*glint);
}

vec4 billboardPixel(sampler2D image, vec2 uv, vec2 dx, vec2 dy) {
  int spot=int(-paint.y);
  float t=adSeconds+float(spot)*1.39;
  float aspect=float(textureSize(image,0).x)/float(textureSize(image,0).y);
  float wave=sin(t*0.93);
  vec2 anchor=vec2(0.58,0.50), travel=vec2(0.0);
  float zoom=1.05+0.036*wave;
  if(spot==3){
    zoom=1.12+0.085*sin(t*0.88);
    travel.x=0.028*sin(t*0.76);
  } else if(spot==5 || spot==7 || spot==9){
    zoom=1.13+0.065*sin(t*0.81);
    travel=vec2(0.032*sin(uv.y*5.0-t*1.45),0.025*cos(t*0.83));
  } else if(spot==6){
    anchor=vec2(0.77,0.42);
    zoom=1.15+0.105*sin(t*0.52);
  }
  if(spot==8){
    zoom=1.10+0.035*sin(t*.71);
    travel=vec2(.022*sin(t*1.6+uv.y*6.0),.023*cos(t*.74));
  }
  vec2 photoUV=anchor+(uv-anchor)/zoom+travel;
  vec3 rgb=textureGrad(image,photoUV,dx/zoom,dy/zoom).rgb;

  if(spot==1){
    // Theatre followspots travel across the performer from opposite wings.
    float beam=uv.x+0.25*uv.y;
    float key=pulseBand(beam,0.64+0.63*sin(t*0.9),0.27);
    float fill=pulseBand(beam,0.64-0.45*cos(t*0.7),0.13);
    rgb=rgb*(0.77+0.30*key)+vec3(0.42,0.17,0.075)*key+vec3(0.13,0.05,0.09)*fill;
  } else if(spot==2){
    rgb+=fizz(uv,aspect,t);
  } else if(spot==3){
    float tracer=fract(uv.x*0.7+uv.y*0.39-t*0.23);
    rgb+=vec3(0.32,0.11,0.55)*pulseBand(tracer,0.4,0.085);
  } else if(spot==4){
    // The meter is integral to the sound campaign and follows the beat.
    float bar=uv.x*44.0;
    float level=0.05+0.16*abs(sin(floor(bar)*0.45+t*3.1)*cos(floor(bar)*0.18-t*2.2));
    float barMask=smoothstep(0.0,0.12,fract(bar))*(1.0-smoothstep(0.75,0.90,fract(bar)));
    rgb+=vec3(0.22,0.62,0.94)*barMask*smoothstep(1.0-level,1.015-level,uv.y);
  } else if(spot==5 || spot==7 || spot==9){
    float hem=uv.y+0.11*sin(4.0*uv.x+2.0*uv.y-t*0.9);
    float fold=pulseBand(fract(hem-t*0.15),0.47,0.14);
    rgb=rgb*(0.92+fold*0.29)+vec3(0.18,0.034,0.042)*fold;
  } else if(spot==6){
    float glow=pulseBand(uv.y+0.10*uv.x,0.48+0.28*sin(t*0.57),0.32);
    rgb=mix(rgb,rgb*vec3(0.92,1.03,1.12)+vec3(0.055,0.038,0.04),glow);
  }
  if(spot==8){
    float gleam=pulseBand(fract(uv.y+.16*uv.x+t*.13),.5,.14);
    float gold=smoothstep(.05,.40,rgb.r-rgb.b);
    rgb+=vec3(.27,.16,.025)*gleam*gold;
  }
  vec3 typeColor=spot==9?vec3(.22,.035,.14):vec3(1.0,.965,.91);
  float ink=clamp((1.0-textureGrad(image,uv,dx,dy).a)*(255.0/159.0),0.0,1.0);
  return vec4(mix(rgb,typeColor,ink),1.0);
}
`;
