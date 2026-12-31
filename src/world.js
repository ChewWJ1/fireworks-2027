// The Earth at night, drawn from coastlines and city coordinates; the cloud deck; and the drone fleet.
const LAND = `60,25.3 62,25.1 66.5,25 67.5,23.8 70,22.5 69,22 70.3,20.9 72.6,21.2 72.8,19 73.5,16 74.8,13 76.2,10 77.5,8.1 78.2,9 79.8,10.3 80.2,13 80.1,15.5 82.3,16.6 85,19.5 87,21.3 89,21.8 90.5,22.4 91.8,22.4 92.4,20.6 94,18.5 94.3,16 96,16.5 97.5,16.6 98,14.5 98.6,12 98.5,10 98.3,8 99.6,6.8 100.3,6 100.4,5.2 100.7,4 101.3,3 102.2,2.2 103.5,1.3 104.2,1.4 103.5,2.8 103.4,4.5 102.8,5.7 101.9,6.3 100.6,7.3 100,9 99.3,9.4 99.2,10.5 100,12.8 100.1,13.4 101,13.4 101,12.7 102.5,12.1 103.5,10.7 104.8,10.3 105,8.7 106.8,10.4 109.2,11.6 109.3,13.5 108.3,16 106.5,17.9 105.7,19 106.7,20.5 108,21.5 109.5,21.5 110,20.4 110.5,21.2 113.5,22.2 116.5,23 118.2,24.4 119.6,25.8 121.6,28.3 121.9,30 121.8,31.7 120.3,34.2 119.3,35.1 120.4,36 122.5,37.1 121,37.8 118.9,37.4 117.8,38.7 119.5,39.8 121.3,40.8 121.2,38.9 122.5,39.6 124.5,40 125.2,38 126.6,37.2 126.4,34.5 129,35.2 129.4,37 127.6,39.6 129.8,41.5 132,43.2 135.5,44.2 140,48 141,52 60,52|79.8,8 80.2,9.8 81.3,8.5 81.8,7.3 80.6,6 79.9,6.8|95.3,5.6 97.5,5.2 98.7,3.8 100.4,2.6 101.5,1.8 103,.6 103.8,-1 104.9,-2.3 106,-3.1 105.9,-5.8 104.6,-5.9 102.3,-4 100.9,-2.2 100.3,-.8 99,.6 98.7,1.7 97,3.2 95.3,4.9|105.2,-6.8 106,-5.9 108.3,-6.3 110.8,-6.4 112.7,-6.9 114.4,-7.7 114.5,-8.7 111,-8.3 108.5,-7.8 106.4,-7.4|115,-8.2 115.7,-8.3 115.2,-8.8|117,-8.4 119,-8.4 119,-8.8 117,-9|120,-8.4 122.9,-8.2 122.5,-8.7 120,-8.9|123.6,-10.3 125,-8.9 127.2,-8.4 126,-9.2|109,1.6 109.6,2 111.3,2.5 113,3.2 114.2,4.6 115.5,5.5 116.7,7 117.6,6.4 119.2,5.2 118,4.2 117.8,3 119,1 117.5,.2 116.5,-1.8 116,-4 114.6,-4.1 113,-3.2 111.7,-3.4 110.2,-2.9 109.9,-1.3 109.1,0|119.5,-5.5 118.8,-2.7 119.8,.2 120.8,1.3 124,.9 125.2,1.6 124.4,.4 120.5,.5 120.2,-.9 121.5,-.9 123.3,-.8 121.6,-1.9 122.4,-3.4 122.6,-5.3 121.6,-4.8 121,-2.7 120.3,-2.9 120.4,-5.6|120.3,16 120.7,18.5 122.2,18.4 121.6,16 121.8,14.2 124,13 122.3,13.5 120.7,13.8 120,15|122,11.8 123.1,11.5 125,12.4 125.5,11.1 124.8,10.2 123.3,9.4 122,10.5|122,7 123.4,8.6 125.4,9.7 126.5,7.7 125.5,5.8 124,6.6 123.3,7.5|117.2,8.4 119.5,11.3 119.2,10.5 117.5,8.2|120.1,23 121.2,25.2 121.9,25 120.9,22|108.7,19.2 110.4,20.1 111,19.6 109.5,18.2|130.2,31.3 129.8,33.2 131,34.3 132.8,35.5 135.8,35.6 136.8,37.3 139.4,38.3 140,40.5 141.4,41.4 142,39.5 140.9,37 140.8,35.7 139.8,35 138.5,34.7 137,34.6 135.8,33.5 135.1,34.6 133.5,34.4 131.8,33.6 131.5,31.5|140.2,41.6 140.4,43.3 141.8,45.4 145,44 143.3,42.1 141,42.5|131,-.8 134,-.8 135,-3.3 138,-1.7 141,-2.6 145.8,-4.8 147.8,-6 150,-10.5 147,-9.5 144,-7.7 141,-9.1 138.5,-8.3 138,-5.5 133,-4 132.8,-2.8|113.7,-22.5 114.2,-26.5 115.7,-32 118,-35 123.5,-33.9 129,-31.6 135.5,-34.8 138,-33 138.5,-35.6 140.5,-38 146.3,-39 150,-37.4 151.5,-33 153.5,-28 150.8,-23.3 146.3,-19 145.4,-15 142.5,-10.8 141.6,-14 140.8,-17.5 139,-17.5 135.5,-15 136.8,-12.2 132.6,-11.5 130,-13.5 128,-14.8 125.5,-14.3 122.2,-18 119,-20`;
const CITY =
  '101.7,3.14,3 100.3,5.4,1.2 103.8,1.35,2.6 101.1,4.6,.6 102.2,6.1,.5 103.3,3.8,.5 102.25,2.2,.6 110.3,1.55,.6 116.07,5.98,.6 100.5,13.75,3 100.5,7,.5 98.4,7.9,.5 99,18.8,.7 106.8,-6.2,3.2 107.6,-6.9,1.4 112.75,-7.25,1.8 110.4,-7,1 110.4,-7.8,.9 115.2,-8.65,.8 98.7,3.6,1.1 104.75,-3,.8 101.45,.5,.6 100.35,-.95,.5 106.7,10.8,2.3 105.85,21,1.9 108.2,16.05,.7 104.9,11.55,.8 102.6,18,.5 96.15,16.85,1 96.1,22,.6 90.4,23.8,2.4 88.35,22.57,2.4 80.25,13.08,1.7 77.6,12.97,1.9 78.5,17.4,1.7 72.87,19.07,2.6 77.2,28.6,3 79.86,6.9,.9 67,24.9,1.9 74.35,31.55,1.7 121,14.6,2.5 123.9,10.3,.9 125.6,7.07,.8 114.1,22.4,3 113.3,23.1,2.8 121.55,25.05,1.8 120.3,22.6,1.2 121.47,31.23,3.2 120.2,30.25,1.7 118.8,32.05,1.5 114.3,30.6,1.7 104.07,30.67,1.9 106.55,29.56,1.7 108.95,34.27,1.4 116.4,39.9,2.8 117.2,39.1,1.6 127,37.55,3 129.05,35.15,1.3 139.7,35.7,3.5 135.5,34.7,2.6 136.9,35.2,1.7 130.4,33.6,1 141.35,43.05,1 115.85,-31.95,1.1 130.85,-12.45,.5 138.6,-34.9,1 145,-37.8,1.7 153,-27.5,1.2 119.4,-5.15,.7 116.85,-1.25,.5 114.6,-3.3,.5 102.7,25,1 108.35,22.8,.9 118.1,24.5,1.1 119.3,26.1,1 113.65,34.75,1.4 117,36.65,1.2 120.4,36.1,1.1 123.4,41.8,1.2';
const SPREAD = [
  [72, 88, 10, 30, 1500],
  [105, 122, 22, 40, 2300],
  [105.5, 114.5, -8.3, -6.2, 700],
  [99, 104, 13, 18, 380],
  [105, 109, 9, 21, 380],
  [100.2, 103.9, 1.3, 6.2, 520],
  [130, 141, 31, 39, 800],
  [126, 129.5, 34.5, 38, 420],
  [120, 125, 8, 18, 280],
  [97, 105, -5, 5, 260],
  [109, 118, -4, 6, 160],
  [115, 153, -38, -28, 160],
];
function earthMap() {
  const S = 1024,
    c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d', { willReadFrequently: true }),
    X = (lo) => ((lo - 60) / 90) * S,
    Y = (la) => ((50 - la) / 95) * S,
    r = rng(31);
  x.fillStyle = '#000';
  x.fillRect(0, 0, S, S);
  x.lineJoin = 'round';
  for (const poly of LAND.split('|')) {
    x.beginPath();
    poly.split(' ').forEach((p) => {
      const [a, b] = p.split(',').map(Number);
      x.lineTo(X(a), Y(b));
    });
    x.closePath();
    x.globalCompositeOperation = 'source-over';
    x.fillStyle = '#006400';
    x.fill();
    x.globalCompositeOperation = 'lighter';
    x.strokeStyle = 'rgba(0,0,255,.35)';
    x.lineWidth = 7;
    x.stroke();
    x.strokeStyle = 'rgba(0,0,255,.5)';
    x.lineWidth = 2;
    x.stroke();
  }
  const d = x.getImageData(0, 0, S, S).data,
    land = (px, py) => d[((py | 0) * S + (px | 0)) * 4 + 1] > 60,
    dot = (px, py, R, a) => {
      const g = x.createRadialGradient(px, py, 0, px, py, R);
      g.addColorStop(0, `rgba(255,0,0,${a})`);
      g.addColorStop(1, 'rgba(255,0,0,0)');
      x.fillStyle = g;
      x.fillRect(px - R, py - R, 2 * R, 2 * R);
    };
  for (const s of CITY.split(' ')) {
    const [lo, la, w] = s.split(',').map(Number),
      px = X(lo),
      py = Y(la);
    dot(px, py, 2.5 + w * 2.4, 0.95);
    dot(px, py, 6 + w * 7, 0.22);
    for (let i = 0; i < w * 46; i++) {
      const a = r() * 6.283,
        q = Math.pow(r(), 1.7) * (8 + w * 13),
        qx = px + Math.cos(a) * q,
        qy = py + Math.sin(a) * q;
      if (land(qx, qy)) dot(qx, qy, 1.2 + r() * 1.2, 0.25 + r() * 0.6);
    }
  }
  for (const [a, b, e, f, n] of SPREAD)
    for (let i = 0; i < n; i++) {
      const px = X(a + (b - a) * r()),
        py = Y(e + (f - e) * r());
      if (land(px, py)) dot(px, py, 1 + r() * 1.1, 0.12 + 0.5 * r() * r());
    }
  return c;
}
const EARTH_FS =
  HEAD +
  `
  in vec2 vUv;
  out vec4 o;
  uniform sampler2D uMap,uNoise;
  uniform vec2 uTan;
  uniform float uAlt,uLon,uLat,uTime,uPulse;
  float h3(vec3 p){
    p=fract(p*.3183+.1);
    p*=17.;
    return fract(p.x*p.y*p.z*(p.x+p.y+p.z));
  }
  void main(){
    vec2 p=(vUv*2.-1.)*uTan;
    float la=uLat*.01745329, lo=uLon*.01745329;
    vec3 z=vec3(cos(la)*sin(lo),sin(la),cos(la)*cos(lo)), x=normalize(cross(vec3(0.,1.,0.),z)), y=cross(z,x), rd=normalize(x*p.x+y*p.y-z);
    float D=1.+uAlt;
    vec3 ro=z*D;
    float b=dot(ro,rd), h=b*b-D*D+1.;
    vec3 c=vec3(.0012,.0016,.005);
    if(h>0.){
      vec3 n=ro+rd*(-b-sqrt(h));
      vec2 L=vec2(atan(n.x,n.z),asin(clamp(n.y,-1.,1.)))*57.29578, uv=vec2((L.x-60.)/90.,(50.-L.y)/95.);
      vec4 m=(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.)?texture(uMap,uv):vec4(0.);
      float land=smoothstep(.12,.32,m.g), nn=texture(uNoise,L*.043).r, nf=texture(uNoise,L*.37).r, nx=texture(uNoise,L*3.1).r, cs=max(dot(n,-rd),0.), fr=pow(1.-cs,2.6);
      c=mix(vec3(.0022,.0085,.030),vec3(.010,.016,.021)+nn*vec3(.012,.013,.010),land)+vec3(.006,.05,.10)*m.b*.55;
      float city=m.r*(.55+.9*nf)*(.45+1.1*nx);
      c+=vec3(1.,.56,.20)*(city*1.1+city*city*3.4);
      float cl=smoothstep(.50,.82,texture(uNoise,L*.016+uTime*.0010).r*.62+texture(uNoise,L*.057-uTime*.0016).r*.38);
      c=c*(1.-cl*.62)+vec3(.030,.042,.078)*cl*(.4+.8*cs);
      vec2 dk=(L-vec2(101.7,3.14));
      float dd=length(dk);
      for(int i=0;i<2;i++){
        float q=fract(uTime*.42+float(i)*.5), R=q*7.5;
        c+=vec3(1.,.72,.34)*smoothstep(.34,.0,abs(dd-R))*(1.-q)*1.5*uPulse;
      }
      c+=vec3(1.,.82,.52)*exp(-dd*dd*5.)*3.5*uPulse;
      c+=vec3(.07,.24,.85)*fr*.85;
      c*=smoothstep(0.,.02,h)*.4+.6;
  } else {
      float e=sqrt(max(D*D-b*b,0.))-1.;
      vec3 s=rd*150., id=floor(s);
      float q=h3(id);
      c+=mix(vec3(.75,.85,1.),vec3(1.,.85,.7),fract(q*57.))*smoothstep(.982,1.,q)*smoothstep(.26,.0,length(fract(s)-.5))*(.6+.4*sin(uTime*2.+q*300.))*3.;
      if(b<0.) c+=vec3(.10,.32,1.)*exp(-e*20.)*.9+vec3(.05,.14,.5)*exp(-e*5.)*.32;
    }
    o=vec4(c,1.);
  }
`;
const CLOUD_FS =
  HEAD +
  `
  in vec2 vUv;
  out vec4 o;
  uniform sampler2D uNoise;
  uniform float uA,uT,uAsp;
  void main(){
    vec2 p=(vUv*2.-1.)*vec2(uAsp,1.);
    float n=0.;
    for(int j=0;j<3;j++){
      float ph=fract(uT*.85+float(j)/3.), w=sin(ph*3.14159), s=mix(1.5,.10,ph);
      float q=0.;
      for(int i=0;i<5;i++) q+=texture(uNoise,p*s*(1.-.045*float(i))*.34+float(j)*.37+.21).r;
      n+=q*.2*w;
    }
    n/=2.;
    float a=smoothstep(.72-.86*uA,1.02-.74*uA,n)*smoothstep(0.,.12,uA);
    vec3 c=mix(vec3(.030,.036,.085),vec3(.30,.33,.50),n*n)*(1.-.35*dot(p,p)*.3);
    o=vec4(c*a,a);
  }
`;

const DRONES_VS =
  HEAD +
  `
  layout(location=0) in vec4 aA;
  layout(location=1) in vec4 aB;
  uniform mat4 uVP;
  uniform vec3 uO;
  uniform vec2 uRes;
  uniform float uSc,uMix,uT,uRot,uMir,uF,uPx,uI,uBar;
  out vec3 vC;
  vec3 hue(float k){
    return k<.5?vec3(.80,.92,1.):k<1.5?vec3(.10,.80,1.):k<2.5?vec3(1.,.58,.14):k<3.5?vec3(1.,.16,.36):vec3(.18,1.,.46);
  }
  vec3 place(vec4 a,float r){
    vec3 p=vec3(a.xy*uSc,(r-.5)*12.);
    if(a.w>8.5) p=vec3(a.x*uSc*1.1,-uO.y+2.,(a.y)*120.);
    return p;
  }
  void main(){
    float r=fract(sin(float(gl_VertexID)*12.9898)*43758.5453), m=clamp(uMix*1.6-r*.6,0.,1.);
    m=m*m*(3.-2.*m);
    vec3 p=mix(place(aA,r),place(aB,r),m);
    p+=vec3(sin(r*60.+uT),cos(r*47.+uT*1.1),sin(r*33.+uT))*sin(m*3.14159)*vec3(30.,24.,60.);
    float c=cos(uRot),s=sin(uRot);
    p=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s)+uO+vec3(sin(uT*1.3+r*40.),cos(uT*1.1+r*50.),0.)*.6;
    vec3 col=mix(hue(aA.w>8.5?aB.w:aA.w),hue(aB.w>7.5?aA.w:aB.w),m);
    float g=mix(aA.z,aB.z,m), I=uI*(g>.001?mix(.05,1.,smoothstep(g,g+.012,uBar)):1.)*(1.+1.2*sin(m*3.14159));
    if(aB.w>7.5&&aB.w<8.5) I*=1.-m;
    if(aA.w>8.5) I*=smoothstep(.0,.15,m);
    float un=step(0.,p.y);
    p.y*=uMir;
    vec4 q=uVP*vec4(p,1.);
    if(q.w<3.||un<.5){
      gl_Position=vec4(3.,3.,3.,1.);
      gl_PointSize=1.;
      vC=vec3(0.);
      return;
    }
    float px=1.9*uF*uRes.y/q.w*2.;
    gl_Position=q;
    gl_PointSize=clamp(px,uPx*2.2,uPx*14.);
    vC=col*I*2.3;
  }
`;
function droneShapes(n) {
  const r = rng(404),
    cv = document.createElement('canvas'),
    W = 760,
    H = 480;
  cv.width = W;
  cv.height = H;
  const x = cv.getContext('2d', { willReadFrequently: true }),
    big = (s) => `900 ${s}px "Arial Black",Arial,sans-serif`,
    txt = (s, px, y, col, cx = W / 2, max = W - 16) => {
      x.font = big(px);
      x.fillStyle = col;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(s, cx, y, max);
    };
  const shape = (draw, gate) => {
    x.clearRect(0, 0, W, H);
    draw();
    const d = x.getImageData(0, 0, W, H).data;
    let area = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 128) area++;
    const st = Math.sqrt(area / (n * 1.06));
    let P = [];
    for (let y = 0, row = 0; y < H; y += st, row++)
      for (let X = ((row % 2) * st) / 2; X < W; X += st) {
        const k = ((y | 0) * W + (X | 0)) * 4;
        if (d[k + 3] > 128) {
          const R = d[k] > 128,
            G = d[k + 1] > 128,
            B = d[k + 2] > 128;
          P.push([
            (X - W / 2) / W,
            (H / 2 - y) / W,
            gate ? gate(X, y) : 0,
            R && G && B ? 0 : G && B ? 1 : R && G ? 2 : R && B ? 3 : 4,
          ]);
        }
      }
    while (P.length > n) P.splice((r() * P.length) | 0, 1);
    while (P.length < n) P.push(P[(r() * P.length) | 0].slice());
    return P.map((p) => [p[0] + (r() - 0.5) * 0.14, p])
      .sort((a, b) => a[0] - b[0])
      .map((p) => p[1]);
  };
  const pad = Array.from({ length: n }, (_, i) => [i / n - 0.5, r() - 0.5, 0, 9]),
    code = shape(() => {
      txt('<', 400, 235, '#0ff', 140);
      txt('>', 400, 235, '#0ff', 620);
      x.strokeStyle = '#ff0';
      x.lineWidth = 58;
      x.lineCap = 'round';
      x.beginPath();
      x.moveTo(330, 400);
      x.lineTo(430, 80);
      x.stroke();
    }),
    y26 = shape(() => txt('2026', 300, 240, '#fff'));
  const load = shape(
    () => {
      txt('2027', 260, 125, '#ff0');
      x.strokeStyle = '#0ff';
      x.lineWidth = 8;
      x.strokeRect(40, 268, 680, 70);
      for (let i = 0; i < 16; i++) {
        x.fillStyle = '#0f0';
        x.fillRect(58 + i * 40.6, 285, 32, 36);
      }
      txt('LOADING 99%', 84, 412, '#fff');
    },
    (X, y) => (y > 280 && y < 326 && X > 52 && X < 708 ? (X - 52) / 656 : 0),
  );
  const heart = shape(() => {
      x.fillStyle = '#f0f';
      x.beginPath();
      for (let i = 0; i < 90; i++) {
        const a = (i / 90) * 6.283,
          s = Math.sin(a);
        x.lineTo(
          W / 2 + 16 * s * s * s * 13.5,
          215 - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 13.5,
        );
      }
      x.fill();
    }),
    y27 = shape(() => txt('2027', 300, 240, '#ff0')),
    um = shape(() => {
      txt('UM', 400, 240, '#0ff');
      x.fillStyle = '#ff0';
      x.fillRect(120, 420, 520, 26);
    });
  const ip = shape(() => {
    txt('怡保', 250, 150, '#ff0');
    txt('IPOH', 190, 380, '#fff');
  });
  const out = heart.map((p) => [p[0] * 3.4 + (r() - 0.5) * 1.2, 0.5 + r() * 0.7, 0, 8]);
  return [pad, code, y26, load, out, heart, y27, um, ip].map((s) => new Float32Array(s.flat()));
}
// which formation, when: [from shape, to shape, mix, light, bar, turn]
function droneState(t) {
  if (t > 6 && t < 17.4) {
    const a = ss(t, 6.2, 8.3),
      b = ss(t, 9.8, 10.9),
      c = ss(t, 12.3, 13.4),
      d = Math.min(1, Math.max(0, (t - 15.7) / 1.5)),
      bar = 0.02 + 0.965 * Math.pow(ss(t, 13.1, 15.1), 0.8);
    if (t < 9.8) return [0, 1, a, 1, 0, 0.75 * Math.sin((t - 6) * 1.25) * (1 - ss(t, 9, 9.9))];
    if (t < 12.3) return [1, 2, b, 1, 0, 0.12 * Math.sin(t * 1.3)];
    if (t < 15.7) return [2, 3, c, 1, bar, 0.06 * Math.sin(t * 1.5)];
    return [3, 4, d, 1, bar, 0];
  }
  const e = t - (FILM_END + 7.5);
  if (e > 0) {
    const S = [0, 5, 6, 1, 7, 8],
      T = 6,
      i = Math.floor(e / T),
      k = i < 1 ? 0 : 1 + ((i - 1) % 5),
      n = 1 + (i % 5);
    return [S[k], S[n], ss(e - i * T, 0, 2.2), 1, 1, 0.3 * Math.sin(e * 0.8)];
  }
  return null;
}

const WISH_VS =
  HEAD +
  `
  uniform mat4 uVP;
  uniform vec3 uR,uU,uA,uB;
  uniform float uMir,uT,uGo,uPull,uAsp;
  uniform vec2 uHy;
  uniform vec4 uNear;
  out vec2 vT,vQ;
  out vec3 vC;
  float h(float n){
    return fract(sin(n*91.17+3.1)*43758.5453);
  }
  void main(){
    float i=float(gl_InstanceID), r1=h(i), r2=h(i+.31), r3=h(i+.73);
    vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);
    float s=fract(r1+uT*(.13+.09*r3)), k=mix(pow(s,1.6)*1.03,.34,uPull), a=r2*6.28318+uT*.5+k*2.2+uPull*8., R=(74.+200.*r3*r3)*(.55+.45*smoothstep(0.,.45,s))*(1.-uPull);
    vec3 ax=normalize(uB-uA), e1=normalize(cross(ax,vec3(0.,1.,0.))), e2=cross(e1,ax), p=mix(uA,uB,k)+(e1*cos(a)*uAsp+e2*sin(a))*R;
    vec4 ctr=uVP*vec4(p.x,p.y*uMir,p.z,1.);
    vec2 nd=ctr.xy/max(ctr.w,1.);
    float hole=max(abs(nd.y-uHy.x)/.17,abs(nd.x)/uHy.y);
    float sz=(15.+9.*r3)*(1.-.75*uPull);
    bool near=i>174.5&&i<175.5;
    float q0=clamp((uT-3.2)/5.2,0.,1.);
    if(near){
      float D=mix(620.,400.,q0);
      p=uB-vec3(0.,16.,0.)+(cross(uU,uR)+uR*mix(uNear.x,uNear.z,q0)+uU*mix(uNear.y,uNear.w,q0))*D;
      sz=46.;
    }
    p+=uR*(q.x-.5)*sz*2.75+uU*(q.y-.5)*sz;
    float un=step(0.,p.y);
    p.y*=uMir;
    float id=mod(i,176.), hue=h(i+.11);
    vT=vec2((mod(id,8.)+.02+.96*q.x)/8.,(floor(id/8.)+1.-q.y)*93./2048.);
    vQ=q;
    vC=(hue<.52?vec3(1.,.60,.20):hue<.74?vec3(1.,.26,.40):hue<.9?vec3(.30,.85,1.):vec3(.80,.55,1.));
    vC*=uGo*un*smoothstep(0.,.10,s)*(1.-smoothstep(.90,1.,k))*(.85+.25*sin(uT*7.+i*3.)+1.2*uPull)*mix(.07,.72,smoothstep(.10,.62,k+uPull))*(1.-.45*smoothstep(.6,1.,k))*mix(1.,mix(.05,1.,smoothstep(.85,1.35,hole)),step(0.,uMir)*(1.-uPull));
    if(near) vC=vec3(1.,.62,.24)*.95*un*smoothstep(0.,.12,q0)*(1.-smoothstep(.88,1.,q0));
    gl_Position=uVP*vec4(p,1.);
    if(gl_Position.w<4.) gl_Position=vec4(3.,3.,3.,1.);
  }
`;
const WISH_FS =
  HEAD +
  `
  in vec2 vT,vQ;
  in vec3 vC;
  out vec4 o;
  uniform sampler2D uTex;
  void main(){
    vec2 e=smoothstep(vec2(0.),vec2(.10,.2),min(vQ,1.-vQ));
    float a=texture(uTex,vT).a, g=textureLod(uTex,vT,3.6).a;
    o=vec4(vC*(a*1.15+g*.30)*e.x*e.y,0.);
  }
`;
