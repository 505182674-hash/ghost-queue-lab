// Dusk lighting is entirely local. Light pools are batched translucent meshes.
function lighting(scene,sun){
 const hemi=scene.children.find(o=>o.isHemisphereLight),sky=scene.children.find(o=>o.material?.isShaderMaterial);
 const water=new Set(),windows=[];
 scene.getObjectByName('Harbour island').traverse(o=>{
  if(!o.isMesh)return;
  if(o.material.isMeshBasicMaterial&&!o.material.transparent)water.add(o.material);
  let a=o.geometry.attributes.color;
  if(!a||a.itemSize!==3)return;
  let ids=[],old=[];
  for(let i=0;i<a.count;i++){let c=new THREE.Color().fromBufferAttribute(a,i);if([0x234559,0xffc544,0x296480].includes(c.getHex())){ids.push(i);old.push(c)}}
  if(ids.length)windows.push({a,ids,old})
 });
 let daySky=sky.material.fragmentShader;
 let group=new THREE.Group();scene.add(group);group.visible=false;
 function texture(beam){
  let c=document.createElement('canvas');c.width=c.height=128;let g=c.getContext('2d');
  let grad=g.createRadialGradient(64,64,0,64,64,64);
  for(let [v,a] of [[0,1],[.09,.85],[.2,.48],[.47,.18],[1,0]])grad.addColorStop(v,'rgba(255,255,255,'+a+')');
  g.fillStyle=grad;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)
 }
 let glow=texture(),mat=(color,opacity)=>new THREE.MeshBasicMaterial({color,map:glow,transparent:true,opacity,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}),
 plane=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),pools=new THREE.InstancedMesh(plane,mat(0xffbb51,.65),36),heads=new THREE.InstancedMesh(plane,mat(0xffedb4,.85),64),dummy=new THREE.Object3D();
 group.add(pools,heads);heads.frustumCulled=false;
 let sm=new THREE.SpriteMaterial({map:glow,color:0xffbe52,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
 function bulb(x,y,z,size){let s=new THREE.Sprite(sm);s.position.set(x,y,z);s.scale.setScalar(size);group.add(s)}
 for(let i=0;i<18;i++)for(let [j,r] of [40.85,50.88].entries()){
  let a=(i+.28)*TAU/18+.12,x=r*Math.cos(a),z=r*Math.sin(a);bulb(x,2.64,z,4.8);
  dummy.position.set(x,.17,z);dummy.scale.set(12,1,12);dummy.updateMatrix();pools.setMatrixAt(i*2+j,dummy.matrix)
 }
 bulb(-22,19.9,-12,15);
 for(let i=0;i<40;i++){let a=i*TAU/40,x=11.3*Math.cos(a);bulb(8+x*Math.cos(.45),14+11.3*Math.sin(a),-17-x*Math.sin(.45),2.2)}
 let beamGeo=new THREE.CylinderGeometry(.65,5,58,24,1,true).translate(0,-29,0).rotateZ(Math.PI/2),pos=beamGeo.attributes.position,rgba=[];
 for(let i=0;i<pos.count;i++)rgba.push(1,.67,.26,.19*(1-pos.getX(i)/58)**2);
 beamGeo.setAttribute('color',new THREE.Float32BufferAttribute(rgba,4));
 let beam=new THREE.Mesh(beamGeo,new THREE.MeshBasicMaterial({vertexColors:true,blending:THREE.AdditiveBlending,transparent:true,side:THREE.DoubleSide,depthWrite:false}));beam.position.set(-22,19.9,-12);group.add(beam);
 function toggle(night){
  group.visible=night;
  hemi.color.set(night?0xafaaff:0xfff8ea);hemi.groundColor.set(night?0x9565ad:0xc6d9e1);hemi.intensity=night?1.09:1.8;
  sun.color.set(night?0xff985e:0xffefd5);sun.intensity=night?1.52:2.3;sun.position.set(-65,night?27:100,50);

  scene.fog.color.set(night?0xa980a2:0xbfe8ed);scene.fog.density=night?.0018:.00127;
  water.forEach(m=>m.color.set(night?0x785eab:0xffffff));
  for(let {a,ids,old} of windows){ids.forEach((i,j)=>night?a.setXYZ(i,5.8,2.75,.32):a.setXYZ(i,old[j].r,old[j].g,old[j].b));a.needsUpdate=true}
  sky.material.fragmentShader=night?daySky.replace('1.,.94,.81','1.,.60,.42').replace('.38,.75,.93','.14,.15,.40').replace('-.6,.44,.64','-.76,.12,.60').replace('1.,.96,.82','1.,.76,.42'):daySky;
  sky.material.needsUpdate=true
 }
 return {toggle,update(cars,t){if(!group.visible)return;beam.rotation.y=t*.25;let j=0;for(let c of cars)for(let side of [-1,1]){
  let a=c.yaw,x=c.x+3.45*Math.sin(a)+side*.66*Math.cos(a),z=c.z+3.45*Math.cos(a)-side*.66*Math.sin(a);
  dummy.position.set(x,.16,z);dummy.scale.set(2.7,1,6.1);dummy.rotation.y=a+side*.08;dummy.updateMatrix();heads.setMatrixAt(j++,dummy.matrix)
 }heads.count=j;heads.instanceMatrix.needsUpdate=true}}
}

