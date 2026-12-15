'use strict';
// A cached page can meet scripts from a newer build (or the reverse). Reload the page once to realign them.
const BUILD='4d28200da7';
if(BUILD&&document.documentElement.dataset.build!==BUILD){
  let tried=false;try{tried=sessionStorage.getItem('hf-reload')===BUILD;sessionStorage.setItem('hf-reload',BUILD)}catch{tried=true}
  if(!tried){fetch(location.href,{cache:'reload'}).catch(()=>{}).finally(()=>location.reload());throw new Error('Heart Flip: reloading to match build '+BUILD)}
}
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const {clamp,copy,round,tracks,sources,ids,label}=Engine;
const paths={
  graph:'M3 18h2c7 0 5-12 14-12h2M3 12v9h18',
  bezier:'M3 17h4v4H3zm14 0h4v4h-4zM5 17c0-15 14-15 14 0M5 5h14M3 3h3v3H3zM18 3h3v3h-3z',
  fit:'M3 4v16M21 4v16M7 9v6h10V9Z',
  undo:'M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v1',
  redo:'m15 5 6 6-6 6M21 11H10a6 6 0 0 0-6 6v1',
  reset:'M3.5 4v6h6M4 10a8.3 8.3 0 1 1 .7 7',
  download:'M12 3v12m-5-5 5 5 5-5M3.5 15v4a1.5 1.5 0 0 0 1.5 1.5h14a1.5 1.5 0 0 0 1.5-1.5v-4',
  down:'m6 9 6 6 6-6',minus:'M5 12h14',plus:'M5 12h14M12 5v14',
  compare:'M15 12a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0ZM22 12a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z',
  post:'M4 4h16v13H9l-5 4Z',
  reply:'M12 4c4.97 0 9 3.36 9 7.5S16.97 19 12 19c-1 0-2-.13-2.9-.38L4 21l1.4-4A7.1 7.1 0 0 1 3 11.5C3 7.36 7.03 4 12 4Z',
  repost:'M7 20V8a2 2 0 0 1 2-2h7M3.5 16.5 7 20l3.5-3.5M17 4v12a2 2 0 0 1-2 2H8M20.5 7.5 17 4l-3.5 3.5',
  heart:'M12 20.5C6.2 17 2.5 13.4 2.5 9A4.75 4.75 0 0 1 12 6.3 4.75 4.75 0 0 1 21.5 9c0 4.4-3.7 8-9.5 11.5Z',
  bookmark:'M6 3.5h12v17l-6-4.5-6 4.5Z',
  share:'M12 15V3.5M7.5 8 12 3.5 16.5 8M4 14v5a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-5',
  moon:'M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11Z',
  sun:'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  contrast:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 3v18M9 4v16M6 6v12',
  expand:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',small:'M4 9h5V4m6 0v5h5M9 20v-5H4m11 5v-5h5',
  prev:'M5 5v14M19 5 9 12l10 7Z',next:'M19 5v14M5 5l10 7-10 7Z',
  loop:'m15 2 4 4-4 4M19 6H8a5 5 0 0 0-5 5v1M9 22l-4-4 4-4M5 18h11a5 5 0 0 0 5-5v-1',
  scale:'M4 11V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-6M4 14h6v6H4zM10 14l6-6M12 8h4v4',
  position:'M12 2v20M2 12h20M9 5l3-3 3 3m4 4 3 3-3 3M5 9l-3 3 3 3m4 4 3 3 3-3',
  rotation:'M4 11a8 8 0 1 1 2.3 6.6M4 5v6h6m4 1a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  flip:'M12 2v3m0 5v4m0 5v3M8 5l-5 3v8l5 3ZM16 5l5 3v8l-5 3Z',
  keys:'M10 5 3 12l7 7 7-7Z M15 5l7 7-7 7',
  timing:'M20 13a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM12 13l3-4m-6-7h6',
  link:'M9 14a4.5 4.5 0 0 1 0-6.5l3-3a4.6 4.6 0 1 1 6.5 6.5L17 12M15 10a4.5 4.5 0 0 1 0 6.5l-3 3A4.6 4.6 0 1 1 5.5 13L7 12'
};
// X's own action icons for the post view.
const xIcons={"reply": ["M1.75 10a8 8 0 0 1 8-8h4.37a8.13 8.13 0 0 1 3.93 15.24L10 21.7V18h-.07a8 8 0 0 1-8.18-8m2 0a6 6 0 0 0 6.14 6H12v2.3l5.09-2.8A6.13 6.13 0 0 0 14.12 4H9.75a6 6 0 0 0-6 6"], "repost": ["M13.1 4q1.65-.01 2.71.06c.73.06 1.37.18 1.96.48a5 5 0 0 1 2.19 2.19 5 5 0 0 1 .48 1.96q.08 1.06.06 2.71v5.05l2.07-1.93 1.36 1.46-4.43 4.14-4.43-4.14 1.36-1.46 2.07 1.93V11.4c0-1.14 0-1.93-.05-2.55a3 3 0 0 0-.27-1.21 3 3 0 0 0-1.32-1.31 3 3 0 0 0-1.21-.28C15.03 6 14.24 6 13.1 6H11V4zM8.93 8.02 7.57 9.48 5.5 7.55v5.05c0 1.14 0 1.93.05 2.55.05.6.15.95.28 1.21a3 3 0 0 0 1.31 1.31c.26.14.61.23 1.22.28s1.4.05 2.54.05H13v2h-2.1q-1.64.02-2.7-.06a5 5 0 0 1-1.97-.48 5 5 0 0 1-2.18-2.19 5 5 0 0 1-.49-1.96q-.08-1.06-.06-2.7V7.54L1.43 9.48.07 8.02 4.5 3.88z"], "heart": ["M17.06 3a5.7 5.7 0 0 1 4.81 3.16c.94 1.9.89 4.36-.54 6.98-1.42 2.61-4.2 5.4-8.83 8.09l-.5.29-.5-.3c-4.62-2.68-7.4-5.47-8.83-8.08S1.2 8.05 2.13 6.16a5.7 5.7 0 0 1 4.8-3.15c1.75-.09 3.56.6 5.07 2.15a6.6 6.6 0 0 1 5.06-2.15m-.1 2c-1.3-.06-2.86.55-4.15 2.3L12 8.4l-.81-1.1C9.9 5.55 8.35 4.94 7.04 5a3.7 3.7 0 0 0-3.12 2.05c-.6 1.2-.67 2.97.5 5.14 1.15 2.1 3.47 4.53 7.58 7 4.1-2.47 6.43-4.9 7.57-7 1.18-2.17 1.1-3.94.5-5.14A3.7 3.7 0 0 0 16.98 5"], "bookmark": ["M18.5 7c0-.72 0-1.2-.03-1.56a2 2 0 0 0-.13-.62 1.5 1.5 0 0 0-.66-.66c-.1-.05-.26-.1-.62-.13S16.22 4 15.5 4h-7c-.72 0-1.2 0-1.56.03s-.52.08-.62.13a1.5 1.5 0 0 0-.66.66c-.05.1-.1.26-.13.62-.03.37-.03.84-.03 1.56v11.33l6.5-3.46 6.5 3.46zm2 14.67L12 17.13l-8.5 4.54V7q-.01-1.03.04-1.72c.04-.48.12-.94.34-1.37a3.5 3.5 0 0 1 1.53-1.53c.43-.22.89-.3 1.37-.34q.7-.05 1.72-.04h7q1.02-.01 1.72.04c.48.04.94.12 1.37.34.66.34 1.2.87 1.53 1.53.22.43.3.89.34 1.37q.05.7.04 1.72z"], "share": ["M5 16c0 .72 0 1.2.03 1.56s.08.52.13.62q.23.43.66.66c.1.05.26.1.62.13.37.03.84.03 1.56.03h8c.72 0 1.2 0 1.56-.03s.52-.08.62-.13q.43-.23.66-.66c.05-.1.1-.26.13-.62.03-.37.03-.84.03-1.56v-2h2v2q.01 1.02-.04 1.72a4 4 0 0 1-.34 1.37 3.5 3.5 0 0 1-1.53 1.53c-.43.22-.89.3-1.37.34q-.7.05-1.72.04H8q-1.03.01-1.72-.04a4 4 0 0 1-1.37-.34 3.5 3.5 0 0 1-1.53-1.53 4 4 0 0 1-.34-1.37Q2.99 17.02 3 16v-2h2z", "m17.7 8.04-1.4 1.42-3.3-3.3V16h-2V6.16l-3.3 3.3-1.4-1.42 5.7-5.7z"]};
function icon(name,size=17){
  if(xIcons[name])return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="currentColor">'+xIcons[name].map(d=>'<path d="'+d+'"/>').join('')+'</svg>';
  let content='<path d="'+paths[name]+'"/>';
  if(name==='play')content='<path fill="currentColor" d="M6.8 4.6c0-1 1-1.4 1.8-.9l12 7.4q1.3.9 0 1.8l-12 7.4c-.8.5-1.8.1-1.8-.9Z" stroke="none"/>';
  if(name==='pause')content='<path fill="currentColor" stroke="none" d="M5.5 4h4.7v16H5.5zm8.3 0h4.7v16h-4.7z"/>';
  if(name==='grid')content=[4,12,20].flatMap(x=>[4,12,20].map(y=>'<circle cx="'+x+'" cy="'+y+'" r="1.6" fill="currentColor" stroke="none"/>')).join('');
  return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round">'+content+'</svg>';
}
$$('[data-icon]').forEach(e=>{
  e.insertAdjacentHTML('afterbegin',icon(e.dataset.icon,e.dataset.icon==='down'?14:17));
  if(e.title)e.setAttribute('aria-label',e.title);
});
const storage='hf-studio.01';
const fresh=name=>({...copy(sources[name]),twin:Twin.defaults()});
let models=Object.fromEntries(ids.map(name=>[name,fresh(name)])),id='rightDouble',twinMode=true,rendererChosen=false;
const unedited=Object.fromEntries(ids.map(name=>[name,JSON.stringify(models[name])]));
try {
  const saved=JSON.parse(localStorage.getItem(storage));
  if(saved&&ids.includes(saved.id)){
    for(const name of ids){
      const model=saved.models[name];
      model.twin=Twin.migrate(model.twin);
      Twin.output(model,sources[name],true);
    }
    // Twin paths is the default. Classic sticks only when someone picked it themselves.
    rendererChosen=saved.rendererChosen===true;
    twinMode=rendererChosen?saved.twinMode===true:true;
    models=saved.models;id=saved.id;
  }
}catch{}
// Open the construction view directly.
if(location.hash==='#twin-paths'){twinMode=true;showPaths=true}
const anim=()=>models[id], T=()=>tracks(anim());
const rotating=()=>twinMode&&anim().twin.construction==='rotate';
let preview;
const rendered=()=>preview??=Twin.project(anim(),twinMode);
// Width and depth live in the new shape poses. Show the exported scale
// adjustments and use crown X as a scalar control for each animated path.
function visibleTracks(){
  if(!twinMode)return T();
  const ts=tracks(rendered());
  if(!rotating()){
    const source=T();
    for(const i of [5,7])ts[i]=source[i];
  }
  return ts;
}
function setKeyValue(index,j,d,v){
  const value=rotating()?v/Twin.factor(index,j,d):twinMode?Twin.controlValue(index,j,d,v):v;
  T()[index].keys[j].s[d]=value;
}
const historyById=Object.fromEntries(ids.map(name=>[name,{undo:[],redo:[]}]));
let tab='motion',track=0,key=1,segment=0,axis=0,linked=true;
let frame=T()[3].keys[2].t,playing=false,loop=true,speed=1,zoom=1,overlay=false,grid=true;
let lastTick=0,saveTimer,noticeTimer,pendingEdit=null,playFromStart=true;
let bindings=[],paintCurve=()=>{};
function save(){
  clearTimeout(saveTimer);saveTimer=setTimeout(storeNow,230);
}
function storeNow(){
  try{localStorage.setItem(storage,JSON.stringify({id,models,twinMode,rendererChosen}))}catch{}
}
window.addEventListener('pagehide',storeNow);
function notice(msg){const n=$('#toast');n.textContent=msg;n.classList.add('show');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>n.classList.remove('show'),2200)}
function commit(token=''){
  const h=historyById[id];
  if(!token||token!==pendingEdit){
    h.undo.push(copy(anim()));if(h.undo.length>80)h.undo.shift();
    h.redo.length=0;
  }
  pendingEdit=token;save();actions();
}
function editEnd(){pendingEdit=null}
document.addEventListener('pointerup',editEnd);
document.addEventListener('focusout',editEnd);
function actions(){
  const h=historyById[id];
  $('#undo').disabled=!h.undo.length;$('#redo').disabled=!h.redo.length;
  $('#reset').disabled=JSON.stringify(anim())===unedited[id];
}
function restore(from,to){
  const h=historyById[id];
  if(!h[from].length)return;
  editEnd();h[to].push(anim());
  const ratio=frame/anim().op;models[id]=h[from].pop();frame=ratio*anim().op;
  save();rebuild(false);
}
$('#undo').onclick=()=>restore('undo','redo');
$('#redo').onclick=()=>restore('redo','undo');
$('#reset').onclick=()=>{commit();models[id]=fresh(id);playFromStart=true;frame=T()[3].keys[2].t;rebuild();notice('Variant reset · Undo available')};
function variantIcon(name){
  const left=name.startsWith('left'), dbl=name.endsWith('Double');
  const heart='<path d="M12 16C11 16 4 11 4 6.7a4.3 4.3 0 0 1 8-2.1A4.3 4.3 0 0 1 20 7C20 11 13 16 12 16Z"/>';
  return '<svg aria-hidden="true" width="23" height="20" viewBox="0 0 24 20" fill="currentColor"><g transform="'+(left?'translate(24 0) scale(-1 1)':'')+'"><g opacity=".34" transform="translate('+(dbl?-4:-2)+' 2) rotate(-18 12 9)">'+heart+'</g>'+(dbl?'<g opacity=".6" transform="translate(0 1)">'+heart+'</g>':'')+'<g transform="translate('+(dbl?4:2)+' 1) rotate(18 12 9)">'+heart+'</g></g></svg>';
}
$('#variants').innerHTML=ids.map(name=>'<button data-id="'+name+'">'+variantIcon(name)+label(name).replace(/Single|Double/,s=>s.toLowerCase())+'</button>').join('');
function switchVariant(name){
  if(!ids.includes(name))return;
  editEnd();selectedAnchor=null;id=name;key=1;segment=0;axis=primaryAxis(track);frame=0;
  rebuild();save();play(true);
}
$$('[data-id]').forEach(b=>b.onclick=()=>switchVariant(b.dataset.id));
function clearTwinLink(){
  if(location.hash==='#twin-paths')history.replaceState(null,'',location.pathname+location.search);
}
function setRenderer(twin){
  if(twinMode===twin)return;
  clearTwinLink();
  twinMode=twin;rendererChosen=true;selectedAnchor=null;
  editEnd();
  rebuild(false);
  save();
}
$('#classicMode').onclick=()=>setRenderer(false);
$('#twinMode').onclick=()=>setRenderer(true);
const stage=$('#stage'),canvas=$('#art'),ref=$('#reference');
let W=0,H=0,dpr=1;
function resize(){
  W=stage.clientWidth;H=stage.clientHeight;dpr=Math.min(3,window.devicePixelRatio||1);
  for(const c of [canvas,ref]){c.width=Math.round(W*dpr);c.height=Math.round(H*dpr)}
  paint();buildTimeline();
}
function paint(){
  const a=anim();
  canvas.classList.toggle('wireframe',showPaths&&twinMode);
  const small=W<520||H<240;
  const side=Math.max(1,Math.min(W-36,H-(small?52:44)))*zoom;
  const center=H/2+(small?10:0);
  const scale=side/Math.max(a.w,a.h),w=scale*a.w,h=scale*a.h;
  const corner=$('#frame');
  corner.style.width=w+'px';corner.style.height=h+'px';corner.style.top=center+'px';
  for(const c of [ref,canvas]){
    const ctx=c.getContext('2d');
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,c.width,c.height);
    if(c===ref&&!overlay)continue;
    const src=c===ref?sources[id]:rendered();
    ctx.save();
    ctx.setTransform(dpr*w/src.w,0,0,dpr*h/src.h,dpr*(W-w)/2,dpr*(center-h/2));
    ctx.beginPath();ctx.rect(0,0,src.w,src.h);ctx.clip();
    Engine.draw(ctx,src,c===ref?frame*src.op/a.op:frame,c===ref,c===canvas&&showPaths?collectPart:undefined);
    ctx.restore();
  }
  if(document.activeElement!==$('#now'))$('#now').value=String(Math.min(a.op-1,Math.floor(frame+.00001))).padStart(3,'0');
  $('#playhead').style.left=(frame/a.op*100)+'%';
  const marker=$('#curvepoint');
  if(marker)showPoint(marker);
  moveGraphCursor();
  if(showPaths)drawPaths();
  if(postMode)paintLike();
}
function play(on){
  playing=on;lastTick=performance.now();
  if(on&&(playFromStart||frame>=anim().op-0.001))frame=0;
  playFromStart=false;
  const p=$('#play');p.innerHTML=icon(on?'pause':'play',18);
  p.title=(on?'Pause':'Play')+' (Space)';p.setAttribute('aria-label',p.title);
  if(on){cancelAnimationFrame(play.raf);play.raf=requestAnimationFrame(tick)}
  else cancelAnimationFrame(play.raf);
}
function tick(time){
  if(!playing)return;
  const a=anim();frame+=Math.max(0,time-lastTick)*a.fr*speed/1000;lastTick=time;
  if(frame>=a.op){
    if(loop&&!likeOnce)frame%=a.op;else{frame=a.op-1;likeOnce=false;play(false)}
  }
  paint();
  if(playing)play.raf=requestAnimationFrame(tick);
}
function seek(f){play(false);frame=clamp(f,0,anim().op-.0001);paint()}
function step(by){seek(clamp(Math.round(frame)+by,0,anim().op-1))}
$('#play').onclick=()=>play(!playing);
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);
$('#now').onfocus=e=>{play(false);e.target.select()};
$('#now').onchange=e=>seek(Number(e.target.value)||0);
$('#now').onblur=()=>paint();
$('#speed').onchange=e=>speed=+e.target.value;
$('#loop').onclick=e=>{loop=!loop;e.currentTarget.setAttribute('aria-pressed',loop)};
stage.onclick=e=>{
  if(e.target!==stage)return;
  if(twinMode&&showPaths&&selectedAnchor){selectedAnchor=null;paint();return}
  frame=0;play(true);
};
function setZoom(z){zoom=z;$('#zoom').value=z;$('#zoomtext').textContent=z===1?'Fit':Math.round(z*100)+'%';$('#zless').disabled=z===.5;$('#zmore').disabled=z===3;paint()}
const zooms=[.5,.75,1,1.25,1.5,2,3];
// Post preview: the animation plays in place of the like icon at icon size.
let postMode=false,liked=false,likeOnce=false;
// Bounds of the outline icon's outer contour in its 24-unit box, drawn at 22px.
const HEART={x:1.5015,y:3,w:21.0011,h:18.52},ICON=22/24;
let likeFitKey='',likeFit=null;
// Measure the finished heart so it lands exactly on the outline icon, whatever the variant or edits.
function fitLike(a,src){
  const key=id+twinMode+JSON.stringify(a);
  if(key===likeFitKey)return likeFit;
  const n=480,c=document.createElement('canvas');c.width=c.height=n;
  const ctx=c.getContext('2d',{willReadFrequently:true});ctx.setTransform(n/src.w,0,0,n/src.h,0,0);
  Engine.draw(ctx,src,a.op-1,false);
  const d=ctx.getImageData(0,0,n,n).data;let x0=n,x1=-1,y0=n,y1=-1;
  // Sub-pixel edges: weight the boundary pixels by their coverage.
  const col=new Float32Array(n),row=new Float32Array(n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const v=d[(y*n+x)*4+3];if(v){if(v>col[x])col[x]=v;if(v>row[y])row[y]=v}}
  for(let i=0;i<n;i++){if(col[i]){if(x0===n)x0=i;x1=i}if(row[i]){if(y0===n)y0=i;y1=i}}
  if(x1<0){likeFitKey=key;return likeFit={x:0,y:0,w:1,h:1}}
  const left=x0+1-col[x0]/255,right=x1+col[x1]/255,top=y0+1-row[y0]/255,bottom=y1+row[y1]/255;
  likeFitKey=key;
  return likeFit={x:left/n,y:top/n,w:(right-left)/n,h:(bottom-top)/n};
}
function setPost(on){
  postMode=on;stage.classList.toggle('post-mode',on);$('#post').hidden=!on;
  $('#postView').setAttribute('aria-pressed',on);
  if(on){liked=false;likeOnce=false;play(false);frame=0;$('#like').setAttribute('aria-pressed',false);$('#likes').textContent='789'}
  paint();
}
function paintLike(){
  const a=anim(),c=$('#likeArt'),fit=playing&&likeFit&&likeFitKey.startsWith(id+twinMode+'{')?likeFit:fitLike(a,rendered());
  // Map the finished heart's bounds onto the outline icon's bounds on both axes.
  const sw=HEART.w*ICON/fit.w,sh=HEART.h*ICON/fit.h,pw=Math.round(sw*dpr),ph=Math.round(sh*dpr);
  if(c.width!==pw||c.height!==ph){c.width=pw;c.height=ph}
  c.style.width=sw+'px';c.style.height=sh+'px';
  c.style.left=(HEART.x*ICON-fit.x*sw)+'px';
  c.style.top=(HEART.y*ICON-fit.y*sh)+'px';
  const ctx=c.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,pw,ph);
  const card=$('#post'),room=Math.min(1,(H-120)/card.offsetHeight,(W-24)/card.offsetWidth);
  card.style.setProperty('--post-zoom',zoom*Math.max(.4,room));
  const show=liked||playing||frame>.001;
  $('#like').classList.toggle('on',show);
  if(!show)return;
  const src=rendered();ctx.setTransform(pw/src.w,0,0,ph/src.h,0,0);
  Engine.draw(ctx,src,Math.min(frame,a.op-1),false);
}
$('#postView').onclick=()=>setPost(!postMode);
// Resetting the variant also clears the like.
$('#reset').addEventListener('click',()=>{if(postMode&&liked){liked=likeOnce=false;$('#like').setAttribute('aria-pressed',false);$('#likes').textContent='789';paint()}});
$('#like').onclick=e=>{
  e.stopPropagation();liked=!liked;
  $('#like').setAttribute('aria-pressed',liked);$('#likes').textContent=liked?'790':'789';
  if(liked){frame=0;likeOnce=true;play(true)}else{likeOnce=false;play(false);frame=0;paint()}
};
$('#zoom').onchange=e=>setZoom(+e.target.value);
$('#zless').onclick=()=>setZoom(zooms[Math.max(0,zooms.indexOf(zoom)-1)]);
$('#zmore').onclick=()=>setZoom(zooms[Math.min(6,zooms.indexOf(zoom)+1)]);
$('#compare').onclick=e=>{overlay=!overlay;e.currentTarget.setAttribute('aria-pressed',overlay);paint();if(overlay)notice('Original overlaid in gray')};
$('#grid').onclick=e=>{grid=!grid;e.currentTarget.setAttribute('aria-pressed',grid);stage.classList.toggle('grid',grid)};
function setStageDark(on){stage.classList.toggle('dark',on);$('#theme').setAttribute('aria-pressed',on);paint()}
$('#theme').onclick=()=>setStageDark(!stage.classList.contains('dark'));
function applyTheme(theme,save){
  const dark=theme==='dark',button=$('#appTheme');
  document.documentElement.dataset.theme=theme;
  button.innerHTML=icon(dark?'sun':'moon');button.title=(dark?'Light':'Dark')+' mode (D)';
  button.setAttribute('aria-label',button.title);button.setAttribute('aria-pressed',dark);
  $('meta[name=theme-color]').content=dark?'#111111':'#ffffff';
  setStageDark(dark);
  if(save)try{localStorage.setItem('hf-theme',theme)}catch{}
}
$('#appTheme').onclick=()=>applyTheme(document.documentElement.dataset.theme==='dark'?'light':'dark',true);

function expand(){
  const on=document.body.classList.toggle('expanded');$('#focus').innerHTML=icon(on?'small':'expand');$('#focus').title=(on?'Exit':'Expand')+' preview (F)';$('#focus').setAttribute('aria-label',$('#focus').title);
}
$('#focus').onclick=expand;
function toggleTimeline(show){
  document.body.classList.toggle('timeline-open',show);
  $('#collapse').setAttribute('aria-expanded',show);displayTimeline();
}
$('#collapse').onclick=()=>toggleTimeline($('#graphbar').hidden);
function pointer(e,move,up=()=>{}){
  const original=e.pointerId;e.preventDefault();
  function run(evt){if(evt.pointerId===original)move(evt)}
  function end(evt){
    if(evt.pointerId!==original)return;
    window.removeEventListener('pointermove',run);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);up();editEnd();
  }
  window.addEventListener('pointermove',run);window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);
}
function choose(t,k,jump=true){
  if(document.body.classList.contains('expanded'))expand();
  if(track!==t)axis=primaryAxis(t);
  track=t;key=k;segment=Math.min(k,T()[track].keys.length-2);tab='keys';
  if(jump)seek(T()[track].keys[key].t);
  rebuild();
}
const area=$('#trackarea');
function timeAt(e){const r=area.getBoundingClientRect();return clamp((e.clientX-r.left)/r.width,0,1)*anim().op}
function buildTimeline(){
  const a=anim(),ts=T(),op=a.op;
  $('#end').textContent='/ '+op+' f';
  $('#timing').innerHTML='<span>'+a.fr+' fps</span><span>'+(op/a.fr).toFixed(2)+' s</span>';
  if($('#timeline').hidden)return;
  const rowLabels=['Scale','Position','Rotation','Flip'];
  const tt=['scale','position','rotation','flip'];
  $('#tracklabels').innerHTML='<span class="meta">'+icon('keys',14)+Engine.count(a)+' keys</span>'+rowLabels.map((s,i)=>'<button data-lane="'+i+'" class="'+(Math.min(track,3)===i?'active':'')+'">'+icon(tt[i],16)+s+'</button>').join('');
  $$('[data-lane]').forEach(el=>el.onclick=()=>{
    const n=+el.dataset.lane,ks=ts[n].keys;
    const k=ks.reduce((best,val,i)=>Math.abs(val.t-frame)<Math.abs(ks[best].t-frame)?i:best,0);
    choose(n,k)
  });
  const max=Math.max(2,Math.floor(area.clientWidth/46));
  const spacing=[1,2,5,10,15,20,30,40,50,60,90,100,120,150,200,240,300,400,500,600,900,1000,1500,2000,3000,5000,7200].find(d=>d>=op/max)||op;
  let ticks='';
  const div=spacing>=5?5:spacing;
  for(let j=0;j<=op*div/spacing+.00001;j++){
    const f=j*spacing/div,major=j%div===0;
    ticks+='<i class="tick '+(major?'major':'')+'" style="left:'+f/op*100+'%">'+(major?'<span>'+Math.round(f)+'</span>':'')+'</i>';
  }
  $('#ruler').innerHTML=ticks;
  const parts=[[0],[1],[2],[3,4,5,6,7]];
  $('#lanes').innerHTML=parts.map((part,r)=>{
    const times=[...new Set(part.flatMap(n=>ts[n].keys.map(k=>k.t)))].sort((a,b)=>a-b);
    const pts=times.map(f=>{
      const chosen=tab==='keys'&&part.includes(track)&&ts[track].keys[key].t===f;
      return '<button class="diamond '+(chosen?'chosen':'')+'" data-f="'+f+'" data-row="'+r+'" style="left:'+f/op*100+'%" title="'+rowLabels[r]+' · '+f+'f · Drag to retime" aria-label="'+rowLabels[r]+' at frame '+f+'"></button>';
    }).join('');
    return '<div class="lane '+(part.includes(track)?'active':'')+'"><i class="run" style="left:'+times[0]/op*100+'%;width:'+(times.at(-1)-times[0])/op*100+'%"></i>'+pts+'</div>';
  }).join('');
}
function keyGroup(btn){
  const start=+btn.dataset.f,row=+btn.dataset.row;
  const group=T().filter(t=>Math.min(t.index,3)===row).flatMap(t=>t.keys.flatMap((k,j)=>k.t===start?[{keys:t.keys,k,j,idx:t.index}]:[]));
  return {group,selected:group.find(g=>g.idx===track)||group[0],start};
}
area.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  const btn=e.target.closest('.diamond');
  if(!btn){
    const scrub=ev=>seek(ev.shiftKey?timeAt(ev):Math.min(anim().op-1,Math.round(timeAt(ev))));
    scrub(e);pointer(e,scrub);return;
  }
  const {group,selected,start}=keyGroup(btn);
  let lo=0,hi=anim().op-.001;
  for(const g of group){const [low,high]=Engine.bounds(anim(),g.keys,g.j);lo=Math.max(lo,low);hi=Math.min(hi,high)}
  const initial=timeAt(e);seek(start);
  let dragged=false;
  pointer(e,ev=>{
    if(!dragged&&Math.abs(ev.clientX-e.clientX)<3)return;
    if(!dragged){commit('retime');dragged=true}
    const t=start+timeAt(ev)-initial;
    const next=clamp(ev.shiftKey?round(t):Math.round(t),lo,hi);
    for(const g of group)g.k.t=next;
    frame=next;sync();save();
  },()=>choose(selected.idx,selected.j));
});
area.addEventListener('click',e=>{
  const btn=e.target.closest('.diamond');
  if(e.detail===0&&btn){const {selected}=keyGroup(btn);choose(selected.idx,selected.j)}
});


// The inspector binds to references inside each original property, never to sampled values.
const pane=$('#pane');
const fmt=x=>String(Math.round(x*1e6)/1e6);
function field(name,get,set,unit='',min=-5000,max=5000,step=1,prefix='',focus=null){
  const j=bindings.push({name,get,set,min,max,step,focus})-1;
  return '<label class="field">'+(prefix?'<b>'+prefix+'</b>':'')+'<input type="number" inputmode="decimal" aria-label="'+name+'" title="'+name+'" data-num="'+j+'" min="'+min+'" max="'+max+'" step="any">'+(unit?'<span>'+unit+'</span>':'')+'</label>';
}
function slider(name,get,set,unit,lo,hi,focus,step=1,min=lo,max=hi){
  const n=bindings.length;
  return '<div class="row"><label for="slider'+n+'">'+name+'</label><input id="slider'+n+'" type="range" min="'+lo+'" max="'+hi+'" step="'+step+'" data-slider="'+n+'">'+field(name,get,set,unit,min,max,step,'',focus)+'</div>';
}
function colorControl(name,refs){
  const j=bindings.push({color:true,get:()=>Engine.hex(refs[0].c.k),set:v=>refs.forEach(r=>r.c.k=Engine.rgb(v))})-1;
  return '<div class="color"><input aria-label="'+name+'" type="color" data-color="'+j+'"><input aria-label="'+name+' hex" type="text" spellcheck="false" maxlength="7" data-hex="'+j+'"></div>';
}
function select(id,options,value,name){
  return '<label class="inline-select"><select id="'+id+'" aria-label="'+name+'">'+options.map(([v,label])=>'<option value="'+v+'" '+(v===value?'selected':'')+'>'+label+'</option>').join('')+'</select><i>'+icon('down',14)+'</i></label>';
}
const resetButton=(id,name)=>'<button data-reset="'+id+'" title="Reset '+name+'" aria-label="Reset '+name+'">'+icon('reset',15)+'</button>';
const block=(title,rows,tools='',cls='')=>'<section class="block '+cls+'"><div class="heading"><h3>'+title+'</h3>'+tools+'</div>'+rows+'</section>';
const line=(n,v)=>'<div class="line"><span>'+n+'</span>'+v+'</div>';
function pair(name,arr,unit='',min=-5000,max=5000,labels=['X','Y']){
  return line(name,'<div class="pair">'+[0,1].map(i=>field(name+' '+labels[i],()=>arr[i],v=>arr[i]=v,unit,min,max,1,labels[i])).join('')+'</div>');
}
function currentTrackSelector(){
  return select('keytrack',visibleTracks().map(t=>[t.index,t.name]),track,'Animated property');
}
function motionPanel(){
  const ts=T(),[s,p,r,b,rear,rx,front,fx]=ts.map(t=>t.keys);
  const flipIndices=b.length===3?[1]:[1,3];
  function target(n,j){return ()=>ts[n].keys[j].t}
  let out=block('Transform',
    slider('Peak scale',()=>s[1].s[0],v=>s[1].s[0]=s[1].s[1]=v,'%',0,260,target(0,1),1,-800,800)+
    slider('Lift',()=>-p[1].s[1],v=>p[1].s[1]=-v,'px',-100,200,target(1,1),1,-2000,2000)+
    slider('Tilt',()=>r[1].s[0],v=>r[1].s[0]=v,'°',-60,60,target(2,1),1,-3600,3600)+
    slider('Rebound',()=>p[2].s[1],v=>p[2].s[1]=v,'px',-50,100,target(1,2),1,-2000,2000),
    resetButton('motion','transform'));
  out+=block('Flip',
    slider('Width',()=>b[1].s[0],v=>flipIndices.forEach(j=>b[j].s[0]=v),'%',0,120,target(3,1),1,-500,500)+
    slider('Depth',()=>front[1].s[1]-100,v=>flipIndices.forEach(j=>{front[j].s[1]=100+v;rear[j].s[1]=100-v}),'%',-50,50,target(6,1),1,-200,200)+
    slider('Spread',()=>visibleTracks()[5].keys[0].s[0],v=>{
      for(let j=0;j<rx.length;j+=2){
        setKeyValue(5,j,0,j===0?v:-v);
        fx[j].s[0]=-rx[j].s[0];
      }
    },rotating()?'°':'px',0,rotating()?60:100,target(5,2),rotating() ? .1 : 1,-500,500),
    resetButton('flip','flip'));
  return out;
}
function keyPanel(){
  const t=visibleTracks()[track],ks=T()[track].keys,k=ks[key],lim=Engine.bounds(anim(),ks,key);
  const tButtons=ks.map((v,i)=>'<button aria-pressed="'+(i===key)+'" data-k="'+i+'" title="Key '+(i+1)+' at '+v.t+' frames">'+fmt(Math.round(v.t*100)/100)+'</button>').join('');
  const focus=()=>k.t;
  let krows='<div class="keysel">'+tButtons+'</div>';
  krows+=line('Frame',field('Keyframe time',()=>k.t,v=>k.t=v,'f',lim[0],lim[1],1,'',focus));
  const names=t.dims===2?['X','Y']:[t.name];
  for(let i=0;i<names.length;i++) {
    const scale=t.unit==='%',range=scale?[-100,300]:t.unit==='°'?[-90,90]:[-180,180];
    krows+=slider(names[i],()=>visibleTracks()[track].keys[key].s[i],v=>setKeyValue(track,key,i,v),t.unit,range[0],range[1],focus,1,-10000,10000);
  }
  if(twinMode&&!rotating()&&[3,4,6].includes(track)){
    krows+='<p class="caption">The paths include the original flip. A scale of 100% keeps their source dimensions.</p>';
  }
  if(t.index>=3)krows+='<p class="caption">This changes one property. Drag a Flip diamond on the timeline to retime all keys at that frame.</p>';
  return block('Property',krows,currentTrackSelector());
}
function shapePanel(){
  const a=anim(),ls=a.layers,root=ls[0].ks,parts=ls.slice(2).map(l=>l.shapes[0].it);
  const fills=parts.map(p=>p[1]);
  let html=block('Heart',line('Fill',colorControl('Heart color',twinMode?[fills[1],fills[2],fills[0]]:fills))+
    line('Direction','<label class="check"><input type="checkbox" id="mirror" '+(root.s.k[0]<0?'checked':'')+'>Mirror horizontally</label>')+
    pair('Center',root.p.k,'px')+pair('Scale',root.s.k,'%')+
    line('Angle',field('Global angle',()=>root.r.k,v=>root.r.k=v,'°'))+
    pair('Pivot',root.a.k,'px')+pair('Heart pivot',ls[1].ks.a.k,'px')+
    (id==='leftDouble'?'<p class="caption">Left Double originally faced right. Turn off mirroring for the source direction.</p>':''),
    resetButton('shape','shape'));
  function details(title,content){return '<details><summary>'+title+'<i>'+icon('down',15)+'</i></summary>'+content+'</details>'}
  if(twinMode){
    const g=a.twin;
    const symmetric='<label class="check"><input type="checkbox" id="symmetry" '+(g.symmetric?'checked':'')+'>Mirror sides</label>';
    const restore=resetButton('profile','lobe profile to the original heart');
    html+=block('Lobe profile',pair('Shared tip',g.tip,'px')+
      (rotating()?'<p class="caption">This custom profile uses the older rotation method. Reset the profile to match the original heart.</p>':'')+
      '<p class="caption">Both lobes use this path. Turn on Paths and select an anchor to adjust its handles.</p>','<div class="righttools">'+symmetric+restore+'</div>');
    for(const [j,title] of ['Tip','Left shoulder','Crown','Right shoulder'].entries()){
      if(g.symmetric&&j===3)continue;
      let props='';
      for(const [part,name] of [['v','Point'],['i','In tangent'],['o','Out tangent']]){
        if(j===0&&part==='v'||g.symmetric&&j%2===0&&part==='o')continue;
        const arr=g.profile[part][j];
        const xy=[0,1].map(d=>{
          if(g.symmetric&&j===2&&part==='v'&&d===0)return '';
          const axis=d?'Y':'X';
          return field(title+' '+name+' '+axis,()=>arr[d],
            v=>Twin.edit(g,part,j,d?arr[0]:v,d?v:arr[1]),'px',-5000,5000,1,axis);
        });
        props+=line(g.symmetric&&j%2===0&&part==='i'?'Tangent':name,'<div class="pair">'+xy.join('')+'</div>');
      }
      html+=details(g.symmetric&&j===1?'Shoulders':title,props);
    }
    for(const j of [1,2]){
      const title=j===1?'Rear lobe':'Front lobe',fill=fills[j];
      html+=details(title,line('Fill',colorControl(title+' color',[fill]))+
        line('Opacity',field(title+' opacity',()=>fill.o.k,v=>fill.o.k=v,'%',0,100)));
    }
    return html;
  }
  for(const [i,part] of parts.entries()){
    const [sh,fill,group]=part,k=ls[i+2].ks,title=['Bottom','Rear lobe','Front lobe'][i];
    let props=line('Fill',colorControl(title+' color',[fill]))+line('Opacity',field(title+' opacity',()=>fill.o.k,v=>fill.o.k=v,'%',0,100));
    props+=i?line('Y offset',field(title+' Y',()=>k.p.y.k,v=>k.p.y.k=v,'px')):pair('Offset',k.p.k,'px');
    props+=line('Angle',field(title+' rotation',()=>k.r.k,v=>k.r.k=v,'°'))+pair('Anchor',k.a.k,'px');
    if(i)props+=pair('Size',sh.s.k,'px',0,5000,['W','H'])+pair('Center',sh.p.k,'px');
    else for(let j=0;j<3;j++){
      const path=sh.ks.k;
      props+='<h4>'+['Right vertex','Tip','Left vertex'][j]+'</h4>'+pair('Point',path.v[j])+pair('In tangent',path.i[j])+pair('Out tangent',path.o[j]);
    }
    props+='<h4>Group transform</h4>'+pair('Position',group.p.k)+pair('Scale',group.s.k,'%')+pair('Anchor',group.a.k)+line('Rotation',field(title+' group rotation',()=>group.r.k,v=>group.r.k=v,'°'))+line('Opacity',field(title+' group opacity',()=>group.o.k,v=>group.o.k=v,'%',0,100))+line('Layer alpha',field(title+' layer opacity',()=>k.o.k,v=>k.o.k=v,'%',0,100));
    html+=details(title,props);
  }
  return html;
}
function timingPanel(){
  const a=anim(),last=()=>Math.max(...T().map(t=>t.keys.at(-1).t));
  const retime=v=>{
    const ratio=frame/a.op;
    // Keep one reference while a multi-digit duration is being typed.
    if(pendingEdit&&pendingEdit.dataset?.num!==undefined){
      const base=historyById[id].undo.at(-1);
      a.op=base.op;
      const ts=tracks(base);
      T().forEach((t,i)=>t.keys.forEach((k,j)=>k.t=ts[i].keys[j].t));
    }
    Engine.retime(a,v);frame=a.op*ratio;
  };
  return block('Composition',
    line('Duration',field('Duration in seconds',()=>a.op/a.fr,v=>retime(Math.round(v*a.fr)),'s',1/a.fr,14400/a.fr,.05))+
    line('Length',field('Length in frames',()=>a.op,v=>retime(v),'f',1,14400))+
    line('Frame rate',field('Frame rate',()=>a.fr,v=>a.fr=v,'fps',1,240,1))+
    line('End hold',field('Frames after the last key',()=>a.op-last(),v=>{
      a.op=clamp(Math.ceil(round(last()+v)),Math.floor(last())+1,14400);
      for(const layer of a.layers)layer.op=a.op;frame=Math.min(frame,a.op-.001);
    },'f',.001,14400))+
    '<p class="caption">Duration retimes the existing keys. End hold adjusts only the time after the last key.</p>',resetButton('timing','timing'),'timing');
}
function curvePanel(){
  const ts=T(),t=ts[track],ks=t.keys,k=ks[segment];
  const multiple=Array.isArray(k.o.x)&&t.dims>1;
  const options=ks.slice(0,-1).map((u,i)=>[i,fmt(Math.round(u.t*100)/100)+' – '+fmt(Math.round(ks[i+1].t*100)/100)+' f']);
  const link=multiple?'<label class="check" title="Edit the easing of both axes together"><input type="checkbox" id="linked" '+(linked?'checked':'')+'>Link X/Y</label>':'';
  let header=tab==='motion'?currentTrackSelector():'';
  let axisSelect=multiple?select('axis',[[0,'X'],[1,'Y']],axis,'Easing axis'):'';
  const nums=[0,1,2,3].map(n=>field(['Outgoing X','Outgoing Y','Incoming X','Incoming Y'][n],()=>Engine.handles(k,axis)[n],v=>Engine.setHandle(k,axis,n,v,linked),'',n%2?-8:0,n%2?8:1,.01));
  const chart='<svg id="curve" role="group" aria-label="Cubic Bézier timing curve"></svg>';
  const rows='<div class="curveoptions">'+select('segments',options,segment,'Curve segment')+axisSelect+link+'</div>'+chart+'<div class="curveMeta"><div class="pair">'+nums[0]+nums[1]+'</div><div class="pair">'+nums[2]+nums[3]+'</div></div>';
  paintCurve=renderCurve;
  return block('Easing',rows,'<div class="righttools">'+header+resetButton('curve','this easing')+'</div>','easing');
}
let plot={};
function showPoint(el){
  const {k,end,pos,dim}=plot;
  if(!k)return;
  if(frame<k.t||frame>end){el.style.visibility='hidden';return}
  const x=(frame-k.t)/(end-k.t),y=Engine.ease(x,Engine.handles(k,dim));
  const [px,py]=pos(x,y);
  el.style.visibility='visible';el.setAttribute('cx',px);el.setAttribute('cy',py);
}
function renderCurve(){
  const el=$('#curve');if(!el)return;
  const ks=T()[track].keys,k=ks[segment],end=ks[segment+1].t;
  const [x1,y1,x2,y2]=Engine.handles(k,axis);
  const w=el.clientWidth,h=el.clientHeight,px=17,py=18;
  const low=plot.drag?plot.low:Math.min(0,y1,y2),high=plot.drag?plot.high:Math.max(1,y1,y2);
  const pos=(x,y)=>[px+x*(w-2*px),py+(high-y)*(h-2*py)/(high-low)];
  plot={k,end,pos,dim:axis,low,high,drag:plot.drag};
  const start=pos(0,0),finish=pos(1,1),one=pos(x1,y1),two=pos(x2,y2);
  const path=(s,color,width=1)=>'<path fill="none" stroke="'+color+'" stroke-width="'+width+'" d="'+s+'"/>';
  const circle=(at,r,fill,stroke='none',sw=1.5,attr='')=>'<circle cx="'+at[0]+'" cy="'+at[1]+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" '+attr+'/>';
  let markup='';
  for(let i=0;i<=8;i++){
    const x=pos(i/8,0)[0];markup+=path('M'+x+' 0V'+h,'var(--g-grid)');
  }
  for(let i=0;i<=4;i++)markup+=path('M0 '+pos(0,i/4)[1]+'H'+w,'var(--g-grid)');
  markup+=path('M'+start+'L'+one+'M'+finish+'L'+two,'var(--g-arm)',1.4);
  markup+=path('M'+start+'C'+one+' '+two+' '+finish,'var(--pink)',2.5);
  for(const pt of [start,finish])markup+=circle(pt,3.5,'var(--g-point)');
  markup+='<circle id="curvepoint" r="4" fill="var(--pink)" stroke="var(--g-fill)" stroke-width="1.5" visibility="hidden"/>';
  for(const [i,pt] of [one,two].entries()){
    markup+=circle(pt,5.2,'var(--g-fill)','var(--g-handle)',1.8)+circle(pt,14,'transparent','none',0,'data-handle="'+i+'"');
  }
  el.innerHTML=markup;
  showPoint($('#curvepoint'));
  el.onpointerdown=e=>{
    if(e.target.dataset.handle===undefined||e.button!==0)return;
    const n=+e.target.dataset.handle*2,box=el.getBoundingClientRect();
    plot.drag=true;
    pointer(e,evt=>{
      commit('curve');
      const x=clamp((evt.clientX-box.left-1-px)/(w-2*px),0,1);
      const y=clamp(high-(evt.clientY-box.top-1-py)*(high-low)/(h-2*py),-8,8);
      Engine.setHandle(k,axis,n,+x.toFixed(3),linked);
      Engine.setHandle(k,axis,n+1,+y.toFixed(3),linked);
      if(!playing){frame=k.t+(end-k.t)*.5;playFromStart=false}
      sync(false);
    },()=>{plot.drag=false;renderCurve()});
  };
}
function resetPart(part){
  const original=copy(sources[id]),orig=tracks(original),ts=T(),a=anim();commit();
  if(part==='curve'){
    const k=ts[track].keys[segment],base=orig[track].keys[segment];
    k.i=base.i;k.o=base.o;
  }
  if(part==='motion'||part==='flip')ts.forEach((t,i)=>{
    if((i<3)===(part==='motion'))t.keys.forEach((k,j)=>k.s=orig[i].keys[j].s);
  });
  if(part==='timing'){
    a.op=original.op;a.fr=original.fr;
    a.layers.forEach(l=>l.op=a.op);
    ts.forEach((t,i)=>t.keys.forEach((k,j)=>k.t=orig[i].keys[j].t));frame=0;
  }
  if(part==='profile'){
    selectedAnchor=null;
    a.twin=Twin.defaults();
  }
  if(part==='shape'){
    const restored=original;
    restored.twin=twinMode?Twin.defaults():a.twin;
    if(twinMode){
      // Retain Classic-only geometry when resetting this profile.
      restored.layers.splice(2,3,...a.layers.slice(2));
      for(let j=2;j<5;j++)restored.layers[j].shapes[0].it[1]=copy(sources[id].layers[j].shapes[0].it[1]);
    }
    orig.forEach((t,i)=>t.keys.splice(0,t.keys.length,...ts[i].keys));
    restored.op=a.op;restored.fr=a.fr;restored.layers.forEach(l=>l.op=a.op);
    models[id]=restored;
  }
  rebuild(false);
}
function renderPanel(top=false){
  const scroll=top?0:pane.scrollTop;
  bindings=[];paintCurve=()=>{};
  $$('[data-tab]').forEach(b=>b.setAttribute('aria-selected',tab===b.dataset.tab));
  const t=T()[track];
  segment=clamp(segment,0,t.keys.length-2);key=clamp(key,0,t.keys.length-1);
  if(t.dims===1)axis=0;
  pane.innerHTML=tab==='shape'?shapePanel():(tab==='motion'?motionPanel():keyPanel())+curvePanel()+(tab==='motion'?timingPanel():'');
  pane.scrollTop=scroll;
  $$('[data-reset]').forEach(b=>b.onclick=()=>resetPart(b.dataset.reset));
  $$('[data-k]').forEach(b=>b.onclick=()=>choose(track,+b.dataset.k));
  if($('#keytrack'))$('#keytrack').onchange=e=>{
    track=+e.target.value;segment=0;key=0;axis=primaryAxis(track);
    if(tab==='keys')seek(T()[track].keys[key].t);
    rebuild(false);
  };
  if($('#segments'))$('#segments').onchange=e=>{
    segment=+e.target.value;key=segment;
    if(!playing)frame=(T()[track].keys[segment].t+T()[track].keys[segment+1].t)/2;
    rebuild(false);
  };
  if($('#axis'))$('#axis').onchange=e=>{axis=+e.target.value;sync(false)};
  if($('#linked'))$('#linked').onchange=e=>linked=e.target.checked;
  if($('#symmetry'))$('#symmetry').onchange=e=>{
    commit();Twin.symmetry(anim().twin,e.target.checked);rebuild(false);
  };
  if($('#mirror'))$('#mirror').onchange=()=>{commit();const k=anim().layers[0].ks.s.k;k[0]=-k[0];sync(false)};
  wireFields();
}
// Keep computed angles and profile dimensions legible in narrow fields.
// Focus reveals the full precision without writing rounded values to the model.
function fieldText(binding,v){
  return twinMode&&(tab==='shape'||binding.name==='Spread'||binding.name.endsWith('angle'))
    ?fmt(Math.round(v*100)/100):fmt(v);
}
function wireFields(){
  for(const el of $$('[data-num],[data-slider]')){
    const b=bindings[+(el.dataset.num??el.dataset.slider)],range=el.type==='range';
    const setVal=(finish=false)=>{
      if(!el.value.trim()||!Number.isFinite(+el.value)){if(finish)el.value=fmt(b.get());return}
      let v=+el.value;
      if(!finish&&(v<b.min||v>b.max))return;
      v=round(clamp(v,b.min,b.max));
      if(v!==b.get()){
        commit(el);b.set(v);
        if(!playing&&b.focus){frame=b.focus();playFromStart=tab==='motion'}
        else if(tab!=='shape'&&!playing&&(b.name.startsWith('Out')||b.name.startsWith('Incom'))){
          const ks=T()[track].keys;frame=(ks[segment].t+ks[segment+1].t)/2;playFromStart=false;
        }
        sync();
      }
      if(finish)el.value=fmt(b.get());
    };
    el.oninput=()=>setVal();
    el.onchange=()=>{setVal(true);editEnd()};
    if(!range){
      el.onfocus=()=>{el.value=fmt(b.get());el.select()};
      el.onblur=()=>{el.value=fieldText(b,b.get())};
      el.onkeydown=e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){
        e.preventDefault();el.value=fmt(b.get()+b.step*(e.shiftKey?10:e.altKey?.1:1)*(e.key==='ArrowUp'?1:-1));setVal(true)
      }};
    }
  }
  for(const el of $$('[data-color],[data-hex]')){
    const b=bindings[+(el.dataset.color??el.dataset.hex)];
    el.oninput=()=>{if(/^#?[a-f\d]{6}$/i.test(el.value)){commit(el);b.set(el.value);sync(false)}};
    el.onblur=()=>el.value=b.get();
    el.onchange=editEnd;
  }
}
function sync(timeline=true){
  preview=null;
  for(const el of $$('[data-num],[data-slider],[data-color],[data-hex]')){
    const d=el.dataset,b=bindings[+(d.num??d.slider??d.color??d.hex)],v=b.get();
    if(el.type==='range'){
      el.value=v;el.style.setProperty('--progress',clamp((v-el.min)/(el.max-el.min)*100,0,100)+'%');
    }else if(el!==document.activeElement)el.value=b.color?v:fieldText(b,v);
  }
  const ks=T()[track].keys;
  $$('[data-k]').forEach((e,i)=>{e.textContent=fmt(Math.round(ks[i].t*100)/100);e.title='Key '+(i+1)+' at '+ks[i].t+' frames'});
  $$('#segments option').forEach((e,i)=>e.textContent=fmt(Math.round(ks[i].t*100)/100)+' – '+fmt(Math.round(ks[i+1].t*100)/100)+' f');
  const a=anim(),color=Engine.hex(a.layers[twinMode?3:2].shapes[0].it[1].c.k);
  $('#fill i').style.background=color;$('#fill span').textContent=color;
  $('#size').textContent=a.w+' × '+a.h;
  if($('#mirror'))$('#mirror').checked=a.layers[0].ks.s.k[0]<0;
  if(timeline)buildTimeline();paintCurve();renderGraph();paint();actions();
}
function rebuild(top=true){
  preview=null;
  $('#classicMode').setAttribute('aria-pressed',!twinMode);
  $('#twinMode').setAttribute('aria-pressed',twinMode);
  $('#graphTrack').innerHTML=visibleTracks().map(t=>'<option value="'+t.index+'">'+t.name+'</option>').join('');
  $('#graphTrack').value=track;
  $$('[data-id]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===id));
  renderPanel(top);sync();
}
function showTab(name){
  if(document.body.classList.contains('expanded'))expand();
  if(name==='keys'&&tab!=='keys'){
    const ks=T()[track].keys;
    key=ks.reduce((best,k,j)=>Math.abs(k.t-frame)<Math.abs(ks[best].t-frame)?j:best,0);
    segment=Math.min(key,ks.length-2);
    if(!playing)seek(ks[key].t);
  }
  tab=name;rebuild();
}
$$('[data-tab]').forEach(b=>b.onclick=()=>showTab(b.dataset.tab));
$('#fill').onclick=()=>showTab('shape');
$('#timing').onclick=()=>{showTab('motion');pane.scrollTop=pane.scrollHeight};


function menu(open){
  $('#export').setAttribute('aria-expanded',open);$('#exports').hidden=!open;
  $('#export-title').textContent=label(id)+(twinMode?' · Twin paths':'');
  $('#stats').textContent=Engine.count(anim())+' keyframes · '+anim().fr+' fps · '+(anim().op/anim().fr).toFixed(2)+' s';
}
$('#export').onclick=()=>menu($('#exports').hidden);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.popup-anchor'))menu(false)});
async function download(format){
  const batch=format.startsWith('all'),json=format.endsWith('json');
  const ext=json?'.json':'.lottie',suffix=twinMode?'_twin':'';
  const entries=await Promise.all((batch?ids:[id]).map(async name=>{
    const source=Twin.output(models[name],window.ORIGINALS[name],twinMode);
    return {name:Engine.basename(name)+suffix+ext,bytes:json?JSON.stringify(source):await ZipKit.compact(source)};
  }));
  const file=batch?ZipKit.pack(entries):entries[0].bytes;
  const mime=batch?'application/zip':json?'application/json':'application/vnd.lottie+zip';
  const url=URL.createObjectURL(new Blob([file],{type:mime}));
  const anchor=document.createElement('a');
  anchor.href=url;anchor.download=batch?'heart_flips'+suffix+'_'+ext.slice(1)+'.zip':entries[0].name;
  document.body.appendChild(anchor);anchor.click();anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
  notice(batch?'Four animations · 124 original keys':entries[0].name+' · '+Engine.count(anim())+' keys');
}
$$('[data-export]').forEach(b=>b.onclick=async()=>{
  menu(false);
  try{await download(b.dataset.export)}catch(error){notice(error.message)}
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(!$('#exports').hidden)menu(false);
    else if(document.body.classList.contains('expanded'))expand();
    else e.target.blur();return;
  }
  if(['INPUT','SELECT'].includes(e.target.tagName)){if(e.key==='Enter')e.target.blur();return}
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'#redo':'#undo').click();return}
  if(e.metaKey||e.altKey||e.ctrlKey)return;
  if(e.code==='Space'&&(!e.target.matches('button:focus-visible')||e.target===$('#play'))){e.preventDefault();play(!playing)}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step((e.key==='ArrowLeft'?-1:1)*(e.shiftKey?10:1))}
  if(e.key.toLowerCase()==='f')expand();
  if(e.key.toLowerCase()==='p')$('#pathToggle').click();
  if(e.key.toLowerCase()==='d')$('#appTheme').click();
  if(e.key.toLowerCase()==='v')$('#postView').click();
});
initGraph();
const compact=matchMedia('(max-height:550px) and (orientation:landscape)');
compact.addEventListener('change',()=>{if(compact.matches)toggleTimeline(false)});
toggleTimeline(false);
rebuild();resize();
applyTheme(document.documentElement.dataset.theme==='dark'?'dark':'light');
new ResizeObserver(()=>{resize();paintCurve()}).observe(stage);
new ResizeObserver(()=>paintCurve()).observe(pane);

