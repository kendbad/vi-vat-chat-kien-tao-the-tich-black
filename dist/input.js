import {unit,sub,add,mul,mad,cross,Y,clamp,sin,cos,len,mix,lerp} from './core.js';

export class Camera {
  constructor(canvas,move,look){
    this.fly=false;this.keys={};this.home([-1,-1,-1],[1,1,1]);this.sticks=[[0,0],[0,0]];
    window.addEventListener('keydown',e=>this.keys[e.code]=true);
    window.addEventListener('keyup',e=>this.keys[e.code]=false);
    window.addEventListener('blur',()=>{this.keys={};this.sticks=[[0,0],[0,0]]});
    const pointers=new Map();
    canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY])};
    canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=e=>pointers.delete(e.pointerId);
    canvas.onpointermove=e=>{
      const p=pointers.get(e.pointerId);
      if(!p)return;
      const q=[e.clientX,e.clientY],other=[...pointers.entries()].filter(([k])=>k!==e.pointerId)[0]?.[1],
        dx=q[0]-p[0],dy=q[1]-p[1];
      if(other&&!this.fly){
        const dist=r=>Math.hypot(r[0]-other[0],r[1]-other[1]);
        this.zoom(dist(p)/Math.max(1,dist(q)));this.pan(dx*.5,dy*.5);
      }else if(e.shiftKey&&!this.fly)this.pan(dx,dy);
      else{
        this.yaw-=dx*.005;
        this.pitch=clamp(this.pitch+dy*.005,-1.53,1.53);
      }
      pointers.set(e.pointerId,q)
    };
    canvas.onwheel=e=>{e.preventDefault();this.zoom(Math.exp(clamp(e.deltaY,-120,120)*.002))};
    canvas.ondblclick=e=>{if(!this.fly){this.pan(innerWidth*.5-e.clientX,innerHeight*.5-e.clientY);this.zoom(.52)}};
    [move,look].forEach((el,i)=>{
      let pid=null;
      const update=e=>{
        if(pid!==e.pointerId)return;
        const b=el.getBoundingClientRect(),h=b.width*.351,
          x=(e.clientX-b.left-b.width*.5)/h,y=(e.clientY-b.top-b.height*.5)/h,
          d=Math.max(1,Math.hypot(x,y));
        this.sticks[i]=[x/d,-y/d];el.firstElementChild.style.transform='translate('+(x/d*h)+'px,'+(y/d*h)+'px)'
      };
      el.onpointerdown=e=>{if(pid!==null)return;pid=e.pointerId;el.setPointerCapture(pid);update(e)};
      el.onpointermove=update;
      el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{
        if(pid!==e.pointerId)return;pid=null;this.sticks[i]=[0,0];el.firstElementChild.style.transform=''
      }
    })
  }
  get dir(){const c=cos(this.pitch);return [-sin(this.yaw)*c,-sin(this.pitch),-cos(this.yaw)*c]}
  get eye(){return this.fly?this.at:mad(this.at,this.dir,-this.dist)}
  pan(dx,dy){
    const right=unit(cross(this.dir,Y)),up=cross(right,this.dir),s=2*this.dist*Math.tan(this.fov*.5)/innerHeight;
    this.at=mad(mad(this.at,right,-dx*s),up,dy*s)
  }
  zoom(k){if(!this.fly)this.dist=clamp(this.dist*k,this.size*.006,this.size*11)}
  home(lo,hi,id=0){
    this.fly=false;this.at=lerp(lo,hi,.5);this.vel=[0,0,0];this.fov=.77;
    this.yaw=[.26,-.73,.41,.25,-.73,.47,.54][id]??0;
    this.pitch=[.128,.34,.54,.23,.33,.085,.47][id]??.23;
    const [w,h,d]=sub(hi,lo),aspect=innerWidth/innerHeight;
    this.size=Math.max(w,h,d);this.dist=.5/Math.tan(this.fov*.5)*Math.max((h+.31*d*sin(this.pitch))/.7,Math.max(w,d)/aspect/.874);
    this.at[1]-=.047*this.dist;
  }
  pose(eye,target){
    const d=sub(target,eye),r=Math.max(.002,len(d));
    this.fly=false;this.at=target;this.vel=[0,0,0];this.dist=r;
    this.pitch=-Math.asin(clamp(d[1]/r,-.9999,.9999));this.yaw=Math.atan2(-d[0],-d[2]);
  }
  switchFlight(){
    if(this.fly)this.at=mad(this.at,this.dir,this.dist);
    else this.at=this.eye;
    this.fly=!this.fly;this.vel=[0,0,0]
  }
  advance(dt){
    if(!this.fly)return;
    const [a,b]=this.sticks,K=this.keys,
      key=(p,n)=>Number(!!K['Key'+p])-Number(!!K['Key'+n]),
      norm=x=>Math.sign(x)*clamp((Math.abs(x)-.045)/.955)**1.82;
    this.yaw-=dt*1.84*b[0];this.pitch=clamp(this.pitch-b[1]*dt*1.63,-1.525,1.525);
    const forward=norm(a[1]+key('W','S')),side=norm(a[0]+key('D','A')),vertical=key('E','Q');
    const v=mad(mad(mul(this.dir,forward),unit(cross(this.dir,Y)),side),Y,vertical),
      target=mul(v,this.size*(K.ShiftLeft?1.9:.61)/Math.max(len(v),1));
    this.vel=lerp(this.vel,target,1-Math.exp(-dt*(len(target)<len(this.vel)?6.4:2.9)));
    this.at=mad(this.at,this.vel,dt)
  }
}
