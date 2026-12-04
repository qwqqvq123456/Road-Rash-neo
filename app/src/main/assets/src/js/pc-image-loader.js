// One bounded queue for all images owned by a renderer, including course
// changes. Fetch complete bytes before decoding so failed transfers can be
// retried with a fresh response instead of a failed HTMLImage cache entry.
export class PCImageLoader {
  constructor({limit=4,timeoutMs=10000,fetchImage=(...args)=>fetch(...args),createImage=()=>new Image(),
    createURL=blob=>URL.createObjectURL(blob),revokeURL=url=>URL.revokeObjectURL(url)}={}){
    this.limit=limit;this.timeoutMs=timeoutMs;this.fetchImage=fetchImage;this.createImage=createImage;
    this.createURL=createURL;this.revokeURL=revokeURL;this.active=0;this.waiting=[];
  }
  async load(url){
    if(this.active>=this.limit)await new Promise(resolve=>this.waiting.push(resolve));
    else this.active++;
    try{
      for(let attempt=0;attempt<3;attempt++){
        const controller=new AbortController();let timer,objectURL,image;
        try{
          const requestURL=attempt?url+(url.includes('?')?'&':'?')+'image_retry='+attempt:url;
          const read=async()=>{
            const response=await this.fetchImage(requestURL,{signal:controller.signal,cache:attempt?'reload':'default'});
            if(!response.ok){
              const error=new Error(url+' 图像请求失败：HTTP '+response.status);
              error.noRetry=response.status>=400&&response.status<500&&response.status!==408&&response.status!==429;
              throw error;
            }
            const blob=await response.blob();
            if(controller.signal.aborted)throw new Error(url+' 图像读取超时');
            objectURL=this.createURL(blob);image=this.createImage();
            // onload verifies a usable image without the intermittent decode()
            // rejection observed for valid tiny PNGs in the in-app browser.
            return await new Promise((resolve,reject)=>{
              image.onload=()=>image.naturalWidth>0&&image.naturalHeight>0?resolve(image):reject(new Error(url+' 图像尺寸无效'));
              image.onerror=()=>reject(new Error(url+' 图像解码失败'));
              image.src=objectURL;
            });
          };
          return await Promise.race([read(),new Promise((_,reject)=>{
            timer=setTimeout(()=>{reject(new Error(url+' 图像读取超时'));controller.abort();},this.timeoutMs);
          })]);
        }catch(error){
          controller.abort();if(image)image.src='';
          if(error.noRetry)throw error;
          if(attempt===2)throw new Error(url.split('?')[0]+' · '+error.message);
        }finally{
          clearTimeout(timer);
          if(image){image.onload=null;image.onerror=null;}
          if(objectURL)this.revokeURL(objectURL);
        }
        await new Promise(resolve=>setTimeout(resolve,150*(attempt+1)));
      }
    }finally{
      const next=this.waiting.shift();if(next)next();else this.active--;
    }
  }
}
