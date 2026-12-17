import {VERTICES,PACK,bakeCrown} from './crown-surface.js';

const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec4 pose;
layout(location=1) in vec4 normalArch;
layout(location=2) in vec2 phases;
layout(location=3) in vec4 color;
layout(location=4) in vec4 intrinsic;
uniform mat4 vp;
uniform int mode;
uniform float time;
out vec3 world,skin;
out vec2 uv;
flat out vec4 fiber;
flat out vec4 pigment;
void main(){
  world=pose.xyz;
  if(mode==0){
    vec2 gust=sin(time*vec2(1.27,2.09)+phases*3.14159265);
    world+=vec3(.69,-.12,.28)*(pose.w*(gust.x+.44*gust.y));
  }
  skin=normalArch.xyz;
  uv=intrinsic.xy*vec2(.015625,1.);
  fiber=vec4(intrinsic.z,normalArch.w*2.0479375,intrinsic.w*.0025,0.);
  pigment=color*vec4(2.,1.,1.,1.);
  gl_Position=vp*vec4(world,1.);
}`;

const varying=`
in vec3 world,skin;
in vec2 uv;
flat in vec4 fiber,pigment;
out vec4 outColor;
// Growth moves the widest part of each wing independently. The warp
// tapers cubically at both ends so the attachment and point cannot drift.
float liveWidth(){
  float u=uv.x,t=u+u-1.,w=4.*u*(1.-u);
  float shoulder=(.53-pigment.a)*.38+(fiber.y-1.)*.11+.17*fiber.z*sign(uv.y);
  float v=t+clamp(shoulder,-.19,.19)*w*w*w;
  return 1.-v*v;
}
`;
const depthFragment=`#version 300 es
precision highp float;
${varying}
void main(){
  if(fiber.x<.5&&liveWidth()<abs(uv.y))discard;
  outColor=vec4(0.);
}`;
const fragment=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;
uniform mat4 light;
uniform vec3 eye,sun;
uniform int mode;
uniform sampler2DShadow shadows;
uniform highp sampler3D grain;
uniform float radius,cut;
${varying}
float shadowAt(vec3 p,vec3 n){
  vec3 q=(light*vec4(p,1.)).xyz*.5+.5;
  float c=abs(dot(n,sun));
  float slope=sqrt(max(0.,1.-c*c))/max(.18,c);
  float texel=1./float(textureSize(shadows,0).x);
  q.z-=.00021+texel*min(3.6,1.17*slope);
  vec2 d=vec2(.43*texel);
  return .25*(texture(shadows,q+vec3(d,0.))+texture(shadows,q-vec3(d,0.))+
    texture(shadows,q+vec3(d.x,-d.y,0.))+texture(shadows,q-vec3(d.x,-d.y,0.)));
}
vec3 palette(float t){
  return t<.5?mix(vec3(.07,.18,.34),vec3(.18,.72,.65),t*2.):
    mix(vec3(.18,.72,.65),vec3(1.,.7,.28),t*2.-1.);
}
void main(){
  float filterWidth=fwidth(uv.y)+fwidth(uv.x)*2.8;
  float u=uv.x,x=uv.y,y=abs(x),W=liveWidth();
  bool stem=fiber.x>.5;
  if(!stem&&y>W)discard;
  if(mode==3&&world.y>cut)discard;
  float edgeT=clamp(y/max(.01,W),0.,1.);
  float mid=1.-smoothstep(.006,.012+.044*(1.-u),y);
  vec3 normal=normalize(skin);
  vec3 dir=normalize(eye-world);
  float cosine=dot(normal,sun);
  float back=1.-smoothstep(-.45,.18,dot(normal,dir)),rim=pow(1.-min(1.,abs(dot(normal,dir))),3.);
  float shade=mode==3?1.:shadowAt(world,normal);
  if(mode!=0){
    float mass=mix(.58,.39,edgeT)+mid*.15;
    vec3 base=(mode==2||mode==3)?palette(clamp((mass-.12)*1.18,0.,1.)):vec3(.72,.725,.688);
    outColor=vec4(base*(.29+.34*(.69+.31*normal.y)+.53*max(0.,cosine)*shade+.15*rim),1.);
    if(mode==4)outColor.rgb*=.39;
    return;
  }
  // Stable stem pigment and intralaminar coordinates. Only secondary veins
  // and micrograin lose contrast when their own feature is subpixel.
  float localT=clamp(u,0.,1.);
  float phase=(5.41+1.25*pigment.w+fiber.z)*localT-(1.1-.37*localT)*y-.49*y*y
    +sign(x)*(.11+.059*pigment.w)+.084*sin(11.*localT+4.*pigment.w+1.1*x);
  float read=1.-smoothstep(.11,.61,filterWidth);
  float emergence=smoothstep(.003,.057,y)*(1.-smoothstep(.71,.982,edgeT))
    *smoothstep(.017,.15,localT)*(1.-smoothstep(.74,.96,localT));
  float vein=(1.-smoothstep(.006,.038+min(.05,filterWidth*.56),abs(fract(phase+.5)-.5)))*emergence;
  float child=phase-(.57+.27*pigment.w)*max(0.,y-.24)*(.89+.11*sin(17.*localT));
  float fork=emergence*(1.-smoothstep(.009,.079,filterWidth))*smoothstep(.205,.324,y)
    *(1.-smoothstep(.003,.020+filterWidth*.24,abs(fract(child+.5)-.5)));
  vec3 leaf=pigment.rgb*(.852+.117*localT+.066*y);
  vec3 site=vec3(fiber.y+2.91*localT,1.29*x+pigment.w,fiber.z);
  vec3 tissue=textureLod(grain,site,clamp(log2(1.+23.*filterWidth),0.,5.)).rgb-.5;
  leaf*=1.+read*(dot(tissue,vec3(.138,.084,.076))+.029*sin(phase*6.28+.09));
  leaf*=mix(vec3(1.),vec3(1.103,1.056,.924),smoothstep(.77,1.08,edgeT)*.82);
  leaf=mix(leaf,leaf*vec3(1.19,1.27,.98)+vec3(.057,.044,.012),.85*mid*(1.-.45*localT)+.33*read*vein+.187*fork);
  leaf*=1.+back*vec3(.035,.022,-.045);
  if(stem){
    float tip=smoothstep(-.79,.085,u);
    leaf=mix(mix(vec3(.50,.31,.108),leaf,.215),.77*leaf+vec3(.136,.104,.042),tip);
  }
  float bounce=max(0.,dot(normal,normalize(vec3(-.68,.75,-.84))));
  vec3 hemi=mix(vec3(.36,.29,.26),vec3(.72,.88,1.04),.5+.5*normal.y);
  vec3 env=hemi*mix(.51,.705,shade)+vec3(.060,.070,.10)+vec3(.074,.105,.061)*(1.-shade);
  vec3 lightColor=leaf*(env+vec3(1.02,.88,.64)*max(0.,cosine)*shade*.78+vec3(.29,.4,.46)*bounce*.6)
      +leaf*vec3(1.17,.91,.52)*max(0.,-cosine)*(.37+.12*(1.-shade))*(.29+.71*shade);
  lightColor+=leaf*(1.-shade)*(.073+.11*max(0.,dot(normal,normalize(vec3(.52,.79,-.51)))));
  if(stem)lightColor=mix(lightColor,leaf*.865,.42+.35*smoothstep(-.39,.12,u));
  float gloss=pow(max(0.,dot(normal,normalize(sun+dir))),31.)*shade;
  lightColor+=vec3(1.,.89,.66)*gloss*.029+rim*vec3(.77,.95,1.)*(.023+.049*bounce);
  float mist=clamp((length(world-eye)/radius-2.3)*.046,0.,.13);
  lightColor=mix(lightColor,vec3(.32,.43,.47),mist);
  outColor=vec4(lightColor*(1.09-.12*lightColor),1.);
}`;

export function crownRenderer(gl,shader,main){
  const tissue=shader(vertex,fragment),depth=shader(vertex,depthFragment);
  let gpu=null;
  function dispose(){
    if(!gpu)return;
    gl.bindVertexArray(main);
    gl.deleteBuffer(gpu.mesh);gl.deleteBuffer(gpu.indices);gl.deleteVertexArray(gpu.vao);gpu=null;
  }
  function upload(f){
    dispose();
    const data=f.crownMesh??bakeCrown(f.crown);
    const vao=gl.createVertexArray(),mesh=gl.createBuffer(),indices=gl.createBuffer();
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,mesh);
    gl.bufferData(gl.ARRAY_BUFFER,data.vertices,gl.STATIC_DRAW);
    function attribute(i,k,type,offset,normalized=false){
      gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,k,type,normalized,PACK,offset);
    }
    attribute(0,4,gl.FLOAT,0);
    attribute(1,4,gl.SHORT,16,true);
    attribute(2,2,gl.SHORT,24,true);
    attribute(3,4,gl.UNSIGNED_BYTE,28,true);
    attribute(4,4,gl.BYTE,32);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data.indices,gl.STATIC_DRAW);
    gl.bindVertexArray(main);
    gpu={vao,mesh,indices,count:data.count,n:data.indices.length,bytes:data.vertices.byteLength+data.indices.byteLength,base:f.indices.length/3};
  }
  function draw(m,shadow=false){
    if(!gpu)return;
    gl.bindVertexArray(gpu.vao);
    (shadow?depth:tissue)(m);
    gl.drawElements(gl.TRIANGLES,gpu.n,gl.UNSIGNED_INT,0);
    gl.bindVertexArray(main);
  }
  return {upload,draw,dispose,get ledger(){
    if(!gpu)return null;
    return {allLeaves:gpu.count,shape:'rib-fold-v2',leafVertices:gpu.count*VERTICES,
      baseTriangles:gpu.base,leafTriangles:gpu.n/3,submittedTriangles:gpu.base+gpu.n/3,
      addedBufferBytes:gpu.bytes,frameUploadBytes:0,shadow:'same folded morphology, rest pose'};
  }};
}
