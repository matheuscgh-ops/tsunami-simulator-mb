// ---- land along a real road (Washington, and the plain of Osaka and Kyoto). The table P brings heights and uses of the land at four distances on each side; everything here is drawn from it.
// What costs is kept near: houses have doors and windows up to 160 m, walls and roofs up to 900 m; from there on they are colour and height on the ground, and past 3 km a flat skyline.
// uses: 0 water, 1 forest, 2 pasture and scattered trees, 3 fields, 4 grass and parks, 5 homes, 6 shops and offices, 7 industry
int near(float D){return int(clamp(log(max(D,D0)/D0)/LG*(N-1.)+.5,0.,N-1.));}
float pick(vec4 c,float a){return a<190.?c.x:a<640.?c.y:a<1900.?c.z:c.w;}
// the use of the land is kept by place, not by distance: one column for each 250 m of the road, going round every 160. A tree or a house is then the same from wherever you see it
int plot(float x){return int(mod(floor(max(0.,-x)/250.+.5),160.));}
float useAt(float D,vec2 q){float a=abs(q.x);return pick(texelFetch(P,ivec2(plot(q.y),q.x<0.?5:6),0),a*(.78+.44*ns(q*.004+5.)));}
float lateral(float g0,vec4 h,float a){a=max(0.,a-15.);return a<75.?mix(g0,h.x,a/75.*(a/75.)*(3.-a/37.5)):a<335.?mix(h.x,h.y,(a-75.)/260.):a<1085.?mix(h.y,h.z,(a-335.)/750.):mix(h.z,h.w,min(1.,(a-1085.)/1900.));}
float tops(float k,vec2 q,float D,float dens){if(k==0.||k==3.||k==4.)return 0.;float s=smoothstep(110.,300.,D)*smoothstep(16.,34.,abs(q.x));
  if(k==1.)return s*(17.+15.*ns(q*.06)+9.*ns(q*.19))*(MAP==1?1.-.60*smoothstep(-15500.,-8500.,q.y):1.);if(k==2.)return s*22.*smoothstep(.56,.70,ns(q*.013+3.))*(.5+.6*ns(q*.12));
  float b=smoothstep(500.,900.,D);return s*(k==5.?(4.+9.*ns(q*.05)*step(.45,ns(q*.031+8.)))*b+15.*smoothstep(.62,.74,ns(q*.024+2.))*(1.-dens):b*(5.+(6.+(MAP==4?64.:40.)*dens*dens)*smoothstep(.45,.85,ns(q*.03+9.))));}
// ground (y) and water (x) at a distance D and to the side; X positive on the left going inland. fine: with the tops of trees and roofs
vec4 cellR(int i,float D,float X,float x,bool fine){vec4 q=texelFetch(P,ivec2(i,0),0),lv=texelFetch(P,ivec2(i,2),0);float a=abs(X),g=lateral(q.y,texelFetch(P,ivec2(i,X<0.?3:4),0),a);
  float w=max(lv.x,X<0.?lv.y:lv.z);if(g<w-.05)return vec4(w,g,q.z,q.w);if(fine&&D>110.){g+=(ns(vec2(X,x)*.011)-.5)*clamp(a*.02-1.,0.,9.);g+=tops(useAt(D,vec2(X,x)),vec2(X,x),D,texelFetch(P,ivec2(i,1),0).y);}return vec4(g,g,0.,0.);}
vec4 cellS(float D,float X,float x,bool fine){float i=clamp(log(max(D,D0)/D0)/LG*(N-1.),0.,N-1.01);int k=int(i);return mix(cellR(k,D,X,x,fine),cellR(k+1,D,X,x,fine),i-float(k));}
float bio(float x){float k=texelFetch(P,ivec2(plot(x),5),0).x;return k==1.?10.:k>4.5?9.:12.;} float urbL(float x){return at(abs(x-xp),1).y;}
float gw=0.; bool lots(float b){return false;} float canopy(vec2 q,float D){return 0.;}
bool wood(float D,vec2 q); float woodF(float D,vec2 q){float k=useAt(D,q);float a=ns(vec2(sign(q.x)*7.,q.y*.0031)+4.),b=ns(vec2(sign(q.x)*3.,q.y*.021)+9.);float c=a*.75+b*.25;return k==1.?c-.22:k==2.?c-.62:k==4.?b-.72:k==5.?c-.74:-1.;}
bool wood(float D,vec2 q){return woodF(D,q)>0.;}
#if MAP==1
// the first 15 km from the beach look like Ocean City and Ocean Shores in winter: low spruce and pine, bare alder, shrubs up to the verge, grey sand and a ditch of brown water beside the asphalt
float shore(float x){return smoothstep(-15500.,-8500.,x);}
float deep(float x){return smoothstep(-300.,-900.,x);} // past the dunes: moss and ferns by the road and a wall of taller spruce
int shrub(float r,bool front,float x){float k=deep(x);return front?(r<mix(.32,.16,k)?12:r<mix(.56,.34,k)?13:r<mix(.76,.58,k)?11:r<.92?10:14):(r<mix(.34,.52,k)?10:r<.66?14:r<.90?11:12);}
vec2 size(int k,vec4 h,float x){float H=k==10?(5.5+7.5*h.y)*(1.+.45*deep(x)):k==14?6.+6.*h.y:k==11?4.5+4.5*h.y:k==12?2.3+2.6*h.y:1.6+1.5*h.y;return vec2(H,k==10?min(4.4,.38*H):k==14?2.7:k==11?3.2:k==12?2.5+1.1*h.x:1.7+.8*h.x);}
vec3 verge(vec3 c,float X,float x,float D,float gr,out float w){w=0.;float k=shore(x);if(k<=0.||D>1800.||x>-70.)return c;float s=sign(X),a=X<0.?-X-(roff>1.?1.9:4.7):X-roff-6.9;
  vec3 lawn=mix(L(.52,.46,.26),L(.37,.39,.19),ns(vec2(X,x)*.4+9.))*(.45+.75*gr);lawn=mix(lawn,L(.58,.42,.23)*(.5+.6*gr),.5*smoothstep(.5,.75,fb2(vec2(X,x)*.16)));
  if(a<0.)return X>1.9&&X<roff-4.7?mix(c,lawn,k):c;
  float wob=.55*ns(vec2(x*.21,s*5.))+.2*ns(vec2(x*1.1,s)),in1=deep(x),on=smoothstep(.44+.16*in1,.54+.16*in1,ns(vec2(x*.0085,s*7.+3.))),dc=2.1+wob,hw=.70+.40*ns(vec2(x*.13,s*3.+20.)),e=abs(a-dc),wt=on*(1.-smoothstep(hw-.10,hw+.08,e));
  vec3 gv=mix(L(.50,.46,.41),L(.31,.30,.30),ns(vec2(X*1.3,x*.4)))*(.62+.55*gr),ta=mix(L(.76,.65,.42),L(.48,.45,.24),ns(vec2(X*.6,x*.25)+4.))*(.45+.8*gr);
  vec3 moss=mix(L(.45,.45,.19),L(.36,.38,.19),ns(vec2(X,x)*.9))*(.45+.7*gr);ta=mix(ta,mix(L(.40,.27,.19),ta,ns(vec2(X*.5,x*.3)+40.)),in1);vec3 o=mix(gv,mix(mix(lawn,moss,in1),ta,smoothstep(1.5,4.5,a)),smoothstep(.55,.95,a-wob+.9*in1));o*=1.-.55*on*smoothstep(.55,.05,abs(e-hw));
  vec2 q=vec2(a*2.6,x*.55);q+=1.6*vec2(ns(q*.8+t*.05),ns(q*.8+31.));float fm=smoothstep(.60,.70,ns(q*vec2(2.4,1.)))*step(.45,ns(vec2(x*.06,s*9.)))*smoothstep(60.,15.,D);
  o=mix(o,mix(L(.27,.16,.08),L(.86,.80,.68),fm),wt);w=wt*(1.-.85*fm)*k;return mix(c,o,k*(1.-smoothstep(9.,18.,a)));}
#endif
vec3 seam(vec3 a,vec3 b,float e){return mix(a,b,clamp(e,0.,1.));}
// lots: depth and width; streets: BX apart along the way and BY across it, two rows of lots back to back between them
#if MAP==4
const vec2 CS=vec2(18.,12.); const float BX=36.,BY=108.,SW=2.7,HT=140.;
#else
const vec2 CS=vec2(36.,18.); const float BX=72.,BY=216.,SW=4.3,HT=46.;
#endif
vec3 gcol(vec2 q,float D,float gr){gw=0.;float k=useAt(D,q),fw=D/F,n1=fb2(q*.35),n2=ns(q*.045+3.),dn=at(D,1).y; vec3 c;
  vec3 gn=mix(L(.36,.45,.20),L(.52,.53,.27),n2)*(.52+.55*gr);
  if(k==1.)return mix(L(.27,.23,.15),L(.25,.32,.15),smoothstep(.35,.65,n2*.6+.4*n1))*(.45+.7*gr);
  if(k==2.){c=mix(gn,L(.62,.58,.34)*(.5+.6*gr),smoothstep(.40,.66,ns(q*.009+7.)));float f=min(abs(fract(q.x/140.)-.5)*140.,abs(fract(q.y/170.)-.5)*170.);return mix(c,L(.20,.27,.12),smoothstep(3.,1.,f)*.6);}
#if MAP==4
  if(k==3.){vec2 kq=q/vec2(39.,28.),e=abs(fract(kq)-.5)*vec2(39.,28.),id=floor(kq);float r=hs(id+3.),bd=step(min(19.5-e.x,14.-e.y),.55);c=mix(L(.36,.49,.19),L(.62,.60,.28),smoothstep(.35,.9,r))*(.72+.28*sin(q.x*21.)*smoothstep(.10,.02,fw))*(.62+.45*gr);if(r<.24){c=L(.20,.24,.20);gw=.95*(1.-bd);}return mix(c,L(.46,.44,.26)*(.6+.6*gr),bd);} // rice, some of it flooded
#endif
  if(k==3.){vec2 id=floor(q/vec2(150.,210.));float r=hs(id);c=mix(L(.42,.52,.22),mix(L(.66,.58,.36),L(.36,.28,.20),step(.7,r)),smoothstep(.3,.5,r));return c*(.62+.45*gr)*(.86+.2*sin((r<.5?q.x:q.y)*2.2)*smoothstep(.6,.1,fw));}
  if(k==4.)return gn*1.05; if(k==0.)return MAP==4?L(.56,.55,.52)*(.62+.40*gr):L(.40,.36,.28)*(.6+.5*gr);
  float sx=abs(fract(q.x/BX+.5)-.5)*BX,sy=abs(fract(q.y/BY+.5)-.5)*BY,s=min(sx,sy); vec3 as=L(.44,.44,.44)*(.74+.30*n1);
#if MAP==4
  if(k==5.){c=mix(L(.58,.56,.52),L(.66,.63,.56),n2)*(.68+.34*gr);c=mix(c,L(.36,.40,.22)*(.5+.6*gr),smoothstep(.66,.72,ns(q*.21+40.)+.12*(n1-.5))*step(4.,s));}
#else
  if(k==5.){c=mix(gn,L(.60,.58,.54)*(.8+.2*gr),step(abs(fract(q.y/18.)-.30)*18.,1.7)*step(sx,13.));c=mix(c,L(.66,.65,.61)*(.8+.2*gr),step(s,6.6)*step(5.2,s));}
#endif
  else c=mix(L(.52,.51,.49),L(.60,.58,.53),n2)*(.70+.30*gr); {float bk=1.-smoothstep(26.,44.,abs(q.x-roff*step(0.,q.x)));if(k>5.5&&MAP==1)c=mix(c,gn,bk*step(2.,at(D,2).w+1.5));} c=mix(c,as,step(s,SW)*step(MAP==4?16.:24.,abs(q.x))); c=mix(c,L(.90,.88,.80),step(s,.10+fw*.4)*step(.5,fract((sx<sy?q.y:q.x)/9.))*smoothstep(.5,.1,fw)*.8);
  float fa=smoothstep(.7,3.,fw); if(fa>0.){float l=exp2(floor(log2(max(1.,fw)))); vec2 b=floor(q/(vec2(CS.y)*l)); float r=hs(b+3.); vec3 m=r<.42?mix(L(.36,.36,.38),L(.55,.52,.48),hs(b)):r<.62?L(.74,.72,.68):r<.80?L(.46,.46,.46):L(.17,.26,.12); if(k>5.5)m=mix(m,L(.70,.70,.70),.35);c=mix(c,m*(.8+.4*hs(b+9.)),fa);} return c;}
// ---- buildings. Models of the Pacific Northwest, one row each. A: half depth, half width, height of the walls, roof (slope; +1 two slopes, 9 flat). B: second volume: shift along the street, half width, height, features
// features: 1 porch, 2 garage door, 4 chimney, 8 shingles above and boards below, 16 upright boards, 32 brick, 64 dormer
#if MAP==1
const vec4 HA[16]=vec4[16](vec4(4.6,3.6,2.7,1.75),vec4(5.2,3.4,2.7,1.95),vec4(4.4,4.0,3.0,.55),vec4(5.6,3.3,5.2,1.80),vec4(4.2,3.4,2.6,1.60),vec4(4.8,4.2,5.4,.50),vec4(3.3,6.6,2.5,1.22),vec4(5.4,4.0,3.2,1.70),
  vec4(4.6,7.2,2.8,1.35),vec4(5.4,5.6,5.5,.42),vec4(5.8,5.2,5.7,1.62),vec4(5.0,6.0,5.4,1.40),vec4(6.2,4.2,8.2,9.),vec4(5.2,6.4,2.9,.34),vec4(6.0,4.8,5.8,1.85),vec4(5.6,5.8,5.6,9.));
const vec4 HB[16]=vec4[16](vec4(0.,2.4,2.3,1.),vec4(0.,2.2,2.3,69.),vec4(2.4,1.6,2.4,8.),vec4(0.,3.2,2.5,13.),vec4(-2.,1.4,2.2,16.),vec4(0.,3.8,2.6,73.),vec4(0.,0.,0.,16.),vec4(1.6,2.1,2.4,5.),
  vec4(5.4,2.9,2.6,2.),vec4(4.0,3.0,2.8,2.),vec4(-3.8,3.0,2.8,66.),vec4(4.2,3.1,2.8,10.),vec4(0.,2.8,2.6,18.),vec4(-5.,2.9,2.6,34.),vec4(3.4,3.0,2.8,75.),vec4(-3.4,2.8,2.7,18.));
int model(vec2 c,float kind,float dn){float r=hs(c+31.);return kind<.5?int(r*8.):kind<1.5?8+int(r*8.):r<.55?int(hs(c+33.)*8.):8+int(hs(c+33.)*8.);}
vec3 paint(vec2 c,float kind){float r=hs(c+15.),k=hs(c+19.);return kind<.5||kind>1.5?(r<.22?mix(L(.90,.89,.84),L(.84,.82,.74),k):r<.40?mix(L(.52,.62,.66),L(.40,.50,.58),k):r<.56?mix(L(.58,.62,.50),L(.44,.50,.40),k):r<.70?mix(L(.72,.62,.44),L(.80,.74,.56),k):r<.84?mix(L(.56,.30,.24),L(.46,.26,.22),k):L(.50,.42,.36)):(r<.34?mix(L(.72,.70,.65),L(.62,.62,.60),k):r<.58?mix(L(.60,.56,.48),L(.50,.47,.42),k):r<.76?mix(L(.48,.54,.58),L(.38,.43,.48),k):r<.90?mix(L(.54,.56,.46),L(.64,.62,.52),k):L(.86,.85,.82));}
vec3 slate(vec2 c){float r=hs(c+5.),k=hs(c+9.);return r<.62?mix(L(.25,.26,.28),L(.40,.40,.41),k):r<.82?mix(L(.34,.28,.24),L(.45,.38,.32),k):r<.93?k<.5?L(.20,.38,.30):L(.30,.37,.28):k<.5?L(.24,.42,.64):L(.55,.57,.60);}
#endif
#if MAP==4
// twenty houses of Kansai. 0 to 7: old ones, dark tiles and dark boards; 8 to 15: today's boxes with a balcony; 16 to 19: small flats and shops with a home above
// features here: 1 roof over the door, 16 upright boards, 32 that roof has no posts, 64 dark boards below, 128 smaller upper floor, 256 balcony, 512 the upper floor is flat
const vec4 HA[20]=vec4[20](vec4(4.4,5.2,2.8,.50),vec4(4.5,5.0,2.9,.42),vec4(4.7,3.2,5.4,1.46),vec4(4.3,4.6,5.5,1.44),vec4(4.5,5.2,2.9,.45),vec4(4.6,5.4,3.1,.62),vec4(4.7,3.0,4.6,1.48),vec4(3.6,3.4,5.0,1.50),
  vec4(4.4,4.3,5.9,9.),vec4(4.5,4.2,5.8,1.18),vec4(4.6,2.9,8.6,9.),vec4(4.6,3.1,8.4,.34),vec4(4.3,4.7,5.6,.42),vec4(4.2,4.4,5.7,1.30),vec4(4.4,4.6,3.0,9.),vec4(4.5,3.6,5.9,1.62),vec4(4.0,5.6,5.6,.22),vec4(4.6,3.6,8.8,9.),vec4(4.6,4.0,6.4,9.),vec4(4.2,4.6,5.9,9.));
const vec4 HB[20]=vec4[20](vec4(0.,1.3,2.3,65.),vec4(.3,3.7,5.6,192.),vec4(0.,3.0,2.5,97.),vec4(0.,4.4,2.6,33.),vec4(-1.4,3.2,5.6,128.),vec4(0.,2.0,2.4,65.),vec4(0.,2.9,2.5,97.),vec4(0.,0.,0.,64.),
  vec4(-1.2,2.4,2.9,256.),vec4(1.4,2.2,2.9,256.),vec4(0.,2.5,5.7,256.),vec4(0.,2.7,2.9,272.),vec4(-1.,2.9,2.9,256.),vec4(1.5,2.4,2.9,272.),vec4(.8,3.4,5.9,640.),vec4(0.,2.2,2.9,256.),vec4(0.,5.4,2.9,256.),vec4(0.,3.5,3.0,33.),vec4(0.,3.9,2.7,33.),vec4(-1.,3.0,2.9,256.));
int model(vec2 c,float kind,float dn){float r=hs(c+31.),q=hs(c+33.),old=kind>2.5?.86:kind>1.5?.30-.2*dn:kind>.5?.46:.62;return r<old?int(q*8.):r<old+(1.-old)*(kind>1.5&&kind<2.5?.62:.84)?8+int(q*8.):16+int(q*4.);}
vec3 paint(vec2 c,float m){float r=hs(c+15.),k=hs(c+19.);return m<8.?(r<.55?mix(L(.90,.87,.79),L(.82,.75,.62),k):r<.80?mix(L(.70,.62,.48),L(.60,.52,.40),k):mix(L(.44,.35,.27),L(.34,.27,.21),k)):(r<.34?mix(L(.93,.93,.91),L(.86,.86,.84),k):r<.52?mix(L(.72,.73,.74),L(.58,.60,.62),k):r<.66?mix(L(.36,.36,.38),L(.26,.26,.28),k):r<.86?mix(L(.84,.78,.67),L(.74,.66,.54),k):mix(L(.56,.42,.32),L(.62,.44,.36),k));}
vec3 slate(vec2 c){float r=hs(c+5.),k=hs(c+9.);return r<.52?mix(L(.27,.29,.32),L(.38,.40,.43),k):r<.76?mix(L(.46,.48,.51),L(.56,.58,.60),k):r<.90?mix(L(.36,.28,.24),L(.46,.35,.28),k):mix(L(.24,.33,.42),L(.32,.43,.52),k);}
#endif
vec3 toLight(vec3 al,vec3 n,vec3 d,float D){vec3 nv=vec3(n.x*dir,n.y,n.z*dir);return al*(sunC*max(dot(nv,S),0.)+amb*(.74+.26*n.y))+al*beam(d.xy/max(d.z,.05),D);}
// a wall with doors, windows, cladding and trim; a: along it, y: up, fr: it faces the street
vec3 face(float a,float y,float H,vec2 ci,vec3 al,vec3 n,vec3 d,float D,int ft,bool fr,float hz){float fw=D/F,det=smoothstep(.34,.05,fw),nd=max(night,rain*.45); vec3 em=vec3(0.),c=al*(.88+.16*ns(vec2(a,y)*.8+ci));
#if MAP==4
  if((ft&64)>0&&y<2.7)c=mix(L(.27,.20,.15),L(.40,.31,.23),hs(ci+47.))*(1.-.35*det*step(.80,fract(a*4.5)))*(.8+.3*ns(vec2(a*5.,y*.8)));else if((ft&16)>0&&y>2.9)c=mix(L(.42,.30,.22),L(.32,.32,.34),step(.5,hs(ci+48.)))*(1.-.2*det*step(.86,fract(a*3.4)));else c*=1.-.05*det*step(.95,fract(y/1.45));
#else
  if((ft&32)>0&&y<1.4)c=mix(L(.52,.30,.23),L(.42,.24,.19),hs(floor(vec2(a*4.,y*12.))))*.95; else if((ft&16)>0)c*=1.-.22*det*step(.86,fract(a*2.4)); else if((ft&8)>0&&y>2.8)c=mix(c*.82,c,step(.12,fract(y*4.5)))*mix(1.,.86+.2*hs(floor(vec2(a*3.,y*4.5))),det); else c*=1.-.16*det*smoothstep(.16,.0,fract(y*5.2));
#endif
  c*=mix(.72,1.,smoothstep(0.,.5,y)); float fl=2.75,st=floor(y/fl),yy=y-st*fl,cw=2.7,ix=floor(a/cw),fx=(fract(a/cw)-.5)*cw,has=step(.22,hs(vec2(ix,st)+ci*3.+n.xz)); bool dr=fr&&y<2.25&&abs(a)<.95; float wd=.55+.35*hs(ci+44.),wn=step(abs(fx),wd)*step(.95,yy)*step(yy,2.2)*has*step(y,H),tr=step(abs(fx),wd+.13)*step(.82,yy)*step(yy,2.33)*has*step(y,H);
  if((ft&2)>0&&fr&&H<3.){float g=step(abs(a),2.35)*step(y,2.2);c=mix(c,L(.90,.89,.86)*(1.-.18*det*step(.90,fract(y*1.9))-.06*det*step(.94,fract(a*1.1))),g);if(g>.5)return toLight(c,n,d,D);}
  if(dr){vec3 dc=hs(ci+51.)<.4?L(.50,.16,.13):hs(ci+52.)<.5?L(.20,.30,.38):L(.88,.87,.84);c=abs(a)<.50?dc*(1.-.2*det*step(.7,abs(fract(y*1.1)-.5)*2.)):abs(a)<.62?L(.92,.92,.90):c;if(abs(a)<.62)return toLight(c,n,d,D);}
  c=mix(c,L(.93,.93,.91),tr*det); vec3 gl=L(.09,.12,.15)+sky(normalize(vec3(-d.x,.28,d.z)),false)*.24; float mull=step(.035,abs(fx))*step(.035,abs(yy-1.6)); c=mix(c,gl,wn*mix(.55,mix(.6,1.,mull),det)); em=vec3(1.5,1.02,.55)*wn*nd*.8*step(.38,hs(vec2(ix,st)+ci+61.)); return toLight(c,n,d,D)+em;}
vec3 roofing(vec3 q,vec3 n,vec3 al,vec3 d,float D){float fw=D/F,u1=abs(n.x)>abs(n.z)?q.x:q.z,v1=abs(n.x)>abs(n.z)?q.z:q.x; vec3 c=al*(.80+.34*ns(vec2(v1*1.3,u1*2.6)))*(1.-.22*smoothstep(.2,.04,fw)*step(.86,fract(u1*3.4)));
#if MAP==4
  c*=1.-.34*smoothstep(.12,.03,fw)*smoothstep(.25,.0,abs(fract(v1*3.2)-.5)); // rows of round tiles
#endif
  c=mix(c,L(.26,.34,.16),.45*conif*smoothstep(.62,.80,ns(vec2(v1,u1)*.8+al.xy*90.))); if(n.y<.05)c=L(.90,.90,.87); return toLight(c,n,d,D);}
// a building that stands on a slope: gy is the ground at its middle, w the water over it. Keeps the nearest hit in Dt
bool block(vec3 ro,vec3 rd,vec2 hf,float y0,float H,vec2 ci,vec3 al,vec3 d,int ft,bool fr,float side,float w,inout float Dt,out vec3 tc){vec3 n;float a=hull(ro,rd,hf,y0,H,.0001,0.,n);if(a<=0.||a>=Dt)return false;vec3 q=ro+rd*a;if(q.y<w)return false;Dt=a;if(n.y>.5)tc=toLight(L(.50,.50,.50)*(.8+.3*ns(q.xz)),n,d,a);else{bool fc=n.x*side>.5&&fr;tc=face(abs(n.x)>.5?q.z:q.x,max(0.,q.y),H,ci,al,n,d,a,ft,fc,hf.y);}return true;}
bool home(vec3 ro,vec3 rd,vec2 ci,float side,float kind,float dn,float w,vec3 d,inout float Dt,out vec3 tc){int m=model(ci,kind,dn); vec4 A=HA[m],B=HB[m]; vec3 al=paint(ci,MAP==4?float(m):kind),rl=slate(ci),n,t2; int ft=int(B.w+.5); bool got=false,flat1=A.w>8.; tc=vec3(0.); float sc=.94+.14*hs(ci+71.),sl=A.w>8.?0.:A.w>1.?A.w-1.:A.w,gb=A.w>1.?1.:0.; vec2 hf=A.xy*sc; bool far1=Dt<0.; float Hw=A.z;
  // walls, with the triangle under a roof of two slopes
  float a=hull(ro,rd,hf,-3.,Hw,gb>.5&&!flat1?sl:.0001,gb>.5?1.:0.,n); if(a>0.&&a<Dt){vec3 q=ro+rd*a;if(q.y>w){Dt=a;tc=n.y>.3?roofing(q,n,flat1?L(.52,.52,.52):rl,d,a):face(abs(n.x)>.5?q.z:q.x,max(q.y,0.),Hw,ci,al,n,d,a,ft,n.x*side>.5&&(ft&2)==0,hf.y);got=true;}}
  if(!flat1){float e=hull(ro,rd,hf+vec2(.55,.5),Hw-.06-(gb>.5?.0:0.),Hw,sl,gb,n);if(e>0.&&e<Dt){vec3 q=ro+rd*e;if(q.y>w&&(gb<.5||n.y>.05||q.y<Hw+.1)){Dt=e;tc=roofing(q,n,rl,d,e);got=true;}}}
#if MAP==4
  if((ft&128)>0){vec3 r4=ro-vec3(0.,0.,B.x);vec2 h4=vec2(hf.x*.70,B.y);bool fl=(ft&512)>0;float e=hull(r4,rd,h4,Hw,B.z,.0001,0.,n);if(e>0.&&e<Dt&&(ro+rd*e).y>w){vec3 q=r4+rd*e;Dt=e;tc=n.y>.5?toLight(L(.52,.52,.52),n,d,e):face(abs(n.x)>.5?q.z:q.x,q.y,B.z,ci,al,n,d,e,0,false,h4.y);got=true;}
    if(!fl){e=hull(r4,rd,h4+vec2(.75),B.z-.06,B.z,.52,hs(ci+81.)<.5?1.:0.,n);if(e>0.&&e<Dt&&(ro+rd*e).y>w){Dt=e;tc=roofing(r4+rd*e,n,rl,d,e);got=true;}} return got;}
  if((ft&256)>0){float e=hull(ro-vec3(side*(hf.x+.5),0.,B.x),rd,vec2(.5,B.y),B.z-.16,B.z+1.02,.0001,0.,n);if(e>0.&&e<Dt&&(ro+rd*e).y>w){vec3 q=ro+rd*e;float r=hs(ci+83.);vec3 bc=r<.5?L(.90,.90,.88):r<.75?L(.46,.33,.24):L(.62,.68,.70);bc*=q.y>B.z+.94?.7:1.-.25*smoothstep(.12,.03,e/F)*step(.8,fract(q.z*(r<.5?.9:7.)));Dt=e;tc=toLight(bc,n,d,e);got=true;} return got;}
  if(B.y>.5){vec3 r2=ro-vec3(side*(hf.x+.6),0.,B.x*sc);float e=hull(r2,rd,vec2(.75,B.y+.15),2.45,2.60,.34,0.,n);if(e>0.&&e<Dt&&(ro+rd*e).y>w){Dt=e;tc=roofing(r2+rd*e,n,rl,d,e);got=true;}}
  return got;
#endif
  if(B.y>.5){vec3 r2=ro-vec3(side*(hf.x+((ft&2)>0?1.6:1.2)),0.,B.x*sc);vec2 h2=vec2((ft&2)>0?2.6:1.3,B.y); if((ft&1)>0){ // a porch: roof on posts
      float e=hull(r2,rd,h2+vec2(.25),2.45,2.62,.18,0.,n);if(e>0.&&e<Dt&&(ro+rd*e).y>w){Dt=e;tc=roofing(r2+rd*e,n,rl,d,e);got=true;} float f=hull(r2,rd,h2,-2.,.42,.0001,0.,n);if(f>0.&&f<Dt&&(ro+rd*f).y>w){Dt=f;tc=toLight(L(.60,.56,.50),n,d,f);got=true;} if(Dt<260.)for(int j=0;j<2;j++){vec3 r3=r2-vec3(side*(h2.x-.12),0.,(j==0?-1.:1.)*(h2.y-.12));float g=hull(r3,rd,vec2(.09),.4,2.5,.0001,0.,n);if(g>0.&&g<Dt){Dt=g;tc=toLight(L(.90,.90,.87),n,d,g);got=true;}}}
    else{if(block(r2,rd,h2,-3.,B.z,ci+3.,al,d,ft,true,side,w,Dt,t2)){tc=t2;got=true;}float e=hull(r2,rd,h2+vec2(.4),B.z-.05,B.z,.42,0.,n);if(e>0.&&e<Dt&&(ro+rd*e).y>w){Dt=e;tc=roofing(r2+rd*e,n,rl,d,e);got=true;}}}
  if(Dt<300.&&(ft&4)>0){float e=hull(ro-vec3(0.,0.,hf.y*.55),rd,vec2(.42,.34),Hw,Hw+sl*hf.x+1.1,.0001,0.,n);if(e>0.&&e<Dt){Dt=e;tc=toLight(L(.46,.27,.21),n,d,e);got=true;}}
  return got;}
#if MAP==4
// blocks of flats with a balcony on every floor, narrow office buildings with upright signs, and the towers round Umeda. One in three lots of a row may join into one wide block
bool tall(vec3 ro,vec3 rd,vec2 ci,float side,float kind,float dn,float w,float use,vec3 d,inout float Dt,out vec3 tc){vec3 n; tc=vec3(0.); vec2 g=vec2(ci.x,floor(ci.y/3.)); bool wide=hs(g+41.)<.42; if(wide){ro.z+=(ci.y-g.y*3.-1.)*CS.y;ci=g+vec2(0.,500.);} float r=hs(ci+91.),r2=hs(ci+92.); bool first=ci.x==0.||ci.x==-1.; vec2 hf=vec2(first?4.1:5.6+1.2*r2,wide?16.6:5.0+.6*r2); if(first)ro.x+=side*1.7;
  float fl=dn>.6?3.7:3.05,H=use>6.5?6.+4.*r:fl*(3.+floor(r*(3.+(wide?6.:4.)*dn+8.*dn*dn))); bool sky1=dn>.72&&hs(ci+47.)<.40; if(sky1)H+=fl*floor(8.+20.*r2*(dn-.3)); H+=.9; float a=hull(ro,rd,hf,-3.,H,.0001,0.,n); if(a<=0.||a>=Dt)return false; vec3 q=ro+rd*a; if(q.y<w)return false; Dt=a; vec3 nv=vec3(n.x*dir,n.y,n.z*dir); float s=abs(n.x)>.5?q.z+hf.y:q.x+hf.x,y=max(q.y,0.),nd=max(night,rain*.5),fw=a/F;
  if(n.y>.5){tc=toLight(L(.58,.60,.58)*(.75+.35*ns(q.xz*.6)),n,d,a);return true;}
  float k=hs(ci+93.); vec3 al=use>6.5?mix(L(.72,.74,.75),L(.55,.62,.66),r):k<.36?mix(L(.86,.84,.79),L(.76,.73,.67),r2):k<.62?mix(L(.70,.60,.49),L(.60,.48,.39),r2):k<.82?mix(L(.66,.68,.70),L(.50,.52,.55),r2):mix(L(.56,.36,.29),L(.48,.31,.26),r2);
  bool flats=use<6.5&&!sky1&&(wide||dn<.5)&&abs(n.x)>.5; if(flats&&y>fl){float f=fract(y/fl),st=floor(y/fl),cw=5.6,ix=floor(s/cw),fx=fract(s/cw),det=smoothstep(1.2,.25,fw); vec3 par=(k<.5?L(.93,.93,.91):hs(ci+95.)<.5?L(.60,.68,.70):al*1.08)*(.85+.15*step(.05,abs(f-.02))),in1=L(.30,.31,.32)*(sunC*.10+amb*1.1)+sky(normalize(vec3(-d.x,.3,d.z)),false)*.10+vec3(1.,.80,.52)*nd*.9*step(.45,hs(vec2(ix,st)+ci*3.)); in1=mix(in1,al*(sunC*.10+amb*.8),step(.72,abs(fx-.5)*2.)); in1+=L(.85,.86,.88)*(sunC*.2+amb)*.7*step(.66,hs(vec2(ix,st)+ci+7.))*step(abs(fx-.42),.13)*step(.45,f)*step(f,.78)*det; vec3 lt=toLight(par,n,d,a); tc=f<.40?lt:mix(in1,lt*.55,step(.92,f)); tc=mix(tc,toLight(al,n,d,a),step(.955,abs(fx-.5)*2.)); tc=mix(mix(lt,in1,.45),tc,det);}
  else tc=use>6.5?toLight(al*(1.-.18*step(.8,fract(s*1.2))*smoothstep(.3,.06,fw)),n,d,a):wall(vec2(s,y),H,ci,al,nv,d,a,sky1&&r<.7||k>.9?1.:0.);
  if(use<6.5&&y<3.2){float sc4=fract(s/4.),gl=step(.06,sc4)*step(sc4,.94)*step(.3,y)*step(y,2.5);vec3 sh=(L(.10,.12,.13)*(amb+sunC*.2)+sky(normalize(vec3(-d.x,.22,d.z)),false)*.28)*(.75+.5*ns(vec2(s*1.6,y*2.)))+vec3(1.,.86,.62)*(.10+.95*nd)*(.4+.6*ns(vec2(s*.9,3.)));tc=mix(toLight(al*.85,n,d,a),sh,gl);if(y>2.55&&y<3.1&&k<.7){vec3 sg=r<.3?L(.80,.12,.12):r<.5?L(.10,.36,.68):r<.7?L(.12,.50,.30):L(.93,.74,.14);tc=sg*(sunC*max(dot(nv,S),0.)*.8+amb)+sg*nd*1.1;}}
  // tank on the roof and the tall sign that hangs over the pavement
  float a2=hull(ro-vec3(hf.x*.3,0.,hf.y*.2),rd,vec2(1.4,1.6),H,H+2.3,.0001,0.,n); if(a2>0.&&a2<Dt){Dt=a2;tc=toLight(L(.74,.76,.77),n,d,a2);}
  if(dn>.36&&hs(ci+63.)<.62&&Dt<700.){float sh=min(H-1.,9.+9.*r); vec3 r2v=ro-vec3(side*(hf.x+.6),0.,hf.y*.8*sign(r2-.5)); float a3=hull(r2v,rd,vec2(.58,.16),4.,sh,.0001,0.,n); if(a3>0.&&a3<Dt){vec3 p=r2v+rd*a3; float r5=hs(ci+64.); vec3 sc=r5<.26?L(.80,.12,.12):r5<.38?L(.95,.78,.12):r5<.58?L(.10,.36,.68):r5<.72?L(.12,.52,.30):r5<.88?L(.93,.93,.92):L(.90,.40,.10); vec2 gq=vec2(p.x/1.16+.5,(p.y-4.)/1.15),gf=fract(gq)-.5; float ink=step(max(abs(gf.x),abs(gf.y)),.36)*step(.46,hs(floor(gq*5.)+ci*3.)); sc=mix(sc,r5>.72&&r5<.88?L(.72,.10,.10):L(.96,.96,.94),ink); tc=sc*(sunC*.35+amb)+sc*nd*1.5; Dt=a3;}}
  return true;}
#else
// shops, offices and apartment blocks: taller where the town is busier
bool tall(vec3 ro,vec3 rd,vec2 ci,float side,float kind,float dn,float w,float use,vec3 d,inout float Dt,out vec3 tc){vec3 n;float r=hs(ci+91.),r2=hs(ci+92.); tc=vec3(0.); vec2 hf=vec2(12.+3.*r,7.2+1.4*r2); float H=use>6.5?6.+4.*r:dn>.55&&r2<dn?3.4*(3.+floor(r*(3.+9.*dn*dn))):4.4+3.4*floor(r*2.6); float a=hull(ro,rd,hf,-3.,H,.0001,0.,n); if(a<=0.||a>=Dt)return false; vec3 q=ro+rd*a; if(q.y<w)return false; Dt=a; vec3 nv=vec3(n.x*dir,n.y,n.z*dir); float s=abs(n.x)>.5?q.z+hf.y:q.x+hf.x,y=max(q.y,0.);
  if(n.y>.5){tc=toLight(L(.56,.56,.55)*(.75+.35*ns(q.xz*.6)),n,d,a);return true;}
  bool brick=r2<(kind>1.5?.42:.30); vec3 al=use>6.5?mix(L(.70,.72,.74),L(.52,.58,.62),r):brick?mix(L(.52,.29,.22),L(.62,.44,.33),r):hs(ci+93.)<.5?mix(L(.80,.77,.71),L(.66,.64,.60),r):mix(L(.55,.58,.60),L(.72,.68,.58),r); if(use>6.5)al*=1.-.18*step(.8,fract(s*1.2))*smoothstep(.3,.06,a/F); tc=use>6.5?toLight(al,n,d,a):wall(vec2(s,y),H,ci,al,nv,d,a,!brick&&r>.72&&dn>.5?1.:0.); float nd=max(night,rain*.5);
  if(use<6.5&&y<3.4){float sc4=fract(s/4.),g=step(.07,sc4)*step(sc4,.93)*step(.45,y)*step(y,2.55),mu=step(.035,abs(sc4-.5))*step(.05,abs(y-2.05)),dr=step(abs(sc4-.5),.14)*step(hs(vec2(floor(s/4.),ci.x)),.4);vec3 sh=(L(.10,.12,.13)*(amb+sunC*.2)+sky(normalize(vec3(-d.x,.22,d.z)),false)*.30)*(.75+.5*ns(vec2(s*1.6,y*2.)))+vec3(1.,.82,.56)*(.05+.95*nd)*(.4+.6*ns(vec2(s*.9,3.)));tc=mix(toLight(brick?al*.8:L(.62,.60,.56),n,d,a),sh,max(g,dr*step(y,2.3))*mix(1.,mu,smoothstep(.3,.05,a/F)));vec3 sg=r<.3?L(.66,.14,.12):r<.55?L(.12,.30,.50):r<.75?L(.14,.38,.26):L(.88,.62,.16);if(y>2.7&&y<3.35)tc=sg*(sunC*max(dot(nv,S),0.)+amb)+sg*nd*.9;} return true;}
#endif
// walk over the lots the ray crosses, nearest first. Stops at the first solid thing, and skips ahead whenever the ray is above everything there
bool rfield(float K2,vec3 d,float lim,out vec3 tc,out float Dt){float D=max(.8,sideB(deck>.5?9.:8.)); Dt=lim; tc=vec3(0.); float grow1=1.; vec2 o2=vec2(0.,xp),r=vec2(u*dir,dir); if(abs(r.x)<1e-4)r.x=1e-4; float rl2=dot(r,r);
  for(int s=0;s<WALK;s++){if(D>Dt||D>900.)return Dt<lim; aim(D);o2=vec2(uo*dir,xp);r=vec2(us*dir,dir);if(abs(r.x)<1e-4)r.x=1e-4;rl2=dot(r,r); vec2 p=o2+r*(D+.02); if(p.y>-90.)return Dt<lim; float zr=eye+(v+K2*D)*D; vec4 r1=at(D,1); if(zr>r1.w+(MAP==4?30.+110.*r1.y*r1.y*r1.y:46.)&&v>-.004)return Dt<lim; vec2 b0=floor(p/72.)*72.; vec2 bc=b0+36.; float Db=max(1.,(bc.y-xp)*dir),k=useAt(Db,bc); bool built=k>4.5; float g0=cellR(near(D),D,p.x,p.y,false).y,hm=built?(MAP==4?(k>5.5||r1.y>.13?18.+118.*r1.y*r1.y*r1.y:13.):k>5.5||r1.y>.2?14.+48.*r1.y*r1.y:12.):k==1.||k==2.?44.:0.; float up=zr-g0;
    if(hm<=0.||up>hm+6.){vec2 te=((b0+step(vec2(0.),r)*72.)-o2)/r;D=max(min(te.x,te.y),D)+.05;continue;}
    bool wide=!built&&D>150.; vec2 cs=built?CS:wide?vec2(18.):vec2(9.),ci=floor(p/cs),te=((ci+step(vec2(0.),r))*cs-o2)/r; float De=max(min(te.x,te.y),D)+.02; bool got=false; vec3 q; if(!built){vec2 par=wide?ci:floor(ci*.5),kid=par*2.+step(.5,vec2(hs(par+131.),hs(par+177.)));if(wide){ci=kid;cs*=.5;}else if(ci!=kid)grow1=smoothstep(150.,95.,D);else grow1=1.;if(wide)grow1=1.;} // far away one tree in four is drawn, always the same one; the others grow in as you come near
    aim(max(1.,((ci.y+.5)*cs.y-xp)*dir));o2=vec2(uo*dir,xp);r=vec2(us*dir,dir);if(abs(r.x)<1e-4)r.x=1e-4;rl2=dot(r,r);
    if(built){vec2 c=(ci+.5)*cs; float sd=mod(ci.x,2.)<.5?-1.:1.; 
#if MAP==4
      c.x-=sd*1.2; bool hw=c.x>0.&&c.x<(roff>1.?roff+11.:8.)||deck<.5&&roff<1.&&abs(c.x)<13.;
#else
      c.x-=sd*2.5; float fr=at(max(1.,Db),2).w>.5?21.:0.; bool hw=c.x>0.&&c.x<(roff>1.?roff+22.:13.+fr)||c.x<=0.&&c.x>-13.-(roff>1.?0.:fr);
#endif
      float cross1=abs(fract(c.y/BY+.5)-.5)*BY,occ=hs(ci+17.); if(!hw&&cross1>(MAP==4?7.:12.)&&(MAP==1||length(c-vec2(-469.,-51290.))>40.&&length(c-vec2(252.,-52425.))>34.)&&occ<(MAP==4?.93:k<5.5?.90:.80)){float Dc=clamp((c.y-xp)*dir,1.,1200.); vec4 cg=cellR(near(Dc),Dc,c.x,c.y,false); float dn=at(Dc,1).y; if(cg.x-cg.y<9.){float gy=cg.y,vk=v+K2*Dc; vec3 ro=vec3(uo*dir-c.x,eye-gy,xp-c.y),rd=vec3(us*dir,vk,dir); float kind=at(Dc,2).w,w=cg.x-cg.y>.05?cg.x-cg.y:-9.; bool big=k>5.5||hs(ci+18.)<(MAP==4?dn*.9-.16:dn*.55-.12); if(big?tall(ro,rd,ci,sd,kind,dn,w,k,d,Dt,q):home(ro,rd,ci,sd,kind,dn,w,d,Dt,q)){tc=q;got=true;}}}
      // a tree or two in the yard
      float a=hs(ci+11.); if(MAP==1&&a<(k<5.5?.62:.18)){float a2=hs(ci+23.); vec2 e=vec2(c.x-sd*(13.+3.*a2),(ci.y+(a<.3?.06:.94))*cs.y)-o2; float Dc=dot(e,r)/rl2; if(Dc>1.&&Dc<Dt&&abs(e.x)>15.&&!(e.x>0.&&e.x<roff+13.)){vec4 cg=cellR(near(Dc),Dc,e.x,e.y+xp,false); float dy=-(e.x*r.y-e.y*r.x)/sqrt(rl2),z=eye+(v+K2*Dc)*Dc-cg.y; bool fir=a2>.45; float H=fir?13.+13.*a2:5.+5.*a2,R=fir?2.6:2.4+1.6*a2; if(z>max(0.,cg.x-cg.y)&&abs(dy)<R*1.65&&plant(fir?8:0,dy,z,H,R,vec4(a,a2,fract(a*7.3+a2),fract(a2*9.1+a)),Dc/F,d,q)){Dt=Dc;tc=q*1.4;got=true;}}}}
    else{vec4 h=rnd4(ci); vec2 c=(ci+.5)*cs+(h.xy-.5)*cs*.6; bool grow=grow1>.05&&(k==1.?h.z<.92:ns(c*.013+3.)>.56&&h.z<.85); if(grow&&abs(c.x)>roff*step(0.,c.x)+17.){vec2 e=c-o2; float Dc=dot(e,r)/rl2; if(Dc>1.&&Dc<Dt){vec4 cg=cellR(near(Dc),Dc,c.x,c.y,false); float dy=-(e.x*r.y-e.y*r.x)/sqrt(rl2),z=eye+(v+K2*Dc)*Dc-cg.y; bool fir=h.w>(MAP==4?.52:k==1.?.16:.5),bam=MAP==4&&ns(c*.017+30.)>.62; float H=MAP==4?(bam?11.+4.*h.y:fir?15.+8.*h.y:8.+6.*h.y):fir?22.+17.*h.y:9.+8.*h.y,R=bam?2.6:fir?(MAP==4?2.7:3.4):3.8; H*=mix(.35,1.,grow1);R*=mix(.5,1.,grow1); int pk=bam?9:fir?8:0;
#if MAP==1
        if(shore(c.y)>hs(ci+205.)){pk=shrub(hs(ci+211.),c.x>0.?c.x<roff+26.:c.x>-24.,c.y);vec2 hr=size(pk,h,c.y);H=hr.x*mix(.35,1.,grow1);R=hr.y*mix(.5,1.,grow1);}
#endif
        if(z>max(0.,cg.x-cg.y)&&z<H*1.1&&abs(dy)<R*1.65&&plant(pk,dy,z,H,R,vec4(h.x,h.y,fract(h.z*13.7),.9),Dc/F,d,q)){Dt=Dc;tc=q*1.5;got=true;}}}}
    D=De;}
  return Dt<lim;}
// the mountains far away: one flat band whose height comes from the real relief in every direction, with snow on what is high
vec3 skyline(vec3 c,float u,float v,vec3 fc){float az=mod(hdg+atan(u),6.283185)/6.283185*120.,f=fract(az);int i=int(az);vec4 a=texelFetch(P,ivec2(i%120,7),0),b=texelFetch(P,ivec2((i+1)%120,7),0);f=f*f*(3.-2.*f);float h=mix(a.x,b.x,f),top=mix(a.y,b.y,f); h*=.90+.20*fb(vec2(az*1.9,3.)); h+=h*.10*(fb(vec2(az*7.,8.))-.5); if(v>h||h<.0015)return c; float e=clamp(v/h,0.,1.),alt=top*e,rk=fb(vec2(az*5.,e*6.+az)); vec3 m=mix(L(.12,.20,.14),L(.34,.36,.36),smoothstep(700.,1500.,alt+500.*(rk-.5))); if(MAP==1)m=mix(m,L(.93,.95,.98),smoothstep(1150.,1500.,alt+700.*(rk-.5))); m*=.62+.75*rk; return mix(m*(sunC*.42+amb),fc,clamp(.34+.30*smoothstep(400.,2600.,top)-.22*e,.22,.7));}
