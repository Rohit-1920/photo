// Pure canvas rendering, shared by preview and export.
const cache={};const P=d=>cache[d]||(cache[d]=new Path2D(d));
import {BY_ID} from './shapes.js';
export function draw(ctx,img,W,H,shapes,{blend='source-over',sel=null,hide=false}={}){
 ctx.clearRect(0,0,W,H);ctx.drawImage(img,0,0,W,H);if(hide)return;
 for(const s of shapes){const sh=BY_ID[s.v];ctx.save();ctx.globalAlpha=s.op;ctx.globalCompositeOperation=blend;
  ctx.translate(s.x*W,s.y*H);ctx.rotate(s.rot*Math.PI/180);const k=s.size*W/100;ctx.scale(k,k);ctx.translate(-50,-50);
  if(sh.stroke){ctx.strokeStyle=s.color;ctx.lineWidth=6;ctx.lineCap=ctx.lineJoin='round';ctx.stroke(P(sh.d))}else{ctx.fillStyle=s.color;ctx.fill(P(sh.d))}
  ctx.restore()}
 const s=shapes.find(x=>x.id===sel);if(s){ctx.save();ctx.translate(s.x*W,s.y*H);ctx.strokeStyle='#6366f1';ctx.lineWidth=Math.max(2,W/500);
  ctx.setLineDash([8,6]);ctx.beginPath();ctx.arc(0,0,s.size*W*.6,0,7);ctx.stroke();ctx.restore()}
}
