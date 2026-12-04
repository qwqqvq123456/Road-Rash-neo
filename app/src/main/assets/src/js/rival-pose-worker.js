// Keep image decoding, cropping and pixel readback off the racing frame.
const sheets=new Map();
const canvas=new OffscreenCanvas(1,1);
const ctx=canvas.getContext('2d',{willReadFrequently:true});
async function readSheet(url){
  let image=sheets.get(url);
  if(image){sheets.delete(url);sheets.set(url,image);return image;}
  const response=await fetch(url,{signal:AbortSignal.timeout?.(15000)});
  if(!response.ok)throw new Error('Rider sheet '+response.status);
  image=await createImageBitmap(await response.blob());
  sheets.set(url,image);
  if(sheets.size>4){
    const oldest=sheets.keys().next().value;
    sheets.get(oldest).close();sheets.delete(oldest);
  }
  return image;
}

async function sendPose({url,key,x,y,width,height}){
  try{
    const sheet=await readSheet(url);
    canvas.width=width;canvas.height=height;
    ctx.drawImage(sheet,x,y,width,height,0,0,width,height);
    const pixels=ctx.getImageData(0,0,width,height).data.buffer;
    self.postMessage({key,width,height,pixels},[pixels]);
  }catch{self.postMessage({key});}
}

// Serial decoding bounds peak memory and lets neighboring poses share a sheet.
let queue=Promise.resolve();
self.onmessage=event=>{queue=queue.then(()=>sendPose(event.data));};
