// The live preview keeps moving after a change. Scored runs always restart with identical cars.
const drafts=[];const props=makeProps(scene),gameKey='ghost-queue.roads.1',bench=[];
let scores=[0,0,0],round=0,free=false,fromStory=false,types=[],town,chosen=0,near=false,phase='edit',fraction=0,paused=false,rate=2,freeN=18,freeMap=['rough','clear','works','clear','signal','clear'];
try{const v=JSON.parse(localStorage.getItem(gameKey));if(Array.isArray(v)&&v.length===3&&v.every(x=>[0,1,2,3].includes(x)))scores=v}catch{}
function saveScores(){try{localStorage.setItem(gameKey,JSON.stringify(scores))}catch{}}
function button(label,fn,cls=''){const b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=fn;return b}
const pins=sites.map((_,i)=>{let b=button('',()=>selectSite(i),'pin');$('pins').append(b);return b});
function leftBudget(){return levels[round].types.reduce((b,t,i)=>b-(t===types[i]?0:repairs[t][1]),levels[round].budget)}
function enterGame(story=false,sandbox=false){
 fromStory=story;round=Math.max(0,scores.findIndex(x=>!x));loadLevel(sandbox);show('game');offerGuide()
}
function resetTown(){town=new CityTraffic(free?freeN:levels[round].n,types);fraction=0;paused=false}
function loadLevel(sandbox){
 notice='';free=sandbox;near=false;phase='edit';rate=2;
 if(!free)bench[round]??=benchmarks(levels[round]);
 types=free?freeMap:(drafts[round]??=levels[round].types.slice());chosen=Math.max(0,types.findIndex(t=>t!=='clear'));
 resetTown();for(let i=0;i<360;i++)town.step();drawPanel()
}
function selectSite(i){if(phase!=='edit'||(tour&&i!==1))return;chosen=i;notice='';drawPanel();guideEvent(free?'freepick':'pick')}
function changeSite(t){
 if(phase!=='edit')return;
 if(!free){let orig=levels[round].types[chosen],r=repairs[orig];if(t!==orig&&(!r||r[0]!==t||r[1]>leftBudget()))return}
 if(types[chosen]===t)return;
 remember();types[chosen]=t;
 notice=(chosen+1)+' 号路段已改为'+names[t]+'。'+(paused?'点击继续，观察车流变化。':free?'观察车流，也可以再选一段路。':leftBudget()?'还可改造其他路段，或测试方案。':'预算已用完，可以测试方案了。');
 drawPanel();guideEvent(free?(t==='works'?'build':'remove'):'repair')
}
function runTest(){$('console').scrollTop=0;phase='test';near=false;resetTown();drawPanel();guideEvent('test')}
function finishTest(){
 $('console').scrollTop=0;
 phase='result';let b=bench[round],v=town.mean(),ratio=(v-b.base)/(b.best-b.base);
 const points=v+1e-6<b.goal?0:ratio>.999999?3:ratio>.74?2:1;
 if(!tour){scores[round]=Math.max(scores[round],points);saveScores()}
 results(b,v,points);
 $('nextLevel').hidden=!points;$('nextLevel').textContent=round===2?'查看总成绩　→':'下一关　→';drawPanel();guideEvent('watch')
}
function completeGame(){
 let total=scores.reduce((a,b)=>a+b,0);
 $('scoreTitle').textContent=total===9?'满星！环岛改造师':'三段环路，全部达标！';
 $('scoreText').textContent='每关最佳成绩合计 '+total+' / 9 星。试着自己布置一条会堵车的路吧。';
 if(fromStory){historyIds=[];save()}show('finish')
}
const symbols={
 clear:'<path d="m4 12 5 5 11-11"/>',
 rough:'<path d="M2 15h5l2 4h5l3-4h5M6 6l3 4m8-5-3 5m-2-7v3"/>',
 works:'<path d="M3 8h18v7H3zM6 15v5m12-5v5M4 14l5-6m2 7 6-7m0 7 4-5"/>',
 signal:'<rect x="6" y="1.5" width="12" height="18" rx="3"/><path d="M12 19v3"/><circle cx="12" cy="6.5" r="1.5" fill="currentColor"/><circle cx="12" cy="14.5" r="1.5"/>',
 smart:'<circle cx="12" cy="13" r="8"/><path d="M9 2h6m-3 6v5l3 2"/>'
};
function glyph(k){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+symbols[k]+'</svg>'}
const changes=[[],[],[],[]],log=()=>changes[free?3:round];
let notice='';
function remember(){log().push({map:types.slice(),chosen});if(log().length>80)log().shift()}
$('undoRoad').onclick=()=>{
 const old=log().pop();if(!old)return;
 types.splice(0,6,...old.map);chosen=old.chosen;notice='已撤销上一步。'+(free?'':'预算已更新。');drawPanel()
};
$('directFree').onclick=()=>enterGame(false,true);
function drawPanel(){
 const editing=phase==='edit',l=levels[round],s=types[chosen],b=bench[round],changed=!free&&types.some((v,i)=>v!==l.types[i]);
 $('console').dataset.free=free?'yes':'no';
 $('gameTitle').textContent=free?'自己布置一条路':l.name;
 $('roundNum').textContent=tour?'教学练习　·　不计成绩':free?'自由修路 · 不限预算':'道路闯关　'+(round+1)+' / 3';
 $('switchMode').textContent=free?'去闯关':'自由修路';
 $('switchMode').hidden=!!tour||!editing;$('editor').hidden=!editing;$('testing').hidden=phase!=='test';$('result').hidden=phase!=='result';
 $('targetInfo').innerHTML=free?'改完立即生效。红色表示有车慢于 10 km/h。':'60 秒均速目标　<b>'+b.base.toFixed(1)+' → '+b.goal.toFixed(1)+'</b> km/h';
 $('budget').textContent=free?'':'剩余 '+leftBudget()+' / '+l.budget+' 点';$('budget').hidden=free;
 $('pickHint').textContent=near?'返回全景可换路段':'点击地图编号或路面';
 $('picked').innerHTML='<i>'+(chosen+1)+'</i>号路段 · '+names[s];
 $('detail').textContent=near?'返回全景':'放大看';
 $('verb').textContent=free?'选择路况，点击生效':'改造道路';
 $('tools').replaceChildren();$('undoRoad').disabled=!log().length;
 $('carsCtrl').hidden=!free;$('runTest').hidden=free;$('countRoad').value=freeN;$('countText').textContent=freeN+' 辆';
 $('resetMap').textContent=free?'清空路况':'重置本关';
 $('pauseRoad').hidden=$('rateRoad').hidden=!editing;
 $('pauseRoad').textContent=paused?'▶ 继续':'Ⅱ 暂停';$('rateRoad').textContent=rate+' 倍速';$('rateRoad').setAttribute('aria-label','当前 '+rate+' 倍速，点击切换速度');
 $('runTest').textContent=changed?'③　测试改造效果　→':'③　测试原路况（尚未改造）';$('runTest').classList.toggle('gold',changed);
 let hint='',warn=false;
 if(free){
  for(let [t,label] of Object.entries({clear:'畅通',rough:'坑洼',works:'施工',signal:'红灯 12 秒',smart:'红灯 4 秒'})){
   const el=button('',()=>changeSite(t),s===t?'selected':'');el.innerHTML=glyph(t)+label;el.setAttribute('aria-pressed',String(s===t));$('tools').append(el)
  }
  hint=({clear:'路面平整。选“施工”试试，看看后车会不会排队。',works:'围挡让车道变窄。选“畅通”可移除围挡。',rough:'车辆会提前减速。选“畅通”可修平路面。',signal:'每 22 秒有 12 秒红灯。试试改成 4 秒。',smart:'红灯缩短到 4 秒，亮灯时间也做了调整。'})[s]
 }else{
  let orig=l.types[chosen],r=repairs[orig],done=s!==orig;
  if(r){
   const action={rough:'修平坑洼',works:'撤掉施工围挡',signal:'把红灯从 12 秒缩到 4 秒'}[orig];
   const el=button('',()=>changeSite(done?orig:r[0]),'modify');
   el.innerHTML=glyph(done?'clear':orig)+'<span>'+(done?'撤销这段改造':action)+'</span><span class="price">'+(done?'退回 ':'花费 ')+r[1]+' 点</span>';
   hint=done?'这段已改好。可以再选一段，或直接测试。':({works:'这里的围挡让车道变窄，车辆经过时要减速。',rough:'车轮经过坑洼前要减速。修平后就能平稳通过。',signal:'缩短红灯并调整亮灯时间，观察车队能否更快通过。'})[orig];
   if(!done&&leftBudget()<r[1]){el.disabled=true;warn=true;hint='还差 '+(r[1]-leftBudget())+' 点。可撤销其他改造，或测试当前方案。'}
   $('tools').append(el)
  }else hint='这里已经畅通。请在地图上选择标有坑洼、施工或红绿灯的路段。'
 }
 $('roadHint').textContent=notice||hint;$('roadHint').className=notice?'done':warn?'warn':'';
 pins.forEach((p,i)=>{
  const t=types[i],done=!free&&t!==l.types[i],cost=!free&&!done&&repairs[t]?.[1],issue=!!repairs[t];
  p.innerHTML='<b>'+(i+1)+'</b>'+glyph(done?'clear':t)+(done?'已改好':names[t])+(cost?'<span class="cost">'+cost+' 点</span>':'');
  p.className='pin '+(done?'done':issue?'issue':'')+(chosen===i?' chosen':'');
  p.hidden=near||!editing;p.setAttribute('aria-pressed',String(i===chosen));p.setAttribute('aria-label',(i+1)+' 号路段，'+names[t]+(done?'，已改好':'')+(cost?'，改造需 '+cost+' 点':''))
 });
 $('mapInk').hidden=near||!editing;
 $('mapInk').style.display=near||!editing?'none':'block';
}
function results(b,v,points){
 const goal=b.goal,delta=v-b.base,max=Math.max(b.best,goal)*1.08;
 $('outcome').textContent=points?'★'.repeat(points)+'☆'.repeat(3-points)+'　达到目标':'还差 '+(goal-v).toFixed(2)+' 公里/小时';
 $('bars').style.setProperty('--goal',goal/max*100+'%');
 $('bars').innerHTML=[['改造前',b.base],['本次方案',v]].map(([name,value])=>'<div>'+name+'<b>'+value.toFixed(2)+' 公里/小时</b></div><i><u style="width:'+value/max*100+'%"></u></i>').join('');
 let diff=Math.abs(delta)<.005?'平均车速没有变化。':'平均车速'+(delta>0?'提高':'降低')+'了 '+Math.abs(delta).toFixed(2)+' 公里/小时。';
 $('explain').textContent='竖线是目标。'+diff+(points===3?'这是本关预算下最快的方案。':points?'可以继续挑战下一关。':levels[round].tip)
}
function positionMap(left,top,bottom){
 const project=(a,r)=>{let q=v3(r*Math.cos(a),.36,r*Math.sin(a)).project(camera);return [(1+q.x)*W/2,(1-q.y)*H/2]};
 let anchor;
 pins.forEach((pin,i)=>{
  let [x,y]=project(siteAngle(i),60);
  x=clamp(x,left+pin.offsetWidth/2+4,W-pin.offsetWidth/2-5);y=clamp(y,top+pin.offsetHeight/2+4,bottom-pin.offsetHeight/2-4);
  pin.style.left=x+'px';pin.style.top=y+'px';if(i===chosen)anchor=[x,y]
 });
 let a=siteAngle(chosen),d=[];
 for(let r of [40.7,51.1])for(let j=0;j<=24;j++)d.push(project(a+(r===40.7?1:-1)*(j/24-.5)*.56,r));
 const path='M'+d.join('L')+'Z';
 $('edge').setAttribute('d',path);$('arc').setAttribute('d',path);$('leader').setAttribute('d','M'+project(a,51.1)+'L'+anchor)
}

$('switchMode').onclick=()=>{loadLevel(!free);offerGuide()};
$('detail').onclick=()=>{near=!near;drawPanel();guideEvent(free?'inspect':'close')};
$('resetMap').onclick=()=>{remember();if(free){freeMap.fill('clear');types=freeMap;notice='路况已清空。车辆需要一点时间恢复速度。';drawPanel()}else{drafts[round]=null;loadLevel(false)}};
$('countRoad').oninput=e=>{notice='车辆数已改变，车队重新均匀排布。';freeN=Number(e.target.value);resetTown();drawPanel()};
$('pauseRoad').onclick=()=>{paused=!paused;notice='';drawPanel()};
$('rateRoad').onclick=()=>{rate=rate===4?1:rate*2;drawPanel()};
$('runTest').onclick=runTest;
$('instant').onclick=()=>{if(phase==='test'){while(town.t<1800)town.step();finishTest()}};
$('editAgain').onclick=()=>{phase='edit';paused=false;notice='';drawPanel()};
$('nextLevel').onclick=()=>{if(round===2)completeGame();else{round++;loadLevel(false)}};
$('arcade').onclick=()=>enterGame(false);
$('againGame').onclick=()=>{round=0;drafts.length=0;changes.slice(0,3).forEach(x=>x.length=0);loadLevel(false);show('game')};
$('sandbox').onclick=()=>enterGame(false,true);
function gameScene(dt){
 const small=matchMedia('(max-aspect-ratio: 11/10)').matches,night=!free&&round===2;
 if(night!==dusk){lights.toggle(night);dusk=night}
 if(phase==='test'||(phase==='edit'&&!paused)){
  fraction+=dt*30*(phase==='test'?5:rate);
  while(fraction>=1){town.step();fraction--;if(phase==='test'&&town.t>=1800){finishTest();break}}
 }
 const cars=town.cars(),time=town.t/30;
 const txt=(k,v)=>{if($(k).textContent!==v)$(k).textContent=v};
 txt('roadSpeed',((phase==='edit'?town.v.reduce((a,b)=>a+b,0)*3.6/town.n:town.mean())).toFixed(1));
 txt('roadSlow',cars.filter(c=>c.level===2).length+' / '+town.n);
 txt('speedLabel',phase==='edit'?'实时均速 km/h':'测试均速 km/h');
 if(phase==='test'){$('runBar').value=time;txt('timer','统一起点测速　'+Math.floor(time)+' / 60 秒')}
 const panel=$('console').getBoundingClientRect(),left=small?0:panel.right+10,top=small?$('live').getBoundingClientRect().bottom+3:Math.max(55,document.querySelector('nav').getBoundingClientRect().bottom+3),bottom=small?panel.top-3:$('live').getBoundingClientRect().top-5;
 const width=W-left,height=Math.max(100,bottom-top),dx=left/(2*W),dy=(top+height/2)/H-.5;
 let a=siteAngle(chosen),p=near?look(R*Math.cos(a),.5,R*Math.sin(a),Math.PI-a-.95,.59,Math.max(35,24*H/width,25*H/height),42,dx,dy):look(0,0,0,0,1.41,Math.max(182*H/height,193*H/width),42,dx,dy);
 let cp=Math.cos(p.pitch);camera.position.set(p.x+Math.sin(p.yaw)*cp*p.dist,p.y+Math.sin(p.pitch)*p.dist,p.z+Math.cos(p.yaw)*cp*p.dist);
 camera.fov=p.fov;camera.setViewOffset(W,H,-dx*W,-dy*H,W,H);camera.lookAt(p.x,p.y,p.z);camera.updateMatrixWorld();
 if(!near&&phase==='edit')positionMap(left,top,bottom);
 if(tour)guideLayout();props(types,time);island(world);sky(world,camera);lights.update(cars,world);road(cars,time,false);fleet.update(cars,time);renderer.render(scene,camera)
}

// Tapping the asphalt selects the closest of the six editable road sections.
view.addEventListener('click',e=>{
 if(id!=='game'||near||phase!=='edit')return;
 const ray=new T.Raycaster();ray.setFromCamera({x:e.clientX/W*2-1,y:1-e.clientY/H*2},camera);
 const p=ray.ray.intersectPlane(new T.Plane(v3(0,1,0),-.12),new T.Vector3());
 if(p&&Math.abs(Math.hypot(p.x,p.z)-R)<8)selectSite(mod(Math.round((Math.atan2(p.z,p.x)+Math.PI/2)*6/TAU),6))
});

