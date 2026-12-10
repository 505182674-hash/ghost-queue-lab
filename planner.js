const siteAngle=j=>-Math.PI/2+j*TAU/6;
const sites=Array.from({length:6},(_,j)=>mod((siteAngle(j)+1.2)*R,288));
const isRed=(kind,t,j)=>kind==='signal'?mod(t+j*7,22)<12:kind==='smart'?mod(t-j*3.6,22)<4:false;
const names={clear:'畅通',works:'施工',rough:'坑洼',signal:'红绿灯',smart:'短红灯'};
const repairs={works:['clear',2,'撤掉围挡'],rough:['clear',1,'修平路面'],signal:['smart',1,'缩短红灯']};
const levels=[
 {name:'先修哪一段？',n:15,budget:2,types:['rough','clear','works','clear','clear','rough'],tip:'点有路况的编号。撤围挡要 2 点，修一处坑洼要 1 点。'},
 {name:'路口排起长队',n:17,budget:2,types:['clear','signal','rough','clear','works','signal'],tip:'红灯能缩短到 4 秒。试试先处理让更多车停下来的路段。'},
 {name:'晚高峰调度',n:21,budget:4,types:['works','signal','rough','works','signal','rough'],tip:'预算不够全修。观察车队在哪里聚集，再组合几项改造。'}
];
class CityTraffic extends Traffic{
 constructor(n,types){super(n);this.types=types;this.distance=0;this.signals=new Array(6)}
 step(){
  const {n,x,v,a,next,types,signals}=this;
  for(let k=0;k<6;k++)signals[k]=isRed(types[k],this.t/30,k);
  for(let i=0;i<n;i++){
   let j=(i+1)%n,gap=mod(x[j]-x[i],288);
   let speed=clamp(v[i]+clamp(.7*(this.target(gap)-v[i])+.18*(v[j]-v[i]),-4,2.5)/30,0,15);
   speed=Math.min(speed,Math.sqrt(v[j]**2+8*Math.max(0,gap-5.9)),Math.max(0,(gap-5.6)*30));
   for(let k=0;k<6;k++){
    let type=types[k];if(type==='clear'||(!signals[k]&&type!=='works'&&type!=='rough'))continue;
    let d=mod(sites[k]-x[i]+144,288)-144;
    if(signals[k]){
     // A car already across the stopping point continues through the junction.
     if(d>=2.6&&d<42)speed=Math.min(speed,Math.sqrt(8*Math.max(0,d-2.65)),Math.max(0,d-2.65)*30)
    }else{
     let work=type==='works',half=work?8:4,cap=work?2.8:6.5;
     if(d>=-half&&d<half+38)speed=Math.min(speed,Math.sqrt(cap*cap+7*Math.max(0,d-half)))
    }
   }
   next[i]=speed
  }
  for(let i=0;i<n;i++){a[i]=(next[i]-v[i])*30;v[i]=next[i];x[i]=mod(x[i]+v[i]/30,288);this.distance+=v[i]/30}
  this.t++
 }
 mean(){return this.t?this.distance*108/(this.n*this.t):this.init*3.6}
}
function measure(n,types){let m=new CityTraffic(n,types);while(m.t<1800)m.step();return m.mean()}
function benchmarks(level){
 const base=measure(level.n,level.types);let best=base,plan=[];
 function visit(j,left,map){
  for(let k=j;k<6;k++){
   let r=repairs[map[k]];if(!r||r[1]>left)continue;
   let copy=map.slice();copy[k]=r[0];let value=measure(level.n,copy);
   if(value>best){best=value;plan=copy}
   visit(k+1,left-r[1],copy)
  }
 }
 visit(0,level.budget,level.types);return {base,best,plan,goal:Math.ceil((base+.48*(best-base))*10)/10}
}
