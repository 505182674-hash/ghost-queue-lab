const $=id=>document.getElementById(id),all=s=>Array.from(document.querySelectorAll(s)),T=THREE;
const paths={
 moon:'<path d="M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4L19 5"/>',
 play:'<path fill="currentColor" stroke="none" d="M5 3.8a1 1 0 0 1 1.5-.9l14 8.2a1 1 0 0 1 0 1.8l-14 8.2a1 1 0 0 1-1.5-.9z"/>',
 pause:'<path stroke-width="4" d="M8 5v14M16 5v14"/>',
 lab:'<path d="M9 3h6M10 3v7L4 19q-.5 2 2 2h12q2.5 0 2-2l-6-9V3M8 14h8"/>',
 brake:'<circle cx="12" cy="12" r="7"/><path d="M4 5q-6 7 0 14M20 5q6 7 0 14M12 8v5m0 3v.1"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
 silent:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
 full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
 exit:'<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"/>',
 hand:'<path d="M7 12V5a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v6q0 7-6 7H9l-7-8q0-3 3-2l2 2z"/>',
 list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1"/>',
 reset:'<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',back:'<path d="M10 5l-7 7 7 7M4 12h17"/>'
};
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true">'+paths[k]+'</svg>';
all('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const view=$('view'),scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.17,850);
let renderer;
try{renderer=new T.WebGLRenderer({canvas:view,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false})}
catch(e){$('loading').textContent='当前窗口无法启动 WebGL 三维画面。请用支持硬件加速的新版 Edge 或 Chrome 打开。';throw e}
renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NoToneMapping;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
scene.background=new T.Color(0x9bdef3);scene.fog=new T.FogExp2(0xbfe8ed,.00127);
scene.add(new T.HemisphereLight(0xfff8ea,0xc6d9e1,1.8));
let sun=new T.DirectionalLight(0xffefd5,2.3);sun.position.set(-65,100,50);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-78,right:78,top:78,bottom:-78,near:2,far:270});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00018;sun.shadow.normalBias=.038;sun.shadow.radius=2;scene.add(sun);
let island=makeIsland(scene),road=makeRoad(scene),fleet=makeFleet(scene),sky=makeSky(scene);
let lights=lighting(scene,sun),dusk=false,manualLight=false;
let W,H,portrait,px=1,perfTime=0,perfN=0;
function resize(){W=innerWidth;H=innerHeight;portrait=W/H<.8;px=Math.min(devicePixelRatio||1,1.65,Math.sqrt(3400000/(W*H)));renderer.setPixelRatio(px);renderer.setSize(W,H,false);camera.aspect=W/H;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
const v3=(x,y,z)=>new T.Vector3(x,y,z),wrap=a=>mod(a+Math.PI,TAU)-Math.PI;
function look(x,y,z,yaw,pitch,dist,fov=42,dx=0,dy=0){return {x,y,z,yaw,pitch,dist,fov,dx,dy}}
function track(c,dist,pitch,side=0,ahead=1.4,fov=46){
 let a=c.angle+ahead/R;
 return look(R*Math.cos(a),1.05,R*Math.sin(a),Math.PI-a-side,pitch,dist,fov,0,-.015)
}


// A shot has its own reproducible simulation time. Reading slowly never skips the next cue.
let sim=null,age=0,world=0,clock=0;
const fullIsland=(yaw,pitch=.85)=>look(0,1,0,yaw,pitch,178);
function simulate(n,braked,seconds){
 const target=Math.round(seconds*60);
 if(!sim||sim.n!==n||(sim.last>=0)!==braked||sim.t>target){
  sim=new Traffic(n);if(braked)sim.brake()
 }
 while(sim.t<target)sim.step();
 return sim.cars()
}
function frameScene(id,dt){
 world+=dt;age+=dt;if(id==='game'){gameScene(dt);return}props(null,0);
 const small=W<=H,cover=id==='home'||id==='finish',top=['guess','hint','wave','stadium'].includes(id);
 let n=24,braked=true,t=40+age,night=['real','question','clarify','answer','end','finish'].includes(id);
 switch(id){
 case 'find':case 'pedal':braked=false;t=0;break;
 case 'ripple':t=Math.min(5,age*.85);break;
 case 'amplify':t=Math.min(16,5+age*1.65);break;
 case 'jam':t=Math.min(30,16+age*2.1);break;
 case 'thin':t=30;break;
 case 'again':n=12;braked=false;t=0;break;
 case 'fade':n=12;t=Math.min(30,age<2?age:2+(age-2)*4);break;
 case 'compare':n=12;t=30;break;
 }
 if(top)t=30+clock;
 if(night!==dusk){lights.toggle(night);dusk=night}
 const cars=simulate(n,braked,t),hero=cars[0],u=1-Math.exp(-age*.19);
 let p=fullIsland(.38+.14*Math.sin(world*.09),.81);
 if(cover)p=small?look(0,2,0,.36,.8,Math.max(210,124*H/W),43,0,-.21):look(0,2,0,.38+.16*Math.sin(world*.085),.72,Math.max(149,211*H/W),43,.216,-.015);
 else {
  switch(id){
   case 'arrival':p=track(cars[7],17+u*8,.34,.33+.17*u,1.7,50);break;
   case 'island':p=fullIsland(-.44+.6*u,.69+.19*u);break;
   case 'find':p=track(hero,47,.91,.95,0);break;
   case 'pedal':p=track(hero,15,.34,.34,-.5,48);break;
   case 'again':p=age<2.7?fullIsland(.18,1.23):track(hero,15,.34,.34,-.5,48);break;
   case 'ripple':p=track(hero,19+u*15,.39+.22*u,.38+.4*u,-4-4*u,49);break;
   case 'amplify':p=track(cars[20],39+u*16,.69+.18*u,1.24,1,48);break;
   case 'jam':p=fullIsland(.58-.4*u,1.05+.38*u);break;
   case 'thin':p=fullIsland(.18,1.23);break;
   case 'fade':p=age<2?track(hero,17+age*3,.36+age*.11,.34,-.5,48):fullIsland(.35+.4*u,1.05);break;
   case 'real':p=fullIsland(-.23+.42*u,.75);break;
   case 'answer':p=track(cars[5],21+9*u,.42,.52,1.1,48);break;
   case 'end':p=fullIsland(.5-.62*u,.64+.15*u);break;
  }
  if(top)p=fullIsland(0,Math.PI/2-.001);
  // Keep the road above the dialogue on both wide and narrow windows.
  const available=$('lower').getBoundingClientRect().top/H;
  p.dx=small?0:.065;p.dy=available*.5-.475;
  if(p.dist>=170)p.dist=Math.max((top?156:141)/Math.max(.34,available),151*H/W);
  else if(small)p.dist*=Math.min(1.7,H/W*.9);
 }
 const cp=Math.cos(p.pitch);
 camera.position.set(p.x+Math.sin(p.yaw)*cp*p.dist,p.y+Math.sin(p.pitch)*p.dist,p.z+Math.cos(p.yaw)*cp*p.dist);
 camera.fov=p.fov;camera.setViewOffset(W,H,-p.dx*W,-p.dy*H,W,H);camera.lookAt(p.x,p.y,p.z);camera.updateMatrixWorld();
 if(id==='find'){
  let q=v3(hero.x,.85,hero.z).project(camera);$('target').style.left=(q.x+1)*W/2+'px';$('target').style.top=(1-q.y)*H/2+'px'
 }
 let note='';
 if(['find','pedal','again','thin'].includes(id))note=n+' 辆车　·　刹车前定格';
 if(['ripple','amplify','jam','fade'].includes(id))note='刹车后 '+t.toFixed(1)+' 秒　·　'+(id==='fade'&&t>2&&t<30?'4 倍速　·　':'')+'最低时速 '+(Math.min(...sim.v)*3.6).toFixed(1)+' km/h';
 if(top)note='正上方　·　红色表示时速低于 10 公里';
 if(id==='real')note='环路实验　·　Sugiyama 等，2008';
 if($('note').textContent!==note)$('note').textContent=note;
 $('note').hidden=!note;
 island(world);sky(world,camera);lights.update(cars,world);road(cars,world,id==='wave'||id==='stadium');fleet.update(cars,t);
 renderer.render(scene,camera)
}



