// ---- Kansai (plc 4): Osaka, Kyoto, the Hiei range, Lake Biwa and Hikone. Included in the landscape of map 4 only
// biomes: 9 dense city, 10 cedar mountains, 11 the lake, 12 rice fields with hamlets
float jbio(float x){return x>-33200.?9.:x>-37000.?12.:x>-53300.?9.:x>-70300.?10.:x>-72050.?12.:x>-103450.?11.:x>-107300.?9.:x>-109300.?12.:10.;}
bool jp(float b){return b==9.||b==12.;}
// how tall the city grows at each point, 0 to 1: Osaka above all, then the middle of each town
float urb(float x){float k=x/1000.; vec4 a=exp(-pow((vec4(k)+vec4(7.6,15.,22.6,28.6))/vec4(4.4,1.8,1.3,1.4),vec4(2.))); return clamp(.16+a.x*.84+a.y*.34+a.z*.42+a.w*.55+.30*exp(-pow((k+1.2)/2.6,2.))+.13*exp(-pow((k+48.4)/2.4,2.))+.12*exp(-pow((k+40.)/2.,2.)),0.,1.)*(x<-70000.?.4:1.);}
const vec2 JC=vec2(13.,12.); // one plot: narrow and deep, as in the old towns
bool jlane(vec2 c){return mod(c.y,7.)==3.||mod(c.x+200.,6.)==4.;}
bool paddy(vec2 c,float b){vec2 k=floor(vec2(c.x+3.,c.y-4.)/vec2(6.,7.)); return abs(c.x+.5)>1.&&hs(k+57.)>(b==12.?.10:.96-.16*step(urb(c.y*12.),.30));}
vec3 jroof(vec2 c){float r=hs(c+5.),k=hs(c+9.);return r<.58?mix(L(.36,.38,.41),L(.50,.52,.55),k):r<.80?mix(L(.40,.31,.26),L(.50,.38,.30),k):r<.90?mix(L(.30,.40,.47),L(.42,.52,.58),k):mix(L(.55,.32,.24),L(.62,.60,.56),k);}
vec3 jwall(vec2 c){float r=hs(c+15.),k=hs(c+19.);return r<.36?mix(L(.90,.88,.82),L(.84,.79,.70),k):r<.58?mix(L(.78,.72,.62),L(.68,.60,.50),k):r<.72?mix(L(.52,.42,.33),L(.38,.30,.24),k):r<.88?mix(L(.74,.75,.76),L(.60,.62,.64),k):mix(L(.60,.44,.36),L(.80,.70,.58),k);}
vec3 jground(vec2 q,float b,float D,float gr,float n1,float n2){float fw=D/F; vec2 ci=floor(q/JC),f=(q/JC-ci-.5)*JC; vec3 c;
  if(b==10.){c=mix(L(.30,.24,.16),L(.27,.33,.16),smoothstep(.35,.65,n2*.6+.4*n1))*(.42+.7*gr); return c;}
  if(b==11.)return L(.30,.42,.44);
  if(paddy(ci,b)){vec2 k=vec2(q.x+39.,q.y-48.)/vec2(39.,28.),e=abs(fract(k)-.5)*vec2(39.,28.),id=floor(k); float r=hs(id+3.),bund=step(min(19.5-e.x,14.-e.y),.55); float row=.72+.28*sin(q.x*21.)*smoothstep(.10,.02,fw); vec3 gn=mix(L(.36,.49,.19),L(.62,.60,.28),smoothstep(.35,.9,r)); c=gn*row*(.62+.45*gr); if(r<.24){c=L(.20,.24,.20); gw=.95;} if(bund>.5){c=L(.46,.44,.26)*(.6+.6*gr);gw=0.;} return c;}
  c=mix(L(.52,.51,.49),L(.60,.57,.50),n2)*(.66+.36*gr); c=mix(c,L(.30,.40,.18)*(.5+.6*gr),step(.66,ns(q*.16+40.))*(1.-urb(q.y)));
  float sy=mod(ci.y,7.)==3.?abs(f.y):99.,sx=mod(ci.x+200.,6.)==4.?abs(f.x):99.; float s=min(sy-0.,sx); if(s<5.8)c=L(.40,.40,.41)*(.72+.30*n1); c=mix(c,L(.88,.88,.86),(step(abs(s-4.3),.09+fw*.3)+step(abs(s),.07+fw*.2)*step(.5,fract((sy<sx?q.x:q.y)/8.)))*step(s,5.8)*smoothstep(.4,.1,fw)*.8);
  // from far away: a carpet of small roofs with grey blocks between them
  float fa=smoothstep(.5,3.,fw); if(fa>0.){float l=exp2(floor(log2(max(1.,fw*.9)))); vec2 k=floor(q/(JC*l)); vec3 m=mix(jroof(k),jwall(k+3.),.35+.35*urb(q.y))*(.75+.5*hs(k+21.)); c=mix(c,mix(m,L(.24,.34,.16),step(.90,hs(k+77.))),fa);} return c;}
float jcanopy(vec2 q,float b){float u=urb(q.y); if(b==10.)return 17.*(.55+.6*ns(q*.09)); if(b==11.)return 0.; if(b==12.)return 5.*step(.55,ns(q*.02)); return (5.+7.*ns(q*.06))+u*u*34.*smoothstep(.48,.85,ns(q*.021+9.));}
bool jcity(vec2 ci,vec4 h,float b,float u,float v,vec3 d,float vk,float wl,float gy,inout float Dt,out vec3 tc){tc=vec3(0.); bool got=false; float ux=urb(ci.y*12.); if(jlane(ci)||abs(ci.x+.5)<1.||paddy(ci,b)||h.x>(b==12.?.42:.95))return false;
  vec2 c=(ci+.5)*JC; if(length(c-vec2(120.,-47650.))<46.||length(c-vec2(-95.,-104300.))<42.)return false; vec3 ro=vec3(-c.x,eye-gy,xp-c.y),rd=vec3(u*dir,vk,dir),n; float tall=step(hs(ci+91.),mix(.06,.82,ux)); 
  if(tall>.5){vec2 hf=vec2(5.7,5.3+.55*h.y); float H=3.2*(3.+floor(h.w*(1.5+h.y*11.*ux)))+.9; float a=hull(ro,rd,hf,0.,H,.0001,0.,n); if(a>0.&&a<Dt){vec3 q=ro+rd*a; if(q.y>wl){Dt=a;got=true; vec3 al=mix(jwall(ci),L(.72,.71,.69),.35); tc=n.y>.5?L(.56,.56,.55)*(.75+.35*ns(q.xz*.9))*(sunC*S.y+amb):wall(vec2(abs(n.x)>.5?q.z+hf.y:q.x+hf.x,q.y),H,ci,al,vec3(n.x*dir,n.y,n.z*dir),d,a,step(.80,h.z)*ux);}}
    // water tank on the roof, and a tall sign on the corner of the avenue
    float a2=hull(ro-vec3(hf.x*.3,0.,hf.y*.2),rd,vec2(1.5,1.7),H,H+2.3,.0001,0.,n); if(a2>0.&&a2<Dt){Dt=a2;got=true;tc=L(.74,.76,.77)*(sunC*max(dot(vec3(n.x*dir,n.y,n.z*dir),S),0.)+amb);}
    if((ci.x==1.||ci.x==-2.)&&h.z<.75&&ux>.3){float sx=ci.x>0.?-hf.x-.65:hf.x+.65,sh=min(H-1.,9.+8.*h.y); vec3 r2=ro-vec3(sx,0.,hf.y*(h.y-.5)); float a3=hull(r2,rd,vec2(.62,.16),4.2,sh,.0001,0.,n); if(a3>0.&&a3<Dt){vec3 q=r2+rd*a3; float r=hs(ci+63.); vec3 sc=r<.26?L(.80,.12,.12):r<.36?L(.95,.78,.12):r<.56?L(.10,.36,.68):r<.70?L(.12,.52,.30):r<.86?L(.93,.93,.92):L(.90,.40,.10); vec2 g=vec2(q.x/1.24+.5,(q.y-4.2)/1.15),gf=fract(g)-.5; float ink=step(max(abs(gf.x),abs(gf.y)),.36)*step(.46,hs(floor(vec2(g.x*5.,g.y*5.))+ci*3.)); sc=mix(sc,r>.70&&r<.86?L(.72,.10,.10):L(.96,.96,.94),ink); float ngt=max(night,rain*.45); tc=sc*(sunC*.35+amb)+sc*ngt*1.5; Dt=a3;got=true;}}
  }else{vec2 hf=vec2(4.7+.7*h.y,4.4+.8*h.z); bool gb=hs(ci+37.)<.55; float ht=hs(ci+21.)<.86?5.6:2.9,st=ci.x<0.?1.:-1.,sl=.46; vec3 n1,n2; float a=hull(ro,rd,hf,0.,ht,gb?sl:0.,1.,n1),e=hull(ro,rd,hf+vec2(.7),ht-.05,ht,sl,gb?1.:0.,n2);
    if(a>0.&&a<Dt&&(e<0.||a<e)){vec3 q=ro+rd*a;if(q.y>wl){Dt=a;tc=house(q,n1,ci,0.,hf,ht,h.w<.4?2.6:-30.,st,a,d,gb);got=true;}} else if(e>0.&&e<Dt){vec3 q=ro+rd*e;if(q.y>wl){Dt=e;tc=house(q,n2,ci,1.,hf,ht,2.6,st,e,d,gb);got=true;}}}
  return got;}
