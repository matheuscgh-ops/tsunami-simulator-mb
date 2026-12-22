#version 300 es
precision highp float; uniform sampler2D I; uniform vec2 Rs,Ri,vp; uniform float t,mb,wetL,rain,vig,flash; uniform vec3 tint; uniform vec2 bs; out vec4 o;
float h(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec3 T(vec2 u){return textureLod(I,clamp(u,.001,.999),0.).rgb;}
float lm(vec3 c){return dot(c,vec3(.30,.59,.11));}
void main(){vec2 uv=gl_FragCoord.xy/Rs,px=1./Ri; float as=Rs.x/Rs.y,dr=0.;
  // drops of water on the lens
  if(wetL>.01){for(int k=0;k<2;k++){float sc=k==0?7.:15.; vec2 g=vec2(uv.x*as,uv.y+t*(k==0?.035:.012))*sc,i=floor(g),f=fract(g)-.5; float r=h(i+float(k)*31.),lf=fract(t*.23+r*7.); vec2 e=f-(vec2(h(i+7.),h(i+13.))-.5)*.55; e.y*=.8; float rad=(.05+.15*h(i+3.)*h(i+5.))*smoothstep(1.,.75,lf)*step(1.-wetL*.75,r),q=length(e); if(q<rad){float s=1.-q/rad; uv-=e/sc*smoothstep(0.,.5,s)*(1.3-s)*1.6*vec2(1./as,1.); dr+=(e.y/rad)*.06*smoothstep(0.,.4,s);}}}
  vec3 c; vec2 d=(uv-vp)*mb;
  if(mb>.002){c=vec3(0.); float j=h(gl_FragCoord.xy+t*60.)-.5,w=0.; for(int i=0;i<7;i++){float k=(float(i)+j)/7.-.42; c+=T(uv-d*k); w++;} c/=w;}
  else{ // smooth the edges along their own direction
    vec3 m=T(uv); float a=lm(T(uv+px*vec2(-1,-1))),b=lm(T(uv+px*vec2(1,-1))),e=lm(T(uv+px*vec2(-1,1))),f=lm(T(uv+px*vec2(1,1))),l=lm(m),mn=min(l,min(min(a,b),min(e,f))),mx=max(l,max(max(a,b),max(e,f)));
    vec2 q=vec2(-((a+b)-(e+f)),(a+e)-(b+f)); q=clamp(q/(min(abs(q.x),abs(q.y))+max((a+b+e+f)*.03,.008)),-6.,6.)*px; vec3 s1=.5*(T(uv-q/6.)+T(uv+q/6.)),s2=s1*.5+.25*(T(uv-q*.5)+T(uv+q*.5)); float l2=lm(s2); c=(l2<mn||l2>mx)?s1:s2; vec3 bl=.25*(T(uv+px*vec2(1,0))+T(uv-px*vec2(1,0))+T(uv+px*vec2(0,1))+T(uv-px*vec2(0,1))); c+=(c-bl)*.22*(1.-smoothstep(.10,.35,mx-mn)); }
  vec3 g=vec3(0.); for(int i=0;i<4;i++){float k=2.5+float(i)*1.25; g+=max(textureLod(I,uv,k).rgb-bs.x,0.);} c+=g*bs.y; c=c+dr; c*=tint; c=mix(c,vec3(lm(c)),.22*rain); c+=flash*.10;
  vec2 v=uv-.5; c*=1.-vig*smoothstep(.12,.62,dot(v,v)*1.35); c+=(h(gl_FragCoord.xy+fract(t)*91.)-.5)*.022; o=vec4(clamp(c,0.,1.),1.);}
