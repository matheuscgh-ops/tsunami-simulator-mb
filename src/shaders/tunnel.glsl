#version 300 es
precision highp float; uniform sampler2D NZ; uniform vec2 R; uniform float t,dpr,yaw,pit,pos,dir,spd,end,plug,mag; uniform vec4 pw; out vec4 o;
float hs(vec2 p){p=mod(p,289.);p=fract(p*vec2(.1234,.4562)+vec2(.13,.71));p+=dot(p,p.yx+45.32);return fract(p.x*p.y*43.7);}
float ns(vec2 p){vec2 i=floor(p),f=p-i;vec4 h=texelFetch(NZ,ivec2(mod(i,289.)),0);f=f*f*(3.-2.*f);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);} // the four corners of each cell come ready in one texel
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.;a*=.5;}return s;}
// how well the lamps burn at s, by sections of 40 m. pw: x some fail in this round, y the draw, z where the water is, w how much of the line has tripped
float power(float s){if(pw.x<.5)return 1.; float sec=floor(s/40.),h=hs(vec2(sec,pw.y)),h2=hs(vec2(sec+7.,pw.y+3.)),p=max(smoothstep(1100.,60.,pw.z-s),step(pw.z,s)); float fl=step(.42,ns(vec2(t*4.5+sec*5.3,sec)))*(.35+.65*ns(vec2(t*7.,sec+9.)));
  float a=h<p*.45?.0:h<p*.85?fl:1.; if(h2<pw.w)a=min(a,h2>pw.w-.08?fl*.8:0.); return a;}
vec2 vor2(vec2 q){vec2 i=floor(q),f=fract(q);float m=9.,m2=9.;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 g=vec2(a,b),d=g+vec2(hs(i+g),hs(i+g+31.))*.8+.1-f;float k=dot(d,d);if(k<m){m2=m;m=k;}else m2=min(m2,k);}return vec2(sqrt(m),sqrt(m2)-sqrt(m));}
// height of the water above the floor, s metres behind the nose of the surge
float wsf(float x,float s){s+=(ns(vec2(x*.45+3.,t*1.1))-.5)*2.6+.10*x*sin(t*1.3); if(s<-4.)return -1.; float g=s+4.; return min(9.2,1.5*smoothstep(0.,3.,g)*(.55+.9*ns(vec2(x*.9,s*.7-t*3.4)))+9.*smoothstep(3.,17.,g)+(ns(vec2(x*.42+7.,s*.30-t*2.4))-.5)*1.7*smoothstep(1.,7.,g)+(ns(vec2(x*1.5,s*1.1-t*5.2))-.5)*.55*smoothstep(0.,3.,g)+.10*x*x*smoothstep(2.,8.,g)*.5);}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y*dpr-gl_FragCoord.y)/dpr; float F=.72*max(R.x,min(R.y*1.05,R.x*1.15)),u=(p.x-R.x*.5)/F,v=(R.y*.5-p.y)/F+pit; float cx=max(cos(yaw)-u*sin(yaw),.05); u=(sin(yaw)+u*cos(yaw))/cx; v/=cx;
  float rd=step(1.5,mag),RR=mix(4.4,5.6,rd),E=2.15*rd; const float CY=.5,FL=-3.4; // arch radius, arch centre and track level in tunnel heights; E is how far below the train's eye the driver sits
  float Df=v<0.?(FL+E)/v:1e6,Dw=RR/max(abs(u),1e-5),a=u*u+v*v,b=-(CY+E)*v,cc=(CY+E)*(CY+E)-RR*RR,Da=(-b+sqrt(max(0.,b*b-a*cc)))/max(a,1e-7); float yw=v*Dw-E; float D=yw<CY?Dw:Da; bool fl=Df<D; if(fl)D=Df;
  float X=u*D,Yy=v*D-E,s=pos+dir*D; float blur=spd*.018; // metres travelled in one frame: fine detail smears at speed
  float ang=atan(Yy-CY,X),along=yw<CY&&!fl?Yy:ang*RR; vec2 w=vec2(s,along);
  float si=floor(s/620.),sf=fract(s/620.)*620.,ty=floor(hs(vec2(si,5.))*4.); if(si==floor(pos/620.)&&false)ty=0.; float rock=step(.5,ty)*step(ty,1.5),tile=step(1.5,ty)*step(ty,2.5),rib=step(2.5,ty);
  // lamps every 12 m on both sides, 2.3 m above the eye
  float ls=(fract(s/12.)-.5)*12.,pool=exp(-ls*ls/mix(7.,30.,clamp(blur/6.,0.,1.))),upd=exp(-abs(Yy-2.)*.42); vec3 warm=mix(mix(vec3(1.,.78,.48),vec3(.80,.90,1.),rock),mix(vec3(.94,.98,1.),vec3(1.,.55,.26),rib),max(tile,rib)); if(rock>.5){float l2=(fract(s/24.)-.5)*24.;pool=exp(-l2*l2/mix(16.,60.,clamp(blur/6.,0.,1.)))*1.25;} pool=mix(pool,.80,tile); float pwr=power(s); warm*=pwr; vec3 lit=vec3(.012,.014,.018)*(1.-pwr)*0.+vec3(.045,.05,.06)+warm*(.75*pool+.10)*upd;
  float n=fb(vec2(s*.32,along*.55)),drip=fb(vec2(s*1.1,along*.16+3.)),fine=ns(w*7.);
  vec3 c=vec3(.52,.50,.47)*(.62+.55*n)*(1.-.45*smoothstep(.52,.78,drip)); c*=1.-.12*(fine-.5)*exp(-blur*3.);
  float jr=abs(fract(s/2.)-.5)*2.,ja=abs(fract(along/2.3)-.5)*2.3; c*=1.-.55*step(ty,.5)*smoothstep(.035,.0,jr)*exp(-blur*1.2); c*=1.-.40*smoothstep(.03,.0,ja); // lining segments
  c=mix(c,vec3(.40,.47,.36)*.7,.35*smoothstep(.55,.75,fb(vec2(s*.12+9.,along*.4)))*step(Yy,.5)); c=mix(c,vec3(.75,.72,.66),.5*smoothstep(.80,.88,fb(vec2(s*.9+31.,along*.10)))); // damp and lime streaks
  float gls=0.;
  if(!fl){
    if(rock>.5){ // blasted granite: facets with a lit and a dark side, seeping water, bolts and mesh
      vec2 g=vec2(s,along); float e=.16,h0=fb(g*.55)+.5*fb(g*1.7+9.),hx=fb((g+vec2(e,0.))*.55)+.5*fb((g+vec2(e,0.))*1.7+9.),hy=fb((g+vec2(0.,e))*.55)+.5*fb((g+vec2(0.,e))*1.7+9.); float sm=exp(-blur*.55); vec2 gd=vec2(h0-hx,h0-hy)*4.2*sm; float lt=clamp(.62+gd.y*1.2-gd.x*sign(ls)*1.1,.06,1.7);
      c=mix(vec3(.30,.27,.25),vec3(.52,.47,.42),ns(g*.21))*lt; c=mix(c,vec3(.60,.56,.50)*lt,smoothstep(.60,.75,ns(vec2(s*.12+along*.5,along*.35-s*.05)))*.6); c*=1.-.5*smoothstep(.62,.80,h0-.35); float seep=smoothstep(.62,.72,ns(vec2(s*.35,3.)))*smoothstep(.35,.6,ns(vec2(s*2.2,along*.25+t*.25))); c=mix(c,c*.35+vec3(.05,.07,.07),seep*.8); gls+=seep*.8; vec2 bq=vec2(fract(s/2.4)-.5,fract(along/1.9)-.5)*vec2(2.4,1.9); c=mix(c,vec3(.50,.49,.47),smoothstep(.13,.10,length(bq))*sm); c*=1.-.35*smoothstep(.02,.0,min(abs(fract((s+along)*2.)-.5),abs(fract((s-along)*2.)-.5))*.5)*sm*step(1.8,Yy); }
    if(tile>.5){ // glazed tiles up to the springing, dark paint above, long light lines
      vec2 g=vec2(s/.60,along/.30); float r1=hs(floor(g)); vec2 gf=abs(fract(g)-.5); float jt=max(smoothstep(.46,.49,gf.x),smoothstep(.44,.48,gf.y))*exp(-blur*2.); vec3 tl=mix(vec3(.80,.84,.85),vec3(.72,.77,.79),r1)*(1.-.10*drip); tl=mix(tl,vec3(.10,.30,.52),step(abs(Yy+.55),.20)); tl=mix(tl,vec3(.38,.40,.41),jt*.7); tl*=1.-.30*smoothstep(-1.6,-3.2,Yy)*n; c=mix(tl,vec3(.16,.18,.20)*(.7+.5*n),step(1.45,Yy)); gls+=.10+.10*r1; }
    if(rib>.5){ // steel arches every 3 m with corrugated sheet between them
      float rs=(fract(s/3.)-.5)*3.; float co=sin(along*26.)*.5+.5; c=vec3(.34,.31,.29)*(.55+.55*mix(co,.5,clamp(blur*.3,0.,1.)))*(.7+.5*n); c=mix(c,vec3(.42,.22,.12),smoothstep(.50,.78,fb(vec2(s*.4,along*.7)))*.75); float be=smoothstep(.17,.14,abs(rs)); c=mix(c,vec3(.30,.31,.32)*(.55+.8*smoothstep(.15,-.15,rs*dir)),be*exp(-blur*.12)); c*=1.-.6*smoothstep(.55,.17,abs(rs))*(1.-be)*exp(-blur*.4); }
    float rg=abs(sf-310.); if(rg>308.6){c=vec3(.55,.56,.57)*(.5+.6*n);} // steel collar between one section and the next
  }
  if(!fl){for(int k=0;k<4;k++){float cy2=-.35-.24*float(k),d2=abs(Yy-cy2-.05*sin(s*1.05)*exp(-blur)); if(X<0.&&yw<CY)c=mix(c,vec3(.10,.10,.11)+.10*smoothstep(.05,.0,abs(Yy-cy2-.02)),smoothstep(.055,.035,d2));} // cable runs
    if(X<0.&&yw<CY)c=mix(c,vec3(.35,.36,.37),smoothstep(.06,.03,abs(fract(s/3.)-.5)*3.)*step(-1.35,Yy)*step(Yy,-.1)*exp(-blur*1.5));
    if(X>0.&&yw<CY){float h=smoothstep(.05,.02,abs(Yy+1.25)); c=mix(c,vec3(.75,.74,.70),h);} // handrail
    float ex=(fract(s/125.)-.5)*125.; if(X>0.&&yw<CY&&abs(ex)<.8&&Yy<-.55&&Yy>-2.6)c=vec3(.10,.16,.13)*(1.+step(.70,abs(ex))); // cross-passage door
  }else{float ax=abs(X); vec3 slab=vec3(.40,.39,.37)*(.65+.5*fb(vec2(s*.5,X*1.3))); slab*=1.-.5*smoothstep(.05,.0,abs(fract(s/5.)-.5)*5.)*exp(-blur);
    if(rd>.5){float px=D/F; c=vec3(.30,.30,.32)*(.90+.16*fb(vec2(s*.5,X*1.3)))*(.9+.2*fine*exp(-blur)); c*=1.-.14*smoothstep(.6,.0,abs(abs(fract(X/3.6+.5)-.5)*3.6-.85)); vec3 wl=vec3(.95,.94,.88); float lw=.07+px*.4; c=mix(c,wl,(1.-smoothstep(lw*.8,lw*1.25,abs(ax-4.7)))*min(1.,.14/px)); c=mix(c,wl,(1.-smoothstep(lw*.8,lw*1.25,abs(ax-1.8)))*min(1.,.14/px)*mix(step(fract(s/12.),.34),.34,clamp(blur/9.,0.,1.))); c=mix(c,vec3(.55,.54,.50)*(.7+.4*n),step(5.0,ax)); gls=.03;}
    else if(mag<.5){c=mix(vec3(.17,.16,.15)*(.7+.6*fine),slab,step(ax,1.55)); float pad=step(abs(fract(s/.65)-.5),.23)*step(abs(ax-.74),.28); c=mix(c,vec3(.24,.24,.25),pad*exp(-blur*2.)); c=mix(c,vec3(.20,.19,.19),step(abs(ax-.74),.28)*(1.-exp(-blur*2.))*.7);
      float rl=smoothstep(.060,.045,abs(ax-.74)); c=mix(c,vec3(.55,.50,.45),rl); gls=rl*1.3; if(X>2.7){c=vec3(.50,.49,.46)*(.7+.4*n); c=mix(c,vec3(.95,.75,.12),step(X,2.85));} c=mix(c,vec3(.05),step(abs(ax-2.1),.12)*.8);}
    else{c=slab*.8; float gd=step(1.5,ax)*step(ax,2.6); c=mix(c,vec3(.72,.73,.72),gd); c=mix(c,vec3(.30,.33,.38),gd*step(.5,fract(s/1.35))*exp(-blur*1.5)); c=mix(c,vec3(.16,.35,.60),smoothstep(.06,.03,abs(ax-1.5)));}
    float wet=smoothstep(.45,.70,fb(vec2(s*.10,X*.6+5.))); gls+=wet*mix(.35,.05,rd); lit=vec3(.04,.045,.055)+warm*(.42*pool+.09);}
  c*=lit*1.75; c+=warm*gls*(.55*exp(-ls*ls*.5)+.06)*.55;
  if(tile>.5&&!fl){float st=smoothstep(.10,.06,abs(Yy-1.62)); c=mix(c,vec3(1.05,1.08,1.1)*mix(.12,1.2,pwr),st); c+=pwr*vec3(.75,.85,1.)*.22*exp(-abs(Yy-1.62)*2.6); float bl=smoothstep(.045,.02,abs(Yy+1.55)); c=mix(c,vec3(.15,.55,1.),bl); c+=pwr*vec3(.05,.25,.6)*.25*exp(-abs(Yy+1.55)*3.5);}
  if(tile>.5&&fl){float a1=RR-abs(X); c+=pwr*vec3(.75,.85,1.)*.20*exp(-a1*.55)*(.6+.8*fine);}
  // distance plates and signals on the wall
  {float ks=(fract(s/250.)-.5)*250.; if(!fl&&X<0.&&yw<CY&&abs(ks)<.62+blur*.15&&abs(Yy-1.15)<.26){vec2 k=vec2(ks/.62,(Yy-1.15)/.26); float d1=step(abs(k.y),.55)*step(.35,hs(floor(vec2(k.x*4.+9.,k.y*3.)+si)))*step(abs(k.x),.8); c=mix(vec3(.05,.22,.42),vec3(.9,.93,.95),d1*.85)*(.5+.6*pool);}
   float gs=(fract(s/310.+.31)-.5)*310.; vec2 gq=vec2(gs,Yy+.35); if(!fl&&X>0.&&yw<CY){if(abs(gs)<.28&&abs(gq.y)<.62)c=vec3(.03); vec3 gc=hs(vec2(floor(s/310.+.31),2.))>.35?vec3(.10,1.,.45):vec3(1.,.10,.05); c+=gc*(smoothstep(.17,.12,length(gq-vec2(0.,.2)))*1.4+.35*exp(-length(gq-vec2(0.,.2))*2.2));}}
  // jet fans hanging from the vault, in pairs
  for(int k=3;k>=0;k--){float Sx=124.,ix=dir>0.?ceil((pos+.5)/Sx)+float(k):floor((pos-.5)/Sx)-float(k),Dc=(ix*Sx-pos)*dir; if(Dc<1.||Dc>D)continue; float yc=CY+RR-1.15+E,xc=(u>0.?1.:-1.)*1.35,r2=.52; vec2 e=vec2(u*Dc-xc,v*Dc-yc); float le=length(e); vec3 fc2=vec3(0.); float al=0.,De=Dc; if(le<r2){float an=atan(e.y,e.x)+t*14.; al=1.; fc2=le>r2*.86?vec3(.55,.56,.57):le<.12?vec3(.35):mix(vec3(.05),vec3(.26,.27,.28),smoothstep(.2,.8,abs(fract(an*.955)-.5)*2.));} else {float A=u*u+v*v,B=u*xc+v*yc,C=xc*xc+yc*yc-r2*r2,ds=B*B-A*C; if(ds>0.&&A>1e-7){De=(B-sqrt(ds))/A; if(De>Dc&&De<Dc+4.4){al=1.; float ny=(v*De-yc)/r2; fc2=vec3(.60,.61,.62)*(.55-.45*ny)*(1.-.5*smoothstep(.10,.03,abs(fract((De-Dc)/1.45)-.5)*1.45));}}} if(De<D&&al>0.){float l3=(fract((pos+dir*De)/12.)-.5)*12.; c=fc2*(vec3(.10,.11,.12)+warm*(.35+.8*exp(-l3*l3/12.)));D=De;}}
  // the glow each lamp leaves in the damp air
  if(tile<.5)for(int k=0;k<5;k++){float Sx=rock>.5?24.:12.,ix=dir>0.?ceil(pos/Sx-.5)+float(k)+.5:floor(pos/Sx+.5)-float(k)-.5,De=(ix*Sx-pos)*dir; if(De<.8||De>D+2.)continue; vec2 e=vec2(abs(u*De)-RR+.12,v*De-E-2.); float q1=length(e); c+=warm/max(pwr,.02)*step(.02,pwr)*power(ix*Sx)*(.10*exp(-q1*1.5)+.030*exp(-q1*.45)+.05*exp(-abs(e.x+.35*max(-e.y,0.))*2.4)*smoothstep(0.,-.4,e.y)*exp(e.y*.6))*exp(-De*.014);}
  // drops falling from the rock
  if(rock>.5||rib>.5){float dp=0.; for(int k=0;k<2;k++){vec2 g=vec2(u*(9.+7.*float(k))+float(k)*3.,v*1.3+t*(2.4+float(k)));vec2 gi=floor(g),gf=fract(g);dp+=step(.90,hs(gi))*smoothstep(.06,.0,abs(gf.x-.5))*smoothstep(.0,.10,gf.y)*smoothstep(.24,.10,gf.y);} c+=warm*dp*.35;}
  // the lamps themselves, smeared by speed, and green exit signs
  if(rd>.5&&!fl&&yw<CY&&Yy<-.4){c=mix(c,c*vec3(1.35,1.33,1.25)+.03,.8); c=mix(c,vec3(.75,.55,.10)*(.4+pool),smoothstep(.09,.05,abs(Yy+.45)));} if(!fl&&abs(Yy-2.)<.13&&tile<.5&&(rock<.5||fract(s/24.)>.40&&fract(s/24.)<.60||false)){float L=.55+blur*.5; c=mix(c,vec3(1.,.93,.76)*mix(.10,1.25,pwr),smoothstep(L+.12,L,abs(ls))*min(1.,1.6/(1.+blur*.5)));}
  float hal=exp(-abs(Yy-2.)*2.2)*exp(-ls*ls*.35)*step(.5,1.-float(fl))*(1.-tile)*(1.-rock); c+=warm*hal*.30;
  float exs=(fract(s/125.)-.5)*125.; if(!fl&&X>0.&&abs(exs)<.55+blur*.3&&abs(Yy+.15)<.17)c=vec3(.10,.95,.45)*(.7+.5*step(.4,fract(exs*2.7)));
  c+=vec3(.55,.05,.03)*exp(-D*.16)*.35*step(0.,dir)*(1.-.75*rd)*(.75+.25*sin(t*3.)); c+=vec3(.95,.95,.85)*exp(-D*.018)*.16*step(dir,0.)*(.6+.5*n); // tail lamps or headlights
  float fog=1.-exp(-D/210.); c=mix(c,vec3(.085,.075,.062)+warm*.03,fog);
  // daylight from the mouth
  float an=length(vec2(u,v)); if(end<2e4){c+=vec3(.80,.92,1.)*exp(-max(0.,end-D)/28.)*.75*step(D,end); c+=vec3(.80,.90,.95)*.045/(an+.02+.0*end)*clamp(260./end,0.,1.); if(D>=end){float sk=smoothstep(-.02,.03,v); c=mix(vec3(.35,.45,.33),vec3(.88,.95,.97),sk)*1.05;}}
  // the water: a tongue runs along the floor, the body behind it fills the bore; each point is shaded as a rolling, foaming surface
  if(plug<2500.){float fl0=v<0.?1.:0.; vec3 lampC=warm;
    // wet floor and walls just ahead of the front, mirroring the lamps
    float ahead=plug-D; if(ahead>0.){float wt=exp(-ahead/16.)*exp(-plug/500.); if(fl)c=mix(c*.55,c+lampC*exp(-ls*ls*.18)*.55*exp(-abs(abs(X)-RR*.6)*.5),wt); else c*=1.-.35*wt*smoothstep(2.,-2.,Yy);}
    float s0=max(.4,plug-5.),s1=plug+24.,hD=-1.; vec3 P=vec3(0.); if(D>s0){float st=(min(D,s1)-s0)/30.,Dm=s0,pd=s0; for(int i=0;i<=30;i++){Dm=s0+st*float(i); float x1=u*Dm,y1=v*Dm-E-FL; float h=wsf(x1,Dm-plug); if(y1<h||Dm>=s1-.01){hD=Dm;break;} pd=Dm;} if(hD<0.&&D>=s1)hD=s1; if(hD>0.){float lo=pd,hi=hD; for(int i=0;i<5;i++){float m=(lo+hi)*.5; if(v*m-E-FL<wsf(u*m,m-plug))hi=m; else lo=m;} hD=hi;
        float x1=u*hD,y1=v*hD-E-FL,sd=hD-plug; float e=.22+hD*.006; vec3 n=normalize(vec3(-(wsf(x1+e,sd)-wsf(x1-e,sd))/(2.*e),1.,-(wsf(x1,sd+e)-wsf(x1,sd-e))/(2.*e)));
        // foam rolling over itself: two layers of billows, with their own light and shade
        vec2 f1=vec2(x1*.75+.35*y1,y1*.9+sd*.55-t*2.6),f2=vec2(x1*2.1-t*.7,y1*2.2+sd*1.3-t*4.4); float b1=fb(f1),b2=fb(f1+vec2(.16,.22)),m1=fb(f2),fine2=ns(vec2(x1*9.-t*3.,y1*9.+sd*5.-t*9.)),fine3=ns(vec2(x1*21.+t*5.,y1*19.+sd*11.-t*17.)); vec2 lv=vor2(vec2(x1*2.6+m1*1.3,y1*2.3+sd*1.4-t*5.)),lv2=vor2(vec2(x1*6.5-m1*2.,y1*5.5+sd*3.2-t*9.)); float lace=clamp(smoothstep(.30,.62,lv.x)*.75+smoothstep(.32,.62,lv2.x)*.30,0.,1.),bil=clamp(.5+(b1-b2)*1.7+(m1-.5)*1.1+(fine2-.5)*.28+(fine3-.5)*.12,0.,1.);
        float swf=(pos+dir*hD)/12.,ln=(floor(swf)+.5)*12.,dz=(ln-(pos+dir*hD))*dir; vec3 pt=vec3(x1,y1,0.),l1=vec3(-RR+.3,5.4,min(dz,-1.2))-pt,l2=vec3(RR-.3,5.4,min(dz,-1.2))-pt; float d1=dot(l1,l1),d2=dot(l2,l2); vec3 nn=normalize(n*vec3(.55,1.,.55)+vec3((m1-.5)*1.8+(fine2-.5)*.35,(b1-.5)*1.2+(fine3-.5)*.2,-.75+(fine2-.5)*.3)); float li=(max(dot(nn,l1/sqrt(d1)),0.)*.85+.15)/(1.+d1*.045)+(max(dot(nn,l2/sqrt(d2)),0.)*.85+.15)/(1.+d2*.045);
        float pf=power(pos+dir*hD); vec3 lampW=vec3(1.,.91,.76)*max(pf,.05),light=lampW*li*2.0+vec3(.060,.075,.085); float edge=smoothstep(1.6,.2,RR-abs(x1))+smoothstep(2.6,.4,8.3-y1),toe=smoothstep(3.5,.0,sd+2.),foam=clamp(smoothstep(.30,.66,b1*.52+m1*.36+.20*lace+.16*edge+.24*toe-.03)+toe*.30*lace,0.,1.);
        vec3 water=mix(vec3(.075,.120,.115),vec3(.22,.31,.29),b1)*(.55+.8*m1),fo=vec3(.90,.95,.95)*(.40+.70*bil)*(.84+.24*lace); vec3 w2=mix(water,fo,foam)*light; vec3 r=reflect(normalize(vec3(u,v,1.)),nn); float sp=pow(max(dot(r,normalize(l1)),0.),24.)/(1.+d1*.03)+pow(max(dot(r,normalize(l2)),0.),24.)/(1.+d2*.03); w2+=lampW*sp*(1.-foam*.6)*1.1+lampW*step(.86,fine3)*smoothstep(.3,.8,li*2.)*.10;
        // timber and rubble carried along
        vec2 dq=vec2(x1*.8+.3*sin(t*2.),y1*1.1+sd*.5-t*1.7),dc=floor(dq),df=abs(fract(dq)-.5); w2=mix(w2,vec3(.10,.065,.04)*light*1.4,step(.90,hs(dc))*step(df.x,.14+.3*hs(dc+3.))*step(df.y,.10)*.9);
        c=mix(w2,vec3(.10,.09,.075),1.-exp(-hD/330.)); }}
    // mist pushed ahead by the trapped air, and drops thrown at you
    float Dv=hD>0.?hD:D,mz=max(0.,min(Dv,plug)-max(plug-26.,0.)),ms=1.-exp(-mz*.055*(.35+1.1*fb(vec2(u*5.+t*.5,v*5.-t*1.6)))); c=mix(c,vec3(.62,.60,.55)*(.20+.55*pool+.15*exp(-plug/60.)),ms*.75*exp(-plug/700.));
    float near=smoothstep(70.,4.,plug); if(near>0.){float q=0.; for(int k=0;k<3;k++){float zz=fract(t*(.9+.35*float(k))+float(k)*.37); vec2 g=vec2(u,v+.02)/mix(.9,.06,1.-zz)*mix(3.,5.,float(k)*.5),i=floor(g),f=fract(g)-.5-(vec2(hs(i+float(k)*9.),hs(i+float(k)*5.+20.))-.5)*.6; float rr=length(f*vec2(1.,.75)); q+=step(.80,hs(i+floor(t*(.9+.35*float(k))+float(k)*.37)*3.))*smoothstep(.09,.02,rr)*zz*(1.-zz)*3.;} c+=vec3(.85,.84,.78)*q*near*.26;}
    if(plug<4.)c=mix(c,vec3(.30,.31,.28)*(.35+.9*fb(vec2(u*3.+t,v*3.-t*2.))),smoothstep(4.,.5,plug));}
  c*=1.-.28*dot(vec2(p/R-.5),vec2(p/R-.5)); o=vec4(pow(clamp(c,0.,1.),vec3(.88)),1.);}
