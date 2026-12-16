// Surface displacement follows the actual sampled cross-section. The opaque
// bottom and rocks are rendered before water, so refraction reads scene depth,
// not a procedural interpretation of where dark blue "deep" might look good.
export const surfaceVertex=`#version 300 es
layout(location=0) in vec3 datum;
layout(location=1) in vec3 section;
layout(location=2) in float tangent;
uniform mat4 vp;
uniform float time,roomFlow;
out vec3 p,q;
out float dx;
void main(){
  p=datum;q=section;dx=tangent;
  float depth=section.x,speed=section.y;
  float t=time*.82,x=p.x,z=p.z;
  float scatter=roomFlow*(.91*sin(x*2.72+z*.87)+.43*sin(x*6.16-z*2.17+t*1.83));
  float wave=(1.-.61*roomFlow)*(.012*sin(x*2.6+z*2.12-t*3.6)+.009*sin(x*4.7-z*1.19-t*2.7)
           +.019*(1.-.46*roomFlow)*sin(x*.47+z*5.7+scatter-t*(.8+2.1*sqrt(speed)))*smoothstep(.24,2.2,speed));
  p.y+=wave*smoothstep(.001,.225,depth)*(1.-smoothstep(.78,1.,abs(section.z)));
  gl_Position=vp*vec4(p,1.);
}`;
const optical=`
float zView(float d, float n, float f){
  return 2.0*n*f/max(.0001,f+n-(2.0*d-1.0)*(f-n));
}
vec3 absorb(vec3 c,float d){
  vec3 T=exp(-vec3(.77,.32,.151)*d);
  return c*T+vec3(.046,.243,.221)*(1.-T);
}
`;
export const surfaceFragment=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
in vec3 p,q;
in float dx;
uniform vec3 eye,sun;
uniform mat4 vp;
uniform vec2 screen;
uniform float time,nearPlane,farPlane,wetEye,fallZ,fallGain,roomFlow;
uniform int mode;
uniform sampler2D opaqueColor,opaqueDepth;
uniform sampler3D grain;
out vec4 outColor;
`+optical+`
float depthAt(vec2 uv){return zView(texture(opaqueDepth,uv).r,nearPlane,farPlane);}
vec3 sky(vec3 d){
  float horizon=1.-smoothstep(.02,.43,abs(d.y));
  vec3 color=mix(vec3(.23,.40,.48),vec3(.49,.64,.683),horizon*.78);
  vec3 t=d/(.35+abs(d.y));
  float clouds=smoothstep(.41,.72,texture(grain,vec3(t.x*.44,t.z*.39,.2)).r);
  color=mix(color,vec3(.81,.817,.744),clouds*.72);
  return color+vec3(1.0,.69,.36)*pow(max(.0,dot(d,sun)),52.)*.49;
}
vec3 mirrorScene(vec3 origin,vec3 ray,vec3 fallback){
  if(ray.y<-.07)return fallback;
  // A short bounded screen-space ray into the same opaque scene; offscreen and
  // discontinuous rays intentionally return a sky estimate. Not raytracing.
  float t=.22;
  for(int i=0;i<7;i++){
    vec3 pp=origin+ray*t;
    vec4 clip=vp*vec4(pp,1.);
    if(clip.w<nearPlane)break;
    vec2 st=.5+.5*clip.xy/clip.w;
    if(any(lessThan(st,vec2(.02)))||any(greaterThan(st,vec2(.98))))break;
    float d=depthAt(st);
    float slack=.10+t*.48;
    if(d<clip.w&&d>clip.w-slack){
      float border=min(min(st.x,st.y),1.-max(st.x,st.y));
      return mix(fallback,texture(opaqueColor,st).rgb,smoothstep(.02,.099,border)*.91);
    }
    t=t*1.43+.17;
  }
  return fallback;
}
void main(){
  vec2 uv=gl_FragCoord.xy/screen;
  float rawScene=texelFetch(opaqueDepth,ivec2(gl_FragCoord.xy),0).r;
  float rawWater=gl_FragCoord.z;
  float surf=zView(rawWater,nearPlane,farPlane),obstacle=zView(rawScene,nearPlane,farPlane);
  if(rawScene+1.4e-6<rawWater)discard;
  float depth=q.x,speed=q.y,edge=abs(q.z),x=p.x,z=p.z;
  float mixEdge=smoothstep(.002,.034,depth);
  if(mixEdge<.002)discard;
  vec3 base=texture(opaqueColor,uv).rgb;
  if(mode==2){
    float h=clamp(depth/3.,0.,1.);
    vec3 c=h<.45?mix(vec3(.84,.83,.42),vec3(.20,.72,.62),h/.45):
      mix(vec3(.20,.72,.62),vec3(.076,.193,.35),(h-.45)/.55);
    outColor=vec4(mix(base,c,mixEdge*.94),1.);
    return;
  }
  vec3 v=normalize(eye-p),N=normalize(cross(dFdx(p),dFdy(p)));
  if(N.y<.0)N=-N;
  float t=time*.82,slip=sqrt(speed),left=x-dx*z*.095;
  float ripA=cos(2.04*x+7.93*z-t*(2.2+slip*.54)),ripB=cos(6.42*x-4.7*z+t*1.27),
        stria=cos(11.4*left+8.6*z-t*(4.+slip));
  vec3 component=texture(grain,vec3(left,z*.38-t*(.06+.10*slip),.27)).rgb-.5;
  float edgeV=smoothstep(.006,.16,depth);
  N=normalize(N+edgeV*vec3(.031*ripB+.092*component.x+.012*stria,0.,
      .027*ripA+.11*component.y+.015*stria+.019*ripB));
  bool below=dot(v,N)<0.&&wetEye>.015;
  vec3 n=below?-N:N, reflected=reflect(-v,n);
  float NoV=max(.0,dot(v,n));
  float depthFade=smoothstep(.004,.35,obstacle-surf);
  vec2 bend=(n.xz+vec2(.04*ripA,.022*ripB))*(.011+.026*(1.-NoV))*depthFade;
  float sc=.31+.69*smoothstep(.01,1.22,obstacle-surf);
  vec2 bent=clamp(uv+bend*sc,vec2(.001),vec2(.999));
  float D=depthAt(bent);
  if(D<surf||abs(D-obstacle)>.48+1.3*abs(obstacle-surf)){
    D=obstacle;bent=uv;
  }
  float thickness=clamp((D-surf)*length(eye-p)/max(.1,surf),0.,8.);
  vec3 behind=texture(opaqueColor,bent).rgb;
  if(below){
    // From the water side, limit transmission to Snell's window. Amount of
    // extinction is traveled depth, not an arbitrary discrete blue overlay.
    float tr=smoothstep(.634,.714,NoV);
    vec3 over=sky(normalize(-v+vec3(0.,.28,0.)));
    vec3 reflectBed=mix(behind,vec3(.081,.307,.269),.43);
    vec3 through=mix(reflectBed,mix(over,behind,.39),tr);
    outColor=vec4(mix(base,absorb(through,length(eye-p)*.42),mixEdge),1.);
    return;
  }
  float f=.026+.79*pow(1.-NoV,4.3);
  vec3 reflectedColor=mirrorScene(p+N*.035,reflected,sky(reflected));
  float sunlit=pow(max(.0,dot(reflect(-sun,N),v)),130.)*.62+
    pow(max(.0,dot(reflect(-sun,N),v)),21.)*.068;
  sunlit*=1.-roomFlow*.81*smoothstep(.20,1.72,speed)*(1.-.19*component.x);
  vec3 col=mix(absorb(behind,thickness),reflectedColor,f)+vec3(.94,.87,.67)*sunlit;
  // Short, separated traces. Form where flow is fast and the projected water
  // thickness is low near boulders or shallows; advect down the channel.
  vec3 grainF=texture(grain,vec3(x*.37,z*.33-t*(.088+.19*slip),.23)).rgb;
  float bands=sin((z-t*(.47+.21*slip))*32.+5.*grainF.r+x*(8.+2.2*dx)+roomFlow*(3.7*grainF.b+2.66*sin(x*2.37+z*1.43)));
  float foamC=(grainF.r*.63+grainF.b*.25+bands*.19);
  float pierce=(1.-smoothstep(.033,.32,thickness))*smoothstep(.015,.051,thickness);
  float margin=smoothstep(.73,.96,edge)*(1.-smoothstep(.983,1.,edge));
  float rapid=smoothstep(.43,2.64,speed);
  float rz=z-(fallZ+5.04);
  float curtain=fallGain*(1.-smoothstep(.09,.93,abs(rz+5.04)))*smoothstep(.23,.82,1.-N.y);
  float plume=fallGain*smoothstep(-4.99,-4.73,rz)*(1.-smoothstep(-4.67,-3.82,rz))*
    (1.-smoothstep(.29,.92,edge));
  vec3 jets=texture(grain,vec3(x*1.22+p.y*.077,z*.41-t*.36,.42)).rgb;
  float pearl=texture(grain,vec3(x*2.21-p.y*.17,p.y*.56+t*.95,z*.67)).b;
  float streak=smoothstep(.25,.78,jets.r*.72+pearl*.41);
  float broken=sin(x*78.+3.2*jets.r+p.y*1.8);
  float glint=smoothstep(.78,.99,pearl*.66+broken*.33);
  col=mix(col,mix(vec3(.245,.465,.429),vec3(.825,.927,.86),streak),
     clamp((curtain*.65+plume*.64)*(1.-.47*roomFlow),0.,.83));
  col+=vec3(.88,.94,.91)*(curtain*.13+plume*.27)*glint*(1.-.58*roomFlow);
  float foam=smoothstep(.57,.81,foamC+.065*rapid)*clamp(.74*rapid+.51*pierce+.29*margin,0.,1.);
  if(roomFlow>.5){
    // The room follows broken foam pockets on bedrock rather than the
    // coherent longitudinal stripe of the earlier waterfall study.
    float brokenFoam=smoothstep(.60,.82,.53*grainF.r+.47*grainF.b+.15*component.x);
    foam=brokenFoam*clamp(.55*rapid+.42*pierce+.23*margin,0.,1.);
  }
  col=mix(col,vec3(.81,.896,.814),foam*mixEdge);
  outColor=vec4(mix(base,col,mixEdge),1.);
}`;
export const resolvedFragment=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 uv;
uniform sampler2D opaqueColor,opaqueDepth;
uniform float nearPlane,farPlane,wetEye,viewScale,aspect;
out vec4 outColor;
`+optical+`
void main(){
  vec3 c=texture(opaqueColor,uv).rgb;
  if(wetEye>.001){
   vec2 xy=(uv*2.-1.)*vec2(aspect,1.)*viewScale;
   float depth=zView(texture(opaqueDepth,uv).r,nearPlane,farPlane)*sqrt(1.+dot(xy,xy));
   c=mix(c,absorb(c,clamp(depth*.41,0.,6.4)),wetEye);
  }
  outColor=vec4(c,1.);
}`;

