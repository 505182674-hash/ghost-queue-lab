const lines=new Map(BOOK.lines.map(l=>[l.id,l]));
const next={arrival:'island',island:'find',find:'pedal',pedal:'ripple',ripple:'amplify',amplify:'jam',jam:'guess',hint:'guess',wave:'stadium',stadium:'thin',thin:'again',again:'fade',fade:'compare',compare:'real',real:'question',clarify:'question',answer:'end',end:'game'};
const options={guess:[['顺时针 ↻','hint'],['逆时针 ↺','wave']],question:[['路障刚被搬走','clarify'],['减速还在向后传','answer']]};
const waits={ripple:5.9,amplify:6.7,jam:6.7,guess:2,fade:9};
const tasks=new Set(['find','pedal','again','thin','guess','question']);
const key='ghost-queue.story.3',music=new Audio(BOOK.music),speech=new Audio();
music.loop=true;music.volume=.14;
let id='home',historyIds=[],muted=false,last=performance.now();
const largeKey='ghost-queue.dialogue.large',sizeButton=document.createElement('button');
const readingCue=$('words').querySelector('.speaker span');
sizeButton.id='dialogueSize';
$('repeat').after(sizeButton);
function setLargeText(large){
 $('play').classList.toggle('largeDialogue',large);
 sizeButton.setAttribute('aria-pressed',String(large));
 sizeButton.textContent=large?'标准字号':'放大文字';
 sizeButton.title=large?'恢复标准字号':'放大讲解文字';
}
let startLarge=false;
try{startLarge=localStorage.getItem(largeKey)==='yes'}catch{}
setLargeText(startLarge);
sizeButton.onclick=e=>{
 if(e.detail)sizeButton.blur();
 const large=!$('play').classList.contains('largeDialogue');
 setLargeText(large);
 try{localStorage.setItem(largeKey,large?'yes':'no')}catch{}
};
function safeRead(){try{let v=JSON.parse(localStorage.getItem(key));if(Array.isArray(v)&&v.length&&v.every(x=>lines.has(x)))historyIds=v}catch{}}
function save(){try{if(historyIds.length)localStorage.setItem(key,JSON.stringify(historyIds));else localStorage.removeItem(key)}catch{}}
function stopVoice(){speech.pause();if(window.speechSynthesis)speechSynthesis.cancel()}
function speak(){
 stopVoice();if((!tour&&!lines.has(id))||muted||document.hidden)return;
 let l=tour?guideLines.get(tour.step):lines.get(id);
 if(l.audio){speech.src=l.audio;speech.play().catch(()=>{})}
 else if(window.speechSynthesis){
  let v=speechSynthesis.getVoices().find(x=>x.localService&&/^zh[-_]CN/i.test(x.lang));
  if(v){let u=new SpeechSynthesisUtterance(l.spoken||l.text);u.voice=v;u.lang=v.lang;u.rate=1.05;speechSynthesis.speak(u)}
 }
}
function sound(){
 $('mute').innerHTML=icon(muted?'silent':'sound');$('mute').setAttribute('aria-pressed',String(muted));
 $('repeat').title=muted?'打开声音并重听这一句':'重听这一句';
 $('repeat').setAttribute('aria-label',$('repeat').title);
 if(muted||document.hidden||id==='home'){music.pause();stopVoice()}else music.play().catch(()=>{})
}
function ready(){return age>=(waits[id]||0)}
function buttons(){
 const box=$('choices');box.replaceChildren();
 const button=(label,to,cls='')=>{let b=document.createElement('button');b.className=cls;b.textContent=label;b.onclick=()=>advance(to);box.append(b);return b};
 box.classList.toggle('answers',!!options[id]);
 if(id==='find'){let s=document.createElement('span');s.className='task';s.textContent='↑  点击黄圈里的车';box.append(s);readingCue.textContent='轮到你了';return}
 if(options[id])for(let [label,to] of options[id])button(label,to);
 else {
  let brake=id==='pedal'||id==='again',b=button(lines.get(id).action,next[id],brake?'brake':'gold');
  if(brake)b.innerHTML=icon('brake')+b.textContent;
  else if(id==='thin')b.textContent='把车减到 12 辆';
  else b.textContent+='　→';
 }
 for(let b of box.children)b.dataset.label=b.innerHTML;
 updateControls()
}
function updateControls(){
 if(!lines.has(id)||id==='find')return;
 let hold=!ready(),seconds=Math.ceil((waits[id]||0)-age);
 const cue=hold?(options[id]?'先观察 '+seconds+' 秒':'观察车流'):options[id]?'请选择答案':tasks.has(id)?'轮到你了':'环岛观察员';
 if(readingCue.textContent!==cue)readingCue.textContent=cue;
 for(let b of $('choices').children){
  if(b.disabled!==hold)b.disabled=hold;
  let label=hold&&!options[id]?'还需 '+seconds+' 秒　·　'+lines.get(id).action:b.dataset.label;
  if(b.innerHTML!==label)b.innerHTML=label
 }
}
function show(to){
 if(tour&&to!=='game')exitGuide();$('coachHelp').hidden=to!=='game';const prev=id;id=to;age=0;
 if(!['guess','wave','hint','stadium'].includes(id)||prev==='jam')clock=0;
 const active=lines.has(id),home=id==='home';
 document.body.dataset.scene=active?'play':id;
 $('cover').hidden=!home;$('play').hidden=!active;$('finish').hidden=id!=='finish';
 $('chapter').hidden=!active;$('brand').hidden=active;$('home').hidden=!active&&id!=='game';$('game').hidden=id!=='game';
 $('resume').hidden=!historyIds.length;$('start').textContent=historyIds.length?'从头开始':'开始调查　 →';
 $('target').hidden=id!=='find';$('note').hidden=true;
 $('legend').hidden=!['wave','stadium'].includes(id);
 $('legend').innerHTML='<span class="mint">↻　车辆顺时针行驶</span><br><span class="red">↺　拥堵逆时针传播</span>';
 $('board').hidden=id!=='compare';
 if(id==='compare'){
  function slow(n){let s=new Traffic(n);s.brake();for(let i=0;i<1800;i++)s.step();return s.v.filter(x=>x*3.6<10).length}
  $('board').innerHTML='<strong>两次刹车之后　 /　 同一时刻</strong>第 30 秒，时速低于 10 公里的车有几辆？<div>环路上有 24 辆车<b class="red">'+slow(24)+' 辆</b></div><div>环路上有 12 辆车<b class="mint">'+slow(12)+' 辆</b></div><small>简化模型的演示结果</small>'
 }
 if(active){
  let l=lines.get(id);$('chapterText').textContent='第'+'一二三四'[l.act-1]+'幕　'+BOOK.acts[l.act-1];
  all('#steps i').forEach((e,i)=>e.classList.toggle('on',i<l.act));
  // Lay out the whole sentence once so the camera and controls stay still as the reader listens.
  $('line').textContent=l.text;
  $('line').classList.toggle('actionLine',tasks.has(id));
  $('line').title=tasks.has(id)?'请按画面提示操作':'点击这一句或按空格继续';
  $('back').disabled=historyIds.length<=1;
  buttons();
 }
 sound();speak();
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!(prev==='pedal'&&id==='ripple')&&!['wave','hint','stadium'].includes(id))
  view.animate([{opacity:.58},{opacity:1}],{duration:440});
 frameScene(id,0)
}
function begin(){historyIds=['arrival'];save();show('arrival')}
function advance(to){
 if(!lines.has(id)||!ready())return;
 if(to==='game'){enterGame(true);return}
 historyIds.push(to);save();show(to)
}
function previous(){if(historyIds.length>1){historyIds.pop();save();show(historyIds.at(-1))}}
function ordinary(){
 if(!lines.has(id))return;
 if(!tasks.has(id))advance(next[id])
}
$('line').onclick=ordinary;
$('target').onclick=()=>{if(id==='find')advance('pedal')};
$('start').onclick=begin;
$('resume').onclick=()=>{if(historyIds.length)show(historyIds.at(-1))};
$('home').onclick=$('return').onclick=()=>show('home');$('back').onclick=previous;
$('repeat').onclick=e=>{if(e.detail)$('repeat').blur();if(muted){muted=false;sound()}speak()};$('repeat').innerHTML=icon('reset')+'重听';
$('home').innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 11l10-8 10 8M5 9v12h5v-7h4v7h5V9"/></svg>';
$('mute').onclick=()=>{muted=!muted;sound();if(!muted)speak()};
$('full').innerHTML=icon('full');$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else document.documentElement.requestFullscreen().catch(()=>{})};
document.addEventListener('fullscreenchange',()=>$('full').innerHTML=icon(document.fullscreenElement?'exit':'full'));
document.addEventListener('visibilitychange',()=>{last=performance.now();sound();if(!document.hidden)speak()});
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
 if(e.code==='KeyM')$('mute').click();
 if(e.code==='KeyF')$('full').click();
 if(e.code==='ArrowLeft'&&lines.has(id))previous();
 if(e.code==='Escape'&&(lines.has(id)||id==='game')&&!document.fullscreenElement)show('home');
 if(['Enter','Space','ArrowRight'].includes(e.code)){
  if(e.target.tagName==='BUTTON'&&e.code!=='ArrowRight')return;
  e.preventDefault();if(id==='home')$('resume').hidden?begin():$('resume').click();else ordinary()
 }
});
function tick(now){
 const dt=clamp((now-last)/1000,0,.25);last=now;
 if(!document.hidden){
  if(['guess','hint','wave','stadium'].includes(id))clock+=dt*1.35;
  frameScene(id,dt);
  if(lines.has(id))updateControls();
  if(dt>0){perfTime+=dt;perfN++}
  if(perfTime>3){if(perfN/perfTime<23&&px>.75){px=Math.max(.7,px*.78);renderer.setPixelRatio(px)}perfTime=0;perfN=0}
 }
 requestAnimationFrame(tick)
}
if(window.speechSynthesis)speechSynthesis.getVoices();
safeRead();show('home');$('loading').hidden=true;requestAnimationFrame(tick);





