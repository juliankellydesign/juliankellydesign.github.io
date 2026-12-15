// Work on the existing Lottie properties. Only the screen renderer samples time.
const Engine = (() => {
  const copy = data => JSON.parse(JSON.stringify(data));
  const clamp = (v,a,b) => Math.min(b,Math.max(a,v));
  const round = n => Math.round(n*1e6)/1e6;
  const ids = ['leftSingle','rightSingle','leftDouble','rightDouble'];
  const label = id => id[0].toUpperCase()+id.slice(1).replace(/(Single|Double)/, ' $1');
  const basename = id => 'heart_flip_'+label(id).toLowerCase().replace(' ','_');
  const sources=copy(window.ORIGINALS);
  // The file labeled Left Double carries Right Double's name and positive X mirror.
  sources.leftDouble.nm='Heart Flip Left Double';
  sources.leftDouble.layers[0].ks.s.k[0]=-100;
  function tracks(a) {
    const [root,heart,bottom,rear,front]=a.layers.map(l=>l.ks);
    const twin=a.layers[2].ty===3;
    const shape=n=>a.layers[n].shapes[0].it[0].ks;
    const morph=twin&&shape(3).a===1;
    return [
      ['Scale',heart.s,'%'],['Position',heart.p,'px'],['Rotation',heart.r,'°'],
      [twin?'Pivot scale':'Bottom scale',bottom.s,'%'],['Rear scale',rear.s,'%'],
      morph?['Rear path',shape(3),'']:twin?['Rear angle',rear.r,'°']:['Rear X',rear.p.x,'px'],
      ['Front scale',front.s,'%'],morph?['Front path',shape(4),'']:twin?['Front angle',front.r,'°']:['Front X',front.p.x,'px']
    ].map(([name,node,unit],index)=>({index,name,node,keys:node.k,unit,dims:Math.min(node.k[0].s.length,2)}));
  }
  function count(a){return tracks(a).reduce((n,t)=>n+t.keys.length,0)}
  function bounds(a,keys,j) {
    return [j===0?0:round(keys[j-1].t+0.001),round((keys[j+1]?.t??a.op)-0.001)];
  }
  function retime(a,frames){
    frames=clamp(Math.round(frames),1,14400);
    for(const {keys} of tracks(a)) {
      keys.forEach((k,i)=>{
        const low=i ? keys[i-1].t+.001 : 0,high=frames-(keys.length-i)*.001;
        k.t=round(clamp(k.t*frames/a.op,low,high));
      });
    }
    a.op=frames;
    for(const layer of a.layers)layer.op=frames;
  }
  const axis=(n,d)=>Array.isArray(n)?n[d]??n[0]:n;
  function handles(k,d=0){return [axis(k.o.x,d),axis(k.o.y,d),axis(k.i.x,d),axis(k.i.y,d)]}
  function setHandle(k,d,n,v,linked){
    const side=k[n<2?'o':'i'], field=n%2?'y':'x';
    if(Array.isArray(side[field])) {
      if(linked) side[field].fill(v);
      else side[field][d]=v;
    }else side[field]=v;
  }
  function cubic(t,a,b) {const u=1-t;return 3*u*u*t*a+3*u*t*t*b+t*t*t}
  function ease(x,[x1,y1,x2,y2]){
    if(x<=0||x>=1)return clamp(x,0,1);
    let lo=0,hi=1;
    for(let n=0;n<26;n++){
      const t=(lo+hi)/2;
      if(cubic(t,x1,x2)<x)lo=t;else hi=t;
    }
    return cubic((lo+hi)/2,y1,y2);
  }
  function at(node,t) {
    if(!node.a)return node.k;
    const ks=node.k;
    let i=0;
    while(i<ks.length-1&&t>=ks[i+1].t) i++;
    const cur=ks[i], next=ks[i+1];
    if(!next || t<=cur.t) return cur.s;
    const progress=(t-cur.t)/(next.t-cur.t);
    if(cur.s[0]?.v){
      // A Lottie path uses one easing for all vertices and relative handles.
      const u=ease(progress,handles(cur)),path={c:true};
      for(const a of ['v','i','o']){
        const to=next.s[0][a];
        path[a]=cur.s[0][a].map(([x,y],j)=>[x+(to[j][0]-x)*u,y+(to[j][1]-y)*u]);
      }
      return [path];
    }
    return cur.s.map((v,d)=>v+(next.s[d]-v)*ease(progress,handles(cur,d)));
  }
  function transform(ctx,k,t){
    const pos=k.p.s?[at(k.p.x,t)[0],at(k.p.y,t)]:at(k.p,t);
    const anchor=at(k.a,t),scale=at(k.s,t),rot=at(k.r,t);
    ctx.translate(pos[0],pos[1]);
    ctx.rotate((Array.isArray(rot)?rot[0]:rot)*Math.PI/180);
    ctx.scale(scale[0]/100,scale[1]/100);
    ctx.translate(-anchor[0],-anchor[1]);
  }
  function draw(ctx,a,t,ghost=false,observe){
    ctx.save();
    transform(ctx,a.layers[0].ks,t);
    transform(ctx,a.layers[1].ks,t);
    const pivot=a.layers[2].ty===3;
    if(pivot){
      if(observe)observe(2,null,ctx.getTransform());
      transform(ctx,a.layers[2].ks,t);
    }
    for(let n=4;n>=(pivot?3:2);n--){
      const l=a.layers[n], [shape,fill,tr]=l.shapes[0].it;
      ctx.save();
      transform(ctx,l.ks,t); transform(ctx,tr,t);
      const current=shape.ks?.a?{...shape,ks:{a:0,k:at(shape.ks,t)[0]}}:shape;
      if(observe)observe(n,current,ctx.getTransform());
      ctx.beginPath();
      if(shape.ty==='el'){
        const [x,y]=shape.p.k, [w,h]=shape.s.k;
        ctx.ellipse(x,y,w/2,h/2,0,0,2*Math.PI);
      }else{
        const {i,o,v}=current.ks.k;
        ctx.moveTo(...v[0]);
        for(let j=0;j<v.length;j++){
          const p=(j+1)%v.length;
          ctx.bezierCurveTo(v[j][0]+o[j][0],v[j][1]+o[j][1],v[p][0]+i[p][0],v[p][1]+i[p][1],v[p][0],v[p][1]);
        }
        ctx.closePath();
      }
      ctx.fillStyle=ghost?'#999999':hex(fill.c.k);
      ctx.globalAlpha=fill.o.k*l.ks.o.k*tr.o.k/1e6;
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  function hex(c){return '#'+c.slice(0,3).map(v=>clamp(Math.round(v*255),0,255).toString(16).padStart(2,'0')).join('').toUpperCase()}
  function rgb(str){return str.replace('#','').match(/../g).map(v=>round(parseInt(v,16)/255))}
  // Compare every time-varying property to the original, including component and tangent shapes.
  function verify(edited,original) {
    if(!(edited.fr>0&&edited.op>0&&edited.w>0&&edited.h>0))throw Error('Check the composition size and timing.');
    const walk=(a,b)=>{
      if(typeof b==='number'&&!Number.isFinite(a))throw Error('A value is missing.');
      if(!b||typeof b!=='object')return;
      if(Array.isArray(b)&&(!Array.isArray(a)||a.length!==b.length))throw Error('Unexpected change to the original structure.');
      if(b.a===1&&Array.isArray(b.k)){
        if(a.a!==1||a.k.length!==b.k.length)throw Error('Keyframe count changed.');
        for(let i=0;i<a.k.length;i++){
          const k=a.k[i];
          if(k.t<0||k.t>=edited.op||(i>0&&a.k[i-1].t>=k.t))throw Error('Check the timing of the selected keyframes.');
        }
      }
      for(const key of Object.keys(b))walk(a[key],b[key]);
    };
    walk(edited,original);
    return edited;
  }
  return {copy,clamp,round,ids,label,basename,sources,tracks,count,bounds,retime,handles,setHandle,cubic,ease,at,draw,hex,rgb,verify};
})();
window.Engine=Engine;
