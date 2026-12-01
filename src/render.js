// Centralised composition rendering: preview AND export both go through render().
import {BY_ID} from './shapes.js';
const cache={};const P=d=>cache[d]||(cache[d]=new Path2D(d));
const ASPECT={portrait:4/5,landscape:3/2,square:1};
export const cropOf=(c,img)=>c.crop||{x:0,y:0,w:img.naturalWidth,h:img.naturalHeight};
export const aspectOf=(c,img)=>{if(ASPECT[c.canvas])return ASPECT[c.canvas];const k=cropOf(c,img);return k.w/k.h};
// Canvas pixel size for a given long edge.
export function dims(c,img,long){const a=aspectOf(c,img);return a>=1?[Math.round(long),Math.round(long/a)]:[Math.round(long*a),Math.round(long)]}
// Photo / plain rectangles. comp.ratio = share of the FIRST section (left or top).
export function sections(c,W,H){
 if(!c.split)return{photo:{x:0,y:0,w:W,h:H},plain:null};
 const f=c.ratio,v=c.vertical;
 const a=v?{x:0,y:0,w:W*f,h:H}:{x:0,y:0,w:W,h:H*f},b=v?{x:W*f,y:0,w:W*(1-f),h:H}:{x:0,y:H*f,w:W,h:H*(1-f)};
 return c.photoFirst?{photo:a,plain:b}:{photo:b,plain:a}}
// Cover-fit geometry of the cropped photo inside its section (with zoom).
export function geom(c,img,W,H){
 const r=sections(c,W,H).photo,k=cropOf(c,img),s=Math.max(r.w/k.w,r.h/k.h)*(c.zoom||1),dw=k.w*s,dh=k.h*s;
 return{r,k,dw,dh,ox:Math.max(0,dw-r.w),oy:Math.max(0,dh-r.h)}}
// Canvas long edge that keeps the photo at its native resolution (capped).
export function origLong(c,img){
 const a=aspectOf(c,img),k=cropOf(c,img),r=sections(c,1,1/a).photo,z=c.zoom||1;
 const W=Math.max(k.w/r.w,k.h/r.h)*z;return Math.min(8192,Math.max(800,Math.round(Math.max(W,W/a))))}
export function render(ctx,img,W,H,{shapes=[],comp,blend='source-over',sel=null,hide=false}){
 ctx.clearRect(0,0,W,H);
 if(comp.split){ctx.fillStyle=comp.bg;ctx.fillRect(0,0,W,H)}
 const {r,k,dw,dh}=geom(comp,img,W,H);
 const ax=comp.flipH?1-comp.ax:comp.ax,ay=comp.flipV?1-comp.ay:comp.ay,cx=r.x+r.w/2,cy=r.y+r.h/2;
 ctx.save();ctx.beginPath();ctx.rect(r.x,r.y,r.w,r.h);ctx.clip();
 ctx.translate(cx,cy);ctx.scale(comp.flipH?-1:1,comp.flipV?-1:1);ctx.translate(-cx,-cy);
 ctx.drawImage(img,k.x,k.y,k.w,k.h,r.x-(dw-r.w)*ax,r.y-(dh-r.h)*ay,dw,dh);ctx.restore();
 if(hide)return;
 for(const s of shapes){const sh=BY_ID[s.v];ctx.save();ctx.globalAlpha=s.op;ctx.globalCompositeOperation=blend;
  ctx.translate(s.x*W,s.y*H);ctx.rotate(s.rot*Math.PI/180);const q=s.size*W/100;ctx.scale(q,q);ctx.translate(-50,-50);
  if(sh.stroke){ctx.strokeStyle=s.color;ctx.lineWidth=6;ctx.lineCap=ctx.lineJoin='round';ctx.stroke(P(sh.d))}else{ctx.fillStyle=s.color;ctx.fill(P(sh.d))}
  ctx.restore()}
 const s=shapes.find(x=>x.id===sel);
 if(s){ctx.save();ctx.translate(s.x*W,s.y*H);ctx.strokeStyle='#6366f1';ctx.lineWidth=Math.max(2,W/500);ctx.setLineDash([8,6]);ctx.beginPath();ctx.arc(0,0,s.size*W*.6,0,7);ctx.stroke();ctx.restore()}
}
