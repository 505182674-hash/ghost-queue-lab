// "Along the seawall" — original 16-bar score, 4/4 at 80 BPM.
// Run with Node. Pass an ffmpeg executable as argv[2] if needed.
// Every note and echo wraps around a circular buffer, including release tails.
const path=require('node:path'),{spawnSync}=require('node:child_process');
const ff=process.argv[2]||path.join(__dirname,'../codec/ffmpeg.exe');
const file=path.join(__dirname,'music.mp3');
const sr=44100,N=48*sr,beat=.75,pi=Math.PI,tau=2*pi;
const L=new Float32Array(N),R=new Float32Array(N);
let seed=79163;
const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const noise=()=>rnd()*2-1,hz=n=>440*2**((n-69)/12);
function note(b,sec,amp,pan,osc){
  let j=(Math.round(b*beat*sr)+N)%N;
  const l=amp*Math.cos((1+pan)*pi/4),r=amp*Math.sin((1+pan)*pi/4);
  for(let i=0,n=Math.floor(sec*sr);i<n;i++){
    const t=i/sr,s=osc(t)*Math.min(1,(n-i)/(sr*.018));
    L[j]+=s*l;R[j]+=s*r;if(++j===N)j=0;
  }
}
function key(b,n,g,pan,hold){
  const w=tau*hz(n),phase=rnd()*tau;
  note(b,hold+2.3,.26*g,pan,t=>{
    const a=w*t+.012*Math.sin(phase+tau*.72*t);
    const bell=.29*Math.exp(-t*4.8)*Math.sin(2.004*a)+.095*Math.exp(-t*8)*Math.sin(3.01*a);
    const body=.76*Math.sin(a+bell)+.24*Math.sin(a*.9983)+.09*Math.sin(2*a);
    const env=(1-Math.exp(-t*75))*Math.exp(-t*.74-Math.max(0,t-hold)*3.2);
    return env*(body+bell*.36)*(1+.065*Math.sin(tau*3.1*t+phase));
  });
}
function bass(b,n,g,hold){
  const w=tau*hz(n);
  note(b,hold+1,.55*g,0,t=>{
    const a=w*t+.07*(1-Math.exp(-65*t));
    return (1-Math.exp(-65*t))*Math.exp(-t*.87-Math.max(0,t-hold)*7.5)*
      (.84*Math.sin(a)+.21*Math.sin(2*a)+.07*Math.exp(-t*3)*Math.sin(3*a));
  });
}
function wood(b,n,g,pan){
  const w=tau*hz(n);
  note(b,2.3,.34*g,pan,t=>{
    const a=w*t,attack=1-Math.exp(-t*190);
    return attack*(Math.sin(a)*Math.exp(-3.6*t)+.11*Math.sin(a*3.987)*Math.exp(-18*t)
      +.055*Math.sin(2.01*a)*Math.exp(-7*t)+.032*Math.sin(6.83*a)*Math.exp(-39*t));
  });
}
function pillow(b,ns,g){
  ns.forEach((n,i)=>{
    const w=tau*hz(n),ph=rnd()*tau;
    note(b-.15,4.65,.054*g,[-.55,.32,.56,-.33][i],t=>{
      const a=w*t+.04*Math.sin(tau*.46*t+ph);
      const e=(1-Math.exp(-2*t))*Math.exp(-Math.max(0,t-2.26)*1.9);
      return e*(.55*Math.sin(a*.998)+.45*Math.sin(a*1.002+ph)+.06*Math.sin(a*2));
    });
  });
}
function kick(b,g){
  note(b,.45,.43*g,0,t=>(1-Math.exp(-460*t))*Math.exp(-11*t)*
    Math.sin(tau*(51*t+1.36*(1-Math.exp(-32*t)))));
}
function tap(b,g){
  let f=0;
  note(b,.19,.17*g,-.17,t=>{
    f+=.24*(noise()-f);
    return (1-Math.exp(-950*t))*(Math.exp(-47*t)*Math.sin(940*pi*t)
      +.43*Math.exp(-66*t)*Math.sin(1490*pi*t)+.41*Math.exp(-38*t)*f);
  });
}
function brush(b,g,pan,decay){
  let a=0,bp=0;
  note(b,.30,.135*g,pan,t=>{
    a+=.61*(noise()-a);bp+=.38*(a-bp);
    return (a-bp)*(1-Math.exp(-t*115))*Math.exp(-t*decay);
  });
}
// Root, soft keyboard voicing, bass pickup.
const chords=[
  [38,[54,57,61,64],45],[37,[52,57,59,64],40],
  [35,[50,54,57,61],42],[31,[50,54,57,59],38],
  [30,[50,57,62,64],37],[40,[55,59,62,66],35],
  [33,[55,59,62,66],40],[33,[52,57,61,66],37],
  [38,[54,57,61,64],45],[30,[52,57,61,64],37],
  [35,[50,54,57,62],42],[37,[52,57,59,64],40],
  [31,[50,54,57,59],38],[40,[55,59,62,66],35],
  [33,[55,59,62,64],40],[33,[52,57,61,64],45]
];
// Short calls are answered by rests, leaving room for the narrator.
const melody=[
  [[.54,69,1],[1.54,73,.73],[2.03,76,.87]],
  [[.04,71,.69],[2.55,69,.58]],
  [[.55,66,.88],[1.05,69,.66],[2.56,73,.76]],
  [[.04,71,.9],[1.56,69,.57]],
  [[1.05,66,.71],[2.55,64,.72]],
  [[.06,67,.9],[1.56,71,.66],[2.07,74,.78]],
  [[1.05,71,.76],[2.56,69,.59]],
  [[.05,64,.68],[3.57,66,.52]],
  [[.06,69,.94],[1.55,73,.7],[2.05,76,.9],[3.57,73,.5]],
  [[.58,69,.74],[2.03,68,.6]],
  [[.04,66,.91],[1.06,69,.56],[1.56,71,.65],[2.57,74,.74]],
  [[.06,73,.84],[2.58,69,.55]],
  [[.52,71,.83],[1.54,69,.63],[2.05,66,.77]],
  [[.05,67,.74],[2.55,64,.64]],
  [[.55,67,.76],[1.05,71,.65],[2.53,69,.88]],
  [[.55,64,.62],[2.06,61,.49]]
];
for(let bar=0;bar<16;bar++){
  const b=4*bar,[root,voicing,fifth]=chords[bar],energy=bar===15?.53:bar>=12?.86:bar>=4?1:.76;
  pillow(b,voicing,.91);
  voicing.forEach((n,i)=>key(b+.016*i,n,.92,[-.26,-.08,.15,.24][i],1.15));
  const offset=bar%4===3?2.04:2.55;
  if(bar!==15)voicing.slice(1).reverse().forEach((n,i)=>key(b+offset+i*.025,n,.56,.21-i*.12,.7));
  bass(b,root,1,1.22);
  if(bar!==15)bass(b+2.04,bar%3===0?fifth:root,.76,.80);
  if(bar%4===2)bass(b+3.54,fifth,.54,.24);
  for(const [o,n,g] of melody[bar])wood(b+o,n,g,.12+.16*Math.sin(bar*1.8));
  kick(b,energy);
  if(bar!==15)kick(b+(bar%4===1?2.56:2.04),.63*energy);
  tap(b+1.018,.78*energy);
  if(bar!==15)tap(b+3.018,.94*energy);
  for(let i=0;i<8;i++){
    if(bar===15&&i>=4)break;
    brush(b+i*.5+(i%2?.038:0)+rnd()*.012,(i%2?.91:.36)*energy*(.83+rnd()*.23),
      i%2?.30:-.24,i%2?21:33);
  }
}
// A few diffuse stereo reflections. Copy before adding to avoid feedback.
const dryL=L.slice(),dryR=R.slice();
for(const [seconds,gain] of [[.043,.10],[.079,.073],[.139,.050],[.237,.038],[.5625,.055],[.75,.038]]){
  const d=Math.round(seconds*sr);
  for(let i=0;i<N;i++){
    const j=(i+d)%N;L[j]+=dryR[i]*gain;R[j]+=dryL[i]*gain;
  }
}
// Filtered surf with independent left and right channels. Crossfade noise
// drawn after the loop end into its beginning to preserve wave continuity.
for(const channel of [L,R]){
  const overlap=sr,sea=new Float32Array(N+overlap);
  let a=0,b=0,c=0;
  for(let i=0;i<sea.length;i++){
    a+=.13*(noise()-a);b+=.11*(a-b);c+=.022*(b-c);sea[i]=b-c;
  }
  for(let i=0;i<N;i++){
    const x=tau*i/N,m=.53+.28*Math.sin(6*x)+.15*Math.sin(9*x+.63);
    const noise=i<overlap?sea[i]*Math.sin(i*pi/(2*overlap))+sea[N+i]*Math.cos(i*pi/(2*overlap)):sea[i];
    channel[i]+=.11*m*noise;
  }
}
const pcm=new Float32Array(N*2);
let square=0;
for(let i=0;i<N;i++)square+=L[i]*L[i]+R[i]*R[i];
const gain=.108/Math.sqrt(square/(N*2));
for(let i=0;i<N;i++){
  pcm[2*i]=.89*Math.tanh(L[i]*gain/.89);
  pcm[2*i+1]=.89*Math.tanh(R[i]*gain/.89);
}
function run(args,input){
  const cmd=spawnSync(ff,['-hide_banner','-loglevel','error',...args],{input,maxBuffer:32*1024*1024,windowsHide:true});
  if(cmd.error||cmd.status)throw cmd.error||Error(cmd.stderr.toString());
  return cmd.stdout;
}
run(['-y','-f','f32le','-ar',String(sr),'-ac','2','-i','pipe:0','-codec:a','libmp3lame',
  '-b:a','96k','-write_xing','1','-metadata','title=Along the seawall',file],Buffer.from(pcm.buffer));
const decoded=run(['-i',file,'-f','f32le','pipe:1']);
const audio=new Float32Array(decoded.buffer,decoded.byteOffset,decoded.length/4);
if(audio.length!==N*2)throw Error('Gapless MP3 sample count mismatch');
let sum=0,peak=0,delta=0;
for(let i=0;i<audio.length;i++){
  const v=audio[i];sum+=v*v;peak=Math.max(peak,Math.abs(v));
  if(i>1)delta+=(v-audio[i-2])**2;
}
const seam=Math.max(Math.abs(audio[0]-audio[audio.length-2]),Math.abs(audio[1]-audio[audio.length-1]));
const diffRMS=Math.sqrt(delta/audio.length),db=x=>20*Math.log10(x);
console.log({seconds:audio.length/(2*sr),rmsDB:db(Math.sqrt(sum/audio.length)),peakDB:db(peak),seam,diffRMS});
if(seam>diffRMS*5||peak>=1)throw Error('Check the loop boundary or peak level.');
