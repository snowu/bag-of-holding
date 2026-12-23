// The island, drawn with WebGL2 and no library. Each frame the simulation's grid is
// uploaded as a texture; two small passes work out smooth heights, normals, shadow
// and occlusion once, so the big passes stay cheap enough for a phone.
import { N, M, FOES } from './sim.js'
const R = 256, MESH = 168, HALF = (N - 1) / 2
export const HY = 1.15 // vertical exaggeration
const PAL = [ // per act: sand, grass, grass2, rock, deep rock, water shallow, water deep, sky top, sky low, sun, foliage
  [[.93, .83, .62], [.42, .6, .33], [.58, .68, .36], [.6, .54, .47], [.42, .36, .34], [.25, .74, .74], [.03, .2, .36], [.16, .3, .5], [.95, .72, .58], [.98, .88, .72], [.24, .5, .27]],
  [[.42, .36, .36], [.5, .46, .26], [.62, .5, .28], [.34, .29, .31], [.2, .16, .19], [.36, .55, .6], [.05, .12, .22], [.12, .08, .17], [.86, .38, .25], [1.05, .8, .64], [.42, .38, .2]],
  [[.8, .85, .92], [.9, .94, .99], [.8, .88, .96], [.5, .55, .66], [.3, .34, .46], [.4, .75, .85], [.04, .14, .32], [.05, .08, .22], [.42, .5, .74], [.74, .8, .95], [.26, .44, .46]],
]
const HEAD = '#version 300 es\nprecision highp float;precision highp sampler2D;\nconst float N=96.;const float HY=' + HY.toFixed(3) + ';\nvec2 uv(vec2 p){return (p+.5)/N;}\n'
const QUAD = HEAD + 'out vec2 q;void main(){q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(q*2.-1.,.9999,1.);}'
const SH = {
  height: [QUAD, HEAD + `in vec2 q;out vec4 o;uniform sampler2D A;
    vec4 bs(vec2 p){vec2 i=floor(p),f=p-i,w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w2=(1.+3.*f+3.*f*f-3.*f*f*f)/6.,w3=f*f*f/6.,g0=w0+w1,g1=w2+w3,h0=i-1.+w1/g0,h1=i+1.+w3/g1;
      return (texture(A,(h0+.5)/N)*g0.x+texture(A,(vec2(h1.x,h0.y)+.5)/N)*g1.x)*g0.y+(texture(A,(vec2(h0.x,h1.y)+.5)/N)*g0.x+texture(A,(h1+.5)/N)*g1.x)*g1.y;}
    float top(vec2 p){vec4 a=bs(p);return a.x+a.z+a.w;}
    void main(){vec2 p=q*N-.5;vec4 a=bs(p);float h=a.x+a.z+a.w;vec2 e=vec2(.55,0);o=vec4(h,a.y,(top(p-e.xy)-top(p+e.xy))/1.1,(top(p-e.yx)-top(p+e.yx))/1.1);}`],
  light: [QUAD, HEAD + `in vec2 q;out vec4 o;uniform sampler2D H;uniform vec3 sun;
    void main(){vec4 h=texture(H,q);float s=1.,y=h.x+.12;vec2 d=sun.xz/N;float k=sun.y/HY;for(int i=1;i<22;i++){float t=float(i)*float(i)*.075+.5;float g=texture(H,q+d*t).x;s=min(s,1.-clamp((g-y-k*t)*1.6/(1.+t*.08),0.,1.));}
      float ao=0.;for(int i=0;i<10;i++){float a=float(i)*2.4,r=.9+float(i)*.62;float g=texture(H,q+vec2(cos(a),sin(a))*r/N).x;ao+=clamp((g-h.x)/r-.1,0.,1.);}
      float w=0.;for(int i=0;i<6;i++){float a=float(i)*1.047;vec4 g=texture(H,q+vec2(cos(a),sin(a))*1.3/N);w+=step(.06,g.y-g.x);}
      o=vec4(s,1.-ao*.13,w/6.,1.);}`],
  sky: [QUAD, HEAD + `in vec2 q;out vec4 o;uniform vec3 hi,lo;uniform float t,asp,yaw;uniform sampler2D Z;
    void main(){vec2 p=q;float g=smoothstep(.1,.95,p.y);vec3 c=mix(lo,hi,g);c=mix(c*.42,c,smoothstep(0.,.55,p.y));vec2 m=vec2(p.x*asp+yaw*.6,p.y);
      float n=texture(Z,m*vec2(.35,1.1)+t*.002).r*.6+texture(Z,m*vec2(.8,2.4)-t*.003).g*.4;c+=lo*.28*smoothstep(.5,.8,n)*smoothstep(.95,.35,p.y);
      vec2 st=m*70.,si=floor(st);float s=fract(sin(dot(si,vec2(12.98,78.23)))*43758.5);c+=step(.985,s)*smoothstep(.45,.05,length(fract(st)-.5))*smoothstep(.55,1.,p.y)*(.5+.4*sin(t*2.+s*900.));o=vec4(c,1.);}`],
  land: [HEAD + `layout(location=0) in vec2 a;uniform mat4 VP;uniform sampler2D H;out vec2 p;out vec3 wp;
    void main(){p=a;float h=texture(H,uv(a)).x;wp=vec3(a.x-47.5,h*HY,a.y-47.5);gl_Position=VP*vec4(wp,1.);}`,
  HEAD + `in vec2 p;in vec3 wp;out vec4 o;uniform sampler2D H,L,A,B,Z;uniform vec3 pal[11];uniform vec3 sun,eye;uniform float t,sea,night;uniform int bio;
    void main(){vec2 u=uv(p);vec4 h=texture(H,u),a=texture(A,u),b=texture(B,u);vec3 l=texture(L,u).rgb;
      vec3 z=texture(Z,p*.043).rgb,z2=texture(Z,p*.19).rgb;vec3 n=normalize(vec3(h.z*HY+(z2.r-.5)*.35,1.,h.w*HY+(z2.g-.5)*.35));float sl=length(h.zw),e=h.x-sea+(z.r-.5)*1.3;
      vec3 c=mix(pal[0]*(.92+.16*z2.b),mix(pal[1],pal[2],smoothstep(.35,.65,z.g)),smoothstep(.35,1.,e)*(bio==2?1.:smoothstep(-.1,.45,b.r+.3-e*.03)));
      if(bio==0)c=mix(c,vec3(.93,.95,.97),smoothstep(8.3,9.4,e)*smoothstep(1.7,.9,sl));
      float strata=.88+.24*texture(Z,vec2(p.x*.01+p.y*.013,wp.y*.21)).b;c=mix(c,pal[3]*strata,smoothstep(.75,1.35,sl+(z2.r-.5)*.4));c=mix(c,pal[4]*strata,smoothstep(1.7,2.7,sl));
      c=mix(c,vec3(.13,.1,.1),smoothstep(.0,.6,b.g)*.8);float wet=smoothstep(-.1,.5,l.b);c*=1.-.32*wet;
      float ice=smoothstep(.04,.25,a.w);c=mix(c,vec3(.72,.9,1.)*(.85+.2*z2.b),ice*.92);
      float dep=max(0.,h.y-h.x);float ca=texture(Z,p*.085+t*vec2(.02,.013)).b*texture(Z,p*.1-t*vec2(.017,.021)).b;c+=pal[5]*smoothstep(.26,.5,ca)*.5*smoothstep(.05,.6,dep)*exp(-dep*.35);
      float df=max(0.,dot(n,sun));vec3 am=mix(pal[8],pal[7]*1.7,.5+.5*n.y)*.62+.1;vec3 col=c*(am*l.g+pal[9]*df*l.r*1.02);
      vec3 v=normalize(eye-wp);col+=(ice*.6+wet*.12)*pow(max(0.,dot(reflect(-sun,n),v)),40.)*l.r;
      float lv=smoothstep(.03,.16,a.z);if(lv>0.){float k=texture(Z,p*.075+vec2(t*.012,t*.009)).r*.6+texture(Z,p*.17-t*.018).g*.5;float cr=smoothstep(.42,.66,k+min(.12,a.z*.07));col=mix(col,mix(vec3(.13,.05,.05),vec3(1.9,.62,.12)*(1.+.7*cr),cr)+vec3(.35,.06,.01),lv);}
      col+=vec3(1.5,.55,.14)*smoothstep(.2,1.,b.g)*(.45+.4*texture(Z,p*.2+vec2(0,-t*.5)).r);col*=mix(1.,.45,night);o=vec4(col,1.);}`],
  water: [HEAD + `layout(location=0) in vec2 a;uniform mat4 VP;uniform sampler2D H;out vec2 p;out vec3 wp;
    void main(){p=a;vec4 h=texture(H,uv(a));wp=vec3(a.x-47.5,h.y*HY,a.y-47.5);gl_Position=VP*vec4(wp,1.);}`,
  HEAD + `in vec2 p;in vec3 wp;out vec4 o;uniform sampler2D H,L,B,Z;uniform vec3 pal[11];uniform vec3 sun,eye;uniform float t,night;
    void main(){vec2 u=uv(p);vec4 h=texture(H,u);float d=h.y-h.x;if(d<.015)discard;vec2 e=vec2(1.3/N,0.);vec2 g=vec2(texture(H,u-e.xy).y-texture(H,u+e.xy).y,texture(H,u-e.yx).y-texture(H,u+e.yx).y)/2.6;g=clamp(g,-1.2,1.2);
      vec2 fl=(texture(B,u).ba-.502)*10.;float sp=length(fl);float ph=fract(t*.5),p2=fract(t*.5+.5),m=abs(ph*2.-1.);vec2 fd=fl*.09;
      vec3 z=mix(texture(Z,p*.06-fd*ph+t*.006).rgb,texture(Z,p*.06-fd*p2+t*.006+.37).rgb,m),y=mix(texture(Z,p*.15-fd*2.*ph-t*.011).rgb,texture(Z,p*.15-fd*2.*p2-t*.011+.7).rgb,m);
      vec2 r=(z.rg-.5)*.34+(y.rg-.5)*.3;vec3 n=normalize(vec3(g*1.15+r*(.5+min(sp,4.)*.16),1.).xzy),v=normalize(eye-wp);float fr=.03+.97*pow(1.-max(0.,dot(n,v)),4.);
      float s=texture(L,u).r;vec3 c=mix(pal[5],pal[6],1.-exp(-d*.42));c*=.45+.62*s*max(.25,dot(n,sun));vec3 sk=mix(pal[8],pal[7]*1.5,clamp(reflect(-v,n).y*1.4,0.,1.));c=mix(c,sk*.9,fr*.75);
      c+=pal[9]*pow(max(0.,dot(reflect(-sun,n),v)),130.)*1.6*s;
      float fo=smoothstep(.5,.1,d+(z.b-.5)*.5)*.8*smoothstep(.015,.08,d)+smoothstep(2.1,5.5,sp+(y.b-.5)*3.)*smoothstep(.4,.62,z.b*.55+y.b*.5)+smoothstep(.55,1.,length(g))*smoothstep(.35,.6,y.b)*.8;fo=clamp(fo,0.,1.);
      c=mix(c,vec3(.93,.98,1.)*(.62+.42*s),fo*.85);float al=clamp(.42+.55*(1.-exp(-d*.75))+fr*.4+fo*.5,0.,1.)*smoothstep(.015,.1,d);c*=mix(1.,.5,night);o=vec4(c*al,al);}`],
  skirt: [HEAD + `layout(location=0) in vec4 a;uniform mat4 VP;uniform sampler2D H;uniform float wat;out vec3 wp;out float dp;out vec2 k;
    void main(){vec4 h=texture(H,uv(a.xy));float hi=wat>.5?max(h.y,h.x):h.x,lo=wat>.5?h.x:-3.2;float y=mix(lo,hi,a.z);dp=hi-y;wp=vec3(a.x-47.5,y*HY,a.y-47.5);k=vec2(a.x+a.y,a.w);gl_Position=VP*vec4(wp,1.);}`,
  HEAD + `in vec3 wp;in float dp;in vec2 k;out vec4 o;uniform float wat,t,night;uniform sampler2D Z;uniform vec3 pal[11];
    void main(){float sh=.62+.38*k.y;if(wat>.5){if(dp<0.001&&false)discard;vec3 c=mix(pal[5]*1.05,pal[6],1.-exp(-dp*.5));c+=.16*smoothstep(.12,0.,dp);float g=texture(Z,vec2(k.x*.03,wp.y*.05+t*.01)).b;c+=pal[5]*.18*smoothstep(.5,.8,g);float al=.8;o=vec4(c*sh*al*mix(1.,.6,night),al);return;}
      float s=texture(Z,vec2(k.x*.006,wp.y*.06+texture(Z,vec2(k.x*.02,0.)).r*.05)).b;vec3 c=mix(pal[4],pal[3],smoothstep(.35,.65,s));c=mix(c,pal[0],smoothstep(1.1,.5,dp));c*=mix(.4,1.,smoothstep(-3.6,4.,wp.y));o=vec4(c*sh*.85*mix(1.,.5,night),1.);}`],
  mesh: [HEAD + `layout(location=0) in vec3 a;layout(location=1) in vec3 n;layout(location=2) in vec4 c;layout(location=3) in vec4 b;uniform mat4 VP;uniform vec4 pos;uniform vec4 an;uniform float sc;out vec3 N3;out vec4 C;out vec3 wp;
    void main(){vec3 p=a;float w=an.x;int k=int(b.x+.5);if(k==1||k==2){float s=sin(w*b.w+(k==1?0.:3.14)+b.z)*an.y;p.z+=s*(b.y-p.y)*.75;p.y+=max(0.,s)*.18*step(p.y,b.y*.5);}else if(k==3){p.x+=sin(w*.7+p.z*2.2)*.16*(1.+an.y)*b.y;}else if(k==4){float s=an.z;float cs=cos(s*b.y),sn=sin(s*b.y);p.yz=vec2(p.y*cs+p.z*sn,p.z*cs-p.y*sn);}else if(k==5){float s=sin(w*b.w)*.35;p.xy=vec2(p.x*cos(s)-(p.y-b.y)*sin(s),(p.y-b.y)*cos(s)+p.x*sin(s)+b.y);}
      p.y+=abs(sin(w*2.))*.06*an.y;float cy=cos(pos.w),sy=sin(pos.w);mat3 Y=mat3(cy,0,-sy,0,1,0,sy,0,cy);wp=Y*(p*sc)+pos.xyz;N3=Y*n;C=c;gl_Position=VP*vec4(wp,1.);}`,
  HEAD + `in vec3 N3;in vec4 C;in vec3 wp;out vec4 o;uniform vec3 pal[11];uniform vec3 sun,tint,eye;uniform float an2,night;uniform vec4 fl;uniform sampler2D L;
    void main(){vec3 n=normalize(N3);float s=texture(L,uv(wp.xz+47.5)).r;s=mix(s,1.,.35);vec3 c=mix(C.rgb,tint,fl.x);float df=max(0.,dot(n,sun));vec3 am=mix(pal[8],pal[7]*1.7,.5+.5*n.y)*.7+.14;vec3 v=normalize(eye-wp);vec3 k=c*(am+pal[9]*df*s*.95)*mix(1.,.55,night*(1.-C.a))+c*C.a*1.5+pal[8]*pow(1.-max(0.,dot(n,v)),3.)*.35+fl.y*vec3(1.,.95,.9);o=vec4(k,1.);}`],
  tree: [HEAD + `layout(location=0) in vec3 a;layout(location=1) in vec3 n;layout(location=2) in vec4 c;layout(location=4) in vec4 i;uniform mat4 VP;uniform sampler2D H,B;uniform float t;out vec3 N3;out vec3 C;out vec3 wp;out float bu;uniform vec3 pal[11];
    void main(){vec2 u=uv(i.xy);vec4 h=texture(H,u),b=texture(B,u);float s=smoothstep(.42,.95,b.r)*(.7+.65*i.z)*step(length(h.zw),1.9)*1.25;if(h.y-h.x>1.)s=0.;vec3 p=a*s;float cy=cos(i.w),sy=sin(i.w);p.xz=vec2(p.x*cy-p.z*sy,p.x*sy+p.z*cy);p.x+=sin(t*1.7+i.x)*.06*a.y*s;bu=b.g;C=c.a>.5?mix(pal[10],pal[1]*.85,i.z*.6):c.rgb;C=mix(C,vec3(.1,.07,.07),clamp(bu*1.4,0.,.9));wp=vec3(i.x-47.5,h.x*HY-.05,i.y-47.5)+p;N3=n;gl_Position=s<=.02?vec4(2.,2.,2.,1.):VP*vec4(wp,1.);}`,
  HEAD + `in vec3 N3;in vec3 C;in vec3 wp;in float bu;out vec4 o;uniform vec3 pal[11];uniform vec3 sun;uniform sampler2D L;uniform float night;
    void main(){vec3 n=normalize(N3);float s=texture(L,uv(wp.xz+47.5)).r;o=vec4(C*(mix(pal[8],pal[7]*1.7,.5+.5*n.y)*.62+.1+pal[9]*max(0.,dot(n,sun))*s)*mix(1.,.5,night)+vec3(1.1,.4,.08)*bu*.7,1.);}`],
  dots: [HEAD + `layout(location=0) in vec4 a;layout(location=1) in vec4 c;uniform mat4 VP;uniform float px;out vec4 C;void main(){gl_Position=VP*vec4(a.xyz,1.);gl_PointSize=min(220.,a.w*px/gl_Position.w);C=c;}`,
  HEAD + `in vec4 C;out vec4 o;void main(){vec2 d=gl_PointCoord*2.-1.;float r=dot(d,d);if(r>1.)discard;float k=pow(1.-r,1.4);float add=step(1.,C.a);float al=C.a-add;o=vec4(C.rgb*al*k,add>.5?0.:al*k);}`],
  beam: [HEAD + `layout(location=0) in vec3 a;uniform mat4 VP;uniform vec4 pos;out float k;void main(){float cy=cos(pos.w),sy=sin(pos.w);vec3 p=vec3(a.x*cy+a.z*sy,a.y,a.z*cy-a.x*sy)+pos.xyz;k=1.-a.z/34.;gl_Position=VP*vec4(p,1.);}`,
  HEAD + `in float k;out vec4 o;uniform float s;void main(){o=vec4(vec3(1.,.86,.55)*k*k*s,0.);}`],
  blur: [QUAD, HEAD + `in vec2 q;out vec4 o;uniform sampler2D T;uniform vec2 d;uniform float br;void main(){vec3 c=vec3(0);float w=0.;for(int i=-5;i<=5;i++){float k=exp(-float(i*i)*.09);vec3 s=texture(T,q+d*float(i)).rgb;c+=s*k;w+=k;}c/=w;o=vec4(c,1.);}`],
  post: [QUAD, HEAD + `in vec2 q;out vec4 o;uniform sampler2D T,U;uniform float fore,fc,t,flash;void main(){vec3 a=texture(T,q).rgb,b=texture(U,q).rgb;float f=smoothstep(.2,.5,abs(q.y-fc));vec3 c=mix(a,b,f*.85);c+=max(vec3(0),b-.62)*.75;c=c*c*(3.-2.*c)*.35+c*.65;
      if(fore>0.){float g=dot(c,vec3(.3,.55,.15));vec3 v=mix(vec3(.1,.07,.26),vec3(.86,.84,1.06),g);c=mix(c,mix(c,v,.62),fore);}
      float vg=length((q-.5)*vec2(.9,1.05));c*=1.-.5*smoothstep(.35,.85,vg);c+=flash;o=vec4(c,1.);}`],
}
// ---- little matrix kit
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s } return o }
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const hex = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 1.15)

// ---- models, assembled from primitives. b = [animation, pivot height, phase, rate]
function builder() {
  const v = []; const tri = (a, b, c, col, bn, em) => { const n = norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])); for (const p of [a, b, c]) v.push(...p, ...n, ...col, em, ...bn) }
  const o = {
    v, box(x, y, z, w, h, d, col, bn = [0, 0, 0, 0], em = 0) { const X = [x - w / 2, x + w / 2], Y = [y, y + h], Z = [z - d / 2, z + d / 2], q = (a, b, c, e) => { tri(a, b, c, col, bn, em); tri(a, c, e, col, bn, em) }; const P = (i, j, k) => [X[i], Y[j], Z[k]]; q(P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1)); q(P(1, 0, 0), P(0, 0, 0), P(0, 1, 0), P(1, 1, 0)); q(P(1, 0, 1), P(1, 0, 0), P(1, 1, 0), P(1, 1, 1)); q(P(0, 0, 0), P(0, 0, 1), P(0, 1, 1), P(0, 1, 0)); q(P(0, 1, 1), P(1, 1, 1), P(1, 1, 0), P(0, 1, 0)); return o },
    cone(x, y, z, r0, r1, h, col, n = 8, bn = [0, 0, 0, 0], em = 0) { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, A = [x + Math.cos(a) * r0, y, z + Math.sin(a) * r0], B = [x + Math.cos(b) * r0, y, z + Math.sin(b) * r0], C = [x + Math.cos(b) * r1, y + h, z + Math.sin(b) * r1], D = [x + Math.cos(a) * r1, y + h, z + Math.sin(a) * r1]; tri(B, D, A, col, bn, em) ; if (r1 > 0.01) { tri(B, C, D, col, bn, em); tri([x, y + h, z], D, C, col, bn, em) } } return o },
    ball(x, y, z, r, col, sq = [1, 1, 1], bn = [0, 0, 0, 0], em = 0, n = 9) { const P = (i, j) => { const a = i / n * 6.2832, b = j / 6 * 3.1416; return [x + Math.sin(b) * Math.cos(a) * r * sq[0], y + Math.cos(b) * r * sq[1], z + Math.sin(b) * Math.sin(a) * r * sq[2]] }; for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { if (j) tri(P(i, j), P(i + 1, j), P(i + 1, j + 1), col, bn, em); if (j < 5) tri(P(i, j), P(i + 1, j + 1), P(i, j + 1), col, bn, em) } return o },
  }; return o
}
function models() {
  const m = {}, wood = [.5, .36, .27], cream = [.95, .91, .82], red = [.84, .32, .27], dark = [.1, .1, .14], glow = [1, .8, .42]
  const mk = (k, f) => { const b = builder(); f(b); m[k] = b.v }, eyes = (b, y, z, w, r = 0.12, c = glow) => { for (const s of [-1, 1]) b.ball(s * w, y, z, r, c, [1, 1, 1], [0, 0, 0, 0], 1, 6) }
  const legs = (b, l, col, hip, w, rate) => { for (const [x, z, k, ph] of l) b.cone(x, 0, z, w * 0.6, w, hip, col, 5, [k, hip, ph || 0, rate]) }
  mk('light', (b) => { b.cone(0, -1.2, 0, 2.3, 2.1, 1.5, [.5, .48, .5], 10).cone(0, .3, 0, 1.45, 1.3, 1.5, cream, 10).cone(0, 1.8, 0, 1.3, 1.16, 1.5, red, 10).cone(0, 3.3, 0, 1.16, 1.02, 1.5, cream, 10).cone(0, 4.8, 0, 1.02, .92, 1.2, red, 10).cone(0, 6, 0, 1.45, 1.45, .22, dark, 10).cone(0, 6.2, 0, .72, .72, 1.15, glow, 8, [0, 0, 0, 0], 1).cone(0, 7.35, 0, 1.15, .05, .95, dark, 10); b.box(0, .3, 1.35, .7, 1.1, .3, wood).box(2.1, .1, .4, 1.6, 1.1, 1.6, cream).cone(2.1, 1.2, .4, 1.4, .05, .8, red, 4) })
  mk('house', (b) => { b.box(0, -.9, 0, 2.7, 1, 2.3, [.5, .47, .46]).box(0, .1, 0, 2.4, 1.5, 2, cream); const r = red; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.box(s * (1.22 - i * .34), 1.52 + i * .3, 0, .62, .32, 2.5, r); b.box(0, 2.7, 0, .4, .3, 2.5, r).box(.7, 1.9, .5, .4, 1.4, .4, [.45, .4, .42]).box(0, .1, 1.02, .55, 1, .08, wood); for (const s of [-1, 1]) b.box(s * .78, .75, 1.02, .42, .45, .06, glow, [0, 0, 0, 0], 1).box(1.21, .75, s * .5, .06, .45, .42, glow, [0, 0, 0, 0], 1) })
  mk('ruin', (b) => { b.box(0, -.9, 0, 2.7, 1, 2.3, [.42, .4, .4]).box(-1, .1, 0, .3, .9, 1.9, [.5, .47, .45]).box(.3, .1, -.9, 1.6, .5, .25, [.46, .43, .42]).box(.6, .05, .4, 1.5, .18, .3, wood).box(.2, .2, .1, .25, .2, 1.7, wood) })
  mk('basin', (b) => { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; b.box(Math.cos(a) * 2.7, -.2, Math.sin(a) * 2.7, .75, 1.3 + (i % 3) * .28, .75, [.62, .62, .68]) } })
  mk('wader', (b) => { const c = [.28, .62, .56], d = [.18, .42, .42]; legs(b, [[-.34, 0, 1], [.34, 0, 2]], d, .95, .2, 5); b.ball(0, 1.45, 0, .72, c, [.95, 1.05, .8]).cone(0, 1.9, -.35, .34, .02, .8, d, 5).cone(-.75, 1.2, .3, .12, .3, .1, d, 5); b.box(-.72, 1.15, .45, .26, .26, 1, d, [4, -1, 0, 0]).box(.72, 1.15, .45, .26, .26, 1, d, [4, -1, 0, 0]); eyes(b, 1.65, .55, .26) })
  mk('stilt', (b) => { const c = [.62, .52, .86], d = [.4, .32, .6]; legs(b, [[-.75, .55, 1], [.75, .55, 2], [-.75, -.55, 2], [.75, -.55, 1]], d, 4.2, .13, 3.2); b.ball(0, 4.5, 0, .85, c, [1.1, .7, 1.2]).cone(0, 4.5, 1, .3, .02, .05, c, 5).box(0, 4.2, 1.2, .16, .16, 1.1, [.95, .85, .6], [4, .1, 0, 0]); eyes(b, 4.75, .85, .34) })
  mk('shell', (b) => { const c = [.86, .5, .32], d = [.5, .3, .26]; legs(b, [[-1, .8, 1], [1, .8, 2], [-1, -.7, 2], [1, -.7, 1]], d, .7, .3, 3.4); b.ball(0, .95, 0, 1.5, c, [1, .85, 1.15]); for (let i = 0; i < 6; i++) b.cone(Math.cos(i * 1.05) * .8, 1.7, Math.sin(i * 1.05) * .9, .3, .02, .75, [.98, .82, .6], 5); b.ball(0, .85, 1.75, .5, d).cone(0, 1, 2.1, .16, .02, .4, cream, 5); eyes(b, 1.08, 2.1, .24, .1) })
  mk('ember', (b) => { const h = [1, .45, .15], d = [.2, .11, .12]; legs(b, [[-.3, 0, 1], [.3, 0, 2]], d, .6, .16, 7); b.ball(0, 1.05, 0, .58, d, [1, 1, .9]).ball(0, 1.1, .1, .5, h, [1, .8, 1], [0, 0, 0, 0], .8); b.cone(0, 1.45, 0, .42, .02, 1.1, h, 6, [3, .6, 0, 0], 1).cone(-.3, 1.3, 0, .25, .02, .75, [1, .7, .25], 5, [3, .6, 0, 0], 1).cone(.3, 1.3, 0, .25, .02, .7, [1, .7, .25], 5, [3, .6, 0, 0], 1); eyes(b, 1.15, .56, .2, .1, [1, 1, .8]) })
  mk('eel', (b) => { const c = [.25, .48, .82]; for (let i = 0; i < 9; i++) b.ball(0, .15 + (i < 2 ? .25 : 0), 1.8 - i * .62, .62 - i * .055, i % 2 ? c : [.34, .6, .92], [1, .9, 1.1], [3, 1, 0, 0], 0, 7); b.cone(0, .5, 0, .3, .02, .7, [.8, .92, 1], 3, [3, 1, 0, 0]); eyes(b, .62, 2.2, .3) })
  mk('bell', (b) => { b.box(-1.3, 0, 0, .3, 4.6, .3, wood).box(1.3, 0, 0, .3, 4.6, .3, wood).box(0, 4.5, 0, 3.2, .3, .4, wood).cone(0, 2.5, 0, 1, .45, 1.6, [.95, .75, .3], 9, [5, 4.4, 0, 1.6]).ball(0, 2.45, 0, .3, dark, [1, 1, 1], [5, 4.4, 0, 1.6]) })
  mk('crab', (b) => { const c = [.86, .36, .33], d = [.56, .2, .24]; legs(b, [[-2.6, 1.2, 1], [2.6, 1.2, 2], [-2.9, 0, 2, 1], [2.9, 0, 1, 1], [-2.6, -1.2, 1, 2], [2.6, -1.2, 2, 2]], d, 1.9, .34, 3); b.ball(0, 2.4, 0, 2.5, c, [1.2, .7, 1]); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = .4 + (i % 5) * .42; b.cone(Math.cos(a) * r * 1.2, 3.7 - r * .32, Math.sin(a) * r, .38, .16, .62, [.88, .86, .8], 6) } b.cone(-.5, 4, -.6, .5, .4, 1.6, cream, 7).cone(-.5, 5.6, -.6, .55, .02, .6, red, 7); for (const s of [-1, 1]) { b.box(s * 2.5, 2, 2.2, .6, .6, 2, d, [4, -.6, 0, 0]).ball(s * 2.4, 2.4, 3.6, 1, c, [.8, .7, 1.2], [4, -.6, 0, 0]).cone(s * .8, 3.2, 1.9, .14, .12, .9, d, 5) } eyes(b, 4.2, 1.95, .8, .3) })
  mk('tree', (b) => { b.cone(0, 0, 0, .16, .12, .7, wood, 5); const g = [0, 0, 0]; const s = b.v.length; b.cone(0, .55, 0, .85, .05, 1.25, g, 6).cone(0, 1.25, 0, .62, .02, 1.15, g, 6); for (let i = s + 9; i < b.v.length; i += 14) b.v[i] = 1 })
  mk('boat', (b) => { b.box(0, .1, 0, 1.5, .7, 3.4, wood).box(0, .1, 2, .9, .7, .9, wood).box(0, .8, 0, .16, 3.6, .16, wood).box(0, 1.6, .1, 2.2, 2.2, .08, cream).cone(0, .8, -1.2, .3, .25, .5, glow, 6, [0, 0, 0, 0], 1) })
  return m
}

export function makeGfx(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('This phone’s browser has no WebGL2.')
  const hdr = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); if (!hdr) throw new Error('This phone cannot draw float textures.'); gl.getExtension('OES_texture_float_linear')
  const prog = {}; for (const [k, [vs, fs]] of Object.entries(SH)) { const p = gl.createProgram(); for (const [ty, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(ty); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(k + ': ' + gl.getShaderInfoLog(o)); gl.attachShader(p, o) } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(k + ': ' + gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[nm] = gl.getUniformLocation(p, nm) } prog[k] = { p, u } }
  const tex = (w, h, int, fmt, ty, fil = gl.LINEAR, wrap = gl.CLAMP_TO_EDGE, data = null) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, int, w, h, 0, fmt, ty, data); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, fil); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return t }
  const fbo = (t) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f }
  const vA = new Float32Array(M * 4), vB = new Uint8Array(M * 4), tA = tex(N, N, gl.RGBA16F, gl.RGBA, gl.FLOAT), tB = tex(N, N, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE), tH = tex(R, R, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT), fH = fbo(tH), tL = tex(R, R, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE), fL = fbo(tL)
  const Z = 256, zd = new Uint8Array(Z * Z * 4); { const lat = {}, rnd = (x, y, s) => { let h = Math.imul(x * 374761393 + y * 668265263 + s * 69069, 1274126177); h ^= h >>> 13; h = Math.imul(h, 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }; for (let ch = 0; ch < 3; ch++) for (let y = 0; y < Z; y++) for (let x = 0; x < Z; x++) { let v = 0, a = 0.5, s = 0; for (let o = 0; o < 4; o++) { const c = 8 << o, fx = x / Z * c, fy = y / Z * c, X = fx | 0, Y = fy | 0, u = fx - X, w = fy - Y, U = u * u * (3 - 2 * u), W = w * w * (3 - 2 * w), q = (i, j) => rnd((X + i) % c, (Y + j) % c, ch * 9 + o); v += a * ((q(0, 0) * (1 - U) + q(1, 0) * U) * (1 - W) + (q(0, 1) * (1 - U) + q(1, 1) * U) * W); s += a; a *= 0.55 } zd[(y * Z + x) * 4 + ch] = Math.max(0, Math.min(255, ((v / s - 0.5) * 1.75 + 0.5) * 255)) } }
  const tZ = tex(Z, Z, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT, zd); gl.generateMipmap(gl.TEXTURE_2D)
  const vao = (list, idx) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); for (const [data, attrs, use] of list) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use || gl.STATIC_DRAW); const st = attrs.reduce((a, q) => a + q[1], 0) * 4; let o = 0; for (const [loc, n, div] of attrs) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, st, o); if (div) gl.vertexAttribDivisor(loc, 1); o += n * 4 } v.buf = b } if (idx) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW) } gl.bindVertexArray(null); return v }
  const gv = new Float32Array((MESH + 1) ** 2 * 2), gi = new Uint32Array(MESH * MESH * 6); for (let y = 0, k = 0; y <= MESH; y++) for (let x = 0; x <= MESH; x++) { gv[k++] = x / MESH * (N - 1); gv[k++] = y / MESH * (N - 1) } for (let y = 0, k = 0; y < MESH; y++) for (let x = 0; x < MESH; x++) { const i = y * (MESH + 1) + x; gi.set([i, i + MESH + 1, i + 1, i + 1, i + MESH + 1, i + MESH + 2], k); k += 6 }
  const grid = vao([[gv, [[0, 2]]]], gi), sv = []; for (let s = 0; s < 4; s++) for (let i = 0; i < MESH; i++) { const P = (q) => { const e = q / MESH * (N - 1); return s === 0 ? [e, 0] : s === 1 ? [N - 1, e] : s === 2 ? [e, N - 1] : [0, e] }, a = P(i), b = P(i + 1), sh = [0.55, 0.8, 1, 0.68][s]; sv.push(...a, 0, sh, ...b, 0, sh, ...b, 1, sh, ...a, 0, sh, ...b, 1, sh, ...a, 1, sh) }
  const skirt = vao([[new Float32Array(sv), [[0, 4]]]]), MOD = {}; for (const [k, v] of Object.entries(models())) if (k !== 'tree') MOD[k] = { v: vao([[new Float32Array(v), [[0, 3], [1, 3], [2, 4], [3, 4]]]]), n: v.length / 14 }
  const tv = models().tree, ti = []; for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) { const h = Math.abs(Math.sin(x * 127.1 + y * 311.7) * 43758.5453) % 1; if (h < 0.2) ti.push(x + (h * 50 % 1) - 0.5, y + (h * 90 % 1) - 0.5, h * 5 % 1, h * 700 % 6.28) }
  const trees = vao([[new Float32Array(tv), [[0, 3], [1, 3], [2, 4], [3, 4]]], [new Float32Array(ti), [[4, 4, 1]]]]), PMAX = 1400, pd = new Float32Array(PMAX * 8), dots = vao([[pd, [[0, 4], [1, 4]], gl.DYNAMIC_DRAW]]), beam = vao([[new Float32Array([0, 0, 0, -3.4, 0, 34, 3.4, 0, 34, 0, 0, 0, 0, -2, 34, 0, 2, 34]), [[0, 3]]]]), none = gl.createVertexArray()
  let W = 0, Hh = 0, ms = null, res = null, tS = null, fS = null, tU = [], fU = [], scale = 1.5, qual = 1
  function size() {
    const w = Math.max(2, Math.round(innerWidth * Math.min(devicePixelRatio || 1, scale) * qual)), h = Math.max(2, Math.round(innerHeight * Math.min(devicePixelRatio || 1, scale) * qual)); if (w === W && h === Hh) return; W = canvas.width = w; Hh = canvas.height = h
    for (const t of [tS, ...tU]) t && gl.deleteTexture(t); for (const f of [fS, ...fU, ms]) f && gl.deleteFramebuffer(f); if (res) res.forEach((r) => gl.deleteRenderbuffer(r))
    tS = tex(W, Hh, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE); fS = fbo(tS); tU = [0, 1].map(() => tex(W >> 2 || 1, Hh >> 2 || 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE)); fU = tU.map(fbo); ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ms); const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); res = [gl.RGBA8, gl.DEPTH_COMPONENT24].map((f, i) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, W, Hh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, i ? gl.DEPTH_ATTACHMENT : gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, r); return r })
  }
  const cam = { yaw: 0.32, pitch: 0.88, dist: 222, tx: 0, tz: 0, ty: 4, shake: 0, cy: 0.5 }; let VP = null, IV = null, eye = [0, 0, 0], F3 = null
  function look() {
    const cp = Math.cos(cam.pitch), a = W / Hh || 0.56, dist = cam.dist * (a < 0.75 ? 1 : 0.62), sx = (Math.random() - 0.5) * cam.shake, sz = (Math.random() - 0.5) * cam.shake; const at = [cam.tx + sx, cam.ty + (Math.random() - 0.5) * cam.shake, cam.tz + sz]
    eye = [at[0] + Math.sin(cam.yaw) * cp * dist, at[1] + Math.sin(cam.pitch) * dist, at[2] + Math.cos(cam.yaw) * cp * dist]; const f = norm(at.map((v, i) => v - eye[i])), r = norm(cross(f, [0, 1, 0])), u = cross(r, f), fv = 1 / Math.tan(a < 0.75 ? 0.36 : 0.3); F3 = { f, r, u, a, fv }
    const V = new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, eye), -dot(u, eye), dot(f, eye), 1]), n = 8, z = 900, P = new Float32Array([fv / a, 0, 0, 0, 0, fv, 0, 0, 0, (cam.cy - 0.5) * 2, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]); P[9] = (0.5 - cam.cy) * -2; VP = mul(P, V)
  }
  const P3 = [0, 0, 0]
  function project(x, h, y) { const X = x - HALF, Y = h * HY, Zz = y - HALF, w = VP[3] * X + VP[7] * Y + VP[11] * Zz + VP[15]; return [((VP[0] * X + VP[4] * Y + VP[8] * Zz + VP[12]) / w * 0.5 + 0.5) * innerWidth, (0.5 - (VP[1] * X + VP[5] * Y + VP[9] * Zz + VP[13]) / w * 0.5) * innerHeight, w] }
  const topAt = (x, y) => { const i = Math.max(0, Math.min(N - 1, Math.round(y))) * N + Math.max(0, Math.min(N - 1, Math.round(x))), o = i * 4; return Math.max(vA[o] + vA[o + 2] + vA[o + 3], vA[o + 1]) }
  const landAt = (x, y) => { const i = Math.max(0, Math.min(N - 1, Math.round(y))) * N + Math.max(0, Math.min(N - 1, Math.round(x))), o = i * 4; return vA[o] + vA[o + 2] + vA[o + 3] }
  function pick(px, py) { // march the finger's ray down to whatever it touches
    if (!F3) return null; const nx = px / innerWidth * 2 - 1, ny = 1 - py / innerHeight * 2 - (cam.cy - 0.5) * -2 * -1, d = norm([0, 1, 2].map((i) => F3.f[i] + F3.r[i] * nx * F3.a / F3.fv + F3.u[i] * ny / F3.fv))
    for (let t = 20, s = 0.6; t < 620; t += s) { const x = eye[0] + d[0] * t + HALF, y = eye[2] + d[2] * t + HALF, h = (eye[1] + d[1] * t) / HY; if (x < 0 || y < 0 || x > N - 1 || y > N - 1) { if (h < -2) return null; continue } if (h <= topAt(x, y)) return [x, y] } return null
  }
  // two simulation frames, blended here once, instead of in every shader
  function load(a, b, k) { const p = a.A, q = b.A, r = a.B, s = b.B; for (let i = 0; i < vA.length; i++) vA[i] = p[i] + (q[i] - p[i]) * k; for (let i = 0; i < vB.length; i++) vB[i] = r[i] + (s[i] - r[i]) * k; gl.bindTexture(gl.TEXTURE_2D, tA); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.FLOAT, vA); gl.bindTexture(gl.TEXTURE_2D, tB); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, vB) }
  const sunv = norm([-0.62, 0.72, 0.42])
  let U = null; const use = (k) => { U = prog[k].u; gl.useProgram(prog[k].p) }, T2 = (n, name, t) => { if (!U[name]) return; gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U[name], n) }, f1 = (n, v) => U[n] && gl.uniform1f(U[n], v)
  function draw(o) { // { t, act, ents, parts, sea, fore, night, flash, beams, focus }
    size(); look(); const pal = new Float32Array(PAL[o.act].flat()), common = () => { if (U.VP) gl.uniformMatrix4fv(U.VP, false, VP); if (U.pal) gl.uniform3fv(U.pal, pal); if (U.sun) gl.uniform3fv(U.sun, sunv); if (U.eye) gl.uniform3fv(U.eye, eye); f1('t', o.t); f1('night', o.night || 0); T2(0, 'H', tH); T2(1, 'L', tL); T2(2, 'A', tA); T2(3, 'B', tB); T2(4, 'Z', tZ) }
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.bindVertexArray(none)
    gl.viewport(0, 0, R, R); gl.bindFramebuffer(gl.FRAMEBUFFER, fH); use('height'); T2(2, 'A', tA); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, fL); use('light'); gl.uniform3fv(U.sun, sunv); T2(0, 'H', tH); gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.viewport(0, 0, W, Hh); gl.clear(gl.DEPTH_BUFFER_BIT); use('sky'); gl.uniform3fv(U.hi, PAL[o.act][7]); gl.uniform3fv(U.lo, PAL[o.act][8]); f1('asp', W / Hh); f1('yaw', cam.yaw); f1('t', o.t); T2(4, 'Z', tZ); gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); use('land'); common(); f1('sea', o.sea); gl.uniform1i(U.bio, o.act); gl.bindVertexArray(grid); gl.drawElements(gl.TRIANGLES, gi.length, gl.UNSIGNED_INT, 0); use('skirt'); common(); f1('wat', 0); gl.bindVertexArray(skirt); gl.drawArrays(gl.TRIANGLES, 0, sv.length / 4)
    use('tree'); common(); gl.bindVertexArray(trees); gl.drawArraysInstanced(gl.TRIANGLES, 0, tv.length / 14, ti.length / 4)
    use('mesh'); common(); for (const e of o.ents) { const m = MOD[e.k]; if (!m) continue; gl.uniform4f(U.pos, e.x - HALF, e.h * HY, e.y - HALF, e.ang || 0); gl.uniform4f(U.an, e.w || 0, e.go || 0, e.hit || 0, 0); f1('sc', e.s || 1); gl.uniform3fv(U.tint, e.tint || [1, 1, 1]); gl.uniform4f(U.fl, e.mix || 0, e.flash || 0, 0, 0); gl.bindVertexArray(m.v); gl.drawArrays(gl.TRIANGLES, 0, m.n) }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); use('water'); common(); gl.bindVertexArray(grid); gl.drawElements(gl.TRIANGLES, gi.length, gl.UNSIGNED_INT, 0); use('skirt'); common(); f1('wat', 1); gl.bindVertexArray(skirt); gl.drawArrays(gl.TRIANGLES, 0, sv.length / 4)
    gl.depthMask(false); if (o.beams) { use('beam'); gl.uniformMatrix4fv(U.VP, false, VP); gl.bindVertexArray(beam); for (const b of o.beams) { gl.uniform4f(U.pos, b.x - HALF, b.h * HY, b.y - HALF, b.a); f1('s', b.s); gl.drawArrays(gl.TRIANGLES, 0, 6) } }
    const n = Math.min(PMAX, o.parts.length); if (n) { for (let i = 0; i < n; i++) { const p = o.parts[i], j = i * 8; pd[j] = p.x - HALF; pd[j + 1] = p.h * HY; pd[j + 2] = p.y - HALF; pd[j + 3] = p.r; pd[j + 4] = p.c[0]; pd[j + 5] = p.c[1]; pd[j + 6] = p.c[2]; pd[j + 7] = Math.min(0.999, Math.max(0, p.a)) + (p.add ? 1 : 0) } gl.bindVertexArray(dots); gl.bindBuffer(gl.ARRAY_BUFFER, dots.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pd, 0, n * 8); use('dots'); gl.uniformMatrix4fv(U.VP, false, VP); f1('px', Hh * F3.fv); gl.drawArrays(gl.POINTS, 0, n) }
    gl.depthMask(true); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fS); gl.blitFramebuffer(0, 0, W, Hh, 0, 0, W, Hh, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); gl.bindVertexArray(none)
    gl.viewport(0, 0, W >> 2 || 1, Hh >> 2 || 1); use('blur'); gl.bindFramebuffer(gl.FRAMEBUFFER, fU[0]); T2(0, 'T', tS); gl.uniform2f(U.d, 1.6 / (W >> 1), 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, fU[1]); T2(0, 'T', tU[0]); gl.uniform2f(U.d, 0, 1.6 / (Hh >> 1)); gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, Hh); use('post'); T2(0, 'T', tS); T2(1, 'U', tU[1]); f1('fore', o.fore || 0); f1('fc', 1 - cam.cy); f1('t', o.t); f1('flash', o.flash || 0); gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  return { cam, load, draw, project, pick, topAt, landAt, vA, vB, hex, PAL, quality(q) { qual = q }, get qual() { return qual }, gl }
}
export { FOES }
