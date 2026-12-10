const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
let chromium;try{({chromium}=require('playwright'))}catch{({chromium}=require(require.resolve('playwright',{paths:[path.resolve(path.dirname(process.execPath),'..')]})))}
const pageURL=pathToFileURL(process.argv[2]||'story.html').href;
const sizes=[[1440,900],[640,440],[390,844]];
async function check(b,width,height){
 const context=await b.newContext({viewport:{width,height},hasTouch:width<500}),p=await context.newPage();
 const errors=[],net=[];
 p.on('pageerror',e=>errors.push(e.message.slice(0,160)));
 p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
 p.setDefaultTimeout(8000);
 const visible=(s,on=true)=>p.locator(s).waitFor({state:on?'visible':'hidden'});
 const state=()=>p.evaluate(()=>({free,round,types:types.slice(),scores:scores.slice(),chosen,near,phase,n:town.n,paused,rate,undo:log().length,budget:free?null:leftBudget()}));
 const target=async(s,n=0)=>{
  const el=p.locator(s).nth(n);
  await el.waitFor({state:'visible'});
  // No forced clicks or automatic scrolling. A guided target should be reachable as shown.
  try{
   await p.waitForFunction(e=>{
    const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
    return !e.disabled&&x>=0&&x<innerWidth&&y>=0&&y<innerHeight&&e.contains(document.elementFromPoint(x,y))
   },await el.elementHandle(),{timeout:3000});
  }catch(err){
   const info=await el.evaluate(e=>{const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return {text:e.textContent.slice(0,80),rect:r.toJSON(),under:document.elementFromPoint(x,y)?.outerHTML?.slice(0,100)}});
   throw Error('Unreachable '+s+'['+n+'] '+JSON.stringify(info));
  }
  return el
 };
 const click=async(s,n=0)=>{const el=await target(s,n);if(width<500)await el.tap();else await el.click()};
 const pin=i=>click('.pin',i),tool=i=>click('#tools button',i);
 const open=async()=>{await p.goto(pageURL);await visible('#loading',false)};
 const challenge=async()=>{
  await click('#coachNext');await pin(1);await click('#detail');await tool(0);
  await click('#runTest');await click('#instant');await click('#coachNext');await visible('#coach',false)
 };
 const sandbox=async()=>{
  await click('#coachNext');await pin(1);await tool(2);await click('#detail');await tool(0);
  await (await target('#countRoad')).fill('24');await click('#coachNext');await visible('#coach',false)
 };
 try{
  await open();await click('#arcade');await visible('#coach');await click('#coachReplay');await challenge();
  const fresh=await state();assert.equal(fresh.free,false);assert.equal(fresh.phase,'edit');assert.deepEqual(fresh.scores,[0,0,0]);assert.equal(fresh.budget,2);assert.equal(fresh.undo,0);
  // Get a real score and leave a modified map behind, then interrupt a replay halfway.
  await pin(2);await tool(0);await click('#runTest');await click('#instant');await click('#editAgain');
  const played=await state();assert.equal(played.scores[0],3);
  await click('#coachHelp');await click('#coachNext');await pin(1);await click('#detail');await tool(0);await click('#coachSkip');
  await visible('#coach',false);assert.deepEqual(await state(),played);
  await click('#home');await click('#directFree');await visible('#coach');await click('#coachSkip');await visible('#coach',false);
  // Dismissals for both modes survive a reload. Free play still offers manual replay.
  await p.reload();await visible('#loading',false);await click('#arcade');await visible('#coach',false);await click('#home');await click('#directFree');await visible('#coach',false);
  await pin(3);await tool(3);await (await target('#countRoad')).fill('26');await click('#pauseRoad');
  const designed=await state();assert.equal(designed.n,26);assert.equal(designed.types[3],'signal');
  await click('#coachHelp');await sandbox();assert.deepEqual(await state(),designed);
  assert.deepEqual(errors,[]);assert.deepEqual(net,[]);
  console.log('PASS '+width+'x'+height+' guided challenge, skip/replay, free play, persistence, score and map restoration, offline');
 }catch(e){
  const detail=await p.evaluate(()=>({scene:document.body.dataset.scene,coach:document.querySelector('#coach')?.innerText.slice(0,220)})).catch(()=>({}));
  throw Error(width+'x'+height+' '+String(e).slice(0,480)+' '+JSON.stringify({detail,errors}))
 }finally{await context.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.EDGE_EXE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--mute-audio','--use-gl=angle','--use-angle=d3d11']});
 try{for(const [w,h] of sizes)await check(b,w,h)}finally{await b.close()}
})().catch(e=>{console.error(String(e).slice(0,1100));process.exitCode=1});
