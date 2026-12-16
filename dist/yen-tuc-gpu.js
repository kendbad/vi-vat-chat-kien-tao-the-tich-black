import {Y,cross,unit} from './core.js';
import {backdropVertex} from './paint.js';
import {YEN_CELLS,yenFlow} from './yen-tuc.js';

// Light penetrates a bounded field rather than lighting a card or a particle.
// Rock depth limits the camera ray; the same body can obscure or be obscured
// by the two shoulders depending on the eye position.
export const yenVolumeFragment=`#version 300 es
precision highp float;
precision highp int;
in vec2 uv;
out vec4 outColor;
uniform mediump sampler2D yenColor,yenFlux;
uniform highp sampler2D yenDepth;
uniform vec3 eye,dir,sun,east,up;
uniform vec2 screen,clipPlanes;
uniform float aperture,time;
uniform int mode;

float envelope(float n,float s){
  return (1.-smoothstep(.44,.98,n))*s;
}
vec4 section(vec3 p,float ds){
  float x=p.x,t=clamp((x+6.63)/13.47,0.,1.);
  float stateX=(.5+32.*t)/33.;
  vec4 state=texture(yenFlux,vec2(stateX,.25));
  float rotor=texture(yenFlux,vec2(stateX,.75)).r;
  float b=1.-smoothstep(4.92,6.84,x),a=smoothstep(-6.55,-5.05,x);
  float amount=state.r*a*b;
  if(amount+rotor<.004)return vec4(0.);
  float y=.85+2.60*state.g,z=-1.25+2.50*state.b,span=.31+1.57*state.a,
        lee=1.-smoothstep(.0,5.78,abs(x-3.15)),
        pulse=.036*sin(1.99*x-.92*time)+.021*sin(3.46*x-1.17*time);
  vec2 d=vec2((p.z-z-pulse)/span,(p.y-y+pulse*.56)/(.51+.35*span));
  float d0=dot(d,d),std=envelope(d0,1.),rim=(1.-smoothstep(.014,.16,abs(d0-.79)))*.29;
  // Fold the inner high-density seams through the curved cross section.
  // The lee lobe turns lower and sideways out of the same continuously fed
  // stream, with latitude varying across the rocky shoulder.
  float u=clamp((x-.54)/6.06,0.,1.),
        turn=3.77*u+1.54,outer=lee*smoothstep(.0,1.86,x),
        rb=.91+.37*sin(turn),
        qz=z+outer*(1.21+.62*cos(turn)),
        qy=y+outer*(.37+.89*sin(turn));
  vec2 q=vec2((p.z-qz)/(.43+.44*outer),(p.y-qy)/(.40+.48*outer));
  float rec=envelope(dot(q,q),outer);
  if(std+rec<.002)return vec4(0.);
  float widen=clamp((ds-.08)*.48,0.,.16),twist=(1.04+.11*sin(x*.59))*x-.96*time+1.17*outer,
        fold=d.y*cos(twist)+d.x*sin(twist),
        offset=q.y*cos(1.82*turn+.17*time)-q.x*sin(1.82*turn+.17*time),
        seam1=1.-smoothstep(.048,.22+widen,abs(fold-.23-.37*d.x*d.x)),
        seam2=1.-smoothstep(.039,.205+widen,abs(fold+.34+.20*d.x*d.x)),
        rolled=1.-smoothstep(.065,.268+widen,abs(offset+.22+.19*q.x*q.x));
  float knot=(.85+.15*sin(.72*x+.29))*seam1;
  float lace=knot*.69+seam2*.44+rim*.39,
        concentration=.87+.27*clamp(1.12/span-1.,0.,1.57);
  float core=amount*concentration*std*(.35+lace)+max(.57*rotor,.36*amount)*rec*(.48+rolled*.66);
  float yFactor=clamp(.48+.41*d.y+.25*rb*rec,.03,.95);
  float veins=clamp(lace*.92+rolled*rec*.49+rim,0.,1.);
  float clearness=clamp(t*.66+.28*yFactor,.0,1.);
  return vec4(core,yFactor,veins,clearness);
}
vec3 lightOf(vec4 substance,vec3 ray,vec3 p){
  float leaf=smoothstep(.24,.86,substance.y),pearl=smoothstep(.34,.83,substance.z),
    light=clamp(dot(sun,-ray)*.24+.66,.38,.92);
  vec3 cool=mix(vec3(.088,.315,.344),vec3(.263,.610,.603),substance.w),
       opal=mix(vec3(.286,.563,.622),vec3(.718,.884,.726),leaf),
       silver=mix(vec3(.483,.715,.713),vec3(.94,.911,.766),.70*pearl+.21*leaf);
  return mix(mix(cool,opal,.16+.32*leaf),silver,.16+.71*pearl)*(.84+.34*light);
}
void main(){
  vec3 scenery=texture(yenColor,uv).rgb;
  vec2 ndc=(uv-.5)*2.;float aspect=screen.x/screen.y;
  vec3 ray=normalize(dir+(ndc.x*aspect*east+ndc.y*up)*aperture);
  vec3 inv=1./mix(max(abs(ray),vec3(.00002)),-max(abs(ray),vec3(.00002)),lessThan(ray,vec3(0.)));
  vec3 aa=(vec3(-6.63,.60,-3.17)-eye)*inv,bb=(vec3(6.84,4.96,4.00)-eye)*inv;
  vec3 lo=min(aa,bb),hi=max(aa,bb);
  float z=texelFetch(yenDepth,ivec2(gl_FragCoord.xy),0).r,zn=clipPlanes.x,zf=clipPlanes.y,
    depthRay=zn/((1.-z)+z*(zn/zf))/max(.0001,dot(dir,ray));
  float l=max(max(lo.x,lo.y),max(0.,lo.z)),r=min(min(hi.x,hi.y),min(hi.z,depthRay-.009));
  if(r<=l){outColor=vec4(scenery,1.);return;}
  // Limit work according to actual intersection length. The path is entirely
  // determined in world units, no velocity is attached to pixels.
  int samples=int(clamp(ceil((r-l)*4.8),10.,36.));
  float ds=(r-l)/float(samples),tr=1.;
  vec3 accum=vec3(0.);
  for(int i=0;i<36;i++){
    if(i>=samples||tr<.028)break;
    vec3 p=eye+ray*(l+(float(i)+.5)*ds);
    vec4 d=section(p,ds);
    float den=d.x;
    if(den<.002)continue;
    vec3 color=lightOf(d,ray,p);
    if(mode==1)color=mix(vec3(.51,.53,.51),vec3(.84,.85,.81),clamp(d.y*.57+d.z*.26,0.,1.));
    if(mode==2)color=mix(vec3(.103,.293,.58),mix(vec3(.12,.81,.62),vec3(.98,.793,.353),smoothstep(.42,.90,den)),smoothstep(.036,.51,den));
    float opacity=1.-exp(-ds*4.28*den);
    accum+=color*tr*opacity;
    tr*=1.-opacity;
  }
  outColor=vec4(accum+scenery*tr,1.);
}`;

export function yenVolumeRenderer(g,program){
  const render=program(backdropVertex,yenVolumeFragment),
    fb=g.createFramebuffer(),color=g.createTexture(),depth=g.createTexture(),profile=g.createTexture();
  let w=0,h=0,flow=null;
  function bindProfile(init=false){
    g.activeTexture(g.TEXTURE4);g.bindTexture(g.TEXTURE_2D,profile);
    if(init){
      g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,YEN_CELLS,2,0,g.RGBA,g.UNSIGNED_BYTE,flow.pack());
      for(const [a,b] of [[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],
        [g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,a,b);
    }else g.texSubImage2D(g.TEXTURE_2D,0,0,0,YEN_CELLS,2,g.RGBA,g.UNSIGNED_BYTE,flow.pack());
  }
  function upload(data){
    flow=yenFlow(data);bindProfile(true);
  }
  function begin(width,height){
    g.bindFramebuffer(g.FRAMEBUFFER,fb);
    if(width===w&&height===h)return;
    w=width;h=height;
    const attach=(unit,tex,format,pixels,type,point,filter)=>{
      g.activeTexture(unit);g.bindTexture(g.TEXTURE_2D,tex);
      g.texImage2D(g.TEXTURE_2D,0,format,w,h,0,pixels,type,null);
      for(const [a,b] of [[g.TEXTURE_MIN_FILTER,filter],[g.TEXTURE_MAG_FILTER,filter],
        [g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,a,b);
      g.framebufferTexture2D(g.FRAMEBUFFER,point,g.TEXTURE_2D,tex,0);
    };
    attach(g.TEXTURE2,color,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,g.COLOR_ATTACHMENT0,g.LINEAR);
    attach(g.TEXTURE3,depth,g.DEPTH_COMPONENT24,g.DEPTH_COMPONENT,g.UNSIGNED_INT,g.DEPTH_ATTACHMENT,g.NEAREST);
    g.drawBuffers([g.COLOR_ATTACHMENT0]);g.readBuffer(g.COLOR_ATTACHMENT0);
    if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('Không tạo được lớp thể tích Yên Tức.');
  }
  function advance(time,open){
    if(flow?.advance(time,open))bindProfile();
  }
  function end({eye,dir,sun,time,fov,mode,nearPlane,farPlane}){
    const east=unit(cross(dir,Y)),up=cross(east,dir);
    g.bindFramebuffer(g.FRAMEBUFFER,null);
    g.disable(g.DEPTH_TEST);g.bindVertexArray(null);
    render({eye,dir,sun,east,up,time,mode,aperture:Math.tan(fov*.5),screen:[w,h],clipPlanes:[nearPlane,farPlane],
      yenColor:2,yenDepth:3,yenFlux:4});
    g.drawArrays(g.TRIANGLES,0,3);
  }
  function dispose(){
    g.deleteFramebuffer(fb);g.deleteTexture(color);g.deleteTexture(depth);g.deleteTexture(profile);
  }
  return {upload,advance,begin,end,dispose,get ledger(){return flow?.ledger()??null}};
}

// Shared paint remains unchanged; only this roofless slate specimen gets
// mineral-tinted dry scattering, not the generic grass-colour rock path.
export function yenSlateFragment(original){
 const mark='  vec3 c=tint;';
 if(!original.includes(mark))throw Error('Không tìm được vị trí vật liệu Yên Tức.');
 return original.replace(mark,`
  if(k==3){
    vec3 broad=texture(grain,p*vec3(.44,.81,.46)).rgb;
    vec3 grainFine=texture(grain,p*1.67).rgb;
    vec3 normal=normalize(n+(broad-.5)*.29+(grainFine-.5)*.20);
    float lit=max(dot(normal,sun),0.)*shadow,soft=max(dot(normal,normalize(vec3(-.50,.70,-.66))),0.);
    float strata=.55+.45*cos(p.y*15.+2.32*p.z+1.3*p.x+broad.y*2.88);
    vec3 basal=tint*(.87+.27*broad.x+.12*grainFine.y)*mix(.8,1.15,strata);
    basal=mix(basal,vec3(.29,.279,.248),.105*smoothstep(.50,.83,broad.x+grainFine.z*.22));
    vec3 ambient=mix(vec3(.46,.40,.38),vec3(.68,.79,.80),.5+.5*n.y);
    vec3 b=basal*(ambient*.80+vec3(.92,.83,.71)*lit*.76+vec3(.22,.29,.34)*soft*.34);
    outColor=vec4(b*(1.1-.08*b),1.);return;
  }
  vec3 c=tint;`);
}
