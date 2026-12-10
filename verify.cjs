'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'');
for(const f of ['sim','planner','props','scene','game','island','cars','road','effects','story','tutorial','three.min'])new vm.Script(read(f+'.js'),{filename:f+'.js'});
const all=['story','tutorial'].flatMap(f=>JSON.parse(read(f+'.json')).lines);
assert.equal(all.length,34);assert.equal(new Set(all.map(l=>l.id)).size,all.length);
assert(all.every(l=>l.text.trim()&&!l.audio));
const checks=`
for(const [n,expected] of [[12,0],[24,8]]){
 const t=new Traffic(n);t.brake();for(let i=0;i<1800;i++)t.step();
 assert.equal(t.v.filter(v=>v*3.6<10).length,expected);
}
assert.equal(levels.length,3);
for(const l of levels){
 const b=benchmarks(l);
 assert(b.base<b.goal&&b.goal<=b.best);
 assert.equal(measure(l.n,b.plan),b.best);
}
`;
vm.runInNewContext(read('sim.js')+'\n'+read('planner.js')+'\n'+checks,{assert});
console.log('Checked scripts, lesson text, braking comparison and all three level targets.');
