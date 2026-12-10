// All measurements are metres. Local +Z is the nose. Parts sharing a material
// are baked together, then instanced across the fleet (including all wheels).
function makeFleet(scene) {
  const T = THREE, max = 32, tau = Math.PI * 2;
  const group = new T.Group();
  group.name = 'Miniature traffic';
  scene.add(group);
  const paint = new T.MeshPhongMaterial({vertexColors:true, specular:0x555255, shininess:48});
  const trim = new T.MeshPhongMaterial({vertexColors:true, specular:0x303138, shininess:30});
  const lamp = new T.MeshBasicMaterial({vertexColors:true, toneMapped:false});
  const tyre = new T.MeshLambertMaterial({vertexColors:true});
  const ink=0x17232e, dark=0x243340, silver=0xbac8cc, ivory=0xfff6de;
  const white=0xffffff, shade=0xd4d8dc, black=0x111822;
  const colors = new Map();
  function color(n) {
    if (!colors.has(n)) colors.set(n,new T.Color(n));
    return colors.get(n);
  }
  const mix=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f);
  const shift=(a,d)=>a.map((v,i)=>v+d[i]);
  const batch=[];
  class Shape {
    constructor(){ this.p=[];this.c=[]; }
    tri(a,b,c,ca,cb=ca,cc=ca) {
      this.p.push(...a,...b,...c);
      for(const k of [ca,cb,cc]) {const t=color(k);this.c.push(t.r,t.g,t.b);}
    }
    quad(a,b,c,d,lo,hi=lo){this.tri(a,b,c,lo,lo,hi);this.tri(c,d,a,hi,hi,lo);}
    join(a,b,c) {
      for(let i=0;i<a.length;i++){const j=(i+1)%a.length;this.quad(a[i],a[j],b[j],b[i],c);}
    }
    cap(a,c) {for(let i=2;i<a.length;i++)this.tri(a[0],a[i-1],a[i],c);}
    solid(rings,tints,top) {
      this.cap([...rings[0]].reverse(),tints[0]);
      for(let i=1;i<rings.length;i++)this.join(rings[i-1],rings[i],tints[Math.min(i-1,tints.length-1)]);
      this.cap(rings[rings.length-1],top);
    }
    box(x,y,z,w,h,d,c) {
      const r=Y=>[[x-w/2,Y,z+d/2],[x+w/2,Y,z+d/2],[x+w/2,Y,z-d/2],[x-w/2,Y,z-d/2]];
      this.solid([r(y-h/2),r(y+h/2)],[c],c);
    }
    instances(material,n,shadow=false) {
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
      geo.computeVertexNormals();
      const mesh=new T.InstancedMesh(geo,material,n);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.frustumCulled=false;
      mesh.castShadow=shadow;mesh.receiveShadow=material!==lamp;
      mesh.count=0;group.add(mesh);batch.push(mesh);return mesh;
    }
  }
  // Front, two flanks and rear are joined by rounded corners.
  function contour(y,w,f,b,r) {
    const q=.2929*r;
    return [[-w+r,y,f],[w-r,y,f],[w-q,y,f-q],[w,y,f-r],
      [w,y,b+r],[w-q,y,b+q],[w-r,y,b],[-w+r,y,b],
      [-w+q,y,b+q],[-w,y,b+r],[-w,y,f-r],[-w+q,y,f-q]];
  }
  function panel(a,b,c,d,offset) {
    return (u,v)=>shift(mix(mix(a,b,u),mix(d,c,u),v),offset);
  }
  function rect(s,p,u,v,U,V,t,b=t){s.quad(p(u,v),p(U,v),p(U,V),p(u,V),t,b);}
  function buildModel(kind) {
    const sport=kind===0, estate=kind===2, suv=kind===3;
    const P=new Shape(),D=new Shape(),L=new Shape(),B=new Shape();
    const end=sport?2.21:estate?2.265:suv?2.20:2.19;
    const deck=sport?.87:suv?1.04:.95, roof=sport?1.35:suv?1.69:estate?1.57:1.49;
    const zf=sport?1.02:1.12,zb=sport?-1.52:estate||suv?-2.02:-1.66;
    const topF=sport?.24:suv?.63:.45,topB=sport?-.81:estate||suv?-1.68:-1.01;
    const w=suv?.79:.741;
    const lower=contour(.23,.923,end-.06,-end+.06,.22);
    const belt=contour(.52,.979,end,-end,.20);
    const shoulder=contour(deck-.12,.967,end-.018,-end+.01,.21);
    const cap=contour(deck,.879,end-.154,-end+.124,.20);
    P.solid([lower,belt,shoulder,cap],[shade,white,0xf8f8f8],white);
    D.solid([contour(.185,.904,end-.048,-end+.043,.21),
      contour(.264,.948,end-.028,-end+.03,.21)],[dark],ink);
    const base=contour(deck,.872,zf,zb,.105), top=contour(roof-.06,w,topF,topB,.09);
    P.join(base,top,white);
    P.solid([top,contour(roof,w-.064,topF-.055,topB+.055,.10)],[white],white);
    // Window planes are interpolated between the body and roof contours.
    // Their sloped surfaces, edge pillars and reflections survive close shots.
    for(const [i,off] of [[0,[0,.002,.005]],[3,[.005,.002,0]],[6,[0,.002,-.005]],[9,[-.005,.002,0]]]){
      const side=i===3||i===9,front=i===0;
      const p=panel(base[i],base[i+1],top[i+1],top[i],off);
      rect(D,p,.012,.025,.988,.986,ink);
      const glass=panel(base[i],base[i+1],top[i+1],top[i],off.map(x=>2*x));
      const glint=panel(base[i],base[i+1],top[i+1],top[i],off.map(x=>3*x));
      rect(D,glass,.038,.084,.962,.928,0x102639,front?0x526c81:0x405970);
      D.quad(glint(.085,.095),glint(.16,.095),glint(.35,.925),glint(.275,.925),0x253f53,0x60788b);
      D.quad(glint(.183,.095),glint(.198,.095),glint(.388,.925),glint(.373,.925),0x253f53,0x60788b);
      if(side){
        const mid=i===3?.52:.48;
        rect(D,glint,mid-.018,.025,mid+.018,.982,ink);
        if(estate||suv){const t=i===3?.79:.21;rect(D,glint,t-.015,.025,t+.015,.98,ink);}
        rect(D,glint,.03,.035,.97,.061,sport?black:silver);
      } else if(!front){
        for(let j=1;j<5;j++)rect(D,glint,.06,.15+j*.13,.94,.159+j*.13,0x243b4d);
        rect(B,glint,.36,.878,.64,.929,white);
      }
    }
    for(const sign of [-1,1]){
      const m=sign;
      D.box(m*.96,deck+.028,zf-.36,.26,.056,.084,black);
      P.box(m*1.068,deck+.09,zf-.36,.195,.127,.138,white);
      D.box(m*1.068,deck+.09,zf-.433,.165,.09,.013,0x577487);
      D.box(m*.976,.335,0,.018,.05,1.90,suv?black:dark);
      D.box(m*.979,deck-.188,-.06,.026,.033,.175,silver);
      if(!sport)D.box(m*.978,deck-.188,-1.157,.026,.033,.175,silver);
      // Dark arch lips sit just behind the raised tyre sidewalls.
      for(const z of [-1.38,1.38]){
        const point=t=>[m*.984,.353+.397*Math.cos(t),z+.397*Math.sin(t)];
        for(let j=0;j<9;j++){
          const a=point(-1.76+3.52*j/9),b=point(-1.76+3.52*(j+1)/9),o=[m*.984,.353,z];
          if(m===1)D.tri(o,a,b,black);else D.tri(o,b,a,black);
        }
      }
      // Headlamp housings, slim daytime lights and wraparound tail lamps.
      D.box(m*.565,deck-.218,end-.009,.411,.163,.032,ink);
      L.box(m*.57,deck-.191,end+.01,.355,.052,.012,0xfff5d0);
      L.box(m*.724,deck-.235,end+.011,.04,.068,.013,ivory);
      D.box(m*.562,deck-.22,-end+.004,.438,.168,.04,0x491e29);
      B.box(m*.559,deck-.193,-end-.021,.393,.056,.018,white);
      B.box(m*.705,deck-.228,-end-.022,.056,.081,.019,white);
      D.box(m*.61,.285,-end+.017,.167,.073,.035,silver);
      D.box(m*.61,.287,-end-.006,.126,.05,.016,black);
      if(estate||suv){
        D.box(m*.586,roof+.045,(topF+topB)/2,.045,.05,topF-topB-.26,silver);
        for(const z of [topF-.19,topB+.19])D.box(m*.586,roof+.023,z,.046,.05,.12,black);
      }
    }
    D.box(0,.441,end-.004,1.21,.187,.035,black);
    D.box(0,.424,-end+.002,.62,.188,.028,ink);
    D.box(0,.424,-end-.016,.526,.132,.016,ivory);
    D.box(0,.425,-end-.026,.285,.028,.008,dark);
    D.box(-.223,.425,-end-.026,.049,.118,.009,0x3889c5);
    D.box(0,deck-.21,end-.004,.46,.086,.03,ink);
    D.box(0,deck-.206,end+.016,.086,.056,.011,silver);
    if(sport){
      const stripe=0x1a2937;
      for(const m of [-1,1]){
        const x=m*.15;
        D.box(x,roof+.006,(topF+topB)/2,.205,.012,topF-topB-.108,stripe);
        const band=(y0,z0,y1,z1)=>D.quad([x-.1025,y0,z0],[x+.1025,y0,z0],[x+.1025,y1,z1],[x-.1025,y1,z1],stripe);
        band(roof-.057,topF+.003,roof+.009,topF-.056);
        band(roof+.009,topB+.056,roof-.057,topB-.003);
        band(deck-.117,end-.015,deck+.009,end-.155);
        band(deck+.009,-end+.125,deck-.117,-end+.007);
        D.box(x,deck+.006,(zf+end-.154)/2,.205,.014,end-.154-zf,stripe);
        D.box(x,deck+.006,(zb-end+.124)/2,.205,.014,end-.124+zb,stripe);
        D.box(m*.592,deck+.048,-end+.212,.044,.10,.085,ink);
      }
      D.box(0,deck+.113,-end+.202,1.79,.056,.188,black);
      D.box(0,deck+.134,-end+.201,1.72,.023,.14,0x394853);
    }else if(!estate){
      D.box(0,roof+.005,(topF+topB)/2+.04,1.12,.009,(topF-topB)*.49,0x223845);
    }
    const capacity=sport?1:max;
    return {paint:P.instances(paint,capacity,true),trim:D.instances(trim,capacity),lights:L.instances(lamp,capacity),brakes:B.instances(lamp,capacity)};
  }
  function makeWheel() {
    const W=new Shape(),N=14;
    function ring(x,r){return Array.from({length:N},(_,i)=>[x,r*Math.cos(tau*i/N),r*Math.sin(tau*i/N)]);}
    const inner=ring(-.102,.313),inTread=ring(-.078,.351),outTread=ring(.077,.351),outer=ring(.115,.304),rim=ring(.119,.224),hub=ring(.121,.181);
    W.cap([...inner].reverse(),black);
    W.join(inner,inTread,0x27303a);W.join(inTread,outTread,0x171d25);
    W.join(outTread,outer,0x303843);W.join(outer,rim,0x212830);
    W.join(rim,hub,silver);W.cap(hub,ink);
    for(let k=0;k<5;k++){
      const p=(r,a)=>[.124,r*Math.cos(tau*k/5+a),r*Math.sin(tau*k/5+a)];
      W.quad(p(.035,-.55),p(.192,-.13),p(.192,.13),p(.035,.55),silver);
    }
    W.cap(ring(.126,.06),0xe4e7e8);
    return W.instances(tyre,max*4);
  }
  const models=[0,1,2,3].map(buildModel),wheels=makeWheel();
  // A feathered footprint anchors the tyres even when real shadows are disabled.
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d');
  const radial=ctx.createRadialGradient(32,32,4,32,32,32);
  radial.addColorStop(0,'rgba(0,0,0,.88)');radial.addColorStop(.62,'rgba(0,0,0,.65)');radial.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=radial;ctx.fillRect(0,0,64,64);
  const tex=new T.CanvasTexture(canvas);
  const soft=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,opacity:.67,toneMapped:false});
  const shadow=new T.InstancedMesh(new T.PlaneGeometry(3.4,6.1).rotateX(-Math.PI/2),soft,max);
  shadow.frustumCulled=false;shadow.count=0;group.add(shadow);batch.push(shadow);
  const flare=document.createElement('canvas');flare.width=flare.height=64;
  const fc=flare.getContext('2d'),fade=fc.createRadialGradient(32,32,0,32,32,32);
  fade.addColorStop(0,'rgba(255,255,255,.92)');fade.addColorStop(.28,'rgba(255,255,255,.50)');
  fade.addColorStop(.63,'rgba(255,255,255,.11)');fade.addColorStop(1,'rgba(255,255,255,0)');
  fc.fillStyle=fade;fc.fillRect(0,0,64,64);
  const flareMap=new T.CanvasTexture(flare);
  const halo=new T.MeshBasicMaterial({map:flareMap,color:0xff1908,transparent:true,opacity:.83,
    depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
  const glow=new T.InstancedMesh(new T.PlaneGeometry(.90,.52).rotateY(Math.PI).rotateX(.40),halo,max*2);
  glow.frustumCulled=false;glow.count=0;group.add(glow);batch.push(glow);
  const palette=[0x54ded4,0x94ddff,0xf4f6ed,0x26bfbb,0x88ece0,0x70c9f6,0xe0f4ee,0x30cccc];
  const chassis=new T.Matrix4(),local=new T.Matrix4(),world=new T.Matrix4(),rot=new T.Matrix4();
  const angles=new Float64Array(max);
  let lastTime=null;
  function put(mesh,matrix,tint) {
    const j=mesh.count++;
    mesh.setMatrixAt(j,matrix);
    if(tint!==undefined)mesh.setColorAt(j,color(tint));
  }
  function update(cars,time) {
    const dt=lastTime===null?0:Math.max(-.2,Math.min(.2,time-lastTime));lastTime=time;
    for(const m of batch)m.count=0;
    for(let i=0;i<Math.min(max,cars.length);i++){
      const c=cars[i], kind=i===0?0:[1,2,1,3,2,1,3][i%7],model=models[kind];
      const tint=i===0?0xffba09:c.level===2?0xff302b:c.level===1?0xff7916:palette[(i*5)%8];
      chassis.makeRotationY(c.yaw).setPosition(c.x,.12,c.z);
      put(model.paint,chassis,tint);put(model.trim,chassis);put(model.lights,chassis);
      put(model.brakes,chassis,c.braking?0xff3125:0x9f1622);
      if(c.braking)for(const sign of [-1,1]){
        local.makeTranslation(sign*.56,[.87,.95,.95,1.04][kind]-.19,-[2.21,2.19,2.265,2.20][kind]-.07);
        world.multiplyMatrices(chassis,local);put(glow,world);
      }
      world.copy(chassis);world.elements[13]+=.016;put(shadow,world);
      angles[i]=(angles[i]+dt*c.speed/.351)%tau;
      for(const side of [-1,1]){
        local.makeRotationX(angles[i]);
        if(side<0)local.multiply(rot.makeRotationY(Math.PI));
        for(const z of [-1.38,1.38]){
          local.setPosition(.932*side,.351,z);world.multiplyMatrices(chassis,local);put(wheels,world);
        }
      }
    }
    for(const m of batch){
      m.visible=m.count>0;
      m.instanceMatrix.needsUpdate=true;
      if(m.instanceColor)m.instanceColor.needsUpdate=true;
    }
  }
  function dispose(){
    scene.remove(group);
    for(const m of batch){m.geometry.dispose();m.dispose();}
    for(const mat of [paint,trim,lamp,tyre,soft,halo])mat.dispose();
    tex.dispose();flareMap.dispose();
  }
  return {update,dispose};
}
