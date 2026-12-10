// GhostQueue Lab · Harbour island. Distances in metres. Deterministic geometry.
function makeIsland(scene) {
  const T=THREE, pi=Math.PI, tau=pi*2, sin=Math.sin, cos=Math.cos;
  let seed=19071;
  function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
  const mix=(a,b,k)=>a+(b-a)*k, rng=(a,b)=>mix(a,b,rand()), pick=a=>a[Math.floor(rand()*a.length)];
  const cream=0xfff1d5, white=0xfffcf1, coral=0xef4b35, navy=0x234558, amber=0xffbb37, teal=0x178d90;
  const updates=[], geom={}, colours=new Map(), solid=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),
    flat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}), shade=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide});
  const landscape=new T.Group();landscape.name='Harbour island';scene.add(landscape);
  const group=(p,x=0,y=0,z=0,ry=0)=>{const a=new T.Group();a.position.set(x,y,z);a.rotation.y=ry;p.add(a);return a;};
  const batch=()=>({p:[],c:[]}), land=batch(), water=batch(), ao=batch(), town=batch(), glitter=batch();
  let dst=land, mat=new T.Matrix4();
  function col(c){if(c.isColor)return c;if(!colours.has(c))colours.set(c,new T.Color(c));return colours.get(c);}
  function mesh(b,parent=landscape,material=solid,cast=true,receive=true){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(b.c,material===shade?4:3));
    if(material===solid)g.computeVertexNormals();
    const m=new T.Mesh(g,material);m.castShadow=cast;m.receiveShadow=receive;parent.add(m);return m;
  }
  function local(x,y,z,ry,fn,scale=1){
    const saved=mat;mat=saved.clone().multiply(new T.Matrix4().makeRotationY(ry).scale(new T.Vector3(scale,scale,scale)).setPosition(x,y,z));fn();mat=saved;
  }
  const vec=new T.Vector3(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),sc=new T.Vector3(),origin=new T.Vector3();
  function point(x,y,z,c,alpha){
    vec.set(x,y,z).applyMatrix4(mat);dst.p.push(vec.x,vec.y,vec.z);
    const rgb=col(c);dst.c.push(rgb.r,rgb.g,rgb.b);if(dst===ao)dst.c.push(alpha);
  }
  function tri(a,b,c,ca,cb=ca,cc=ca){point(...a,ca);point(...b,cb);point(...c,cc);}
  function quad(a,b,c,d,ca,cb=ca,cc=ca,cd=ca){tri(a,b,c,ca,cb,cc);tri(c,d,a,cc,cd,ca);}
  function shape(g,x,y,z,w,h,d,c,rx=0,ry=0,rz=0,quat){
    const attr=g.attributes.position,idx=g.index,n=idx?idx.count:attr.count;
    if(!quat)q.setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
    const m=mat.clone().multiply(new T.Matrix4().compose(origin.set(x,y,z),quat||q,sc.set(w,h,d)));
    const rgb=col(c);
    for(let i=0;i<n;i++){vec.fromBufferAttribute(attr,idx?idx.getX(i):i).applyMatrix4(m);dst.p.push(vec.x,vec.y,vec.z);dst.c.push(rgb.r,rgb.g,rgb.b);}
  }
  geom.box=new T.BoxGeometry();geom.rock=new T.DodecahedronGeometry();geom.small=new T.IcosahedronGeometry();
  const box=(x,y,z,w,h,d,c,rx,ry,rz)=>shape(geom.box,x,y,z,w,h,d,c,rx,ry,rz);
  const lump=(x,y,z,w,h,d,c,r=0,small=false)=>shape(small?geom.small:geom.rock,x,y,z,w,h,d,c,.13,r,.08);
  function cyl(x,y,z,top,base,h,c,n=12){
    const ratio=base?+(top/base).toFixed(4):0,key='c'+n+'_'+ratio;
    if(!geom[key])geom[key]=new T.CylinderGeometry(ratio,1,1,n);
    shape(geom[key],x,y,z,base,h,base,c);
  }
  function beam(a,b,w,c,d=w){
    const dir=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),len=dir.length();
    shape(geom.box,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,len,d,c,0,0,0,q.setFromUnitVectors(up,dir.normalize()));
  }
  function shadow(x,z,w,d,y=.025,opacity=.21){
    const saved=dst;dst=ao;
    for(let i=0;i<12;i++){const a=tau*i/12,b=tau*(i+1)/12;
      point(x,y,z,0x183e49,opacity);point(x+cos(b)*w,y,z+sin(b)*d,0x183e49,0);point(x+cos(a)*w,y,z+sin(a)*d,0x183e49,0);
    }dst=saved;
  }
  const polar=(r,a,y)=>[r*cos(a),y,r*sin(a)];
  function strip(inner,outer,ci,co=ci,n=128){
    for(let i=0;i<n;i++){const a=tau*i/n,b=tau*(i+1)/n;
      quad(inner(a),inner(b),outer(b),outer(a),ci,ci,co,co);
    }
  }
  function band(r1,r2,y,c){strip(a=>polar(r1,a,y),a=>polar(r2,a,y),c,c,160);}
  function path(points,w,y,c){
    for(let i=0;i<points.length;i++){
      let p=points[i];cyl(p[0],y-.012,p[1],w/2,w/2,.024,c,12);
      if(!i)continue;const a=points[i-1],dx=p[0]-a[0],dz=p[1]-a[1];
      box((p[0]+a[0])/2,y-.013,(p[1]+a[1])/2,w,.025,Math.hypot(dx,dz),c,0,Math.atan2(dx,dz));
    }
  }
  const sea=-2.2,shore=a=>66+3.3*sin(3*a+.3)+2.2*cos(6*a-.75)+1.2*sin(11*a)+.5*cos(17*a);
  const rim=(extra,y)=>a=>polar(shore(a)+extra,a,y);
  // Faceted sand and rock shelf. A pale translucent-looking lagoon surrounds the island.
  dst=water;
  strip(rim(-.85,sea),rim(1,sea),0xf6fff0,0xb6f5e3,180);
  strip(rim(1,sea),rim(6,sea),0x8de1ce,0x5dd0ca,180);
  strip(rim(6,sea),rim(24,sea),0x5dd0ca,0x38b9c7,180);
  strip(rim(24,sea),a=>polar(185,a,sea),0x38b9c7,0x339bb9,180);
  strip(a=>polar(185,a,sea),a=>polar(2500,a,sea),0x339bb9,0x87cbd4,180);
  for(let j=0;j<54;j++){
    let a=j*tau/54,r=1.1+.55*sin(j*5),span=.03+.064*(1+sin(j*7))*.5;
    for(let i=0;i<6;i++){
      const u=a+span*i/6,v=a+span*(i+1)/6;
      const f=(b,k)=>polar(shore(b)+r+.17*sin(b*56)+k*.22*sin((b-a)*pi/span),b,sea+.029);
      quad(f(u,0),f(v,0),f(v,1),f(u,1),0xd9fff2);
    }
  }
  for(let i=0;i<1650;i++){
    const a=rand()*tau,r=shore(a)+rng(1.2,175),x=cos(a)*r,z=sin(a)*r,w=rng(.25,2.45),h=rng(.035,.18);
    const saved=dst;if(i%5===0)dst=glitter;
    const c=pick([0x70d3d4,0x55c7cb,0x89dedd,0xb4f4e7,0xd2fff0]);
    quad([x-w,sea+.018,z],[x,sea+.018,z+h],[x+w,sea+.018,z],[x,sea+.018,z-h],c);dst=saved;
  }
  dst=land;
  // Keep the road bed below the application's asphalt mesh.
  cyl(0,-.45,0,55,55,.78,0x94c96f,128);
  strip(a=>polar(54,a,-.061),rim(-4,-.12),0x95c86c,0xb2d57a,180);
  strip(rim(-4,-.12),rim(-3.45,-.29),0xb6cf79,0xdad783,180);
  strip(rim(-3.45,-.29),rim(.08,sea-.06),0xffdf9c,0xffedbb,180);
  band(38.45,41.5,-.027,0xe5d4ae);band(50.2,52.7,-.027,0xeadaaf);
  band(38.28,38.5,-.02,cream);band(52.65,52.84,-.02,cream);
  band(37.7,38.28,-.03,0x77b477);band(52.84,53.32,-.03,0x80ba72);
  for(let i=0;i<120;i++){
    const a=tau*i/120;local(0,0,0,-a,()=>{
      box(39.96,-.018,0,2.92,.009,.045,0xbfae92);
      box(51.43,-.018,0,2.37,.009,.045,0xbfae92);
    });
  }
  const sand=0xf6dba3;
  path([[0,39],[0,27],[1,16],[1,2],[0,-5],[5,-11],[7,-19],[1,-29],[-2,-39]],3.4,-.004,sand);
  path([[-39,0],[-27,0],[-14,-2],[0,-5],[13,-3],[26,0],[39,4]],3.1,-.003,sand);
  path([[-30,24],[-18,23],[-10,25],[0,27],[12,26],[21,23],[31,23]],2.5,-.005,sand);
  path([[-18,23],[-15,14],[-15,-2],[-17,-13],[-19,-25],[-23,-31]],2.3,-.006,sand);
  path([[18,24],[16,15],[16,-2],[21,-12],[25,-19],[27,-27]],2.6,-.007,sand);
  path([[-17,-13],[-9,-16],[7,-19],[21,-12]],2.2,-.008,sand);
  // Distant headlands stay outside the road sight lines.
  for(let i=0;i<13;i++){
    const a=i*tau/13+.26,r=rng(246,350),x=cos(a)*r,z=sin(a)*r,h=rng(9,36);
    for(let j=-2;j<=2;j++)lump(x+j*15*sin(a),sea-1,z-j*15*cos(a),rng(18,51),h*(1-.18*Math.abs(j)),rng(16,42),pick([0x67a99c,0x7aafa6,0x729ca2,0x88b598]),a,true);
  }
  dst=town;
  const greens=[0x549f5d,0x69b64e,0x85c53e,0x449760,0xa5cb42,0x45a470,0x76b839];
  function tree(x,z,h,pine=false,y=-.04){
    const c=pick(greens),r=h*(pine?.23:.31);
    shadow(x,z,r*1.5,r*1.24,y+.073,.32);
    cyl(x,y+h*.24,z,h*.025,h*.041,h*.5,0x855331,6);
    if(pine){
      cyl(x,y+h*.54,z,.04,r,h*.46,c,8);
      cyl(x,y+h*.77,z,0,r*.8,h*.51,0x418b5d,8);
    }else{
      lump(x,y+h*.65,z,r,h*.39,r,c,rng(0,4));
      if(h>3.5)lump(x+r*.68,y+h*.52,z+r*.23,r*.6,h*.21,r*.62,pick(greens),1,true);
    }
  }
  function shrub(x,z,s){lump(x,s*.35,z,s,s*.75,s*.85,pick(greens),rand()*4,true);}
  function palm(x,z,h){
    shadow(x,z,1.8,1.4,.012,.27);beam([x,0,z],[x+.28,h,z],.21,0x865b39);
    for(let j=0;j<8;j++){
      const a=j*tau/8,h2=h+(j%2?.42:.1),r=h*.42,dx=cos(a),dz=sin(a),c=j%2?0x458e58:0x81bb42;
      const mid=[x+.28+dx*r*.6,h2+.3,z+dz*r*.6];
      const left=[mid[0]-dz*.36,h2+.13,mid[2]+dx*.36],right=[mid[0]+dz*.36,h2+.13,mid[2]-dx*.36];
      const start=[x+.28,h,z],end=[x+.28+dx*r*1.23,h2-.41,z+dz*r*1.23];
      tri(start,left,mid,c);tri(start,mid,right,c);tri(left,end,mid,c);tri(mid,end,right,c);
    }
  }

  function house(x,z,rot,w,d,h,facade,roof,awning){
    local(x,0,z,rot,()=>{
      shadow(0,0,w*.89,d*.91,.047,.36);
      box(0,.08,0,w+.9,.24,d+.9,cream);
      box(0,h/2,0,w,h,d,facade);
      const dh=d*.32+.6;
      for(const k of [-1,1]){
        const s=k*(d/2+.42);
        tri([k*w/2,h,-d/2],[k*w/2,h,d/2],[k*w/2,h+dh,0],facade);
        box(0,h+dh/2,s/2,w+.77,.25,Math.hypot(s,dh)+.14,roof,Math.atan2(k*dh,Math.abs(s)));
        box(0,h-.13,s,w+.68,.23,.18,white);
        for(let j=0;j<2;j++){
          const zz=(j-.5)*d*.48;
          for(let yy=1.7;yy<h-.45;yy+=2.75){
            box(k*(w/2+.03),yy,zz,.13,1.57,1.14,cream);
            box(k*(w/2+.105),yy,zz,.075,1.28,.91,0x234559);
          }
        }
      }
      box(0,h+dh+.1,0,w+.8,.24,.29,roof);
      box(-w*.29,h+dh-.04,-.65,.67,2,.65,facade);box(-w*.29,h+dh+1,-.65,.83,.23,.81,cream);
      for(let i=-1;i<=1;i++){
        const xx=i*w*.305;
        for(let yy=1.65;yy<h-.38;yy+=2.75){
          box(xx,yy,d/2+.06,1.37,1.7,.19,cream);box(xx,yy,d/2+.18,1.03,1.4,.09,0x234559);
          box(xx,yy+.14,d/2+.25,1.07,.09,.06,cream);box(xx,yy-.85,d/2+.21,1.49,.13,.31,white);
          if(yy>2){box(xx,yy-.61,d/2+.34,1.17,.26,.29,0xcb7847);box(xx,yy-.43,d/2+.34,1.01,.19,.24,0x689539);}
        }
      }
      box(0,1.36,d/2+.3,1.35,2.48,.13,teal);
      if(awning)for(let i=0;i<11;i++){
        const ww=(w-.35)/11,xx=ww*(i-5),c=i%2?white:awning;
        box(xx,2.97,d/2+.91,ww,.12,1.88,c,.28);
        box(xx,2.58,d/2+1.78,ww,.34,.1,c);
      }
    });
  }
  // Two café terraces frame the footbridge.
  house(-25,6,1.28,7.6,6.4,8.1,0xffcf84,0xcb523e,coral);
  house(-22,14,1.04,7.5,6.6,5.6,0xf7f0c4,0x247b8a,teal);
  house(-16.5,20.2,.63,7,6,7.9,0xf29a77,0xbb4134,amber);
  house(24,6,-1.18,8.2,6.4,5.8,0xffbc72,0xc74432,teal);
  house(20.8,14,-1.0,7.6,6.4,8.2,0xffe7af,0x366282,coral);
  house(15.3,20.4,-.48,6.8,6.1,5.7,0x8ccab0,0xe65f38,amber);
  house(-7,-24,.22,7,6.3,6.1,0xffd174,0xd74a31,teal);
  house(-14.4,-24,.15,6.5,6,4.7,0xffefe0,0x436a85,0xe04534);
  house(25,-11,-.94,6.8,6.1,5.1,0xffcf86,0xbf5032,teal);
  function umbrella(x,z,r,c,y=0){
    cyl(x,y+1.25,z,.065,.084,2.5,cream,6);
    for(let i=0;i<10;i++){
      const a=tau*i/10,b=tau*(i+1)/10;
      tri([x,y+2.97,z],[x+r*cos(b),y+2.42,z+r*sin(b)],[x+r*cos(a),y+2.42,z+r*sin(a)],i%2?cream:c);
    }shadow(x,z,r,r,y+.041,.24);
  }
  for(const [x,z,c] of [[-12,3,coral],[-12,7,amber],[12,4,teal],[12,8,coral],[-9,20,teal],[9,20,amber]]){
    cyl(x,.52,z,.58,.58,.15,cream);cyl(x,.23,z,.12,.16,.46,navy,6);umbrella(x,z,1.36,c);
    for(let k of [-1,1])box(x+k,.29,z,.5,.56,.55,0xd9954d);
  }
  // The pond has two shallow shelves, lily pads, ducks and a timber footbridge.
  const pond=(s,a,y)=>[.9+cos(a)*(9+.75*sin(3*a))*s,y,11+sin(a)*(9+1.45*cos(2*a))*s];
  strip(a=>pond(1,a,.033),a=>pond(1.09,a,.034),0xe8cf98);
  strip(a=>pond(.86,a,.041),a=>pond(1,a,.041),0x38bdc3,0x7cdbcb);
  strip(a=>pond(0,a,.045),a=>pond(.86,a,.045),0x279cac,0x38bdc3);
  for(let i=0;i<54;i++){
    let [x,y,z]=pond(rng(.21,.94),rng(0,tau),.086);
    if(Math.abs(x-1)<1.95)continue;
    if(i%3===0)cyl(x,y,z,.32,.32,.036,0x72ba55,8);
    else box(x,y,z,rng(.2,.94),.023,.052,0x93e4da);
  }
  for(const [x,z] of [[5,12],[6.4,12.4],[-3.7,7],[-4.9,7.9],[-5.4,9]]){
    lump(x,.24,z,.36,.23,.24,white,0,true);lump(x+.23,.47,z,.15,.16,.16,white,0,true);box(x+.39,.45,z,.17,.063,.11,amber);
  }
  for(let i=0;i<=34;i++){
    const z=2.44+i*.5,yy=.13+.76*sin(pi*i/34);
    box(1,yy,z,3.1,.18,.47,i%3?0xb46d3c:0xca8652);
    for(let k of [-1,1]){
      if(i%4===0)box(1+k*1.42,yy+.31,z,.2,1.45,.2,cream);
      box(1+k*1.42,yy+1.01,z,.15,.14,.53,coral);
    }
  }
  // Lighthouse with a gallery, glazed lantern room and weather vane.
  local(-22,0,-12,.44,()=>{
    shadow(0,0,6,6,.041,.36);cyl(0,.18,0,4.8,5.1,.42,cream,24);
    for(let i=0;i<5;i++)cyl(0,2.12+3.42*i,0,3.22-.27*(i+1),3.22-.27*i,3.42,i%2?coral:cream,24);
    box(0,1.92,3.16,1.36,3,.26,navy);box(0,3.51,3.15,1.68,.2,.54,coral);
    for(let i=1;i<=4;i++){box(0,2.12+3.42*i,3.14-.27*i,.75,1.25,.2,navy);box(0,1.46+3.42*i,3.14-.27*i,.98,.14,.4,cream);}
    cyl(0,17.77,0,3.19,2,.8,navy,24);cyl(0,18.28,0,3.23,3.23,.24,cream,24);
    cyl(0,19.9,0,1.84,1.84,3.2,0xffc544,12);
    for(let i=0;i<12;i++)local(0,0,0,i*tau/12,()=>{
      box(0,19.87,1.79,.15,3.23,.16,navy);box(0,18.87,3,.085,1,.085,navy);
      box(.76,19.32,2.8,1.59,.08,.08,navy,0,.26);
    });
    cyl(0,21.55,0,2.54,2.54,.33,navy,20);cyl(0,22.55,0,.26,2.54,1.88,coral,16);
    cyl(0,24.6,0,.06,.1,2.4,navy,8);tri([0,25.8,0],[2.5,25.3,0],[0,24.8,0],coral);
  });
  function wheel(){
    const X=8,Z=-17,Y=14,R=11.3,rot=.45;
    const base=group(landscape,X,0,Z,rot),turn=group(base,0,Y,0),cabins=[];
    local(X,0,Z,rot,()=>{
      box(0,.18,0,15.5,.4,9.6,cream);box(0,.59,0,13,.44,7.4,0xee8663);
      shadow(0,0,11,7,.043,.27);
      for(const k of [-1,1])for(const side of [-1,1]){
        beam([k*5,.7,side*3.3],[0,Y,side*1.9],.56,cream);
        beam([k*4.6,.7,side*3.28],[0,Y,side*1.9],.21,teal);
      }
      box(0,1.8,0,4.3,2.2,3.7,cream);box(0,3,0,5.2,.36,4,coral);
    });
    const save=dst;dst=batch();
    for(let j=0;j<24;j++){
      const a=j*tau/24,b=(j+1)*tau/24;
      for(let k of [-1,1]){
        beam([R*cos(a),R*sin(a),k*1.21],[R*cos(b),R*sin(b),k*1.21],.29,coral);
        beam([(R-1)*cos(a),(R-1)*sin(a),k*1.21],[(R-1)*cos(b),(R-1)*sin(b),k*1.21],.13,cream);
        beam([0,0,k*1.21],[R*cos(a),R*sin(a),k*1.21],j%3?.09:.18,cream);
        beam([(R-1)*cos(a),(R-1)*sin(a),k*1.21],[R*cos(b),R*sin(b),k*1.21],.093,amber);
      }
      if(j%2===0)beam([R*cos(a),R*sin(a),-1.24],[R*cos(a),R*sin(a),1.24],.16,navy);
    }
    box(0,0,0,.52,.52,4.9,navy);
    for(let k of [-1,1]){lump(0,0,k*1.97,1.55,1.55,.61,coral);lump(0,0,k*2.48,.75,.75,.22,amber);}
    mesh(dst,turn);
    for(let j=0;j<12;j++){
      dst=batch();let a=j*tau/12,c=[coral,amber,0x10a5af,0xff7942][j%4],cab=group(turn,R*cos(a),R*sin(a),0);
      box(0,-.34,0,.14,.68,.15,navy);
      box(0,-.67,0,2.12,.23,2.2,c);box(0,-1.27,0,1.85,1.04,1.88,0x296480);
      box(0,-1.96,0,2.01,.83,2.04,c);box(0,-1.52,0,2.04,.13,2.06,cream);
      for(let k of [-1,1])box(k*.88,-1.18,0,.11,.96,1.98,cream);
      mesh(dst,cab);cabins.push(cab);
    }
    updates.push(t=>{turn.rotation.z=-.079*t;for(const c of cabins)c.rotation.z=-turn.rotation.z;});dst=save;
  }
  wheel();

  const groves=[[-31,-6],[-31,10],[-26,19],[-18,28],[-8,31],[8,31],[19,28],[28,15],[33,7],[31,-5],[28,-17],[18,-24],[11,-29],[-8,-31],[-22,-21],[-28,-15],[-9,-10],[24,-1],[-23,-4],[6,-6]];
  for(let [cx,cz] of groves)for(let i=0;i<9;i++){
    let a=rng(0,tau),r=4.9*Math.sqrt(rand()),x=cx+r*cos(a),z=cz+r*sin(a),d=Math.hypot(x,z);
    if(d>37||Math.abs(x)<2)continue;
    if(i<5)tree(x,z,d>35?rng(2,3):rng(3.2,6.8),rand()<.28);
    else shrub(x,z,rng(.65,1.43));
  }
  for(let i=0;i<66;i++){
    const a=i*tau/66,r=36.8,x=r*cos(a),z=r*sin(a);
    if(Math.abs(x)<3||Math.abs(z)<3)continue;
    if(i%3===0)tree(x,z,rng(2,2.85));
    else local(x,0,z,-a,()=>{
      box(0,.21,0,.83,.52,2.05,cream);box(0,.56,0,.79,.21,2,0x559748);
      for(let j=0;j<5;j++)lump(rng(-.16,.16),.72,j*.37-.74,.23,.16,.24,pick([coral,amber,white,0xef719a]),j,true);
    });
  }
  function bench(x,z,a){
    local(x,0,z,a,()=>{
      box(0,.44,0,1.95,.13,.6,0xbd7441);box(0,.84,-.27,1.95,.32,.12,0xc98142);
      for(let k of [-1,1]){box(.71*k,.21,0,.1,.5,.51,navy);box(.71*k,.66,-.26,.09,.6,.1,navy);}
    });
  }
  for(let i=0;i<18;i++){
    const a=(i+.28)*tau/18,r=38.74;
    bench(cos(a)*r,sin(a)*r,pi/2-a);
    const b=a+.12;
    for(let rr of [40.85,50.88]){
      const x=cos(b)*rr,z=sin(b)*rr;
      cyl(x,1.25,z,.042,.084,2.6,navy,6);cyl(x,.28,z,.14,.21,.6,navy,6);
      lump(x,2.64,z,.24,.29,.24,cream,0,true);cyl(x,2.89,z,.03,.32,.21,teal,8);
    }
  }
  for(let i=0;i<82;i++){
    const a=tau*i/82+rand()*.037,r=Math.min(shore(a)-5,rng(54.4,61)),x=r*cos(a),z=r*sin(a);
    if(i%5===0)palm(x,z,r>56?rng(3.5,5.1):2.8);
    else if(i%3===0)tree(x,z,r>56?rng(2.8,4.6):rng(1.8,2.7),false,-.14);
    else shrub(x,z,rng(.7,1.36));
    if(i%4===0){
      const rr=shore(a)-2.38;
      umbrella(cos(a)*rr,sin(a)*rr,1.34,pick([teal,amber,coral]),-.92);
      local(cos(a)*rr,-.9,sin(a)*rr,-a,()=>{for(let j of [-1,1])box(0,.09,j*1.53,2.1,.14,.7,cream,0,0,-.46);});
    }
  }
  for(let i=0;i<170;i++){
    const a=rng(0,tau);if(sin(a*6)>.38)continue;
    const r=shore(a)+rng(-.36,3.1),s=rng(.22,1.6);
    lump(cos(a)*r,sea+.06,sin(a)*r,s,s*.83,s*.9,pick([0xb0b2a2,0xbca98a,0x899995,0xc1b896]),a,true);
  }
  function pier(a,len){
    const r=shore(a)-4;local(cos(a)*r,0,sin(a)*r,-a,()=>{
      for(let i=0;i<len*2;i++)box(i*.5,-.63,0,.478,.22,2.8,i%2?0xbd8451:0xd69c62);
      for(let i=1;i<len;i+=3)for(let s of [-1,1]){
        cyl(i,-1.32,s*1.31,.16,.16,2.35,0x82533c,8);cyl(i,-.1,s*1.31,.17,.17,.16,cream,8);
      }
    });
  }
  pier(.86,13);pier(2.5,11);pier(-.66,9);
  // Small park visitors provide a scale reference during the low camera pass.
  function visitor(x,z,angle,shirt,hat,y=0){
    local(x,y,z,angle,()=>{
      shadow(0,0,.53,.42,.045,.35);
      for(let k of [-1,1]){
        box(k*.102,.33,k*.04,.14,.62,.17,navy);
        box(k*.102,.086,k*.04+.045,.168,.13,.26,cream);
        box(k*.25,.94,0,.115,.5,.16,shirt,0,0,k*.11);
      }
      box(0,.92,0,.41,.68,.29,shirt);
      lump(0,1.43,.012,.21,.255,.204,0xd89067,0,true);
      lump(0,1.57,-.018,.222,.169,.223,hat,0,true);
      if(hat===amber||hat===coral)box(0,1.56,.17,.37,.055,.23,hat);
    });
  }
  for(let i=0;i<24;i++){
    const a=i*tau/24+.041,r=i%3?39.86:51.76;
    visitor(r*cos(a),r*sin(a),-a+(i%2?pi:0),[coral,white,teal,amber,0x4f76bc][i%5],[navy,amber,0x503638,coral][i%4]);
    if(i%4===1)visitor((r+.65)*cos(a),(r+.65)*sin(a),pi-a,cream,0x583a33);
  }
  visitor(.46,10.9,.18,coral,amber,.97);visitor(1.5,10.3,2.7,cream,navy,.97);
  visitor(-8.2,-3.35,1.7,amber,navy);visitor(-8.5,-2.74,1.7,teal,coral);
  visitor(1,25,.2,teal,amber);visitor(-1.2,30,3.1,coral,0x503638);
  visitor(3,-10,2.3,amber,navy);visitor(17,-1.7,-1.2,white,coral);
  // Broken patches of lighter grass soften the open lawns without a texture atlas.
  for(let i=0;i<525;i++){
    const a=rng(0,tau),r=rng(53.8,shore(a)-4.6),x=r*cos(a),z=r*sin(a);
    const c=pick([0xaad575,0x9bc965,0x8cbd61]),w=rng(.1,.56);
    quad([x-w,-.046,z],[x,-.046,z+.17],[x+w,-.046,z],[x,-.046,z-.17],c);
  }
  function boat(a,r,s,angle,c,phase){
    const save=dst;dst=batch();
    const hull=[[-2.5,.26,-.82],[-1,.26,-1.06],[1.53,.26,-.87],[3.2,.26,0],[1.53,.26,.87],[-1,.26,1.06],[-2.5,.26,.82]];
    for(let i=0;i<hull.length;i++){
      const a=hull[i],b=hull[(i+1)%hull.length];
      quad(a,b,[b[0]*.84,-.36,b[2]*.68],[a[0]*.84,-.36,a[2]*.68],cream);
      tri([0,.27,0],a,b,0xda9550);
    }
    box(-.5,.52,0,1.48,.58,1.2,white);box(-.5,.71,0,1.51,.19,1.23,navy);
    cyl(.42,3.62,0,.044,.069,6.8,navy,7);
    const sail=(a,b,d,colour)=>{const m=[(a[0]+b[0]+d[0])/3,(a[1]+b[1]+d[1])/3,.45];tri(a,b,m,colour);tri(b,d,m,colour);tri(d,a,m,colour);};
    sail([.29,6.82,0],[.29,1.27,0],[-2.55,1.27,0],c);
    sail([.67,5.61,0],[2.83,1.04,0],[.67,1.04,0],white);
    tri([.44,7.09,0],[-.76,6.84,.12],[.44,6.58,0],coral);
    const parent=group(landscape,cos(a)*r,sea,sin(a)*r,angle);
    parent.scale.setScalar(s);mesh(dst,parent);dst=save;
    updates.push(t=>{parent.position.y=sea+.09*sin(t*.94+phase);parent.rotation.z=.038*sin(t*.77+phase);parent.rotation.x=.05*cos(t*.95+phase);});
  }
  for(let i=0;i<17;i++){
    const a=i*tau/17+.09,r=shore(a)+rng(13,45);
    boat(a,r,rng(.76,1.37),a*.53+.43,pick([white,coral,amber,0x2472a2]),i);
  }
  // A few gulls bank gently above the water.
  const saved=dst;dst=batch();
  for(let j=0;j<6;j++)local(rng(-8,8),rng(-1,2),rng(-7,7),rng(-.2,.2),()=>{
    for(const k of [-1,1]){
      tri([0,0,0],[k*.73,.38,.05],[0,.01,.48],white);
      tri([k*.73,.38,.05],[k*1.32,.18,.25],[0,.01,.48],white);
    }
  });
  const flock=group(landscape);mesh(dst,flock,solid,false,false);
  updates.push(t=>{const a=t*.048+2.6;flock.position.set(75*cos(a),12+sin(t*.62),75*sin(a));flock.rotation.y=pi-a;});
  dst=saved;
  mesh(land,landscape,solid,false,true);mesh(town);mesh(water,landscape,flat,false,false);
  mesh(ao,landscape,shade,false,false);
  const glints=mesh(glitter,landscape,flat,false,false);
  updates.push(t=>{glints.position.x=sin(t*.58)*.74;glints.position.z=cos(t*.46)*.31;});
  for(const g of Object.values(geom))g.dispose();
  return function updateIsland(timeSeconds){for(const update of updates)update(timeSeconds);};
}


