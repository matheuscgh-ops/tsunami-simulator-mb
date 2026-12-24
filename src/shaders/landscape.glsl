// ---- Florida (plc 2) and Los Angeles (plc 3): what grows or stands at each point of the line
// 0 water, 1 suburb, 2 saw-grass marsh, 3 cypress swamp, 4 pine flatwoods, 5 chaparral, 6 high desert, 7 city, 8 desert town
#if REAL==0
#if MAP==4
float jbio(float x);
vec3 jground(vec2 q,float b,float D,float gr,float n1,float n2);
float jcanopy(vec2 q,float b);
vec3 jroof(vec2 c);
vec3 jwall(vec2 c);
#endif
float bio(float x){
#if MAP==4
  return jbio(x);
#endif
   if(plc<2.5)return x>-1420.?7.:x>-5720.?0.:x>-8700.?7.:x>-36200.?1.:x>-70500.?2.:x>-127000.?3.:x>-154000.?4.:x>-178300.?1.:0.;
  return x>-1000.?7.:x>-20300.?1.:x>-24200.?7.:x>-39700.?1.:x>-77000.?5.:x>-96800.?6.:x>-101500.?8.:6.;}
#if MAP==4
float urb(float x);
float urbL(float x){return urb(x);}
#else
float urbL(float x){return 0.;}
#endif
#endif
vec4 rnd4(vec2 c){return texelFetch(NZ,ivec2(mod(c*vec2(17.,31.)+vec2(5.,11.),289.)),0);} // four random numbers for a plot of land
#if REAL==0
bool lots(float b){return b==1.||b==8.;}
// plan of one house lot: centre across and along, side of the street (+1 or -1)
vec4 lot(vec2 c){float ev=1.-mod(abs(c.x),2.);return vec4(c.x*32.+(ev>.5?19.:13.),c.y*20.+10.,ev>.5?-1.:1.,step(.5,mod(c.y,9.)));}
vec3 roofC(vec2 c){
#if MAP==4
  return jroof(c);
#endif
  float r=hs(c+5.),k=hs(c+9.);if(plc<2.5)return r<.42?mix(L(.72,.42,.30),L(.62,.34,.24),k):r<.78?mix(L(.88,.87,.84),L(.76,.75,.72),k):mix(L(.52,.50,.48),L(.60,.52,.44),k);
  return r<.36?mix(L(.46,.46,.48),L(.58,.58,.59),k):r<.66?mix(L(.42,.34,.29),L(.54,.44,.37),k):r<.86?mix(L(.66,.40,.30),L(.58,.33,.25),k):mix(L(.72,.70,.66),L(.36,.36,.38),k);}
vec3 wallC(vec2 c){
#if MAP==4
  return jwall(c);
#endif
  float r=hs(c+15.),k=hs(c+19.);return r<.40?mix(L(.92,.90,.84),L(.88,.83,.72),k):r<.60?mix(L(.90,.82,.66),L(.82,.72,.58),k):r<.74?mix(L(.70,.74,.66),L(.66,.72,.76),k):r<.88?(plc<2.5?mix(L(.95,.80,.68),L(.93,.88,.66),k):mix(L(.76,.66,.56),L(.70,.60,.52),k)):L(.84,.84,.83);}
float gw; // how wet the ground is, 0 to 1
vec3 gcol(vec2 q,float D,float gr){float b=bio(q.y),fw=D/F; gw=0.; float n1=fb2(q*.35),n2=ns(q*.045+3.); vec3 c;
#if MAP==4
  return jground(q,b,D,gr,n1,n2);
#endif
  if(lots(b)){float m=mod(q.x+32.,64.)-32.; vec2 ci=floor(vec2(q.x/32.,q.y/20.)); vec4 l=lot(ci); float dx=(q.x-l.x)*l.z,dz=q.y-l.y,r=hs(ci+3.),gp=(r<.5?-1.:1.)*4.2,cr=1.-l.w;
    float lush=plc<2.5?.86:b==8.?.12:.52; vec3 gn=mix(plc<2.5?L(.36,.50,.20):L(.42,.50,.24),plc<2.5?L(.50,.56,.27):L(.66,.60,.38),n2)*(.55+.55*gr),dry=(b==8.?L(.80,.72,.58):L(.70,.60,.44))*(.62+.5*gr); c=mix(dry,gn,step(hs(ci+27.),lush)*(b==8.?.6:1.));
    c=mix(c,L(.80,.78,.73)*(.75+.25*gr),step(abs(dz-gp),2.7)*step(4.,dx)*step(b==8.?0.:0.,dx)); if(plc<2.5&&r>.42&&r<.80){float pe=length(vec2(dx+9.5,(dz+1.)*.62));c=mix(c,L(.86,.84,.78),smoothstep(3.3,3.1,pe));c=mix(c,L(.22,.66,.74),smoothstep(2.5,2.3,pe));}
    float st=min(abs(m),cr>.5?abs(dz):99.); c=mix(c,L(.74,.72,.67)*(.78+.25*gr),step(st,7.6)*step(5.9,st)*(b==8.?0.:1.)); c=mix(c,L(.66,.64,.60),step(st,4.9)*(b==8.?0.:1.)); vec3 as=(b==8.?L(.30,.30,.33):L(.50,.49,.48))*(.76+.28*n1)*(1.-.3*smoothstep(.05,.01,abs(ns(q*.33)-.5))*smoothstep(.2,.02,fw)); c=mix(c,as,step(st,4.5));
    if(l.w>.5&&abs(dx)<6.6&&abs(dz)<8.2&&D>200.)c=roofC(ci)*(dx>0.?1.:.72); float fa=smoothstep(.8,4.,fw); if(fa>0.){vec3 mr=plc<2.5?L(.68,.56,.48):L(.54,.48,.44); c=mix(c,mix(mix(dry,gn,lush),mix(mr,L(.52,.52,.50),.35),b==8.?.16:.36)*(.80+.40*fb2(q*.012)),fa*.9);} return c;}
  if(b==2.){float pool=smoothstep(.60,.72,fb2(q*vec2(.030,.022)+9.)),st=ns(vec2(q.x*5.,q.y*.9))*.5+ns(vec2(q.x*13.,q.y*2.))*.5; c=mix(L(.66,.56,.34),L(.47,.50,.22),smoothstep(.35,.65,n2*.6+.4*n1))*(.42+.75*mix(.5,st,smoothstep(.3,.02,fw))); gw=pool*.8; c=mix(c,L(.17,.18,.12),pool*.7);
    float cn=smoothstep(9.6,10.4,q.x)*smoothstep(16.2,15.2,q.x+n1); c=mix(c,mix(L(.10,.13,.09),L(.36,.47,.18),smoothstep(.56,.60,ns(q*1.3))),cn); gw=max(gw*step(9.,abs(q.x)),cn*.9*(1.-smoothstep(.56,.60,ns(q*1.3)))); c=mix(c,L(.42,.52,.22)*(.6+.6*gr),step(abs(q.x),9.6)); return c;}
  if(b==3.){float w=smoothstep(.42,.55,n2*.6+.4*n1),pad=smoothstep(.55,.60,ns(q*1.5))*smoothstep(.4,.6,ns(q*.12+7.)); c=mix(L(.30,.34,.15)*(.5+.7*gr),mix(L(.10,.12,.08),L(.38,.50,.20),pad),w); gw=w*.85*(1.-pad); float rd=step(abs(q.x),9.6); c=mix(c,L(.44,.54,.23)*(.6+.6*gr),rd); gw*=1.-rd; return c;}
  if(b==4.){c=mix(L(.52,.50,.28),L(.36,.43,.19),n2)*(.45+.7*gr); c=mix(c,L(.62,.52,.36)*(.6+.5*gr),.4*smoothstep(.6,.7,n1)); return c;}
  if(b==5.){float rk=smoothstep(.58,.74,fb2(q*.05+4.)); c=mix(L(.42,.41,.24),L(.60,.52,.37),smoothstep(.35,.65,n1))*(.5+.6*gr); c=mix(c,L(.68,.60,.49)*(.55+.6*n1),rk*.8); return c;}
  if(b==6.){c=mix(L(.82,.71,.54),L(.72,.61,.46),n2)*(.70+.40*gr); c*=1.-.18*smoothstep(.55,.7,n1); float bu=smoothstep(.50,.62,ns(q*.42)*.6+ns(q*1.1)*.4); c=mix(c,mix(L(.50,.47,.27),L(.64,.55,.36),ns(q*.2))*(.55+.5*gr),mix(bu,.42,smoothstep(1.,4.,fw))*smoothstep(60.,130.,D)*.9*step(9.,abs(q.x))); return c;}
  if(b==7.){vec2 bf=abs(fract(q/vec2(64.,80.)+vec2(.5,.5))-.5)*vec2(64.,80.); c=L(.60,.59,.56)*(.72+.3*gr); c=mix(c,L(.33,.33,.35)*(.8+.3*n1),step(min(bf.x,bf.y),6.)); c=mix(c,L(.34,.45,.20)*(.6+.5*gr),step(.62,ns(q*.03+20.))*step(7.6,min(bf.x,bf.y))); return c;}
  return L(.62,.58,.46)*(.6+.5*gr);}
// tops of trees and roofs as seen from far away, in metres above the ground
float canopy(vec2 q,float D){float b=bio(q.y);
#if MAP==4
  return jcanopy(q,b)*smoothstep(110.,260.,D)*smoothstep(12.,22.,abs(q.x));
#endif
  float h=b==3.?12.:b==4.?9.:lots(b)?5.:b==7.?8.:0.; if(b==2.)h=7.*smoothstep(.66,.74,ns(q*.0062+2.)); if(h<=0.)return 0.; return h*smoothstep(110.,240.,D)*smoothstep(12.,20.,abs(q.x))*(.45+.75*ns(q*.085)+.25*ns(q*.31));}
#endif
vec3 woodL(vec3 c){return c*(sunC*clamp(-S.z+.2,.08,1.)*.6+amb*.85);}
// one plant facing you. dy: metres from its stem, z: height above ground
bool plant(int k,float dy,float z,float H,float R,vec4 h,float fw,vec3 d,out vec3 tc){vec2 q=vec2(dy,z); tc=vec3(0.); if(z<0.||z>H*1.25||abs(dy)>R*1.6)return false;
  if(k==0||k==7){float zc=H*(k==7?.56:.63),ry=H*(k==7?.50:.38),e=length(vec2(dy/R,(z-zc)/ry))+(ns(q*.62+h.x*70.)-.5)*.62+(ns(q*2.1+h.y*30.)-.5)*.30+(ns(q*7.)-.5)*.18*smoothstep(.15,.03,fw)+(ns(q*19.)-.5)*.12*smoothstep(.05,.01,fw); if(e<.93){float lz=(z-zc)/ry; vec3 lf=broad(q+h.x*40.,h.y*30.,min(.9,h.z),.42+.80*smoothstep(-.95,.75,lz)-.10*dy/R,fw); if(plc==3.)lf=mix(lf,lf*(h.w>.7?vec3(1.75,1.30,.70):vec3(1.12,1.02,.86)),h.w>.7?.75:.8); tc=leafy(lf,d,.5+.5*lz,smoothstep(.45,.93,e));return true;} if(abs(dy-.04*z*(h.z-.5))<.14+.05*H*.12+fw*.3&&z<zc){tc=woodL(L(.44,.38,.30)*(.5+.7*ns(vec2(dy*8.,z*2.))));return true;} return false;}
  if(k==1){float b=dy-.35*sin(z*.09+h.x*9.),tw=.15+.10*exp(-z*.8); if(z<H&&abs(b)<tw+fw*.4){tc=woodL(mix(L(.58,.50,.41),L(.70,.67,.61),step(plc,2.5))*(.55+.5*step(.4,fract(z*1.9))*step(fw,.12)+.25*step(.12,fw)));return true;}
    vec2 e=vec2(dy-.35*sin(H*.09+h.x*9.),z-H); float ra=length(e),an=atan(e.y,e.x); if(plc>2.5&&e.y<.1&&e.y>-1.9&&abs(e.x)<.62+.12*e.y){tc=woodL(L(.55,.42,.27)*(.45+.7*ns(vec2(e.x*14.,e.y*2.))));return true;}
    float fr=abs(fract((an+ra*ra*(plc>2.5?.06:.12)*sign(e.x)+.05*sin(t*1.7+h.x*20.+ra))*(plc>2.5?2.2:1.6)+h.x)-.5),lf=.5-.49*(1.-.8*ra/R); if(ra<R&&fr>lf&&e.y>-R*.72&&(fw>.03||ns(vec2(ra*9.,an*3.))>.22||fr>.485)){tc=leafy(mix(vec3(.10,.19,.06),vec3(.48,.56,.25),.5+.5*sin(an*7.)+.2*step(.485,fr)),d,1.,.8);return true;} return false;}
  if(k==2){float tw=.12+.42*exp(-z*.9)*(1.+.3*sin(dy*30.)); float w=R*pow(max(0.,1.-z/H),.36)*(.72+.5*ns(vec2(z*.55+h.x*20.,h.y*9.)))*smoothstep(.20,.62,z/H+.10*(h.z-.5)),br=fract(z*.62+abs(dy)*.12+h.x*7.),hol=ns(q*vec2(1.5,1.9)+h.x*50.)*.55+ns(q*vec2(4.6,5.2)+h.y*30.)*.30+ns(q*13.)*.15*smoothstep(.12,.03,fw)+.10*br; hol+=.10*ns(vec2(abs(dy)*.8,z*2.6-abs(dy)*.9)+h.x*9.)-.05; if(abs(dy)<w*(.55+.8*hol)&&hol>.47){tc=leafy(ramp(vec3(.09,.13,.06),mix(vec3(.24,.34,.14),vec3(.33,.42,.19),h.z),vec3(.56,.67,.35),(hol-.26)*1.6*(.60+.55*z/H)+.12),d,z/H,smoothstep(.5,1.,abs(dy)/max(w,.1)));return true;} if(z<H*.95&&abs(dy)<tw*(1.-.75*z/H)+fw*.35){tc=woodL(L(.56,.53,.48)*(.5+.6*ns(vec2(dy*12.,z*.7))));return true;} return false;}
  if(k==3){float c0=H*.62,e=length(vec2(dy/R,(z-H*.80)/(H*.22)))+(ns(q*.9+h.x*60.)-.5)*.9+(ns(q*3.1+h.y*9.)-.5)*.45; if(e<.86&&z>c0*.86){tc=leafy(needle(q*1.3+h.x*30.,h.y*20.,.55+.65*smoothstep(H*.62,H,z),fw)*vec3(1.05,1.08,.9),d,z/H,smoothstep(.4,.86,e));return true;} if(z<H*.93&&abs(dy-.02*z*(h.z-.5))<.17*(1.-.6*z/H)+fw*.35){tc=woodL(L(.50,.37,.29)*(.55+.6*ns(vec2(dy*11.,z*2.2))));return true;} return false;}
#if MAP==4||REAL==1
  if(k==8){float sk2=z/H,w=R*pow(max(0.,1.-sk2),.62)*smoothstep(.16,.34,sk2),ph=z*.75+abs(dy)*.5+h.x*7.; if(z<H&&abs(dy)<w*(.70+.30*fract(ph))+(ns(q*3.+h.x*40.)-.5)*.8*step(.2,sk2)){tc=leafy(needle(q*1.2+h.x*30.,h.y*20.,(.50+.50*fract(ph))*(.50+.70*sk2),fw)*mix(vec3(.82,.95,.80),vec3(1.05,.98,.72),h.z),d,sk2,smoothstep(.5,1.,abs(dy)/max(w,.1)));return true;} if(z<H*.5&&abs(dy)<.26*(1.-sk2)+fw*.3){tc=woodL(L(.44,.31,.24)*(.5+.6*ns(vec2(dy*14.,z*.8))));return true;} return false;}
  if(k==9){float b0=dy-pow(z/H,2.2)*R*.9*(h.x-.5)*2.; if(z<H&&abs(b0)<.07+fw*.35){tc=woodL(mix(L(.42,.56,.26),L(.62,.64,.34),h.z)*(.75+.35*step(.08,fract(z*2.6))));return true;} float w=R*smoothstep(.34,.70,z/H)*smoothstep(1.06,.86,z/H); if(abs(b0)<w&&ns(vec2(b0*2.6+z*.8,z*2.2-b0)+h.x*50.)*.6+ns(vec2(b0*7.,z*6.)+h.y*9.)*.4>.44+.25*abs(b0)/max(w,.1)){tc=leafy(mix(vec3(.24,.36,.10),vec3(.62,.72,.30),ns(q*3.+h.x*9.)),d,z/H,.9);return true;} return false;}
#endif
#if MAP==1&&REAL==1
  // the coast of Washington in winter. 10 Sitka spruce, branches that sweep up at the tip; 11 bare alder; 12 wax myrtle, a dense dome; 13 broom, a sheaf of thin stems; 14 shore pine, soft and rounded
  if(k==10){float s1=z/H,sd=step(0.,dy),ph=z*1.05-abs(dy)*.8+h.x*7.+sd*.45,f=fract(ph),len=.62+.50*hs(vec2(floor(ph),sd+floor(h.x*50.))),w=R*pow(max(0.,1.-s1),.78)*smoothstep(-.03,.07,s1),eg=abs(dy)-w*len*(.62+.52*f)-(ns(q*4.+h.x*40.)-.5)*.55*smoothstep(0.,1.5,w)-(ns(q*11.)-.5)*.30*smoothstep(.12,.02,fw); if(z<H&&eg<0.&&(s1>.35||ns(q*1.7+h.y*30.)>.30)){float tip=smoothstep(-.7,0.,eg)*f; tc=leafy(needle(q*1.3+h.x*30.,h.y*20.,(.42+.55*f)*(.50+.55*s1)+.25*tip,fw)*mix(vec3(.70,.90,.92),vec3(.84,.98,.90),h.z),d,.25+.75*s1,.4+.6*tip);return true;} if(z<H*.8&&abs(dy)<.24*(1.-s1)+fw*.3){tc=woodL(L(.36,.29,.25)*(.5+.6*ns(vec2(dy*14.,z*.8))));return true;} return false;}
  if(k==11){float s1=z/H,w=R*(.10+.90*smoothstep(0.,.55,s1))*sqrt(max(0.,1.-s1*s1*s1))*(.80+.45*ns(vec2(dy*1.3+h.x*30.,z*.9))); if(abs(dy)>w)return false; for(int j=0;j<4;j++){float a=(float(j)-1.5+(hs(vec2(h.x*99.,float(j)))-.5))*.30*R/H*1.6,b=dy-a*z-.22*sin(z*.9+h.y*20.+float(j)*2.)*s1; if(abs(b)<.075*(1.-.8*s1)+fw*.25&&s1<.9){tc=woodL(L(.56,.53,.50)*(.35+.6*ns(vec2(b*20.,z*3.+float(j)))));return true;}} float wp=ns(q*.9+h.x*60.)*1.5,th=min(.125,.040+fw*1.2)*(1.25-.7*s1)*smoothstep(1.,.55,abs(dy)/w)*(.55+.9*ns(q*vec2(1.6,1.1)+h.y*40.)); float l1=abs(fract((dy*.95-z*.42+wp)*2.3)-.5),l2=abs(fract((-dy*.95-z*.42+wp+.3)*2.3)-.5),l3=abs(fract((dy*.35+wp*.8)*3.1)-.5); if(min(min(l1,l2),l3)<th&&s1>.16){tc=woodL(mix(L(.31,.23,.25),L(.40,.32,.28),h.z)*(.50+.6*ns(q*5.))*(.6+.5*s1));return true;} return false;}
  if(k==12){float e=length(vec2(dy/R,z/H))+(ns(q*.9+h.x*70.)-.5)*.34+(ns(q*3.1+h.y*30.)-.5)*.22+(ns(q*11.)-.5)*.16*smoothstep(.12,.02,fw); if(e>.92)return false; tc=leafy(broad(q*1.7+h.x*40.,h.y*30.,.35+.3*h.z,.28+.55*smoothstep(-.1,.95,z/H)-.12*dy/R,fw)*vec3(.92,.90,.62),d,.35+.6*z/H,smoothstep(.5,.92,e));return true;}
  if(k==13){float st=ns(vec2(dy*9./(1.+.35*z)+h.x*50.,1.)),top=H*sqrt(max(0.,1.-dy*dy/(R*R)))*(.62+.55*st); if(z>top)return false; float a=dy/(1.+.35*z),n=abs(fract(a*13.+.5*ns(vec2(a*4.,z*1.3)))-.5),cv=mix(step(n,.36*(1.-.55*z/top)),1.,smoothstep(.02,.08,fw)); if(cv<.5&&z>top*.45)return false; tc=leafy(mix(vec3(.13,.15,.07),mix(vec3(.38,.44,.19),vec3(.46,.41,.24),h.z),z/top*.75+.35*(ns(vec2(a*17.,z*2.))-.4)),d,.3+.6*z/H,.5);return true;}
  if(k==14){float s1=z/H,cl=ns(q*vec2(.9,1.25)+h.x*60.),w=R*pow(max(0.,1.-pow(s1,2.6)),.7)*smoothstep(-.04,.16,s1)*(.62+.62*cl),bu=ns(q*2.6+h.y*40.); if(z<H&&abs(dy)<w+(bu-.5)*.6){tc=leafy(needle(q*1.6+h.x*30.,h.y*20.,(.40+.95*bu*cl+.15)*(.55+.55*s1),fw)*mix(vec3(.96,1.02,.60),vec3(.80,.94,.66),h.z),d,.3+.7*s1,smoothstep(.5,1.,abs(dy)/max(w,.1)));return true;} return false;}
#endif
  if(k==4){float al=0.; vec2 b0=vec2(0.,H*.46); float w=.17+fw*.3; if(abs(dy)<w&&z<H*.62)al=1.; for(int j=0;j<4;j++){float a=hs(vec2(h.x*99.,float(j))),sx=(float(j)-1.5)*.62+(a-.5)*.5; vec2 a0=vec2(0.,H*(.34+.08*float(j))),e=vec2(sx*H*.24,H*(.66+.30*a)),pa=q-a0,ba=e-a0; float tt=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); if(length(pa-ba*tt)<.11+fw*.3)al=max(al,1.); vec2 r=q-e; float ra=length(r*vec2(1.,.85)),an=atan(r.y,r.x); if(ra<.50*(.62+.38*step(.34,abs(fract(an*2.6+a*3.)-.5)*2.))){tc=leafy(mix(vec3(.16,.22,.12),vec3(.58,.63,.42),.45+.5*r.y/.5+.25*ns(r*14.)),d,.8,.5);return true;}} if(al>0.){tc=woodL(L(.46,.39,.31)*(.5+.7*ns(q*vec2(9.,4.))));return true;} return false;}
  if(k==5){float zc=H*.42,e=length(vec2(dy/R,(z-zc)/(H*.62)))+(ns(q*2.2+h.x*40.)-.5)*.55+(ns(q*vec2(9.,5.)+h.y*20.)-.5)*.42*smoothstep(.2,.03,fw)+(ns(q*vec2(26.,13.))-.5)*.35*smoothstep(.05,.01,fw); if(e>.88)return false; vec3 c=h.z<.38?mix(L(.72,.62,.36),L(.60,.56,.30),h.w):h.z<.72?mix(L(.46,.48,.27),L(.55,.54,.33),h.w):mix(L(.72,.64,.52),L(.58,.47,.38),h.w); if(plc<2.5||h.w>.86&&h.z<.72)c=mix(L(.24,.34,.16),L(.40,.48,.24),h.w); float s=.34+.66*smoothstep(-.1,.95,z/H)+(ns(vec2(dy*7.,z*4.)+h.x*9.)-.5)*.75+(ns(vec2(dy*23.,z*9.))-.5)*.35*smoothstep(.06,.01,fw); float m=pow(max(dot(d,S),0.),4.); tc=c*max(s,.12)*(sunC*(clamp(-S.z*.55+.5,.16,1.)*.62+m*.5)+amb*.85);return true;}
  float w=R*smoothstep(H,H*.45,z)*smoothstep(-.2,.8,z); if(abs(dy)<w*(.85+.3*ns(q*3.))){tc=leafy(needle(q+h.x*30.,3.,.45+.4*z/H,fw)*.85,d,z/H,.2);return true;} return false;}
// solid with four walls and a roof that slopes on four sides (or two when g is 1); returns the distance along the ray
float hull(vec3 ro,vec3 rd,vec2 hf,float y0,float h,float s,float g,out vec3 n){float t0=-1e9,t1=1e9; n=vec3(0.); for(int i=0;i<10;i++){vec3 N;float o; if(i==0){N=vec3(1.,0.,0.);o=hf.x;}else if(i==1){N=vec3(-1.,0.,0.);o=hf.x;}else if(i==2){N=vec3(0.,0.,1.);o=hf.y;}else if(i==3){N=vec3(0.,0.,-1.);o=hf.y;}else if(i==4){N=vec3(0.,-1.,0.);o=-y0;}else if(i==5){N=vec3(s,1.,0.);o=h+s*hf.x;}else if(i==6){N=vec3(-s,1.,0.);o=h+s*hf.x;}else if(g>.5)break;else if(i==7){N=vec3(0.,1.,s);o=h+s*hf.y;}else if(i==8){N=vec3(0.,1.,-s);o=h+s*hf.y;}else break;
    float dn=dot(N,rd),d0=o-dot(N,ro); if(abs(dn)<1e-6){if(d0<0.)return -1.;continue;} float q=d0/dn; if(dn>0.)t1=min(t1,q);else if(q>t0){t0=q;n=N;}} n=normalize(n); return t0<t1&&t0>0.?t0:-1.;}
#if REAL==0
vec3 house(vec3 p,vec3 n,vec2 ci,float roof,vec2 hf,float h,float gp,float st,float D,vec3 d,bool gable){float fw=D/F,det=smoothstep(.30,.05,fw); vec3 nv=vec3(n.x*dir,n.y,n.z*dir),li=sunC*max(dot(nv,S),0.)+amb*(.72+.28*n.y); float night2=step(.42,hs(ci+61.))*max(night,rain*.5);
  if(roof>.5){vec3 c=roofC(ci); float u1=abs(n.x)>abs(n.z)?p.x:p.z,v1=abs(n.x)>abs(n.z)?p.z:p.x; c*=.82+.30*ns(vec2(v1*1.1,u1*2.4)+ci); c*=1.-.28*det*smoothstep(.65,1.,fract(u1*3.1))-.10*det*step(.5,hs(floor(vec2(v1*2.6,u1*3.1)))); if(n.y<-.5||n.y<.05){c=L(.90,.89,.86);} else if(plc>2.5&&hs(ci+71.)>.80&&n.x*st<-.05&&abs(p.z)<4.4&&p.y>h+.35)c=mix(L(.07,.10,.20),L(.30,.33,.40),step(.93,max(fract(p.z*.9),fract(p.x*.9))))+sky(normalize(reflect(d,nv)+vec3(0.,.3,0.)),false)*.10; return c*li+c*beam(d.xy/max(d.z,.05),D)*.5;}
  vec3 c=wallC(ci)*(.86+.18*ns(p.xy*vec2(.7,.5)+p.z*.7)); bool fr=n.x*st>.5; float a1=abs(n.x)>.5?p.z:p.x; c*=1.-.10*det*step(.88,fract((abs(n.x)>.5?p.z:p.x)*3.))*step(.6,hs(ci+41.)); c*=1.-.35*smoothstep(.5,0.,h-p.y)*step(0.,h-p.y); c=mix(c,c*.7,smoothstep(.5,.1,p.y)*.6);
  if(gable&&p.y>h)return c*li; vec3 em=vec3(0.);
  if(fr&&abs(p.z-gp)<2.45&&p.y<2.25&&p.y<h){c=L(.93,.92,.89)*(1.-.14*det*step(.90,fract(p.y*1.8))-.05*det*step(.93,fract(p.z*1.2)));if(abs(abs(p.z-gp)-2.38)<.08)c*=.72;}
  else{float cw=3.1,fx=(fract(a1/cw)-.5)*cw,wy=mod(p.y,2.9); float wn=step(abs(fx),.78)*step(.95,wy)*step(wy,2.12)*step(p.y,h)*step(.28,hs(vec2(floor(a1/cw),ci.x+ci.y*3.+n.x))),fm=step(abs(fx),.90)*step(.83,wy)*step(wy,2.24)*step(p.y,h)*step(.28,hs(vec2(floor(a1/cw),ci.x+ci.y*3.+n.x))); c=mix(c,L(.94,.94,.92),fm*det); vec3 gl=L(.10,.13,.16)+sky(normalize(vec3(-d.x,.25,d.z)),false)*.22; c=mix(c,gl,wn*mix(.45,1.,det)*step(.03,abs(fx)*det+.03*(1.-det)+.001)); em=vec3(1.4,1.0,.55)*wn*night2*.7; if(fr&&abs(p.z+gp*.25)<.52&&p.y<2.1)c=mix(L(.45,.20,.16),L(.25,.33,.40),hs(ci+51.));}
  return c*li+em+c*beam(d.xy/max(d.z,.05),D);}
#if MAP==4
//#include japan
#endif
// walk the ray over the plan, lot by lot or clump by clump, and draw the nearest thing it meets
bool field(float K2,vec3 d,float lim,out vec3 tc,out float Dt){
  float D=max(.8,sideB(deck>.5?7.:8.)),step1=0.; Dt=lim; tc=vec3(0.); vec2 o2=vec2(0.,xp),r=vec2(u*dir,dir); if(abs(r.x)<1e-4)r.x=1e-4; float rl2=dot(r,r),gust=mix(1.,2.6,rain);
  for(int s=0;s<WALK;s++){if(D>Dt||D>900.)return Dt<lim; aim(D);o2=vec2(uo*dir,xp);r=vec2(us*dir,dir);if(abs(r.x)<1e-4)r.x=1e-4;rl2=dot(r,r); vec2 p=o2+r*(D+.02); if(p.y>-150.)return Dt<lim; float b=bio(p.y); vec4 ga=at(D,0); float up=eye+(v+K2*D)*D-ga.y; float hm=b==6.?6.2:b==5.?17.:b==2.?10.:b==3.?20.:b==4.?20.:b==8.?13.:b==0.?0.:plc<2.5?(b==7.?72.:14.):(b==7.?72.:25.);
#if MAP==4
    hm=b==11.?0.:b==10.?25.:b==12.?16.:17.+50.*urb(p.y);
#endif
    if(up>hm){if(v>=-.004)return Dt<lim; D+=max(2.,.85*(up-hm)/-v); continue;}
    vec2 cs=lots(b)?vec2(32.,20.):b==7.?vec2(32.,40.):b==2.?vec2(9.):b==3.?vec2(6.8):b==4.?vec2(7.6):b==5.?vec2(3.8):b==6.?vec2(3.6):vec2(60.);
#if MAP==4
    cs=b==11.?vec2(60.):b==10.?vec2(4.4):JC;
#endif
    bool wide=!lots(b)&&b!=7.&&!(b==9.||b==12.)&&D>130.; if(wide)cs*=2.; vec2 ci=floor(p/cs),nx=(ci+step(vec2(0.),r))*cs,te=(nx-o2)/r; float De=max(min(te.x,te.y),D)+.02; if(wide){ci=ci*2.+step(.5,vec2(hs(ci+131.),hs(ci+177.)));cs*=.5;} vec4 h=rnd4(ci); bool built=lots(b)||b==7.||b==9.||b==12.;
    float Dm=max(.8,((ci.y+.5)*cs.y-xp)*dir); if(built)ga=at(Dm,0); if(b!=0.&&b!=11.){aim(Dm);o2=vec2(uo*dir,xp);r=vec2(us*dir,dir);if(abs(r.x)<1e-4)r.x=1e-4;rl2=dot(r,r);} float wl=ga.x-ga.y,vk=v+K2*Dm; bool got=false;
    if(b==0.||b==11.){D=De;continue;}
#if MAP==4
    if(jp(b)){vec3 q; if(jcity(ci,h,b,d,vk,wl,ga.y,Dt,q)){tc=q;got=true;}
      // small trees between the houses, shaped pines, and bamboo where the plain narrows
      float a=hs(ci+11.); bool pd=paddy(ci,b); if(!pd&&a<(b==12.?.55:.30)&&abs(ci.x+.5)>1.){float a2=hs(ci+23.); vec2 c=(ci+vec2(a2<.5?.04:.96,fract(a2*7.)))*JC-o2; float Dc=dot(c,r)/rl2; if(Dc>1.&&Dc<Dt){float dy=-(c.x*r.y-c.y*r.x)/sqrt(rl2),z=eye+(v+K2*Dc)*Dc-ga.y; int k=b==12.&&a<.34?9:a<.10?3:0; float H=k==9?11.+4.*a2:k==3?6.+3.*a2:4.5+4.*a2,R=k==9?1.5:k==3?2.4:1.7+1.2*a2; if(z>max(wl,0.)&&abs(dy)<R*1.65&&plant(k,dy,z,H,R,h,Dc/F,d,q)){Dt=Dc;tc=q;got=true;}}}
      if(got)step1+=1.; D=De; continue;}
    if(b==10.){vec2 c=(ci+.5)*cs+(vec2(h.x,h.y)-.5)*cs*.62; if(abs(c.x)>12.&&h.z<.90){int k=h.z<.60?8:h.z<.84?0:5; float H=k==8?15.+8.*h.y:k==0?7.+5.*h.y:1.4+h.y,R=k==8?2.5:k==0?3.:1.8; vec2 e=c-o2; float Dc=dot(e,r)/rl2; if(Dc>.8&&Dc<Dt){float dy=-(e.x*r.y-e.y*r.x)/sqrt(rl2),z=eye+(v+K2*Dc)*Dc-ga.y; vec3 q; if(abs(dy)<R*1.65&&z>max(wl,0.)&&plant(k,dy,z,H,R,vec4(h.x,h.y,fract(h.z*13.7),.9),Dc/F,d,q)){if(k==0&&h.w>.86)q*=vec3(1.9,.72,.45);Dt=Dc;tc=q;got=true;}}} D=De; continue;}
#endif
    if(lots(b)){vec4 l=lot(ci); float occ=b==8.?.62:.95; vec3 ro=vec3(uo*dir-l.x,eye-ga.y,xp-l.y),rd=vec3(us*dir,vk,dir);
      if(l.w>.5&&h.x<occ){vec2 hf=vec2(4.9+1.5*h.y,6.6+1.7*h.z); bool gb=hs(ci+37.)<.45; float ht=hs(ci+21.)<(plc<2.5?.16:.14)?5.7:2.85,sl=plc<2.5?.42:.32,gp=(hs(ci+3.)<.5?-1.:1.)*4.2; vec3 n1,n2; float a=hull(ro,rd,hf,0.,ht,gb?sl:0.,1.,n1),c=hull(ro,rd,hf+vec2(.55),ht-.05,ht-sl*.0,sl,gb?1.:0.,n2);
        if(a>0.&&a<Dt&&(c<0.||a<c)){vec3 q=ro+rd*a;if(q.y>wl){Dt=a;tc=house(q,n1,ci,0.,hf,ht,gp,l.z,a,d,gb);got=true;}} else if(c>0.&&c<Dt){vec3 q=ro+rd*c;if(q.y>wl){Dt=c;tc=house(q,n2,ci,1.,hf,ht,gp,l.z,c,d,gb);got=true;}}
        if(D<170.&&hs(ci+77.)<.55){vec3 rc=ro-vec3(l.z*(hf.x+3.4),0.,gp),n3; float cb=hull(rc,rd,vec2(2.2,.88),.28,.86,.0001,0.,n3),cc=hull(rc+vec3(l.z*-.15,0.,0.),rd,vec2(1.45,.80),.8,.95,.55,0.,n3); vec3 n4; cb=hull(rc,rd,vec2(2.2,.88),.28,.86,.05,0.,n4); float cm=cb>0.&&(cc<0.||cb<cc)?cb:cc; if(cm>0.&&cm<Dt){vec3 q=rc+rd*cm; if(q.y>wl-.6){Dt=cm; got=true; float cr=hs(ci+81.); vec3 pa=cr<.4?L(.88,.88,.88):cr<.6?L(.13,.13,.15):cr<.8?L(.50,.52,.55):cr<.9?L(.55,.12,.10):L(.16,.24,.40); bool cab=cm==cc&&cm!=cb; vec3 nn=cab?n3:n4;nn.xz*=dir;vec3 k=pa*(sunC*max(dot(nn,S),0.)+amb*(.6+.4*max(nn.y,0.)))+sky(normalize(reflect(d,nn)+vec3(0.,.15,0.)),false)*.12; if(cab&&nn.y<.9&&q.y<1.38)k=L(.06,.08,.10)*amb+sky(normalize(vec3(-d.x,.3,d.z)),false)*.35; if(!cab&&q.y<.62&&length(vec2(min(abs(q.x-1.35),abs(q.x+1.35)),q.y-.34))<.34)k=L(.05,.05,.06)*amb; tc=k;}}}}
      // front fence, two trees and a hedge
      if(b==8.||h.w>.62){float fx=l.x+l.z*(b==8.?10.4:9.4),Df=(fx-o2.x)/r.x; if(Df>D-.1&&Df<De+.1&&Df<Dt){float fz=xp+dir*Df,zf=eye+(v+K2*Df)*Df-ga.y; float gp=(hs(ci+3.)<.5?-1.:1.)*4.2; if(l.w>.5&&abs(fz-l.y-gp)>2.9&&zf>max(wl,0.)&&zf<1.15){float ty=h.y,a=0.,fw=Df/F; vec3 fcx=L(.92,.91,.88); if(ty<.35){a=max(step(abs(abs(zf-.55)-.32),.09),step(abs(fract(fz/2.4)-.5)*2.4,.08));} else if(ty<.7){a=step(zf,.35)+step(abs(fract(fz/3.)-.5)*3.,.17)+.6*step(.45,fract(fz*6.))*smoothstep(.06,.02,fw)+.35*smoothstep(.02,.06,fw);fcx=zf<.35||abs(fract(fz/3.)-.5)*3.<.17?L(.66,.62,.56):L(.92,.91,.89);} else a=step(abs(fract(fz/2.6)-.5)*2.6,.05)+step(abs(zf-1.1),.04)+.28; if(a>.0&&hs(vec2(gl_FragCoord.xy))<a+.0){Dt=Df;tc=fcx*(sunC*.35+amb);got=true;}}}}
      for(int j=0;j<3;j++){float a=hs(ci+vec2(11.,17.)*float(j+1)),a2=hs(ci+vec2(23.,7.)*float(j+1)); int k=-1; float X=j==0?l.x+l.z*8.4:j==1?l.x-l.z*9.6:l.x+l.z*(8.+2.*a2),Z=l.y+(a2-.5)*15.,H=7.,R=3.; if(j==2)Z=l.y+(h.y<.5?-8.5:8.5);
        if(plc<2.5){if(a<.36){k=1;H=j==0?7.+7.*a2:6.+5.*a2;R=2.5;}else if(a<.80){k=0;H=5.5+4.5*a2;R=2.8+1.8*a2;}}
        else if(b==8.){if(a<.16){k=3;H=8.+4.*a2;R=3.2;}else if(a<.52){k=0;H=4.5+3.5*a2;R=2.4+1.6*a2;}else if(a>.95){k=1;H=6.;R=1.8;}}
        else{if(a<.24){k=1;H=j==1?9.+6.*a2:13.+9.*a2;R=1.75;}else if(a<.68){k=0;H=4.8+4.6*a2;R=2.5+1.7*a2;}else if(a<.74){k=6;H=7.+4.*a2;R=.85;}}
        if(k<0)continue; vec2 c=vec2(X,Z)-o2; float Dc=dot(c,r)/rl2; if(Dc<1.||Dc>Dt)continue; float dy=(c.x*r.y-c.y*r.x)/sqrt(rl2); dy=-dy; if(abs(dy)>R*1.7)continue; float z=eye+(v+K2*Dc)*Dc-ga.y; if(z<max(wl,0.))continue; vec3 q; dy+=sin(t*1.2+a*40.+z*.12)*.0014*z*z*gust*.12; if(plant(k,dy,z,H,R,vec4(a,a2,fract(a*7.3+a2),fract(a2*9.1+a*3.)),Dc/F,d,q)){Dt=Dc;tc=q;got=true;}}
    }else if(b==7.){float skip=(xp>-2000.||p.y>-1500.)?26.:12.; if(h.x>.22&&abs((ci.x+.5)*32.)>skip){vec2 c=(ci+.5)*cs,hf=vec2(11.5+2.*h.y,14.+3.*h.z); float dn=plc<2.5?smoothstep(-5600.,-6300.,p.y)*smoothstep(-8800.,-7600.,p.y):smoothstep(-20200.,-21000.,p.y)*smoothstep(-24300.,-23200.,p.y),H=6.+9.*h.w+dn*(8.+58.*h.w*h.w*h.y); vec3 n; float a=hull(vec3(uo*dir-c.x,eye-ga.y,xp-c.y),vec3(us*dir,vk,dir),hf,0.,H,.0001,0.,n); if(a>0.&&a<Dt){vec3 q=vec3(uo*dir-c.x,eye-ga.y,xp-c.y)+vec3(us*dir,vk,dir)*a; if(q.y>wl){Dt=a; got=true; vec3 al=plc<2.5?mix(L(.92,.89,.83),h.z<.4?L(.93,.76,.68):L(.70,.84,.84),step(.55,h.y)*.8):mix(L(.86,.81,.72),mix(L(.62,.44,.36),L(.70,.72,.73),h.z),step(.5,h.y)); tc=n.y>.5?L(.66,.65,.62)*(.8+.3*ns(q.xz*.8))*(sunC*S.y+amb):wall(vec2(abs(n.x)>.5?q.z+hf.y:q.x+hf.x,q.y),H,ci,al,vec3(n.x*dir,n.y,n.z*dir),d,a,step(.72,h.z)*dn);}}}
      vec2 c=vec2(ci.x*32.+(mod(abs(ci.x),2.)<.5?7.4:24.6),(ci.y+.2+.6*h.w)*cs.y)-o2; float Dc=dot(c,r)/rl2; if(Dc>1.&&Dc<Dt&&abs(c.x)>7.){float dy=-(c.x*r.y-c.y*r.x)/sqrt(rl2),z=eye+(v+K2*Dc)*Dc-ga.y; vec3 q; if(z>max(wl,0.)&&plant(1,dy,z,plc<2.5?8.+5.*h.z:14.+8.*h.z,plc<2.5?2.6:1.8,h,Dc/F,d,q)){Dt=Dc;tc=q;got=true;}}
    }else{int k=-1; vec2 c=(ci+.5)*cs+(vec2(h.x,h.y)-.5)*cs*.62; float ax=abs(c.x),H=1.,R=1.; float ck=b==3.?13.:b==4.?13.5:b==2.?17.:9.5;
      if(ax>ck){if(b==2.){float ham=smoothstep(.68,.72,ns(c*.0062+2.)); if(ham>.5&&h.z>.2){k=h.w>.85?1:0;H=5.+4.*h.y;R=3.4;}else if(ax<42.&&h.z>.62){k=h.w>.80?1:0;H=k==1?3.8:2.6+2.2*h.y;R=k==1?1.9:2.1+1.2*h.x;}}
        else if(b==3.){if(h.z<.72){k=2;H=11.+8.*h.y;R=2.2+1.1*h.x;}else if(h.z<.80){k=1;H=6.+4.*h.y;R=2.3;}else{k=0;H=3.+3.5*h.y;R=2.6;}}
        else if(b==4.){if(h.z<.46){k=3;H=13.+6.*h.y;R=2.4;}else if(h.z<.56){k=1;H=5.+5.*h.y;R=2.2;}else if(h.z<.86){k=5;H=1.2+.6*h.y;R=1.6;}else{k=0;H=5.+3.*h.y;R=2.8;}}
        else if(b==5.){if(h.z<.90){k=5;H=1.1+1.2*h.y;R=1.5+.6*h.x;}else if(ga.y>1100.&&h.z>.93){k=3;H=10.+6.*h.y;R=2.4;}}
        else{if(h.z<.985){if(h.w<.80){k=5;H=.55+1.25*h.y*h.y+.25;R=.75+.95*h.y;}}else{k=4;H=3.2+2.6*h.y;R=2.;}}}
      vec4 hh=vec4(h.x,h.y,fract(h.z*13.7),fract(h.w*17.3)); if(k==5&&b==5.)hh.w=max(hh.w,.80);
      if(k>=0){vec2 e=c-o2; float Dc=dot(e,r)/rl2; if(Dc>.8&&Dc<Dt){float dy=-(e.x*r.y-e.y*r.x)/sqrt(rl2); if(abs(dy)<R*1.65){float z=eye+(v+K2*Dc)*Dc-ga.y; vec3 q; dy+=sin(t*1.2+h.x*40.+z*.12)*.0014*z*z*gust*.12; if(z>max(wl,0.)&&plant(k,dy,z,H,R,hh,Dc/F,d,q)){Dt=Dc;tc=q;got=true;}}}}}
    if(got)step1+=1.; D=De;}
  return Dt<lim;}
#endif
