const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
let chromium;try{({chromium}=require('playwright'))}catch{({chromium}=require(require.resolve('playwright',{paths:[path.resolve(path.dirname(process.execPath),'..')]})))}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.EDGE_EXE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--mute-audio','--use-gl=angle','--use-angle=d3d11']});
 try{
 const p=await b.newPage({viewport:{width:1366,height:768}}),errors=[],net=[];
 p.on('pageerror',e=>errors.push(e.message.slice(0,200)));p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
 p.setDefaultTimeout(15000);
 const state=async expected=>assert.equal(await p.evaluate(()=>id),expected),click=async(sel='#choices button')=>p.locator(sel).first().click(),press=k=>p.keyboard.press(k);
 await p.goto(pathToFileURL(process.argv[2]||'story.html').href);await p.waitForSelector('#loading',{state:'hidden'});
 await state('home');await click('#start');await state('arrival');await click('#dialogueSize');assert(await p.evaluate(()=>$('play').classList.contains('largeDialogue')));
 await p.waitForFunction(()=>!music.paused&&(!BOOK.lines[0].audio||(!speech.paused&&speech.currentTime>.1)));
 await click('#mute');assert(await p.evaluate(()=>music.paused&&speech.paused));await click('#mute');await click('#repeat');
 await click();await state('island');await click();await state('find');await press('Space');await press('ArrowRight');await state('find');
 await click('#target');await state('pedal');await press('Space');await state('pedal');await click('#back');await state('find');await click('#target');
 await p.reload();await p.waitForSelector('#resume');await click('#resume');await state('pedal');assert(await p.evaluate(()=>$('play').classList.contains('largeDialogue')));await click('#dialogueSize');
 await click();await state('ripple');assert(await p.isDisabled('#choices button'));await press('ArrowRight');await state('ripple');
 await click();await state('amplify');await click();await state('jam');await click();await state('guess');
 console.log('Passed dialogue, sound, car selection, save/resume, brake and animation gates');
 await click();await state('hint');await click();await state('guess');await click('#choices button:last-child');await state('wave');
 await click();await state('stadium');await click();await state('thin');await press('ArrowRight');await state('thin');await click();await state('again');assert.equal(await p.evaluate(()=>sim.n),12);
 await click();await state('fade');await click();await state('compare');assert.match(await p.textContent('#board'),/8 辆.*0 辆/);
 await click();await state('real');assert(await p.evaluate(()=>dusk));await click();await state('question');await click();await state('clarify');await click();
 await click('#choices button:last-child');await state('answer');await click();await state('end');await click(); await state('game');await click('#coachSkip');
 await click('#runTest');await click('#instant');assert(await p.isHidden('#nextLevel'));await click('#editAgain');
 const pin=i=>p.locator('.pin').nth(i).click();
 await pin(0);await click('#tools button');await click('#undoRoad');assert.equal(await p.evaluate(()=>leftBudget()),2);await click('#tools button');await pin(2);assert(await p.isDisabled('#tools button'));await pin(0);await click('#tools button');
 for(const [i,plan] of [[0,[2]],[1,[1,5]],[2,[0,1,4]]]){
  for(let j of plan){await pin(j);await click('#tools button')}
  await click('#runTest');if(i!==1)await click('#instant');else await p.waitForSelector('#nextLevel',{timeout:35000});
  assert.match(await p.textContent('#outcome'),/★★★/);await click('#nextLevel')
 }
 await state('finish');assert.match(await p.textContent('#scoreText'),/9 \/ 9/);
 await click('#sandbox');await state('game');await click('#coachSkip');await pin(2);await click('#detail');await click('#tools button');assert(await p.evaluate(()=>near&&types[2]==='clear'));
 await click('#detail');await click('#resetMap');assert(await p.evaluate(()=>types.every(t=>t==='clear')));await click('#undoRoad');assert(await p.evaluate(()=>types[0]==='rough'));await click('#resetMap');
 await pin(3);await p.locator('#tools button').nth(3).click();assert(await p.evaluate(()=>types[3]==='signal'));
 await p.locator('#tools button').nth(4).click();await p.locator('#countRoad').fill('26');assert(await p.evaluate(()=>town.n===26&&types[3]==='smart'));
 await click('#pauseRoad');await click('#rateRoad');assert(await p.evaluate(()=>paused&&rate===4));await click('#home');await state('home');
 await p.setViewportSize({width:390,height:844});await click('#arcade');await click('#switchMode');await pin(1);await p.locator('#tools button').nth(1).click();assert(await p.evaluate(()=>types[1]==='rough'));
 await click('#home');console.log('PASS budget, undo, failure, all three 3-star solutions, timed run, sandbox, close view, signal timing, density and mobile road editing');

 assert(await p.isHidden('#resume'));await p.setViewportSize({width:390,height:844});await click('#start');await click();await click();await click('#target');await state('pedal');await click('#home');await click('#resume');await state('pedal');
 assert.deepEqual(errors,[]);assert.deepEqual(net,[]);console.log('PASS both hints, 12-car replay, counts, ending, restart, narrow layout, no network requests');
 }finally{await b.close()}
})().catch(e=>{console.error(String(e).slice(0,600));process.exitCode=1});

