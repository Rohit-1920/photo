import {useState,useRef,useEffect} from 'react';
import {CATEGORIES,BY_ID} from './shapes.js';
import {render,dims,geom,sections,origLong,destOf} from './render.js';
import {makeShapes} from './scatter.js';
import Crop,{CROP_PRESETS} from './Crop.jsx';

const DENS=[['Very Low',12],['Low',30],['Medium',65],['High',120],['Very High',220]];
const SIZES=[['Small',.025],['Medium',.045],['Large',.08]];
const COLORS=['#ffffff','#000000','#f5ecd7','#d4af37','#ffd1dc','#bde0fe','#c1f0c1'];
const BLENDS=[['source-over','Normal'],['soft-light','Soft'],['overlay','Subtle'],['hard-light','High contrast']];
const DISTS=[['random','Random'],['cluster','Clustered'],['top','Top-heavy'],['bottom','Bottom-heavy'],['edge','Edge-focused'],['balanced','Balanced']];
const RATIOS=[[.3,'30:70'],[.4,'40:60'],[.5,'50:50'],[.6,'60:40'],[.7,'70:30']];
const LAYOUTS=[['L','Photo left'],['R','Photo right'],['T','Photo top'],['B','Photo bottom']];
const DEF={split:false,canvas:'original',vertical:true,photoFirst:false,ratio:.5,bg:'#ffffff',flipH:false,flipV:false,ax:.5,ay:.5,zoom:1,crop:null,cutout:true};
const IC={shapes:'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5l-5.4 3 1.2-6L3.3 9.3l6.1-.7z',crop:'M6 2v14h14M2 6h14v14',
 flipH:'M12 3v18M8 7l-5 5 5 5zM16 7l5 5-5 5z',flipV:'M3 12h18M7 8l5-5 5 5zM7 16l5 5 5-5z',split:'M3 4h18v16H3zM12 4v16',
 realign:'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3',
 original:'M4 5h16v14H4zM7 16l3-4 3 3 2-2 3 3',portrait:'M7 3h10v18H7z',landscape:'M3 7h18v10H3z',square:'M5 5h14v14H5z'};
const MOB=typeof matchMedia!=='undefined'&&matchMedia('(max-width:767px)').matches; // settings start collapsed on phones
const clamp=v=>Math.min(1,Math.max(0,v));

function R({l,v,min,max,step=1,on,fmt=x=>x,disabled}){return <label className="row"><span>{l}<b>{fmt(v)}</b></span><input type="range" disabled={disabled} min={min} max={max} step={step} value={v} onChange={e=>on(+e.target.value)}/></label>}
function Chips({items,val,on}){return <div className="chips">{items.map(([k,n])=><button key={String(k)} className={val===k?'on':''} onClick={()=>on(k)}>{n}</button>)}</div>}
function Icon({s,size=34}){return <svg viewBox="0 0 100 100" width={size} height={size}><path d={s.d} fill={s.stroke?'none':'currentColor'} stroke="currentColor" strokeWidth={s.stroke?7:0} strokeLinecap="round" strokeLinejoin="round"/></svg>}
function Colors({val,on}){return <div className="swatches">{COLORS.map(c=><button key={c} title={c} style={{background:c}} className={val===c?'on':''} onClick={()=>on(c)}/>)}<input type="color" value={val} onChange={e=>on(e.target.value)} title="Custom colour"/></div>}
function Tool({ic,label,on,onClick,badge,disabled}){return <button className={'tool'+(on?' on':'')} onClick={onClick} disabled={disabled}><span className="c"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={IC[ic]}/></svg>{badge!=null&&<em>{badge}</em>}</span><small>{label}</small></button>}

export default function App(){
 const [img,setImg]=useState(null),[info,setInfo]=useState(null);
 const [doc,setDoc]=useState({shapes:[],comp:DEF}),[past,setPast]=useState([]),[future,setFuture]=useState([]);
 const [sel,setSel]=useState(null),[catId,setCatId]=useState('decorative'),[variant,setVariant]=useState(null);
 const [S,setS]=useState({dist:'random',count:65,size:.045,sizeVar:true,color:'#ffffff',multi:false,opacity:.9,randRot:true,rotMin:0,rotMax:360,scope:'all'});
 const [blend,setBlend]=useState('source-over'),[zoom,setZoom]=useState(1),[orig,setOrig]=useState(false),[err,setErr]=useState('');
 const [ex,setEx]=useState({fmt:'png',size:'orig',transp:false}),[bs,setBs]=useState([800,600]),[over,setOver]=useState(false);
 const [tool,setTool]=useState(null),[crop,setCrop]=useState(null);
 const cv=useRef(),box=useRef(),file=useRef(),url=useRef(),batch=useRef(0),last=useRef(null),snapT=useRef(0),drag=useRef(null);
 const {shapes,comp}=doc,ecomp=orig?DEF:comp;
 const [pw,ph]=img?dims(ecomp,img,1800):[1,1];

 useEffect(()=>{const ro=new ResizeObserver(()=>setBs([box.current.clientWidth,box.current.clientHeight]));ro.observe(box.current);return()=>ro.disconnect()},[]);
 useEffect(()=>{if(!img)return;const c=cv.current;if(c.width!==pw||c.height!==ph){c.width=pw;c.height=ph}
  render(c.getContext('2d'),img,pw,ph,{shapes,comp:ecomp,blend,sel:orig?null:sel,hide:orig})},[img,doc,blend,orig,sel,pw,ph,bs,zoom]);
 useEffect(()=>{const h=e=>{if(shapes.length){e.preventDefault();e.returnValue=''}};addEventListener('beforeunload',h);return()=>removeEventListener('beforeunload',h)},[shapes.length]);
 useEffect(()=>{const k=e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||crop)return;const m=e.ctrlKey||e.metaKey;
  if((e.key==='Delete'||e.key==='Backspace')&&sel){e.preventDefault();del()}
  if(m&&e.key==='z'){e.preventDefault();e.shiftKey?redo():undo()}if(m&&e.key==='y')redo()};
  addEventListener('keydown',k);return()=>removeEventListener('keydown',k)});

 // History covers shapes AND composition (crop, split, flip, align...).
 const edit=(fn,soft)=>{if(!soft||Date.now()-snapT.current>600){setPast(p=>[...p,doc]);setFuture([])}snapT.current=Date.now();setDoc(fn(doc))};
 const eS=(fn,soft)=>edit(d=>({...d,shapes:fn(d.shapes)}),soft);
 const eC=(p,soft)=>edit(d=>({...d,comp:{...d.comp,...p}}),soft);
 const undo=()=>{if(!past.length)return;setFuture(f=>[doc,...f]);setDoc(past[past.length-1]);setPast(past.slice(0,-1));setSel(null)};
 const redo=()=>{if(!future.length)return;setPast(p=>[...p,doc]);setDoc(future[0]);setFuture(future.slice(1));setSel(null)};
 const del=()=>{eS(sh=>sh.filter(s=>s.id!==sel));setSel(null)};
 const patchSel=p=>eS(sh=>sh.map(s=>s.id===sel?{...s,...p}:s),true);

 const load=f=>{if(!f)return;
  if(!['image/jpeg','image/png','image/webp'].includes(f.type)){setErr('Unsupported format. Please use JPG, PNG or WebP.');return}
  const u=URL.createObjectURL(f),i=new Image();
  i.onload=()=>{if(url.current)URL.revokeObjectURL(url.current);url.current=u;setImg(i);setInfo({w:i.naturalWidth,h:i.naturalHeight,name:f.name});setErr('');setZoom(1);
   setDoc(d=>({...d,comp:{...d.comp,crop:null,ax:.5,ay:.5,zoom:1}}));setPast([]);setFuture([])};
  i.onerror=()=>{URL.revokeObjectURL(u);setErr('This image could not be read. Try another file.')};i.src=u};
 const newProject=()=>{if(shapes.length&&!confirm('Discard this project? Unsaved edits will be lost.'))return;
  if(url.current)URL.revokeObjectURL(url.current);url.current=null;setImg(null);setInfo(null);setDoc({shapes:[],comp:DEF});setPast([]);setFuture([]);setSel(null);last.current=null;setTool(null)};
 const reset=()=>{if((shapes.length||comp!==DEF)&&!confirm('Remove all shapes and layout changes and return to the original photograph?'))return;
  edit(()=>({shapes:[],comp:DEF}));setSel(null);last.current=null;setOrig(false)};

 const gen=(replace,SS=S)=>{if(!img)return;setOrig(false);
  let cm=comp;if(cm.cutout&&!cm.split)cm={...cm,split:true,canvas:cm.canvas==='original'?'portrait':cm.canvas};
  const cat=CATEGORIES.find(c=>c.id===catId),pool=variant?[BY_ID[variant]]:cat.shapes,b=++batch.current,old=last.current;
  const [W,H]=dims(cm,img,1800),p=sections(cm,W,H).photo,rg=cm.split&&(cm.cutout||SS.scope==='photo')?{x:p.x/W,y:p.y/H,w:p.w/W,h:p.h/H}:undefined;
  edit(d=>({shapes:[...(replace?d.shapes.filter(s=>s.batch!==old):d.shapes),...makeShapes(pool,SS.count,SS,b,rg)],comp:cm}));last.current=b};
 const set=(p,regen)=>{const n={...S,...p};setS(n);if(!img||last.current==null)return;
  if(regen)gen(true,n);else eS(sh=>sh.map(s=>s.batch!==last.current?s:{...s,...('color' in p?{color:p.color}:{}),...('opacity' in p?{op:p.opacity}:{})}),true)};

 const pos=e=>{const r=cv.current.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,r.width]};
 const cutOn=comp.split&&comp.cutout&&!orig;
 const down=e=>{if(orig||!img)return;const[x,y,w]=pos(e),rad=s=>Math.max(s.size*pw*.55,14*pw/w);let hit=null;
  for(const s of [...shapes].reverse()){
   if(cutOn){const[dx,dy]=destOf(s,comp,pw,ph);if(Math.hypot((x-dx)*pw,(y-dy)*ph)<=rad(s)){hit={s,which:'dst',ox:dx-x,oy:dy-y};break}}
   if(Math.hypot((x-s.x)*pw,(y-s.y)*ph)<=rad(s)){hit={s,which:'src',ox:s.x-x,oy:s.y-y};break}}
  setSel(hit?hit.s.id:null);
  if(hit){edit(d=>d);drag.current={id:hit.s.id,which:hit.which,ox:hit.ox,oy:hit.oy}}
  else{const g=geom(comp,img,pw,ph),px=x*pw,py=y*ph,r=g.r;
   if(px>=r.x&&px<=r.x+r.w&&py>=r.y&&py<=r.y+r.h&&(g.ox>.5||g.oy>.5)){edit(d=>d);drag.current={photo:true,x0:px,y0:py,ax:comp.ax,ay:comp.ay,g}}}
  if(drag.current)e.currentTarget.setPointerCapture(e.pointerId)};
 // Dragging a hole re-extracts the photo under it (piece follows); dragging a piece only moves its destination. Hole and piece can never desync.
 const move=e=>{const d=drag.current;if(!d)return;const[x,y]=pos(e);
  if(d.photo){const ax=d.g.ox>.5?clamp(d.ax-(x*pw-d.x0)/d.g.ox):d.ax,ay=d.g.oy>.5?clamp(d.ay-(y*ph-d.y0)/d.g.oy):d.ay;setDoc(o=>({...o,comp:{...o.comp,ax,ay}}))}
  else setDoc(o=>({...o,shapes:o.shapes.map(s=>s.id!==d.id?s:d.which==='dst'?{...s,dx:clamp(x+d.ox),dy:clamp(y+d.oy),pin:true}:{...s,x:clamp(x+d.ox),y:clamp(y+d.oy)})}))};

 const exportImg=()=>{const long=ex.size==='orig'?origLong(comp,img):+ex.size,[W,H]=dims(comp,img,long);
  const c=document.createElement('canvas');c.width=W;c.height=H;render(c.getContext('2d'),img,W,H,{shapes,comp,blend,noBg:ex.transp&&ex.fmt!=='jpeg'});
  c.toBlob(b=>{if(!b){setErr('Your browser could not export at this size. Try a smaller resolution.');return}
   const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=`scatter-studio.${ex.fmt==='jpeg'?'jpg':ex.fmt}`;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)},'image/'+ex.fmt,.92)};

 const toggleSplit=()=>eC({split:!comp.split,...(!comp.split&&comp.canvas==='original'?{canvas:'portrait'}:{})});
 const lay=comp.vertical?(comp.photoFirst?'L':'R'):(comp.photoFirst?'T':'B');
 const g=img?geom(comp,img,pw,ph):null;
 const cat=CATEGORIES.find(c=>c.id===catId),cur=shapes.find(s=>s.id===sel);
 const mobile=typeof innerWidth!=='undefined'&&innerWidth<768,pad=bs[0]<500?16:40,
  fit=img?Math.min((bs[0]-pad)/pw,(mobile?innerHeight*.72:bs[1]-pad)/ph):1;
 const mobScroll=()=>{if(innerWidth<768)setTimeout(()=>box.current&&box.current.scrollIntoView({behavior:'smooth',block:'nearest'}),60)};
 const T=(p)=><Tool disabled={!img} {...p}/>;

 return <div className="app">
  <header>
   <div className="logo"><b>✦ Scatter Studio</b><small>Turn ordinary photographs into little pieces of art.</small></div>
   <div className="top"><button onClick={newProject}>New<span className="xl"> Project</span></button><button onClick={reset} disabled={!img}>Reset</button>
    <button className="primary" onClick={exportImg} disabled={!img}>⬇ Download<span className="xl"> Image</span></button></div>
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
    <button className="primary wide" disabled={!img} onClick={()=>{gen(false);mobScroll()}}>Apply Effect</button>
    <button className="wide" disabled={!img||last.current==null} onClick={()=>{gen(true);mobScroll()}}>Shuffle Shapes</button>
    <small className="muted">Apply again with another category to layer several on one composition.</small>
   </details>
   <p className="privacy">🔒 Your photos stay on your device. All editing happens locally in your browser.</p>
  </aside>

  <section className="center">
   <main ref={box}>
    {img?<canvas ref={cv} style={{width:pw*fit*zoom,aspectRatio:`${pw}/${ph}`}} onPointerDown={down} onPointerMove={move} onPointerUp={()=>drag.current=null}/>
    :<div className="empty"><h2>Your canvas is empty</h2><p>Upload a photograph to begin.</p><button className="primary" onClick={()=>file.current.click()}>Upload photo</button></div>}
    {img&&<div className="bar">
     <button className="b3" onClick={undo} disabled={!past.length}>↶ Undo</button><button className="b3" onClick={redo} disabled={!future.length}>↷ Redo</button><i/>
     <button className="b1" aria-label="Zoom out" onClick={()=>setZoom(z=>Math.max(.25,z/1.25))}>−</button><span className="b2 pct">{Math.round(zoom*100)}%</span><button className="b1" aria-label="Zoom in" onClick={()=>setZoom(z=>Math.min(6,z*1.25))}>+</button><button className="b2" onClick={()=>setZoom(1)}>⤢ Fit</button><i/>
     <button className={(orig?'on ':'')+'b3'} onClick={()=>setOrig(o=>!o)}>{orig?'👁 Showing original':'👁 Show original'}</button>
     {sel&&<button className="b6 danger" onClick={del}>🗑 Delete selected shape</button>}<button className="b3" onClick={()=>{eS(()=>[]);setSel(null);last.current=null}}>✕ Clear shapes</button></div>}
   </main>

   <div className="dock">
    {tool==='split'&&<div className="pop">
     <label className="check"><input type="checkbox" checked={comp.split} onChange={toggleSplit}/> Split composition</label>
     <label className="check"><input type="checkbox" checked={comp.cutout} onChange={e=>eC({cutout:e.target.checked})}/> Photo cutouts (shapes are cut from the photo and moved to the plain area)</label>
     <div><small className="muted">Layout</small><Chips items={LAYOUTS} val={comp.split?lay:null} on={k=>eC({split:true,vertical:k==='L'||k==='R',photoFirst:k==='L'||k==='T',...(comp.canvas==='original'?{canvas:'portrait'}:{})})}/></div>
     <div><small className="muted">Ratio (left : right, or top : bottom)</small><Chips items={RATIOS} val={comp.ratio} on={v=>eC({ratio:v,split:true})}/>
      <R l="Custom split position" v={comp.ratio} min={.15} max={.85} step={.01} on={v=>eC({ratio:v,split:true},true)} fmt={v=>Math.round(v*100)+'%'}/></div>
     <div><small className="muted">Plain background</small><Colors val={comp.bg} on={c=>eC({bg:c})}/></div></div>}
    {tool==='realign'&&<div className="pop">
     <R l="Horizontal" v={comp.ax} min={0} max={1} step={.01} disabled={!g||g.ox<=.5} on={v=>eC({ax:v},true)} fmt={v=>Math.round(v*100)+'%'}/>
     <R l="Vertical" v={comp.ay} min={0} max={1} step={.01} disabled={!g||g.oy<=.5} on={v=>eC({ay:v},true)} fmt={v=>Math.round(v*100)+'%'}/>
     <R l="Photo zoom" v={comp.zoom} min={1} max={3} step={.01} on={v=>eC({zoom:v},true)} fmt={v=>v.toFixed(2)+'×'}/>
     <div><button onClick={()=>eC({ax:.5,ay:.5})}>Centre photo</button> <button onClick={()=>eC({ax:.5,ay:.5,zoom:1})}>Reset</button>
      <small className="muted">Tip: drag the photo directly on the canvas when it overflows its section.</small></div></div>}
    <div className="dockrow">
     {T({ic:'shapes',label:'Shapes',badge:shapes.length,onClick:()=>gen(false)})}
     {T({ic:'crop',label:'Crop',onClick:()=>setCrop({preset:'free'})})}
     <label className="tool"><span className="c sel"><select disabled={!img} value="" onChange={e=>e.target.value&&setCrop({preset:e.target.value})}><option value="">Aspect</option>{CROP_PRESETS.map(([k,n])=><option key={k} value={k}>{n}</option>)}</select></span><small>Aspect</small></label>
     {T({ic:'flipH',label:'Flip H',on:comp.flipH,onClick:()=>eC({flipH:!comp.flipH})})}
     {T({ic:'flipV',label:'Flip V',on:comp.flipV,onClick:()=>eC({flipV:!comp.flipV})})}
     {T({ic:'split',label:'Split',on:comp.split||tool==='split',onClick:()=>setTool(tool==='split'?null:'split')})}
     {T({ic:'realign',label:'Realign',on:tool==='realign',onClick:()=>setTool(tool==='realign'?null:'realign')})}
     <i className="sep"/>
     {[['original','Original'],['portrait','Portrait'],['landscape','Landscape'],['square','Square']].map(([k,n])=>T({key:k,ic:k,label:n,on:comp.canvas===k,onClick:()=>eC({canvas:k})}))}
    </div>
   </div>
  </section>

  <aside className="right">
   <details open className="effp"><summary>Effect mode</summary><label className="check"><input type="checkbox" checked={comp.cutout} onChange={e=>eC({cutout:e.target.checked})}/> Photo cutout &amp; transfer</label><small className="muted">{comp.cutout?'Each shape becomes a real hole in the photo and a photo-filled piece in the plain area. Colour is not used.':'Solid decorative shapes (colour, blending).'}</small></details>
   {cur&&<details open className="selp"><summary>Selected shape</summary>
    <R l="Size" v={cur.size} min={.01} max={.3} step={.002} on={v=>patchSel({size:v})} fmt={v=>(v*100).toFixed(1)+'%'}/>
    <R l="Rotation" v={Math.round(cur.rot)} min={-180} max={360} on={v=>patchSel({rot:v})} fmt={v=>v+'°'}/>
    <R l="Opacity" v={cur.op} min={0} max={1} step={.01} on={v=>patchSel({op:v})} fmt={v=>Math.round(v*100)+'%'}/>
    <Colors val={cur.color} on={c=>patchSel({color:c})}/>{cutOn&&cur.pin&&<button className="wide" onClick={()=>patchSel({pin:false})}>Re-link piece to its hole</button>}<button className="wide danger" onClick={del}>Remove shape</button></details>}
   <details open={!MOB}><summary>Density & count</summary>
    <Chips items={DENS.map(([n,c])=>[c,n])} val={S.count} on={c=>set({count:c},true)}/>
    <R l="Shape count" v={S.count} min={1} max={400} on={v=>set({count:v},true)}/></details>
   <details open={!MOB}><summary>Size</summary>
    <Chips items={SIZES.map(([n,v])=>[v,n])} val={S.size} on={v=>set({size:v},true)}/>
    <R l="Custom size" v={S.size} min={.01} max={.15} step={.001} on={v=>set({size:v},true)} fmt={v=>(v*100).toFixed(1)+'%'}/>
    <label className="check"><input type="checkbox" checked={S.sizeVar} onChange={e=>set({sizeVar:e.target.checked},true)}/> Random size variation</label></details>
   <details open={!MOB}><summary>Colour & opacity</summary>
    <Colors val={S.color} on={c=>set({color:c,multi:false})}/>
    <label className="check"><input type="checkbox" checked={S.multi} onChange={e=>set({multi:e.target.checked},true)}/> Multi-colour</label>
    <R l="Opacity" v={S.opacity} min={0} max={1} step={.01} on={v=>set({opacity:v})} fmt={v=>Math.round(v*100)+'%'}/>
    <small className="muted">Background blending</small><Chips items={BLENDS} val={blend} on={setBlend}/></details>
   <details open={!MOB}><summary>Rotation</summary>
    <label className="check"><input type="checkbox" checked={S.randRot} onChange={e=>set({randRot:e.target.checked},true)}/> Random rotation</label>
    {S.randRot&&<><R l="Min" v={S.rotMin} min={0} max={360} on={v=>set({rotMin:Math.min(v,S.rotMax)},true)} fmt={v=>v+'°'}/><R l="Max" v={S.rotMax} min={0} max={360} on={v=>set({rotMax:Math.max(v,S.rotMin)},true)} fmt={v=>v+'°'}/></>}</details>
   <details open={!MOB}><summary>Distribution</summary><Chips items={DISTS} val={S.dist} on={d=>set({dist:d},true)}/>
    <label className="check"><input type="checkbox" checked={S.scope==='all'&&!comp.cutout} disabled={comp.cutout} onChange={e=>set({scope:e.target.checked?'all':'photo'},true)}/> Scatter across the whole composition</label></details>
   <details open><summary>Export</summary>
    <Chips items={[['png','PNG'],['jpeg','JPEG'],['webp','WebP']]} val={ex.fmt} on={f=>setEx({...ex,fmt:f})}/>
    <Chips items={[['orig','Original'],['2048','2K'],['3840','4K']]} val={ex.size} on={s=>setEx({...ex,size:s})}/>
    <label className="check"><input type="checkbox" checked={ex.transp} onChange={e=>setEx({...ex,transp:e.target.checked})}/> Transparent background (PNG/WebP)</label>
    <button className="primary wide" disabled={!img} onClick={exportImg}>Download</button></details>
  </aside>
  {crop&&img&&<Crop img={img} crop={comp.crop} preset={crop.preset} onCancel={()=>setCrop(null)} onApply={c=>{eC({crop:c,ax:.5,ay:.5});setCrop(null)}}/>}
 </div>}
