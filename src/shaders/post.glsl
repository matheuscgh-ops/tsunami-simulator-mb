#version 300 es
precision highp float; uniform sampler2D I; uniform vec2 Rs,Ri,vp; uniform float t,mb,wetL,rain,vig,flash; uniform vec3 tint; uniform vec2 bs; uniform int bn; uniform float bg[17]; uniform vec4 bf; uniform vec3 bx; out vec4 o;
float h(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec3 T(vec2 u){return textureLod(I,clamp(u,.001,.999),0.).rgb;}
// bends of the road: the picture was drawn straight, with the depth of each point in alpha (0 near, 1 sky). k: depth from 0 to 16; gives the place in the straight picture
vec2 sr(vec2 s,float k){int i=int(min(k,15.));float g=mix(bg[i],bg[i+1],k-float(i)),r=bf.z*mix(smoothstep(0.,4.,k),1.,bf.w),c=cos(r),n=sin(r);vec2 q=vec2(s.x*c-s.y*n-g,s.x*n+s.y*c);return vec2((q.x-bx.y)/bx.x/bf.x,q.y/bx.z/bf.y)*.5+.5;}
float dep(vec2 w){float a=texelFetch(I,ivec2(clamp(w,.001,.999)*Ri),0).a;return a*a*16.;}
float hard=0.; // at the edge between near and far the neighbours must not mix, or the outline of what was there stays in the air
vec2 edge(vec2 w){float a=dep(w),m=0.;for(int i=0;i<4;i++)m=max(m,abs(dep(w+vec2(i<2?-.8:.8,i%2==0?-.8:.8)/Ri)-a));if(m>1.2){hard=1.;return(floor(w*Ri)+.5)/Ri;}return w;}
vec2 road(vec2 uv){ // k runs from near to far; a hole behind something near takes what is right beside it at that depth, or the farthest thing around
  vec2 s=(uv-.5)*2.*bf.xy,p=sr(s,16.),p0=p,pw=p;float kl=16.,pk=0.,pf=9.,deep=dep(p);for(int i=0;i<=40;i++){float k=float(i)*.4;vec2 w=sr(s,k);float a=dep(w),f=a-k;if(f<=0.){if(pf>0.&&pf-f<1.4)return sr(s,mix(pk,k,pf/(pf-f)));vec2 w2=sr(s,a);if(abs(dep(w2)-a)<.15)return w2;if(pf>0.&&pf<3.&&i>0&&pk+pf<15.5)return pw;}
  if(a>=deep-.02){deep=a;p=w;kl=k;}pk=k;pf=f;pw=w;}
  if(deep>15.9&&kl<15.9){float a=kl,b=kl+.4;for(int i=0;i<5;i++){float m=(a+b)*.5;if(dep(sr(s,m))>15.9)a=m;else b=m;}p=sr(s,a);vec2 m=2.*p-p0;if(m.x>.002&&m.x<.998&&dep(m)>15.9)return m;} // sky: mirrored at the edge, so the clouds go on without repeating
  return p;} // past the edge of something near, what is behind it is not in the picture: the farthest thing around fills the gap
float lm(vec3 c){return dot(c,vec3(.30,.59,.11));}
void main(){vec2 uv=gl_FragCoord.xy/Rs,px=1./Ri; float as=Rs.x/Rs.y,dr=0.;
  // drops of water on the lens
  if(wetL>.01){for(int k=0;k<2;k++){float sc=k==0?7.:15.; vec2 g=vec2(uv.x*as,uv.y+t*(k==0?.035:.012))*sc,i=floor(g),f=fract(g)-.5; float r=h(i+float(k)*31.),lf=fract(t*.23+r*7.); vec2 e=f-(vec2(h(i+7.),h(i+13.))-.5)*.55; e.y*=.8; float rad=(.05+.15*h(i+3.)*h(i+5.))*smoothstep(1.,.75,lf)*step(1.-wetL*.75,r),q=length(e); if(q<rad){float s=1.-q/rad; uv-=e/sc*smoothstep(0.,.5,s)*(1.3-s)*1.6*vec2(1./as,1.); dr+=(e.y/rad)*.06*smoothstep(0.,.4,s);}}}
  vec2 d=(uv-vp)*mb; if(bn>0)uv=edge(road(uv)); vec3 c;
  if(hard>.5&&mb<.02)c=T(uv);else if(mb>.002){c=vec3(0.); float j=h(gl_FragCoord.xy+t*60.)-.5,w=0.; for(int i=0;i<7;i++){float k=(float(i)+j)/7.-.42; c+=T(uv-d*k); w++;} c/=w;}
  else{ // smooth the edges along their own direction
    vec3 m=T(uv); float a=lm(T(uv+px*vec2(-1,-1))),b=lm(T(uv+px*vec2(1,-1))),e=lm(T(uv+px*vec2(-1,1))),f=lm(T(uv+px*vec2(1,1))),l=lm(m),mn=min(l,min(min(a,b),min(e,f))),mx=max(l,max(max(a,b),max(e,f)));
    vec2 q=vec2(-((a+b)-(e+f)),(a+e)-(b+f)); q=clamp(q/(min(abs(q.x),abs(q.y))+max((a+b+e+f)*.03,.008)),-6.,6.)*px; vec3 s1=.5*(T(uv-q/6.)+T(uv+q/6.)),s2=s1*.5+.25*(T(uv-q*.5)+T(uv+q*.5)); float l2=lm(s2); c=(l2<mn||l2>mx)?s1:s2; vec3 bl=.25*(T(uv+px*vec2(1,0))+T(uv-px*vec2(1,0))+T(uv+px*vec2(0,1))+T(uv-px*vec2(0,1))); c+=(c-bl)*.22*(1.-smoothstep(.10,.35,mx-mn)); }
  vec3 g=vec3(0.); for(int i=0;i<4;i++){float k=2.5+float(i)*1.25; g+=max(textureLod(I,uv,k).rgb-bs.x,0.);} c+=g*bs.y; c=c+dr; c*=tint; c=mix(c,vec3(lm(c)),.22*rain); c+=flash*.10;
  vec2 v=uv-.5; c*=1.-vig*smoothstep(.12,.62,dot(v,v)*1.35); c+=(h(gl_FragCoord.xy+fract(t)*91.)-.5)*.022; o=vec4(clamp(c,0.,1.),1.);}
