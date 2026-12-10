'use strict';
const TAU=Math.PI*2, R=288/TAU,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>(t=clamp(t))*t*(3-2*t),mod=(a,n)=>((a%n)+n)%n;
class Traffic{
 constructor(n){
  this.n=n;this.t=0;this.until=-1;this.init=this.target(288/n);
  this.x=Array.from({length:n},(_,i)=>i*288/n);this.v=Array(n).fill(this.init);this.a=Array(n).fill(0);this.next=Array(n).fill(0);this.history=[];this.last=-1;
 }
 target(gap){let b=Math.tanh(-1);return Math.max(0,15*(Math.tanh((gap-11.4)/5.4)-b)/(1-b))}
 brake(){this.until=this.t+96;this.last=this.t}
 step(){
  const {n,x,v,a,next}=this;
  if(this.last<0){for(let i=0;i<n;i++)x[i]=(288*i/n+this.init*(this.t+1)/60)%288}
  else{
   for(let i=0;i<n;i++){
    let j=(i+1)%n,gap=mod(x[j]-x[i],288),acc=clamp(.7*(this.target(gap)-v[i])+.18*(v[j]-v[i]),-4,2.5);
    if(!i&&this.t<this.until)acc=Math.min(acc,-2.2);
    next[i]=Math.max(0,Math.min(v[i]+acc/60,Math.sqrt(v[j]**2+8*Math.max(0,gap-5.9)),(gap-5.6)*60));
   }
   for(let i=0;i<n;i++){a[i]=(next[i]-v[i])*60;v[i]=next[i];x[i]=(x[i]+v[i]/60)%288}
  }
  this.t++;if(this.t%6===0){this.history.push([v[0]*3.6,v[n-1]*3.6,v[n-4]*3.6]);if(this.history.length>200)this.history.shift()}
 }
 cars(){return this.x.map((x,i)=>{let a=x/R-1.2;return {x:R*Math.cos(a),z:R*Math.sin(a),angle:a,yaw:-a,speed:this.v[i],braking:this.a[i]<-.32,level:this.v[i]*3.6<10?2:this.v[i]<this.init*.8?1:0}})}
}

