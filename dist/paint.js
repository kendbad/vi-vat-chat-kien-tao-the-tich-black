// Filmic shading in a single WebGL2 pass. The neutral material mode bypasses
// texture, botanical colour, highlights, toning, atmosphere and wind.
export const vertex=`#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 color;
layout(location=3) in vec3 attrs;
uniform mat4 vp,light;
uniform float time;
uniform int mode;
out vec3 p,N,tint,state,lpos;
void main(){
  p=position;
  if(mode==0&&attrs.z>0.){
    float w=sin(time*1.27+p.y*.84+p.x*1.27+p.z*.73)+.44*sin(time*2.09+p.z*3.73+p.x*2.3);
    p+=vec3(.69,-.12,.28)*attrs.z*w;
  }
  N=normal;tint=color;state=attrs;lpos=(light*vec4(p,1.)).xyz*.5+.5;
  gl_Position=vp*vec4(p,1.);
}`;
export const fragment=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;
precision highp sampler3D;
in vec3 p,N,tint,state,lpos;
uniform vec3 eye,sun;
uniform float cut,radius,wetEye,stream,time;
uniform int mode;
uniform sampler3D grain;
uniform sampler2DShadow shadows;
out vec4 outColor;
float shadowAt(vec3 n){
  vec2 texel=1./vec2(textureSize(shadows,0));
  float b=.00019+.00053*(1.-max(0.,dot(n,sun)));
  vec3 q=vec3(lpos.xy,lpos.z-b);
  return .25*(texture(shadows,q+vec3(texel*vec2(.45,.42),0.))+
    texture(shadows,q+vec3(texel*vec2(-.47,.51),0.))+
    texture(shadows,q+vec3(texel*vec2(-.49,-.53),0.))+
    texture(shadows,q+vec3(texel*vec2(.46,-.57),0.)));
}
vec3 palette(float t){
  return t<.5?mix(vec3(.07,.18,.34),vec3(.18,.72,.65),t*2.):
    mix(vec3(.18,.72,.65),vec3(1.,.7,.28),t*2.-1.);
}
void main(){
  if(mode==3&&p.y>cut)discard;
  vec3 n=normalize(N),v=normalize(eye-p);
  int k=int(round(state.x));
  if(dot(n,v)<0.)n=-n;
  float NoV=clamp(dot(n,v),0.,1.),NoL=dot(n,sun),ao=.69+.31*n.y;
  float shadow=mode==3?1.:shadowAt(n);
  float key=max(.0,NoL)*shadow;
  float rim=pow(1.-NoV,3.);
  if(mode!=0){
    vec3 base=mode==2||mode==3?palette(clamp((state.y-.12)*1.18,0.,1.)):vec3(.72,.725,.688);
    outColor=vec4(base*(.29+.34*ao+.53*key+.15*rim),1.);
    if(mode==4)outColor.rgb*=.39;
    return;
  }
  vec3 c=tint;
  float trans=0.,smoothness=.14;
  if(k==1||k==3){
    vec3 q=p*(k==1?vec3(1.62,.27,1.62):vec3(.28,.73,.28));
    vec3 broad=texture(grain,q*.26).rgb;
    vec3 detail=texture(grain,q*1.97+broad*.14).rgb;
    vec3 speck=texture(grain,p*1.42).rgb;
    float mask=(broad.r-.5)*.83+(detail.g-.5)*.6+(speck.b-.5)*.5;
    if(k==1){
      float crack=abs(detail.r-.48);
      c*=.87+.23*smoothstep(.025,.1,crack)+mask;
      c=mix(c,vec3(.47,.55,.24),smoothstep(.55,.86,broad.g+detail.b*.19)*max(n.y+.12,0.));
      n=normalize(n+(detail-.5)*vec3(.82,.21,.82)+(speck-.5)*.3);
    }else{
      c*=1.+mask;
      float joint=smoothstep(.016,.065,abs(broad.r+detail.r*.15-.6));
      c*=.74+.26*joint;
      n=normalize(n+.43*(detail-.5)+.34*(speck-.5));
      float moss=smoothstep(.45,.72,broad.g+.35*speck.b-.16)*max(0.,n.y);
      c=mix(c,vec3(.35,.44,.17),moss*.82);
    }
  }else if(k==4){
    vec3 g=texture(grain,p*.48).rgb;
    float band=.5+.5*cos(p.y*18.+g.x*6.);
    c*=.83+.15*band+.25*g.z;
    c+=vec3(.15,.20,.18)*rim;
    smoothness=.94;trans=.18;
  }else{
    trans=k==6?.77:.4;
    smoothness=k==5?.51:.32;
    if(k==5||k==2){
      float fleck=texture(grain,p*.91).g;
      c*=.86+.26*fleck;
    }
  }
  float direct=max(0.,dot(n,sun))*shadow;
  float wrap=(.5+.5*max(0.,dot(n,sun)))*shadow;
  vec3 back=normalize(vec3(-.68,.75,-.84));
  float secondary=max(.0,dot(n,back));
  vec3 hemi=mix(vec3(.36,.29,.26),vec3(.72,.88,1.04),.5+.5*n.y);
  vec3 ambient=hemi*mix(.44,.7,shadow)+vec3(.06,.07,.1);
  vec3 diffuse=ambient+vec3(1.02,.88,.64)*direct*.78+vec3(.29,.4,.46)*secondary*.6;
  vec3 h=normalize(sun+v);
  float spec=pow(max(.0,dot(n,h)),mix(8.,100.,smoothness))*shadow;
  vec3 light=c*diffuse+
    c*trans*vec3(1.19,.92,.49)*(.13+shadow*.87)*max(0.,-NoL)
    +vec3(1.,.89,.66)*spec*smoothness*smoothness*.69
    +rim*(.024+.21*smoothness)*vec3(.77,.95,1.)*(.36+.64*secondary);
  if(k==4)light+=vec3(.28,.39,.39)*pow(secondary,4.)+.14*pow(1.-NoV,1.4);
  // Suggest converging light below the interface. The refraction/absorption
  // separately uses actual opaque depth, including every pebble.
  if(stream>.5&&p.y<.39&&(k==1||k==2||k==3)){
    vec3 aux=texture(grain,vec3(p.xz*.27,time*.026)).rgb;
    float fold=abs(sin(p.x*3.2+p.z*1.8+6.*aux.r+time*.3)*
      sin(p.z*4.1-p.x*1.4+aux.g*3.8-time*.42));
    float sunray=(1.-smoothstep(.026,.25,fold))*smoothstep(-3.2,.2,p.y);
    light+=vec3(.26,.43,.319)*sunray*(.19+wetEye*.68)*max(.0,n.y);
  }
  float mist=clamp((length(p-eye)/radius-2.3)*.046,0.,.13);
  light=mix(light,vec3(.32,.43,.47),mist);
  outColor=vec4(light*(1.09-.12*light),1.);
}`;
export const backdropVertex=`#version 300 es
out vec2 uv;
void main(){
  vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=q;gl_Position=vec4(2.*q-1.,1.,1.);
}`;
export const backdropFragment=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
in vec2 uv;
uniform sampler3D grain;
uniform float aspect,time;
out vec4 outColor;
void main(){
  vec2 p=(uv-.5)*vec2(aspect,1.);
  float m=texture(grain,vec3(p*.51,time*.001)).x;
  float halo=exp(-dot(p+vec2(.06,-.11),p+vec2(.06,-.11))*3.7);
  vec3 cold=mix(vec3(.036,.082,.099),vec3(.138,.249,.271),uv.y);
  vec3 color=mix(cold,vec3(.59,.66,.621),.63*halo);
  float soft=exp(-pow(abs((p.x-.24)*.58-p.y*.82),1.45)*5.);
  color+=vec3(.15,.13,.086)*soft*smoothstep(-.55,.57,uv.y-.41);
  color+=(m-.5)*.052;
  color*=.73+.27*smoothstep(.0,.39,uv.y);
  float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  outColor=vec4(color+dither*.008,1.);
}`;
export const lineVertex=`#version 300 es
layout(location=0) in vec4 datum;
uniform mat4 vp;
out float weight;
void main(){weight=datum.w;gl_Position=vp*vec4(datum.xyz,1.);}`;
export const lineFragment=`#version 300 es
precision highp float;
precision highp int;
in float weight;
out vec4 color;
void main(){color=vec4(mix(vec3(.39,.99,.87),vec3(1.,.65,.26),weight),.84);}`;
export const cutVertex=`#version 300 es
uniform mat4 vp;
uniform float cut,radius,wetEye,stream,time;
out vec3 p;
void main(){
  vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  p=vec3((q.x*2.-1.)*radius*2.,cut,(q.y*2.-1.)*radius*2.);
  gl_Position=vp*vec4(p,1.);
}`;
export const cutFragment=`#version 300 es
precision highp float;
precision highp int;
in vec3 p;
out vec4 color;
void main(){color=vec4(.99,.69,.28,1.);}`;

