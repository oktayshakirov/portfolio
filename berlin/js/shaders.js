// All light in this city: sky, ambient, lamps, windows, haze. Shared by every material.
const U = { time: { value: 0 }, lightTex: { value: null }, groundTex: { value: null }, gRect: { value: null }, lRect: { value: null }, ev: { value: 1 }, skyTex: { value: null }, detTex: { value: null }, dRect: { value: new THREE.Vector4(1e7, 1e7, 1, 1) } }

const SKY_SIGNED = `vec3 skyCol(vec3 d){ float az=(atan(d.x,-d.z)-atan(SUN.x,-SUN.z))/6.2831853; return texture2D(skyTex,vec2(clamp(fract(az+.5),.004,.996),sqrt(asin(clamp(d.y,0.,1.))/1.5707963))).rgb; }` // left and right of the sun differ
const SKY_FROM_TABLE = `vec3 skyCol(vec3 d){ float az=acos(clamp(dot(normalize(d.xz+1e-5),normalize(SUN.xz)),-1.,1.))/3.14159265; return texture2D(skyTex,vec2(az,sqrt(asin(clamp(d.y,0.,1.))/1.5707963))).rgb; }`
const GLSL_COMMON = /* glsl */`
precision highp float;
uniform float time; uniform sampler2D lightTex; uniform vec4 lRect;
uniform float ev; uniform sampler2D skyTex;
#ifdef REAL
// the light of the real sun, js/day.js. lampP: lamps, windows, shops (more = fewer), brightness of what glows; dayP: headlights, haze, stars, height of the sun
precision highp sampler3D; uniform vec3 uSun,sunC,ambU,ambD,glowC,cloudS,cloudO; uniform vec4 discC,lampP,dayP; uniform sampler3D skyVol; uniform sampler2D shTex;
#define SUN uSun
#define SHEEN mix(.16,.60,lampP.x)
#else
const vec3 SUN = ${PLACE.light.sun};
#define SHEEN ${PLACE.light.sheen}
#endif
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p);}
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z);}
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5;} return s;}
#ifdef REAL
vec3 skyCol(vec3 d){ float az=acos(clamp(dot(normalize(d.xz+1e-5),normalize(SUN.xz)),-1.,1.))/3.14159265; return texture(skyVol,vec3(az,sqrt(asin(clamp(d.y,0.,1.))/1.5707963),dayP.w)).rgb; }
vec3 haze(vec3 c, vec3 wp){ vec3 v=wp-cameraPosition; float d=length(v); vec3 dir=v/d; float f=1.-exp(-pow(d*.00021,1.4)); f*=mix(1.,.65,smoothstep(20.,260.,wp.y));
  vec3 hs=skyCol(normalize(vec3(dir.x,.03+max(dir.y,0.),dir.z))); return mix(c*ev, hs*dayP.y, clamp(f,0.,.97)); }
float shd=1.; // how much of the sun arrives: the shade reaches up to the height in shTex
void shade(vec3 p, vec3 n, float bias){ vec2 u=(p.xz+n.xz*1.8-lRect.xy)/lRect.zw; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return; vec2 e=min(u,1.-u)*12.; shd=1.-(1.-smoothstep(-.55,.75,p.y+bias-texture2D(shTex,u).r))*min(1.,min(e.x,e.y)); }
vec3 amb(vec3 n, float o){ float w=max(0.,dot(n,normalize(vec3(SUN.x,.15,SUN.z)))); return (mix(ambD,ambU,.5+.5*n.y)+glowC*w*w)*o+sunC*max(dot(n,SUN),0.)*shd; }
#else
${PLACE.light.skyTable ? PLACE.light.skyTable.signed ? SKY_SIGNED : SKY_FROM_TABLE : PLACE.light.sky}vec3 haze(vec3 c, vec3 wp){ vec3 v=wp-cameraPosition; float d=length(v); vec3 dir=v/d; float f=1.-exp(-pow(d*.00023,1.4)); f*=mix(1.,.65,smoothstep(20.,260.,wp.y));
  vec3 hs=skyCol(normalize(vec3(dir.x,.03+max(dir.y,0.),dir.z))); return mix(c*ev${PLACE.light.lift ? '+' + PLACE.light.lift : ''}, ${PLACE.light.haze}, clamp(f,0.,.97)); }
${PLACE.light.ambient}
vec3 amb(vec3 n, float o){ return ambient(n)*o; }
#endif
vec4 lampAt(vec3 wp){ vec2 u=(wp.xz-lRect.xy)/lRect.zw; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) 
#ifdef REAL
 return vec4(.12*lampP.x,0.,0.,0.); vec4 t=texture2D(lightTex,u); return vec4(max(t.r,t.b)*lampP.x,t.g,0.,1.); }
#else
 return vec4(.12,0.,0.,0.); return texture2D(lightTex,u); }
#endif

const vec3 LAMP=vec3(1.75,1.0,.46);
`
const CITY_VS = /* glsl */`
attribute vec4 color; attribute vec4 fx;
varying vec3 vP,vN; varying vec4 vC; varying vec2 vUv; varying vec4 vF;
void main(){ mat4 m=modelMatrix;
#ifdef USE_INSTANCING
 m=m*instanceMatrix;
#endif
 vec4 w=m*vec4(position,1.); vP=w.xyz; vN=mat3(m)*normal; vC=color; vUv=uv; vF=fx;
#ifdef USE_INSTANCING_COLOR
 if(color.a<.002) vC.rgb*=instanceColor;
#endif
 gl_Position=projectionMatrix*viewMatrix*w; }`
// kinds: 0 matte 1 old facade 2 modern facade 3 glass 4 roof 5 metal 6 light 7 brick with arches 8 monument stone 9 copper 10 viaduct 11 rails
const CITY_FS = GLSL_COMMON + /* glsl */`
varying vec3 vP,vN; varying vec4 vC; varying vec2 vUv; varying vec4 vF;
float boxm(vec2 p, vec2 lo, vec2 hi, vec2 aa){ vec2 a=smoothstep(lo-aa,lo+aa,p)*(1.-smoothstep(hi-aa,hi+aa,p)); return a.x*a.y; }
void main(){
  int k=int(vC.a*255./10.+.5); vec3 V=normalize(cameraPosition-vP); vec3 N=normalize(vN); if(dot(N,V)<0.) N=-N;
  vec3 alb=vC.rgb*vC.rgb; float dist=length(cameraPosition-vP);
#ifdef REAL
  shade(vP,N,k==4?.9:.45); float LIT=lampP.x*(N.y>.7?.35:1.), EM=lampP.w;
  if(k==6){ gl_FragColor=vec4(haze(vF.y>.5?mix(vec3(.50,.47,.40)*amb(N,1.),alb*3.2,lampP.x):alb*vF.x*EM*(vF.x>2.?mix(.12,1.,dayP.x):1.),vP),1.); return; }
#else
  const float LIT=1., EM=1.;
#endif
  if(k==6){ gl_FragColor=vec4(haze(alb*vF.x,vP),1.); return; }
  vec3 em=vec3(0.); float gloss=0.; vec3 spec=vec3(0.); float near=exp(-dist*.006);
  float grain=N.y>.5?vn(vP.xz*.35):vn(vec2((vP.x+vP.z)*.22,vP.y*.13)); alb*=.94+.12*grain;
  if(near>.05) alb*=1.+near*.22*(vn(vec2(vP.x+vP.z,vP.y*1.3)*2.6)-.5);
  vec4 L=lampAt(vP);
  if(k==1||k==2||k==3||k==7||k==8){
    float fh=vF.x, cw=vF.y; vec2 cell=vec2(vUv.x,vUv.y/fh); vec2 id=floor(cell); vec2 f=fract(cell); vec2 aa=clamp(fwidth(cell)*.6,.004,.5);
    float fade=clamp(1.15-max(aa.x,aa.y)*2.6,0.,1.); float g=step(id.y,.5);
    float r=h21(id+vF.z*17.3), r2=h21(id*1.7+vF.z*5.1+3.), rf=h21(vec2(id.y,vF.z*3.));
    float top=step(vUv.y,vF.w-fh*.35); vec2 lo,hi; float win; float litP=.30;
    if(k==1){ lo=vec2(.29,.22); hi=vec2(.71,.80); if(g>.5){lo=vec2(.16,.08);hi=vec2(.84,.78);} }
    else if(k==2){ lo=vec2(.07,.30); hi=vec2(.93,.86); if(g>.5){lo=vec2(.04,.05);hi=vec2(.96,.85);} litP=.33; }
    else if(k==3){ lo=vec2(.03,.04); hi=vec2(.97,.95); litP=.32; }
    else if(k==7){ lo=vec2(.27,.16); hi=vec2(.73,.84); litP=.5; }
    else { lo=vec2(.33,.16); hi=vec2(.67,.80); litP=.36; }
    win=boxm(f,lo,hi,aa);
    if(k==7||(k==8&&g<.5&&mod(id.y,2.)<.5)||(k==1&&vF.z>.7&&g>.5)){ vec2 q=vec2((f.x-.5)*cw,(f.y-hi.y)*fh+(hi.x-.5)*cw); float R=(hi.x-.5)*cw; if(q.y>0.) win*=1.-smoothstep(R-aa.x*cw,R+aa.x*cw,length(q)); }
    win*=top;
    float avgw=(hi.x-lo.x)*(hi.y-lo.y)*top; win=mix(avgw,win,fade);
    // relief: surrounds, sills, cornices
    if(k==1||k==7||k==8){ float s=boxm(f,lo-vec2(.055,.05),hi+vec2(.055,.06),aa)-win; alb*=1.+.28*max(0.,s)*fade; float c=1.-smoothstep(.0,.05+aa.y,f.y); alb*=1.+(c*.35-.16*smoothstep(.05,.1,f.y)*(1.-smoothstep(.1,.2+aa.y,f.y)))*fade; if(g>.5) alb*=.88; }
    if(k==2){ alb*=1.-.22*fade*(1.-smoothstep(.0,.03+aa.x,min(f.x,1.-f.x))); }
    
#ifdef REAL
    float SHOPS=lampP.z; litP*=lampP.y;
#else
    const float SHOPS=${PLACE.light.shops}; litP*=${PLACE.light.windows};
#endif
    float lit=step(1.-litP*(.55+.9*rf),r); if(g>.5&&k!=8) lit=step(SHOPS,r);
    lit=mix(litP*.72,lit,clamp(fade*1.6,0.,1.));
    vec2 wq=(f-lo)/(hi-lo); // look into the room: ceiling light, back wall, curtains, frames
    vec3 T=mix(vec3(1.75,.80,.27),vec3(1.60,1.05,.55),r2); if(k!=1&&k!=7&&k!=8&&r2>.72) T=vec3(.95,1.02,1.0);
    if(g>.5&&k!=8) T*=1.35;
    float room=.50+.65*smoothstep(-.1,1.,wq.y)+.25*vn(vec2(f.x*7.,f.y*5.)+id*7.); float cur=(k==1)?smoothstep(.0,.05,abs(wq.x-.5)-.22-.2*r2):0.; room*=1.-.45*cur;
    float fr=1.; if(near>.02){ vec2 fa=aa/(hi-lo); float mu=(k==1||k==7||k==8)?min(abs(wq.x-.5),abs(wq.y-.68)*fh/cw*1.6):min(abs(fract(wq.x*2.)-.5),.5); fr=1.-.55*(1.-smoothstep(.012,.03+fa.x,mu))*fade*clamp(near*2.5,0.,1.); }
    vec3 Rf=reflect(-V,normalize(N+vec3(r-.5,0.,r2-.5)*.035)); float F=.06+.94*pow(1.-max(dot(N,V),0.),5.); if(k==3) F=.20+.80*F;
    vec3 glass=vec3(.012,.016,.024)+skyCol(vec3(Rf.x,abs(Rf.y),Rf.z))*F*1.05;
    vec3 w=mix(glass, T*room*fr*(.28+.62*r2*r2+.12*rf)*EM, lit*.9);
    vec3 base=alb*(amb(N,(1.-.45*L.g*exp(-vP.y*.09)))+LAMP*L.r*exp(-max(vP.y-2.,0.)*.13)*.85);
    if(k==8||k==7){ float up=exp(-max(vUv.y,0.)*.075)*.60+.14; base+=alb*vec3(1.55,.95,.50)*up*LIT*(k==8?.75:.62); }
    gl_FragColor=vec4(haze(mix(base,w,win),vP),1.); return;
  }
  if(k==4){ if(N.y<.93){ float t=vP.y*3.3; float a=clamp(fwidth(t),0.,1.); alb*=mix(.80+.3*smoothstep(0.,.35,fract(t)),.97,a); float dc=0.; } else { vec2 c=abs(fract(vP.xz*.11+vF.z)-.5); alb*=1.-.18*near*(1.-smoothstep(.0,.02,min(c.x,c.y))); } gloss=.05; }
  if(k==5){ gloss=.62; }
  if(k==9){ alb*=.75+.5*vn(vec2(vP.x*1.1+vP.z*.9,vP.y*.16)); gloss=.10; }
  if(k==10){ // brick arches of the Stadtbahn
    vec2 br=vec2(vUv.x*9.,vUv.y*4.); alb*=.92+.16*near*h21(floor(br+vec2(floor(br.y)*.5,0.)));
    float x=fract(vUv.x)-.5; float a=max(fwidth(vUv.x),.004); float R=.36; float inA=(1.-smoothstep(R-a,R+a,abs(x)))*(1.-smoothstep(4.3-a*8.,4.3+a*8.,vUv.y+(x*x)/(R*R)*1.9)); float s=h21(vec2(floor(vUv.x),vF.z));
    vec3 inside=s>.42?vec3(1.7,.88,.36)*EM*(.35+.4*vn(vUv*vec2(9.,1.5))):vec3(.03,.028,.03); if(vF.w>1.) { vec3 b=alb*(amb(N,1.)+LAMP*L.r*.8*exp(-vP.y*.1)); gl_FragColor=vec4(haze(mix(b,inside,inA),vP),1.); return; } }
  if(k==11){ float x=vUv.x; float a=fwidth(x); alb=vec3(.05,.045,.042)*(.7+.6*vn(vP.xz*3.)); float sl=step(.45,fract(vUv.y*1.6)); alb=mix(alb,vec3(.11,.10,.09),sl*(1.-smoothstep(1.2,1.3,abs(x)))*near); float rail=1.-smoothstep(.04,.07+a,abs(abs(x)-.72)); alb=mix(alb,vec3(.35),rail*clamp(.12/a,0.,1.)); }
  vec3 c=alb*(amb(N,(1.-.5*L.g*exp(-max(vP.y,0.)*.09)))+LAMP*L.r*exp(-max(vP.y-2.,0.)*.13)*(N.y>.5&&vP.y>7.?.0:.85));
  c+=alb*vec3(1.5,.92,.50)*vF.x*LIT;${PLACE.light.high ? ` c+=alb*${PLACE.light.high}*(.35+.65*smoothstep(-.4,1.,dot(N,normalize(SUN))))*smoothstep(28.,52.,vP.y)*(vP.y<75.?1.:0.);` : ''}
  if(gloss>0.){ vec3 R=reflect(-V,N); vec3 s=skyCol(vec3(R.x,abs(R.y),R.z)); if(R.y<0.) s=mix(s*.4,vec3(.16,.12,.10),clamp(-R.y*3.,0.,1.)); float F=pow(1.-max(dot(N,V),0.),5.); c=mix(c,s*(k==5?mix(vC.rgb*1.25,vec3(1.),F):vec3(1.)),clamp((gloss+(1.-gloss)*F*.6)*(k==5?1.:SHEEN),0.,1.)); }
#ifdef REAL
  if(k==5&&vF.x>.4&&vP.y>30.){ vec3 q=reflect(-V,N); c+=alb*sunC*shd*(.35+2.2*pow(max(dot(q,SUN),0.),10.))+alb*glowC*(.6+2.5*pow(max(dot(q,normalize(vec3(SUN.x,.12,SUN.z))),0.),6.))+alb*vec3(1.9,1.05,.42)*LIT*(.07+.62*pow(.5+.5*dot(N,vec3(-.63,-.45,.63)),2.2)+.20*pow(.5+.5*dot(N,vec3(.70,-.45,-.55)),3.)); }
#else
  if(k==5&&vF.x>.4&&vP.y>30.){ // gilding high up still has the sun: bright towards it, deep in the shade
    float g=dot(N,normalize(vec3(SUN.x,.10,SUN.z))), h=smoothstep(-.25,1.,g); vec3 q=reflect(-V,N); float gl=pow(max(dot(q,normalize(vec3(SUN.x,.16,SUN.z))),0.),9.); c=c*(.50+.75*h)+alb*vec3(1.85,.82,.30)*(h*h*1.5+gl*1.7); if(vP.y>56.) c*=max(1.,.30/ev); }
#endif
  gl_FragColor=vec4(haze(c,vP),1.);
}`
const GROUND_VS = `varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`
const GROUND_FS = GLSL_COMMON + /* glsl */`
varying vec3 vP; uniform sampler2D groundTex; uniform vec4 gRect; uniform sampler2D detTex; uniform vec4 dRect;
void main(){ vec2 u=(vP.xz-gRect.xy)/gRect.zw; vec3 a; float wet=.0; vec4 L=lampAt(vP); float dist=length(cameraPosition-vP); vec3 V=(cameraPosition-vP)/dist;
  if(u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.){ vec4 t=texture2D(groundTex,u); vec2 du=(vP.xz-dRect.xy)/dRect.zw; if(du.x>0.&&du.y>0.&&du.x<1.&&du.y<1.) t=texture2D(detTex,du); if(t.a<.5) discard; a=t.rgb/max(t.a,.5); a*=a; }
  else { a=${PLACE.light.farGround}; L=vec4(.10+.25*smoothstep(.55,.9,vn(vP.xz*.021)),.3,0.,0.); }
  float gr=smoothstep(.004,.03,a.g-a.r); float n=exp(-dist*.012);
  a*=.82+.36*vn(vP.xz*.16); a*=1.+n*(gr>.5?.9:.35)*(vn(vP.xz*vec2(7.,6.3))-.5);
  if(gr<.3&&n>.03){ vec2 c=abs(fract(vP.xz*mat2(.77,.63,-.63,.77)*.8)-.5); a*=1.-.16*n*smoothstep(.46,.49,max(c.x,c.y))*step(.03,a.r); }
#ifdef REAL
  shade(vP,vec3(0.),.25);
#endif
  vec3 c=a*(amb(vec3(0,1,0),(1.-.72*L.g))+LAMP*L.r*1.15);
  float F=pow(1.-max(V.y,0.),4.)*(1.-gr)*.34*SHEEN; vec3 R=reflect(-V,normalize(vec3((vn(vP.xz*1.7)-.5)*.10,1.,(vn(vP.zx*1.9)-.5)*.10))); c+=skyCol(R)*F*(1.-L.g*.8);
  gl_FragColor=vec4(haze(c,vP),1.); }`
const WATER = { name: 'Spree', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, time: { value: 0 }, lightTex: { value: null }, lRect: { value: null }, ev: { value: 1 }, skyTex: { value: null } },
  vertexShader: `uniform mat4 textureMatrix; varying vec4 vR; varying vec3 vP; void main(){ vR=textureMatrix*vec4(position,1.); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: GLSL_COMMON + /* glsl */`
uniform vec3 color; uniform sampler2D tDiffuse; varying vec4 vR; varying vec3 vP;
vec2 wv(vec2 p){ float e=.18; float a=vn(p),b=vn(p+vec2(e,0.)),c=vn(p+vec2(0.,e)); return vec2(b-a,c-a)/e; }
void main(){ vec3 v=cameraPosition-vP; float d=length(v); vec3 V=v/d; float t=time;
  vec2 n=wv(vP.xz*.42+vec2(t*.35,t*.22))*.5+wv(vP.xz*1.3+vec2(-t*.6,t*.5))*.32*exp(-d*.008)+wv(vP.xz*.09-vec2(t*.10,-t*.07))*.5;
  vec3 N=normalize(vec3(n.x*.055,1.,n.y*.055)); vec2 uv=vR.xy/vR.w; vec2 off=n*vec2(.008,.024)/(1.+d*.008);
  vec3 r=texture2D(tDiffuse,uv+off).rgb*.5+texture2D(tDiffuse,uv+off*1.9+vec2(0.,.004)).rgb*.3+texture2D(tDiffuse,uv+off*.4-vec2(0.,.004)).rgb*.2;
  float F=${PLACE.light.mirror || '.42+.58*pow(1.-max(dot(N,V),0.),2.6)'}; vec3 deep=vec3(.010,.020,.028);
#ifdef REAL
  shade(vP,vec3(0.),2.); deep=vec3(.050,.085,.080)*(ambU+sunC*.35*shd); vec3 c=mix(deep,r,.05+.95*pow(1.-max(dot(N,V),0.),2.6))*vec3(.93,.96,1.);
  { vec3 q=reflect(-V,normalize(vec3(n.x*.16,1.,n.y*.16))); float g=max(dot(q,SUN),0.); c+=sunC*shd*(pow(g,900.)*7.+pow(g,90.)*.16)*step(.001,SUN.y); } gl_FragColor=vec4(haze(c,vP),1.); }
#else
  vec3 c=mix(deep,r${PLACE.light.waterGain || ''},F)*vec3(.93,.96,1.); gl_FragColor=vec4(haze(c,vP),1.); }
#endif
` }
const SKY_FS = GLSL_COMMON + `
varying vec3 vP;
#ifdef REAL
vec3 skyExtra(vec3 c,vec3 d){ float e=degrees(asin(clamp(d.y,-1.,1.))); if(e<-.4) return c; vec2 sd=normalize(d.xz+1e-5), ss=normalize(SUN.xz); float s=.5+.5*dot(sd,ss), m=0., edge=smoothstep(-.12,.02,e);
  if(d.y>.01){ vec2 p=d.xz/(d.y+.16)*vec2(1.,2.4)*mat2(.93,.36,-.36,.93)+vec2(time*.003,2.); float q=fbm(p), q2=fbm(p*2.3+q*1.6+7.); m=smoothstep(.47,.92,q*.72+q2*.36)*smoothstep(.012,.15,d.y); float und=smoothstep(.45,.80,fbm(p+ss*.16)); vec3 k=mix(cloudO,cloudS,pow(s,3.)*exp(-max(d.y-.1,0.)*1.8)); c=mix(c,k*mix(1.12,.62,und),m*.60);
    if(dayP.z>0.){ vec2 g=d.xz/(d.y+.3)*160.; float st=h21(floor(g)); if(st>.9965){ vec2 f=fract(g)-.5; c+=vec3(.8,.9,1.)*smoothstep(.22,.0,length(f))*smoothstep(.10,.6,d.y)*(1.-m)*(.6+.4*sin(time*2.+st*9e4))*.42*dayP.z; } } }
  float r=length(d-SUN)*57.29578, up=smoothstep(-1.4,.6,degrees(asin(SUN.y))); // the glow, then the disc itself
  c+=(discC.rgb*(.034*exp(-r*r*.13)+mix(.016,.021,discC.w)*exp(-r*mix(.10,.26,discC.w))))*up*edge*(1.-.5*m); return mix(c,discC.rgb,(1.-smoothstep(.40,.56,r))*edge); }
#else
${PLACE.light.skyExtra || "vec3 skyExtra(vec3 c,vec3 d){return c;}"}
#endif
void main(){ vec3 d=normalize(vP-cameraPosition); vec3 c=skyCol(d); c=skyExtra(c,d);${PLACE.horizon ? ` { float b=degrees(atan(d.x,-d.z)), e=degrees(asin(clamp(d.y,-1.,1.))), hz=${PLACE.horizon}; if(e<hz+.05) c=mix(c,haze(vec3(.05),cameraPosition+d*9000.),smoothstep(hz+.03,hz-.03,e)); }` : ''}
#ifndef REAL
  if(d.y>.0&&${PLACE.light.nightClouds ? "true" : "false"}){ vec2 p=d.xz/(d.y+.16); float s=.5+.5*dot(normalize(d.xz),SUN.xz);
    float q=fbm(p*vec2(1.0,2.6)*mat2(.93,.36,-.36,.93)+vec2(time*.003,2.)); float m=smoothstep(.50,.80,q)*smoothstep(.015,.16,d.y);
    float und=smoothstep(.5,.78,fbm(p*vec2(1.0,2.6)*mat2(.93,.36,-.36,.93)+vec2(time*.003,2.)+SUN.xz*.16));
    vec3 lit=mix(vec3(.13,.13,.22),vec3(1.25,.42,.24),pow(s,2.)*exp(-d.y*1.5)); vec3 dark=mix(vec3(.05,.07,.14),vec3(.30,.17,.24),pow(s,2.)); c=mix(c,mix(lit,dark,und*.8),m*.72);
    vec2 g=d.xz/(d.y+.3)*160.; float st=h21(floor(g)); if(st>.9972){ vec2 f=fract(g)-.5; c+=vec3(.8,.9,1.)*smoothstep(.22,.0,length(f))*smoothstep(.35,.85,d.y)*(1.-m)*(1.-s*.7)*(.5+.5*sin(time*2.+st*9e4))*.55; } }
#endif
  c+=(h21(gl_FragCoord.xy)-.5)*.006; gl_FragColor=vec4(c,1.); }`
const GLOW_VS = `attribute vec4 color; attribute float size; varying vec4 vC; varying vec3 vP; uniform float px; uniform float time;
#ifdef REAL
uniform vec4 lampP;
#endif
void main(){ vP=position; vec4 v=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; float b=color.a>.5?1.:(.35+.65*smoothstep(-.2,.5,sin(time*2.4))); vC=vec4(color.rgb*b,1.);
#ifdef REAL
 { float w=fract(sin(dot(floor(position.xz),vec2(12.9898,78.233)))*43758.5453)*.65; vC.rgb*=color.a>.5?smoothstep(w,w+.35,lampP.x):mix(.10,1.,lampP.x); if(vC.r<.002){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.; return; } } // each lamp comes on at its own moment
#endif
 float s=size*px/max(-v.z,.1); vC.rgb*=min(1.,s*s/6.+.12); gl_PointSize=clamp(s,2.,160.); }`
const GLOW_FS = GLSL_COMMON + `varying vec4 vC; varying vec3 vP; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=exp(-r*r*22.)*2.2+exp(-r*r*3.5)*.13*(1.-r); if(r>1.) discard; float f=exp(-length(cameraPosition-vP)*.0004); gl_FragColor=vec4(vC.rgb*max(a,0.)*f,1.); }`
