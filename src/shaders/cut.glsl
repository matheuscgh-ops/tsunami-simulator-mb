#version 300 es
precision highp float; uniform sampler2D NZ; uniform sampler2D D; uniform vec2 R; uniform vec2 crv; uniform float t,dpr,kmA,kmPx,y0,pad,hi,mPy,tree,conif,plc; out vec4 o;
float mx,lf; vec2 qw; // metres per pixel, zoom fraction between two levels of detail, world position in level units
float hs(vec2 p){p=mod(p,289.);p=fract(p*vec2(.1234,.4562)+vec2(.13,.71));p+=dot(p,p.yx+45.32);return fract(p.x*p.y*43.7);}
float ns(vec2 p){vec2 i=floor(p),f=p-i;vec4 h=texelFetch(NZ,ivec2(mod(i,289.)),0);f=f*f*(3.-2.*f);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);} // the four corners of each cell come ready in one texel
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.;a*=.5;}return s*1.14;}
// noise fixed to the ground: zooming in fades finer octaves in and coarse ones out
float lodn(vec2 q){q=mat2(.8,.6,-.6,.8)*q;float s=0.,n=0.,a=1.,k=.5;for(int i=0;i<5;i++){float w=a*(i==0?1.-lf:i==4?lf:1.);s+=w*ns(q*k);n+=w;a*=1.55;k*=.5;}return s/n;}
float flow(vec2 q,float v,vec2 c,float up){float u=exp2(lf),g=t/6.,a=fract(g),b=fract(g+.5);return mix(lodn(vec2(q.x-v*u*(a-.5)*6.,q.y-t*up*u)*c+floor(g)*37.),lodn(vec2(q.x-v*u*(b-.5)*6.,q.y-t*up*u)*c+floor(g+.5)*37.+310.),abs(a*2.-1.));}
float lace(vec2 p){vec2 i=floor(p),f=fract(p);float a=8.,b=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),q=i+g;vec2 c=.5+.42*sin(t*.7+6.28*vec2(hs(q),hs(q+19.)));float d=length(g+c-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
vec4 col(float x,int r){x=clamp(x-.5,0.,R.x-1.001);int i=int(x);return mix(texelFetch(D,ivec2(i,r),0),texelFetch(D,ivec2(i+1,r),0),x-float(i));}
float drops(vec2 p,float k,vec2 v){p=(p-v*t)*k;vec2 i=floor(p),f=fract(p)-.5;float h=hs(i);vec2 c=(vec2(hs(i+3.),hs(i+7.))-.5)*.6;return h>.6?smoothstep(.19*h,.05,length((f-c)*vec2(1.,.75))):0.;}
// waves live in the world too: each zoom level shows the wavelengths that fit it
float swell(float x){float s=0.,l0=exp2(floor(log2(mx)));for(int i=0;i<5;i++){float lm=14.*exp2(float(i))*l0,w=i==0?1.-lf:i==4?lf:1.,om=2.4*pow(lm,-.25),px=lm/mx,ph=6.2832*fract(x/lm)*1.;float sd=float(i)*2.1+floor(log2(mx))*0.;s+=w*px*.020*(.62-abs(sin(ph*.5*2.-om*t+sd))*.9+.35*sin(ph+om*t*.8+sd*1.7));}return s;}
float crown(float x){float i=floor(x),f=fract(x)*2.-1.,h=.84+.16*hs(vec2(i,3.));return h*mix(.80+.20*sqrt(max(0.,1.-f*f)),1.-abs(f)*.45,conif);}
// clumps of leaves: x is the light on the clump, y the distance to its centre
vec2 vor(vec2 q,float s){vec2 i=floor(q),f=fract(q),d0=vec2(0.);float m=9.;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 g=vec2(a,b),d=g+.15+.7*vec2(hs(i+g+s),hs(i+g+s+31.))-f;float r=dot(d,d);if(r<m){m=r;d0=d;}}m=sqrt(m);return vec2(.62-.75*d0.y-.25*d0.x-.45*m,m);}
vec3 ramp(vec3 a,vec3 b,vec3 c,float k){k=clamp(k,0.,1.);return k<.5?mix(a,b,k*2.):mix(b,c,k*2.-1.);}
// colours read from photos of the Mogi-Bertioga road and of WA-8
vec3 broad(vec2 q,float s,float id,float lit,float fw){vec2 w=q+1.1*vec2(ns(q*1.3+s)-.5,ns(q*1.3+s+19.)-.5)+.45*vec2(ns(q*4.1+7.)-.5,ns(q*4.1+37.)-.5);float big=ns(q*.55+s),b=.40+(vor(w*.75+s,s).x-.35)*.45+(big-.5)*.75;float lf=ns(vec2(q.x*7.+q.y*2.,q.y*9.-q.x*3.)+s),l2=ns(q*17.+s);
  b+=(ns(q*3.2+s)-.5)*.55*smoothstep(.45,.08,fw)+(lf-.5)*.75*smoothstep(.14,.03,fw)+(l2-.5)*.45*smoothstep(.06,.012,fw);b=(b-.42)*1.25+.42;b*=lit;b+=.30*smoothstep(.70,.86,lf)*smoothstep(.35,.7,b)*smoothstep(.14,.03,fw);
  vec3 md=mix(vec3(.16,.26,.11),vec3(.32,.40,.15),id),hi=mix(vec3(.45,.58,.29),vec3(.70,.74,.42),id);if(id>.92){md=mix(md,vec3(.38,.31,.19),.8*big+.3);hi=vec3(.72,.60,.38);}return ramp(vec3(.04,.055,.04),md,hi,b);}
vec3 needle(vec2 q,float s,float lit,float fw){float b=.42+(ns(vec2(q.x*1.1+s,q.y*2.3+abs(q.x)*1.2))-.5)*.75+(ns(vec2(q.x*4.+s,q.y*8.))-.5)*.5*smoothstep(.25,.04,fw);return ramp(vec3(.05,.07,.05),vec3(.20,.27,.16),vec3(.55,.60,.38),b*lit);}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y*dpr-gl_FragCoord.y)/dpr; mx=kmPx*1000.; float ld=log2(mx),xm=(kmA+p.x*kmPx)*1000.,el=hi-(p.y-pad)*mPy; lf=ld-floor(ld); float un=exp2(floor(ld)); qw=vec2(xm,el*mx/mPy)/un; float sc=exp2(lf);
  vec4 a=col(p.x,0),b=col(p.x,1),e2=col(p.x,2); float bed=a.y;
  vec2 sun=vec2(R.x*.74,pad+R.y*.10); float sd=length((p-sun)/R.y);
  vec3 sky=mix(vec3(.47,.70,.84),vec3(.93,.91,.85),smoothstep(0.,.9,p.y/R.y)); float cl=fb(vec2(p.x*.0055+t*.006,p.y*.020)); sky=mix(sky,vec3(1.,.99,.97),.6*smoothstep(.44,.74,cl)*(.75+.25*ns(p*.03))); sky+=vec3(1.,.86,.62)*(.28*exp(-sd*4.5)+.35*exp(-sd*22.)); sky=min(sky,1.); vec3 c=sky;
  float tall=max(1.,bed-b.z), fr=clamp((bed-p.y)/tall,0.,1.2), way=a.w<0.?1.:-1.;
  float curl=b.y*min(tall*.32,18.)*(fr*fr*fr*1.25-.18)*way; vec4 A=col(p.x+curl,0),B=col(p.x+curl,1);
  float foam=A.z,vel=A.w,mud=B.x,mist=b.y,slope=B.w,lvl=A.x+(bed-A.y)*step(.01,b.y),thick=bed-lvl;
  float calm=smoothstep(0.,24.,thick), s=lvl-clamp(swell(xm)*(.75+2.6*foam)*calm,-9.,9.), d=(p.y-s)/sqrt(1.+slope*slope*.8);
  if(p.y<bed&&mist>.01){float up=max(0.,b.z-p.y),pl=fb(vec2(p.x*.055+t*.5*way,p.y*.06+t*1.3)),sp=mist*exp(-up/(7.+20.*mist))*smoothstep(.28,.70,pl)*(.6+.6*ns(p*.35+t*vec2(1.5,3.)));
    c=mix(c,mix(vec3(.80,.88,.91),vec3(1.),pl),clamp(sp*1.15,0.,.9));
    float dr=max(drops(p,.17,vec2(-9.*way,-26.)),max(drops(p+31.,.27,vec2(-15.*way,-14.)),drops(p+77.,.23,vec2(-5.*way,17.)))); c=mix(c,vec3(1.),dr*clamp(mist*1.6*exp(-up/34.),0.,.9));}
  float inw=0.;
  if(thick>.35&&p.y>=s&&p.y<bed+1.){inw=1.;
    float dn=max(d,0.),deep=p.y-s,hb=max(0.,bed-p.y);
    vec3 w=vec3(.012,.085,.135)+vec3(.10,.42,.44)*exp(-deep/62.)*vec3(exp(-deep/26.),1.,1.)+vec3(.20,.34,.28)*exp(-dn/11.);
    float rx=p.x+(p.x-sun.x)*-.0018*deep+deep*.30,ray=ns(vec2(rx*.038+t*.06,t*.10))*.6+ns(vec2(rx*.10-t*.08,5.))*.4; w+=vec3(.20,.36,.32)*smoothstep(.42,.85,ray)*exp(-deep/90.);
    float tur=flow(qw,vel,vec2(.30,.55),0.); w*=.62+.76*tur;
    float ca=pow(1.-clamp(lace(vec2(qw.x*.05,p.y*.12)+tur*1.5),0.,1.),7.); w+=vec3(.26,.38,.31)*ca*exp(-hb/9.)*exp(-deep/70.)*(1.-foam)*(1.-mud);
    vec3 br=mix(vec3(.13,.085,.05),vec3(.47,.35,.23),exp(-deep/42.))*(.45+1.1*tur); w=mix(w,br,clamp(mud*(.62+.75*tur),0.,.95));
    if(foam>.01){float n=flow(qw,vel,vec2(.42,.60),9.),bub=lace(vec2(p.x*.16,p.y*.18+t*.9)+n*2.);
      vec3 air=mix(vec3(.50,.76,.79),vec3(.70,.60,.47),mud*.8); w=mix(w,air,foam*exp(-dn/(8.+58.*foam))*smoothstep(.34,.68,n)*.85); w+=.20*foam*exp(-dn/(6.+34.*foam))*(1.-smoothstep(.0,.16,bub));
      float cap=foam*exp(-dn/(2.5+10.*foam))*smoothstep(.22,.58,n+.3*(1.-bub)); w=mix(w,vec3(.97,.985,.985)*(.86+.18*n)-vec3(.05,.11,.17)*mud,clamp(cap*1.6,0.,1.));}
    {float thin=1.-smoothstep(10.,70.,thick); w=mix(w,mix(vec3(.05,.30,.36),vec3(.30,.24,.17),mud*.7)*(.7+.6*tur)+vec3(.55)*foam*exp(-dn/(1.5+.12*thick)),thin*.82);} // a shallow sheet keeps its colour instead of turning white
    w=mix(w,vec3(.90,.99,.98),.80*smoothstep(1.5,.3,d)); c=mix(c,w,smoothstep(0.,1./dpr,p.y-s));
  }
  float km=xm/1000.,sea=max(smoothstep(-.14,-.02,km),smoothstep(1.,4.,bed-y0-crv.x*(km-crv.y)*(km-crv.y))),dry=1.-sea;
  vec3 skyc=c; float ht0=0.,bed0el=hi-(bed-pad)*mPy;
  // trees: real height in metres, stretched with the terrain
  float th=max(tree/mPy*mix(mix(.34,1.,smoothstep(-.25,-2.2,km)),1.,conif),1.2)*dry*(1.-e2.z*.75)*(1.-e2.w); 
  if(p.y<=bed+1.&&th>.4){float c1=max(6.,7./un),c2=max(12.,7./un),k=mix(crown(qw.x/c1),crown(qw.x/c2),lf),k2=mix(crown(qw.x/c1+.5+40.),crown(qw.x/c2+.25+40.),lf)*.8,ht=th*max(k,k2),y=bed-p.y;
    float fc=abs(fract(qw.x/c1)-.5); bool near=mx<.6,trunk=near&&y<ht*.30; if(y<ht&&!(trunk&&fc>.035)){float g=y/th,n=ns(qw*vec2(.8,.8)),li=.45+.65*g+.25*(n-.5)+.18*step(k2,k); vec3 f=mix(mix(vec3(.10,.27,.11),vec3(.36,.50,.20),n),mix(vec3(.05,.20,.13),vec3(.20,.36,.20),n),conif)*li; float tid=hs(vec2(floor(qw.x/c1),71.)),lv=step(.5,ns(qw*1.7)); if(conif<.5&&!trunk){f=mix(f,vec3(.46,.54,.43)*li,step(.90,tid)*.5*lv); f=mix(f,vec3(.56,.22,.56),step(tid,.06)*lv*.8*step(.45,g)); f=mix(f,vec3(.94,.76,.14),step(.06,tid)*step(tid,.09)*lv*.85*step(.45,g));} if(plc>1.5){vec3 g2=plc<2.5?(km>-36.2?vec3(.36,.47,.20):km>-70.5?vec3(.68,.60,.33):km>-127.?vec3(.42,.55,.24):vec3(.31,.42,.19)):(km>-39.7?vec3(.38,.44,.21):km>-77.?vec3(.45,.43,.25):vec3(.64,.56,.33)); if(plc>3.5)g2=km<-37.&&km>-53.3||km>-33.2?vec3(.34,.44,.22):km<-70.3&&km>-107.6?vec3(.42,.50,.24):mix(vec3(.17,.29,.16),vec3(.27,.38,.18),step(.7,tid)); f=g2*li*(.75+.5*n);} if(trunk)f=vec3(.24,.17,.12)*(.7+.6*n); if(inw>.5)f=mix(f,c,.45+.4*mud); c=mix(c,f,smoothstep(0.,.8,ht-y)); ht0=1.;}}
  // jucara and coconut palms standing above the canopy, seen when close enough
  if(conif<.5&&plc<2.5&&mx<.75&&mx>.35&&th>.4&&(plc<1.5||km>-36.||km<-70.5)&&p.y<bed){float S=6.4,i=floor(xm/S),r1=hs(vec2(i,91.)); if(r1>.62){float hp=(tree*mix(.55,1.1,smoothstep(-.25,-2.2,km)))*(.75+.4*hs(vec2(i,17.)))*step(.2,1.-e2.z),z=(bed-p.y)*mPy,sw=.35*sin(t*.8+i)*pow(clamp(z/max(hp,1.),0.,1.),2.),dx=(fract(xm/S)-.5)*S-sw-.03*z*(r1-.8); vec3 pc=c; if(z<hp&&abs(dx)<.16)pc=vec3(.47,.41,.33)*(.75+.3*step(.5,fract(z*1.8))); vec2 e=vec2(dx,z-hp); float ra=length(e),an=atan(e.y,e.x); if(ra<2.6&&e.y>-1.9&&abs(fract((an+ra*ra*.11*sign(e.x))*1.6+r1)-.5)>.5-.40*(1.-ra/2.9))pc=mix(vec3(.09,.24,.07),vec3(.38,.54,.18),.5+.5*sin(an*7.)); c=inw>.5?mix(pc,c,.5):pc;}}
  // up close, whole trees in real metres: firs of WA-8 or the closed forest of the Bertioga plain, with rail, posts and wires in front
  float clo=smoothstep(.55,.35,mx)*step(.4,th)*step(plc<1.5?e2.z:0.,.05)*(plc>1.5?step(e2.w,.66):1.-e2.w)*step(.5,dry); if(clo>0.&&p.y<bed+.5){float z=(bed-p.y)*mPy,wd=mix(smoothstep(-.25,-1.6,km),1.,conif),T=plc>1.5?tree*(1.-e2.w):tree; bool dn=false; vec3 tc=c;
    for(int r=0;r<3&&!dn;r++){float S=mix(5.8,6.4,conif)+float(r),q0=xm/S+float(r)*.37; for(int j=0;j<3&&!dn;j++){float i=floor(q0)+(j==0?0.:j==1?-1.:1.),h1=hs(vec2(i,float(r)*17.+3.)),h2=hs(vec2(i,float(r)*17.+60.)),h3=hs(vec2(i,float(r)*17.+94.)),dy=(q0-i-.5)*S+(h1-.5)*2.,sh=1.-.22*float(r);
      if(conif>.5){float H=T*(.72+.45*h2),w=min((H-z)*.21,4.2+1.4*h3)*smoothstep(-.05,.22,z/H),ph=(z+abs(dy)*.55)/(.9+.035*max(H-z,0.))+h1*9.,tf=fract(ph),jag=.5+.5*(1.-tf)*(.6+.8*hs(vec2(floor(ph),step(0.,dy)+h1*50.))); if(z<H&&z>.6&&abs(dy)<w*jag+(ns(vec2(dy*2.2+h1*40.,z*3.))-.5)*.9*smoothstep(0.,3.,w)){tc=needle(vec2(dy,z)+h1*30.,h2*20.,sh*(.55+.55*(1.-tf))*(.5+.75*smoothstep(.1,.95,z/H)),mx);dn=true;} else if(abs(dy)<.30-.006*z&&z<H*.7){tc=vec3(.22,.17,.14)*sh*(.6+.8*ns(vec2(dy*9.,z*1.5)));dn=true;}}
      else{float H=mix(4.6,T*(.62+.40*h2),wd),zc=H*.62,ry=H*.40,rx=mix(2.6,3.1+1.6*h1,wd); vec2 g=vec2(dy,z); float e=length(vec2(dy/rx,(z-zc)/ry))+(ns(g*.62+h1*70.)-.5)*.5+(ns(g*2.1+h2*30.)-.5)*.22+(ns(g*7.)-.5)*.12; if(z<H*1.2&&e<.93){tc=broad(g+h1*40.,h2*30.,fract(h1*7.3+h3),sh*(.42+.75*smoothstep(-.95,.75,(z-zc)/ry)),mx);dn=true;} else if(r==0&&z<H*(.10+.34*ns(vec2(xm*.45,9.))+.08*ns(vec2(xm*2.6,3.)))){tc=broad(vec2(xm*1.,z),5.,h3,.40+.45*z/(H*.4),mx);dn=true;} else if(h2>.6&&abs(dy-.05*z*(h3-.4))<.13&&z<zc){tc=vec3(.42,.37,.29)*sh*(.6+.6*ns(vec2(dy*8.,z*2.)));dn=true;}}}}
    if(!dn){float top=T*wd*(.34+.30*fb(vec2(xm*.13,4.)))+(1.-wd)*2.; if(z<top){tc=conif>.5?vec3(.06,.08,.05)*(1.+.9*ns(vec2(xm,z))):broad(vec2(xm,z),11.,.3,.36,mx);dn=true;}}
    if(dn&&inw>.5)tc=mix(tc,c,.45+.4*mud); if(dn)c=mix(c,tc,clo); else if(ht0>.5)c=mix(c,skyc,clo);
    if(conif<.5&&plc<1.5&&bed0el<45.){vec3 k0=c; float fw=mx; if(z>.44&&z<.76)c=vec3(.20,.20,.22)+.42*smoothstep(.62,.74,z)-.10*smoothstep(.06,0.,abs(z-.6)); else if(z>0.&&z<.5&&fract(xm/4.)<.035+fw*.2)c=vec3(.5,.48,.44); float px=(fract(xm/38.)-.5)*38.; if(z>0.&&z<9.8&&abs(px)<.15+fw*.35)c=vec3(.44,.40,.35); float sag=.55*(1.-pow(2.*fract(xm/38.+.5)-1.,2.)); for(int k=0;k<3;k++)c=mix(c,vec3(.13,.14,.16),clamp(1.-abs(z-(9.6-.38*float(k)-sag))/(fw*.8+.01),0.,1.)*min(1.,.05/fw+.15)); if(inw>.5)c=mix(c,k0,.6); c=mix(k0,c,clo);}}
  // buildings: heights and widths in metres, same scale as the ground
  if(e2.z>.02&&p.y<=bed+1.){float S=42.*exp2(ceil(max(0.,log2(1.6*mx/42.)))),bi=floor(xm/S),f=fract(xm/S),r=hs(vec2(bi,11.)),r2=hs(vec2(bi,23.)); float H=e2.y*mix(.18,1.,r*r*r)*step(r2,e2.z),y=(bed-p.y)*mPy,ed=S<43.?step(.1,f)*step(f,.9):1.;
    if(y<H&&ed>.5){vec3 w=mix(vec3(.80,.76,.70),mix(vec3(.45,.55,.62),vec3(.70,.55,.45),hs(vec2(bi,5.))),r2*.9)*(.70+.30*smoothstep(.1,.9,f)); float fl=3.4/mPy; if(fl>2.6)w*=.66+.34*step(.45,fract(y/3.4))*(mx<1.2?step(.35,fract(xm/3.)):1.); else w*=.86; if(H>100.)w=mix(w,vec3(.36,.47,.56),.6); if(inw>.5)w=mix(w,c,.5+.35*mud); c=w;}}
  // the cut through the ground: soil, weathered rock and bedrock, with thicknesses in metres
  float e=p.y-bed;
  if(e>0.){float dm=e*mPy/sqrt(1.+e2.x*e2.x*.5),wv=lodn(qw*vec2(.5,.5)+90.),n=lodn(qw),gr=ns(qw*1.1),g=clamp((p.y-pad)/(R.y-pad),0.,1.);
    float fol=lodn(vec2(qw.x*.35+qw.y*.25,qw.y*1.5-qw.x*.35)),cr=abs(lodn(vec2(qw.x*.8,qw.y*.5)+200.)-.5);
    vec3 rock=mix(mix(vec3(.30,.20,.17),vec3(.52,.36,.29),fol),mix(vec3(.27,.23,.21),vec3(.45,.38,.33),fol),conif); rock*=.82+.36*gr; rock*=1.-.45*smoothstep(.018,.0,cr);
    vec3 sap=mix(vec3(.60,.36,.21),vec3(.55,.45,.33),conif)*(.72+.55*n),lat=mix(vec3(.62,.26,.13),vec3(.46,.33,.21),conif)*(.75+.5*n),top=vec3(.17,.11,.07)*(.8+.5*gr);
    float w2=.55+.9*wv; vec3 so=mix(sap,rock,smoothstep(40.*w2,75.*w2,dm)); so=mix(lat,so,smoothstep(14.*w2,24.*w2,dm)); so=mix(top,so,smoothstep(1.2*w2,2.4*w2,max(dm,e*.0+dm)));
    vec3 sand=mix(vec3(.82,.70,.50),vec3(.58,.46,.33),smoothstep(0.,30.,dm))*(.85+.3*gr); so=mix(so,mix(sand,rock,smoothstep(12.*w2,34.*w2,dm)),sea);
    if(e2.w>1.02){float ld=e2.w-1.,q=ld-dm; vec3 lw=mix(vec3(.05,.20,.30),vec3(.16,.47,.56),exp(-dm/16.))*(.85+.3*lodn(qw*vec2(.4,1.2)+t*.05)); lw=mix(lw,vec3(.80,.94,.96),.7*smoothstep(1.6,.4,e)); vec3 silt=mix(vec3(.55,.48,.36),so,smoothstep(0.,-26.,q)); so=mix(silt,lw,smoothstep(-.5*mPy,.5*mPy,q));}
    if(thick>1.)so*=mix(.78,1.,smoothstep(0.,14.,e)); so*=.72+.28*smoothstep(0.,3.,e); so=mix(so*(1.08-.30*g),vec3(.294,.122,.09),smoothstep(.70,1.,g));
    c=mix(c,so,smoothstep(0.,1./dpr,e));}
  o=vec4(c,1.);}
