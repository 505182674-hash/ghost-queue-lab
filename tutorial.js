// A practice run temporarily uses its own cars, map, budget and undo log.
const lessons={
 challenge:['welcome','pick','close','repair','test','watch','result'],
 sandbox:['freeintro','freepick','build','inspect','remove','density','freedone']
};
const guideLines=new Map(BOOK.tutorial.map(l=>[l.id.slice(2),l]));
const visited=new Set();
let tour=null,scrollTarget=true;
function guideKey(){return 'ghost-queue.guide.1.'+(free?'sandbox':'challenge')}
function offerGuide(){
 const k=guideKey();if(visited.has(k))return;
 try{if(localStorage.getItem(k)==='seen')return}catch{}
 beginGuide()
}
function beginGuide(){
 if(id!=='game'||tour)return;
 const prior={round,free,freeMap,freeN,types,town,chosen,near,phase,fraction,paused,rate,notice,
  level:levels[0],base:bench[0],draft:drafts[0],undo:changes[free?3:0],scroll:$('console').scrollTop,
  outcome:$('outcome').textContent,explain:$('explain').textContent,bars:$('bars').innerHTML,goal:$('bars').style.getPropertyValue('--goal'),
  next:$('nextLevel').textContent,hideNext:$('nextLevel').hidden};
 tour={prior,list:free?lessons.sandbox:lessons.challenge,index:0,step:'',key:guideKey()};
 changes[free?3:0]=[];
 levels[0]={name:'修好一处坑洼',n:15,budget:1,types:['clear','rough','clear','clear','clear','clear'],tip:'试着修平二号路段。'};
 bench[0]=null;drafts[0]=null;freeMap=Array(6).fill('clear');freeN=18;round=0;
 loadLevel(free);chosen=0;drawPanel();$('console').scrollTop=0;
 $('coach').hidden=false;$('coachHelp').hidden=true;document.body.classList.add('coaching');
 guideStep(0)
}
function exitGuide(){
 if(!tour)return;
 visited.add(tour.key);try{localStorage.setItem(tour.key,'seen')}catch{}
 const p=tour.prior;tour=null;stopVoice();
 ({round,free,freeMap,freeN,types,town,chosen,near,phase,fraction,paused,rate,notice}=p);
 levels[0]=p.level;bench[0]=p.base;drafts[0]=p.draft;changes[free?3:0]=p.undo;
 $('outcome').textContent=p.outcome;$('explain').textContent=p.explain;$('bars').innerHTML=p.bars;$('bars').style.setProperty('--goal',p.goal);
 $('nextLevel').textContent=p.next;$('nextLevel').hidden=p.hideNext;
 $('coach').hidden=$('spot').hidden=$('veil').hidden=$('pointerTip').hidden=true;$('coachHelp').hidden=false;
 document.body.classList.remove('coaching','coachPicking');drawPanel();$('console').scrollTop=p.scroll;
 $('coachHelp').focus({preventScroll:true});frameScene(id,0)
}
function focusItem(){
 if(!tour)return null;
 switch(tour.step){
 case 'pick':case 'freepick':return pins[1];
 case 'close':case 'inspect':return $('detail');
 case 'repair':case 'remove':return $('tools').children[0];
 case 'build':return $('tools').children[2];
 case 'test':return $('runTest');
 case 'watch':return $('instant');
 case 'result':return $('bars');
 case 'density':return $('countRoad');
 default:return null
 }
}
function guideStep(i){
 if(!tour)return;
 if(i>=tour.list.length){exitGuide();return}
 tour.index=i;tour.step=tour.list[i];document.body.classList.toggle('coachPicking',['pick','freepick'].includes(tour.step));let l=guideLines.get(tour.step);
 let intro=i===0,done=i===tour.list.length-1,hasAction=!intro&&!done;
 $('coachCount').textContent='小岚　·　'+(free?'自由修路':'闯关练习')+'　'+(i+1)+' / '+tour.list.length;
 $('coachText').textContent=l.text;$('coachCue').textContent=l.action;
 $('coachCue').hidden=!hasAction;$('coachNext').hidden=hasAction;
 $('coachNext').textContent=done?(tour.prior.phase==='edit'?(free?'开始自由修路':'返回正式关卡'):'返回游戏'):l.action+'　→';
 $('coachSkip').hidden=done;$('coachSkip').textContent=intro?'跳过教学':'退出练习';
 $('coach').classList.toggle('welcome',intro);$('coach').classList.toggle('bigger',$('play').classList.contains('largeDialogue'));
 $('veil').hidden=!intro&&!!focusItem();$('spot').hidden=!focusItem();$('pointerTip').hidden=!hasAction;
 $('roundNum').textContent='教学练习　·　不计成绩';$('switchMode').hidden=true;
 $('nextLevel').hidden=true;
 scrollTarget=true;guideLayout();
 let target=hasAction?focusItem():$('coachNext');target?.focus({preventScroll:true});
 speak()
}
function guideEvent(event){if(tour&&tour.step===event)guideStep(tour.index+1)}
function guideLayout(){
 if(!tour)return;
 const box=$('coach'),target=focusItem(),small=W<=H*1.1,margin=12;
 const isPin=target===pins[1];
 box.style.width=Math.min(W-24,Math.max(330,Math.min(620,W*(small?.96:.44))))+'px';
 box.style.maxHeight=(H-30)+'px';
 let x,y;
 if(!target){x=(W-box.offsetWidth)/2;y=(H-box.offsetHeight)/2}
 else{
  const panel=$('console'),pr=panel.getBoundingClientRect();
  if(!isPin){
   const tr=target.getBoundingClientRect();
   if(scrollTarget||tr.top<pr.top+6||tr.bottom>pr.bottom-6)panel.scrollTop+=(tr.top+tr.bottom-pr.top-pr.bottom)/2;
  }
  scrollTarget=false;
  let r=target.getBoundingClientRect(),pad=6,spot=$('spot');
  Object.assign(spot.style,{left:r.left-pad+'px',top:r.top-pad+'px',width:r.width+2*pad+'px',height:r.height+2*pad+'px',borderRadius:isPin?'60px':'14px'});
  const pointer=$('pointerTip');
  const above=r.top>90;
  pointer.textContent=above?'▼':'▲';pointer.style.left=(r.left+r.right)/2+'px';pointer.style.top=(above?r.top-31:r.bottom+28)+'px';
  if(small){
   const aboveSpace=r.top-margin*2-20,belowSpace=H-r.bottom-margin*2-20;
   const useAbove=aboveSpace>belowSpace;
   box.style.maxHeight=Math.max(140,useAbove?aboveSpace:belowSpace)+'px';
   x=(W-box.offsetWidth)/2;y=useAbove?Math.min(78,Math.max(margin,r.top-box.offsetHeight-48)):H-box.offsetHeight-margin;
  }else if(isPin){
   box.style.width=Math.min(box.offsetWidth,Math.max(295,r.left-36))+'px';
   x=Math.min(pr.left,Math.max(margin,r.left-box.offsetWidth-26));y=H-box.offsetHeight-Math.max(18,H*.06)
  }else{
   box.style.width=Math.min(box.offsetWidth,W-pr.right-2*margin)+'px';
   x=pr.right+(W-pr.right-box.offsetWidth)/2;y=H-box.offsetHeight-Math.max(15,H*.045)
  }
 }
 box.style.left=Math.max(margin,x)+'px';box.style.top=Math.max(margin,y)+'px'
}
$('coachFace').src=$('guide').src;
$('coachHelp').onclick=beginGuide;$('coachSkip').onclick=exitGuide;
$('coachNext').onclick=()=>{if(tour)guideStep(tour.index+1)};
$('coachReplay').onclick=()=>{muted=false;sound();speak()};
$('countRoad').addEventListener('change',()=>{if(tour?.step==='density'&&freeN!==18)guideEvent('density')});
function allowedGuideTarget(el){
 const target=focusItem();
 return $('coach').contains(el)||target?.contains(el)||$('mute').contains(el)||$('full').contains(el)||$('home').contains(el)||(el===view&&target===pins[1])
}
for(let name of ['click','pointerdown','mousedown'])document.addEventListener(name,e=>{
 if(!tour||allowedGuideTarget(e.target))return;
 e.preventDefault();e.stopImmediatePropagation();
 if(name==='click'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)($('spot').hidden?$('coachNext'):$('spot')).animate([{scale:1},{scale:1.06},{scale:1}],{duration:280})
},true);
addEventListener('keydown',e=>{
 if(!tour)return;
 if(e.code==='Escape'&&!document.fullscreenElement){e.preventDefault();e.stopImmediatePropagation();exitGuide();return}
 if(e.key==='Tab'){
  const items=[focusItem(),$('coachNext'),$('coachReplay'),$('coachSkip'),$('mute'),$('full'),$('home')].filter(el=>el?.matches('input,button')&&el.getClientRects().length);
  const i=items.indexOf(document.activeElement);items[mod(i+(e.shiftKey?-1:1),items.length)].focus({preventScroll:true});e.preventDefault();e.stopImmediatePropagation()
 }else if(!allowedGuideTarget(e.target)&&!['KeyM','KeyF'].includes(e.code)&&!e.ctrlKey&&!e.metaKey)e.preventDefault()
},true);
addEventListener('resize',()=>{scrollTarget=true});

