'use strict';
// Both lobes share a four-anchor profile and a fixed local tip.
const Twin=(()=>{

  // The original file supplies every visible dimension and both lower cubics.
  // Work relative to the shared tip, with a neutral cap centered above it.
  const [,,base,cap]=Engine.sources.rightSingle.layers;
  const bottom=base.shapes[0].it[0].ks.k;
  const tip=bottom.v[1].map((n,d)=>n+base.ks.p.k[d]);
  const equator=cap.ks.p.y.k-tip[1];
  const r=cap.shapes[0].it[0].s.k[0]/2;
  const halfWidth=bottom.v[0][0]-bottom.v[1][0];
  const quarter=r*4/3*Math.tan(Math.PI/8);
  const arm=bottom.i[1][0]/halfWidth;
  const {round}=Engine;
  const pair=([x,y])=>[x,y];
  function defaults(){
    return {tip:[...tip,0],symmetric:true,construction:'contour',
      profile:{c:true,
        v:[[0,0],[-r,equator],[0,equator-r],[r,equator]],
        i:[[arm*r,bottom.i[1][1]],pair(bottom.i[2]),[-quarter,0],[0,-quarter]],
        o:[[-arm*r,bottom.o[1][1]],[0,-quarter],[quarter,0],pair(bottom.o[0])]
      }
    };
  }

  // Apply the source horizontal offset to the cap. Each signed shoulder width
  // determines its own tip handle. The outside edge then reproduces the
  // original side cubic, and the shorter inside edge remains under the other lobe.
  function pose(profile,x,sy){
    const {v,i,o}=profile;
    const lift=(sy-1)*r, dh=(sy-1)*quarter;
    return {c:true,
      v:[[0,0],[v[1][0]+x,v[1][1]],[v[2][0]+x,v[2][1]-lift],[v[3][0]+x,v[3][1]]],
      i:[[i[0][0]+arm*x,i[0][1]],pair(i[1]),pair(i[2]),[i[3][0],i[3][1]-dh]],
      o:[[o[0][0]+arm*x,o[0][1]],[o[1][0],o[1][1]-dh],pair(o[2]),pair(o[3])]
    };
  }

  // Four shorter arc segments per quadrant keep a 55 px circle within 0.00001 px.
  // Add only the arc correction to an exact subdivision of the edited Bézier.
  // This keeps four editable anchors, with no extra animation samples.
  const divisions=4;
  const arcStep=Math.PI/(2*divisions),arcHandle=4*r/3*Math.tan(arcStep/4);
  const vertex=(p,k,j)=>p.v[j].map((n,d)=>n+p[k][j][d]);
  function cubicSection(p,j,t){
    const v=p.v[j],w=p.v[j+1],a=vertex(p,'o',j),b=vertex(p,'i',j+1),u=1-t;
    const point=v.map((n,d)=>n*u**3+3*a[d]*t*u*u+3*b[d]*t*t*u+w[d]*t**3);
    const handle=v.map((n,d)=>((a[d]-n)*u*u+2*(b[d]-a[d])*t*u+(w[d]-b[d])*t*t)/divisions);
    return {point,handle};
  }
  const reference=defaults().profile;
  const offsets=Array.from({length:2*divisions+1},(_,k)=>{
    const angle=Math.PI+k*arcStep,c=Math.cos(angle),s=Math.sin(angle);
    const j=k<divisions?1:2;
    const {point,handle}=cubicSection(reference,j,k/divisions-j+1);
    return {
      v:[r*c-point[0],equator+r*s-point[1]],
      h:[-arcHandle*s-handle[0],arcHandle*c-handle[1]]
    };
  });
  function outline(profile,x,sy){
    const p=pose(profile,x,sy);
    const path={c:true,v:[p.v[0]],i:[p.i[0]],o:[p.o[0]]};
    const corrected=(a,b)=>[round(a[0]+b[0]),round(a[1]+b[1]*sy)];
    for(let k=0;k<=2*divisions;k++){
      const j=k<divisions?1:2,t=k/divisions-j+1;
      const {point,handle}=cubicSection(p,j,t);
      const h=corrected(handle,offsets[k].h);
      path.v.push(k%divisions===0?pair(p.v[1+k/divisions]):corrected(point,offsets[k].v));
      if(k===0)path.i.push(p.i[1]);
      else if(k===divisions){
        // At the crown the two editable tangents can be independent.
        const left=corrected(cubicSection(p,1,1).handle,offsets[k].h);
        path.i.push([-left[0],-left[1]]);
      }else path.i.push([-h[0],-h[1]]);
      path.o.push(k===2*divisions?p.o[3]:h);
    }
    return path;
  }

  // The source's five flip tracks are synchronized. Use each existing spread
  // key for one pose and carry its timing handles straight into the path.
  // Raw width and depth are already in the contour, so transform tracks apply
  // deviations from the source settings only, independently of path timing.
  function depth(layer,index){
    return Engine.sources.rightDouble.layers[layer].ks.s.k[index].s[1]/100;
  }
  function pathKeys(layer,index,profile){
    return {a:1,k:layer.ks.p.x.k.map((key,j)=>({
      ...key,s:[outline(profile,key.s[0],depth(index,j))]
    }))};
  }
  function controlValue(track,j,axis,value){
    if(track===3&&axis===0)return value*widthAt(j);
    if((track===4||track===6)&&axis===1){
      const sy=depth(track===4?3:4,j);
      return 100*sy+(value-100)*(-equator+r*sy)/r;
    }
    return value;
  }
  function adjustment(scale,index){
    return {...scale,k:scale.k.map((key,j)=>{
      const [x,y,z]=key.s;
      if(index===2)return {...key,s:[round(x/widthAt(j)),y,z]};
      const height=-equator+r*depth(index,j);
      return {...key,s:[x,round(100+r*(y-100*depth(index,j))/height),z]};
    })};
  }
  function widthAt(j){
    return Engine.sources.rightDouble.layers[2].ks.s.k[j].s[0]/100;
  }
  // Recover the logical handle locations from the rendered path. The editor
  // draws the exported contour itself, excluding its generated knots from hits.
  function logical(profile,shape){
    if(shape.v.length===4)return shape;
    const x=shape.v[1][0]-profile.v[1][0];
    const sy=1+(profile.v[2][1]-shape.v[1+divisions][1])/r;
    return pose(profile,x,sy);
  }


  // Keep hand-edited profiles made with the first, rotating version intact.
  // Untouched old profiles upgrade even when a user has edited their motion.
  const reach=Math.hypot(45,120);
  const degreesPerPixel=Math.atan2(45,120)*180/Math.PI/45;
  const radius=55, arc=radius*4*(Math.SQRT2-1)/3;
  function previous(){
    const y=-round(reach),k=round(arc);
    return {
      tip:[0,90,0],symmetric:true,
      profile:{
        c:true,
        v:[[0,0],[-radius,y],[0,y-radius],[radius,y]],
        i:[[38,-41],[0,48],[-k,0],[0,-k]],
        o:[[-38,-41],[0,-k],[k,0],[0,48]]
      }
    };
  }
  function migrate(g){
    if(!g)return defaults();
    if(g.construction)return g;
    if(JSON.stringify(g.profile)===JSON.stringify(previous().profile)){
      return {...defaults(),tip:g.tip,symmetric:g.symmetric};
    }
    return {...g,construction:'rotate'};
  }
  // The previous renderer derived a rotation and pivot scale from each X key.
  function factor(track,key,axis){
    if(track===5||track===7)return degreesPerPixel;
    if(track===3&&key%2)return axis===0?1/.55:(120+radius)/(reach+radius);
    return 1;
  }
  function envelope(scale){
    return {...scale,k:scale.k.map((key,j)=>{
      if(j%2===0)return key;
      const [x,y,z]=key.s;
      return {...key,s:[round(x*factor(3,j,0)),round(y*factor(3,j,1)),z]};
    })};
  }
  function lobe(layer,parent,geometry,name,index){
    const {profile,construction}=geometry;
    const rotating=construction==='rotate';
    const {ks,shapes:[group]}=layer;
    const [,fill,transform]=group.it;
    const path={ty:'sh',nm:'Lobe profile',d:1,ks:rotating?{a:0,k:profile}:pathKeys(layer,index,profile)};
    // Preserve each key's time and both temporal handles, including edited ones.
    const rotation=rotating?{a:1,k:ks.p.x.k.map(key=>({...key,s:[round(key.s[0]*degreesPerPixel)]}))}:{a:0,k:0};
    const origin=()=>({a:0,k:[0,0,0]});
    const tr={...transform,a:{a:0,k:[0,0]},p:{a:0,k:[0,0]},s:{a:0,k:[100,100]},r:{a:0,k:0}};
    return {...layer,nm:name,parent,
      ks:{...ks,a:origin(),p:origin(),r:rotation,s:rotating?ks.s:adjustment(ks.s,index)},
      shapes:[{...group,nm:name,it:[path,fill,tr]}]};
  }
  // The same native Lottie structure drives both the canvas and downloads.
  // This view shares unmodified properties with the editor. Only edit the model.
  function project(model,enabled){
    const {twin,...a}=model;
    if(!enabled)return a;
    const [root,heart,base,rear,front]=a.layers;
    const {shapes,...pivot}=base;
    const geometry=twin||defaults();
    const {tip,construction}=geometry;
    pivot.nm='Shared tip';
    pivot.ty=3;
    pivot.ks={...base.ks,a:{a:0,k:[0,0,0]},p:{a:0,k:tip},r:{a:0,k:0},s:construction==='rotate'?envelope(base.ks.s):adjustment(base.ks.s,2)};
    a.layers=[root,heart,pivot,lobe(rear,pivot.ind,geometry,'Rear lobe',3),lobe(front,pivot.ind,geometry,'Front lobe',4)];
    return a;
  }
  function output(model,original,enabled){
    Engine.verify(model,original);
    const result=project(model,enabled);
    if(enabled){
      const baseline=model.twin?.construction==='rotate'?{...previous(),construction:'rotate'}:defaults();
      Engine.verify(result,project({...original,twin:baseline},true));
    }
    return result;
  }
  // Reflect an edited shoulder or tangent in the profile's vertical axis.
  // Keep the two instances attached at local (0,0) even in freeform mode.
  function edit(geometry,part,j,x,y){
    const {profile,symmetric}=geometry;
    if(!j&&part==='v')return;
    const spine=j===0||j===2;
    const dest=profile[part][j];
    dest[0]=symmetric&&spine&&part==='v'?0:x;
    dest[1]=y;
    if(!symmetric||spine&&part==='v')return;
    const mirror=profile[{i:'o',o:'i',v:'v'}[part]][spine?j:4-j];
    mirror[0]=-x;
    mirror[1]=y;
  }
  function symmetry(geometry,on){
    geometry.symmetric=on;
    if(on)for(const [part,j] of [['v',1],['i',1],['o',1],['v',2],['i',2],['i',0]]){
      edit(geometry,part,j,...geometry.profile[part][j]);
    }
  }
  return {defaults,migrate,project,output,factor,edit,symmetry,logical,controlValue};
})();
window.Twin=Twin;
