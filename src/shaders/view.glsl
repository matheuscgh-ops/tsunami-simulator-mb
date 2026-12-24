precision highp float; uniform sampler2D NZ; uniform sampler2D P; uniform vec2 R; uniform float t,dpr,eye,xp,tA,tB,tH,yaw,pit,dir;
uniform vec3 S,sunC,zen,hor,amb; uniform vec4 br; uniform vec3 bz; uniform float cover,rain,night,flash,dk,Dp,deckEnd,spd,tg,sA,sB,expo,crest,vtop; uniform vec3 ch; uniform vec2 rn; uniform vec4 cl; uniform float gs,rl,lamp,roff,hdg; uniform vec4 T[24]; uniform int nT; out vec4 o;
const float N=160.,D0=.6,LG=12.7; float F;
// ---- bends of the road. bg: how far sideways the road stands at 17 depths, as a tangent; bf.z: how much you lean, bf.w: 1 when the near things lean too.
// The ray itself is bent: aim(D) turns it to what it meets at depth D. u, v: sideways and up for each metre ahead, seen from you; near D the ray runs along uo+us*D
uniform int bn; uniform float bg[17]; uniform vec4 bf; float u,v,uo,us,au,sx0,sy0,yC,yS;
void ray(float g,float r){float c=cos(r),n=sin(r),a=sx0*c-sy0*n-g,b=sx0*n+sy0*c+pit,cx=max(yC-a*yS,.05);u=(yS+a*yC)/cx;v=b/cx;au=max(abs(u),1e-4);}
void aim(float D){if(bn==0)return;float k=16.*D/(D+400.);int i=int(min(k,15.));float dg=bg[i+1]-bg[i];ray(bg[i]+dg*(k-float(i)),bf.z*mix(smoothstep(0.,4.,k),1.,bf.w));float m=dg*6400./((D+400.)*(D+400.));uo=D*D*m;us=u-D*m;}
float dOf(int i){return i>15?5000.:400.*float(i)/float(16-i);}
// the first depth where the ray is L metres to the side (sideD: to that side; sideB: to either). Leaves the ray aimed there
float sideL(float L,bool both){if(bn==0){float D=both?L/au:L/(abs(u)<1e-4?1e-4:u);return D>0.?D:1e6;}
  float p=0.,pf=-abs(L),s=sign(L),D=1e6;for(int i=1;i<=16;i++){D=dOf(i);aim(D);float f=(both?abs(u):u*s)*D-abs(L);if(f>=0.){float a=p,fa=pf,b=D,fb=f;for(int j=0;j<4;j++){D=mix(a,b,clamp(fa/(fa-fb),.02,.98));aim(D);f=(both?abs(u):u*s)*D-abs(L);if(f<0.){a=D;fa=f;}else{b=D;fb=f;}}return D;}p=D;pf=f;}
  D=both?abs(L)/au:L/(abs(u)<1e-4?1e-4:u);return D>0.?D:1e6;}
float sideB(float L){return sideL(L,true);} float sideD(float L){return sideL(L,false);}
float hs(vec2 p){p=mod(p,289.);p=fract(p*vec2(.1234,.4562)+vec2(.13,.71));p+=dot(p,p.yx+45.32);return fract(p.x*p.y*43.7);}
float ns(vec2 p){vec2 i=floor(p),f=p-i;vec4 h=texelFetch(NZ,ivec2(mod(i,289.)),0);f=f*f*(3.-2.*f);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);} // the four corners of each cell come ready in one texel
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<OCT;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.;a*=.5;}return s;}
float fb2(vec2 p){return ns(p)*.66+ns(mat2(1.6,1.2,-1.2,1.6)*p*1.1+7.)*.34;}
vec3 L(float r,float g,float b){vec3 c=vec3(r,g,b);return c*c*(.7+.3*c);} // colours are written as they look and turned into light
vec2 vor(vec2 q,float s){vec2 i=floor(q),f=fract(q),d0=vec2(0.);float m=9.;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 g=vec2(a,b),d=g+.15+.7*vec2(hs(i+g+s),hs(i+g+s+31.))-f;float r=dot(d,d);if(r<m){m=r;d0=d;}}m=sqrt(m);return vec2(.62-.75*d0.y-.25*d0.x-.45*m,m);}
float chop(vec2 q,float D){float l=log2(max(D,1.5)*.05),Q=floor(l),f=l-Q,a=exp2(-Q),b=a*.5;vec2 m=vec2(.38,1.);q.y+=t*(.6+.25*sqrt(max(D,1.)))*.35;return mix(ns(q*m*a+Q*17.)*.65+ns(q*m*a*2.3+Q*9.)*.35,ns(q*m*b+(Q+1.)*17.)*.65+ns(q*m*b*2.3+(Q+1.)*9.)*.35,f);}
float dist(float i){return D0*exp(i/(N-1.)*LG);}
vec4 at(float D,int r){float i=clamp(log(max(D,D0)/D0)/LG*(N-1.),0.,N-1.01);int k=int(i);return mix(texelFetch(P,ivec2(k,r),0),texelFetch(P,ivec2(k+1,r),0),i-float(k));}
float wave(float D,float Y,vec4 q,float sl){float w=q.x-q.y,stp=smoothstep(.10,.45,at(D,1).x),am=(.05+q.z*min(3.2,.13*max(0.,q.x)+.25))*(1.-.80*stp),g=q.x+(ns(vec2(Y*.09+3.,D*.05+t*.35))+.5*ns(vec2(Y*.33,D*.2-t*.9))+.22*ns(vec2(Y*1.1,D*.6-t*1.7))-.86)*am*smoothstep(1.,12.,D);
  g+=q.x*.20*(ns(vec2(Y*.0042+9.,t*.04))+.45*ns(vec2(Y*.017,t*.09+4.))-.72)*smoothstep(2.,9.,q.x)*smoothstep(8.,60.,D);
  if(D<420.){float k=q.z*min(w*.35,2.2)*smoothstep(420.,160.,D)*(1.-.88*stp);vec2 c=vec2(Y,D);g+=k*((1.-abs(2.*ns(c*vec2(.16,.22)+vec2(t*.2,-t*1.1))-1.))*1.1+(ns(c*vec2(.46,.62)+vec2(-t*.3,-t*2.1))-.5)*.9+(ns(c*vec2(1.3,1.6)+vec2(0.,-t*3.6))-.5)*.35-.55);}
  return max(g,q.y);}
// ---- sky: gradient, sun or moon with its halo, lit clouds in two layers, stars
vec2 wr(vec2 a){return vec2(a.x*ch.x-a.y*ch.y,a.y*ch.x+a.x*ch.y);} // from where you look to the compass: the sky stays put while the road turns
vec3 grad(vec3 d){float y=max(d.y,0.),m=max(dot(d,S),0.);vec3 c=mix(hor,zen,1.-exp(-y*4.2));c+=sunC*(pow(m,5.)*.055+pow(m,40.)*.10)*(1.-.8*rain);return c;}
vec3 sky(vec3 d,bool full){vec3 c=grad(d);float m=max(dot(d,S),0.);
  if(full&&night>.5){vec2 q=d.xy/max(d.z,.2)*110.-vec2(ch.z*110.,0.),i=floor(q);float h=hs(i);vec2 f=fract(q)-.5-(vec2(hs(i+3.),hs(i+9.))-.5)*.7;c+=vec3(.8,.88,1.)*step(.965,h)*smoothstep(.10,.0,length(f))*(h-.95)*26.*(.7+.3*sin(t*3.+h*90.))*smoothstep(.02,.25,d.y);}
  if(d.y>.004){vec2 q=wr(d.xz)/(d.y+.07)*1.05+vec2(t*.004,t*.007);float n=full?fb(q):fb2(q)*.95,a=smoothstep(1.-cover,1.40-cover*.85,n+.12*ns(q*5.));vec2 sq=wr(S.xz)/(S.y+.35)*.16;float n2=fb2(q+sq)*.95,li=clamp(.55+(n-n2)*2.4,0.,1.);
    vec3 cc=mix(amb*1.05+hor*.18,sunC*.36+amb*1.1+hor*.12,li*(1.-.65*rain));cc+=sunC*pow(m,10.)*.30*(1.-a)*(1.-rain);cc*=mix(1.,.30+.75*n,rain);c=mix(c,cc,a*smoothstep(.0,.16,d.y)*.95);
    if(full&&rain<.5){float cr=smoothstep(.52,.86,fb2(vec2(q.x*.5+q.y*.2,q.y*2.6)*.8+30.));c=mix(c,sunC*.30+amb*.7,cr*.30*(1.-a)*smoothstep(.12,.45,d.y));}
    c+=flash*vec3(.8,.85,1.)*(.25+a*.9);}
  if(full){float ang=acos(min(1.,m));c+=night>.5?vec3(1.,1.02,1.08)*smoothstep(.0185,.0165,ang)*(.75+.35*ns(d.xy*160.))*(1.-rain):sunC*(3.2*smoothstep(.0125,.0085,ang)+.30*exp(-ang*26.)+.06*exp(-ang*7.))*(1.-.95*rain);}
  return c;}
vec3 fogC(vec3 d){return grad(normalize(vec3(d.x,.03,d.z)))*mix(1.,.92,rain)+flash*.2;}
vec3 haze(vec3 c,vec3 fc,float D){D*=plc>3.5?.75:plc>2.5?.42:plc>1.5?.8:1.;float k=1.-exp(-D*mix(1./15000.,1./mix(3600.,1100.,clamp(rl,0.,1.3)),rain)-max(0.,D-2500.)*.00004);return mix(c,fc,k);}
// how much of a point is lit by your own lamps (night only)
float lampG; vec3 beam(vec2 q,float D){return vec3(1.,.90,.72)*night*lampG*(1.05/(1.+D*D*.0009))*smoothstep(1.15,.25,abs(q.x))*smoothstep(-.9,-.02,q.y)*smoothstep(.42,.04,q.y);}
vec3 ramp(vec3 a,vec3 b,vec3 c,float k){k=clamp(k,0.,1.);return k<.5?mix(a,b,k*2.):mix(b,c,k*2.-1.);}
// leaves. Returns brightness of the clump (x) and how thin the leaf layer is (y)
vec3 broad(vec2 q,float s,float id,float lit,float fw){vec2 w=q+1.1*vec2(ns(q*1.3+s)-.5,ns(q*1.3+s+19.)-.5)+.45*vec2(ns(q*4.1+7.)-.5,ns(q*4.1+37.)-.5);float big=ns(q*.55+s),b=.40+(vor(w*.75+s,s).x-.35)*.45+(big-.5)*.75;float lf=ns(vec2(q.x*7.+q.y*2.,q.y*9.-q.x*3.)+s),l2=ns(q*17.+s);
  b+=(ns(q*3.2+s)-.5)*.55*smoothstep(.45,.08,fw)+(lf-.5)*.75*smoothstep(.14,.03,fw)+(l2-.5)*.45*smoothstep(.06,.012,fw);b=(b-.42)*1.25+.42;b*=lit;b+=.30*smoothstep(.70,.86,lf)*smoothstep(.35,.7,b)*smoothstep(.14,.03,fw);
  vec3 md=mix(vec3(.15,.25,.10),vec3(.32,.41,.14),id),hi=mix(vec3(.43,.58,.27),vec3(.70,.76,.40),id);if(id>.93){md=mix(md,vec3(.38,.31,.19),.8*big+.3);hi=vec3(.72,.60,.38);}return ramp(vec3(.035,.05,.035),md,hi,b);}
vec3 needle(vec2 q,float s,float lit,float fw){float b=.42+(ns(vec2(q.x*1.1+s,q.y*2.3+abs(q.x)*1.2))-.5)*.75+(ns(vec2(q.x*4.+s,q.y*8.))-.5)*.5*smoothstep(.25,.04,fw)+(ns(vec2(q.x*13.+s,q.y*19.))-.5)*.35*smoothstep(.05,.01,fw);return ramp(vec3(.045,.065,.05),mix(vec3(.19,.27,.16),vec3(.17,.27,.20),fract(s*.37)),vec3(.53,.60,.37),b*lit);}
// leaf colour to light: sun on the side you see, sky from above, glow of thin leaves against the sun
vec3 leafy(vec3 c,vec3 d,float hz,float edge){c=mix(vec3(dot(c,vec3(.32,.56,.12))),c,.80);c*=c*(.7+.3*c);float front=clamp(-S.z*.62+.52,.10,1.),m=pow(max(dot(d,S),0.),4.);return c*(sunC*(front*.95*(.45+.55*hz)+m*.9*edge)+amb*(.55+.55*hz));}
// a wall with windows. q: metres along and up; h: height; returns light
vec3 wall(vec2 q,float h,vec2 id,vec3 al,vec3 n,vec3 d,float D,float glass){float fw=D/F,fl=3.2,cw=mix(3.4,2.1,glass);vec2 c=floor(vec2(q.x/cw,q.y/fl)),f=vec2(fract(q.x/cw),fract(q.y/fl));float det=smoothstep(1.6,.35,fw),r=hs(c+id*7.);
  al*=.86+.20*fb2(q*vec2(.35,.08)+id*9.)-.16*smoothstep(1.2,0.,q.y)*ns(q*2.); al*=1.-.18*smoothstep(.55,.9,ns(vec2(q.x*1.3,q.y*.12)+id));
  float wx=mix(step(.20,f.x)*step(f.x,.80),step(.06,f.x)*step(f.x,.94),glass),wy=mix(step(.30,f.y)*step(f.y,.80),step(.16,f.y)*step(f.y,.97),glass),w=wx*wy*step(fl*mix(.98,.2,glass),q.y)*step(q.y,h-.8);
  float shd=max(0.,dot(n,S));vec3 li=sunC*shd+amb*(.75+.25*n.y),c1=al*li;c1*=1.-.40*det*smoothstep(.10,.0,f.y)*(1.-glass);c1*=1.+.10*det*smoothstep(.94,1.,f.y);
  vec3 rf=reflect(d,n);vec3 gl=L(.10,.14,.17)*li*.6+sky(normalize(vec3(rf.x,abs(rf.y)+.05,rf.z)),false)*mix(.30,.55,glass)*(.8+.4*r);gl*=1.-.45*det*smoothstep(.0,.14,f.y-.66)*step(.5,fract(r*7.));if(night>.5||rain>.5)gl+=mix(vec3(1.,.70,.36),vec3(.75,.88,1.),step(.75,fract(r*13.)))*step(mix(.80,.58,night),r)*(.55+.6*fract(r*31.))*mix(.35,.8,night)*(.7+.3*step(.35,f.y));
  vec3 mid=mix(c1,gl,mix(.30,.75,glass)*step(fl,q.y));c1=mix(mid,mix(c1,gl,w),det);
  if(glass<.5){float bal=step(.5,hs(id+5.))*step(.12,f.y)*step(f.y,.40)*step(fl,q.y)*step(.35,hs(vec2(c.x,id.y)));c1=mix(c1,al*li*.85*(.55+.45*step(.5,fract(q.x*5.))),bal*det*.8);}
  c1+=al*beam(d.xy/max(d.z,.05),D);return c1;}
#if MAP>1||REAL==1
//#include landscape
#if MAP==4
//#include marks
#endif
#if REAL==1
//#include real
#else
#define wood(D,q) true
#define woodF(D,q) 1.
#endif
#else
#define wood(D,q) true
#define woodF(D,q) 1.
float gw=0.; float urbL(float x){return 0.;} float bio(float x){return 0.;} bool lots(float b){return false;} vec3 gcol(vec2 q,float D,float gr){return vec3(0.);} float canopy(vec2 q,float D){return 0.;}
#endif
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y*dpr-gl_FragCoord.y)/dpr; F=.72*max(R.x,min(R.y*1.05,R.x*1.15)); yC=cos(yaw);yS=sin(yaw);sx0=(p.x-R.x*.5)/F;sy0=(R.y*.50-p.y)/F; ray(0.,0.);uo=0.;us=u; vec3 ry=normalize(vec3(u,v,1.)); aim(1e7); float K2=6.727e-8*(1.+u*u); lampG=lamp;
  vec3 ds=normalize(vec3(u+gs,v,1.)),d=ds,fc=fogC(ds),c=vec3(0.); float uh=u+gs-ch.z; float far=length(vec3(u,v,1.)); bool sk=true;
  float hit=-1.,mist=0.,mD=1.,pD=D0,pg=0.;
#if REAL==1
  if(v<vtop+abs(bf.z)*.6)for(int i=0;i<int(N);i++){float D=dist(float(i)); aim(D); float z=eye+v*D+K2*D*D,Y=u*D; vec4 r1=texelFetch(P,ivec2(i,1),0); if(z>r1.w+37.+max(0.,texelFetch(P,ivec2(i,0),0).x)*.2){float mq=r1.z>.003?r1.z*exp(-(z-r1.w)/D*34.-(z-r1.w)*.10)*smoothstep(2.,25.,D):0.;if(mq>mist){mist=mq;mD=D;}pD=D;pg=r1.w+37.;continue;}
    vec4 q=cellR(i,D,Y*dir,xp+dir*D,true); float w=q.x-q.y,g=max(q.x,q.y); if(w>.05){float Bd=.4+q.z*4.2+max(q.x,0.)*.17;g=abs(z-q.x)>Bd?q.x:wave(D,Y,q,0.);} float gap=z-g; if(gap<0.){float pz=eye+v*pD+K2*pD*pD-pg;hit=i==0?D:mix(pD,D,clamp(pz/(pz-gap),0.,1.));if(i>0&&D<4000.){float lo=pD,hi=D;for(int m=0;m<7;m++){float h=(lo+hi)*.5;aim(h);vec4 qm=cellS(h,u*h*dir,xp+dir*h,true);if(eye+v*h+K2*h*h<(qm.x-qm.y>.05&&h<900.?wave(h,u*h,qm,0.):max(qm.x,qm.y)))hi=h;else lo=h;}hit=hi;}break;}
    float mq=r1.z*exp(-gap/D*34.-max(0.,gap)*.10)*smoothstep(2.,25.,D);if(mq>mist){mist=mq;mD=D;}pD=D;pg=g;}
#else
  if(v<vtop+abs(bf.z)*.6)for(int i=0;i<int(N);i++){float D=dist(float(i)); aim(D); vec4 q=texelFetch(P,ivec2(i,0),0); float Y=u*D; float w=q.x-q.y,g=max(q.x,q.y);
    if(w>.05){float zr=eye+v*D+K2*D*D-q.x,Bd=.4+q.z*4.2+max(q.x,0.)*.17; g=abs(zr)>Bd?q.x:wave(D,Y,q,0.);}
    else{float rf=texelFetch(P,ivec2(i,1),0).y; if(rf>0.&&eye+v*D+K2*D*D<g+rf*.95+20.)g+=rf*smoothstep(mix(420.,150.,fly),mix(3200.,1600.,fly),abs(Y))*(fb(vec2(Y*.0011+3.,(xp+dir*D)*.0009))*2.-1.05);}
    if(plc>1.5&&w<=.05&&D>110.&&q.y>-.2&&eye+v*D+K2*D*D<g+(plc>3.5?46.:18.))g+=canopy(vec2(Y*dir,xp+dir*D),D); float z=eye+v*D+K2*D*D,gap=z-g; if(gap<0.){float pz=eye+v*pD+K2*pD*pD-pg; hit=i==0?D:mix(pD,D,clamp(pz/(pz-gap),0.,1.)); if(i>0&&w>.05&&D<900.){float lo=pD,hi=D;for(int m=0;m<7;m++){float h=(lo+hi)*.5;aim(h);vec4 qm=at(h,0);if(eye+v*h+K2*h*h<(qm.x-qm.y>.05?wave(h,u*h,qm,0.):max(qm.x,qm.y)))hi=h;else lo=h;}hit=hi;} break;}
    float m=texelFetch(P,ivec2(i,1),0).z; float mq=m*exp(-gap/D*34.-max(0.,gap)*.10)*smoothstep(2.,25.,D); if(mq>mist){mist=mq;mD=D;} pD=D;pg=g;}
#endif
  if(hit>0.)mist*=smoothstep(1.5,3.5,hit/mD);
  if(hit>0.){sk=false;aim(hit);float D=hit,Y=u*D,x=xp+dir*D,X=Y*dir; vec4 a=at(D,0),b=at(D,1);
#if REAL==1
    a=cellS(D,X,x,false);
#endif
    float w=a.x-a.y,foam=a.z,mud=a.w,sl=b.x,z=eye+v*D+K2*D*D; if(plc>3.5&&w<=.05&&bio(x)==11.){w=30.;foam=0.;mud=0.;sl=0.;} vec3 w3; float cs=1.-.42*smoothstep(.42,.72,ns(vec2(Y*.0016,x*.0016+t*.02)))*step(rain,.5)*step(night,.5);
    if(w>.05){float n1=ns(vec2(Y*.5,D*.5)),face=smoothstep(.05,.30,sl),e=max(.05,D*.012); vec2 q=vec2(Y,D),q2=vec2(Y*1.7+D*.2,D*2.6); float n2=chop(q,D),n3=chop(q2,D); vec2 gr=vec2(chop(q+vec2(e*3.,0.),D)-n2,chop(q+vec2(0.,e),D)-n2)*vec2(.9,1.6)+vec2(chop(q2+vec2(e*3.,0.),D)-n3,chop(q2+vec2(0.,e*2.),D)-n3)*.7; float rough=mix(.55,1.35,clamp(foam+rain*.6,0.,1.));
      vec3 gn=vec3(0.,1.,0.); float nr=smoothstep(420.,200.,D)*foam; if(nr>.02){float eg=max(.12,D*.008);vec4 qa=at(D+eg,0),qb=at(max(D0,D-eg),0);gn=normalize(vec3(-(wave(D,Y+eg,a,0.)-wave(D,Y-eg,a,0.))/(2.*eg),1.,-(wave(D+eg,Y,qa,0.)-wave(max(D0,D-eg),Y,qb,0.))/(2.*eg)));} vec3 n=normalize(vec3(-gr.x*rough,1.,-gr.y*rough-sl*1.6)); n=normalize(mix(n,gn+vec3(-gr.x,0.,-gr.y)*.5,nr)); float cs2=clamp(dot(n,-d),0.,1.),fr=.02+.98*pow(1.-cs2,5.); fr=mix(fr,.45,smoothstep(300.,6000.,D)*.6); vec3 r=reflect(d,n); r.y=abs(r.y)+.02; vec3 refl=sky(normalize(r),false); float sp=pow(max(dot(normalize(r),S),0.),mix(260.,40.,smoothstep(20.,900.,D)));
      float dep=clamp(w/9.,0.,1.); vec3 deep=mix(L(.16,.52,.50),mix(L(.03,.22,.29),L(.05,.23,.25),conif),dep),body=deep*(sunC*max(S.y,.12)*.55+amb*.75); vec3 flatw=mix(body,refl,fr)+sunC*sp*mix(1.2,.35,rain)*cs;
      // the face of the wave: seen against the light it is dark green and heavy, clear only near the lip, with rolling foam that has its own light and shade
      float hh=clamp(z/max(1.,crest),0.,1.),sc=clamp(crest*.05,.45,6.),big=max(face,smoothstep(1.5,6.,a.x)*smoothstep(.012,.05,sl)); vec2 wq=vec2(Y,z)/sc; float dn=t*1.1/sqrt(sc),tx=fb(vec2(wq.x*.30+t*.10,wq.y*.45-dn)),st=fb(vec2(wq.x*1.1,wq.y*.22-dn*1.3)),bk=pow(max(dot(d,S),0.),3.);
      vec3 wl=mix(L(.03,.17,.21),L(.16,.55,.50),pow(hh,1.7))*(.35+1.1*tx)*(amb*1.25+sunC*(.26*max(-S.z,.12)+1.6*bk*pow(hh,3.)))+refl*.07*(1.-hh*.5); wl*=.72+.55*smoothstep(.30,.72,st);
      w3=mix(flatw,wl,big); w3=mix(w3,mix(L(.17,.12,.08),L(.50,.39,.28),n2*.5+hh*.5)*(sunC*max(S.y,.15)*.8+amb)+refl*fr*.35*(1.-big),clamp(mud*(.65+.6*tx),0.,.94));
      vec2 bq=mat2(.9,.43,-.43,.9)*(wq*vec2(.55,.70))+vec2(t*.15,-dn*.6); bq+=1.2*vec2(ns(bq*.6+5.),ns(bq*.6+23.)); float b1=fb(bq),b2=fb(bq+vec2(S.x*.22,.24)),bil=clamp(.5+(b1-b2)*3.2,0.,1.); vec3 fo=(sunC*(.12+.34*max(S.y,.1))+amb*.95)*(.62+.40*st),ff=(amb*.80+sunC*(.07+.55*max(-S.z,0.)+.35*bk*hh))*(.22+.95*bil); float s2=clamp(D*.022,.35,sc*1.4); vec2 w4=mat2(.86,.5,-.5,.86)*(vec2(Y,z+D*.18)/s2)+vec2(t*.12,-t*1.15/sqrt(s2)); w4+=1.5*vec2(ns(w4*.55+3.),ns(w4*.55+19.)); float h0=fb(w4),hx=fb(w4+vec2(.14,0.)),hy=fb(w4+vec2(0.,.14)); vec3 nb=normalize(mix(gn,vec3(0.,.30,-.9),big)+vec3((h0-hx)*6.5,(h0-hy)*6.5,0.)); ff=(amb*(.26+.60*(.5+.5*nb.y))+sunC*(.40*max(dot(nb,S)+.28,0.)/1.28+.28*bk*hh))*(.35+.95*h0); 
      float lip=smoothstep(.72,.95,hh+.22*(b1-.5)),toe=smoothstep(.42,.05,hh+.35*(b1-.5)),fr2=max(max(lip,toe),smoothstep(.40,.64,st*.40+b1*.25+h0*.45)*.9);
      ff*=1.+big*(.75*lip+.55*toe); fo=mix(fo,ff,max(big,nr*.85)); fo=mix(fo,fo*vec3(.80,.68,.55),mud*.7); float fm=foam*mix(smoothstep(.42,.80,n2*.5+n3*.6),fr2,big); vec2 vq=vor(q*.9+vec2(n1,t*.2),3.); fm=max(fm,foam*.7*smoothstep(.34,.52,vq.y)*(1.-big)*smoothstep(40.,8.,D)); float dt2=smoothstep(260.,40.,D),det=fb(vec2(Y*.42,z*.8+D*.30)-vec2(0.,t*1.9)); float d2=fb(vec2(Y*1.7+t*.3,D*.9-t*2.4)),dq1=max(D,8.)*.02; float lc=smoothstep(.22,.60,vor(vec2(Y*1.2+d2*1.4,D*.75-t*1.8),7.).y)*.7+smoothstep(.25,.60,vor(vec2(Y*3.1-d2*1.5,D*2.0-t*3.2),3.).y)*.5*smoothstep(90.,25.,D); fo*=mix(1.,(.30+.85*det)*(.65+.7*d2),dt2); fm*=mix(1.,clamp(smoothstep(.40,.68,det*.62+d2*.30+.22*lc+.06*hh)+.10,0.,1.),dt2*.92); w3=mix(w3,mix(L(.10,.20,.20),L(.34,.42,.38),det)*(amb+sunC*.35),dt2*.65*step(.3,foam)*(1.-mud*.6)); w3=mix(w3,fo,clamp(fm*1.15,0.,.96)); w3=mix(w3,fo,(1.-smoothstep(.05,.35,w))*.8*n1);
      float surf=(1.-face)*smoothstep(-6.,2.,x)*(1.-smoothstep(45.,110.,x))*(1.-smoothstep(.2,.7,mud)),ph=fract(x/19.+t*.085+.35*ns(vec2(Y*.05,2.))),ln=smoothstep(.0,.05,ph)*(1.-smoothstep(.05,.34,ph))*smoothstep(.28,.62,ns(vec2(Y*.10,floor(x/19.+t*.085)*7.)))+.35*smoothstep(.55,.8,ns(vec2(Y*1.3,D*1.3+t*.5)))*(1.-smoothstep(4.,16.,x)); w3=mix(w3,fo*1.15,clamp(surf*ln*1.2,0.,.92));
      float dirt=(1.-face)*smoothstep(.25,.6,mud)*step(x,40.); vec2 dq=vec2(Y*.55+.2*sin(t*.6),D*.75+t*.5),dc=floor(dq),df=abs(fract(dq)-.5); float an=hs(dc); w3=mix(w3,mix(L(.20,.13,.08),L(.55,.45,.33),hs(dc+4.))*(sunC*max(S.y,.2)+amb),dirt*step(.80,an)*step(df.x,.42*hs(dc+8.)+.06)*step(df.y,.16));
      w3+=beam(vec2(u,v),D)*.10;
    }else{float fw=D/F,wet=smoothstep(-26.,-4.,x+3.*ns(vec2(Y*.12,1.))),gr=ns(vec2(Y,D*dir+xp)*9.)*.5+ns(vec2(Y,x)*2.1)*.5; float rip=sin(x*5.+3.*ns(vec2(Y*.6,x*.4)))*.5+.5; vec3 sand=mix(L(.86,.77,.61),L(.58,.50,.40),wet)*(.80+.28*gr+.14*rip*smoothstep(.06,.01,fw)*(1.-wet)); if(plc>3.5){float jt=min(abs(fract(x/6.)-.5),abs(fract(Y/6.)-.5))*0.+min(.5-abs(fract(x/6.)-.5),.5-abs(fract(Y/6.)-.5))*6.; sand=L(.62,.62,.60)*(.76+.26*gr)*(1.-.45*smoothstep(.05+fw,.0,jt))*(1.-.30*wet);}
#if MAP==1
      sand=mix(L(.60,.55,.47),L(.34,.32,.30),wet)*(.74+.30*gr+.12*rip*smoothstep(.06,.01,fw)*(1.-wet)); {vec2 fq2=vec2(Y*.22,x*.30);fq2+=1.4*vec2(ns(fq2*.7),ns(fq2*.7+17.)); sand=mix(sand,L(.84,.80,.72)*(.75+.3*gr),smoothstep(.56,.70,ns(fq2)+.16*(ns(vec2(Y,x)*3.)-.5))*wet*smoothstep(4.,-6.,x)*.75);} // grey sand of the Washington coast, with the foam the storm leaves
#endif
      sand*=1.-.30*smoothstep(.60,.72,ns(vec2(Y*1.1,x*1.4)))*(1.-wet)*smoothstep(60.,20.,D);
      vec3 land=mix(L(.29,.33,.18),L(.21,.27,.15),conif)*(.38+.55*gr+.50*fb2(vec2(Y,x)*.35)+.35*(ns(vec2(Y,x)*6.)-.5)); land=mix(land,L(.45,.42,.22)*(.6+.6*gr),.45*smoothstep(.55,.75,fb2(vec2(Y,x)*.07+4.)));
      if(plc>1.5||REAL==1)land=gcol(vec2(Y*dir,x),D,gr); float gw0=plc>1.5?gw:0.; if(x<=tA&&conif<.5&&a.y>45.&&plc<1.5){float tr=abs(Y)+.9*(ns(vec2(x*.12,3.))-.5); vec3 cl=L(.52,.41,.31)*(.65+.5*gr); cl*=1.-.35*smoothstep(.25,.0,abs(abs(tr)-1.1)-.15)*(.5+ns(vec2(Y*3.,x*1.1))); land=mix(land,cl,1.-smoothstep(1.9,2.9,tr));}
      float rsh=0.; vec3 asph=L(.36,.36,.37)*(.78+.22*fb2(vec2(Y*.8,x*.05))+.26*(ns(vec2(Y,x)*26.)-.5)*smoothstep(.05,.008,fw));
      if(x>tA&&x<tB){land=asph; land=mix(land,L(.80,.77,.68)*(.8+.3*gr),step(abs(Y),.09)*step(.5,fract(x/6.))); vec3 sw=L(.62,.60,.56)*(.8+.25*gr); sw*=1.-.35*smoothstep(.03,.0,min(abs(fract(x/1.6)-.5)*1.6,abs(fract(Y/1.6)-.5)*1.6))*smoothstep(.05,.01,fw); land=mix(land,sw,step(5.5,abs(Y))); land=mix(land,mix(L(.40,.44,.22),L(.29,.38,.17),conif)*(.40+.6*gr+.45*fb2(vec2(Y,x)*.35)),smoothstep(9.8,10.4,abs(Y)+.3*ns(vec2(x,Y)))*step(plc,3.5)); land*=1.-.45*smoothstep(.22,.0,abs(abs(Y)-5.5));}
      if(fly>.5&&plc<1.5){vec2 bc=vec2(Y,x)/34.,bf=abs(fract(bc)-.5); float road=step(.40,max(bf.x,bf.y)),hh=hs(floor(bc)); vec3 roof=mix(L(.62,.32,.22),mix(L(.78,.75,.70),L(.50,.52,.54),hs(floor(bc)+3.)),step(.45,hh))*(.75+.4*hs(floor(bc)+9.)),blk=mix(roof,L(.34,.35,.36),road); blk=mix(blk,L(.20,.34,.15),step(.86,hh)*(1.-road)); blk*=1.-.45*(1.-road)*step(bf.x-.32,0.)*step(.30,bf.y); blk=mix(blk,L(.50,.46,.42),smoothstep(900.,5000.,D)); float tn=smoothstep(tA-300.,tA,x)*(1.-smoothstep(tB,tB+60.,x))+smoothstep(-47300.,-46500.,x)*(1.-smoothstep(-36500.,-35800.,x))*(1.-conif); land=mix(land,blk,tn*(1.-smoothstep(1500.,6000.,abs(Y)))*step(9.,abs(Y)));}
      if(x<-60.&&x>max(tB,-400.)){float tr=abs(Y)+1.1*(ns(vec2(x*.14,3.))-.5);land=mix(land*mix(vec3(1.),vec3(1.25,1.1,.95),.6)*.85,L(.70,.62,.48)*(.62+.45*gr),1.-smoothstep(2.,3.6,tr));} w3=mix(land,sand,smoothstep(-75.,-45.,x)); float fo=smoothstep(200.,900.,D)*(1.-smoothstep(-75.,-45.,x)); if(fly>.5&&plc<1.5)fo*=1.-(step(tA,x)*step(x,tB)+step(-47000.,x)*step(x,-36000.)*(1.-conif))*(1.-smoothstep(1500.,6000.,abs(Y)));
      // forest seen from afar: crowns with a lit and a shaded side, valleys darker, patches of other species
      vec2 fq=vec2(Y,z*2.+x*.35); float cr=vor(fq/mix(9.,7.,conif),2.).x,big=ns(fq*.011),val=fb2(vec2(Y*.004,z*.012+x*.0006)); vec3 mt=mix(mix(L(.13,.24,.09),L(.34,.45,.18),big*.55+.45*ns(fq*.03)),mix(L(.09,.19,.12),L(.20,.31,.17),big),conif); mt=mix(mt,L(.50,.27,.48),smoothstep(.86,.95,ns(fq/6.))*(1.-conif)*.35); mt=mix(mt,L(.60,.64,.48),smoothstep(.84,.95,ns(fq/6.+53.))*(1.-conif)*.35); mt*=(.45+1.0*mix(.5,cr,smoothstep(12000.,600.,D)))*(.55+.75*val); if(plc>1.5){float bb=bio(x),tf=ns(fq*.13)*.6+ns(fq*.4)*.4; vec3 gl=land,sh2=vec3(.55+.75*mix(.5,cr,smoothstep(9000.,500.,D))); if(bb==3.||bb==4.)mt*=bb==3.?vec3(1.45,1.35,1.05):vec3(1.2,1.12,.9); else if(lots(bb))mt=mix(gl,mix(L(.22,.31,.13),L(.42,.50,.24),big)*sh2,smoothstep(.46,.56,tf)*(bb==8.?.35:plc<2.5?.85:.6)); else if(bb==2.)mt=mix(gl,L(.24,.36,.14)*sh2,smoothstep(.66,.74,ns(vec2(Y*dir,x)*.0062+2.))); else if(bb==5.){float rv=fb2(vec2(Y*.006,z*.02+x*.002)); mt=mix(L(.36,.37,.21),L(.60,.52,.37),smoothstep(.38,.66,tf*.5+rv*.5))*(.42+.95*rv)*(.75+.5*cr); mt=mix(mt,L(.93,.95,.98)*(.55+.6*rv),dir<0.?smoothstep(1330.,1650.,a.y+500.*(rv-.5)):0.);} else if(bb==10.){float sg=smoothstep(.40,.56,ns(fq*.021+7.)); mt=mix(mix(L(.23,.34,.13),L(.44,.42,.18),tf),mix(L(.09,.18,.10),L(.20,.30,.14),tf),sg)*sh2*(.62+.75*val);} else mt=gl;} 
#if REAL==1
      {float k=useAt(D,vec2(X,x));if(plc>1.5){float tf=ns(fq*.13)*.6+ns(fq*.4)*.4;mt=mix(mix(L(.23,.34,.13),L(.42,.42,.18),tf),mix(L(.09,.18,.10),L(.20,.30,.14),tf),smoothstep(.40,.56,ns(fq*.021+7.)))*(.55+.75*mix(.5,cr,smoothstep(9000.,500.,D)))*(.62+.75*val);}fo*=k==1.?1.:k==2.?.85*smoothstep(.56,.70,ns(vec2(X,x)*.013+3.)):k==5.?.8*smoothstep(.62,.74,ns(vec2(X,x)*.024+2.))*(1.-b.y):0.;}
#endif
      w3=mix(w3,mt,fo);
      float rx=conif>.5&&x>tB&&x<-2100.?tA-(x-tB):x; if(rx<=tA&&(a.y<(conif>.5?1e4:45.)||plc>1.5)&&D<6000.&&(REAL==0||deck<.5||a.y<eye)){float px=fw,lw=.075+px*.5; vec2 e=conif>.5?vec2(-4.6,6.8):vec2(-5.4,5.6);
#if REAL==1
        float X=X-roff;
#endif

        float on=smoothstep(e.x-.1-px,e.x+.1,X)*(1.-smoothstep(e.y-.1,e.y+.1+px,X)); vec3 rd=(conif>.5?L(.50,.49,.48):L(.46,.45,.46))*(.74+.20*fb2(vec2(Y*.8,x*.05))+.34*(ns(vec2(Y,x)*24.)-.5)*smoothstep(.05,.008,px));
        rd*=1.-.16*smoothstep(.5,.0,abs(abs(fract(X/3.5+.25)-.5)-.25)*4.); float ck=abs(X-1.2*sin(x*.05)-1.3*ns(vec2(x*.35,8.))+.6); rd*=1.-.45*smoothstep(.05,.015,ck)*step(.45,ns(vec2(x*.03,3.)))*smoothstep(30.,8.,D); rd=mix(rd,rd*.62,smoothstep(.70,.74,ns(vec2(X*.35,x*.06)+20.))*.7);
        #define LN(k) (1.-smoothstep(lw*.8,lw*1.2+px*.3,abs(X-(k))))*min(1.,.15/(px+.02))*(.72+.28*step(.32,ns(vec2(X*14.,x*5.))))
        vec3 wh=L(.93,.93,.90),yl=L(.90,.70,.28);
        if(conif>.5){rd=mix(rd,L(.50,.46,.41)*(.75+.3*gr),smoothstep(3.75,3.95,X)*.8); rd*=1.-.35*smoothstep(3.9,4.,X)*(1.-smoothstep(4.35,4.45,X))*(.5+.5*step(.4,fract(x/.4))*step(D,25.)); rd=mix(rd,yl,LN(-3.6)); rd=mix(rd,wh,LN(3.7)); rd=mix(rd,wh,LN(.05)*step(fract(x/12.),.27));}
        else{rd=mix(rd,wh,LN(-4.8)); rd=mix(rd,wh,LN(4.9)); rd=mix(rd,yl,LN(1.45)); rd=mix(rd,yl,LN(1.75)*step(fract(x/9.),.33)); rd=mix(rd,wh,LN(-1.7)*step(fract(x/11.),.30));}
        rsh=smoothstep(.44,.60,fb(vec2(X*.16+3.,x*mix(.30,.42,conif)))+mix(.055*(abs(X)-4.2),.02*(X-1.),conif))*(.62+.38*smoothstep(.30,.60,ns(vec2(X*1.4,x*2.2))))*smoothstep(1500.,300.,D);
        float ed=max(X-e.y,e.x-X); vec3 vg=mix(L(.45,.44,.20),L(.31,.38,.15),ns(vec2(Y,x)*.5))*(.35+.75*gr+.35*ns(vec2(Y*7.,x*7.)));vg=mix(vg,L(.42,.29,.18)*(.6+.6*gr),mix(.25*step(.6,ns(vec2(Y*1.7,x*1.7))),1.-smoothstep(.3,1.2,ed),conif)*.8); vg=mix(vg,L(.07,.09,.05),smoothstep(3.,6.,ed-3.*conif)*.85);
        if(conif<.5)vg=mix(vg,L(.60,.58,.53)*(.7+.35*gr),step(X,e.x)*step(e.x-.5,X)); if(plc>1.5){vg=land;rsh*=bio(x)==3.||bio(x)==1.?.6:0.;} float near=1.-smoothstep(9.,16.,abs(X)); w3=mix(w3,vg,near*smoothstep(tA,tA-25.,rx)*smoothstep(3000.,600.,D)); asph=rd; w3=mix(w3,rd,on*smoothstep(tA,tA-6.,rx)*(plc>1.5||conif>.5?1.:smoothstep(45.,38.,a.y))); rsh*=near;}
#if REAL==1
      if(roff>1.&&roff<14.&&x<-62.&&abs(X)<2.6){vec3 tr=L(.43,.42,.41)*(.78+.20*fb2(vec2(X*.8,x*.07))+.3*(ns(vec2(X,x)*24.)-.5)*smoothstep(.05,.008,fw)); tr=mix(tr,L(.92,.74,.25),(1.-smoothstep(.05,.08+fw*.4,abs(X)))*step(fract(x/7.),.36)*min(1.,.1/(fw+.02))); tr=mix(tr,L(.90,.90,.87),(1.-smoothstep(.04,.07+fw*.4,abs(abs(X)-1.62)))*min(1.,.1/(fw+.02))); w3=mix(w3,tr,1.-smoothstep(1.75,1.9+fw,abs(X)));}
#if MAP==1
      if(x<-62.&&(abs(X)<1.9&&roff>1.||X>roff-4.6&&X<roff+6.8))w3*=1.-.42*shore(x)*smoothstep(3000.,600.,D); // asphalt still wet from the storm
#endif
 // the path for bicycles and walkers
#if MAP==1
      {float vw;w3=verge(w3,X,x,D,gr,vw);gw0=max(gw0,vw);}
#endif
      float sg=max(4.,D*.03),gX=(cellS(D,X+sg,x,false).y-cellS(D,X-sg,x,false).y)/(2.*sg),gZ=(at(D*1.06,0).y-at(D,0).y)/(D*.06+.1); vec3 hn=normalize(vec3(-gX*dir,1.,-gZ)); float nl=max(dot(hn,S),0.)/max(S.y,.2);
      vec3 li=sunC*max(mix(S.y,S.y*.5+.32*max(-S.z,0.)+.1,fo),.05)*mix(1.,clamp(nl,.12,1.7),smoothstep(12.,60.,abs(X)))*(1.-.80*rsh)*cs+amb;
#else
      vec3 li=sunC*max(mix(S.y,S.y*.5+.32*max(-S.z,0.)+.1,fo),.05)*(1.-.80*rsh)*cs+amb;
#endif
 vec3 al=w3; w3=al*li+al*beam(vec2(u,v),D); if(plc>3.5&&night>.5&&(bio(x)==9.||bio(x)==12.)&&D>90.){float l=exp2(floor(log2(max(D*.012,1.)))); vec2 k=floor(vec2(Y,x)/(l*2.2)); w3+=mix(vec3(1.,.66,.32),vec3(.8,.9,1.),step(.7,hs(k+5.)))*step(mix(.985,.93,urbL(x)),hs(k))*1.1*smoothstep(90.,500.,D);}
      gw0*=1.-smoothstep(90.,150.,D)*step(2.5,plc<2.5&&bio(x)>2.5?3.:0.); gw0*=1.-smoothstep(900.,4000.,D); float pud=rain*smoothstep(.42,.62,fb2(vec2(Y*.35,x*.16)+11.))*(1.-fo);
#if MAP==1&&REAL==1
      if(x<-62.&&(abs(X)<1.8||X>roff-4.6&&X<roff+6.8))pud=max(pud,.70*shore(x)*smoothstep(.61,.72,fb2(vec2(Y*.55,x*.13)+31.))*(1.-smoothstep(200.,500.,D)));
#endif
      vec3 rn=normalize(vec3((ns(vec2(Y,x)*3.+t*4.)-.5)*.10,1.,(ns(vec2(Y,x)*3.1-t*4.)-.5)*.10)),r=reflect(d,rn); r.y=abs(r.y); float wt=max(wet*smoothstep(-26.,-4.,x),max(max(pud,rain*.35),gw0)); w3=mix(w3*(1.-.35*wt),sky(r,false),wt*(.05+.75*pow(1.-max(-d.y,0.),5.)));}
    c=haze(w3,fc,D*far);}
  aim(1e7);
  if(sk){c=sky(ds,true);
#if MAP==1
    if(conif>.5&&(dir<0.||REAL==1)&&rain<.5){ // the snowy volcano south-east of the Sound, in its true place, drawn a little taller
      float Dm=max(rn.y,1.); float um=u+gs-rn.x,hm=4392.*1.35/Dm,x1=um/(hm*1.95),ax=abs(x1); float rg2=fb(vec2(x1*7.,2.))*.10+fb(vec2(x1*23.,7.))*.035; float pr=hm*(max(0.,1.-pow(ax*1.02,.78))*1.02-.02*0.)*(1.)-hm*.07*smoothstep(.10,.0,ax)*0.; pr=min(pr,hm*(.925+.03*sin(x1*40.)))+hm*(rg2-.07)*smoothstep(.0,.25,ax); float vv=v+6.727e-8*Dm; if(rn.y>0.&&v>-.03&&vv>0.&&vv<pr){float el=vv/hm; float rk=fb(vec2(x1*16.+el*3.*sign(x1),el*7.)),sn=smoothstep(.16,.42,el+(rk-.5)*.55); float lt=clamp(.55+S.x*sign(x1)*(1.-.5*ax)*1.6+(fb(vec2(x1*30.,el*12.))-.5)*1.3-S.z*.35,.12,1.25); vec3 al=mix(L(.30,.33,.36),L(.95,.96,.98),sn); vec3 m2=al*(sunC*.55*lt+amb*.85); c=mix(m2,fc,mix(.62,.30,smoothstep(.05,.8,el)));}
#if REAL==0
      for(int k=0;k<3;k++){float fk=float(k),hr=(.020-.004*fk)*(.45+1.1*fb(vec2(uh*(3.5+2.*fk)+fk*9.+xp*.00001*(1.+fk),fk*3.))); if(v<hr)c=mix(mix(L(.16,.25,.26),L(.10,.17,.13),fk*.4)*(sunC*.35+amb),fc,.72-.17*fk);}
#endif
      }
#endif
#if REAL==1
    if(rain<.5)c=skyline(c,u+gs,v,fc);
#endif
  }
#if MAP==3
  if(sk&&plc>2.5&&xp<-77000.&&rain<.5){for(int k=0;k<2;k++){float fk=float(k),hr=(dir<0.?.35:1.)*(.034-.012*fk)*(.30+1.2*pow(fb(vec2(uh*(2.6+2.2*fk)+fk*9.+xp*.00002,fk*3.+dir)),1.5)*1.6); if(v<hr)c=mix(mix(L(.42,.36,.34),L(.52,.42,.34),fk)*(.7+.6*fb2(vec2(u*40.,v*90.)))*(sunC*.45+amb),fc,.62-.22*fk);}}
#endif
#if MAP==4&&REAL==0
  if(sk&&rain<.5){for(int k=0;k<2;k++){float fk=float(k),hr=(.030-.013*fk)*(.35+1.1*fb(vec2(uh*(3.1+2.*fk)+fk*9.+xp*.000012,fk*3.+dir))); if(v<hr)c=mix(mix(L(.17,.27,.27),L(.13,.22,.15),fk*.5)*(sunC*.4+amb)*(.8+.4*fb2(vec2(u*50.,v*120.))),fc,.70-.20*fk);}}
#endif
  float mm=fb(vec2(u*9.+t*.3,v*11.-t*.9)); vec3 mc=(sunC*.42+amb*1.1); c=mix(c,mc*(.75+.4*mm),clamp(mist*(.35+1.1*mm),0.,.9));
  float best=hit>0.?hit:1e6;
#if MAP==1
  bool byW=false; if(conif>.5&&hit>0.&&fly>.5&&at(D0,0).y<-.3){ // on the water: wooded shores on both sides and ferries crossing
    float aw=max(abs(u),1e-4),sd=sign(u)*dir; for(int k=0;k<2;k++){float Xs=(byW?5200.+3000.*float(k):xp<-120000.?1500.+900.*float(k):2300.+1500.*float(k))*(1.+.25*sin(xp*.00004+sd)),Ds=Xs/aw; if(Ds>26000.)break; float xs=xp+dir*Ds,xk=xs*.00022+sd*3.+float(k)*7.,ld=ns(vec2(xk,sd*5.)); float lim2=xp<-120000.?-222300.:-24600.,lm3=xp<-120000.?-124500.:-4600.; if(xs<lim2||xs>lm3||ld<.30)continue; float gh=70.*smoothstep(.30,.75,ld)*(.7+.5*ns(vec2(xs*.0011,sd)))+3.,tr=gh+26.*(.65+.5*ns(vec2(xs*.02,sd)))-13.*abs(fract(xs/13.+ns(vec2(floor(xs/13.),3.)))-.5)*smoothstep(9000.,1500.,Ds); float z=eye+v*Ds+K2*Ds*Ds; if(z<0.||z>tr)continue; if(at(min(Ds,38000.),0).x>z)continue; float cr=vor(vec2(xs,z*1.6)/11.,2.).x; vec3 al=mix(L(.07,.15,.10),L(.22,.32,.18),clamp(cr+.25*z/tr,0.,1.)); al=mix(al,L(.52,.48,.42)*(.7+.5*ns(vec2(xs*.05,z*.3))),smoothstep(9.,4.,z)*step(.45,ns(vec2(xs*.004,2.)))); al=mix(al,L(.70,.67,.62),step(.93,hs(floor(vec2(xs/16.,z/9.))))*step(z,gh*.8+9.)*step(6.,z)*smoothstep(7000.,2500.,Ds)*.7); vec3 k2=al*(sunC*(.35+.45*max(-S.z,0.))+amb)+night*vec3(1.,.75,.4)*.6*step(.955,hs(floor(vec2(xs/16.,z/9.))))*step(z,gh+6.); c=haze(k2,fc,Ds*far*1.5); sk=false; break;}
    if(xp<-126000.&&fly>.5)for(int k=0;k<3;k++){float Fx=(floor(xp/2600.)+(dir>0.?1.:0.)+(dir>0.?float(k):-float(k)))*2600.,De=(Fx-xp)*dir; if(De<250.||De>7000.||Fx>-128000.)continue; float Xf=(mod(tg*8.+hs(vec2(Fx,1.))*2600.,2600.)-1300.),q=u*De-Xf*dir,z=eye+v*De+K2*De*De; if(at(De,0).x>4.)continue; if(z<0.||z>24.||abs(q)>62.)continue; float al=0.; vec3 k2=vec3(0.); float en=1.-pow(abs(q)/62.,8.); if(z<7.5&&abs(q)<60.*sqrt(max(0.,.80+z*.026))){al=1.;k2=z>5.2&&z<6.1?L(.07,.38,.27):L(.92,.93,.92);if(z>2.&&z<4.6&&abs(fract(q/7.)-.5)<.32&&abs(q)<48.)k2=L(.10,.12,.13);} else if(z<13.5&&abs(q)<48.){al=1.;k2=L(.90,.91,.90);if(fract((z-7.5)/3.)>.42&&fract((z-7.5)/3.)<.80&&abs(fract(q/3.)-.5)<.38)k2=L(.12,.17,.20)+night*vec3(1.6,1.2,.6);} else if(z<17.&&(abs(abs(q)-33.)<6.)){al=1.;k2=L(.88,.89,.88);} else if(z<22.&&abs(abs(q)-8.)<3.2){al=1.;k2=z>19.?L(.10,.11,.12):L(.07,.38,.27);} if(al>0.){c=haze(k2*(sunC*.5*(.6+.4*en)+amb)+night*k2*.2,fc,De*far);sk=false;best=min(best,De);}}}
#endif
  // ---- towers of the nearest city: x along the coast-to-inland line, lateral, half width, height (glass when negative)
  for(int i=0;i<nT;i++){vec4 q=T[i]; float dz=(q.x-xp)*dir; if(dz<-q.z)continue; aim(max(dz,1.)); float H=abs(q.w),gl=step(q.w,0.),Xc=q.y*dir,D1=dz-q.z; float De=1e6,sd=0.; vec3 n=vec3(0.,0.,-1.); if(D1>1.&&abs(u*D1-Xc)<q.z){De=D1;sd=u*D1-Xc;}
    else{float side=Xc>0.?Xc-q.z:Xc+q.z,Ds=side/(abs(u)<1e-4?1e-4:u); if(Ds>max(D1,1.)&&Ds<dz+q.z){De=Ds;n=vec3(-sign(Xc),0.,0.);sd=Ds-dz;}} if(De>best)continue; float gz=at(min(De,38000.),0).y,z=eye+v*De+K2*De*De-gz; vec2 id=vec2(float(i),3.); float hh=H*(1.+0.*id.x),step2=H>90.?smoothstep(.0,.001,z/H-.72)*.16:0.; if(z<0.||z>hh||abs(sd)>q.z*(1.-step2)||z<at(De,0).x-gz)continue;
    float r=hs(id); vec3 al=gl>.5?mix(L(.20,.26,.31),L(.38,.42,.44),r):mix(L(.84,.79,.70),mix(L(.72,.55,.44),L(.88,.88,.86),hs(id+2.)),hs(id+4.)); if(conif>.5&&i==0&&H>250.)al=L(.09,.10,.12); c=haze(wall(vec2(sd+q.z,z),hh,id,al,n,d,De,gl),fc,De*far); best=De; sk=false; if(night>.5&&z>hh-2.5&&fract(t*.7+r)<.5)c+=vec3(1.6,.08,.04)*exp(-abs(sd)*.5);}
#if MAP==1
  // observation tower on the north side of Seattle
  if(conif>.5){float De=(-224300.-xp)*dir,Xc=1350.*dir; if(De>20.&&De<30000.&&De<best){aim(De);float z=eye+v*De+K2*De*De-20.,q=abs(u*De-Xc),w=mix(9.,3.2,smoothstep(0.,110.,z))+smoothstep(110.,150.,z)*3.; float al=0.; if(z>0.&&z<150.&&q<w&&(q>w-2.6||q<1.6))al=1.; float ds=z>150.&&z<158.?21.*(1.-pow(abs(z-154.)/4.6,2.)*.5):z>=158.&&z<163.?11.:0.; if(q<ds)al=1.; if(z>=163.&&z<184.&&q<.7+De/F*.4)al=1.; if(al>0.){c=haze(L(.90,.89,.86)*(sunC*.55*max(-S.z,.25)+amb)+night*vec3(1.,.9,.7)*.35,fc,De*far);sk=false;}}}
#endif
#if VEH==0
  if(fly<.5&&deck<.5&&xp>-130.){for(int k=0;k<7;k++){float fk=float(k),xl=-20.-fk*5.5-3.*hs(vec2(fk,4.)),De=(xl-xp)*dir; if(De<1.2||De>best*1.03)continue; aim(De); float gy=at(De,0).y; if(at(De,0).x-gy>.05)continue; float z=eye+v*De+K2*De*De-gy,Y=u*De*dir; if(k<5&&conif>.5){float cy=floor(Y/17.+fk*.37),yc=(cy+.5-fk*.37)*17.+(hs(vec2(cy,fk))-.5)*8.,hL=2.+5.*hs(vec2(cy,fk+9.)),rr=.16+.30*hs(vec2(cy,fk+3.)),q=Y-yc; float zt=rr*(1.+.12*sin(q*1.7))*(1.-.35*abs(q)/hL),zz=z-.06*q*(hs(vec2(cy,fk+5.))-.5); if(hs(vec2(cy,fk+7.))>.42&&abs(q)<hL&&zz>-.05&&zz<zt*2.){float ny=(zz-zt)/zt; vec3 al=mix(L(.62,.58,.52),L(.44,.38,.32),ns(vec2(q*.8,zz*22.+cy)))*(.65+.5*ns(vec2(q*3.,zz*40.))); c=al*(sunC*clamp(.35+.55*ny+.2*S.y,.05,1.)+amb*(.65+.35*ny)); best=De; sk=false;}}
      if(k>=5||false){} }
    if(plc<1.5)for(int k=0;k<6;k++){float xl=-47.-float(k)*3.6,De=(xl-xp)*dir; if(De<.9||De>best*1.03||De>70.)continue; aim(De); float gy=at(De,0).y; if(at(De,0).x-gy>.05)continue; float z=eye+v*De+K2*De*De-gy,Y=u*De*dir,cl=ns(vec2(Y*.33,float(k)*5.)),H=(.25+1.05*cl*cl)*(abs(Y)<2.2?.15:1.),b=0.; if(z<0.||z>H)continue; for(int j=0;j<3;j++){float scx=11.+5.*float(j),q=(Y+z*z*.55*sin(t*1.7+Y*.5)*.35+z*(hs(vec2(floor(Y*scx),float(j)+float(k)))-.5)*.8)*scx,h=H*(.4+.7*hs(vec2(floor(q),float(j)*3.+float(k)))); if(z<h&&abs(fract(q)-.5)<.40*(1.-z/h)+.04)b=1.;} if(b>0.){vec3 g=mix(vec3(.36,.40,.18),vec3(.72,.70,.42),z/H*.8+.2*ns(vec2(Y*4.,2.))); c=leafy(g*(.55+.5*z/H),d,z/H,.9); best=De; sk=false;}}}
#endif
  // ---- a street of real-size buildings, with the side walls that show beside empty lots
  float Dw=sideB(8.5),xw=xp+dir*Dw,sg=sign(u)*dir; bool town=false;
#if VEH!=4&&MAP!=4
  if((hit<0.||Dw<hit)&&xw>tA&&xw<min(tB,-95.)&&fly<.5){float Sx=17.; for(int j=0;j<2;j++){float xs=j==0?xw:(floor(xw/Sx)+(dir>0.?1.:0.))*Sx+dir*.6; float bi=floor(xs/Sx),f=fract(xs/Sx),r=hs(vec2(bi,sg*3.+7.)),h=mix(3.4,tH,r*r*r); float Ds=j==0?Dw:(xs-dir*.6-xp)*dir; aim(max(Ds,.6)); if(j==1&&(Ds<1.||au*Ds<8.5||au*Ds>21.||Ds>(hit<0.?1e6:hit)))break; if(xs<tA||xs>min(tB,-95.))break; bool there=hs(vec2(bi,sg*5.+13.))>.16; float z=eye+v*Ds+K2*Ds*Ds-at(Ds,0).y; if(!there||(j==0&&f>.95))continue; float pr=0.; if(h<7.5&&z>h&&z<h+1.7&&j==0){pr=1.;} if(z>h+pr*1.7||z<at(Ds,0).x-at(Ds,0).y||z<0.)continue;
      vec3 al=mix(L(.88,.82,.72),mix(L(.74,.53,.42),L(.60,.70,.73),hs(vec2(bi,2.))),hs(vec2(bi,4.))); if(conif>.5&&h<9.)al=mix(mix(L(.58,.44,.33),L(.52,.58,.60),step(.45,hs(vec2(bi,2.)))),L(.86,.86,.83),step(.72,hs(vec2(bi,4.))))*(1.-.18*smoothstep(.12,.0,abs(fract(z*5.)-.5)*.4)); vec3 n=j==0?vec3(-sign(u),0.,0.):vec3(0.,0.,-1.); vec2 q=j==0?vec2(f*Sx,z):vec2(au*Ds,z);
      if(pr>0.){float k=(z-h)/1.7;vec3 rf=mix(L(.62,.28,.17),mix(L(.26,.28,.30),L(.34,.36,.30),hs(vec2(bi,8.))),conif)*(.55+.55*smoothstep(.0,.4,abs(fract(xw*2.6)-.5)*2.))*(.8+.35*ns(vec2(xw,z)*3.));c=haze(rf*(sunC*max(dot(normalize(vec3(-sign(u)*.5,.85,0.)),S),0.)+amb)*(1.-.0*k),fc,Ds*far);}
      else{c=wall(q,h,vec2(bi,sg),al,n,d,Ds,0.); if(z<2.6&&h>=7.5){float sf=step(.08,fract(q.x/5.6))*step(z,2.3);vec3 sh=mix(L(.12,.14,.16)*amb*2.,mix(vec3(1.,.72,.40),vec3(.8,.9,1.),hs(vec2(floor(q.x/5.6),bi)))*(.12+.9*night),.55+.45*ns(q*2.));c=mix(c,sh,sf*.9);} if(z>2.5&&z<2.9)c*=.45; c*=mix(.62,1.,smoothstep(0.,.7,z)); if(h<7.5)c*=mix(.55,1.,smoothstep(0.,.35,h-z)); c=haze(c,fc,Ds*far);} town=true; best=min(best,Ds); break;}}
#endif
  // ---- forest beside the road and the line
#if MAP<2
  float DT=1e6; if(plc<1.5&&eye-at(D0,0).y<70.&&!town&&!(at(D0,0).y<-.3&&at(150.,0).y<-.3&&at(560.,0).y<-.3)){sideB(12.); float s2=sign(u)*dir; bool done=false; vec3 tc=vec3(0.); float gust=mix(.6,2.4,rain);
    for(int r=0;r<2&&!done;r++){float Sx=mix(5.6,6.6,conif),rad=mix(5.6,6.8,conif),Yr=(r==0?mix(11.8,15.2,conif):mix(18.,23.,conif))+(s2>0.?roff:0.); float ix=ceil((xp*dir+max(sideB(Yr-rad-1.2),.8))/Sx);
      for(int j=0;j<7;j++){float sx=ix+float(j),Dt=sx*Sx-xp*dir,x=sx*Sx*dir; if(Dt>best*1.01||Dt>560.)break; aim(max(Dt,.6)); if(sign(u)*dir!=s2)continue; if(x>-58.||(x>tA-22.&&x<tB+25.&&!(conif>.5&&r>0)))continue;
        vec2 ky=vec2(sx,s2*3.+float(r)*17.+dir*7.); float h1=hs(ky),h2=hs(ky+57.),h3=hs(ky+91.),h4=hs(ky+133.),dy=au*Dt-Yr-(h1-.5)*2.4; if(abs(dy)>rad)continue; vec4 ga=at(Dt,0);
#if MAP==1&&REAL==1
        if(shore(x)>hs(ky+205.)){float ku=useAt(Dt,vec2(s2*Yr,x));if(ga.y<-.3||ku<.5||ku>4.5||hs(ky+199.)>(ku==1.?.96:.72))continue;float z=eye+v*Dt+K2*Dt*Dt-ga.y;vec4 hh=vec4(h1,h2,h3,h4);int pk=shrub(hs(ky+211.),r==0,x);vec2 hr=size(pk,hh,x);hr.x*=smoothstep(570.,470.,Dt);if(z>max(0.,ga.x-ga.y)&&plant(pk,dy*s2*dir+sin(t*1.25+h1*40.+z*.12)*.002*z*gust,z,hr.x,hr.y,hh,Dt/F,d,tc)){done=true;DT=Dt;break;}continue;}
#endif
        if(ga.y<-.3||!wood(Dt,vec2(s2*Yr,x)))continue; float z=eye+v*Dt+K2*Dt*Dt-ga.y,fw=Dt/F; if(z<0.||z<ga.x-ga.y)continue; dy*=s2*dir; dy+=sin(t*1.25+h1*40.+z*.12)*.0016*z*z*gust*.12;
        bool fir=conif>.5&&h4>.13; if(fir){float H=(24.+20.*h2*h2+3.*h1)*smoothstep(570.,470.,Dt),w=min((H-z)*mix(.17,.25,h4),4.0+2.0*h3)*smoothstep(-.05,.22,z/H-.05*h3); if(z>H)continue; float ph=(z+abs(dy)*mix(.35,.8,h4))/(.9+.035*(H-z))+h1*9.,tf=fract(ph),jag=.42+.58*(1.-tf)*(.55+.9*hs(vec2(floor(ph),step(0.,dy)+h1*50.))); float eg=abs(dy)-w*jag-(ns(vec2(dy*2.2+h1*40.,z*3.))-.5)*1.1*smoothstep(.0,3.,w)-(ns(vec2(dy*9.,z*11.))-.5)*.35*smoothstep(.12,.02,fw);
          if(eg<0.&&z>.6){tc=leafy(needle(vec2(dy,z)+h1*30.,h2*20.,(.50+.62*(1.-tf))*(.48+.80*smoothstep(.1,.95,z/H)),fw),d,z/H,smoothstep(-.9,0.,eg)); done=true;} else if(abs(dy)<.34-.007*z+fw*.4&&z<H*.75){tc=L(.27,.20,.15)*(.45+.9*ns(vec2(dy*9.,z*1.5)))*(sunC*clamp(-S.z+.2,.05,1.)*.6+amb*.8); done=true;}}
        else{float wild=smoothstep(-250.,-1300.,x),H=conif>.5?11.+7.*h2:mix(4.6,11.+9.*h2*h2+2.*h1,wild);
          if(h3>.80&&conif<.5){float hp=H*1.12,b=dy-.4*sin(z*.12+h1*9.); if(z<hp&&abs(b)<.12+fw*.4){tc=L(.52,.48,.40)*(.6+.45*step(.5,fract(z*1.6)))*(sunC*clamp(-S.z+.2,.05,1.)*.6+amb*.8); done=true;} vec2 e=vec2(dy-.4*sin(hp*.12+h1*9.),z-hp); float ra=length(e),an=atan(e.y,e.x),fr=abs(fract((an+ra*ra*.12*sign(e.x)+.05*sin(t*1.7+h1*20.+ra))*1.6+h1)-.5),lf=.5-.42*(1.-ra/2.7); if(ra<2.5&&fr>lf&&e.y>-1.8&&(fw>.03||ns(vec2(ra*9.,an*3.))>.22||fr>.485)){tc=leafy(mix(vec3(.08,.18,.05),vec3(.44,.55,.22),.5+.5*sin(an*7.)+.2*step(.485,fr)),d,1.,.8); done=true;}}
          else{float ty=h4,zc=H*mix(.60,.74,step(.72,ty)),ry=H*mix(.40,.24,step(.72,ty)),rx=mix(2.6,(3.1+1.9*h1)*mix(1.,1.28,step(.72,ty))*mix(1.,.72,step(ty,.2)),wild); vec2 q=vec2(dy,z); float e=length(vec2(dy/rx,(z-zc)/ry))+(ns(q*.62+h1*70.)-.5)*.55+(ns(q*2.1+h2*30.)-.5)*.24+(ns(q*7.)-.5)*.16*smoothstep(.15,.03,fw)+(ns(q*19.)-.5)*.10*smoothstep(.05,.01,fw);
            if(e<.93){float lz=(z-zc)/ry;tc=leafy(broad(q+h1*40.,h2*30.,fract(h1*7.3+h3),.40+.80*smoothstep(-.95,.75,lz)-.10*dy/rx,fw),d,.5+.5*lz,smoothstep(.45,.93,e)); done=true;} else if(z<H*(.16+.30*ns(vec2(x*.7+dy*.45,h2*9.))+.10*ns(vec2(dy*2.6,h1*50.)))*smoothstep(rad,rad*.62,abs(dy)+.8*ns(vec2(z*1.7,h1*30.)))){tc=leafy(broad(q+h2*60.,h1*30.,h3,.40+.45*z/(H*.4),fw),d,.25,.3); done=true;} else if((h2>.72||conif>.5)&&abs(dy-.05*z*(h3-.4))<.13+.06*conif+fw*.4&&z<zc){tc=L(.42,.37,.29)*(.5+.7*ns(vec2(dy*8.,z*2.)))*(sunC*clamp(-S.z+.2,.05,1.)*.6+amb*.8); done=true;}}}
        if(done){DT=Dt;break;}}}
    for(int k=0;k<4&&!done;k++){float Yk=(k==0?13.6:k==1?21.:k==2?36.:80.)+conif*4.+(s2>0.?roff:0.),Dt=sideB(Yk+1.2*sin(p.x*.013)); if(Dt>best*1.01||Dt>560.)break; if(sign(u)*dir!=s2)continue; float x=xp+dir*Dt; if(x>-58.||(x>tA-22.&&x<tB+25.&&!(conif>.5&&k>1)))continue; vec4 ga=at(Dt,0); if(ga.y<-.3||!wood(Dt,vec2(s2*(Yk+30.),x)))continue; float z=eye+v*Dt+K2*Dt*Dt-ga.y,fw=Dt/F/au,wild=smoothstep(-250.,-1300.,x),H=mix(mix(4.,14.,wild),30.,conif)*(k==0?mix(.62,.14,conif):.92+.1*float(k))*smoothstep(0.,.10,woodF(Dt,vec2(s2*(Yk+30.),x))),co=0.;
#if MAP==1&&REAL==1
      co=shore(x);H*=mix(1.,k==0?.70:.24+.03*float(k),co);
#endif
      if(z<0.||z>H*1.4||z<ga.x-ga.y)continue;
      vec2 q=vec2(x,z)+float(k)*17.*s2; if(conif>.5&&k>0&&co<.5){float Sx=6.4,i=floor(q.x/Sx),f=(fract(q.x/Sx)-.5)*Sx,h1=hs(vec2(i,s2+float(k))),h=H*(.70+.55*h1),w=min((h-z)*.24,3.6),tf=fract((z+abs(f)*.5)/1.7+h1*5.); if(abs(f)<w*(.6+.45*(1.-tf))){tc=leafy(needle(q,h1*20.,(.30+.65*z/h)*(.6+.4*(1.-tf)),fw),d,z/h*.8,.2);done=true;} else if(z<h*.55){tc=L(.06,.08,.055)*(1.+.9*ns(q))*amb*1.4;done=true;}}
      else{float top=H*(.50+.68*fb(vec2(q.x*.16,s2*5.+float(k)*3.))+.10*ns(vec2(q.x*1.6,3.))); if(z<top){tc=leafy(broad(q,float(k)*9.,hs(vec2(floor(q.x/7.),s2)),(k==0?.62:.34)*(.45+.75*z/top),fw),d,.35*z/top,.1); if(co>0.){float al=smoothstep(.46,.58,ns(vec2(q.x*.045,float(k)*3.+s2)));tc=mix(tc,mix(tc*vec3(1.15,1.12,.80)*1.25,L(.40,.31,.31)*(.35+.9*ns(q*vec2(3.5,1.1)))*(sunC*.40+amb*.9),al),co);} done=true;}} DT=Dt;}
    if(done){tc+=tc*beam(vec2(u,v),DT)*2.2; c=haze(tc,fc,DT*far); best=min(best,DT); sk=false;}
    // tall grass and ferns on the verge, close to you
    if(deck<.5&&fly<.5&&!(s2>0.&&roff>1.))for(int k=0;k<2;k++){float Yk=(k==0?mix(6.3,7.3,conif):mix(8.2,9.6,conif)),Dt=sideB(Yk); if(Dt>45.||Dt>best||sign(u)*dir!=s2)continue; float x=xp+dir*Dt; if(x>-62.||x>tA-14.&&x<tB+20.||x<=tA&&at(Dt,0).y>45.&&false)continue; vec4 ga=at(Dt,0); float z=eye+v*Dt+K2*Dt*Dt-ga.y; if(z<0.||z>1.3||z<ga.x-ga.y)continue; float cl=ns(vec2(x*.45,s2+float(k)*5.)),H=(.28+.85*cl*cl)*(k==0?.7:1.2),b=0.,co=0.,fern=0.;
#if MAP==1&&REAL==1
      co=shore(x);H*=1.+.55*co*float(k);fern=co*deep(x)*smoothstep(.42,.55,ns(vec2(x*.31,s2+7.)))*float(k);
#endif
      for(int j=0;j<3;j++){float sc=7.+4.*float(j),q=(x+(z*z*.5+.0)*(hs(vec2(floor(x*sc),float(j)))-.5)*1.6+.10*z*sin(t*2.+x*.6)*gust)*sc,h=H*(.45+.75*hs(vec2(floor(q),float(j)+s2*9.))); if(z<h&&abs(fract(q)-.5)<.42*(1.-z/h)+.03)b=1.+.3*float(j);} if(b>0.){vec3 g=mix(vec3(.20,.30,.09),vec3(.60,.62,.28),z/H*.8+.2*ns(vec2(x*3.,2.)))*mix(1.,.85,conif); g=mix(g,mix(vec3(.34,.33,.17),vec3(.86,.76,.52),z/H*.85+.25*(ns(vec2(x*5.,2.))-.4)),co*.9); g=mix(g,mix(vec3(.14,.17,.06),vec3(.42,.46,.18),z/H),fern); c=haze(leafy(g*(.55+.5*z/H),d,z/H,.9),fc,Dt*far)+0.*b; best=Dt;}}}
#endif
#if MAP==1&&VEH!=4
  if(conif>.5&&fly<.5&&!town){float Dm=min(best,1400.); aim(Dm); float zm=eye+v*Dm+K2*Dm*Dm-at(min(Dm,1300.),0).y; float mf=(1.-exp(-Dm/520.))*exp(-max(0.,zm-2.)/13.)*(.35+.9*fb(vec2(u*3.+xp*.002+t*.02,v*9.+Dm*.002)))*mix(.42,.75,rain)*smoothstep(-60.,-400.,xp); c=mix(c,fc*.92+sunC*.05*pow(max(dot(d,S),0.),3.),clamp(mf,0.,.7));}
#endif
#if REAL==1
  if(eye-at(D0,0).y<170.&&!(deck<.5&&eye<at(D0,0).x)){vec3 q;float De; if(rfield(K2,d,min(best*1.015,900.),q,De)){c=haze(q,fc,De*far);best=De;sk=false;}}
#if MAP==1&&VEH!=4
  // the tsunami sirens of the coast: a tall pole with a stack of round horns
  if(xp<200.&&xp>-9500.)for(int k=0;k<3;k++){float x=k==0?-880.:k==1?-3900.:-7300.,Dt=(x-xp)*dir;if(Dt<2.||Dt>best*1.02||Dt>1600.)continue;aim(Dt);vec4 ga=at(Dt,0);float dx=u*Dt*dir+(roff>1.?7.5:10.),z=eye+v*Dt+K2*Dt*Dt-ga.y,fw=Dt/F;if(z<max(0.,ga.x-ga.y)||z>15.2)continue;float a=abs(dx),st=fract((z-10.6)/.58);bool horn=z>10.6&&z<14.7;if(a<.17+fw*.3||horn&&a<(st<.42?.78:.30)+fw*.2){vec3 al=horn&&a>.17?L(.62,.62,.58)*(st<.42?.55+.9*st:.45):L(.46,.40,.34)*(.7+.4*ns(vec2(dx*9.,z*2.)));c=haze(al*(sunC*(.35-dx*.3*dir)+amb),fc,Dt*far);best=Dt;sk=false;}}
#endif
#elif MAP>1
  if(plc>1.5&&eye-at(D0,0).y<170.&&!(deck<.5&&eye<at(D0,0).x)){vec3 q;float De; if(field(K2,d,min(best*1.015,900.),q,De)){c=haze(q+q*beam(vec2(u,v),De),fc,De*far);best=De;sk=false;}
    // stands of dry reeds beside the marsh road
    if(plc<2.5){for(int k=0;k<6;k++){float fk=float(k),Yk=16.5+fk*fk*2.6+fk*3.,Dk=sideB(Yk),aw=au; if(Dk>best||Dk>700.)break; float x=xp+dir*Dk; if(bio(x)!=2.)continue; vec4 ga=at(Dk,0); float z=eye+v*Dk+K2*Dk*Dk-ga.y,fw=Dk/F/aw,sd=sign(u)*dir; if(z<max(0.,ga.x-ga.y))continue; float cl=ns(vec2(x*.11,fk*7.+sd)),H=.9+1.5*cl*cl; if(z>H*1.2)continue; float b2=0.; for(int j=0;j<3;j++){float sc=6.+5.*float(j),qq=(x+z*z*.10*sin(t*1.3+x*.3)+z*(hs(vec2(floor(x*sc),fk+float(j)))-.5)*.35)*sc,hh2=H*(.55+.65*hs(vec2(floor(qq),fk*3.+float(j)))); if(z<hh2&&abs(fract(qq)-.5)<.44*(1.-z/hh2)+.05)b2=1.;} b2=mix(b2,step(z,H*(.7+.4*ns(vec2(x*1.9,fk)))),smoothstep(.05,.14,fw)); if(b2>.5){vec3 g3=mix(L(.42,.40,.18),mix(L(.78,.64,.42),L(.60,.50,.30),ns(vec2(x*.7,fk))),smoothstep(.0,.75,z/H))*(.45+.55*z/H+.35*(ns(vec2(x*9.,z*1.5))-.5)*2.*smoothstep(.12,.02,fw)); c=haze(g3*(sunC*(.35+.45*max(-S.z,0.)+.5*pow(max(dot(d,S),0.),4.))+amb),fc,Dk*far);best=Dk;sk=false;}}}
#if MAP==4
    jmarks(K2,d,far,fc,best,c,sk);
#endif
    // wooden poles and wires
    float PX=11.4;
#if REAL==1
    if(roff>1.)PX=-4.6;
#endif
    if(plc>2.5&&bio(xp+dir*30.)!=5.&&!(plc>3.5&&(bio(xp+dir*30.)==10.||bio(xp+dir*30.)==11.))){vec3 li=sunC*.45+amb; for(int k=6;k>=0;k--){float Sx=plc>3.5?31.:46.,ix=dir>0.?ceil((xp+1.)/Sx)+float(k):floor((xp-1.)/Sx)-float(k),x=ix*Sx,Dt=(x-xp)*dir; if(Dt<1.5||Dt>best*1.02||x>-160.)continue; aim(Dt); float bb=bio(x); if(bb==5.||bb==7.||bb==10.||bb==11.)continue; vec4 ga=at(Dt,0); float dx=u*Dt*dir-PX,z=eye+v*Dt+K2*Dt*Dt-ga.y,fw=Dt/F; if(z<max(0.,ga.x-ga.y))continue; float H=12.6; if((z<H&&abs(dx)<.15+fw*.35)||(abs(z-H+.9)<.08+fw*.3&&abs(dx)<1.35)||(z>H-.8&&z<H-.45&&abs(abs(dx)-1.15)<.06+fw*.3)){c=haze((plc>3.5?L(.60,.59,.56):L(.47,.33,.24))*(.6+.5*ns(vec2(dx*9.,z*1.5)))*(.85+dx*1.2)*li,fc,Dt*far);best=min(best,Dt);sk=false;}}
      float Dw3=sideD(PX*dir),X=u*dir; if(Dw3<400.&&X*PX>1e-4)for(int k=0;k<(plc>3.5?6:3);k++){float kr=floor(float(k)/3.)*1.7; float Dl=(PX+(mod(float(k),3.)-1.)*1.15)/X,x=xp+dir*Dl; if(Dl>best||Dl>300.||x>-160.||bio(x)==5.||bio(x)==7.||bio(x)==10.||bio(x)==11.)continue; float z=eye+v*Dl-at(Dl,0).y+kr,fw=Dl/F/max(abs(X),.02),sag=.8*(1.-pow(2.*fract(x/(plc>3.5?31.:46.))-1.,2.)); c=mix(c,vec3(.015)+amb*.03,clamp(1.-abs(z-(12.0-sag))/(fw*.7+.012),0.,1.)*min(1.,.05/fw+.05)*smoothstep(300.,130.,Dl));}}
    // lifeguard hut on the sand
    if(plc<3.5&&xp>-140.){vec2 hc=vec2(plc<2.5?-13.:15.,-34.); float gy=at(max(1.,(hc.y-xp)*dir),0).y+.1; aim(max(1.,(hc.y-xp)*dir)); vec3 ro=vec3(-hc.x,eye-gy,xp-hc.y),rd2=vec3(u*dir,v,dir),n,n2,n3; vec3 a1=plc<2.5?L(.95,.55,.62):L(.55,.74,.86),a2=plc<2.5?L(.98,.86,.35):L(.90,.92,.92); float h1=hull(ro,rd2,vec2(1.45),1.7,3.9,.0001,0.,n),h2=hull(ro,rd2,vec2(2.05),3.9,4.0,.38,0.,n2),h3=hull(ro,rd2,vec2(2.2),1.5,1.7,.0001,0.,n3),bh=1e6; vec3 al=vec3(0.),nn=vec3(0.); if(h1>0.){bh=h1;al=a1;nn=n;vec3 q2=ro+rd2*h1;float s1=abs(n.x)>.5?q2.z:q2.x;if(q2.y>2.6&&q2.y<3.5&&abs(s1)<.95)al=L(.10,.14,.17);else if(fract(q2.y*3.4)<.10)al*=.75;} if(h2>0.&&h2<bh){bh=h2;al=a2;nn=n2;} if(h3>0.&&h3<bh){bh=h3;al=L(.80,.78,.72);nn=n3;} for(int k=0;k<4;k++){vec2 lg=vec2(k<2?-1.7:1.7,(k==0||k==2)?-1.7:1.7),cc=hc+lg; float Dk=(cc.y-xp)*dir; if(Dk>.8&&Dk<bh){float z=eye+v*Dk-gy; if(z>0.&&z<1.6&&abs(u*Dk*dir-cc.x)<.10){bh=Dk;al=L(.72,.68,.60);nn=vec3(0.,0.,-dir);}}} if(bh<best*1.02){nn.xz*=dir;c=haze(al*(sunC*max(dot(nn,S),0.)+amb*(.75+.25*nn.y)),fc,bh*far);best=bh;sk=false;}}
  }
#endif
#if VEH!=4&&MAP!=4
  // palms and firs along the street and the top of the beach
  if(fly<.5)for(int k=7;k>=0;k--){float Sx=23.,ix=dir>0.?ceil((xp+1.5)/Sx)+float(k):floor((xp-1.5)/Sx)-float(k),tx=ix*Sx,Dt=(tx-xp)*dir; if(tx>-48.||tx<tA||Dt<1.5||Dt>best*1.02)continue; aim(Dt);
    for(int s=0;s<2;s++){float g2=s==0?-1.:1.,rr=hs(vec2(ix,g2+5.)); if(rr<.2)continue; float Yt=g2*(6.6+rr*.5),dy=u*Dt-Yt,z=eye+v*Dt+K2*Dt*Dt-at(Dt,0).y,H=mix(6.5+4.*rr,14.+9.*rr,conif),fw=Dt/F; vec3 tc; float al=0.;
      if(conif<.5){float bend=(.5*sin(t*.7+ix)+rain*(.8+.5*sin(t*2.1+ix*3.)))*pow(max(z,0.)/H,2.)+(rr-.5)*z*.12; float q0=dy-bend; if(z>0.&&z<H&&abs(q0)<.17-.006*z+fw*.3){al=1.;tc=L(.46,.38,.30)*(.6+.5*step(.5,fract(z*3.)))*(.75+q0*2.*dir)*(sunC*.45+amb);}
        vec2 q=vec2(dy-bend,z-H); float ra=length(q),an=atan(q.y,q.x),dr=ra*ra*.10,fr2=abs(fract((an+dr*.35*sign(q.x)+.04*sin(t*2.+ra*2.+ix))*1.75+rr)-.5); if(ra<3.2&&q.y>-2.4+.2*ra&&fr2>.5-.44*(1.-ra/3.4)-.05&&q.y<1.9&&(fw>.025||fr2>.48||ns(vec2(ra*11.,an*5.))>.25)){al=1.;tc=leafy(mix(vec3(.10,.24,.07),vec3(.44,.58,.20),ns(vec2(an*9.,ra*5.))*.6+.25*step(0.,q.y)+.2*step(.48,fr2)),d,.9,.7);}
      }else{float ph=(z+abs(dy)*.55)/(.55+.03*(H-z))+rr*9.,tf=fract(ph),w=(H-z)*.22*(.52+.5*(1.-tf)*(.6+.8*hs(vec2(floor(ph),step(0.,dy)+rr*50.))))+(ns(vec2(dy*3.+rr*40.,z*4.))-.5)*.6; if(z>1.2&&z<H&&abs(dy)<w){al=1.;tc=leafy(needle(vec2(dy,z)*1.4+rr*30.,rr*20.,(.55+.55*(1.-tf))*(.55+.65*z/H),fw),d,z/H,smoothstep(.8,0.,w-abs(dy)));} else if(z>0.&&z<=1.4&&abs(dy)<.2){al=1.;tc=L(.27,.20,.14)*(amb+sunC*.3);}}
      if(z<at(Dt,0).x-at(Dt,0).y)al=0.; if(al>0.){c=haze(tc,fc,Dt*far);best=min(best,Dt);sk=false;}}}
#endif
#if MAP<3&&VEH==0
  // guard rail, lamp posts and power lines of the Bertioga road
  if(conif<.5&&plc<2.5&&deck<.5&&eye-at(D0,0).y<70.){vec3 li=sunC*.45+amb; {float Dg=sideD(6.5*dir),X=au,x=xp+dir*Dg; if((hit<0.||Dg<hit*1.01)&&x<tA-25.&&Dg<900.){vec4 ga=at(Dg,0); float z=eye+v*Dg+K2*Dg*Dg-ga.y,fw=Dg/F; if(ga.y<45.&&z>ga.x-ga.y){float pf=sin((z-.44)/.32*9.4248); if(z>.44-fw*.3&&z<.76+fw*.3)c=mix(c,(L(.36,.37,.39)*(.55+.45*pf)*li+sky(normalize(vec3(-d.x,.25+.3*pf,d.z)),false)*.22)*(.85+.3*ns(vec2(x*.7,2.))),min(1.,.35/fw)); else if(z>0.&&z<.5&&fract(x/4.)<.035+fw/X*.05)c=L(.50,.48,.44)*li; if(z>0.&&z<.78)best=min(best,Dg);}}
      float Dl=sideD(7.6*dir); x=xp+dir*Dl; if(x<tA-25.&&Dl<260.&&at(Dl,0).y<45.){float z=eye+v*Dl+K2*Dl*Dl-at(Dl,0).y,fw=Dl/F,sag=.55*(1.-pow(2.*fract(x/38.)-1.,2.)); for(int k=0;k<3;k++)c=mix(c,vec3(.012,.013,.016)+amb*.02,clamp(1.-abs(z-(9.6-.38*float(k)-sag))/(fw*.75+.012),0.,1.)*min(1.,.05/fw+.05)*smoothstep(260.,120.,Dl));}}
    for(int k=5;k>=0;k--){float Sx=38.,ix=dir>0.?ceil((xp+1.)/Sx)+float(k):floor((xp-1.)/Sx)-float(k),x=ix*Sx,Dt=(x-xp)*dir; if(x>tA-25.||Dt<1.5||(hit>0.&&Dt>hit*1.02))continue; aim(Dt); vec4 ga=at(Dt,0); if(ga.y>45.)continue; float dx=(u*Dt)*dir-7.6,z=eye+v*Dt+K2*Dt*Dt-ga.y,fw=Dt/F; if(z<ga.x-ga.y||z<0.)continue; float al=0.; vec3 tc=L(.44,.40,.35)*(.65+.45*ns(vec2(dx*9.,z)))*(.8+dx*1.6)*li;
      if(z<9.8&&abs(dx)<.15+fw*.35)al=1.; float s=clamp(-dx/3.2,0.,1.),ay=7.4+1.7*(1.-(1.-s)*(1.-s)); if(dx<0.&&dx>-3.2&&abs(z-ay)<.06+fw*.4){al=1.;tc=L(.70,.72,.74)*li;} if(dx<-2.6&&dx>-3.7&&abs(z-9.08)<.10+fw*.3){al=1.;tc=mix(L(.82,.84,.85)*li,vec3(3.,2.1,1.1),night);} if(abs(dx)<.9&&abs(z-9.5)<.07+fw*.2)al=1.; if(al>0.){c=haze(tc,fc,Dt*far);best=min(best,Dt);sk=false;} c+=night*vec3(1.,.68,.34)*.5*exp(-length(vec2(dx+3.15,z-9.0))*1.3);}}
#endif
#if VEH==0&&BRG
//#include footbridge
#endif
  // ---- the deck you travel on: road or rails, shaded like everything else
  float base=-dk,Dd=1e6; for(int i=0;i<(bn>0&&bf.z!=0.?3:1);i++){aim(min(Dd,5000.)); float q=v*v-4.*K2*dk; Dd=v<0.&&q>0.?2.*dk/(-v+sqrt(q)):1e6;} aim(Dd); vec3 dli=sunC*max(S.y,.05)+amb;
#if VEH>0&&VEH<4
  if(deck>.5){float xs=xp+dir*Dd,W2=deck>1.5&&deck<2.5?5.9:5.6,X=u*Dd,fw=Dd/F; float lim=min(best*1.0,min(deckEnd,Dp>0.?Dp:1e6)); bool wetc=hit>0.&&hit<Dd&&at(hit,0).x>eye-dk&&at(hit,0).x-at(hit,0).y>.05; if(hit>0.&&!wetc)lim=max(lim,min(deckEnd,Dp>0.?Dp:1e6)); if(wetc)lim=min(lim,hit);
    if(Dd<lim&&abs(X)<W2){vec3 al; float gl=0.,gr=ns(vec2(X,xs)*2.1)*.5+ns(vec2(X,xs)*9.)*.5,bl=clamp(spd*.018,0.,3.),fin=smoothstep(.05,.008,fw)*exp(-bl*1.5);
      if(deck>1.5&&deck<2.5){al=L(.36,.36,.375)*(.82+.20*fb2(vec2(X*.8,xs*.05))+.34*(ns(vec2(X,xs)*24.)-.5)*fin);
#if MAP==1&&REAL==1
        al*=1.-.42*shore(xs);
#endif
        al*=1.-.15*smoothstep(.55,.0,abs(abs(fract(X/3.6+.5)-.5)*3.6-.85)); al*=1.-.10*smoothstep(.4,.0,abs(fract(X/3.6+.5)-.5)*3.6); float jn=abs(fract(xs/30.)-.5)*30.; al*=1.-.5*smoothstep(.10+fw,.02,jn)*exp(-bl); al=mix(al,al*.6,smoothstep(.70,.74,ns(vec2(X*.35,xs*.06)))*.5); float lw=.075+fw*.5; float wr=.70+.30*step(.3,ns(vec2(X*14.,xs*5.))); al=mix(al,L(.93,.93,.90),(1.-smoothstep(lw*.8,lw*1.25,abs(abs(X)-5.0)))*min(1.,.15/fw)*wr); al=mix(al,L(.93,.93,.90),(1.-smoothstep(lw*.8,lw*1.25,abs(abs(X)-1.8)))*min(1.,.15/fw)*wr*mix(step(fract(xs/12.),.34),.34,clamp(bl/2.5,0.,1.))); gl=.10+.5*rain;}
      else{al=L(.66,.64,.59)*(.70+.30*fb2(vec2(xs*.12,X))+.25*(gr-.5)*fin); float ax=abs(X); if(deck<1.5){vec3 bal=L(.45,.42,.38)*(.35+.9*ns(vec2(X,xs)*13.))*(.7+.5*gr); al=mix(bal,al,smoothstep(2.0,2.15,ax)); float sl=mix(step(abs(fract(xs/.62)-.5),.21),.42,clamp(bl*1.5+fw*3.,0.,1.)); al=mix(al,L(.62,.60,.56)*(.75+.3*gr),sl*step(ax,1.35)); float rl2=smoothstep(.075+fw*.4,.035,abs(ax-.76)); al=mix(al,mix(L(.34,.24,.18),L(.78,.78,.77),smoothstep(.045+fw*.3,.02,abs(ax-.76))),rl2); gl=rl2*1.2*smoothstep(.05+fw*.3,.02,abs(ax-.76));}
        else{float gd=step(1.45,ax)*step(ax,2.7); al=mix(al,L(.80,.81,.80)*(.8+.2*gr),gd); al=mix(al,L(.30,.34,.40),gd*mix(step(.5,fract(xs/1.35)),.5,clamp(bl,0.,1.))*.8); al*=1.-.5*smoothstep(.12,.0,abs(ax-1.45)); gl=gd*.12;} al*=1.-.35*smoothstep(.5,0.,abs(ax-5.2)); }
      float sh=0.; {float lat=S.x/max(S.y,.08)*dir; vec2 q=vec2(X*.13+lat*.4,xs*.16); sh=smoothstep(.50,.66,fb2(q+3.))*step(-70000.,0.)*(1.-smoothstep(0.,.5,S.y-.62))*.0; if(eye-at(D0,0).y<18.&&at(Dd,0).y>-.3&&xs<tA-25.&&(plc<1.5||bio(xs)==3.))sh=smoothstep(.46,.60,fb(vec2(X*.14+3.,xs*.22))+.045*(abs(X)-4.))*.85*smoothstep(900.,150.,Dd);}
      vec3 k=al*(sunC*max(S.y,.05)*(1.-sh)+amb)+al*beam(vec2(u,v),Dd); vec3 rn=normalize(vec3((ns(vec2(X,xs)*5.+t*5.*rain)-.5)*.10,1.,(ns(vec2(X,xs)*5.3+9.)-.5)*.10)),r=reflect(d,rn); r.y=abs(r.y); float wt=clamp(gl+rain*smoothstep(.40,.66,fb2(vec2(X*.4,xs*.14)+5.))*.6,0.,1.); k=mix(k*(1.-.35*rain),sky(r,false),wt*(.05+.80*pow(1.-max(-d.y,0.),6.)));
      if(night>.5&&deck>1.5&&deck<2.5){float lp=(fract(xs/40.)-.5)*40.;k+=al*vec3(1.,.70,.38)*1.5*exp(-lp*lp/90.)+vec3(1.,.70,.38)*rain*.25*exp(-abs(lp)*.3)*exp(-abs(abs(X)-4.)*1.2);} c=haze(k,fc,Dd*far); best=Dd; sk=false;}
    float ph=(deck>1.5&&deck<2.5?.88:deck>2.5?1.25:.75)*(MAP==1&&REAL==1?.4:1.),xe=deck>2.5?5.2:W2,Db=sideB(xe); float zb=v*Db+dk+K2*Db*Db; if(zb>0.&&zb<ph&&Db<min(deckEnd,Dp>0.?Dp:1e6)&&(Db<best||(hit>0.&&!wetc&&Db<1e5&&Db<best*1e3&&best==hit))){float xs=xp+dir*Db,fw=Db/F/au; vec3 n=vec3(-sign(u),deck<2.5?.35:0.,0.); n=normalize(n); vec3 al=L(.68,.66,.61)*(.62+.40*fb2(vec2(xs*.10,zb*1.6))+.12*ns(vec2(xs,zb)*7.)*exp(-spd*.03)); al*=1.-.40*smoothstep(.5,.85,ns(vec2(xs*.7,zb*.35)))*smoothstep(ph,0.,zb); al*=1.-.55*smoothstep(.06+fw,.0,abs(fract(xs/6.)-.5)*6.)*exp(-spd*.02); if(deck>2.5)al=mix(al,L(.42,.46,.50),step(.25,zb)*step(zb,1.05)*mix(step(.12,fract(xs/2.7)),.88,clamp(spd*.01,0.,1.))*.7); float rf=smoothstep(.10,.03,abs(fract(xs/12.)-.5)*12.)*smoothstep(.06,.02,abs(zb-.62)); vec3 k=al*(sunC*max(dot(n,S),0.)+amb*(.7+.3*zb/ph))+al*beam(vec2(u,v),Db)+vec3(1.,.55,.1)*rf*(.15+beam(vec2(u,v),Db)*2.); k*=mix(.65,1.,smoothstep(0.,.2,zb)); k=mix(k,k*1.25,smoothstep(ph-.05,ph,zb)); c=haze(k,fc,Db*far); best=Db; sk=false;}
    // lamp posts on the road deck, catenary masts over the rails
    float Sx=deck>1.5&&deck<2.5?40.:50.; if(deck<2.5)for(int j=7;j>=0;j--){float ix=dir>0.?ceil((xp+.6)/Sx)+float(j):floor((xp-.6)/Sx)-float(j),Dt=(ix*Sx-xp)*dir; if(Dt>min(deckEnd,Dp>0.?Dp:1e6)||(wetc&&Dt>hit))continue; aim(max(Dt,.6)); float X=u*Dt,z=v*Dt+dk+K2*Dt*Dt,fw=Dt/F,ax=abs(X); if(z<0.)continue; float al=0.; vec3 tc=L(.55,.57,.59)*(sunC*.45+amb); float cov=1.;
      if(deck>1.5){float q=ax-6.15; if(z<8.6&&abs(q)<.09+fw*.35){al=1.;tc*=.75+q*3.;cov=min(1.,.18/fw+.25);} float s=clamp((6.15-ax)/2.4,0.,1.); if(ax<6.15&&ax>3.75&&abs(z-(8.5+.6*s*(2.-s)*.8))<.05+fw*.35)al=1.; if(ax<4.35&&ax>3.45&&abs(z-8.97)<.08+fw*.3){al=1.;tc=mix(tc,vec3(3.4,2.4,1.3),night);} c+=night*vec3(1.,.68,.34)*.55*exp(-length(vec2(ax-3.9,z-8.9))*1.1)*step(Dt,best*1.5);}
      else{float q=ax-5.0; if(z<7.9&&abs(q)<.13+fw*.35){al=1.;tc*=.7+.4*step(.5,fract(z*1.2+q*2.));cov=min(1.,.26/fw+.25);} if(ax<5.1&&abs(z-7.7)<.10+fw*.35){al=1.;tc*=.8;} if(ax<5.&&z>6.9&&z<7.7&&abs(fract(ax*1.1+z*1.1)-.5)<.07+fw*.5&&fw<.1)al=1.;}
      if(al>0.){c=mix(c,haze(tc,fc,Dt*far),cov);sk=false;if(cov>.4)best=Dt;}}
    aim(20.); if(deck<1.5&&v>0.){float zc=(6.0-dk),Dc=zc/max(v,1e-4); aim(Dc); float X=u*Dc,fw=Dc/F; if(zc>0.&&Dc<min(deckEnd,Dp>0.?Dp:1e6)&&Dc<900.)c=mix(c,vec3(.02)+amb*.03,clamp(1.-abs(X)/(fw*.7+.012),0.,1.)*min(1.,.04/fw+.05));}
    // tunnel mouth: concrete face, arch, first lamps inside
    if(Dp>0.&&Dp<4000.&&!(wetc&&hit<Dp)){aim(Dp);float X=u*Dp,z=v*Dp+dk+K2*Dp*Dp,Rr=deck>1.5&&deck<2.5?5.75:4.6,zc=deck>1.5&&deck<2.5?3.:4.; float q=length(vec2(X,max(z-zc,0.))),in1=step(z,zc)*step(abs(X),Rr)+step(zc,z)*step(q,Rr); float tp=zc+Rr+3.2-.02*X*X; if(z>-1.&&z<tp&&abs(X)<17.){float fw=Dp/F; vec3 al=L(.66,.64,.58)*(.62+.42*fb2(vec2(X,z)*.35)+.10*ns(vec2(X,z)*4.)); al*=1.-.42*smoothstep(.45,.8,ns(vec2(X*1.1,z*.10)))*smoothstep(0.,tp,z); al*=1.-.45*smoothstep(.05+fw,.01,min(abs(fract(X/3.4)-.5)*3.4,abs(fract(z/2.6)-.5)*2.6)); al=mix(al,L(.22,.33,.14),smoothstep(.55,.75,fb2(vec2(X*.6,z*.5)+t*0.))*smoothstep(tp-3.,tp,z)*.8); float rim=smoothstep(Rr+.75,Rr+.55,q)*step(Rr,q)*step(zc-.0,z)+step(z,zc)*step(abs(X),Rr+.65)*step(Rr,abs(X)); al=mix(al,L(.86,.84,.78),rim*.8);
        vec3 k=al*(sunC*max(-S.z,.06)+amb)+al*beam(vec2(u,v),Dp); if(in1>.5){k=vec3(.006,.006,.007); for(int j=1;j<9;j++){float De=Dp+float(j)*12.-4.; vec2 e=vec2(abs(u*De)-Rr+.1,v*De+dk+K2*De*De-5.3); k+=vec3(1.,.74,.42)*(exp(-dot(e,e)*2.2)*1.4+.035*exp(-length(e)*.7));} k+=amb*L(.4,.4,.4)*.25*smoothstep(2.2,0.,z);} c=haze(k,fc,Dp*far); best=min(best,Dp); sk=false;}}
    // station: platforms, columns and a canopy
    if(sB>sA&&deck!=2.){float D1=dir>0.?sA-xp:xp-sB,D2=dir>0.?sB-xp:xp-sA; if(D2>1.&&D1<2500.){float hp=1.05,ro=5.4; vec3 li=sunC*.28+amb*1.05+vec3(1.,.93,.80)*(.10+.75*night); float Dq=sideB(1.95),zq=v*Dq+dk+K2*Dq*Dq; if(Dq>D1&&Dq<D2&&zq>0.&&zq<hp&&Dq<=max(best,Dq)){c=haze(L(.60,.58,.54)*(.6+.4*ns(vec2(xp+dir*Dq,zq)*3.))*li*.7,fc,Dq*far);sk=false;}
        aim(20.); float Dt=v<0.?(dk-hp)/-v:-1.; if(Dt>0.)aim(Dt); if(dk>hp&&Dt>max(D1,.3)&&Dt<D2){float X=abs(u*Dt),xs=xp+dir*Dt; if(X>1.95&&X<7.2){vec3 al=L(.66,.65,.62)*(.8+.25*ns(vec2(X,xs)*2.))*(1.-.25*smoothstep(.03+Dt/F,.0,min(abs(fract(xs)-.5),abs(fract(X)-.5)))); al=mix(al,L(.95,.76,.12),step(2.25,X)*step(X,2.65)); al=mix(al,L(.9,.9,.88),step(X,2.1)); vec3 r=reflect(d,vec3(0.,1.,0.)); c=haze(al*li+.10*vec3(1.,.95,.85)*smoothstep(.35,.5,abs(fract(xs/6.)-.5))*smoothstep(1.4,.2,abs(X-4.6)),fc,Dt*far);sk=false;}}
        float Dw2=sideB(7.2),zw=v*Dw2+dk+K2*Dw2*Dw2; if(Dw2>D1&&Dw2<D2&&zw>hp&&zw<ro){float xs=xp+dir*Dw2; vec3 al=mix(L(.86,.85,.82),L(.72,.16,.14),step(2.2,zw-hp)*step(zw-hp,2.7)); al*=.8+.25*ns(vec2(xs,zw)*1.5); float gw=step(.9,zw-hp)*step(zw-hp,2.1)*step(.10,fract(xs/4.)); vec3 k=mix(al*li,sky(normalize(vec3(-d.x,.2,d.z)),false)*.35+L(.2,.25,.28)*li,gw); c=haze(k,fc,Dw2*far);sk=false;}
        for(int j=9;j>=0;j--){float Sx=10.,ix=dir>0.?ceil((xp+.4)/Sx)+float(j):floor((xp-.4)/Sx)-float(j),Dc=(ix*Sx-xp)*dir; if(Dc<D1||Dc>D2)continue; aim(max(Dc,.6)); float X=abs(u*Dc),z=v*Dc+dk+K2*Dc*Dc; if(abs(X-4.6)<.16+Dc/F*.3&&z>hp&&z<ro){c=haze(L(.82,.83,.84)*li*(.7+(X-4.6)*1.6),fc,Dc*far);sk=false;} float w=length(vec2(abs(X-4.6)-1.0,0.)); for(int m=0;m<2;m++){vec2 pi=vec2(ix,sign(u)*3.+float(m)*7.); float r1=hs(pi); if(r1<.35)continue; float hP=1.58+.26*hs(pi+5.),Xp=2.9+3.4*hs(pi+9.),De=Dc+float(m)*4.3*dir*dir,q=abs(u)*De-Xp,zz=(v*De+dk+K2*De*De-hp)/hP; if(De>D2||zz<0.||zz>1.01||abs(q)>.34)continue; float al=0.; vec3 cl=mix(mix(L(.16,.22,.40),L(.72,.70,.66),hs(pi+2.)),mix(L(.62,.18,.16),L(.20,.24,.22),hs(pi+4.)),step(.5,hs(pi+6.))); float ph=r1*6.28;
          if(zz<.48){float lg=.075+.02*zz; if(abs(abs(q)-.085-.02*(1.-zz))<lg){al=1.;cl=mix(L(.12,.14,.20),L(.30,.28,.26),hs(pi+8.));if(zz<.04)cl=L(.08,.07,.07);}} else if(zz<.83){float w=mix(.155,.215,smoothstep(.48,.78,zz)); if(abs(q)<w)al=1.; else if(abs(q)<w+.075&&zz>.46+.03*sin(ph)){al=1.;cl*=.72;}} else if(zz<.87){if(abs(q)<.06){al=1.;cl=L(.60,.44,.34);}} else {float e=length(vec2(q/.095,(zz-.935)/.066)); if(e<1.){al=1.;cl=zz>.955||hs(pi+3.)>.6&&zz>.90?L(.13,.09,.07):mix(L(.78,.60,.48),L(.42,.28,.20),hs(pi+1.));}}
          if(al>0.){c=haze(cl*li*(.75+.9*q*dir+.2*ns(vec2(q*30.,zz*20.))),fc,De*far);}}}
        aim(20.); float Dr=v>0.?(ro-dk)/v:-1.; if(Dr>0.)aim(Dr); if(Dr>max(D1,.3)&&Dr<D2){float X=abs(u*Dr),xs=xp+dir*Dr; if(X>1.5&&X<7.4){vec3 al=L(.72,.73,.74)*(.7+.3*step(.12,fract(xs/2.5)))*li*.45; al+=vec3(1.,.96,.88)*1.6*step(abs(X-4.6),.10)*step(fract(xs/3.),.6); c=haze(al,fc,Dr*far);sk=false;}}}}
  }
#endif
#if VEH==0||VEH==2||MAP==1&&REAL==1
  // ---- other cars fleeing the same way
  if(fly<.5&&true&&xp<-60.){for(int j=5;j>=-1;j--){for(int s=0;s<2;s++){float Sx=95.,vt=s==0?27.:23.,xm=xp+vt*tg,ix=floor(xm/Sx)+float(j)*dir,k=hs(vec2(ix,float(s)*7.+3.)); if(k<.38)continue; float xc=ix*Sx+Sx*(.25+.5*hs(vec2(ix,11.)))-vt*tg,Dc=(xc-xp)*dir; if(Dc<3.5||Dc>900.||xc>-70.||Dc>min(deckEnd,Dp>0.?Dp:1e6))continue; aim(Dc); vec4 ga=at(Dc,0); if(deck!=2.&&(ga.y>40.&&plc<1.5&&REAL==0||ga.y<-.3))continue; float dep=ga.x-ga.y,bz=deck==2.?-dk:max(ga.y,ga.x-1.0)-eye,Xc=((s==0?-3.55:3.55)+roff)*dir; if(deck==2.&&ga.x-eye>-dk)continue; float tl=dep>.6&&deck!=2.?.22*sin(t*1.1+k*30.):0.;
      vec3 rd=vec3(u,v+tl*u*.0,1.); float hit2=1e6; vec3 nn=vec3(0.); int part=0; vec3 pp=vec3(0.); bool van=k>.80; for(int q=0;q<2;q++){vec3 ce=vec3(Xc,bz+(q==0?(van?.95:.62):(van?1.55:1.10)),Dc-(q==0?0.:dir*(van?-.1:-.15))),ha=q==0?vec3(.88,van?.65:.42,van?2.4:2.1):vec3(.74,van?.45:.32,van?2.2:1.15); vec3 iv=1./(rd+vec3(1e-5)),a0=(ce-ha)*iv,b0=(ce+ha)*iv,mn=min(a0,b0),mx=max(a0,b0); float n0=max(mn.x,max(mn.y,mn.z)),f0=min(mx.x,min(mx.y,mx.z)); if(n0>0.&&n0<f0&&n0<hit2){hit2=n0;part=q;nn=-sign(rd)*step(vec3(n0-1e-4),mn);pp=(rd*n0-ce)/ha;}}
      float fw=Dc/F; if(hit2<best*1.02||(deck==2.&&hit2<Dd)){if(hit2<1e5){vec3 pa=k<.55?L(.86,.87,.88):k<.65?L(.10,.11,.13):k<.75?L(.62,.10,.09):k<.9?L(.55,.58,.61):L(.10,.22,.45); vec3 r=reflect(d,normalize(nn+vec3(0.,.12*pp.y,0.))); r.y=abs(r.y); vec3 li=sunC*max(dot(nn,S),0.)+amb*(.6+.4*max(nn.y,0.)); vec3 k2=pa*li+sky(normalize(r),false)*.16; bool gls=part==1&&nn.y<.5&&abs(pp.y)<.72&&(abs(nn.z)>.5?abs(pp.x)<.86:abs(pp.z)<.9); if(gls)k2=L(.06,.08,.10)*li+sky(normalize(r),false)*.42; if(part==0){if(pp.y<-.55)k2*=.30; if(abs(nn.x)>.5){float wh=min(abs(pp.z-.62),abs(pp.z+.62))*2.1; if(length(vec2(wh,(pp.y+1.)*.42))<.33)k2=L(.05,.05,.06)*li;} if(abs(nn.z)>.5){float rear=dir<0.?1.:0.,lx=smoothstep(.55,.60,abs(pp.x))*step(abs(pp.y-.25),.28); k2=mix(k2,rear>.5?vec3(.75,.02,.015)*(.6+2.4*night+.8*rain):vec3(1.4,1.3,1.1)*(.5+3.*night),lx); if(abs(pp.x)<.3&&abs(pp.y+.15)<.16)k2=L(.8,.8,.78)*li;}} c=haze(k2+pa*beam(vec2(u,v),hit2)*.6,fc,hit2*far);sk=false;best=hit2;}
        else{float Db=deck==2.?Dd:(hit>0.?hit:1e6); aim(Db); float gx=(u*Db-Xc)/1.15,gz=(Db-Dc)/2.7; if(bz<0.&&dep<.3)c*=1.-.62*smoothstep(1.35,.6,length(vec2(gx,gz)))*step(Db,1e5);}
        aim(Dc); c+=(dir<0.?vec3(1.,.05,.03):vec3(1.,.95,.8))*(night*.5+rain*.12)*exp(-length(vec2(abs(u*Dc-Xc)-.65,v*Dc-bz-.72))*7.)*smoothstep(4.,14.,Dc)*step(Dc,best*1.3);}}}}
#endif
#if VEH!=4
  aim(1e7);
  // birds leaving the coast
  if(fly<.5&&rain<.5&&night<.5){for(int j=0;j<3;j++){vec2 b=vec2(fract(t*.011*(1.+float(j)*.3)+float(j)*.37)*3.-1.5,.42+.10*float(j)+.03*sin(t*.3+float(j))); for(int k=0;k<5;k++){float fk=float(k);vec2 e=vec2(u,v)-b-vec2(-abs(fk-2.)*.022,(fk-2.)*.015);float w=.0075,fl=.5*sin(t*7.+fk*1.7+float(j)),y=e.y-abs(e.x)*fl*.8;if(abs(e.x)<w&&abs(y)<.0011*(1.2-abs(e.x)/w))c=mix(c,vec3(.02),.85);}}}
#endif
#if VEH==4
  if(cl.z>0.){float lo=cl.x-120.,hi=cl.y+90.,Da=0.,Db=sk||best>5e4?3e5:best; if(abs(v)<1e-4){if(eye<lo||eye>hi)Db=0.;}else{float x1=(lo-eye)/v,x2=(hi-eye)/v;Da=max(0.,min(x1,x2));Db=min(Db,max(x1,x2));}
    if(Db>Da){float Lc=min(Db-Da,mix(1400.,5000.,smoothstep(0.,2500.,Da))),T1=1.,w0=0.; vec3 ac=vec3(0.); for(int i=0;i<10;i++){float f0=float(i)/10.,f1=float(i+1)/10.,D=Da+Lc*pow(f0+.05,2.),h=eye+v*D; vec2 q=vec2(u*D,xp+dir*D); float n1=fb2(q*.0035+vec2(h*.004,t*.02)),n2=ns(q*.021+h*.013),ro=smoothstep(lo+10.,lo+240.,h+110.*(n1-.5))*(1.-smoothstep(hi-160.,hi-10.,h+150.*(n1-.5)))*(.45+.75*n1+.35*n2); float a=1.-exp(-cl.z*ro*Lc*(f1*f1-f0*f0)*far); float up=smoothstep(cl.y-260.,cl.y+40.,h); vec3 cc=mix(amb*.85+hor*.35,(sunC*(.35+.9*n1)+amb*(1.+.5*n1))*mix(1.,.55,night),up)*(.72+.55*n1); cc+=flash*vec3(.8,.85,1.)*(.35+.5*n1); ac+=T1*a*mix(cc,fc,1.-exp(-D/26000.)); T1*=1.-a; if(T1<.01)break;} c=c*T1+ac; }}
#endif
  // spray in front of the wave reaches the lens, rain falls between you and the view
  if(rain>.01){float s=0.; for(int j=0;j<3;j++){float z=1.+float(j)*1.3; vec2 q=vec2(ry.x*z*26.+ry.y*z*2.,ry.y*z*2.6+t*(5.5-float(j))+hs(vec2(floor(ry.x*z*26.+ry.y*z*2.),float(j)))*9.); s+=smoothstep(mix(.972,.86,clamp(rl,0.,1.3)),1.,hs(floor(vec2(q.x,q.y))))*smoothstep(.5,.1,abs(fract(q.x)-.5))*smoothstep(0.,.3,fract(q.y))*(1.-fract(q.y));} c+=rain*s*(amb*.55+.05)*(.7+.5*rl)*(1.+night*lampG*1.6*smoothstep(1.,.15,length(vec2(u,v+.1)))); c=mix(c,fc,.10*rain);}
  float ov=at(D0,0).x-eye; if(ov>0.&&at(D0,0).x-at(D0,0).y>.05){float m=at(D0,0).w; vec3 q=mix(L(.05,.36,.42),L(.34,.25,.16),clamp(m*1.2,0.,1.))*(.6+.9*fb(vec2(u*3.+t*.4,v*3.-t*.3)))*(1.1+.9*v)/(1.+ov*.06)*(amb+sunC*.3); float ca=vor(vec2(u,v)*9.+vec2(t*.5,t*.3)+ns(vec2(u,v)*7.+t),5.).y; q+=.10*(sunC+amb)*smoothstep(.45,.85,ca)*exp(-ov*.06); q+=.25*amb*smoothstep(.60,.74,fb(vec2(u*7.,v*9.-t*.8)))*exp(-ov*.03); c=mix(c,q,.96);}
  c*=expo; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); o=vec4(sqrt(clamp(c,0.,1.)),sk?1.:sqrt(best/(best+400.)));}
