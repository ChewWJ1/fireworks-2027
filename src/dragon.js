// Two dragons. They climb the Twin Towers, circle the countdown, breathe fire, and collide at midnight.
const SEG = 14,
  SPN = 56,
  HELIX0 = 20.5,
  HIT = MIDNIGHT;
const SPINE = `
  uniform vec3 uS[${SPN}];
  uniform float uDS,uT;
  vec3 at(float u){
    float f=clamp(u/${SEG}.,0.,${SPN - 2}.);
    int i=int(f);
    float k=fract(f);
    vec3 a=uS[max(i-1,0)],b=uS[i],c=uS[i+1],d=uS[min(i+2,${SPN - 1})];
    return .5*(2.*b+(c-a)*k+(2.*a-5.*b+4.*c-d)*k*k+(3.*b-a-3.*c+d)*k*k*k);
  }
  void frame(float u,out vec3 p,out vec3 f,out vec3 r,out vec3 up){
    float s=u*uDS,c=max(s,0.);
    p=at(c);
    f=normalize(at(max(c-9.,0.))-at(c+9.));
    r=normalize(cross(f,vec3(0.,1.,0.))+vec3(1e-4,0.,0.));
    up=cross(r,f);
    if(s<0.) p-=f*s;
    float w=smoothstep(25.,120.,u);
    p+=(r*sin(u*.045-uT*5.)*7.*w+up*cos(u*.037-uT*4.2)*5.*w)*uDS;
  }
`;
const DMESH_VS =
  HEAD +
  SPINE +
  `
  layout(location=0) in vec3 aP;
  layout(location=1) in vec3 aN;
  layout(location=2) in vec3 aU;
  uniform mat4 uVP;
  uniform float uMir;
  out vec3 vP,vN,vU;
  void main(){
    vec3 p,f,r,up;
    frame(aP.x,p,f,r,up);
    vec2 o=aP.yz;
    if(aU.z>3.5&&aU.z<5.5) o+=vec2(sin(uT*8.+aP.x*.09+aU.x*9.),cos(uT*6.5+aP.x*.08+aU.x*7.))*aU.y*(1.+.09*length(o));
    p+=(r*o.x+up*o.y)*uDS;
    vN=-f*aN.x+r*aN.y+up*aN.z;
    vP=p;
    vU=aU;
    p.y*=uMir;
    gl_Position=uVP*vec4(p,1.);
  }
`;
const DMESH_FS =
  HEAD +
  LIGHTS +
  `
  in vec3 vP,vN,vU;
  out vec4 o;
  uniform vec3 uCam,uC1,uC2;
  uniform float uT,uAmt;
  void main(){
    if(vP.y<0.) discard;
    if(fract(sin(dot(floor(vU.xy*vec2(6.,.35)),vec2(12.98,78.2)))*43758.5)>uAmt) discard;
    vec3 N=normalize(vN),V=normalize(uCam-vP);
    if(dot(N,V)<0.) N=-N;
    float fr=pow(1.-max(dot(N,V),0.),2.6), k=vU.z, key=.5+.5*dot(N,normalize(vec3(.3,.75,.6)));
    vec3 dl=vec3(0.),sp=vec3(0.);
    for(int i=0;i<6;i++){
      vec3 L=uLP[i]-vP;
      float d2=dot(L,L);
      vec3 l=L*inversesqrt(d2);
      float a=32000./(d2+32000.);
      dl+=uLC[i]*max(dot(N,l),0.)*a;
      sp+=uLC[i]*pow(max(dot(reflect(-l,N),V),0.),24.)*a;
    }
    vec3 kr=reflect(-V,N);
    float spec=pow(max(dot(kr,normalize(vec3(.3,.8,.5))),0.),18.)+.6*pow(max(dot(kr,normalize(vec3(-.7,.3,.6))),0.),12.);
    vec3 c;
    if(k<.5){
      vec2 q=vec2(vU.x/6.28318*18.,vU.y/5.6);
      q.x+=.5*mod(floor(q.y),2.);
      vec2 g=vec2(fract(q.x)-.5,fract(q.y)), fw=fwidth(vec2(vU.x/6.28318*18.,vU.y/5.6));
      float d=length(vec2(g.x,g.y*.72)), lod=smoothstep(.3,.9,max(fw.x,fw.y));
      float rim=mix(smoothstep(.13,.02,abs(d-.60)),.28,lod), sh=mix(.06+.55*g.y*step(d,.66),.30,lod), be=smoothstep(-.42,-.62,sin(vU.x)), bd=fract(vU.y/6.5);
      c=uC1*sh*(.16+.60*key)+uC2*rim*(.20+.42*key)+uC2*spec*(.15+.7*rim)*.55;
      c=mix(c,mix(uC2,vec3(1.,.86,.6),.35)*(.10+.34*key)*(.30+.75*mix(smoothstep(0.,.22,bd)*smoothstep(1.,.75,bd),.7,lod)),be);
      c+=uC2*(.25+.9*rim)*pow(max(0.,sin(vU.y*.030-uT*6.)),10.);
  } else if(k<1.5){
      float b=sin(vU.x*13.)*sin(vU.y*13.);
      c=uC1*(.12+.50*key)*(.80+.20*b)+uC2*(.05+spec*.6);
  } else if(k<2.5) c=vec3(1.,.97,.86)*(3.2+.8*sin(uT*9.));
    else if(k<3.5) c=vec3(1.,.86,.62)*(.10+.50*key)+spec*.35;
    else if(k<4.5) c=uC2*(1.7-.7*vU.y);
    else if(k<5.5) c=mix(uC1*.55+vec3(.25,.03,.0),mix(uC2,vec3(1.,.36,.08),.5)*.95,vU.y*vU.y)*(.45+.45*key);
    else c=mix(vec3(1.,.75,.35),vec3(1.,.30,.05),clamp(vU.y*.16,0.,1.))*1.3;
    dl/=1.+dot(dl,vec3(.45));
    sp/=1.+dot(sp,vec3(.5));
    c+=fr*uC2*.42*step(k,1.5)+dl*(.10+.16*uC2)+sp*.22;
    o=vec4(c,1.);
  }
`;
const DRAGON_VS =
  HEAD +
  SPINE +
  `
  layout(location=0) in vec4 aA;
  layout(location=1) in vec4 aB;
  uniform mat4 uVP;
  uniform vec3 uC1,uC2;
  uniform vec2 uRes;
  uniform float uMir,uF,uPx,uAmt,uBoom,uFire;
  out vec3 vC;
  float h(float n){
    return fract(sin(n*91.17)*43758.5453);
  }
  void main(){
    float u=aA.x, rn=aB.w, hue=aB.x, ph=0.;
    if(hue>2.5&&hue<3.5){
      ph=fract(uT*.5+rn*17.);
      u+=ph*110.;
    }
    vec3 p,f,r,up;
    frame(u,p,f,r,up);
    p+=(r*aA.y+up*aA.z)*uDS;
    vec3 d=normalize(vec3(h(rn),h(rn+.3),h(rn+.7))-.5);
    float I=aB.y*(.72+.28*sin(uT*(5.+9.*rn)+rn*60.)), sz=aB.z*uDS;
    vec3 col=hue<.8?mix(uC1,uC2,hue):hue<1.5?mix(uC2,vec3(1.,.16,.04),.55+.4*rn):hue<2.5?vec3(1.,.95,.8):mix(uC2,vec3(1.,.5,.15),.5);
    if(ph>0.){
      p+=d*(4.+24.*ph)*uDS;
      p.y-=34.*ph*ph;
      I*=(1.-ph)*(.4+2.2*pow(.5+.5*sin(uT*30.*rn+rn*70.),4.));
    }
    if(hue>3.5){
      float a=fract(uT*1.7+rn*13.);
      vec3 m,mf,mr,mu;
      frame(-16.,m,mf,mr,mu);
      p=m-mu*7.*uDS+mf*(8.+230.*a)*uDS*.62+d*(2.+26.*a)*uDS;
      p.y+=18.*a*a;
      I=uFire*(1.-a)*1.7;
      col=uC1.r>.5?mix(vec3(1.,.80,.42),vec3(1.,.20,.02),smoothstep(0.,.5,a)):mix(vec3(.45,1.,.95),vec3(.02,.36,1.),smoothstep(0.,.5,a));
      sz=(1.6+7.*a)*uDS;
  } else if(uBoom<=0.&&hue<1.5) I*=.0;
    if(uBoom>0.){
      if(hue>3.5) I=0.;
      float e=1.-exp(-3.2*uBoom);
      p+=d*(50.+270.*h(rn+.5))*e;
      p.y-=16.*uBoom*uBoom;
      I*=exp(-uBoom*1.9)*1.5;
    }
    float un=step(0.,p.y);
    p.y*=uMir;
    vec4 q=uVP*vec4(p,1.);
    if(q.w<3.||un<.5||I<=0.){
      gl_Position=vec4(3.,3.,3.,1.);
      gl_PointSize=1.;
      vC=vec3(0.);
      return;
    }
    float px=sz*uF*uRes.y/q.w*2., m=uPx*1.7;
    gl_Position=q;
    gl_PointSize=clamp(px,m,uPx*26.);
    vC=col*I*uAmt*clamp(px*px/(m*m),.22,1.)*clamp(q.w/40.,0.,1.);
  }
`;
const BEAM_VS =
  HEAD +
  `
  uniform mat4 uVP;
  uniform vec3 uCam;
  uniform float uMir,uT,uI;
  out vec2 vQ;
  out vec3 vC;
  void main(){
    int i=gl_InstanceID;
    float k=float(i);
    vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);
    vec3 o,d;
    float len,w0,w1;
    vec3 c;
    if(i<12){
      o=vec3((k-5.5)*66.,1.,-585.);
      float a=sin(uT*.8+k*.55)*.50+(k-5.5)*.05;
      d=normalize(vec3(sin(a),1.,.10+.22*sin(uT*.6+k)));
      len=1150.;
      w0=1.5;
      w1=34.;
      c=.5+.5*cos(vec3(.2,2.2,4.2)+k*.42+uT*.35);
      c=mix(c,vec3(.55,.75,1.),.35)*.30;
  } else {
      float j=k-12., s=j<6.?-1.:1., a=mod(j,6.)*1.0472+uT*.7*s;
      o=vec3(s*46.,450.,-700.);
      d=normalize(vec3(cos(a),.34+.16*sin(uT*1.1+j),sin(a)*.8+.35));
      len=1300.;
      w0=.4;
      w1=5.;
      c=(s<0.?vec3(1.,.55,.18):vec3(.25,.85,1.))*.55;
    }
    vec3 p=o+d*len*q.y;
    vec3 sd=normalize(cross(d,uCam-p));
    p+=sd*(q.x*2.-1.)*mix(w0,w1,q.y);
    p.y*=uMir;
    vQ=vec2(q.x*2.-1.,q.y);
    vC=c*uI;
    gl_Position=uVP*vec4(p,1.);
  }
`;
const BEAM_FS =
  HEAD +
  `
  in vec2 vQ;
  in vec3 vC;
  out vec4 o;
  void main(){
    float a=1.-vQ.x*vQ.x;
    a*=a*pow(1.-vQ.y,1.6)*smoothstep(0.,.01,vQ.y);
    o=vec4(vC*a,0.);
  }
`;

const ss = (t, a, b) => {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
function dragonPath(t, s) {
  // s: +1 right tower, -1 left tower
  const S = (a, b) => {
      const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
      return u * u * u * (u * (u * 6 - 15) + 10);
    },
    mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
  const a1 = (s < 0 ? 1.2 : 4.27) + 2.6 * (t - HELIX0);
  let p1 = [46 + 47 * Math.cos(a1), (s < 0 ? -34 : 12) + 53 * (t - HELIX0), -700 + 47 * Math.sin(a1)];
  if (t < 25) {
    const u = Math.max(-0.3, (t - 20.3) / 4.6),
      y = u > 0 ? -115 + 360 * Math.pow(u, 0.7) : -115 + 200 * u,
      p0 = s > 0 ? [44 * Math.sin(u * 5) * (1 - u), y, -170 - 530 * u] : [130 + 20 * Math.sin(u * 4), y - 20, -480 - 220 * u];
    p1 = s > 0 ? mix(p0, p1, S(23.5, 24.95)) : mix(p0, p1, S(21.2, 23));
  }
  const f = -1.14 + 0.75 * (t - 29.5),
    p2 = [
      250 * Math.cos(f),
      (TALL ? 226 : 178) - (t > 50 ? (TALL ? 22 : 62) : 0) + 52 * Math.sin(1.7 * f + 1) + s * 34 * Math.sin(f),
      -470 + 200 * Math.sin(f),
    ];
  let p = mix(p1, p2, S(28.2, 30.8));
  if (t > 38.4 && t < 50) {
    const u = Math.min(1.1, Math.max(0, (t - 39.2) / (HIT - 39.2))),
      yc = TALL ? 372 : 250,
      k = 52 * (1 - u) * u * 4,
      z = 9 * u,
      p3 = [
        340 * (1 - Math.pow(u, 2.1)) + k * Math.cos(z) * 0.5,
        160 + (yc - 160) * Math.pow(u, 1.25) + k * Math.sin(z),
        -400 + 370 * u,
      ];
    p = mix(p, p3, S(38.4, 40));
  }
  return [p[0] * s, p[1], p[2]];
}
function dragonSpine(t, s, out) {
  let a = dragonPath(t, s),
    n = 1,
    acc = 0,
    tt = t;
  out.set(a, 0);
  for (let i = 0; i < 1400 && n < SPN; i++) {
    tt -= 0.02;
    const b = dragonPath(tt, s),
      d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    let left = d;
    while (acc + left >= SEG && n < SPN) {
      const k = (SEG - acc) / left;
      a = a.map((v, j) => v + (b[j] - v) * k);
      out.set(a, n * 3);
      n++;
      left -= SEG - acc;
      acc = 0;
    }
    acc += left;
    a = b;
  }
  while (n < SPN) {
    out.set(a, n * 3);
    n++;
  }
}
const BACK = MIDNIGHT + 19,
  dragonOn = (t) => (t < HIT ? ss(t, 20.2, 20.6) : t < HIT + 2.2 ? 1 : ss(t, BACK, BACK + 2)),
  dragonSize = (t) => (t > HIT + 3 ? 1.55 : 1.12 + 0.5 * ss(t, 28, 31.5) + 0.45 * ss(t, 39.6, 41.6)),
  fireOn = (t) =>
    ss(t, 40.3, 40.8) * (t < HIT ? 1 : 0) +
    ss(t, 36.4, 36.8) * (1 - ss(t, 37.6, 38.2)) * 0.8 +
    ss(t, 27.2, 27.5) * (1 - ss(t, 28.4, 29)) * 0.7;
const beamOn = (t) => {
  const k = (a, d) => (t < a ? 0 : Math.exp(-(t - a) * d)),
    s = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  if (t < 15.9) return 0.32 * s(6, 8);
  if (t < 32) return 0.55 * (1 - s(29, 32)) + 0.8 * k(16, 1.5) + 0.3;
  if (t < HIT) return 0.25 + 0.75 * Math.exp(-((t - 32) % 1) * 3.2) * (0.5 + 0.05 * (t - 32));
  return (
    0.3 + 1.0 * k(HIT, 0.3) + 0.7 * k(HIT + 8, 0.25) * (t < HIT + 14.5 ? 1 : 0.4) + 0.25 * k(FU, 0.4) + 0.3 * k(HIT + 38, 0.5)
  );
};
const rideBuf = new Float32Array(SPN * 3);
function ride(t, c) {
  // sit behind the horns of the golden one, through the gap between the towers
  const w = ss(t, 21.8, 22.8) * (1 - ss(t, 24.8, 25.55));
  if (w <= 0) return;
  dragonSpine(t, 1, rideBuf);
  const at = (d) => {
      const f = d / SEG,
        i = Math.min(SPN - 2, f | 0),
        k = f - i;
      return [0, 1, 2].map((j) => rideBuf[i * 3 + j] * (1 - k) + rideBuf[i * 3 + 3 + j] * k);
    },
    a = at(126),
    h = at(0),
    b = at(34),
    l = Math.hypot(h[0] - b[0], h[1] - b[1], h[2] - b[2]) || 1,
    P = [a[0], a[1] + 44, a[2]],
    L = h.map((v, i) => v + ((v - b[i]) / l) * 150 + (i === 1 ? -6 : 0));
  for (let i = 0; i < 3; i++) {
    c[i] += (P[i] - c[i]) * w;
    c[i + 3] += (L[i] - c[i + 3]) * w;
  }
  c[6] = c[6] * (1 - w) + w * 0.13 * Math.sin(t * 2.3);
  c[7] += (15 - c[7]) * w;
}
const DR = (u) => {
  const q = (u - 20) / 320;
  return q < 0.25 ? 8.6 + 5.6 * Math.sin((q / 0.25) * 1.57) : 14.2 * Math.pow(Math.max(0, 1 - (q - 0.25) / 0.75), 0.72) + 0.8;
};
function dragonMesh() {
  const V = [],
    r = rng(99),
    v = (p, n, u) => V.push(p[0], p[1], p[2], n[0], n[1], n[2], u[0], u[1], u[2]),
    nz = (a) => {
      const l = Math.hypot(...a) || 1;
      return a.map((x) => x / l);
    },
    cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const quad = (a, b, c, d) => {
    v(...a);
    v(...b);
    v(...c);
    v(...a);
    v(...c);
    v(...d);
  };
  for (let u = 14; u < 340; u += 3)
    for (let k = 0; k < 22; k++) {
      const f = (uu, kk) => {
        const a = (kk / 22) * 6.28319,
          R = DR(uu);
        return [
          [uu, Math.cos(a) * R, Math.sin(a) * R],
          [0, Math.cos(a), Math.sin(a)],
          [a, uu, 0],
        ];
      };
      quad(f(u, k), f(u, k + 1), f(u + 3, k + 1), f(u + 3, k));
    }
  const egg = (c, a, kind, shear = 0, n = 12) => {
    const f = (i, k) => {
      const th = (i / n) * Math.PI,
        ph = (k / (n + 4)) * 6.28319,
        d = [Math.cos(th), Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph)],
        p = [c[0] + d[0] * a[0], c[1] + d[1] * a[1], c[2] + d[2] * a[2]];
      if (shear) p[2] += (p[0] - 10) * shear;
      return [p, nz([d[0] / a[0], d[1] / a[1], d[2] / a[2]]), [th, ph, kind]];
    };
    for (let i = 0; i < n; i++) for (let k = 0; k < n + 4; k++) quad(f(i, k), f(i, k + 1), f(i + 1, k + 1), f(i + 1, k));
  };
  const tube = (path, r0, r1, kind, seg = 6, n = 14) => {
    const P = [],
      q = (i) => path(i / n);
    for (let i = 0; i <= n; i++) {
      const p = q(i),
        a = q(Math.max(0, i - 0.5)),
        b = q(Math.min(n, i + 0.5)),
        T = nz([b[0] - a[0], b[1] - a[1], b[2] - a[2]]),
        A = nz(cr(T, Math.abs(T[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1])),
        B = cr(T, A);
      P.push([p, A, B, r0 + ((r1 - r0) * i) / n]);
    }
    const f = (i, k) => {
      const [p, A, B, R] = P[i],
        a = (k / seg) * 6.28319,
        N = A.map((x, j) => x * Math.cos(a) + B[j] * Math.sin(a));
      return [p.map((x, j) => x + N[j] * R), N, [a * 0.1, i / n, kind]];
    };
    for (let i = 0; i < n; i++) for (let k = 0; k < seg; k++) quad(f(i, k), f(i, k + 1), f(i + 1, k + 1), f(i + 1, k));
  };
  const blade = (path, wid, side, kind = 5, n = 5) => {
    const id = r(),
      f = (i, s) => {
        const q = i / n,
          p = path(q),
          w = wid * (1 - q) * s;
        return [
          [p[0] + side[0] * w, p[1] + side[1] * w, p[2] + side[2] * w],
          nz([0.2, side[2] + 0.3, side[1] + 0.6]),
          [id, q, kind],
        ];
      };
    for (let i = 0; i < n; i++) quad(f(i, -1), f(i, 1), f(i + 1, 1), f(i + 1, -1));
  };
  // head
  egg([13, 0, 2], [16, 10.8, 10.2], 1, 0, 14);
  egg([-7, 0, 0], [17, 7.6, 5.4], 1, 0, 14);
  egg([-22, 0, 2.6], [4.4, 5.6, 3.6], 1);
  egg([-4, 0, -9.5], [15.5, 5.8, 2.5], 1, 0.23);
  egg([4, 0, -5], [11, 5, 2.6], 6, 0.1);
  egg([10, 0, -6], [9, 8, 7], 1);
  for (const s of [-1, 1]) {
    egg([1, s * 6.9, 5.6], [2.7, 2, 2.3], 2, 0, 8);
    egg([4, s * 6.4, 8.7], [8, 2.5, 2], 1, 0, 8);
    egg([-23, s * 3.4, 4.4], [2.6, 2, 1.8], 1, 0, 6);
    egg([14, s * 9.5, -2], [8, 3, 5], 1, 0, 8);
    tube((q) => [14 + 44 * q, s * (5 + 12 * Math.sin(q * 1.8)), 9.5 + 25 * Math.pow(q, 0.75) - 5 * q * q], 2.7, 0.35, 3, 8, 16);
    tube((q) => [28 + 9 * q, s * (10.5 + 9 * q), 23 + 12 * q], 1.6, 0.2, 3, 6, 6);
    tube(
      (q) => [
        -20 - 17 * Math.sin(q * 2.3) + 88 * q * q,
        s * (5 + 34 * Math.sin(q * 1.8)),
        -1 + 15 * Math.sin(q * 5) * (1 - q * 0.3),
      ],
      1.25,
      0.3,
      4,
      5,
      26,
    );
    for (let i = 0; i < 7; i++) {
      const u0 = -19 + i * 3.6;
      tube((q) => [u0, s * (5.2 + i * 0.15), -3.6 - (i % 3 ? 3 : 5) * q], 0.85, 0.08, 3, 4, 2);
      tube((q) => [u0 + 1.6, s * (4.4 + i * 0.1), -8.6 + (u0 - 10) * 0.23 + (i % 3 ? 2.6 : 4) * q], 0.7, 0.08, 3, 4, 2);
    }
    blade((q) => [15 + 17 * q, s * (10 + 15 * q), 5 + 7 * q], 3.6, [0, 0, 1]);
  }
  for (let k = 0; k < 64; k++) {
    const a = -0.75 + 4.64 * (k / 63),
      l = 30 + 34 * r(),
      u0 = 17 + 12 * r(),
      g = 12 + 9 * r();
    blade((q) => [u0 + l * q, Math.cos(a) * (9.5 + g * Math.sin(q * 2)), Math.sin(a) * (9.5 + g * Math.sin(q * 2)) + 1], 2.5, [
      0,
      -Math.sin(a),
      Math.cos(a),
    ]);
  }
  for (let k = 0; k < 12; k++) {
    const x0 = (r() - 0.5) * 8,
      u0 = -8 + 18 * r(),
      l = 12 + 12 * r();
    blade((q) => [u0 + 13 * q, x0 * (1 + q), -11 + (u0 - 10) * 0.23 - l * q], 1.8, [0, 1, 0]);
  }
  for (let u = 26; u < 334; u += 7) {
    const R = DR(u),
      h = 5 + (8 * R) / 14;
    const a = [
        [u, 0, R - 1.5],
        [0, 1, 0.3],
        [u, 0, 5],
      ],
      b = [
        [u + 9, 0, DR(u + 9) - 1.5],
        [0, 1, 0.3],
        [u, 0, 5],
      ],
      c = [
        [u + 15, 0, R + h],
        [0, 1, 0.3],
        [u, 1, 5],
      ];
    v(...a);
    v(...b);
    v(...c);
  }
  for (let k = 0; k < 26; k++) {
    const a = r() * 6.283,
      l = 34 + 30 * r(),
      g = 13 * r() + 3;
    blade((q) => [332 + l * q, Math.cos(a) * g * Math.sin(q * 2.4), Math.sin(a) * g * 1.7 * Math.sin(q * 2.4)], 3, [
      0,
      -Math.sin(a),
      Math.cos(a),
    ]);
  }
  for (const u0 of [92, 206])
    for (const s of [-1, 1]) {
      const R = DR(u0),
        K = [
          [u0, s * R * 0.6, -R * 0.5],
          [u0 + 13, s * (R + 9), -R * 0.8],
          [u0 - 5, s * (R + 14), -R - 13],
        ],
        at = (q) => {
          const k = q * 2,
            i = Math.min(1, k | 0),
            w = k - i;
          return K[i].map((x, j) => x + (K[i + 1][j] - x) * w);
        };
      tube(at, 5.2, 2.2, 1, 8, 10);
      for (let c = 0; c < 4; c++)
        tube(
          (q) => [K[2][0] - 9 * q + (c === 3 ? 13 * q : 0), K[2][1] + (c - 1) * 3.4 * q * s, K[2][2] - 6 * Math.sin(q * 2.2)],
          1.5,
          0.12,
          3,
          5,
          5,
        );
      for (let b = 0; b < 3; b++)
        blade((q) => [K[1][0] + 20 * q, K[1][1] + s * (b - 1) * 6 * q, K[1][2] + (6 - 5 * b) * q], 2.4, [0, 0, 1]);
    }
  return V;
}
function dragonPoints(dense) {
  const o = [],
    r = rng(88),
    add = (u, x, y, ang, hue, br, sz) => o.push(u, x, y, ang, hue, br, sz, r()),
    N = (v) => Math.max(1, Math.round(v * dense));
  for (let i = 0; i < N(3000); i++) {
    const u = -20 + 360 * r(),
      a = r() * 6.283,
      R = DR(Math.max(20, u));
    add(u, Math.cos(a) * R, Math.sin(a) * R, -9, r() < 0.3 ? 1 : r() * 0.7, 1.3, 1.1);
  }
  for (let i = 0; i < N(170); i++) {
    const z = 1 - (2 * (i + 0.5)) / N(170),
      th = i * 2.39996,
      q = Math.sqrt(1 - z * z) * 5;
    add(-48 + z * 5, Math.cos(th) * q, Math.sin(th) * q - 2, -9, 2, 0.9, 1.1);
  }
  for (let i = 0; i < N(1300); i++) {
    const u = 10 + r() * 320,
      a = r() * 6.28,
      R = DR(Math.max(20, u));
    add(u, Math.cos(a) * R, Math.sin(a) * R, -9, 3, 1.1, 0.8);
  }
  for (let i = 0; i < N(1100); i++) add(0, 0, 0, -9, 4, 1, 1);
  return o;
}
