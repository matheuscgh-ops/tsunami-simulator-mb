// ---- landmarks of Kyoto and Hikone, for map 4
// tiers of white or wooden storeys under wide tiled roofs: the pagoda of Kyoto and the castle of Hikone
float tiers(vec3 ro,vec3 rd,vec2 hf,float y0,float fh,float cut,int nf,float lim,vec3 d,vec3 al,vec3 rl,out vec3 tc){float best=lim; tc=vec3(0.); for(int i=0;i<nf;i++){float fi=float(i),y=y0+fh*fi; vec2 h2=hf-cut*fi; vec3 n; float a=hull(ro,rd,h2,y,y+fh*.72,.0001,0.,n); if(a>0.&&a<best){best=a; vec3 q=ro+rd*a,nv=vec3(n.x*dir,n.y,n.z*dir); float s=abs(n.x)>.5?q.z:q.x,wi=step(.30,fract((q.y-y)/fh))*step(fract((q.y-y)/fh),.58)*step(.55,abs(fract(s/2.2)-.5)*2.); tc=mix(al,L(.16,.13,.11),wi*.85)*(sunC*max(dot(nv,S),0.)+amb*.85);}
    float a2=hull(ro,rd,h2+vec2(1.3+.24*hf.x),y+fh*.70,y+fh*.78,.42,0.,n); if(a2>0.&&a2<best){vec3 q=ro+rd*a2; if(q.y<y+fh*1.06||i==nf-1){best=a2; vec3 nv=vec3(n.x*dir,n.y,n.z*dir); float s=abs(n.x)>abs(n.z)?q.z:q.x; tc=rl*(n.y<.05?.55:1.)*(.78+.30*step(.3,fract(s*2.2))*smoothstep(.15,.03,a2/F)+.12)*(sunC*max(dot(nv,S),0.)+amb*(.75+.25*nv.y));}}}
  return best;}
// the landmarks beside the line. On the straight line of the plane they stand closer to it than they really do
void jmarks(float u,float v,float K2,vec3 d,float far,vec3 fc,inout float best,inout vec3 c,inout bool sk){
  for(int k=0;k<4;k++){
#if REAL==1
    if(k==3)break; vec3 m=k==0?vec3(-469.,-51290.,0.):k==1?vec3(252.,-52425.,0.):vec3(2692.,-115245.,46.); // where they really are
#else
    vec3 m=k==0?vec3(120.,-47650.,0.):k==1?vec3(-150.,-48750.,0.):k==2?vec3(-95.,-104300.,0.):vec3(62.,-75600.,0.);
#endif
    float Dm=(m.y-xp)*dir; if(Dm<-30.||Dm>9000.||Dm>best+60.)continue; float De=max(1.,Dm),gy=at(De,0).y; if(k==3)gy=84.4; gy+=m.z; vec3 ro=vec3(-m.x,eye-gy,xp-m.y),rd=vec3(u*dir,v+K2*De,dir),tc=vec3(0.),n; float a=min(best,Dm+60.),a0=a;
    if(k==0){a=tiers(ro,rd,vec2(5.6),1.5,8.0,.42,5,a,d,L(.45,.26,.18),L(.30,.31,.33),tc); float b=hull(ro,rd,vec2(.35),41.,55.,.0001,0.,n); if(b>0.&&b<a){a=b;tc=L(.40,.36,.28)*(sunC*.4+amb);}}
    else if(k==1){float z=ro.y+rd.y*De,dy=abs(ro.x+rd.x*De); float w=z<31.?1e3:z<92.?mix(5.2,2.7,smoothstep(31.,80.,z)):z<100.?6.4*smoothstep(90.,94.,z):z<104.?4.6:z<131.?.7:0.; float b=hull(ro,rd,vec2(22.,14.),0.,31.,.0001,0.,n); if(b>0.&&b<a){vec3 q=ro+rd*b;a=b;tc=wall(vec2(abs(n.x)>.5?q.z+14.:q.x+22.,q.y),31.,vec2(9.,4.),L(.88,.87,.85),vec3(n.x*dir,n.y,n.z*dir),d,b,0.);} else if(z>=31.&&dy<w&&De<a){a=De; float s=clamp((ro.x+rd.x*De)/w,-1.,1.); vec3 nn=vec3(s*dir,0.,-sqrt(max(0.,1.-s*s))); vec3 al=z>94.&&z<104.?L(.80,.16,.12):z>104.?L(.82,.30,.22):L(.93,.93,.92); tc=al*(sunC*max(dot(nn,S),0.)+amb)+al*night*.5;}}
    else if(k==2){float b=hull(ro,rd,vec2(16.,14.),0.,17.,.0001,0.,n); if(b>0.&&b<a){vec3 q=ro+rd*b;a=b;vec2 w=vec2(q.x+q.z,q.y); vec2 e=vor(w*.7,3.); tc=mix(L(.36,.35,.32),L(.60,.58,.52),clamp(e.x,0.,1.))*(sunC*max(dot(vec3(n.x*dir,n.y,n.z*dir),S),0.)+amb);} vec3 t2; float e=tiers(ro,rd,vec2(10.5,8.5),17.,6.4,2.1,3,a,d,L(.94,.93,.90),L(.33,.35,.38),t2); if(e<a){a=e;tc=t2;}}
    else{for(int j=0;j<4;j++){vec3 r2=j<2?ro-vec3(j==0?-7.8:7.8,0.,0.):ro; vec2 hf=j<2?vec2(.95):j==2?vec2(13.,1.1):vec2(9.9,.7); float b=hull(r2,rd,hf,j<2?-1.:j==2?18.:13.6,j<2?18.:j==2?19.9:15.1,.0001,0.,n); if(b>0.&&b<a){a=b;tc=(j==2?mix(L(.82,.20,.10),L(.15,.13,.13),step(.5,n.y)):L(.84,.22,.11))*(sunC*max(dot(vec3(n.x*dir,n.y,n.z*dir),S),0.)+amb);}}}
    if(a<a0){c=haze(tc,fc,a*far);best=a;sk=false;}}}
