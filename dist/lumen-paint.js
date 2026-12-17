import {CELLS,lumenFlow} from './lumen-flow.js';

// Blue hour: diffused skylight, no glow centred on the screen or the tree.
// The only light from the organism itself comes from the cambium shader.
export const twilight=`#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 uv;
uniform float aspect;
uniform sampler3D grain;
out vec4 outColor;
void main(){
  vec2 xy=(uv-.5)*vec2(aspect,1.);
  vec3 w=texture(grain,vec3(xy*.38,.129)).rgb;
  float air=exp(-pow(abs(uv.y-.506+.123*w.y+.206*xy.x)*2.6,2.));
  vec3 c=mix(vec3(.013,.028,.053),vec3(.13,.238,.297),air);
  c+=(w.r*.61+w.g*.28+w.b*.11-.5)*vec3(.079,.129,.152);
  c*=1.-.46*smoothstep(.23,1.,length(xy));
  float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  outColor=vec4(c+dither*.007,1.);
}`;

// Natural view only: relief and energy share a transported radial frame.
// Angular fields are periodic; grain is sampled with filtered 3D coordinates.
export function lumenFragment(original){
  const slot='  vec3 c=tint;';
  if(!original.includes(slot))throw Error('Không tìm được lớp vân gỗ.');
  return original.replace('uniform sampler3D grain;',`
uniform sampler3D grain;
uniform highp sampler2D sap;
uniform float runLength;
float packet(float station){
  return texture(sap,vec2((.5+${CELLS-1}.*clamp(station/runLength,0.,1.))/${CELLS}.,.5)).r;
}`).replace(slot,`
  if(k==3){
    vec3 stone=texture(grain,p*vec3(.36,.86,.37)).rgb;
    vec3 moss=texture(grain,p*2.13+.08*stone).rgb;
    vec3 lich=texture(grain,p*5.1+.21*moss).rgb;
    vec3 surface=normalize(n+.63*(moss-.5)+.43*(lich-.5));
    float green=smoothstep(.28,.76,stone.g+.31*moss.g-.12)*max(surface.y,0.);
    float root=max(0.,-state.z)*packet(2.1)*(.19+.81*max(n.y,0.));
    vec3 c=mix(tint*vec3(.86,.94,1.1),vec3(.223,.342,.237),green);
    c*=.19+.52*stone.x+.75*moss.y+.67*lich.z;
    c*=1.-.43*max(0.,-state.z);
    c+=vec3(.166,.151,.08)*smoothstep(.717,.894,lich.r+.146*stone.z)*green;
    vec3 light=vec3(.34,.52,.63)*(.41+.33*ao)+vec3(.75,.78,.67)*(.46*key+.091*rim);
    light+=root*vec3(2.52,1.76,.923);
    light+=.49*vec3(.448,.636,.65)*max(surface.y,0.);
    outColor=vec4(c*light+vec3(.088,.139,.137)*rim,1.);return;
  }

  if(k>=9){
    float r=max(.001,state.x-9.),leaf=tint.z;
    vec2 a=tint.xy;
    float t=-state.z;
    // Neighboring vessel walls diffuse a moving pulse over a few
    // sample cells of tissue; the conserved state never uses this blur.
    float local=max(0.,t+.21*(a.x+.43*a.y)*smoothstep(.08,.54,r));
    float sapLight=.4*packet(local)+.23*(packet(local+.25)+packet(local-.25))
                     +.07*(packet(local+.48)+packet(local-.48));
    float old=smoothstep(.032,.56,r),fiber=1.-smoothstep(.016,.174,r);
    // Rough cambium plates, split along the transported grain. In a
    // fork the two coordinates soften into the same world-space field.
    vec3 wash=texture(grain,p*vec3(.272,.162,.276)).rgb;
    vec3 speck=texture(grain,p*vec3(2.73,1.47,2.73)+.097*wash).rgb;
    vec3 along=vec3(a*1.03,t*.126)+.07*wash;
    vec3 flutes=texture(grain,along).rgb;
    vec3 fibers=texture(grain,along*4.1+.125*flutes+.026*speck).rgb;
    vec3 plates=texture(grain,p*vec3(.68,.154,.66)+wash*.087+.024*speck).rgb;
    float continuity=smoothstep(.41,.938,length(a));
    flutes=mix(.82*plates+.18*wash,flutes,continuity);
    fibers=mix(.72*speck+.28*plates,fibers,continuity);
    float plate=mix(plates.r,flutes.r,.59*continuity);
    float edge=plate-.462+.12*(wash.y-.5)+.14*(fibers.x-.5)+.106*(speck.x-.5);
    float fissure=abs(edge);
    float fw=min(.31,fwidth(edge));
    float crack=(1.-smoothstep(.004,.035+.68*fw,fissure))*(.039/(.039+.68*fw));
    float broad=smoothstep(.015,.19,fissure);
    float filament=abs(fibers.r-.46+.3*(flutes.x-.5));
    float width=min(.34,fwidth(filament));
    float vein=(1.-smoothstep(.002,.038+.716*width,filament))*(.04/(.04+.716*width));
    float mineral=smoothstep(.325,.79,wash.x*.44+flutes.b*.56+.125*(speck.z-.5));
    float vessel=smoothstep(.36,.67,plates.y*.74+flutes.y*.26+.12*(speck.z-.43));
    float relief=.26*plates.y+.18*flutes.y+.27*speck.g+.29*fibers.b;
    vec3 wood=mix(vec3(.123,.107,.096),vec3(.61,.518,.414),
          smoothstep(.118,.827,relief-.139*crack+.1*broad-.197*vein));
    wood*=.62+.35*fibers.y+.32*speck.b;
    vec3 rough=normalize(n+(.42*speck+.43*fibers+.15*plates-.5)*vec3(.91,.54,.91));
    float back=max(0.,dot(rough,normalize(vec3(-.52,.77,-.66))));
    float grazing=pow(clamp(1.-NoV,0.,1.),2.);
    float incident=max(0.,dot(rough,sun))*shadow;
    vec3 diffuse=vec3(.356,.488,.589)*(.496+ao*.55)+vec3(.97,.867,.683)*incident*.77+
                 vec3(.38,.51,.65)*back*.63;
    vec3 c=wood*diffuse+vec3(.127,.18,.204)*grazing*(.34+back*.56+key*.35);
    // Coarser, sinuous longitudinal conduits survive minification. A
    // periodic field in the transported frame has no seam at the back.
    vec2 a2=vec2(a.x*a.x-a.y*a.y,2.*a.x*a.y);
    vec2 a4=vec2(a2.x*a2.x-a2.y*a2.y,2.*a2.x*a2.y);
    float turn=.48*t+.71*flutes.g+1.94*wash.g+.79*plates.b+.085*speck.r;
    float river=dot(a4,vec2(cos(turn),sin(turn)))/max(.161,length(a4));
    float tw=min(.73,fwidth(river));
    float q=abs(river);
    float thread=(1.-smoothstep(.008,.084+.7*tw,q))*(.092/(.092+.7*tw));
    float glass=(1.-smoothstep(.026,.334+.56*tw,q))*(.36/(.36+.56*tw));
    float connected=continuity*(.58+.82*mineral+.33*vessel);
    float seam=crack*mineral*(1.31+2.57*vessel)+vein*.65*vessel;
    seam+=(thread*3.35+glass*.598)*connected*smoothstep(.022,.23,r);
    float moss=(1.-smoothstep(.35,2.4,p.y))*smoothstep(.431,.701,
      .38*wash.y+.41*plates.g+.2*speck.x+.103*(fibers.y-.5)+.18*rough.y);
    c=mix(c,vec3(.218,.331,.184)*diffuse*(.46+1.28*speck.g+.46*fibers.x),moss*.79);
    float flame=(1.-broad)*(.12+.33*mineral)+seam;
    float lightWood=.064+.126*mineral+.135*(1.-broad)+.195*grazing;
    float strength=lightWood*(.34+.523*vessel)+flame*.84+(1.-old)*.137+
          fiber*(.16+.53*flutes.g+.23*wash.b);
    strength*=1.-.764*moss;
    float lit=smoothstep(.001,.38,sapLight);
    float energy=strength*(sapLight*1.83+.398*lit);
    vec3 glow=mix(vec3(1.06,.653,.268),vec3(1.12,1.083,.903),
      smoothstep(.11,1.17,sapLight*.42+.26*energy+.34*mineral+.18*back));
    c=mix(c,glow,1.-exp(-energy));
    if(leaf>.001){
      // Open bract: wing and central spindle are physical folds. Coordinates
      // use the same across-blade axis as the stations, on BOTH sides.
      float spindle=clamp((.43-state.y)/.21,0.,1.);
      float side=abs(a.x);
      float umbra=smoothstep(.06,.82,side);
      vec3 cells=texture(grain,vec3(a.x*.823,spindle*2.38,a.y*.44)+.036*wash).rgb;
      float rib=1.-smoothstep(.006,.062+fwidth(side),side);
      float plane=spindle-.237*side+.088*side*side+.029*a.x;
      float valves=abs(sin(plane*32.+.76*cos(plane*13.)+1.72*speck.z+.242*cells.y));
      float lace=abs(cells.r-.51+.211*(cells.b-.47));
      float veins=(1.-smoothstep(.009,.052+fwidth(lace),lace))*(1.-smoothstep(.13,.41,fwidth(lace)));
      float filaments=1.-smoothstep(.04,.29+fwidth(valves),valves);
      float shade=smoothstep(.35,.98,leaf*.75+.28*wash.x+.21*spindle);
      vec3 bronze=mix(vec3(.245,.069,.025),vec3(.656,.365,.102),shade);
      bronze*=.758+.27*cells.b+.15*cells.x+.17*veins;
      vec3 foil=bronze*(diffuse+.158)+vec3(.32,.234,.132)*grazing;
      foil+=vec3(.209,.128,.05)*(rib+.44*filaments+.19*veins);
      float shell=.207+.392*umbra+.57*rib+.183*filaments+.26*rim+.063*veins+.083*(cells.g-.5);
      float inner=(1.-smoothstep(.01,.72,side))*smoothstep(.34,.57,spindle)*(1.-smoothstep(.63,.94,spindle));
      vec3 lumen=mix(vec3(1.,.56,.08),vec3(1.25,1.1,.71),clamp(inner*.96+rib*.56+grazing+.2*shade,0.,1.));
      float bright=min(1.,(lit*.28+sapLight*.79)*(shell+.605*inner));
      foil=mix(foil,lumen,bright)+vec3(.146,.12,.071)*lit;
      c=mix(c,foil,smoothstep(.014,.49,leaf));
    }
    float depth=smoothstep(.74,3.82,length(eye-p)/radius);
    c=mix(c,vec3(.21,.31,.35),depth*.146);
    outColor=vec4(c,1.);return;
  }
  vec3 c=tint;`);
}


// Local extinction in damp air, sampled only at physical bud and shoot
// endpoints. Sprites are depth-tested in the same projection as the wood,
// with no screen-centred halo, glow on the sky, or invented moving particles.
const hazeV=`#version 300 es
precision highp float;
layout(location=0) in vec4 site;
layout(location=1) in float spread;
uniform mat4 vp;
uniform float focal,runLength;
uniform highp sampler2D sap;
out vec2 amount;
void main(){
  vec4 clip=vp*vec4(site.xyz,1.);
  float q=texture(sap,vec2((.5+${CELLS-1}.*clamp(site.w/runLength,0.,1.))/${CELLS}.,.5)).r;
  float size=spread*focal/max(.12,clip.w);
  float atten=smoothstep(.42,1.61,clip.w);
  amount=vec2((spread>1.? .063:.091)*q*atten,spread>1.?1.:0.);
  gl_Position=clip;
  gl_PointSize=clamp(size,1.,174.);
}`;
const hazeF=`#version 300 es
precision highp float;
in vec2 amount;
out vec4 color;
void main(){
  vec2 r=2.*gl_PointCoord-1.;
  float v=dot(r,r);
  float weight=max(0.,1.-v);
  vec3 hue=mix(vec3(.976,.724,.427),vec3(.837,.844,.682),amount.y);
  color=vec4(hue,weight*weight*amount.x);
}`;
export function lumenRenderer(g,program,src){
  const living=src.vertex.replace('  p=position;', `
  p=position;
  if(attrs.x>=9.){
    float soft=1.-smoothstep(0.,.024,attrs.x-9.);
    float phase=time*1.13+p.z*.76+p.x*.65+p.y*1.13;
    float swish=sin(phase)+.28*sin(phase*1.56+.2*p.x);
    p+=vec3(.75,-.19,.48)*swish*soft*(.012+.011*color.z);
  }`);
  const sky=program(src.backdropVertex,twilight),paint=program(living,lumenFragment(src.fragment));
  const haze=program(hazeV,hazeF);
  let texture=null,flow=null,mist=null,buds=null,count=0;
  function bind(initial){
    g.activeTexture(g.TEXTURE2);
    g.bindTexture(g.TEXTURE_2D,texture);
    if(initial){
      g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,CELLS,1,0,g.RGBA,g.UNSIGNED_BYTE,flow.pack());
      for(const [p,v] of [[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_MIN_FILTER,g.LINEAR],
        [g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,p,v);
    }else g.texSubImage2D(g.TEXTURE_2D,0,0,0,CELLS,1,g.RGBA,g.UNSIGNED_BYTE,flow.pack());
  }
  function upload(desc){
    if(!texture)texture=g.createTexture();
    flow=lumenFlow(desc,desc.open!==false);bind(true);
    if(!mist){mist=g.createVertexArray();buds=g.createBuffer()}
    g.bindVertexArray(mist);g.bindBuffer(g.ARRAY_BUFFER,buds);
    g.bufferData(g.ARRAY_BUFFER,desc.scatter,g.STATIC_DRAW);
    count=desc.scatter.length/5;
    g.vertexAttribPointer(0,4,g.FLOAT,false,20,0);g.enableVertexAttribArray(0);
    g.vertexAttribPointer(1,1,g.FLOAT,false,20,16);g.enableVertexAttribArray(1);
    g.bindVertexArray(null);
  }
  function advance(time,open){
    if(flow.advance(time,open))bind(false);
  }
  function scatter(vp,focal){
    g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE);
    g.depthMask(false);g.bindVertexArray(mist);
    haze({vp,focal,sap:2,runLength:flow.extent});
    g.drawArrays(g.POINTS,0,count);
    g.bindVertexArray(null);g.depthMask(true);g.disable(g.BLEND);
    g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);
  }
  function dispose(){
    if(mist){g.deleteVertexArray(mist);g.deleteBuffer(buds);mist=buds=null}
    if(texture)g.deleteTexture(texture);flow=texture=null;
  }
  return {upload,advance,dispose,sky,scatter,natural:params=>paint({...params,sap:2,runLength:flow.extent}),get ledger(){return flow?.ledger()??null;}};
}
