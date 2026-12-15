'use strict';
// The plot is in real frame/value space. Lottie's incoming and outgoing handles
// both live on the first key of each segment, in normalized coordinates.
let graphMode=true,fitToKeys=true,showPaths=false,graphState=null,graphLock=null;
const primaryAxis=t=>[1,4,6].includes(t)?1:0;
const pretty=n=>String(Math.round(n*100)/100).replace('-','−');
function displayTimeline(){
  const open=document.body.classList.contains('timeline-open');
  $('#graphbar').hidden=!open;
  $('#graph').hidden=!open||!graphMode;
  $('#timeline').hidden=!open||graphMode;
  $('#viewGraph').setAttribute('aria-pressed',graphMode);
  $('#viewKeys').setAttribute('aria-pressed',!graphMode);
  $('#graphChoice').hidden=$('#graphFit').hidden=$('#graphValue').hidden=!graphMode;
  buildTimeline();renderGraph();
}
function gridStep(range,divisions) {
  const raw=range/divisions;
  const scale=Math.pow(10,Math.floor(Math.log10(raw)));
  return ([1,2,2.5,5,10].find(n=>n>=raw/scale)||10)*scale;
}
function makePlot(t,dim,w,h){
  const keys=t.keys,all=keys.map(k=>k.s[dim]);
  for(let i=0;i<keys.length-1;i++){
    const y=keys[i].s[dim],dy=keys[i+1].s[dim]-y;
    const [,u,,v]=Engine.handles(keys[i],dim);
    all.push(y+u*dy,y+v*dy);
  }
  let low=Math.min(...all),high=Math.max(...all);
  if(high-low<1){const middle=(low+high)/2;low=middle-5;high=middle+5}
  const unit=gridStep(high-low,h<154?3:4);
  low=Math.floor(low/unit)*unit;high=Math.ceil(high/unit)*unit;
  const end=fitToKeys?keys.at(-1).t:anim().op;
  const left=Math.max(46,13+7.2*(Math.max(pretty(low).length,pretty(high).length)+t.unit.length)),right=w-(w<450?23:32);
  const top=13,bottom=h-26;
  const x=f=>left+f/end*(right-left);
  const y=v=>bottom-(v-low)/(high-low)*(bottom-top);
  const time=xpos=>(xpos-left)*end/(right-left);
  const value=ypos=>low+(bottom-ypos)*(high-low)/(bottom-top);
  return {w,h,low,high,unit,end,left,right,top,bottom,x,y,time,value};
}
function renderGraph(){
  const svg=$('#values'),w=svg.clientWidth,h=svg.clientHeight;
  if(!graphMode||$('#graph').hidden||w<90||h<55){graphState=null;return}
  const t=visibleTracks()[track],keys=t.keys,dim=axis;
  $('#graphTrack').value=track;
  $('#graphAxes').hidden=t.dims===1;
  $$('[data-axis]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.axis===dim));
  const box=graphLock||makePlot(t,dim,w,h);
  const {low,high,unit,end,left,right,top,bottom,x,y}=box;
  graphState={box,t,dim};
  let grid='',curve='',knots='',tangents='',targets='',lines='',shade='';
  const text=(a,b,anchor,txt)=>`<text x="${a}" y="${b}" text-anchor="${anchor}">${txt}</text>`;
  const line=(ax,ay,bx,by,cls)=>`<path class="${cls}" d="M${ax} ${ay}L${bx} ${by}"/>`;
  const values=keys.map(k=>k.s[dim]);
  for(let j=0;j<(high-low)/unit+.1;j++){
    const a=low+j*unit;
    grid+=line(left,y(a),right,y(a),Math.abs(a)<1e-9?'base':'rule');
    grid+=text(left-10,y(a)+4,'end',pretty(a)+t.unit);
  }
  const step=gridStep(end,Math.max(2,Math.floor((right-left)/49)));
  const ft=n=>String(+n.toFixed(4));
  for(let j=0;j*step<end-step*.55;j++){
    const f=step*j,px=x(f);
    if(x(end)-px<38&&j>0)break;
    grid+=line(px,top,px,bottom,'rule')+text(px,h-7,'middle',ft(f)+'f');
  }
  grid+=line(right,top,right,bottom,'rule')+text(right,h-7,'middle',ft(end)+'f');
  if(keys[0].t>0)lines+=line(left,y(values[0]),x(keys[0].t),y(values[0]),'hold');
  if(keys.at(-1).t<end)lines+=line(x(keys.at(-1).t),y(values.at(-1)),right,y(values.at(-1)),'hold');
  for(let j=0;j<keys.length-1;j++){
    const k=keys[j],k2=keys[j+1],dt=k2.t-k.t,v=k.s[dim],dv=k2.s[dim]-v;
    const start=[x(k.t),y(v)],stop=[x(k2.t),y(v+dv)];
    const [ox,oy,ix,iy]=Engine.handles(k,dim);
    const a=[x(k.t+dt*ox),y(v+dv*oy)],b=[x(k.t+dt*ix),y(v+dv*iy)];
    const path=`M${start}C${a} ${b} ${stop}`;
    const active=segment===j;
    curve+=`<path class="plotline${active?' selected':''}" d="${path}"/>`;
    shade+=`<path fill="url(#underCurve)" d="${path}L${stop[0]} ${bottom}H${start[0]}Z"/>`;
    targets+=`<path class="plot-hit" stroke="transparent" fill="none" stroke-width="18" data-curve="${j}" d="${path}"><title>${t.name} · ${ft(k.t)}–${ft(k2.t)} f</title></path>`;
    if(active){
      for(const [n,base,point] of [[0,start,a],[2,stop,b]]){
        tangents+=line(...base,...point,'arm');
        const collapsed=Math.hypot(base[0]-point[0],base[1]-point[1])<9;
        const title=(n?'Incoming':'Outgoing')+' handle · '+(n?ix:ox)+', '+(n?iy:oy);
        tangents+=`<circle class="controlpoint" cx="${point[0]}" cy="${point[1]}" r="${collapsed?7:4.5}" ${collapsed?'style="fill:none"':''}/>`;
        targets+=`<circle cx="${point[0]}" cy="${point[1]}" r="12" class="grip" fill="transparent" data-grip="${n}"><title>${title}</title></circle>`;
      }
    }
  }
  for(const [i,k] of keys.entries()){
    const px=x(k.t),py=y(k.s[dim]);
    const title=ft(k.t)+'f · '+pretty(k.s[dim])+t.unit;
    knots+=`<rect class="plotkey" x="${px-4}" y="${py-4}" width="8" height="8" rx="1.2" transform="rotate(45 ${px} ${py})"/>`;
    // Tiny hits still leave the outer ring draggable for handles that coincide with a key.
    const coincident=(i===segment||i===segment+1)&&(()=>{
      const curr=keys[segment],next=keys[segment+1],c=Engine.handles(curr,dim),j=i===segment?0:2;
      return Math.hypot(x(curr.t+(next.t-curr.t)*c[j])-px,y(curr.s[dim]+(next.s[dim]-curr.s[dim])*c[j+1])-py)<12;
    })();
    targets+=`<circle class="plotkey-hit" cx="${px}" cy="${py}" r="${coincident?4:9}" fill="transparent" data-knot="${i}"><title>${title} · Drag to change value</title></circle>`;
  }
  svg.innerHTML=`<defs><linearGradient id="underCurve" x1="0" y1="0" x2="0" y2="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(0 ${top}) scale(1 ${bottom-top})"><stop stop-color="#f9167c" stop-opacity=".10"/><stop offset="1" stop-color="#f9167c" stop-opacity="0"/></linearGradient></defs>${grid}${shade}${lines}${curve}${tangents}${knots}<g id="timepin" pointer-events="none"><line y1="${top-5}" y2="${bottom+3}" stroke="var(--g-pin)" stroke-width="1" stroke-dasharray="3 3"/><circle id="timepoint" r="4.4" fill="var(--g-point)" stroke="var(--g-fill)" stroke-width="1.5"/></g>${targets}`;
  moveGraphCursor();
}
function moveGraphCursor(){
  const pin=$('#timepin');
  if(!graphState||!pin||!graphMode)return;
  const {t,box,dim}=graphState;
  const v=Engine.at(t.node,frame)[dim];
  $('#graphValue').textContent=pretty(Math.round(v*10)/10)+t.unit;
  pin.setAttribute('transform',`translate(${box.x(Math.min(frame,box.end))} 0)`);
  $('#timepoint').setAttribute('cy',box.y(v));
  pin.setAttribute('opacity',frame>box.end?.48:1);
}
function graphDown(e){
  if(e.button!==0||!graphState)return;
  const {t,box,dim}=graphState,ks=t.keys;
  const rect=$('#values').getBoundingClientRect();
  const data=e.target.dataset;
  const time=ev=>box.time(ev.clientX-rect.left);
  const value=ev=>box.value(ev.clientY-rect.top);
  const changeSegment=(i,k)=>{
    segment=i;key=k;rebuild(false);
  };
  if(data.grip!==undefined){
    play(false);
    const n=+data.grip,k=ks[segment],next=ks[segment+1];
    const init=Engine.handles(k,dim),dt=next.t-k.t,dv=next.s[dim]-k.s[dim];
    graphLock=box;
    pointer(e,ev=>{
      commit('handle');
      const newX=init[n]+(time(ev)-time(e))/dt;
      Engine.setHandle(k,dim,n,+clamp(newX,0,1).toFixed(4),linked);
      if(dv!==0){
        const newY=init[n+1]+(value(ev)-value(e))/dv;
        Engine.setHandle(k,dim,n+1,+clamp(newY,-8,8).toFixed(4),linked);
      }
      frame=k.t+dt*.5;
      sync(false);
    },()=>{graphLock=null;renderGraph()});
    return;
  }
  if(data.knot!==undefined){
    const i=+data.knot,k=ks[i],base=k.s[dim];
    frame=k.t;play(false);
    graphLock=box;
    changeSegment(Math.min(ks.length-2,i),i);
    let dragged=false;
    pointer(e,ev=>{
      if(!dragged&&Math.abs(ev.clientY-e.clientY)<3)return;
      if(!dragged){commit('value');dragged=true}
      const v=base+value(ev)-value(e);
      setKeyValue(t.index,i,dim,clamp(ev.shiftKey?round(v):Math.round(v*10)/10,-10000,10000));
      sync(false);save();
    },()=>{
      graphLock=null;
      if(!dragged&&tab!=='keys')showTab('keys');
      else renderGraph();
    });
    return;
  }
  const selected=data.curve!==undefined?+data.curve:clamp(ks.findLastIndex(k=>k.t<=time(e)),0,ks.length-2);
  const scrub=ev=>seek(clamp(time(ev),0,box.end));
  scrub(e);
  if(selected!==segment)changeSegment(selected,selected);
  pointer(e,scrub);
}
function initGraph(){
  $('#viewGraph').onclick=()=>{graphMode=true;displayTimeline()};
  $('#viewKeys').onclick=()=>{graphMode=false;displayTimeline()};
  const selector=$('#graphTrack');
  selector.onchange=()=>{
    track=+selector.value;axis=primaryAxis(track);
    const ks=T()[track].keys;
    key=segment=0;
    if(!playing)frame=ks[0].t+(ks[1].t-ks[0].t)*.5;
    if(tab==='shape')tab='motion';
    rebuild(false);
  };
  $$('[data-axis]').forEach(b=>b.onclick=()=>{
    axis=+b.dataset.axis;
    if($('#axis'))$('#axis').value=axis;
    sync(false);
  });
  $('#graphFit').onclick=e=>{
    fitToKeys=!fitToKeys;e.currentTarget.setAttribute('aria-pressed',fitToKeys);renderGraph();
  };
  $('#values').addEventListener('pointerdown',graphDown);
  new ResizeObserver(renderGraph).observe($('#graph'));
  function updatePaths(){
    $('#pathToggle').setAttribute('aria-pressed',showPaths);
    $('#pathToggle').title=(showPaths?'Hide':'Show')+' shape paths (P)';
    $('#pathToggle').setAttribute('aria-label',$('#pathToggle').title);
    $('#artpaths').toggleAttribute('hidden',!showPaths);
  }
  updatePaths();
  $('#pathToggle').onclick=()=>{
    showPaths=!showPaths;
    if(!showPaths)clearTwinLink();
    selectedAnchor=null;
    updatePaths();
    paint();
  };
  $('#artpaths').addEventListener('pointerdown',pathDown);
}


// Store each path’s local-to-stage transform for screen-space handles.
const artParts=[];
function collectPart(layer,shape,matrix){
  const {a,b,c,d,e,f}=matrix;
  artParts[layer]={shape,m:new DOMMatrix([a,b,c,d,e,f].map(n=>n/dpr))};
}
function drawPaths(){
  if(twinMode)return drawTwinPaths();
  const svg=$('#artpaths');
  const {shape,m}=artParts[2];
  const {v,i,o}=shape.ks.k;
  const stagePos=([x,y])=>[x*m.a+y*m.c+m.e,x*m.b+y*m.d+m.f];
  const pt=(j,delta=[0,0])=>stagePos([v[j][0]+delta[0],v[j][1]+delta[1]]);
  let outline='M'+pt(0);
  for(let j=0;j<v.length;j++){
    const n=(j+1)%v.length;
    outline+='C'+pt(j,o[j])+' '+pt(n,i[n])+' '+pt(n);
  }
  let markup='';
  for(const part of [artParts[3],artParts[4]]){
    const {shape:el,m:mx}=part;
    const [x,y]=el.p.k,[w,h]=el.s.k;
    markup+=`<ellipse class="lobe" transform="matrix(${mx.a} ${mx.b} ${mx.c} ${mx.d} ${mx.e} ${mx.f})" cx="${x}" cy="${y}" rx="${w/2}" ry="${h/2}"/>`;
  }
  markup+=`<path d="${outline}Z" class="edge"/>`;
  let handles='',anchors='',hits='';
  for(let j=0;j<v.length;j++){
    const [x,y]=pt(j);
    for(const side of ['i','o']){
      const tail=shape.ks.k[side][j];
      if(tail[0]===0&&tail[1]===0)continue;
      const [ax,ay]=pt(j,tail);
      handles+=`<path class="arm" d="M${x} ${y}L${ax} ${ay}"/><circle class="controlpoint" cx="${ax}" cy="${ay}" r="4.4"/>`;
      hits+=`<circle class="grip" data-point="${j}" data-part="${side}" fill="transparent" cx="${ax}" cy="${ay}" r="13"><title>${side==='i'?'Incoming':'Outgoing'} tangent</title></circle>`;
    }
    anchors+=`<rect class="anchor" x="${x-4.5}" y="${y-4.5}" width="9" height="9" rx="1"/>`;
    hits+=`<circle class="grip" data-point="${j}" data-part="v" cx="${x}" cy="${y}" fill="transparent" r="10"><title>Move anchor</title></circle>`;
  }
  svg.innerHTML=markup+handles+anchors+hits;
}
function pathDown(e){
  if(e.button!==0||!e.target.dataset.part)return;
  if(twinMode)return twinDown(e);
  const {shape,m}=artParts[2];
  const inverse=m.inverse();
  if(!Number.isFinite(inverse.a)){notice('Increase the scale to edit this path');return}
  const {part,point}=e.target.dataset;
  const pair=shape.ks.k[part][+point],base=[...pair];
  play(false);
  pointer(e,ev=>{
    const dx=ev.clientX-e.clientX,dy=ev.clientY-e.clientY;
    const local=[dx*inverse.a+dy*inverse.c,dx*inverse.b+dy*inverse.d];
    commit('path');
    for(let j=0;j<2;j++)pair[j]=clamp(+((base[j]+local[j]).toFixed(2)),-5000,5000);
    sync(false);
  });
}

// Two instances share one editable profile. Pick an anchor to reveal that
// point's tangents, leaving the other six points clear while scrubbing.
let selectedAnchor=null;
function drawTwinPaths(){
  const svg=$('#artpaths');
  const rgb=anim().layers[3].shapes[0].it[1].c.k;
  const luminance=.213*rgb[0]+.715*rgb[1]+.072*rgb[2];
  const lowContrast=stage.classList.contains('dark')?luminance<.28:luminance>.77;
  const color=lowContrast?'#F9167C':Engine.hex(rgb);
  const paths=[];
  let handles='',anchors='',hits='',handleHits='';
  const target=(layer,j,part,x,y,title,r=9)=>
    `<circle class="grip" data-layer="${layer}" data-point="${j}" data-part="${part}" cx="${x}" cy="${y}" r="${r}" fill="transparent"><title>${title}</title></circle>`;
  for(const layer of [4,3]){
    const {shape,m}=artParts[layer],outline=shape.ks.k;
    const profile=Twin.logical(anim().twin.profile,outline);
    const loc=(p,j,delta=[0,0])=>{
      const x=p.v[j][0]+delta[0],y=p.v[j][1]+delta[1];
      return [x*m.a+y*m.c+m.e,x*m.b+y*m.d+m.f];
    };
    const pt=(j,delta)=>loc(profile,j,delta);
    let path='M'+loc(outline,0);
    for(let j=0;j<outline.v.length;j++){
      const n=(j+1)%outline.v.length;
      path+='C'+loc(outline,j,outline.o[j])+' '+loc(outline,n,outline.i[n])+' '+loc(outline,n);
    }
    for(let j=0;j<4;j++){
      const [x,y]=pt(j);
      const active=selectedAnchor?.layer===layer&&selectedAnchor.j===j;
      if(active){
        for(const side of ['i','o']){
          const [ax,ay]=pt(j,profile[side][j]);
          handles+=`<path class="arm" d="M${x} ${y}L${ax} ${ay}"/><circle class="controlpoint" cx="${ax}" cy="${ay}" r="4"/>`;
          handleHits+=target(layer,j,side,ax,ay,(side==='i'?'Incoming':'Outgoing')+' tangent',11);
        }
      }
      if(j===0&&layer===4)continue;
      anchors+=`<circle class="node${active?' picked':''}" cx="${x}" cy="${y}" r="${active?5.4:4.1}"/>`;
      hits+=target(layer,j,'v',x,y,j?'Edit shared profile':'Move shared tip');
    }
    paths.push(path+'Z');
  }
  // One clipped hatch across the union keeps the overlap as light as the lobes.
  svg.innerHTML=`<defs>
    <pattern id="stripes" patternUnits="userSpaceOnUse" width="13" height="13">
      <path d="M-1 1L1 -1M-1 14L14 -1M12 14L14 12" stroke="${color}" stroke-width="1.5"/>
    </pattern>
    <clipPath id="silhouette">${paths.map(d=>`<path d="${d}"/>`).join('')}</clipPath>
    </defs><rect width="100%" height="100%" clip-path="url(#silhouette)" fill="url(#stripes)" opacity=".47"/>
    <g class="profile" style="color:${color}">${paths.map(d=>`<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.7"/>`).join('')}
    ${handles}${anchors}${handleHits}${hits}</g>`;
}
function twinDown(e){
  // Several 18 px touch targets can overlap near the notch on a phone.
  // Pick the nearest center in that case, independent of SVG paint order.
  const rect=$('#artpaths').getBoundingClientRect();
  let node=e.target,closest=Infinity;
  for(const grip of $$('#artpaths .grip')){
    const d=Math.hypot(e.clientX-rect.left-grip.cx.baseVal.value,e.clientY-rect.top-grip.cy.baseVal.value);
    if(d<closest&&d<=grip.r.baseVal.value){closest=d;node=grip}
  }
  const {layer,point,part}=node.dataset;
  const j=+point,g=anim().twin,tip=part==='v'&&j===0;
  // The pivot lives in the heart's parent space. Every other point lives in
  // its own rotated, scaled instance of the common profile.
  const inverse=artParts[tip?2:+layer].m.inverse();
  if(!Number.isFinite(inverse.a)){notice('Increase the scale to edit this path');return}
  const base=tip?[...g.tip]:[...g.profile[part][j]];
  selectedAnchor={layer:+layer,j};
  play(false);paint();
  pointer(e,ev=>{
    const dx=ev.clientX-e.clientX,dy=ev.clientY-e.clientY;
    const coord=value=>clamp(+value.toFixed(2),-5000,5000);
    const x=coord(base[0]+dx*inverse.a+dy*inverse.c);
    const y=coord(base[1]+dx*inverse.b+dy*inverse.d);
    commit('path');
    if(tip){g.tip[0]=x;g.tip[1]=y}
    else Twin.edit(g,part,j,x,y);
    sync(false);
  });
}
