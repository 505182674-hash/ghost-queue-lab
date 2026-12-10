function makeRoad(scene){
 const T=THREE;
 // Unwrap the circular road so lane paint and paving retain a constant width.
 const c=document.createElement('canvas');c.width=8192;c.height=256;
 const g=c.getContext('2d');let seed=3443,rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 g.fillStyle='#4c5662';g.fillRect(0,0,c.width,256);
 for(let i=0;i<135000;i++){g.fillStyle=rand()>.48?'rgba(255,255,255,.055)':'rgba(0,0,0,.075)';g.fillRect(rand()*8192,rand()*256,1+rand()*2,1+rand()*2)}
 for(let y of [0,218]){
  g.fillStyle='#dbd8bf';g.fillRect(0,y,8192,38);
  for(let x=0;x<8192;x+=40){g.fillStyle='#b7b7a7';g.fillRect(x,y,1,38)}
 }
 for(let y of [31,215]){
  for(let x=0;x<8192;x+=32){g.fillStyle=x%128<64?'#ffedd0':'#c59166';g.fillRect(x,y,32,10)}
 }
 for(let y of [49,204]){g.fillStyle='#fff6d4';g.fillRect(0,y,8192,3)}
 for(let y of [91,159]){g.fillStyle='rgba(18,28,38,.08)';g.fillRect(0,y,8192,12)}
 for(let x=0;x<8192;x+=512){
  g.fillStyle='#c7d2d1';g.beginPath();g.moveTo(x+70,128);g.lineTo(x+36,109);g.lineTo(x+36,123);g.lineTo(x,123);g.lineTo(x,133);g.lineTo(x+36,133);g.lineTo(x+36,147);g.closePath();g.fill()
 }
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
 function band(lo,hi,h,mat,N=512){
  let pos=[],uv=[],ind=[];
  for(let i=0;i<=N;i++){const a=i/N*TAU;for(let r of [lo,hi]){pos.push(r*Math.cos(a),h,r*Math.sin(a));uv.push(i/N,r===lo?0:1)}if(i<N){let j=i*2;ind.push(j,j+2,j+1,j+1,j+2,j+3)}}
  let b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(pos,3));b.setAttribute('uv',new T.Float32BufferAttribute(uv,2));b.setIndex(ind);b.computeVertexNormals();let m=new T.Mesh(b,mat);m.receiveShadow=true;scene.add(m);return m
 }
 band(41.45,50.24,.12,new T.MeshStandardMaterial({map:texture,roughness:.94}));
 for(let r of [41.46,50.23]){let m=new T.Mesh(new T.CylinderGeometry(r,r,.23,384,1,true),new T.MeshLambertMaterial({color:0xbcb7a5,side:T.DoubleSide}));scene.add(m)}
 // A translucent band is sampled from the actual position of every slow car.
 const N=384,heat=band(42.86,48.84,.139,new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false}),N);
 heat.receiveShadow=false;
 let color=new T.BufferAttribute(new Float32Array((N+1)*8),4);heat.geometry.setAttribute('color',color);
 const arrowGeo=new T.BufferGeometry();arrowGeo.setAttribute('position',new T.Float32BufferAttribute([-1,0,-1,0,0,1,1,0,-1,0,0,0,-1,0,-1,1,0,-1],3));
 const arrows=new T.InstancedMesh(arrowGeo,new T.MeshBasicMaterial({color:0xff3320,side:T.DoubleSide}),18);arrows.frustumCulled=false;scene.add(arrows);
 let dummy=new T.Object3D();
 return function(cars,time,wave){
  const slow=cars.filter(c=>c.level===2);
  for(let i=0;i<=N;i++){
   let a=TAU*i/N,near=Infinity;for(let v of slow){let d=Math.abs(a-v.angle);near=Math.min(near,d,TAU-d)}
   let alpha=.64*ease((6.5-near*R)/3.9);
   color.setXYZW(i*2,1,.018,.01,alpha);color.setXYZW(i*2+1,1,.018,.01,alpha)
  }
  color.needsUpdate=true;arrows.visible=wave&&slow.length>0;
  if(arrows.visible){
   for(let j=0;j<18;j++){let a=j*TAU/18-time*.18;dummy.position.set(42.32*Math.cos(a),.26,42.32*Math.sin(a));dummy.rotation.y=Math.PI-a;dummy.scale.set(.48,1,1.08);dummy.updateMatrix();arrows.setMatrixAt(j,dummy.matrix)}
   arrows.instanceMatrix.needsUpdate=true
  }
 }
}
function makeSky(scene){
 const T=THREE;
 const sky=new T.Mesh(new T.SphereGeometry(650,32,18),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 v;void main(){vec3 d=normalize(v); float h=smoothstep(-0.03,0.56,d.y);vec3 c=mix(vec3(1.,.94,.81),vec3(.38,.75,.93),pow(h,.52));float sun=pow(max(0.,dot(d,normalize(vec3(-.6,.44,.64)))),18.);gl_FragColor=vec4(mix(c,vec3(1.,.96,.82),sun*.8),1.);}'}));sky.renderOrder=-5;scene.add(sky);
 const birds=new T.Group();scene.add(birds);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([0,0,0,.15,.24,.68,.3,.13,1.25,0,0,0,.3,.13,1.25,-.16,.17,.42],3));
 let mat=new T.MeshBasicMaterial({color:0xfffff0,side:T.DoubleSide});
 for(let i=0;i<7;i++){let bird=new T.Group();for(let j of [-1,1]){let wing=new T.Mesh(geo,mat);wing.scale.z=j;bird.add(wing)}birds.add(bird)}
 return (time,cam)=>{sky.position.copy(cam.position);birds.children.forEach((b,i)=>{let a=time*.087+i*.057,r=52+Math.sin(i*4)*8;b.position.set(Math.sin(a)*r,17+Math.sin(i*5)*3+Math.sin(a*4),Math.cos(a)*r);b.rotation.y=a;b.children.forEach((w,j)=>w.rotation.x=(j?1:-1)*(.15+.37*Math.sin(time*4+i)))})}
}
