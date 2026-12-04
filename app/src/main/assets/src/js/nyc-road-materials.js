// Each lane tile spans one lane and one road section. The painter uses normalized
// road coordinates so turning, changing lane count and crossing a junction keep
// the same marking positions. All color and grain are generated here.
const layouts = [
  [1, 'plain', 128, 32], [2, 'dashed', 128, 32], [3, 'center', 128, 32],
  [4, 'crosswalk', 128, 64], [5, 'center-crosswalk', 128, 64],
  [7, 'side-crosswalk', 64, 32], [8, 'side-dashed', 64, 32],
  [9, 'side-center', 64, 32], [10, 'finish', 128, 32],
];

const asphalt = [86, 81, 93], white = [220, 216, 211], yellow = [218, 182, 60], black = [25, 25, 27];
const tau = Math.PI * 2;

function noise(x, y, seed) {
  let v = Math.imul(x + 23, 0x1f123bb5) ^ Math.imul(y + 53, 0x5f356495) ^ seed;
  v = Math.imul(v ^ (v >>> 15), 0x2c1b3c6d);
  return ((v ^ (v >>> 12)) >>> 0) / 4294967296;
}

function aggregate(u, v, columns, rows, seed) {
  const x = u * columns, y = v * rows;
  const i = Math.floor(x), j = Math.floor(y);
  const s = x - i, t = y - j;
  const sample = (dx, dy) => noise((i + dx) % columns, (j + dy) % rows, seed);
  return (1 - t) * ((1 - s) * sample(0, 0) + s * sample(1, 0))
    + t * ((1 - s) * sample(0, 1) + s * sample(1, 1)) - .5;
}

// The side street uses the axis across the rider's line of travel.
function stripe(layout, u, v) {
  switch (layout) {
    case 'dashed': return u < .052 && v < .40 ? white : null;
    case 'center': return u < .037 || (u > .086 && u < .12 && (v + .18) % 1 < .53) ? yellow : null;
    case 'edo-center': return u < .043 ? [215,157,65] : null;
    case 'crosswalk':
    case 'center-crosswalk':
      if (v < .066 || (v > .54 && v < .606)) return white;
      if (v >= .82) return stripe(layout === 'crosswalk' ? 'dashed' : 'center', u, (v - .82) / .5);
      return null;
    case 'side-crosswalk': return (u + .445) % .5 < .066 ? white : null;
    case 'side-dashed': return v > .87 && u > .045 && u < .48 ? white : null;
    case 'side-center': return v > .87 || (v > .63 && v < .74 && (u + .09) % .4 < .235) ? yellow : null;
    case 'finish': return (Math.floor(u * 8) + Math.floor(v * 4)) % 2 ? white : black;
    default: return null;
  }
}

function lanePixels(layout, width, height, phase=0) {
  const pixels = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = (x + .5) / width, v = (y + .5) / height;
      const stone = noise(x, y, 9263), speck = noise(x, y, 1717);
      const undulation = aggregate(u, v, 7, 3, 729) * 8;
      const grain = undulation + aggregate(u, v, 51, 15, 3227) * 8 + (stone - .5) * 12;
      const wheelTracks = -2.6 * Math.cos(2 * tau * (u - .26));
      // Irregular, metre-scale patches give the rider a passing reference
      // between lane dashes. Fade to the shared surface at every tile edge.
      const fade=Math.min(1,u*14,(1-u)*14,v*10,(1-v)*10);
      const repairs=phase?fade*(aggregate(u,v,6,9,phase)*20+
        Math.max(0,aggregate(u,v,13,21,phase+19)-.13)*27):0;
      const shade = grain + wheelTracks + (speck > .965 ? 5 : 0) + repairs;
      const paint = stripe(layout, u, v);
      const coverage = paint ? .97 - .05 * stone - (speck > .97 ? .21 : 0) : 0;
      const offset = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) {
        const pavement = asphalt[c] + shade;
        pixels[offset + c] = Math.round(paint ? pavement + (paint[c] - pavement) * coverage : pavement);
      }
      pixels[offset + 3] = 255;
    }
  }
  return pixels;
}

// Continues the Japanese approach lane's unmarked aggregate across the
// intersection. One repetition is one lane wide and one road section long.
export function edoJunctionRoad(renderer,lanes){
  const tileWidth=128,tileHeight=32,width=lanes*tileWidth,height=6*tileHeight;
  const lane=lanePixels('plain',tileWidth,tileHeight);
  const pixels=new Uint8Array(width*height*4);
  for(let y=0;y<height;y++){
    const zebra=y>=13&&y<32||y>=height-32&&y<height-13;
    for(let x=0;x<width;x++){
      const i=4*(y*width+x),sample=4*((y%tileHeight)*tileWidth+x%tileWidth);
      const crossing=zebra&&x%32>=8&&x%32<24&&x>8&&x<width-8;
      const stop=y>=4&&y<6&&x>6&&x<width/2-4||
        y>=height-6&&y<height-4&&x>width/2+4&&x<width-6;
      const coverage=(crossing||stop) ? .94-noise(x,y,9263)*.10 : 0;
      for(let c=0;c<3;c++)pixels[i+c]=Math.round(lane[sample+c]+(white[c]-lane[sample+c])*coverage);
      pixels[i+3]=255;
    }
  }
  const texture=renderer.texture(pixels,width,height);renderer.setTextureDetail(texture,0,true);
  return {texture};
}

// Average both the aggregate and the lane paint at distance so the white and
// yellow marks keep their coverage as a hill recedes into the screen.
function halfSize(pixels, width, height) {
  const w = width >> 1, h = Math.max(1, height >> 1);
  const result = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const nextRow = Math.min(2 * y + 1, height - 1) * width;
    for (let x = 0; x < w; x++) {
      const i = (2 * y * width + 2 * x) * 4, j = (nextRow + 2 * x) * 4;
      for (let c = 0; c < 4; c++) {
        result[(y * w + x) * 4 + c] = Math.round((pixels[i+c] + pixels[i+4+c] + pixels[j+c] + pixels[j+4+c]) * .25);
      }
    }
  }
  return result;
}

export function nycRoadMaterials(renderer, baseRoads,{japaneseMarkings=false}={}) {
  const roads = new Map(baseRoads);
  function material(layout,width,height,phase){
    let w = width, h = height, pixels = lanePixels(layout, w, h, phase);
    const levels = [];
    while (w >= 2) {
      const texture = renderer.texture(pixels, w, h);
      levels.push({ texture, width: w, height: h });
      if (w === 2) break;
      pixels = halfSize(pixels, w, h);
      w >>= 1;
      h = Math.max(1, h >> 1);
    }
    renderer.worldTextureMips.set(levels[0].texture, { metadata: { width, height, levels: levels.length }, levels });
    return levels[0];
  }
  for (const [id, layout, width, height] of layouts) {
    const paint=japaneseMarkings&&id===3?'edo-center':layout;
    const base=material(paint,width,height,0);
    if(japaneseMarkings&&id<=3){
      base.phases=[839,1801,5623,6143].map(phase=>material(paint,width,height,phase));
    }
    roads.set(id,base);
  }
  roads.set(6, roads.get(1)); // Unmarked junction and outer lane share the same asphalt.
  return roads;
}
