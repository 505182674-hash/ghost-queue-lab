// Local +X is the outside shoulder and +Z follows the cars. Each variant
// shares a pair of batched geometries across all six sites and all replays.
function makeProps(scene){
 const T=THREE,root=new T.Group(),templates=new Map();
 root.name='Ring road improvements';root.visible=false;scene.add(root);
 const slots=Array.from({length:6},(_,i)=>{
  const a=-Math.PI/2+i*Math.PI/3,g=new T.Group();
  g.position.set(R*Math.cos(a),0,R*Math.sin(a));g.rotation.y=-a;
  root.add(g);return g
 });
 const solid=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const bright=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const charcoal=0x172736,steel=0x526378,white=0xfff6de,gold=0xffc431,orange=0xff601e;
 function model(kind){
  if(templates.has(kind))return templates.get(kind);
  const g=new T.Group(),bins=[{p:[],c:[]},{p:[],c:[]}];
  function vertex(x,y,z,color,lit){
   const b=bins[lit?1:0];b.p.push(x,y,z);b.c.push(color.r,color.g,color.b)
  }
  function part(geo,x,y,z,c,lit=false,rx=0,ry=0,rz=0){
   const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z);
   const pos=geo.attributes.position,idx=geo.index,v=new T.Vector3(),color=new T.Color(c);
   for(let j=0;j<(idx?idx.count:pos.count);j++){
    v.fromBufferAttribute(pos,idx?idx.getX(j):j).applyMatrix4(m);
    vertex(v.x,v.y,v.z,color,lit)
   }
   geo.dispose()
  }
  const box=(x,y,z,w,h,d,c,lit=false,yaw=0)=>part(new T.BoxGeometry(w,h,d),x,y,z,c,lit,0,yaw);
  const cyl=(x,y,z,rt,rb,h,c,lit=false,rx=0)=>part(new T.CylinderGeometry(rt,rb,h,14),x,y,z,c,lit,rx);
  function tri(a,b,d,c,lit=true){
   const color=new T.Color(c);
   for(const p of [a,b,d])vertex(p[0],p[1],p[2],color,lit)
  }
  // Surface coordinates are offsets along and across the curved ring.
  function at(r,s,y){return [(R+r)*Math.cos(s/R)-R,y,(R+r)*Math.sin(s/R)]}
  function patch(pts,y,c){
   const a=at(...pts[0],y);
   for(let i=1;i<pts.length-1;i++)tri(a,at(...pts[i],y),at(...pts[i+1],y),c)
  }
  function stripe(x,z,X,Z,w,y,c){
   const l=Math.hypot(X-x,Z-z),a=(Z-z)*w/(2*l),b=(x-X)*w/(2*l);
   patch([[x+a,z+b],[X+a,Z+b],[X-a,Z-b],[x-a,z-b]],y,c)
  }
  function bollard(r,s){
   const [x,,z]=at(r,s,0);
   box(x,.21,z,.72,.15,.72,charcoal,false,-s/R);
   cyl(x,.54,z,.125,.295,.56,orange,true);
   cyl(x,.88,z,.087,.125,.13,white,true);
   cyl(x,1.02,z,.045,.087,.15,orange,true)
  }
  if(kind==='works'){
   // Both shoulders close in, leaving a clear central path for the cars.
   for(const side of [-1,1]){
    for(let s=-8;s<8;s++){
     patch([[2*side,s],[3.3*side,s],[3.3*side,s+1],[2*side,s+1]],.149,0x393b40);
     stripe(2*side,s,2*side,s+1,.13,.157,gold)
    }
    for(let s=-8;s<7;s+=1.45)stripe(2.07*side,s,3.22*side,s+.9,.45,.161,gold);
    for(const s of [-8.5,-5.8,-3,0,3,5.8,8.5])bollard(side*(Math.abs(s)>8?2.7:1.88),s)
   }
   for(const s of [-6,0,6]){
    const [x,,z]=at(3.01,s,0),yaw=-s/R;
    for(let j of [-1,1]){
     const [a,,b]=at(3.01,s+1.83*j,0);
     box(a,.22,b,.85,.19,.54,charcoal,false,yaw);box(a,.8,b,.17,1.14,.17,steel,false,yaw);
     cyl(a,1.65,b,.19,.2,.22,0xffaf14,true)
    }
    box(x,1.08,z,.44,.82,4.5,white,true,yaw);
    for(let k=-2;k<=2;k++){
     const a=x+Math.sin(yaw)*k*.89,b=z+Math.cos(yaw)*k*.89;
     box(a,1.08,b,.46,.84,.47,orange,true,yaw)
    }
   }
   for(let s of [-5,0,5]){
    const [x,,z]=at(-2.85,s,0);
    box(x,.45,z,.9,.62,3.95,0xf68c28,false,-s/R);
    box(x,.78,z,.69,.055,3.45,white,true,-s/R)
   }
  }else if(kind==='rough'){
   // Torn edges, dark cavities, loose aggregate and branching cracks.
   const pits=[[-1.3,-5,1.08,1.42],[.8,-3.5,1.25,.94],[-.45,-.8,1.88,1.34],[1.65,1.5,.87,1.12],[-1.3,3.25,1.43,1.36],[.8,5.46,.94,.72]];
   pits.forEach(([x,z,w,d],j)=>{
    for(let k=0;k<3;k++){
     const f=[1.1,.91,.65][k],p=[];
     for(let n=0;n<10;n++){
      const a=n*Math.PI/5+j,v=f*(.9+.12*Math.cos(n*7+j));
      p.push([x+Math.cos(a)*w*v,z+Math.sin(a)*d*v+.12*k])
     }
     patch(p,.145+k*.009,[0xc29465,0x312e32,0x161d26][k])
    }
    stripe(x,z,x+.8,z-1.16,.14,.176,0x141d27);
    stripe(x+.8,z-1.16,x+.5,z-1.88,.1,.176,0x141d27);
    stripe(x+.8,z-1.16,x+1.4,z-1.56,.08,.176,0x141d27);
    for(let k=0;k<5;k++){
     const a=k*2.4+j,[u,,v]=at(x+Math.cos(a)*w*1.25,z+Math.sin(a)*d*1.26,0);
     box(u,.19,v,.14+.06*(k%2),.095,.18,k%2?steel:0xb29879,false,a)
    }
   });
   // A sloped diamond warning board is visible from the road and above.
   const [x,,z]=at(3.46,-6.7,0);
   cyl(x,1.22,z,.08,.12,2.18,steel);
   const sign=(u,v,d)=>[x+u,2.67+.68*v+.73*d,z+.73*v-.68*d];
   for(let [s,d,c] of [[1.55,0,charcoal],[1.37,.035,gold]]){
    tri(sign(0,s,d),sign(-s,0,d),sign(0,-s,d),c);
    tri(sign(0,s,d),sign(0,-s,d),sign(s,0,d),c)
   }
   tri(sign(-.79,-.22,.08),sign(-.33,.44,.08),sign(.08,-.22,.08),charcoal);
   tri(sign(-.1,-.22,.08),sign(.36,.44,.08),sign(.79,-.22,.08),charcoal);
   bollard(2.9,-8.9);bollard(2.9,6.9)
  }else{
   const smart=kind.startsWith('smart'),red=kind.endsWith('-red'),trim=smart?0x24d8ed:gold;
   const active=red?0xff241d:0x0bff89;
   box(0,.156,0,6.28,.035,.57,white,true);
   // Cantilever extends above the outside half of the lane. Face lamps look
   // upstream, while a matching roof beacon makes the phase readable overhead.
   box(3.2,.36,1.25,.95,.45,.92,steel);
   cyl(3.2,2.84,1.25,.125,.18,5.13,charcoal);
   for(let h of [.95,1.32,1.69])cyl(3.2,h,1.25,.19,.19,.17,trim,true);
   box(1.85,5.17,1.25,3.04,.22,.25,charcoal);
   box(.84,4.98,1.16,3.56,1.62,1.14,trim,true);
   box(.84,4.98,1.1,3.38,1.46,1.2,charcoal);
   for(let j=0;j<3;j++){
    const x=.84+(j-1)*1.03,on=j===(red?0:2);
    cyl(x,4.98,.47,.48,.48,.2,0x09151e,false,Math.PI/2);
    cyl(x,4.98,.35,.395,.395,.08,on?active:0x34414b,true,Math.PI/2)
   }
   cyl(.84,5.85,1.16,1.11,1.11,.15,charcoal,true);
   cyl(.84,5.95,1.16,.88,.9,.13,active,true);
   cyl(.84,6.025,1.16,.46,.49,.02,red?0xff8271:0x94ffb6,true);
   if(smart){
    for(let j=0;j<3;j++)box(2.79,5.88,.62+j*.47,.54,.08,.22,trim,true)
   }
  }
  bins.forEach(({p,c},i)=>{
   if(!p.length)return;
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
   geo.computeVertexNormals();geo.computeBoundingSphere();
   const mesh=new T.Mesh(geo,i?bright:solid);mesh.castShadow=!i;mesh.receiveShadow=!i;g.add(mesh)
  });
  templates.set(kind,g);return g
 }
 return function update(types,seconds){
  root.visible=!!types;if(!types)return;
  slots.forEach((slot,i)=>{
   const t=types[i]||'clear',kind=(t==='signal'||t==='smart')?t+(isRed(t,seconds,i)?'-red':'-green'):t;
   if(slot.name===kind)return;
   slot.clear();slot.name=kind;
   if(kind!=='clear')slot.add(model(kind).clone())
  })
 }
}
