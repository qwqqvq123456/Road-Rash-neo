// Convert ONLY original exported indexed mip bytes. There is no resampling,
// generated mip, lighting estimate or browser-size-dependent color change.
export function sceneryMipRGBA(level,bundle,palette,{transparentZero=false}={}){
  if(!(bundle instanceof Uint8Array)||!(palette instanceof Uint8Array)||palette.length!==1024)
    throw new TypeError('Expected original FAM mip bytes and256-entry PC palette');
  const {width,height,byteOffset,byteLength}=level;
  if(!Number.isInteger(width)||width<1||!Number.isInteger(height)||height<1||
    !Number.isInteger(byteOffset)||byteOffset<0||byteLength!==width*height||byteOffset+byteLength>bundle.length)
    throw new RangeError('Original FAM mip extent exceeds exported bundle');
  const rgba=new Uint8Array(byteLength*4);
  for(let i=0;i<byteLength;i++){
    const index=bundle[byteOffset+i],p=index*4,o=i*4;
    rgba[o]=palette[p];rgba[o+1]=palette[p+1];rgba[o+2]=palette[p+2];
    rgba[o+3]=transparentZero&&index===0?0:255;
  }
  return rgba;
}

//448f90 /4431d0: native pause/dialog palette is channel>>1, preserving
// flags. This helper does not invent a daytime/fog/material-light curve.
export function sourceDisplayPalette(palette){
  if(!(palette instanceof Uint8Array)||palette.length!==1024)throw new TypeError('Expected256 RGB+flag entries');
  const result=palette.slice();
  result[0]=result[1]=result[2]=0; //448f90 initializes entry0; raw source stays immutable.
  return result;
}
export function sourceHalfPalette(palette){
  const result=sourceDisplayPalette(palette);
  for(let p=0;p<1024;p+=4){result[p]>>=1;result[p+1]>>=1;result[p+2]>>=1;}
  return result;
}
