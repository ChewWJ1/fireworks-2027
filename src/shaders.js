const HEAD = `#version 300 es
precision highp float; precision highp int;
`;
const LIGHTS = `
  uniform vec3 uLP[6];
  uniform vec3 uLC[6];
`;

// ---------- fireworks: every spark is a pure function of time ----------
const SPARK = `
  uniform mat4 uVP;
  uniform mat3 uB;
  uniform vec3 uO,uD,uC1,uC2;
  uniform vec2 uRes;
  uniform float uT,uR,uK,uV,uL,uSeed,uN,uTrail,uW,uAng,uMir,uInt,uF,uTw,uPx,uRise;
  uniform int uType;
  float h1(float n){
    return fract(sin(n*12.9898+uSeed*7.233)*43758.5453);
  }
  vec3 star(float i, vec3 tgt){
    float a=h1(i),b=h1(i+.37),c=h1(i+.71);
    if(uType==7) return uB*tgt;
    if(uType==8) return vec3(0.);
    if(uType==1){
      float th=6.28318*i/uN;
      return uB*vec3(cos(th),sin(th),0.)*(1.+.04*(a-.5));
    }
    if(uType==2){
      float th=6.28318*i/uN, s=sin(th);
      vec2 p=vec2(16.*s*s*s,13.*cos(th)-5.*cos(2.*th)-2.*cos(3.*th)-cos(4.*th))/14.;
      return uB*vec3(p*(.96+.08*a),.05*(b-.5));
    }
    if(uType==4){
      float arm=mod(i,3.),r=.08+.92*i/uN,th=arm*2.0944+r*5.2;
      return uB*vec3(cos(th)*r,sin(th)*r,.05*(a-.5));
    }
    if(uType==5){
      float th=((i+.5)/uN*2.-1.)*uAng;
      return uB*vec3(sin(th),cos(th),.05*(a-.5))*(.82+.36*b);
    }
    float m=uType==6?floor(i/4.):i, N=uType==6?uN/4.:uN;
    a=h1(m);
    b=h1(m+.37);
    c=h1(m+.71);
    float z=1.-2.*(m+.5)/N, th=m*2.399963, r=sqrt(max(0.,1.-z*z));
    vec3 d=vec3(cos(th)*r,z,sin(th)*r)+.13*(vec3(a,b,c)-.5);
    if(uType==3) d=normalize(d+vec3(0.,.4,0.));
    return d*(.88+.2*a);
  }
  vec3 pos(float i, vec3 d, float t){
    if(uType==8){
      float u=clamp(t/uRise,0.,1.),q=1.-(1.-u)*(1.-u);
      return uO+uD*q+vec3(sin(t*9.+uSeed)*1.2,0.,0.);
    }
    if(uType==7){
      float a=h1(i+.13),b=h1(i+.59), e=1.-exp(-uK*t*(.75+.6*a)), tau=max(0.,t-uL*.66-a*.5);
      vec3 p=uO+d*e;
      p+=vec3((a-.5)*9.,(b-.5)*4.,(b-.5)*9.)*tau;
      p.y-=7.5*tau*tau;
      return p;
    }
    float e=1.-exp(-uK*t);
    vec3 p=uO+d*uR*e;
    p.y-=uV*(t-e/uK);
    p.x+=1.6*t;
    if(uType==6&&t>.75){
      float q=mod(i,4.)*1.5708+h1(floor(i/4.))*3.;
      float s=1.-exp(-3.2*(t-.75));
      p+=vec3(cos(q),sin(q),sin(q*1.7)*.5)*uR*.42*s;
    }
    return p;
  }
  vec3 tint(float i,float u){
    vec3 c=mix(uC1,uC2,smoothstep(.30,.62,u));
    return c;
  }
`;
const RIBBON_VS =
  HEAD +
  SPARK +
  `
  layout(location=0) in vec2 aV;
  layout(location=1) in vec3 aTgt;
  out vec3 vC;
  out float vS;
  void main(){
    float i=float(gl_InstanceID);
    vec3 d=star(i,aTgt);
    float h=h1(i+.9), tr=uTrail*(.75+.5*h);
    float ta=max(0.,uT-aV.x*tr);
    vec3 a=pos(i,d,ta), b=pos(i,d,max(0.,ta-.05)+0.);
    if(ta<.05) b=a-normalize(d+vec3(0.,.001,0.))*.5;
    float under=step(0.,a.y);
    a.y*=uMir;
    b.y*=uMir;
    vec4 ca=uVP*vec4(a,1.), cb=uVP*vec4(b,1.);
    if(ca.w<2.||cb.w<2.||under<.5){
      gl_Position=vec4(3.,3.,3.,1.);
      vC=vec3(0.);
      vS=0.;
      return;
    }
    vec2 sa=ca.xy/ca.w*uRes, sb=cb.xy/cb.w*uRes, q=sa-sb;
    q=length(q)>.001?normalize(q):vec2(1.,0.);
    float px=uW*uF*uRes.y/ca.w, w=clamp(px,uPx,uPx*9.), dim=clamp(px/uPx,.30,1.)*clamp(ca.w/45.,0.,1.);
    ca.xy+=vec2(-q.y,q.x)*aV.y*w*2./uRes*ca.w;
    gl_Position=ca;
    vS=aV.y;
    float L=uL*(.78+.4*h), f=smoothstep(L,L*.5,uT), hot=exp(-uT*4.5);
    if(uType==8){
      L=uRise;
      f=smoothstep(uRise+.35,uRise,uT);
      hot=.25;
    }
    if(uType==7){
      float g=1.-exp(-uK*uT);
      f=smoothstep(uL,uL*.72,uT)*g*g*.7;
      hot*=.12;
    }
    float fl=mix(1.,step(.45,h1(i+floor(uT*22.)*.173)),clamp(uTw+smoothstep(.55,.95,uT/L)*.6,0.,1.));
    float s=1.-aV.x;
    vec3 c=mix(tint(i,uT/uL),vec3(1.,.86,.66),hot);
    vC=c*uInt*(1.1+7.*hot)*f*fl*dim*s*sqrt(s);
  }
`;
const RIBBON_FS =
  HEAD +
  `
  in vec3 vC;
  in float vS;
  out vec4 o;
  void main(){
    float a=1.-abs(vS);
    o=vec4(vC*a*(.4+a),0.);
  }
`;

// heads (uMode 0) and glitter left behind (uMode>0: grains per star)
const POINT_VS =
  HEAD +
  SPARK +
  `
  layout(location=1) in vec3 aTgt;
  uniform float uMode;
  out vec3 vC;
  void main(){
    float id=float(gl_VertexID), i=uMode>.5?floor(id/uMode):id;
    vec3 d=star(i,aTgt);
    vec3 p;
    float I;
    vec3 c;
    float sz=uW;
    if(uMode>.5){
      float a=h1(id*1.31+.2), b=h1(id*.77+.6), g=h1(id*.53+.9), life=uType==8?uRise:uL*.86, tb=a*life, age=uT-tb, gl=.45+1.35*b;
      if(age<0.||age>gl){
        gl_Position=vec4(3.,3.,3.,1.);
        gl_PointSize=1.;
        vC=vec3(0.);
        return;
      }
      p=pos(i,d,tb)+(vec3(g,h1(id+.11),b)-.5)*(3.+4.*age);
      p.y-=age*(4.+3.*age);
      float tw=pow(.5+.5*sin(age*(16.+26.*g)+b*40.),5.);
      I=(.3+3.2*tw)*(1.-age/gl);
      c=mix(uC2,vec3(1.,.78,.46),.55);
      sz=uW*.9;
  } else {
      p=pos(i,d,uT);
      float h=h1(i+.9), L=uL*(.78+.4*h), hot=exp(-uT*4.);
      float u=uT/L;
      I=2.6*smoothstep(L,L*.5,uT)*(1.+4.*hot)*mix(1.,step(.45,h1(i+floor(uT*22.)*.173)),clamp(uTw+smoothstep(.55,.95,u)*.6,0.,1.));
      c=mix(tint(i,uT/uL),vec3(1.,.9,.75),.18+.6*hot);
      sz=uW*1.5;
      if(uType==7){
        float s=h1(i+.31);
        I=1.45*smoothstep(uL,uL*.74,uT)*pow(1.-exp(-uK*uT),2.5)*(.55+.75*pow(.5+.5*sin(uT*(3.+7.*s)+s*50.),3.));
        c=mix(mix(uC1,uC2,h1(i+.77)),vec3(1.,.93,.82),.08);
      }
    }
    float under=step(0.,p.y);
    p.y*=uMir;
    vec4 q=uVP*vec4(p,1.);
    if(q.w<2.||under<.5){
      gl_Position=vec4(3.,3.,3.,1.);
      gl_PointSize=1.;
      vC=vec3(0.);
      return;
    }
    float px=sz*uF*uRes.y/q.w*2.;
    gl_Position=q;
    gl_PointSize=clamp(px,uPx*1.5,uPx*10.);
    vC=c*I*uInt*clamp(px/(uPx*1.5),.25,1.)*clamp(q.w/45.,0.,1.);
  }
`;
const POINT_FS =
  HEAD +
  `
  in vec3 vC;
  out vec4 o;
  void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float r=dot(p,p);
    if(r>1.) discard;
    float a=1.-r;
    o=vec4(vC*a*a,0.);
  }
`;

// ---------- sky and water in one full-screen pass ----------
const FULL_VS =
  HEAD +
  `
  out vec2 vUv;
  void main(){
    vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
    vUv=p*.5+.5;
    gl_Position=vec4(p,1.,1.);
  }
`;
const SKY_FS =
  HEAD +
  LIGHTS +
  `
  in vec2 vUv;
  out vec4 o;
  uniform vec3 uCam;
  uniform mat3 uView;
  uniform vec2 uTan;
  uniform float uTime,uPass,uGlow;
  uniform vec2 uWv;
  uniform sampler2D uNoise,uRefl;
  float h3(vec3 p){
    p=fract(p*.3183+.1);
    p*=17.;
    return fract(p.x*p.y*p.z*(p.x+p.y+p.z));
  }
  vec3 flash(vec3 rd){
    vec3 a=vec3(0.);
    for(int i=0;i<6;i++){
      vec3 l=normalize(uLP[i]-uCam);
      float d=max(dot(rd,l),0.);
      float d2=d*d;
      a+=uLC[i]*(d2*d2*.10+pow(d,40.)*.20);
    }
    return a;
  }
  vec3 sky(vec3 rd){
    float y=max(rd.y,0.), az=atan(rd.x,-rd.z);
    vec3 c=mix(vec3(.020,.020,.052),vec3(.0025,.004,.016),smoothstep(0.,.55,y));
    c+=vec3(.150,.062,.085)*exp(-y*10.)*exp(-az*az*1.1)*(.8+uGlow);
    c+=vec3(.03,.028,.07)*exp(-y*3.5)*exp(-az*az*.6);
    vec2 q=rd.xz/(rd.y+.22);
    float n=texture(uNoise,q*.055+uTime*.0011).r*.62+texture(uNoise,q*.17-uTime*.0016).r*.38;
    float cl=smoothstep(.44,.80,n);
    float band=exp(-pow(dot(rd,normalize(vec3(.55,.62,.35))),2.)*14.);
    vec3 s=rd*170., id=floor(s);
    float h=h3(id);
    vec3 f=fract(s)-.5;
    float st=smoothstep(.985-.018*band,1.,h)*smoothstep(.24,.0,length(f))*(.6+.4*sin(uTime*(1.5+4.*fract(h*91.))+h*300.));
    c+=mix(vec3(.75,.85,1.),vec3(1.,.85,.7),fract(h*57.))*st*3.2*smoothstep(.02,.22,y)*(1.-cl*.8);
    c+=vec3(.020,.022,.050)*band*(.4+n)*smoothstep(.05,.4,y);
    vec3 fl=flash(rd);
    c+=fl*(.05+cl*.34+.10*exp(-y*6.));
    c=mix(c,c*.8+vec3(.018,.014,.026),cl*.35);
    return c;
  }
  void main(){
    vec2 p=vUv*2.-1.;
    vec3 rd=normalize(uView*vec3(p*uTan,-1.));
    if(uPass<.5){
      o=vec4(sky(vec3(rd.x,abs(rd.y),rd.z)),1.);
      return;
    }
    if(rd.y>=-.0006){
      o=vec4(sky(rd),1.);
      return;
    }
    float t=-uCam.y/rd.y;
    vec3 w=uCam+rd*t;
    float far=exp(-t*.0011), near=exp(-t*.006);
    vec2 u=w.xz;
    vec2 e=vec2(.004,0.);
  #define N(q) texture(uNoise,q).r
    vec2 a1=u*.0042+vec2(uTime*.010,uTime*.006), a2=u.yx*.0135+vec2(-uTime*.017,uTime*.012), a3=u*.052+vec2(uTime*.05,-uTime*.03);
    vec2 g=vec2(N(a1+e)-N(a1-e),N(a1+e.yx)-N(a1-e.yx))*.9+vec2(N(a2+e)-N(a2-e),N(a2+e.yx)-N(a2-e.yx)).yx*.8+vec2(N(a3+e)-N(a3-e),N(a3+e.yx)-N(a3-e.yx))*.5*near;
    g*=mix(.55,1.,near)*2.2;
    vec3 n=normalize(vec3(-g.x,1.,-g.y));
    vec3 rr=vec3(0.);
    float ws=0.;
    for(int i=0;i<7;i++){
      float k=float(i)/6., sp=(k*k)*(.05+.13*near);
      vec2 off=vec2(g.x*(.035+.05*k),abs(g.y)*(.05+.10*k)-sp*.9);
      float ww=1.-.75*k;
      rr+=texture(uRefl,clamp(vUv+off,.002,.998)).rgb*ww;
      ws+=ww;
    }
    rr/=ws;
    float cs=max(dot(-rd,n),0.);
    float F=.10+.90*pow(1.-cs,4.);
    vec3 c=vec3(.0012,.0035,.0085)+rr*F*vec3(.92,.98,1.06);
    for(int i=0;i<6;i++){
      vec3 L=uLP[i]-w;
      float d2=dot(L,L);
      vec3 l=L*inversesqrt(d2);
      vec3 hv=normalize(l-rd);
      c+=uLC[i]*(vec3(.004,.007,.011)*26000./(d2+26000.)+pow(max(dot(n,hv),0.),220.)*.55*22000./(d2+22000.));
    }
    {
      float wq=uWv.x-length(w.xz-vec2(0.,-30.));
      c+=vec3(1.,.64,.24)*uWv.y*(exp(-wq*wq/700.)*1.5+.22*step(0.,wq)*exp(-max(wq,0.)*.012))*(.65+7.*abs(g.x));
    }
    c=mix(sky(normalize(vec3(rd.x,.004,rd.z))),c,clamp(far*1.25,0.,1.));
    o=vec4(c,1.);
  }
`;

// ---------- Kuala Lumpur ----------
const CITY_VS =
  HEAD +
  `
  layout(location=0) in vec3 aP;
  layout(location=1) in vec3 aN;
  layout(location=2) in vec4 aM;
  uniform mat4 uVP;
  uniform float uMir;
  out vec3 vP,vN;
  out vec4 vM;
  void main(){
    vP=aP;
    vN=aN;
    vM=aM;
    vec3 p=aP;
    p.y*=uMir;
    gl_Position=uVP*vec4(p,1.);
  }
`;
const CITY_FS =
  HEAD +
  LIGHTS +
  `
  in vec3 vP,vN;
  in vec4 vM;
  out vec4 o;
  uniform vec3 uCam;
  uniform float uTime,uGlow,uOn;
  uniform vec2 uWv;
  float h2(vec2 p){
    return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);
  }
  void main(){
    vec3 N=normalize(vN), V=normalize(uCam-vP);
    float m=vM.z, sd=vM.w, dist=length(uCam-vP), y=vP.y;
    vec3 c=vec3(.004,.005,.010);
    vec3 dl=vec3(0.),sp=vec3(0.);
    for(int i=0;i<6;i++){
      vec3 L=uLP[i]-vP;
      float d2=dot(L,L);
      vec3 l=L*inversesqrt(d2);
      float at=30000./(d2+30000.);
      dl+=uLC[i]*max(dot(N,l),0.)*at;
      sp+=uLC[i]*pow(max(dot(reflect(-l,N),V),0.),18.)*at;
    }
    vec2 fw=max(fwidth(vM.xy),1e-4);
    if(m<.5){
      // offices and flats
      vec2 g=vec2(4.6,5.2)+vec2(1.6,0.)*floor(sd*3.), q=vM.xy/g, id=floor(q), f=abs(fract(q)-.5);
      float lod=smoothstep(.25,.9,max(fw.x/g.x,fw.y/g.y));
      float rnd=h2(id+sd*91.), lit=step(.60+.22*fract(sd*7.),rnd), w=lit*smoothstep(.40,.32,f.x)*smoothstep(.34,.26,f.y);
      w=mix(w,.17,lod);
      vec3 wc=mix(vec3(1.,.62,.28),vec3(.72,.86,1.),step(.62,fract(sd*13.+rnd*.35)));
      float up=step(.5,N.y);
      c+=wc*w*(.35+.85*fract(rnd*31.))*(1.-up)*.62;
      c+=(dl*.05+sp*.06)*(1.-.5*up);
  } else if(m<1.5){
      // Petronas: floodlit steel in ribbons
      float b=fract(vM.y/7.2), lod=smoothstep(.2,.8,fw.y/7.2), rib=mix(smoothstep(.30,.42,b)*smoothstep(1.,.88,b),.62,lod), face=.45+.55*max(dot(N,normalize(vec3(uCam.x-vP.x,0.,uCam.z-vP.z))),0.);
      float up=.55+.45*exp(-fract(vM.x)*2.2);
      vec3 st=mix(vec3(.62,.78,1.),vec3(1.,.95,.86),clamp(y/420.,0.,1.));
      float win=step(.45,h2(floor(vec2(atan(N.x,N.z)*9.,vM.y/7.2))))*(1.-rib)*(1.-lod);
      c+=st*(rib*1.5+.12)*mix(.40,1.,smoothstep(40.,430.,dist))*face*up*(1.+.25*uGlow)+vec3(1.,.7,.35)*win*.35;
      c+=dl*.16+sp*.35;
  } else if(m<2.5){
      // Merdeka 118: folded glass, light in the creases
      vec2 q=vM.xy;
      float cell=46., d1=abs(fract((q.x*1.6+q.y)/cell)-.5), d2=abs(fract((q.x*1.6-q.y)/cell)-.5);
      float ln=smoothstep(.035+fw.y/cell,0.,min(d1,d2));
      float win=step(.72,h2(floor(q/vec2(5.,6.))+3.))*.30;
      win=mix(win,.09,smoothstep(.2,.8,fw.y/6.));
      vec3 hue=.55+.45*cos(vec3(0.,2.1,4.2)+y*.010-uTime*.7);
      c+=vec3(.55,.75,1.)*win+mix(vec3(.5,.7,1.),hue,.65)*ln*1.15*(.35+y/520.);
      c+=dl*.09+sp*.45;
  } else if(m<3.5){
      // KL Tower
      vec3 hue=.55+.45*cos(vec3(.3,2.4,4.4)+uTime*.35);
      float pod=smoothstep(262.,270.,vM.y);
      float win=smoothstep(.35,.5,fract(vM.y/6.))*pod;
      c+=mix(vec3(.42,.36,.55)*.32,hue*.95,pod*.6)*(.55+.45*max(N.z,0.))+vec3(1.,.8,.5)*win*.55;
      c+=dl*.1;
  } else if(m<4.5){
      c+=vec3(1.,.93,.84)*1.9*(1.+.4*uGlow);
  } else if(m<5.5){
      c+=vec3(.82,.66,.47)*(.30+.95*exp(-y/30.))*(.30+.60*max(N.z,0.)+.25*max(N.y,0.))+dl*.22;
      // UM: Dewan Tunku Canselor, raw concrete
  } else if(m>9.5){
      // Ipoh's limestone hills
      float ax=vP.x+vP.z*.7, s1=sin(ax*.13+sin(y*.021+ax*.01)*2.6), s2=sin(ax*.41+sin(y*.05+ax*.03)*1.6), veg=smoothstep(-.1,.9,sin(ax*.035+y*.05+sin(y*.021)*2.)*.6+s2*.18+N.y*1.7);
      vec3 rk=mix(vec3(.66,.57,.46)*(.55+.30*s1+.18*s2),vec3(.06,.20,.10),veg);
      c+=rk*(.13+.95*exp(-y/170.))*(.40+.60*max(N.z,0.))+rk*dl*.9;
  } else if(m>7.5){
      // Ipoh Railway Station: white plaster, arcades lit from inside
      c+=vec3(1.,.93,.80)*(.17+.34*exp(-max(y-5.,0.)/40.)+.42*smoothstep(44.,58.,y))*(.34+.60*max(N.z,0.)+.28*max(N.y,0.))+dl*.24;
      if(m>8.5&&N.y<.5){
        float Y=vM.y-5.;
        vec2 q=vec2((fract(vM.x/8.6)-.5)*8.6,Y<17.?Y:(Y-17.)*1.3);
        float ar=max(step(abs(q.x),2.8)*step(q.y,8.2),step(length(q-vec2(0.,8.2)),2.8))*step(.8,q.y)*step(Y,28.5);
        ar=mix(ar,.42,smoothstep(.10,.45,fw.x/8.6));
        c=mix(c*.8,vec3(1.,.50,.14)*(1.30-.05*q.y),ar);
      }
  } else if(m>6.5){
      c=vec3(.004,.006,.016);
  } else {
      vec2 g=abs(fract(vM.xy/vec2(4.4,5.))-.5);
      float ln=mix(max(smoothstep(.34,.44,g.x),smoothstep(.34,.44,g.y)),.45,smoothstep(.3,.9,max(fw.x,fw.y)/4.4));
      c+=vec3(1.,.60,.26)*(1.45*(1.-ln)+.14)*(.75+.25*sin(vM.x*.2));
    }
    {
      // the city compiles: wireframe first, then a wave of light
      float wv=uOn-length(vP.xz-vec2(0.,-700.))-y*.9, on=smoothstep(0.,60.,wv), ed=exp(-wv*wv/1400.);
      vec2 wg=abs(fract(vM.xy/vec2(9.,10.4))-.5);
      float wire=max(smoothstep(.44,.5,wg.x),smoothstep(.44,.5,wg.y))*(1.-smoothstep(.2,.8,max(fw.x,fw.y)/9.));
      c=mix(vec3(.004,.030,.055)*(.25+wire*2.2)+dl*.05,c,on)+mix(vec3(.15,.85,1.),vec3(1.,.8,.45),.25)*ed*(.7+2.6*wire);
      float wq=uWv.x-length(vP.xz-vec2(0.,-30.));
      c*=1.+uWv.y*1.5*smoothstep(0.,60.,wq)*exp(-max(wq,0.)*.0018);
      c+=vec3(1.,.62,.20)*uWv.y*exp(-wq*wq/1500.)*(1.1+2.6*wire);
    }
    float fog=1.-exp(-max(dist-420.,0.)*.00062);
    c=mix(c,vec3(.055,.034,.062)+dl*.012,fog*.72);
    o=vec4(c,1.);
  }
`;

// ---------- smoke, lanterns and street lamps ----------
const SMOKE_VS =
  HEAD +
  LIGHTS +
  `
  uniform mat4 uVP;
  uniform vec3 uO,uRight,uUp;
  uniform float uT,uR,uSeed;
  out vec2 vQ;
  out vec2 vN;
  out vec3 vC;
  out float vA;
  float h(float n){
    return fract(sin(n*12.9898+uSeed*7.233)*43758.5453);
  }
  void main(){
    float i=float(gl_InstanceID);
    vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
    vec3 d=vec3(h(i),h(i+.3),h(i+.6))-.5;
    vec3 c=uO+d*uR*1.25*(1.-exp(-1.4*uT))+vec3(5.,-1.5,0.)*uT;
    float s=uR*(.34+.30*h(i+.8))*(.55+.42*sqrt(uT)), a=h(i+.2)*6.28+uT*.05;
    vec2 r=mat2(cos(a),-sin(a),sin(a),cos(a))*q;
    vec3 p=c+(uRight*q.x+uUp*q.y)*s;
    gl_Position=uVP*vec4(p,1.);
    vQ=q;
    vN=r*.21+vec2(h(i+.4),h(i+.5));
    vec3 l=vec3(.006,.006,.011);
    for(int k=0;k<6;k++){
      vec3 L=uLP[k]-c;
      l+=uLC[k]*.055*15000./(dot(L,L)+15000.);
    }
    vC=l;
    vA=.40*smoothstep(0.,.5,uT)*exp(-uT*.42)*clamp((gl_Position.w-60.)/160.,0.,1.);
  }
`;
const SMOKE_FS =
  HEAD +
  `
  in vec2 vQ,vN;
  in vec3 vC;
  in float vA;
  out vec4 o;
  uniform sampler2D uNoise;
  void main(){
    float r=dot(vQ,vQ);
    if(r>1.) discard;
    float n=texture(uNoise,vN).r;
    float a=vA*smoothstep(.30,.78,n)*(1.-r)*(1.-r);
    o=vec4(vC*a*2.,a*.55);
  }
`;
const LAMP_VS =
  HEAD +
  `
  layout(location=0) in vec4 aP;
  layout(location=1) in vec4 aC;
  uniform mat4 uVP;
  uniform vec2 uRes;
  uniform float uMir,uF,uPx,uT,uLan,uOn;
  out vec3 vC;
  out float vK;
  void main(){
    vec3 p=aP.xyz;
    float I=aC.a*(uLan>.5?1.:smoothstep(0.,50.,uOn-length(aP.xz-vec2(0.,-700.))));
    vK=uLan;
    if(uLan>.5){
      float t=uT-aP.w;
      if(t<0.){
        gl_Position=vec4(3.);
        gl_PointSize=1.;
        vC=vec3(0.);
        return;
      }
      p.y+=t*(9.+7.*aC.a)+0.;
      p.x+=sin(t*.35+aP.w*9.)*9.+t*1.5;
      I=smoothstep(0.,2.,t)*smoothstep(430.,300.,p.y)*(1.5+.35*sin(t*7.+aP.w*30.));
    }
    p.y*=uMir;
    vec4 q=uVP*vec4(p,1.);
    gl_Position=q;
    float px=(uLan>.5?5.2:aP.w)*uF*uRes.y/max(q.w,1.)*2.;
    gl_PointSize=clamp(px,uPx*1.6,90.);
    vC=aC.rgb*I*clamp(px/(uPx*1.6),.3,1.);
  }
`;
const LAMP_FS =
  HEAD +
  `
  in vec3 vC;
  in float vK;
  out vec4 o;
  void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float a;
    if(vK>.5){
      float w=.52+.16*p.y*-1.;
      a=smoothstep(w,w-.12,abs(p.x))*smoothstep(.82,.7,abs(p.y));
      a*=.35+1.1*exp(-pow((p.y-.45)*1.8,2.));
      a+=.10*max(0.,1.-dot(p,p));
  } else {
      float r=dot(p,p);
      a=max(0.,1.-r);
      a*=a;
    }
    o=vec4(vC*a,0.);
  }
`;

// ---------- lens ----------
const DOWN_FS =
  HEAD +
  `
  in vec2 vUv;
  out vec4 o;
  uniform sampler2D uTex;
  uniform vec2 uTx;
  uniform float uFirst;
  void main(){
    vec3 c=texture(uTex,vUv).rgb*4.;
    c+=texture(uTex,vUv+uTx).rgb+texture(uTex,vUv-uTx).rgb+texture(uTex,vUv+vec2(uTx.x,-uTx.y)).rgb+texture(uTex,vUv-vec2(uTx.x,-uTx.y)).rgb;
    c/=8.;
    if(uFirst>.5){
      c=min(c,vec3(14.));
      float l=max(c.r,max(c.g,c.b));
      c*=smoothstep(.18,1.1,l);
    }
    o=vec4(c,1.);
  }
`;
const UP_FS =
  HEAD +
  `
  in vec2 vUv;
  out vec4 o;
  uniform sampler2D uTex;
  uniform vec2 uTx;
  void main(){
    vec3 c=(texture(uTex,vUv+vec2(uTx.x,uTx.y)).rgb+texture(uTex,vUv+vec2(-uTx.x,uTx.y)).rgb+texture(uTex,vUv+vec2(uTx.x,-uTx.y)).rgb+texture(uTex,vUv-uTx).rgb)*2.;
    c+=texture(uTex,vUv+vec2(uTx.x*2.,0.)).rgb+texture(uTex,vUv-vec2(uTx.x*2.,0.)).rgb+texture(uTex,vUv+vec2(0.,uTx.y*2.)).rgb+texture(uTex,vUv-vec2(0.,uTx.y*2.)).rgb;
    o=vec4(c/12.,1.);
  }
`;
const POST_FS =
  HEAD +
  `
  in vec2 vUv;
  out vec4 o;
  uniform sampler2D uTex,uBloom;
  uniform float uTime,uExp,uFade,uKick,uZoom;
  uniform vec2 uRes;
  uniform vec4 uShk;
  vec3 aces(vec3 x){
    return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
  }
  void main(){
    vec2 sd=(vUv-uShk.xy)*vec2(uRes.x/uRes.y,1.);
    float sr=length(sd), sq=(sr-uShk.z)/.05, sh=exp(-sq*sq)*uShk.w;
    vec2 uv=vUv-sd/max(sr,.001)*sh, d=uv-.5;
    float r2=dot(d,d);
    vec2 ca=d*r2*(.010+.030*uKick);
    vec3 c=vec3(texture(uTex,uv+ca).r,texture(uTex,uv).g,texture(uTex,uv-ca).b);
    vec3 b=vec3(texture(uBloom,uv+ca).r,texture(uBloom,uv).g,texture(uBloom,uv-ca).b);
    if(uZoom>.004){
      vec3 z=vec3(0.);
      for(int i=0;i<9;i++) z+=texture(uTex,uv-d*uZoom*(float(i)+fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5))/9.).rgb;
      c=mix(c,z/9.,.88);
    }
    vec3 sk=vec3(0.);
    for(int i=-5;i<=5;i++){
      float k=float(i)/5.;
      sk+=max(texture(uBloom,uv+vec2(k*.17,0.)).rgb-.75,0.)*(1.-abs(k));
    }
    c+=sk*vec3(.30,.50,1.)*.045;
    c=min(c,vec3(90.))+min(b,vec3(60.))*.62+vec3(1.,.78,.45)*sh*7.;
    c*=uExp*(1.-r2*.85);
    float l=dot(c,vec3(.25,.6,.15));
    c=mix(vec3(l),c,1.10);
    c=aces(c);
    c=pow(c,vec3(1./2.2));
    c=mix(c,c*c*(3.-2.*c),.55);
    float g=fract(sin(dot(gl_FragCoord.xy+fract(uTime)*91.,vec2(12.9898,78.233)))*43758.5453);
    c+=(g-.5)*.022*(1.-l*.5);
    o=vec4(c*uFade,1.);
  }
`;
