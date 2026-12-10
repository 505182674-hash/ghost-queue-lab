const fs=require('node:fs'),path=require('node:path');
const file=f=>path.join(__dirname,f),read=f=>fs.readFileSync(file(f),'utf8').replace(/^\uFEFF/,'');
const data=(f,m='audio/mpeg')=>'data:'+m+';base64,'+fs.readFileSync(file(f)).toString('base64');
const book=JSON.parse(read('story.json'));book.music=data('music.mp3');book.tutorial=JSON.parse(read('tutorial.json')).lines;
if(process.argv.includes('--recorded'))for(let l of [...book.lines,...book.tutorial])l.audio=data('voice/'+l.id+'.mp3');
const scripts=['sim.js','island.js','cars.js','road.js','effects.js','planner.js','props.js','scene.js','game.js','tutorial.js','story.js'].map(read).join('\n;\n');
let page=read('page.html').replace('/*CSS*/',()=>read('style.css')+'\n'+read('tutorial.css')).replace('GUIDE_IMAGE',()=>data('guide.png','image/png')).replace('/*THREE*/',()=>'/*\n'+read('THREE-LICENSE.txt')+'\n*/\n'+read('three.min.js')).replace('/*DATA*/',()=>'const BOOK='+JSON.stringify(book).replace(/</g,'\\u003c')+';').replace('/*CODE*/',()=>scripts);
fs.writeFileSync(process.argv[2]||'story.html',page);

