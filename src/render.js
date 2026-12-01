// Centralised composition rendering: preview AND export both go through render().
// Layers: 1 plain bg -> 2 photo -> 3 photo with transparent shape holes -> 4 extracted pieces -> 5 selection guides (preview only).
import {BY_ID} from './shapes.js';
const cache={};const P=d=>cache[d]||(cache[d]=new Path2D(d));
const ASPECT={portrait:4/5,landscape:3/2,square:1};
const CUTW=13; // stroke width (in 100-unit shape space) for line-art shapes when used as cutout masks
const cl=v=>Math.min(1,Math.max(0,v));
export const cropOf=(c,img)=>c.crop||{x:0,y:0,w:img.naturalWidth,h:img.naturalHeight};
export const aspectOf=(c,img)=>{if(ASPECT[c.canvas])return ASPECT[c.canvas];const k=cropOf(c,img);return k.w/k.h};
export function dims(c,img,long){const a=aspectOf(c,img);return a>=1?[Math.round(long),Math.round(long/a)]:[Math.round(long*a),Math.round(long)]}
// comp.ratio = share of the FIRST section (left or top).
export function sections(c,W,H){
 if(!c.split)return{photo:{x:0,y:0,w:W,h:H},plain:null};
 const f=c.ratio,v=c.vertical;
 const a=v?{x:0,y:0,w:W*f,h:H}:{x:0,y:0,w:W,h:H*f},b=v?{x:W*f,y:0,w:W*(1-f),h:H}:{x:0,y:H*f,w:W,h:H*(1-f)};
 return c.photoFirst?{photo:a,plain:b}:{photo:b,plain:a}}
export function geom(c,img,W,H){
 const r=sections(c,W,H).photo,k=cropOf(c,img),s=Math.max(r.w/k.w,r.h/k.h)*(c.zoom||1),dw=k.w*s,dh=k.h*s;
 return{r,k,dw,dh,ox:Math.max(0,dw-r.w),oy:Math.max(0,dh-r.h)}}
export function origLong(c,img){
 const a=aspectOf(c,img),k=cropOf(c,img),r=sections(c,1,1/a).photo,z=c.zoom||1;
 const W=Math.max(k.w/r.w,k.h/r.h)*z;return Math.min(6000,Math.max(800,Math.round(Math.max(W,W/a))))}
// Where a shape's extracted piece lands in the plain section (normalised canvas coords).
// Vertical split: same y, x mapped proportionally into the plain area. Horizontal split: same x, y mapped.
export function destOf(s,c,W,H){
 if(s.pin)return[s.dx,s.dy];
 const{photo:p,plain:q}=sections(c,W,H);if(!q)return[s.x,s.y];
 if(c.vertical)return[(q.x+cl((s.x*W-p.x)/p.w)*q.w)/W,s.y];
 return[s.x,(q.y+cl((s.y*H-p.y)/p.h)*q.h)/H]}

function drawPhoto(c,img,W,H,comp){
 const {r,k,dw,dh}=geom(comp,img,W,H);
 const ax=comp.flipH?1-comp.ax:comp.ax,ay=comp.flipV?1-comp.ay:comp.ay,cx=r.x+r.w/2,cy=r.y+r.h/2;
 c.save();c.beginPath();c.rect(r.x,r.y,r.w,r.h);c.clip();
 c.translate(cx,cy);c.scale(comp.flipH?-1:1,comp.flipV?-1:1);c.translate(-cx,-cy);
 c.drawImage(img,k.x,k.y,k.w,k.h,r.x-(dw-r.w)*ax,r.y-(dh-r.h)*ay,dw,dh);c.restore()}
// Move the context into the shape's local 100x100 space (same transform for holes, pieces and solid mode).
function place(c,s,cx,cy,W){c.translate(cx,cy);c.rotate(s.rot*Math.PI/180);const q=s.size*W/100;c.scale(q,q);c.translate(-50,-50)}
function mask(c,sh){c.fillStyle=c.strokeStyle='#000';if(sh.stroke){c.lineWidth=CUTW;c.lineCap=c.lineJoin='round';c.stroke(P(sh.d))}else c.fill(P(sh.d))}

let LAYER,TILE;
const canvasOf=(c,w,h)=>{c=c||document.createElement('canvas');if(c.width!==w||c.height!==h){c.width=w;c.height=h}return c};
// Cut the photo pixels under the shape's mask out of the untouched photo layer A (small tile, any shape incl. line-art).
function piece(ctx,A,s,sh,W,H,dx,dy){
 const n=Math.ceil(s.size*W*1.5)+8;TILE=TILE||document.createElement('canvas');if(TILE.width<n)TILE.width=TILE.height=n;
 const t=TILE.getContext('2d');t.setTransform(1,0,0,1,0,0);t.globalAlpha=1;t.globalCompositeOperation='source-over';t.clearRect(0,0,TILE.width,TILE.height);
 t.drawImage(A,s.x*W-n/2,s.y*H-n/2,n,n,0,0,n,n);
 t.globalCompositeOperation='destination-in';
 t.save();t.translate(n/2,n/2);t.rotate(s.rot*Math.PI/180);const q=s.size*W/100;t.scale(q,q);t.translate(-50,-50);mask(t,sh);t.restore();
 ctx.globalAlpha=s.op;ctx.drawImage(TILE,0,0,n,n,dx*W-n/2,dy*H-n/2,n,n);ctx.globalAlpha=1}
function ring(ctx,x,y,r,W){ctx.save();ctx.translate(x,y);ctx.strokeStyle='#6366f1';ctx.lineWidth=Math.max(2,W/500);ctx.setLineDash([8,6]);ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.stroke();ctx.restore()}

export function render(ctx,img,W,H,{shapes=[],comp,blend='source-over',sel=null,hide=false,noBg=false}){
 ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,W,H);
 const cut=comp.split&&comp.cutout&&!hide&&shapes.length>0,S=shapes.find(x=>x.id===sel);
 if(!cut){
  if(comp.split&&!noBg){ctx.fillStyle=comp.bg;ctx.fillRect(0,0,W,H)}
  drawPhoto(ctx,img,W,H,comp);if(hide)return;
  for(const s of shapes){const sh=BY_ID[s.v];ctx.save();ctx.globalAlpha=s.op;ctx.globalCompositeOperation=blend;place(ctx,s,s.x*W,s.y*H,W);
   if(sh.stroke){ctx.strokeStyle=s.color;ctx.lineWidth=6;ctx.lineCap=ctx.lineJoin='round';ctx.stroke(P(sh.d))}else{ctx.fillStyle=s.color;ctx.fill(P(sh.d))}ctx.restore()}
  if(S)ring(ctx,S.x*W,S.y*H,S.size*W*.6,W);return}
 // Layer 2: untouched photo kept separately so pieces are extracted BEFORE pixels are removed.
 LAYER=canvasOf(LAYER,W,H);const a=LAYER.getContext('2d');a.setTransform(1,0,0,1,0,0);a.clearRect(0,0,W,H);drawPhoto(a,img,W,H,comp);
 // Layer 3: photo with real transparent holes (destination-out with each shape's exact path).
 ctx.drawImage(LAYER,0,0);ctx.save();ctx.globalCompositeOperation='destination-out';
 for(const s of shapes){ctx.save();place(ctx,s,s.x*W,s.y*H,W);mask(ctx,BY_ID[s.v]);ctx.restore()}ctx.restore();
 // Layer 1: plain background shows through the holes.
 if(!noBg){ctx.globalCompositeOperation='destination-over';ctx.fillStyle=comp.bg;ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='source-over'}
 // Layer 4: extracted pieces, same size/rotation, moved to the plain section.
 for(const s of shapes){const[dx,dy]=destOf(s,comp,W,H);piece(ctx,LAYER,s,BY_ID[s.v],W,H,dx,dy)}
 // Layer 5: guides (preview only; export passes sel=null).
 if(S){const[dx,dy]=destOf(S,comp,W,H);ring(ctx,S.x*W,S.y*H,S.size*W*.6,W);ring(ctx,dx*W,dy*H,S.size*W*.6,W)}
}
