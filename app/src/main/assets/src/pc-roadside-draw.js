// Static objects share the original actor projection and row-depth queue.
export function roadsideSpriteGeometry(record,point,image){
 if(!point||!image)return null;
 const world=record.worldHeight!=null;
 const width=world?record.worldWidth/2*point.unitX:(record.canvasWidth??image.width)*point.unitX;
 const height=world?record.worldHeight/2*point.unitY:(record.canvasHeight??image.height)*point.unitY;
 const canvasWidth=record.canvasWidth??image.width,sourceX=record.anchorX??canvasWidth/2;
 const anchorX=world?(record.anchorX??.5)*width:(record.mirror?canvasWidth-sourceX:sourceX)*point.unitX;
 const anchorY=world?height:(record.anchorY??record.canvasHeight??image.height)*point.unitY;
 const x=point.x-anchorX,y=point.y-anchorY;
 if(y>=point.clipBottom||width<=0||height<=0)return null;
 return {corners:[[x,y],[x+width,y],[x+width,y+height],[x,y+height]],uv:record.mirror?[[1,0],[0,0],[0,1],[1,1]]:undefined};
}
