// Shared effective rolling radius in metres. Eight repeating tread groups per revolution.
const treadPitch = 2 * Math.PI * .31 / 8;
export function rearTreadPhase(progress, metresPerSample = 4.8768) {
  const cycles = (progress / 256) * metresPerSample / treadPitch;
  return cycles - Math.floor(cycles);
}

// A repeating height map of staggered sport-tyre grooves. One tile serves
// every mounted pose. Its mipmaps average the grooves on distant rivals.
export function createRearTread(renderer){
  const width=64,height=96,pixels=new Uint8Array(width*height*4);
  for(let row=0;row<height;row++)for(let col=0;col<width;col++){
    const x=(col+.5)/width*2-1,shoulder=Math.abs(x),v=(row+.5)/height;
    const sweep=.32*shoulder+.09*shoulder*shoulder;
    const phase=v+sweep+(x<0?.19:0);
    const line=phase-Math.floor(phase+.5);
    const channel=Math.exp(-((line/.122)**2));
    const lip=Math.exp(-(((line-.16)/.069)**2));
    const centreFade=Math.min(1,shoulder*5+.40);
    const heightValue=.64+centreFade*(.31*lip-.57*channel)+.065*Math.cos(2*Math.PI*phase);
    const i=4*(row*width+col);
    pixels[i]=pixels[i+1]=pixels[i+2]=Math.round(255*heightValue);
    pixels[i+3]=255;
  }
  const gl=renderer.gl,texture=renderer.texture(pixels,width,height);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  return texture;
}
