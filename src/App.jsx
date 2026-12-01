import {useState,useRef,useEffect} from 'react';
import {CATEGORIES,BY_ID} from './shapes.js';
import {draw} from './render.js';
import {makeShapes} from './scatter.js';

const DENS=[['Very Low',12],['Low',30],['Medium',65],['High',120],['Very High',220]];
const SIZES=[['Small',.025],['Medium',.045],['Large',.08]];
const COLORS=['#ffffff','#000000','#f5ecd7','#d4af37','#ffd1dc','#bde0fe','#c1f0c1'];
const BLENDS=[['source-over','Normal'],['soft-light','Soft'],['overlay','Subtle'],['hard-light','High contrast']];
const DISTS=[['random','Random'],['cluster','Clustered'],['top','Top-heavy'],['bottom','Bottom-heavy'],['edge','Edge-focused'],['balanced','Balanced']];
const clamp=v=>Math.min(1,Math.max(0,v));

function R({l,v,min,max,step=1,on,fmt=x=>x}){return <label className="row"><span>{l}<b>{fmt(v)}</b></span><input type="range" min={min} max={max} step={step} value={v} onChange={e=>on(+e.target.value)}/></label>}
function Chips({items,val,on}){return <div className="chips">{items.map(([k,n])=><button key={k} className={val===k?'on':''} onClick={()=>on(k)}>{n}</button>)}</div>}
function Icon({s,size=34}){return <svg viewBox="0 0 100 100" width={size} height={size}><path d={s.d} fill={s.stroke?'none':'currentColor'} stroke="currentColor" strokeWidth={s.stroke?7:0} strokeLinecap="round" strokeLinejoin="round"/></svg>}
function Colors({val,on}){return <div className="swatches">{COLORS.map(c=><button key={c} title={c} style={{background:c}} className={val===c?'on':''} onClick={()=>on(c)}/>)}<input type="color" value={val} onChange={e=>on(e.target.value)} title="Custom colour"/></div>}

export default function App(){
 const [img,setImg]=useState(null),[info,setInfo]=useState(null);
 const [shapes,setShapes]=useState([]),[past,setPast]=useState([]),[future,setFuture]=useState([]);
 const [sel,setSel]=useState(null),[catId,setCatId]=useState('decorative'),[variant,setVariant]=useState(null);
 const [S,setS]=useState({dist:'random',count:65,size:.045,sizeVar:true,color:'#ffffff',multi:false,opacity:.9,randRot:true,rotMin:0,rotMax:360});
 const [blend,setBlend]=useState('source-over'),[zoom,setZoom]=useState(1),[orig,setOrig]=useState(false),[err,setErr]=useState('');
 const [ex,setEx]=useState({fmt:'png',size:'orig'}),[bs,setBs]=useState([800,600]),[over,setOver]=useState(false);
 const cv=useRef(),box=useRef(),file=useRef(),url=useRef(),batch=useRef(0),last=useRef(null),snapT=useRef(0),drag=useRef(null);

 useEffect(()=>{const ro=new ResizeObserver(()=>setBs([box.current.clientWidth,box.current.clientHeight]));ro.observe(box.current);return()=>ro.disconnect()},[]);
 useEffect(()=>{if(!img)return;const c=cv.current,W=Math.min(info.w,1800),H=Math.round(W*info.h/info.w);
  if(c.width!==W||c.height!==H){c.width=W;c.height=H}draw(c.getContext('2d'),img,W,H,shapes,{blend,sel:orig?null:sel,hide:orig})},[img,shapes,sel,blend,orig,info,bs,zoom]);
 useEffect(()=>{const h=e=>{if(shapes.length){e.preventDefault();e.returnValue=''}};addEventListener('beforeunload',h);return()=>removeEventListener('beforeunload',h)},[shapes.length]);
 useEffect(()=>{const k=e=>{if(/INPUT|TEXTAREA/.test(e.target.tagName))return;const m=e.ctrlKey||e.metaKey;
  if((e.key==='Delete'||e.key==='Backspace')&&sel){e.preventDefault();del()}
  if(m&&e.key==='z'){e.preventDefault();e.shiftKey?redo():undo()}if(m&&e.key==='y')redo()};
  addEventListener('keydown',k);return()=>removeEventListener('keydown',k)});

 const edit=(fn,soft)=>{if(!soft||Date.now()-snapT.current>600){setPast(p=>[...p,shapes]);setFuture([])}snapT.current=Date.now();setShapes(fn(shapes))};
 const undo=()=>{if(!past.length)return;setFuture(f=>[shapes,...f]);setShapes(past[past.length-1]);setPast(past.slice(0,-1));setSel(null)};
 const redo=()=>{if(!future.length)return;setPast(p=>[...p,shapes]);setShapes(future[0]);setFuture(future.slice(1));setSel(null)};
 const del=()=>{edit(sh=>sh.filter(s=>s.id!==sel));setSel(null)};
 const patchSel=p=>edit(sh=>sh.map(s=>s.id===sel?{...s,...p}:s),true);

 const load=f=>{if(!f)return;
  if(!['image/jpeg','image/png','image/webp'].includes(f.type)){setErr('Unsupported format. Please use JPG, PNG or WebP.');return}
  const u=URL.createObjectURL(f),i=new Image();
  i.onload=()=>{if(url.current)URL.revokeObjectURL(url.current);url.current=u;setImg(i);setInfo({w:i.naturalWidth,h:i.naturalHeight,name:f.name});setErr('');setZoom(1)};
  i.onerror=()=>{URL.revokeObjectURL(u);setErr('This image could not be read. Try another file.')};i.src=u};
 const newProject=()=>{if(shapes.length&&!confirm('Discard this project? Unsaved edits will be lost.'))return;
  if(url.current)URL.revokeObjectURL(url.current);url.current=null;setImg(null);setInfo(null);setShapes([]);setPast([]);setFuture([]);setSel(null);last.current=null};
 const reset=()=>{if(shapes.length&&!confirm('Remove all shapes and return to the original photograph?'))return;edit(()=>[]);setSel(null);last.current=null;setOrig(false)};

 const gen=(replace,SS=S)=>{if(!img)return;const cat=CATEGORIES.find(c=>c.id===catId),pool=variant?[BY_ID[variant]]:cat.shapes,b=++batch.current,old=last.current;
  edit(sh=>[...(replace?sh.filter(s=>s.batch!==old):sh),...makeShapes(pool,SS.count,SS,b)]);last.current=b};
 const set=(p,regen)=>{const n={...S,...p};setS(n);if(!img||last.current==null)return;
  if(regen)gen(true,n);else edit(sh=>sh.map(s=>s.batch!==last.current?s:{...s,...('color' in p?{color:p.color}:{}),...('opacity' in p?{op:p.opacity}:{})}),true)};

 const pos=e=>{const r=cv.current.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,r.width]};
 const down=e=>{if(orig)return;const[x,y,w]=pos(e);const rad=s=>Math.max(s.size*info.w*.55,14*info.w/w);
  const hit=[...shapes].reverse().find(s=>Math.hypot((x-s.x)*info.w,(y-s.y)*info.h)<=rad(s));
  setSel(hit?hit.id:null);if(hit){edit(sh=>sh);drag.current={id:hit.id,dx:hit.x-x,dy:hit.y-y};e.currentTarget.setPointerCapture(e.pointerId)}};
 const move=e=>{const d=drag.current;if(!d)return;const[x,y]=pos(e);setShapes(sh=>sh.map(s=>s.id===d.id?{...s,x:clamp(x+d.dx),y:clamp(y+d.dy)}:s))};

 const exportImg=()=>{const long=ex.size==='orig'?Math.max(info.w,info.h):+ex.size,k=long/Math.max(info.w,info.h),W=Math.round(info.w*k),H=Math.round(info.h*k);
  const c=document.createElement('canvas');c.width=W;c.height=H;draw(c.getContext('2d'),img,W,H,shapes,{blend});
  c.toBlob(b=>{if(!b){setErr('Your browser could not export at this size. Try a smaller resolution.');return}
   const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=`scatter-studio.${ex.fmt==='jpeg'?'jpg':ex.fmt}`;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)},'image/'+ex.fmt,.92)};

 const cat=CATEGORIES.find(c=>c.id===catId),cur=shapes.find(s=>s.id===sel);
 const fit=img?Math.min((bs[0]-40)/info.w,(bs[1]-40)/info.h):1;

 return <div className="app">
  <header>
   <div className="logo"><b>✦ Scatter Studio</b><small>Turn ordinary photographs into little pieces of art.</small></div>
   <div className="top"><button onClick={newProject}>New Project</button><button onClick={reset} disabled={!img}>Reset</button>
    <button className="primary" onClick={exportImg} disabled={!img}>Download Image</button></div>
  </header>

  <aside className="left">
   <details open><summary>Photo</summary>
    <div className={'drop'+(over?' over':'')} onClick={()=>file.current.click()} onDragOver={e=>{e.preventDefault();setOver(true)}} onDragLeave={()=>setOver(false)} onDrop={e=>{e.preventDefault();setOver(false);load(e.dataTransfer.files[0])}}>
     <p>{img?'Replace photo':'Drop a photo here or browse'}</p><small>JPG · PNG · WebP</small>
    </div>
    <input ref={file} type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={e=>{load(e.target.files[0]);e.target.value=''}}/>
    {info&&<small className="muted">{info.name} · {info.w}×{info.h}px</small>}
    {err&&<p className="err">{err}</p>}
   </details>
   <details open><summary>Shape library</summary>
    <Chips items={CATEGORIES.map(c=>[c.id,c.name])} val={catId} on={k=>{setCatId(k);setVariant(null)}}/>
    <div className="grid"><button className={!variant?'on':''} onClick={()=>setVariant(null)}>All</button>
     {cat.shapes.map(s=><button key={s.id} title={s.name} className={variant===s.id?'on':''} onClick={()=>setVariant(s.id)}><Icon s={s}/></button>)}</div>
    <button className="primary wide" disabled={!img} onClick={()=>gen(false)}>Apply Effect</button>
    <button className="wide" disabled={!img||last.current==null} onClick={()=>gen(true)}>Shuffle Shapes</button>
    <small className="muted">Apply again with another category to layer several on one photo.</small>
   </details>
   <p className="privacy">🔒 Your photos stay on your device. All editing happens locally in your browser.</p>
  </aside>

  <main ref={box}>
   {img?<canvas ref={cv} style={{width:info.w*fit*zoom,aspectRatio:`${info.w}/${info.h}`}} onPointerDown={down} onPointerMove={move} onPointerUp={()=>drag.current=null}/>
   :<div className="empty"><h2>Your canvas is empty</h2><p>Upload a photograph to begin.</p><button className="primary" onClick={()=>file.current.click()}>Upload photo</button></div>}
   {img&&<div className="bar">
    <button onClick={undo} disabled={!past.length}>↶ Undo</button><button onClick={redo} disabled={!future.length}>↷ Redo</button><i/>
    <button onClick={()=>setZoom(z=>Math.max(.25,z/1.25))}>−</button><span>{Math.round(zoom*100)}%</span><button onClick={()=>setZoom(z=>Math.min(6,z*1.25))}>+</button><button onClick={()=>setZoom(1)}>Fit</button><i/>
    <button className={orig?'on':''} onClick={()=>setOrig(o=>!o)}>{orig?'Showing original':'Show original'}</button>
    <button onClick={reset}>Clear</button></div>}
  </main>

  <aside className="right">
   {cur&&<details open><summary>Selected shape</summary>
    <R l="Size" v={cur.size} min={.01} max={.3} step={.002} on={v=>patchSel({size:v})} fmt={v=>(v*100).toFixed(1)+'%'}/>
    <R l="Rotation" v={Math.round(cur.rot)} min={-180} max={360} on={v=>patchSel({rot:v})} fmt={v=>v+'°'}/>
    <R l="Opacity" v={cur.op} min={0} max={1} step={.01} on={v=>patchSel({op:v})} fmt={v=>Math.round(v*100)+'%'}/>
    <Colors val={cur.color} on={c=>patchSel({color:c})}/><button className="wide danger" onClick={del}>Remove shape</button></details>}
   <details open><summary>Density & count</summary>
    <Chips items={DENS.map(([n,c])=>[c,n])} val={S.count} on={c=>set({count:c},true)}/>
    <R l="Shape count" v={S.count} min={1} max={400} on={v=>set({count:v},true)}/></details>
   <details open><summary>Size</summary>
    <Chips items={SIZES.map(([n,v])=>[v,n])} val={S.size} on={v=>set({size:v},true)}/>
    <R l="Custom size" v={S.size} min={.01} max={.15} step={.001} on={v=>set({size:v},true)} fmt={v=>(v*100).toFixed(1)+'%'}/>
    <label className="check"><input type="checkbox" checked={S.sizeVar} onChange={e=>set({sizeVar:e.target.checked},true)}/> Random size variation</label></details>
   <details open><summary>Colour & opacity</summary>
    <Colors val={S.color} on={c=>set({color:c,multi:false})}/>
    <label className="check"><input type="checkbox" checked={S.multi} onChange={e=>set({multi:e.target.checked},true)}/> Multi-colour</label>
    <R l="Opacity" v={S.opacity} min={0} max={1} step={.01} on={v=>set({opacity:v})} fmt={v=>Math.round(v*100)+'%'}/>
    <small className="muted">Background blending</small><Chips items={BLENDS} val={blend} on={setBlend}/></details>
   <details open><summary>Rotation</summary>
    <label className="check"><input type="checkbox" checked={S.randRot} onChange={e=>set({randRot:e.target.checked},true)}/> Random rotation</label>
    {S.randRot&&<><R l="Min" v={S.rotMin} min={0} max={360} on={v=>set({rotMin:Math.min(v,S.rotMax)},true)} fmt={v=>v+'°'}/><R l="Max" v={S.rotMax} min={0} max={360} on={v=>set({rotMax:Math.max(v,S.rotMin)},true)} fmt={v=>v+'°'}/></>}</details>
   <details open><summary>Distribution</summary><Chips items={DISTS} val={S.dist} on={d=>set({dist:d},true)}/></details>
   <details open><summary>Export</summary>
    <Chips items={[['png','PNG'],['jpeg','JPEG'],['webp','WebP']]} val={ex.fmt} on={f=>setEx({...ex,fmt:f})}/>
    <Chips items={[['orig','Original'],['2048','2K'],['3840','4K']]} val={ex.size} on={s=>setEx({...ex,size:s})}/>
    <button className="primary wide" disabled={!img} onClick={exportImg}>Download</button></details>
  </aside>
 </div>}
