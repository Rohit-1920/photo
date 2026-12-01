// Scatter algorithms: natural, non-grid arrangements. `rg` = region (0..1 of the canvas) to scatter within.
const r=(a,b)=>a+Math.random()*(b-a),cl=v=>Math.min(.98,Math.max(.02,v));
const g=()=>(r(0,1)+r(0,1)+r(0,1)-1.5)/1.5;
export const PALETTE=['#ffffff','#f5ecd7','#d4af37','#ffd1dc','#bde0fe','#c1f0c1','#e0bbff','#ffb347'];
let uid=0;export const newId=()=>'s'+(++uid);
function points(mode,n){
 if(mode==='balanced'){const k=Math.ceil(Math.sqrt(n)),a=[];for(let i=0;i<k;i++)for(let j=0;j<k;j++)a.push([(i+Math.random())/k,(j+Math.random())/k]);return a.sort(()=>Math.random()-.5).slice(0,n).map(p=>[cl(p[0]),cl(p[1])])}
 const C=Array.from({length:Math.max(3,Math.round(n/20))},()=>[r(.1,.9),r(.1,.9)]);
 return Array.from({length:n},()=>{
  if(mode==='cluster'){const c=C[Math.random()*C.length|0];return[cl(c[0]+g()*.12),cl(c[1]+g()*.12)]}
  if(mode==='top')return[cl(r(0,1)),cl(Math.random()**2)];
  if(mode==='bottom')return[cl(r(0,1)),cl(1-Math.random()**2)];
  if(mode==='edge'){const d=Math.random()**2*.25,t=Math.random(),p=[[t,d],[t,1-d],[d,t],[1-d,t]][Math.random()*4|0];return[cl(p[0]),cl(p[1])]}
  return[r(.02,.98),r(.02,.98)]})}
export function makeShapes(pool,n,S,batch,rg={x:0,y:0,w:1,h:1}){
 return points(S.dist,n).map(([px,py])=>({id:newId(),batch,v:pool[Math.random()*pool.length|0].id,x:rg.x+px*rg.w,y:rg.y+py*rg.h,
  size:S.size*(S.sizeVar?r(.5,1.7):1),rot:S.randRot?r(S.rotMin,S.rotMax):0,
  color:S.multi?PALETTE[Math.random()*PALETTE.length|0]:S.color,op:S.opacity}))}
