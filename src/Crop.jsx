import {useState,useRef} from 'react';
export const CROP_PRESETS=[['orig','Original'],['1','1:1 Square'],['0.8','4:5 Portrait'],['0.75','3:4 Portrait'],['0.6667','2:3 Portrait'],['1.5','3:2 Landscape'],['1.7778','16:9 Landscape'],['free','Freeform']];
const MIN=20,cl=(v,a,b)=>Math.min(b,Math.max(a,v));
const HPOS={nw:[0,0],n:[.5,0],ne:[1,0],e:[1,.5],se:[1,1],s:[.5,1],sw:[0,1],w:[0,.5]};
// Crop is stored in ORIGINAL photo pixels, so it is non-destructive (re-open to adjust, Undo to revert).
export default function Crop({img,crop,preset,onApply,onCancel}){
 const IW=img.naturalWidth,IH=img.naturalHeight;
 const aspOf=p=>p==='free'?null:p==='orig'?IW/IH:+p;
 function fit(asp,c){if(!asp)return c;const w=Math.min(IW,IH*asp),h=w/asp;return{x:cl(c.x+c.w/2-w/2,0,IW-w),y:cl(c.y+c.h/2-h/2,0,IH-h),w,h}}
 const [p,setP]=useState(preset||'free'),[mode,setMode]=useState('box');
 const [r,setR]=useState(()=>fit(aspOf(preset||'free'),crop||{x:0,y:0,w:IW,h:IH}));
 const [sc]=useState(()=>Math.min(innerWidth*.8/IW,innerHeight*.55/IH));
 const drag=useRef(),asp=aspOf(p);
 const start=(e,type)=>{e.preventDefault();e.stopPropagation();e.target.setPointerCapture(e.pointerId);drag.current={type,x:e.clientX,y:e.clientY,o:r}};
 const move=e=>{const d=drag.current;if(!d)return;const dx=(e.clientX-d.x)/sc,dy=(e.clientY-d.y)/sc,o=d.o,t=d.type;
  if(t==='move'||t==='pan'){const s=t==='pan'?-1:1;setR({...o,x:cl(o.x+s*dx,0,IW-o.w),y:cl(o.y+s*dy,0,IH-o.h)});return}
  let x1=o.x,y1=o.y,x2=o.x+o.w,y2=o.y+o.h;
  if(t.includes('w'))x1=cl(o.x+dx,0,x2-MIN);if(t.includes('e'))x2=cl(x2+dx,x1+MIN,IW);
  if(t.includes('n'))y1=cl(o.y+dy,0,y2-MIN);if(t.includes('s'))y2=cl(y2+dy,y1+MIN,IH);
  if(asp&&t.length===2){const nw=Math.min(x2-x1,(y2-y1)*asp),nh=nw/asp;
   if(t.includes('w'))x1=x2-nw;else x2=x1+nw;if(t.includes('n'))y1=y2-nh;else y2=y1+nh}
  setR({x:x1,y:y1,w:x2-x1,h:y2-y1})};
 const pick=k=>{setP(k);setR(fit(aspOf(k),r))};
 const handles=asp?['nw','ne','sw','se']:Object.keys(HPOS);
 return <div className="modal"><div className="mbox">
  <div className="chips">{CROP_PRESETS.map(([k,n])=><button key={k} className={p===k?'on':''} onClick={()=>pick(k)}>{n}</button>)}</div>
  <div className="chips"><button className={mode==='box'?'on':''} onClick={()=>setMode('box')}>Move crop box</button><button className={mode==='pan'?'on':''} onClick={()=>setMode('pan')}>Move photo underneath</button></div>
  <div className="cwrap" style={{width:IW*sc,height:IH*sc}} onPointerMove={move} onPointerUp={()=>drag.current=null}>
   <img src={img.src} width={IW*sc} height={IH*sc} draggable={false} alt=""/>
   <div className={'cbox '+mode} style={{left:r.x*sc,top:r.y*sc,width:r.w*sc,height:r.h*sc}} onPointerDown={e=>start(e,mode==='box'?'move':'pan')}>
    <i className="g1"/><i className="g2"/><i className="g3"/><i className="g4"/>
    {handles.map(h=><b key={h} className="hd" style={{left:HPOS[h][0]*100+'%',top:HPOS[h][1]*100+'%',cursor:h+'-resize'}} onPointerDown={e=>start(e,h)}/>)}
   </div></div>
  <div className="mfoot"><small className="muted">{Math.round(r.w)} × {Math.round(r.h)} px</small>
   <button onClick={()=>{setP('free');setR({x:0,y:0,w:IW,h:IH})}}>Reset</button><button onClick={onCancel}>Cancel</button>
   <button className="primary" onClick={()=>onApply({x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.w),h:Math.round(r.h)})}>Apply Crop</button></div>
 </div></div>}
