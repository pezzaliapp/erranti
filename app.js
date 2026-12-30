// Erranti: motore 3D e interfaccia. Nessuna libreria esterna.
{
const $ = i => document.getElementById(i), G = Math.PI / 180, calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const N = (x, d = 0) => x.toLocaleString('it-IT', { maximumFractionDigits: d, useGrouping: 'always' });

/* ---------- vettori ---------- */
const sum = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a), nor = a => mul(a, 1 / (len(a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

/* ---------- catalogo ---------- */
const tutti = new Map();
const registra = s => {
  s.stella = s.corpi[0];
  for (const c of s.corpi) { c.sis = s; c.rgb = rgb(c.col); c.padre = c.di ? s.corpi.find(x => x.id === c.di) : c === s.stella ? null : s.stella; tutti.set(c.id, c); }
};
SISTEMI.forEach(registra);
const luneDi = c => c.sis.corpi.filter(x => x.di === c.id);

/* ---------- astronomia (piano dell'eclittica, km) ---------- */
const EPS = 23.4392911 * G;
const eclittica = (ra, de) => { const x = Math.cos(de) * Math.cos(ra), y = Math.cos(de) * Math.sin(ra), z = Math.sin(de); return [x, y * Math.cos(EPS) + z * Math.sin(EPS), z * Math.cos(EPS) - y * Math.sin(EPS)]; };
const asse = c => c.asse ||= (() => { const n = eclittica(c.polo[0] * G, c.polo[1] * G), q = eclittica((c.polo[0] + 90) * G, 0); return { n, q, p: cross(n, q) }; })();
function elementi(c, jd) {
  if (c.el) { const [a, e, i, L, w, O, dL, dw, dO] = c.el, T = (jd - 2451545) / 36525; return { a, e, i: i * G, M: (L + dL * T - w - dw * T) * G, w: (w + dw * T - O - dO * T) * G, O: (O + dO * T) * G }; }
  if (c.kep) { const [a, e, i, O, w, tp] = c.kep; return { a, e, i: i * G, O: O * G, w: w * G, M: .9856076686 / a ** 1.5 * (jd - tp) * G }; }
  const [a, P, f, e, w] = c.eq; return { a, e, i: 0, O: 0, w: w * G, M: ((P ? (jd - 2451545) / P * 360 : 0) + f) * G };
}
function anomalia(o) { const M = o.M % (2 * Math.PI); let E = M + o.e * Math.sin(M); for (let k = 0; k < 8; k++) E -= (E - o.e * Math.sin(E) - M) / (1 - o.e * Math.cos(E)); return E; }
function sullOrbita(o, E) {
  const x = o.a * UA * (Math.cos(E) - o.e), y = o.a * UA * Math.sqrt(1 - o.e ** 2) * Math.sin(E);
  const cw = Math.cos(o.w), sw = Math.sin(o.w), cO = Math.cos(o.O), sO = Math.sin(o.O), ci = Math.cos(o.i), si = Math.sin(o.i);
  return [x * (cw * cO - sw * sO * ci) - y * (sw * cO + cw * sO * ci), x * (cw * sO + sw * cO * ci) - y * (sw * sO - cw * cO * ci), x * sw * si + y * cw * si];
}
const gradiLuna = d => ({ L: 218.316 + 13.176396 * d, M: 134.963 + 13.064993 * d, F: 93.272 + 13.22935 * d, D: 297.85 + 12.190749 * d, S: 357.529 + .98560028 * d });
function lunaRel(c, jd, extra = 0) { // posizione rispetto al pianeta; extra = angolo aggiunto lungo l'orbita
  const d = jd - 2451545;
  if (c.luna) { // termini principali della teoria lunare: errore di pochi decimi di grado
    const g = gradiLuna(d), M = (g.M + extra) * G, F = (g.F + extra) * G, D = (g.D + extra) * G, S = g.S * G, { sin, cos } = Math;
    const l = (g.L + extra + 6.289 * sin(M) + 1.274 * sin(2 * D - M) + .658 * sin(2 * D) + .214 * sin(2 * M) - .185 * sin(S) - .114 * sin(2 * F) + .059 * sin(2 * D - 2 * M) + .057 * sin(2 * D - S - M) + .053 * sin(2 * D + M) + .046 * sin(2 * D - S)) * G;
    const b = (5.128 * sin(F) + .281 * sin(M + F) + .278 * sin(M - F) + .173 * sin(2 * D - F) + .055 * sin(2 * D - M + F) + .046 * sin(2 * D - M - F)) * G, r = 385001 - 20905 * cos(M) - 3699 * cos(2 * D - M) - 2956 * cos(2 * D) - 570 * cos(2 * M);
    return [r * cos(b) * cos(l), r * cos(b) * sin(l), r * sin(b)]; }
  const { q, n, p } = asse(c.padre), t = (c.W[0] + c.W[1] * d + 180 + extra) * G, i = (c.inc || 0) * G;
  const p2 = sum(mul(p, Math.cos(i)), n, Math.sin(i));
  return sum(mul(q, c.a * Math.cos(t)), p2, c.a * Math.sin(t));
}
function posizione(c, jd) {
  if (!c.padre) return [0, 0, 0];
  if (c.di) return sum(posizione(c.padre, jd), lunaRel(c, jd));
  const o = elementi(c, jd); return sullOrbita(o, anomalia(o));
}
function orientamento(c, jd, pos, pp) { // colonne X (meridiano zero), Y, Z (nord)
  if (c.luna) { // leggi di Cassini: rotazione uniforme e asse inclinato di 1,54°, da cui la librazione
    const { L, F } = gradiLuna(jd - 2451545), a = (L - F + 90) * G, i = 1.543 * G, z = [Math.sin(i) * Math.cos(a), Math.sin(i) * Math.sin(a), Math.cos(i)], l = (L + 180) * G, x = [Math.cos(l), Math.sin(l), 0], X = nor(sum(x, z, -dot(x, z)));
    return [X, cross(z, X), z];
  }
  if (c.di || c.sincrono) {
    const X = nor(sum(pp, pos, -1)); let z = c.di && !c.luna ? asse(c.padre).n : [0, 0, 1];
    z = nor(sum(z, X, -dot(z, X))); return [X, cross(z, X), z];
  }
  const { n, q, p } = asse(c), w = ((c.W[0] + c.W[1] * (jd - 2451545)) % 360) * G, X = sum(mul(q, Math.cos(w)), p, Math.sin(w));
  return [X, cross(n, X), n];
}

/* ---------- WebGL ---------- */
const tela = $('cielo'), gl = tela.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) $('errore').hidden = false;
const RUMORE = `
uint hs(uvec3 v){v=v*uvec3(1664525u,22695477u,1103515245u)+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;return v.x^(v.x>>15u);}
float h1(vec3 i){return float(hs(uvec3(ivec3(i)+20000)))/4294967295.;}
vec3 h3(vec3 i){return vec3(h1(i),h1(i+71.),h1(i+157.));}
float no(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z)*2.-1.;}
float fb(vec3 p,int o){float a=.5,s=0.;for(int i=0;i<o;i++){s+=a*no(p);p=p.yzx*2.03+17.3;a*=.5;}return s;}
float cr(vec3 p,int o){float a=.5,s=0.;for(int i=0;i<o;i++){s+=a*(1.-abs(no(p))*2.);p=p.yzx*2.07+11.7;a*=.5;}return s;}`;
const V_QUAD = `#version 300 es
in vec2 a;uniform vec4 Q;out vec2 v;void main(){v=mix(Q.xy,Q.zw,a);gl_Position=vec4(v,0,1);}`;
const F_CUOCI = `#version 300 es
precision highp float;precision highp int;in vec2 v;out vec4 o;
uniform int K,NM;uniform vec3 C[4];uniform float S,CR,SE,W,CAP;uniform vec4 M[16];uniform vec3 MC[16];uniform sampler2D T;
${RUMORE}
vec3 rampa(float t){t=clamp(t,0.,1.)*3.;return t<1.?mix(C[0],C[1],t):t<2.?mix(C[1],C[2],t-1.):mix(C[2],C[3],t-2.);}
vec2 crateri(vec3 p){vec2 r=vec2(0);float f=3.5,a=1.;for(int k=0;k<5;k++){vec3 q=p*f,b=floor(q);
for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=b+vec3(x,y,z),h=h3(g+float(k)*31.+SE);vec3 c=g+h;if(abs(length(c)-f)>.5||fract(h.x*17.)>.62)continue;
float s=mix(.16,.46,h.y*h.y),d=length(q-normalize(c)*f)/s;if(d<1.7){float e=d<1.?mix(-1.,.55,smoothstep(.25,1.,d)):.55*exp(-(d-1.)*5.);r.x+=e*s*a;r.y+=(exp(-(d-1.)*(d-1.)*22.)*.55-.35*smoothstep(1.,.3,d))*h.z*a;}}
f*=2.1;a*=.55;}return r;}
void main(){float lo=v.x*3.14159265,la=v.y*1.57079633;vec3 p=vec3(cos(la)*cos(lo),cos(la)*sin(lo),sin(la)),s=vec3(SE*7.1,SE*3.3,SE*5.7),c;float h=0.;
if(K==0){float n=fb(p*S+s+fb(p*S*1.7-s,4)*.8,8);h=n*.9+fb(p*S*7.+s,6)*.25;vec2 k=CR>0.?crateri(p)*min(CR,1.8):vec2(0);
c=rampa(.5+n*.95+fb(p*14.+s,4)*.28);h+=k.x*1.5;c*=1.+k.y*.42;}
else if(K==1||K==5){vec3 q=p;for(int i=0;i<NM;i++){vec3 m=vec3(cos(M[i].y)*cos(M[i].x),cos(M[i].y)*sin(M[i].x),sin(M[i].y));float d=distance(q,m)/M[i].z;float t=2.6*exp(-d*d*.7);q=mix(m*dot(m,q),q,1.)*1.;q=q*cos(t)+cross(m,q)*sin(t)+m*dot(m,q)*(1.-cos(t));}
float w=W*(fb(vec3(q.xy*4.,q.z*11.)+s,6)*.075+fb(vec3(q.xy*11.,q.z*30.)-s,5)*.03);float l=q.z+w;
float b=no(vec3(s.x,3.7,l*S))*.62+no(vec3(s.y,9.1,l*S*2.7))*.36+no(vec3(1.3,s.z,l*S*7.))*.16;
b+=W*(cr(vec3(q.xy*7.,q.z*26.)+w*20.,5)-.2)*.16;if(K==5)b=b*.55+fb(vec3(q.xy*2.,q.z*4.)*(1.+W)+s+w*8.,6)*W;
c=rampa(.52+b*.78);c=mix(c,mix(C[0],vec3(dot(c,vec3(.33))),.4),smoothstep(.75,1.,abs(p.z))*(K==1?.55:.12));}
else if(K==2||K==7){vec3 z=vec3(fb(p*9.,5),fb(p*9.+40.,5),0)*.02;float m=K==2?texture(T,vec2(v.x*.5+.5,v.y*.5+.5)+z.xy*vec2(.7,1.)).r+fb(p*26.,4)*.24:.5+(fb(p*S+s+fb(p*2.+s,3),8)-.06)*2.2;
float t=smoothstep(.47,.53,m),mo=max(0.,cr(p*5.+s,7)),l=abs(la)/1.5708+fb(p*5.,4)*.12;
float ar=K==2?smoothstep(.13,.03,abs(l-.27))*smoothstep(-.12,.2,fb(p*2.2+3.,3)+(lo>-.4&&lo<1.05&&la>0.?.5:lo>1.95&&lo<2.7&&la<0.?.45:-.12)):smoothstep(-.1,.3,fb(p*3.-s,4));
vec3 g=mix(C[1],C[1]*.55+vec3(.0,.03,.0),smoothstep(.25,.05,l));g=mix(g,vec3(.42,.42,.3),smoothstep(.55,.72,l));g=mix(g,C[2],ar);g*=.78+mo*.5+fb(p*30.,3)*.3;
vec3 mare=mix(C[0],C[0]*1.5+vec3(0,.07,.07),smoothstep(.25,.5,m));c=mix(mare,g,t);float ne=smoothstep(.76,.83,l+t*.07);c=mix(c,C[3],ne);h=t*(.03+mo*.35);
float nu=smoothstep(.08,.55,fb(p*2.6+s+fb(p*vec3(3,3,6)+9.,5)*1.3,8)+.2*cos(la*6.)*.6);c=mix(c,vec3(.97),nu*.88);if(t<.5)h=(nu>.25||ne>.5)?.02:0.;}
else if(K==3){float g=fb(p*S*3.,5),r=cr(p*S+fb(p*4.,4),6);c=rampa(.62+r*.35+g*.5);float d=smoothstep(.36,.46,fb(p*9.+s+4.,4))*smoothstep(.55,.25,abs(p.z));c=mix(c,C[0]*.45,d);}
else if(K==4){float n=fb(p*S*1.4+s,7);c=mix(C[1],C[3],smoothstep(-.35,.4,n));c=mix(c,C[2],.35);h=n*.3;float f=1.6;for(int i=0;i<6;i++){vec3 q=p*f*S+float(i)*13.7+s+fb(p*2.6+float(i),4)*.6;float a=abs(no(q));float L=smoothstep(.035,.0,a)*(.85-float(i)*.09);c=mix(c,C[0],L*.75);h+=smoothstep(.08,.0,a)*.12;f*=1.45;}
if(CR>0.){vec2 k=crateri(p)*CR;h+=k.x;c*=1.+k.y*.4;}}
else{float n=fb(p*S+s,7),k=0.,f=1.;for(int i=0;i<4;i++){k=max(k,smoothstep(.09,.0,abs(no(p*S*f*1.7+fb(p*5.*f,4)*.5+float(i)*9.)))*(1.-float(i)*.17));f*=1.9;}k=max(k*smoothstep(-.35,.2,n),smoothstep(.27,.4,n));c=mix(mix(C[0],C[2],.5+n),C[3],k);c=mix(c,vec3(1.,.86,.45),smoothstep(.75,1.,k)*.6);h=k;}
if(K!=1||NM>0)for(int i=0;i<NM;i++){vec3 m=vec3(cos(M[i].y)*cos(M[i].x),cos(M[i].y)*sin(M[i].x),sin(M[i].y));vec3 q=p;if(K==1||K==5)q.z=m.z+(p.z-m.z)*1.7;float r=M[i].z,d=distance(q,m)/r+(K==1||K==5?fb(p*20.,4)*.15:fb(p*(2.4/r)+float(i)*5.,5)*.75);
float e=smoothstep(1.12,K==1||K==5?.8:.72,d)*M[i].w;if(K==1)c=mix(c,C[2]*1.03,smoothstep(1.6,1.1,d)*.75);c=mix(c,MC[i]*(.92+fb(p*22.,4)*.4),e);if(K==0)h-=e*.12;}
if(CAP>0.){float l=abs(p.z)+fb(p*9.+s,5)*.03;c=mix(c,vec3(.95,.95,.97),smoothstep(p.z>0.?.975:.988,.996,l)*CAP);}
o=vec4(clamp(c,0.,1.),h);}`;
const F_CORPO = `#version 300 es
precision highp float;precision highp int;in vec2 v;out vec4 o;
uniform mat3 B;uniform vec3 C,L,AC,GC;uniform vec2 F,OF,TX;uniform float PX,SC,RL,AT,AI,LU,DE,NU,GI,WE;uniform vec4 VA,VB;uniform sampler2D V,V2;uniform int AN,ST,MA,BR,FO,AR;uniform sampler2D T,U;
${RUMORE}
vec3 li(vec3 c){return pow(max(c,0.),vec3(2.2));}
vec4 anello(float r){float d=0.;vec3 c=vec3(.86,.77,.62);if(AN==1){if(r<1.236||r>2.33)return vec4(0);float g=.5+.5*no(vec3(r*60.,1.,4.)),f=.5+.5*no(vec3(r*230.,7.,2.));
if(r<1.526){d=.1+.16*smoothstep(1.24,1.52,r)+.1*g;c*=.62;}else if(r<1.95){d=.72+.2*g+.1*f;c*=.86+.2*g*f;}else if(r<2.03){d=.07+.05*g;c*=.6;}else if(r<2.27){d=.55+.12*g+.05*f;c*=.8;if(abs(r-2.2165)<.0035)d=.03;}else d=.12*smoothstep(.006,.0,abs(r-2.327));}
else if(AN==2){c=vec3(.55,.56,.58);d=.75*smoothstep(.006,.002,abs(r-2.001));for(int i=0;i<5;i++){float q=i==0?1.75:i==1?1.786:i==2?1.846:i==3?1.863:1.89;d+=.28*smoothstep(.004,.001,abs(r-q));}}
else{c=vec3(.5,.52,.6);d=.22*smoothstep(.007,.001,abs(r-2.54))+.16*smoothstep(.006,.001,abs(r-2.148));}return vec4(li(c),clamp(d,0.,1.));}
vec4 tess(sampler2D S,vec4 A,vec2 g){vec2 q=vec2(g.x+180.,90.-g.y)/A.w-A.xy;q.x=mod(q.x,360./A.w);if(q.x>=A.z||q.y<0.||q.y>=A.z)return vec4(0);vec4 t=textureLod(S,fract((q+A.xy)/A.z),0.);return vec4(t.rgb/max(t.a,.004),t.a);}
vec4 vero(float r,float luce,float g){float x=(r*60268.-72000.)/69000.;if(x<.03||x>.991)return vec4(0);vec2 q=vec2(g*.873,0);vec3 c=li(textureGrad(U,vec2(x,luce>0.?.833:.5),q,vec2(0)).rgb)*(luce>0.?1.5:.6);return vec4(c,textureGrad(U,vec2(x,.167),q,vec2(0)).r);}
void main(){vec2 s=(v-OF)/F;vec3 d=normalize(B*vec3(s,1.));float b=dot(C,d);float rr=abs(d.z)>1e-6?length((d*(C.z/d.z)-C).xy):0.,gr=min(fwidth(rr),.3);vec3 pe=C-b*d;float q=length(pe),px=PX*max(b,.01);
vec3 Ls=normalize(vec3(L.xy,L.z*SC));vec4 fin=vec4(0);
if(ST==1){float a=b>0.?clamp((1.-q)/px+.5,0.,1.):0.;if(a>0.){vec3 p=-pe-sqrt(max(0.,1.-q*q))*d;vec2 u=vec2(atan(p.y,p.x)*.15915494,asin(clamp(p.z,-1.,1.))*.31830989+.5);vec2 w=vec2(fract(u.x),fract(u.x+.5)-.5);float x=fwidth(w.x)<fwidth(w.y)+1e-5?w.x:w.y;vec3 c=li(textureGrad(T,vec2(x+.5,u.y),vec2(min(fwidth(w.x),fwidth(w.y)),0),vec2(0,fwidth(u.y))).rgb);float m=sqrt(max(0.,1.-q*q));c*=.5+.95*m;fin=vec4(c*1.15,1.)*a;}
float e=b>0.?max(q-1.,0.):9.;float an=fb(vec3(normalize(pe+1e-5)*3.),3);fin.rgb+=li(AC)*(.55*exp(-e*7.)+.16*exp(-e*(2.2-an)))*(1.-fin.a)*smoothstep(2.6,1.2,q);o=vec4(pow(fin.rgb,vec3(.4545)),fin.a);return;}
float co=b>0.?clamp((1.-q)/px+.5,0.,1.):0.,tS=b-sqrt(max(0.,1.-q*q));
vec4 ar=vec4(0);float tA=-1.;if(AN>0&&abs(d.z)>1e-6){tA=C.z/d.z;if(tA>0.){vec3 pt=d*tA-C;float lt=sign(L.z)*sign(-d.z);ar=AR==1?vero(length(pt.xy),lt,gr):anello(length(pt.xy));if(ar.a>0.){float w=dot(pt,Ls),k=length(pt-w*Ls);float om=w<0.?smoothstep(.985,1.015,k):1.;if(AR==1)ar.rgb*=om*(.62+.5*sqrt(abs(L.z)))+.004;else ar.rgb*=om*(lt>0.?1.:.38)*(.55+.6*sqrt(abs(L.z)))*1.25+.004;}}}
vec3 cs=vec3(0);if(co>0.){vec3 p=-pe-sqrt(max(0.,1.-q*q))*d;float cl=sqrt(max(1e-4,1.-p.z*p.z));vec2 u=vec2(atan(p.y,p.x)*.15915494,asin(clamp(p.z,-1.,1.))*.31830989+.5);
vec2 w=vec2(fract(u.x),fract(u.x+.5)-.5);float fx=min(fwidth(w.x),fwidth(w.y)),fy=fwidth(u.y);vec2 uv=vec2(u.x+.5,u.y),gx=vec2(fx,0)*.8,gy=vec2(0,fy)*.8;vec4 t=textureGrad(T,uv,gx,gy);vec3 c=li(t.rgb);
vec3 ea=vec3(-p.y,p.x,0)/cl,nn=cross(p,ea),n=p;if(RL>0.){vec2 e=max(TX,vec2(fx,fy)*.7);float hx=textureGrad(T,uv+vec2(e.x,0),gx,gy).a-textureGrad(T,uv-vec2(e.x,0),gx,gy).a,hy=textureGrad(T,uv+vec2(0,e.y),gx,gy).a-textureGrad(T,uv-vec2(0,e.y),gx,gy).a;
n=normalize(p-RL*(ea*hx/(e.x*12.566*cl)+nn*hy/(e.y*6.283)));float vi=smoothstep(.0035,.0008,px);if(vi>0.)c*=1.+vi*.5*fb(p*260.,4);}
vec3 z=vec3(0);if(FO>1)z=textureGrad(U,uv,gx,gy).rgb;if(FO==2){n=normalize(p-(ea*(z.r-.5)+nn*(z.g-.5))*2.1);}
if(FO==3&&DE>0.){vec2 g=vec2(u.x*360.,u.y*180.-90.);vec4 f=tess(V2,VB,g);c=mix(c,li(pow(f.rgb,vec3(.86))),f.a*DE);f=tess(V,VA,g);
float w=1.,mx=max(f.r,max(f.g,f.b));if(WE>0.)w=smoothstep(.03,.09,mx)*(1.-smoothstep(1.35,2.,f.b/max(max(f.r,f.g*.8),.02))*smoothstep(.5,.3,mx));c=mix(c,li(WE>0.?f.rgb*.94:pow(f.rgb,vec3(.86))),f.a*w*DE);}
if(FO==3){z.r*=NU;z.g*=1.-GI;vec2 of=vec2(dot(L,ea)/cl,dot(L,nn))*.0011;float om=textureGrad(U,uv+of,gx,gy).r*NU;c=mix(c*(1.-.5*om),vec3(.93,.95,.97),z.r);}
n=normalize(vec3(n.xy,n.z*SC));vec3 N0=normalize(vec3(p.xy,p.z*SC));float g=dot(N0,L),nl=dot(n,L);float dif=AT>0.?smoothstep(-.12-AT,1.,mix(g,nl,.7))*1.05:max(0.,nl)*smoothstep(-.06,.06,g);dif=mix(dif,max(dif,.8),GI);
if(AN==1&&Ls.z*p.z<0.){float s2=-p.z/Ls.z;float ro=length((p+Ls*s2).xy);dif*=1.-(AR==1?.9*vero(ro,1.,.004).a:.82*anello(ro).a);}
vec3 vd=normalize(vec3(d.xy,d.z/SC));float mu=max(0.,-dot(N0,vd));vec3 lu=mix(vec3(1),LU>0.?GC:vec3(1),.35);cs=c*lu*(dif*1.45+.006);
if(MA==1&&(FO==3||t.a<.015)){float k=FO==3?z.b*(1.-z.r)*(1.-.8*DE):1.,rf=max(0.,dot(reflect(vd,N0),L));cs+=vec3(1.,.9,.72)*(pow(rf,90.)*.5+pow(rf,14.)*.07)*k;}
if(FO==3)cs+=vec3(1.,.72,.38)*z.g*z.g*(1.-.8*z.r)*smoothstep(.06,-.14,g)*.9;
if(BR==1)cs+=c*smoothstep(.15,.9,t.a)*1.6;
if(AI>0.){float f=pow(1.-mu,3.2);cs=mix(cs,li(AC)*1.1*smoothstep(-.2,.6,g),f*AI*.8);}
cs=1.-exp(-cs*1.35);}
if(ar.a>0.&&(tA>tS||co<=0.))fin=vec4(AR==1?ar.rgb:ar.rgb*ar.a,ar.a);
if(AI>0.&&b>0.&&q>1.-px){float e=(q-1.)/AT;vec3 u=normalize(-pe);float g=smoothstep(-.35,.5,dot(u,Ls)-.0*b);float a=exp(-max(e,0.)*1.4)*g*AI*.85*(1.-co);fin.rgb=fin.rgb*(1.-a*.5)+li(AC)*a;fin.a=max(fin.a,a*.6);}
fin=mix(fin,vec4(cs,1.),co);if(ar.a>0.&&tA<=tS&&co>0.)fin=mix(fin,vec4(mix(fin.rgb,ar.rgb,ar.a),1.),co);
o=vec4(pow(fin.rgb,vec3(.4545)),fin.a);}`;
const V_PUNTI = `#version 300 es
in vec3 p;in vec4 c;in float s;uniform mat3 B;uniform vec2 F,OF;out vec4 k;void main(){vec3 q=p*B;gl_Position=vec4(q.xy*F+OF*q.z,0,q.z);gl_PointSize=s;k=c;}`;
const F_PUNTI = `#version 300 es
precision highp float;in vec4 k;uniform int M;out vec4 o;void main(){float a=1.;if(M>0){float r=length(gl_PointCoord-.5)*2.;a=M==1?smoothstep(1.,.35,r):max(0.,exp(-r*r*9.)*.7+.12*exp(-r*4.)-.004)*smoothstep(1.,.7,r);}o=vec4(k.rgb*k.a*a,M==2?0.:k.a*a);}`;

let cuoci, corpoP, punti, quad, vaoQ, vaoP, bufP, terra, mezzo;
const stelle = [];
function programma(v, f) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
  ['a', 'p', 'c', 's'].forEach((n, i) => gl.bindAttribLocation(p, n === 'a' ? 0 : i - 1, n));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = gl.getUniformLocation(p, a); }
  return { p, u };
}
function prepara() {
  mezzo = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
  cuoci = programma(V_QUAD, F_CUOCI); corpoP = programma(V_QUAD, F_CORPO); punti = programma(V_PUNTI, F_PUNTI);
  vaoQ = gl.createVertexArray(); gl.bindVertexArray(vaoQ); quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  vaoP = gl.createVertexArray(); gl.bindVertexArray(vaoP); bufP = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufP);
  [[0, 3, 0], [1, 4, 12], [2, 1, 28]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o); });
  // maschera delle terre
  const k = document.createElement('canvas'); k.width = 1024; k.height = 512; const x = k.getContext('2d'); x.fillRect(0, 0, 1024, 512);
  const giro = (P, col) => { x.fillStyle = col; for (const g of P) { x.beginPath(); for (let i = 0; i < g.length; i += 2) x.lineTo((g[i] + 180) / 360 * 1024, (g[i + 1] + 90) / 180 * 512); x.fill(); } };
  giro(TERRE, '#fff'); giro(LAGHI, '#000');
  const y = document.createElement('canvas'); y.width = 512; y.height = 256; y.getContext('2d').drawImage(k, 0, 0, 512, 256);
  terra = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, terra); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, y);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  // cielo illustrativo, più fitto lungo il piano galattico
  stelle.length = 0; let z = 7; const r = () => (z = (z * 16807) % 2147483647) / 2147483647, gn = eclittica(192.86 * G, 27.13 * G), g1 = nor(cross(gn, [0, 0, 1])), g2 = cross(gn, g1);
  for (let i = 0; i < 5200; i++) {
    const via = i > 1900, t = r() * 2 * Math.PI, h = via ? (r() + r() + r() - 1.5) * .28 : r() * 2 - 1, c = Math.sqrt(1 - h * h), d = sum(sum(mul(g1, c * Math.cos(t)), g2, c * Math.sin(t)), gn, h);
    const m = via ? .16 + .4 * r() ** 3 : .3 + .7 * r() ** 5, cal = r();
    stelle.push(...d, ...(cal < .3 ? [1, .86, .72] : cal < .7 ? [1, .97, .93] : [.8, .88, 1]), m, via ? 1.7 : 1.6 + 2.4 * m);
  }
}
function superficie(c, largo) { // disegna una volta sola la mappa del mondo nella scheda grafica
  const s = c.sup, t = gl.createTexture(), H = largo / 2, u = cuoci.u; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texStorage2D(gl.TEXTURE_2D, Math.log2(largo) + 1, mezzo ? gl.RGBA16F : gl.RGBA8, largo, H);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  gl.viewport(0, 0, largo, H); gl.disable(gl.BLEND); gl.useProgram(cuoci.p); gl.bindTexture(gl.TEXTURE_2D, terra);
  const m = s.m || []; gl.uniform4f(u.Q, -1, -1, 1, 1); gl.uniform1i(u.K, s.k); gl.uniform1i(u.NM, m.length); gl.uniform3fv(u.C, s.c.flatMap(rgb));
  gl.uniform1f(u.S, s.s); gl.uniform1f(u.CR, s.cr || 0); gl.uniform1f(u.W, s.w || 0); gl.uniform1f(u.CAP, s.cap || 0); gl.uniform1f(u.SE, c.seme || c.id.length + c.id.charCodeAt(0) % 13);
  if (m.length) { gl.uniform4fv(u.M, m.flatMap(q => [q[0] * G, q[1] * G, q[2] * G, q[3]])); gl.uniform3fv(u.MC, m.flatMap(q => rgb(q[4]))); }
  gl.bindVertexArray(vaoQ); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb);
  gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); if (c.tex) gl.deleteTexture(c.tex); c.tex = t; c.texW = largo;
}

/* ---------- Terra da vicino: riquadri NASA GIBS, caricati solo dove si guarda ---------- */
const GIBS = 'https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/', LATO = 512, passoDi = z => 288 / 2 ** z;
const STRATI = { blu: 'BlueMarble_NextGeneration/default/500m', sat: 'Landsat_WELD_CorrectedReflectance_TrueColor_Global_Annual/default/2000-12-01/31.25m' }; // 500 m fino al livello 7, circa 30 m fino all'11
const vicina = { A: null, B: null, imm: new Map(), errori: new Map(), corso: new Set(), coda: [], prossima: 0, attiva: 0 };
let suolo = null; // punto della Terra sotto chi guarda, in gradi: da vicino la vista ruota con lei
const foglio = document.createElement('canvas'); foglio.width = foglio.height = LATO; const penna = foglio.getContext('2d');
function atlante(n) {
  const t = gl.createTexture(), fb = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, n * LATO, n * LATO);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { t, fb, n, W: [0, 0], z: -1, strato: '', posti: Array(n * n).fill('') };
}
function sposta(A, strato, z, lon, lat) { // centra la finestra e svuota i posti che cambiano riquadro
  const n = A.n, p = passoDi(z), W0 = [Math.round((lon + 180) / p - n / 2), Math.max(0, Math.min(Math.max(0, 180 / p - n), Math.round((90 - lat) / p - n / 2)))];
  if (A.z === z && A.strato === strato && A.W[0] === W0[0] && A.W[1] === W0[1]) return;
  A.z = z; A.strato = strato; A.W = W0; A.nl = Math.round(360 / p); gl.bindFramebuffer(gl.FRAMEBUFFER, A.fb); gl.enable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const c = W0[0] + i, q = W0[1] + j, k = ((q % n + n) % n) * n + (c % n + n) % n, id = `${strato}/${z}/${q}/${(c % A.nl + A.nl) % A.nl}`;
    if (A.posti[k] && A.posti[k].split('|')[0] !== id) { A.posti[k] = ''; gl.scissor(k % n * LATO, Math.floor(k / n) * LATO, LATO, LATO); gl.clear(gl.COLOR_BUFFER_BIT); }
  }
  gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}
function posa(A, q, c, budget) { // mette un riquadro nell'atlante; se manca, ingrandisce per ora quello più largo già scaricato
  const i = ((c - A.W[0]) % A.nl + A.nl) % A.nl, j = q - A.W[1], n = A.n; if (i >= n || j < 0 || j >= n) return 0;
  const k = q % n * n + ((A.W[0] + i) % n + n) % n, id = `${A.strato}/${A.z}/${q}/${c}`; if (A.posti[k] === id + '|1') return 0;
  let img = vicina.imm.get(id), pronta = !!img; if (!img && !vicina.corso.has(id) && !vicina.coda.includes(id) && !(vicina.errori.get(id) > Date.now())) vicina.coda.push(id);
  if (!budget || (!pronta && A.posti[k])) return 0; let su = 0; while (!img && ++su < 6 && A.z - su >= 2) img = vicina.imm.get(`${A.strato}/${A.z - su}/${q >> su}/${c >> su}`); if (!img) return 0;
  const f = 2 ** su, l = LATO / f; if (su) penna.drawImage(img, (c % f) * l, (q % f) * l, l, l, 0, 0, LATO, LATO); else { vicina.imm.delete(id); vicina.imm.set(id, img); }
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.t); gl.texSubImage2D(gl.TEXTURE_2D, 0, k % n * LATO, Math.floor(k / n) * LATO, gl.RGBA, gl.UNSIGNED_BYTE, su ? foglio : img); A.posti[k] = id + '|' + (su ? 0 : 1); return 1;
}
function scarica() {
  while (vicina.coda.length && vicina.corso.size < 8) {
    const id = vicina.coda.shift(), i = id.indexOf('/'), img = new Image(); vicina.corso.add(id); img.crossOrigin = 'anonymous'; img.src = GIBS + STRATI[id.slice(0, i)] + id.slice(i) + '.jpeg';
    img.decode().then(() => { vicina.imm.set(id, img); while (vicina.imm.size > 160) vicina.imm.delete(vicina.imm.keys().next().value); }, () => vicina.errori.set(id, Date.now() + 60000)).finally(() => { vicina.corso.delete(id); scarica(); });
  }
}
// r = Terra vista dall'occhio; loc porta nel suo sistema (sfera di raggio 1). Restituisce quanto dettaglio mostrare
function dettaglio(c, r, loc, sc, { av, de, su, F, m, k }, D) {
  const alta = D - c.R, forza = 1 - Math.min(1, Math.max(0, (alta - 11000) / 6000)); if (forza <= 0) { vicina.coda.length = 0; return 0; }
  if (!vicina.A) { const n = Math.min(screen.width, screen.height) < 700 ? 6 : 8; vicina.A = atlante(n); vicina.B = atlante(n); }
  const C = mul(loc(r, sc), 1 / c.R), a = loc(av, sc), d1 = loc(de, sc), d2 = loc(su, sc), kmPx = Math.max(1, alta) * 2 / (k * m * dpr), z = Math.max(2, Math.min(11, Math.floor(Math.log2(.5625 / (kmPx / 111.2)) + .35))), sat = z > 7;
  const giu = nor(mul(C, -1)), lon = Math.atan2(giu[1], giu[0]) / G, lat = Math.asin(giu[2]) / G, { A, B } = vicina, zB = sat ? 7 : Math.max(2, z - 2);
  sposta(A, sat ? 'sat' : 'blu', z, lon, lat); sposta(B, 'blu', zB, lon, lat);
  const ora = performance.now(); if (ora > vicina.prossima) { // elenco dei riquadri in vista, dal centro ai bordi
    vicina.prossima = ora + 150; const punti = [], dx = W > 820 ? 2 - 744 / W : 2;
    for (let j = 0; j <= 14; j++) for (let i = 0; i <= 18; i++) {
      const x = (-1 + dx * i / 18 - spost[0]) / F[0], y = (-1 + j / 7 - spost[1]) / F[1], d = nor(sum(sum(a, d1, x), d2, y)), b = dot(C, d), q = dot(C, C) - b * b; if (q >= 1 || b < 0) continue;
      const p = sum(mul(d, b - Math.sqrt(1 - q)), C, -1); punti.push([x * x * F[0] ** 2 + y * y * F[1] ** 2, Math.atan2(p[1], p[0]) / G, Math.asin(Math.max(-1, Math.min(1, p[2]))) / G]);
    }
    punti.sort((p, q) => p[0] - q[0]); const elenco = (A) => { const s = new Set(), p = passoDi(A.z); for (const [, o, l] of punti) s.add(Math.min(Math.ceil(180 / p) - 1, Math.floor((90 - l) / p)) + '/' + Math.min(A.nl - 1, Math.floor((o + 180) / p))); return [...s].map(x => x.split('/').map(Number)); };
    vicina.vista = [[B, elenco(B)], [A, elenco(A)]]; vicina.coda.length = 0;
  }
  let budget = 4; for (const [X, L] of vicina.vista) for (const [q, c] of L) budget -= posa(X, q, c, budget); scarica(); vicina.z = z; return forza;
}
const versoSuolo = s => { const c = tutti.get('terra'), [X, Y, n] = orientamento(c, jd), l = s.lat * G, o = s.lon * G, v = nor(sum(sum(mul(X, Math.cos(l) * Math.cos(o)), Y, Math.cos(l) * Math.sin(o)), n, Math.sin(l) * (1 - c.sch))); return { y: Math.atan2(v[1], v[0]), p: Math.asin(v[2]) }; };
const daCamera = () => { const c = tutti.get('terra'), [X, Y, n] = orientamento(c, jd), f = [Math.cos(cam.p) * Math.cos(cam.y), Math.cos(cam.p) * Math.sin(cam.y), Math.sin(cam.p)], v = nor([dot(f, X), dot(f, Y), dot(f, n) / (1 - c.sch)]); return { lon: Math.atan2(v[1], v[0]) / G, lat: Math.asin(v[2]) / G }; };

/* ---------- mappe reali ---------- */
let striscia = null; // anelli di Saturno: lato illuminato, lato in ombra, opacità
const cariche = []; // le più recenti in fondo: se ne tengono poche per non riempire la memoria
function immagine(nome) { return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'mappe/' + nome + '.jpg'; }); }
function carta(img) {
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img); } finally { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); }
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t;
}
const libera = c => { for (const k of ['foto', 'foto2']) if (c[k]) { gl.deleteTexture(c[k]); c[k] = null; } const i = cariche.indexOf(c); if (i >= 0) cariche.splice(i, 1); };
async function fotografa(c) {
  if (c.attesa || c.foto || c.senza) return; c.attesa = true; if (c === fuoco) nota();
  try {
    if (c.anelli === 1 && !striscia) try { striscia = carta(await immagine('saturno-a')); } catch { } // senza file restano gli anelli disegnati
    c.foto = carta(await immagine(c.id + '-p')); cariche.push(c); // anteprima leggera, sempre reale
    const L = await Promise.all([immagine(c.id), ...(c.mappa > 1 ? [immagine(c.id + '-b')] : [])]); if (c.sis === sis) { libera(c); c.foto = carta(L[0]); if (L[1]) c.foto2 = carta(L[1]); cariche.push(c); while (cariche.length > 5) libera(cariche.find(x => x !== fuoco)); } }
  catch { if (!c.foto) c.senza = true; } // resta la superficie disegnata
  c.attesa = false; if (c === fuoco) nota();
}

/* ---------- stato e camera ---------- */
let sis = SOLARE, fuoco = tutti.get('terra'), jd = Date.now() / 86400000 + 2440587.5, corre = true, volo = null, W = 1, H = 1, dpr = 1, qual = 1, spost = [0, 0];
const cam = { y: 0, p: .32, d: 1e6 }, vista = { pos: [0, 0, 0] };
const distBase = c => c.R * (c.anelli === 1 ? 7.2 : 5.4), esterno = s => Math.max(...s.corpi.map(c => c.el ? c.el[0] : c.eq ? c.eq[0] : 0)) * UA;
const luceY = c => { if (!c.padre) return cam.y; const p = posizione(c, jd); return Math.atan2(-p[1], -p[0]) + .8; };
// inquadratura iniziale: Saturno dal lato illuminato degli anelli, la Luna come la vediamo dalla Terra
const altezza = (c, y) => { if (c.anelli !== 1) return .16; const p = posizione(c, jd), n = asse(c).n, s = -Math.sign(dot(p, n)) * .34; let m = 0, d = 9; for (let q = -1.2; q <= 1.2; q += .02) { const e = Math.abs(dot([Math.cos(q) * Math.cos(y), Math.cos(q) * Math.sin(y), Math.sin(q)], n) - s); if (e < d - 1e-9) { d = e; m = q; } } return m; };
let blocco = 0, piena = false; // blocco: 1 segue la faccia rivolta alla Terra, -1 quella nascosta; piena: Sole alle spalle di chi guarda
const versoTerra = k => { const q = nor(lunaRel(fuoco, jd)); return { y: Math.atan2(-q[1] * k, -q[0] * k), p: Math.asin(-q[2] * k) }; };
const arco = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));
function vai(c, op = {}) {
  const stesso = c === fuoco && (!volo || volo.stesso); // già lì: la camera segue il corpo mentre avanza sull'orbita
  const cambia = c.sis !== sis, da = cambia ? null : [...vista.pos], a = { y: arco(cam.y, op.y ?? luceY(c)), p: op.p ?? altezza(c, op.y ?? luceY(c)), d: op.d ?? distBase(c) };
  if (cambia) for (const x of sis.corpi) if (x.tex) { libera(x); gl.deleteTexture(x.tex); x.tex = null; x.texW = 0; }
  if (c !== fuoco) piena = false; blocco = c.luna ? op.faccia || 1 : 0; sis = c.sis; fuoco = c; if (c.luna) { const v = versoTerra(blocco); a.y = arco(cam.y, v.y); a.p = v.p; }
  suolo = null; if (op.suolo) a.suolo = op.suolo;
  if (cambia) { filo(); nomi(); cam.d = esterno(sis) * 3; cam.p = .7; }
  if (calmo || op.subito) { Object.assign(cam, a.suolo ? { ...versoSuolo(a.suolo), d: a.d } : { y: a.y, p: a.p, d: a.d }); suolo = a.suolo || null; volo = null; }
  else volo = { t: 0, da: da || [0, 0, 0], y: cam.y, p: cam.p, d: cam.d, a, stesso };
  scheda(); if (!op.zitto && location.hash.slice(1) !== c.id) history.replaceState(null, '', '#' + c.id);
}
const insieme = () => vai(sis.stella, { d: (sis === SOLARE ? 34 * UA : esterno(sis)) * 3.4, p: .75, y: cam.y });
function misura() {
  dpr = Math.min(devicePixelRatio || 1, 2) * qual; W = innerWidth; H = innerHeight; tela.width = W * dpr; tela.height = H * dpr;
  const stretto = W <= 820; spost = stretto ? [0, .1] : [-372 / W, .06];
}

/* ---------- fotogramma ---------- */
let prima = 0, lenti = 0;
function disegna(ora) {
  requestAnimationFrame(disegna); const dt = Math.min(.1, (ora - prima) / 1000); prima = ora;
  if (gl && !volo && qual > .5) { lenti = dt > .034 ? lenti + 1 : Math.max(0, lenti - 1); if (lenti > 50) { qual *= .75; lenti = 0; misura(); } }
  if (corre) { jd += dt * +$('ritmo').value; if (jd > 2469806 || jd < 2378498) { jd = Math.min(2469806, Math.max(2378498, jd)); pausa(false); } }
  const P = new Map(); for (const c of sis.corpi) P.set(c, posizione(c, jd));
  let centro = P.get(fuoco);
  if (volo) {
    if (volo.stesso) volo.da = centro;
    volo.t += dt / 2.4; const t = Math.min(1, volo.t), e = t * t * t * (t * (t * 6 - 15) + 10), a = volo.a.suolo ? Object.assign(volo.a, (q => ({ y: arco(volo.y, q.y), p: q.p }))(versoSuolo(volo.a.suolo))) : volo.a, tratto = len(sum(centro, volo.da, -1));
    centro = sum(volo.da, sum(centro, volo.da, -1), e); cam.y = volo.y + (a.y - volo.y) * e; cam.p = volo.p + (a.p - volo.p) * e;
    const l0 = Math.log(volo.d), l1 = Math.log(a.d), su = Math.max(0, Math.log(tratto * .9 + 1) - Math.max(l0, l1)); cam.d = Math.exp(l0 + (l1 - l0) * e + su * Math.sin(Math.PI * e) ** 1);
    if (t === 1) { suolo = a.suolo || null; volo = null; }
  } else if (blocco) Object.assign(cam, versoTerra(blocco));
  else if (fuoco.id === 'terra') { if (!suolo && cam.d < fuoco.R * 2.3) suolo = daCamera(); else if (suolo && cam.d > fuoco.R * 2.5) suolo = null; if (suolo) Object.assign(cam, versoSuolo(suolo)); }
  vista.pos = centro;
  document.body.classList.toggle('vicino', fuoco.id === 'terra' && cam.d < fuoco.R * 2.3);
  const cp = Math.cos(cam.p), fuori = [cp * Math.cos(cam.y), cp * Math.sin(cam.y), Math.sin(cam.p)], occhio = sum(centro, fuori, cam.d);
  const dritto = fuoco.id === 'terra' ? Math.max(0, Math.min(1, (2.3 - cam.d / fuoco.R) / .9)) : 0; // da vicino il nord geografico va in alto
  const av = mul(fuori, -1), de = nor(cross(av, dritto ? sum(mul([0, 0, 1], 1 - dritto), asse(fuoco).n, dritto) : [0, 0, 1])), su = cross(de, av), k = 2.75, m = Math.min(W - (W > 820 ? 372 : 0), H * .82), F = [k * m / W, k * m / H];
  const rel = new Map(), visti = [];
  for (const c of sis.corpi) {
    const r = sum(P.get(c), occhio, -1), z = dot(r, av), D = len(r), x = dot(r, de), y = dot(r, su); rel.set(c, r);
    visti.push({ c, r, z, D, x, y, px: z > 0 ? c.R / z * k * m / 2 : 0, sx: z > 0 ? (1 + x / z * F[0] + spost[0]) * W / 2 : -999, sy: z > 0 ? (1 - y / z * F[1] - spost[1]) * H / 2 : -999 });
  }
  if (gl) scena(visti, rel, { av, de, su, F, m, k, occhio });
  etichette(visti); orologio();
}
function scena(visti, rel, { av, de, su, F, m, k, occhio }) {
  let cotti = 0;
  for (const v of visti) { if (v.c.mappa && (v.c === fuoco || v.px > 12)) fotografa(v.c); const vuole = v.c === fuoco && (!volo || v.px > 40) && !(v.c.mappa && !v.c.senza) ? 2048 : 512; if (v.px > 1 && (v.c.texW || 0) < vuole && !cotti++) superficie(v.c, vuole); else if (v.c.texW === 2048 && v.c !== fuoco && !cotti++) superficie(v.c, 512); }
  gl.viewport(0, 0, tela.width, tela.height); gl.clearColor(.034, .024, .052, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const base = new Float32Array([...de, ...su, ...av]);
  gl.useProgram(punti.p); gl.uniformMatrix3fv(punti.u.B, false, base); gl.uniform2fv(punti.u.F, F); gl.uniform2fv(punti.u.OF, spost); gl.bindVertexArray(vaoP); gl.bindBuffer(gl.ARRAY_BUFFER, bufP);
  const manda = (d, modo, M) => { if (!d.length) return; gl.uniform1i(punti.u.M, M); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STREAM_DRAW); gl.drawArrays(modo, 0, d.length / 8); };
  if (!disegna.st || disegna.q !== dpr) { disegna.q = dpr; disegna.st = stelle.map((x, i) => i % 8 === 7 ? x * dpr : x); }
  manda(disegna.st, gl.POINTS, 1);
  // orbite: punti fitti vicino al corpo, così la linea lo attraversa sempre
  for (const { c, r, D } of visti) {
    if (!c.padre) continue; const rp = rel.get(c.padre), raggio = len(sum(r, rp, -1)); if (c.di && raggio / D < .02) continue;
    const vicino = Math.min(1, D / (c.R * 60)), al = (c.di ? .5 : c.kep || c.id === "plutone" ? .45 : .8) * (.25 + .75 * vicino) * (c === fuoco || c.padre === fuoco || !c.di ? 1 : .5), d = [], o = c.di ? null : elementi(c, jd), E = o && anomalia(o);
    for (let i = -128; i <= 128; i++) { const t = i / 128, f = Math.PI * Math.sign(t) * Math.abs(t) ** 3, q = sum(c.di ? lunaRel(c, jd, f / G) : sullOrbita(o, E + f), rp); d.push(...mul(q, 1 / raggio), ...c.rgb, al * (.35 + .65 * (1 - Math.abs(t)) ** .6), 1); }
    manda(d, gl.LINE_STRIP, 0);
  }
  const pt = []; for (const v of visti) if (v.z > 0 && v.px < 1.6 && v.c.padre && (!v.c.di || len(sum(v.r, rel.get(v.c.padre), -1)) / v.D > .012)) pt.push(...mul(v.r, 1 / v.D), ...v.c.rgb, .95, (v.c.di ? 3 : 4.5) * dpr); manda(pt, gl.POINTS, 1);
  // corpi, dal più lontano al più vicino
  gl.useProgram(corpoP.p); gl.bindVertexArray(vaoQ); const u = corpoP.u; gl.uniform2fv(u.F, F); gl.uniform2fv(u.OF, spost); gl.uniform1f(u.PX, 2 / (k * m * dpr));
  const stella = sis.stella, rs = rel.get(stella);
  for (const { c, r, z, D, x, y, px } of visti.sort((a, b) => b.D - a.D)) {
    if (px < .6 || !c.tex || (c.mappa && !c.foto && !c.senza)) continue; const st = c === stella, est = c.R * (st ? 2.6 : c.anelli === 1 ? 2.36 : c.anelli ? 2.6 : 1 + (c.atm ? c.atm[1] * 5 : 0) + .02); if (z < -est) continue;
    let Q = [-1, -1, 1, 1];
    if (z > est * 1.05) { const lim = (q, f, s) => { const a = q - est, b = q + est; return [Math.min(a / (z - est), a / (z + est)) * f + s, Math.max(b / (z - est), b / (z + est)) * f + s]; }, X = lim(x, F[0], spost[0]), Y = lim(y, F[1], spost[1]); Q = [X[0], Y[0], X[1], Y[1]].map(q => Math.max(-1, Math.min(1, q))); if (Q[0] >= Q[2] || Q[1] >= Q[3]) continue; }
    const A = orientamento(c, jd, sum(r, occhio), c.padre ? sum(rel.get(c.padre), occhio) : null), sc = 1 / (1 - (c.sch || 0)), loc = (q, s = 1) => [dot(q, A[0]), dot(q, A[1]), dot(q, A[2]) * s];
    gl.uniform4fv(u.Q, Q); gl.uniformMatrix3fv(u.B, false, [...loc(de, sc), ...loc(su, sc), ...loc(av, sc)]); gl.uniform3fv(u.C, mul(loc(r, sc), 1 / c.R)); gl.uniform1f(u.SC, sc);
    gl.uniform3fv(u.L, st ? [0, 0, 1] : loc(piena && c === fuoco ? mul(av, -1) : nor(sum(rs, r, -1)))); gl.uniform1i(u.ST, st ? 1 : 0); gl.uniform1i(u.AN, c.anelli || 0); gl.uniform1i(u.MA, c.mare || 0); gl.uniform1i(u.BR, c.brace || 0);
    gl.uniform1f(u.RL, [0, 2, 4, 6, 7].includes(c.sup.k) ? [.055, 0, .05, 0, .02, 0, .05, .05][c.sup.k] : 0); gl.uniform1f(u.AT, c.atm ? c.atm[1] : 0); gl.uniform1f(u.AI, c.atm ? c.atm[2] : 0); gl.uniform3fv(u.AC, c.atm ? rgb(c.atm[0]) : c.rgb);
    gl.uniform3fv(u.GC, stella.rgb); gl.uniform1f(u.LU, c.exo ? 1 : 0); gl.uniform2f(u.TX, 1 / c.texW, 2 / c.texW); gl.uniform1i(u.FO, c.foto ? c.foto2 ? c.mappa : 1 : 0); gl.uniform1i(u.U, 1); const vic = c.id === 'terra' && c.foto2 ? dettaglio(c, r, loc, sc, { av, de, su, F, m, k }, D) : 0, giuDa = (a, b) => { const q = Math.max(0, Math.min(1, (a - (D - c.R)) / (a - b))); return q * q * (3 - 2 * q); };
    gl.uniform1f(u.DE, vic); gl.uniform1f(u.NU, vic ? 1 - giuDa(9000, 3000) : 1); gl.uniform1f(u.GI, vic ? giuDa(5000, 1500) : 0); gl.uniform1i(u.V, 2); gl.uniform1i(u.V2, 3);
    if (vic) { const { A, B } = vicina; gl.uniform1f(u.WE, A.strato === 'sat' ? 1 : 0); gl.uniform4f(u.VA, ...A.W, A.n, passoDi(A.z)); gl.uniform4f(u.VB, ...B.W, B.n, passoDi(B.z)); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, A.t); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, B.t); }
    gl.uniform1i(u.AR, c.anelli === 1 && c.foto && striscia ? 1 : 0); if (c.foto) gl.uniform1f(u.RL, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, c.anelli === 1 && striscia || c.foto2 || c.tex); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.foto || c.tex); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  // bagliore della stella, spento quando un mondo la copre
  const vs = visti.find(v => v.c === stella); if (vs.z > 0 && vs.px < 60 && !visti.some(v => v !== vs && v.D < vs.D && Math.hypot(v.sx - vs.sx, v.sy - vs.sy) < v.px)) {
    gl.useProgram(punti.p); gl.bindVertexArray(vaoP); manda([...mul(vs.r, 1 / vs.D), ...stella.rgb, Math.min(1, (60 - vs.px) / 30), Math.min(gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1], (110 + vs.px * 3) * dpr)], gl.POINTS, 2);
  }
}

/* ---------- etichette ---------- */
const bott = new Map();
function nomi() { bott.clear(); $('nomi').replaceChildren(...sis.corpi.map(c => { const b = document.createElement('button'); b.type = 'button'; b.textContent = c.corto || c.nome; b.tabIndex = -1; b.onclick = () => { fermaVisita(); vai(c); }; bott.set(c, b); return b; })); }
function etichette(visti) {
  const messi = [], per = new Map(visti.map(v => [v.c, v])), peso = c => c === fuoco ? 1e12 : !c.padre ? 1e11 : c.di ? c.R : c.R * 1e4 * (c.kep || c.id === 'plutone' ? .1 : 1);
  for (const v of [...visti].sort((a, b) => peso(b.c) - peso(a.c))) {
    const b = bott.get(v.c); if (!b) continue; b.w ||= b.offsetWidth; let ok = v.z > 0 && v.sx > -20 && v.sx < W && v.sy > 74 && v.sy < H - (W > 820 ? 160 : 270) && v.px < 45;
    if (ok && v.c.di) { const p = per.get(v.c.padre), q = Math.hypot(p.sx - v.sx, p.sy - v.sy); ok = q > 26 && (q > p.px + 8 || v.D < p.D) && (fuoco === v.c.padre || fuoco === v.c || fuoco.di === v.c.di); }
    if (ok) ok = !visti.some(q => q !== v && q.px > 12 && q.D < v.D && Math.hypot(q.sx - v.sx, q.sy - v.sy) < q.px);
    const x = v.sx + Math.max(3, v.px) + 1, y = v.sy - 14; if (ok) ok = !messi.some(q => x < q[0] + q[2] && x + b.w > q[0] && Math.abs(y - q[1]) < 22);
    if (ok) { messi.push([x, y, b.w]); b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } b.style.visibility = ok ? 'visible' : 'hidden';
  }
}

/* ---------- scheda ---------- */
const metti = (i, t) => { $(i).textContent = t; }, el = (t, x) => { const e = document.createElement(t); e.textContent = x; return e; };
const durata = g => g < 1.5 ? N(g * 24, 1) + ' ore' : g < 700 ? N(g, g < 100 ? 1 : 0) + ' giorni' : N(g / 365.25, g < 36525 ? 1 : 0) + ' anni terrestri';
const lontano = km => km < 2e6 ? N(km) + ' km' : km < 1e8 ? N(km / 1e6, 1) + ' milioni di km' : N(km / UA, 2) + ' UA, ' + N(km / 1e6) + ' milioni di km';
const luce = km => { const s = km / 299792.458; return s < 60 ? N(s, 1) + ' secondi' : s < 5400 ? N(s / 60, 1) + ' minuti' : N(s / 3600, 1) + ' ore'; };
const cifra = {};
function nota() { const c = fuoco;  metti('nota', c.exo ? c.padre ? 'Aspetto immaginario: nessuno ha mai visto questa superficie. La posizione sull’orbita è arbitraria.' + (c.rIgnoto || c.aIgnota ? ' Dove manca una misura, il disegno usa un valore di comodo.' : '') : 'Aspetto illustrativo.' : c.attesa ? 'Sto caricando la mappa reale…' : c.credito && !c.senza ? 'Mappa reale. ' + c.credito + (c.id === 'terra' ? ' Da vicino, con la rete: Blue Marble e Landsat (circa 30 m per punto, intorno al 2000), senza nuvole e sempre in luce, da NASA GIBS.' : '') : 'Superficie disegnata dal programma, non è una fotografia.'); }
function viste() { // comandi di inquadratura e di luce
  const c = fuoco, v = $('viste'); v.replaceChildren(); if (!c.padre || c.exo) return;
  const b = (t, si, f) => { const x = el('button', t); x.type = 'button'; x.setAttribute('aria-pressed', si); x.onclick = () => { fermaVisita(); f(); viste(); }; v.append(x); };
  if (c.luna) { b('Vista dalla Terra', blocco === 1, () => vai(c)); b('Faccia nascosta', blocco === -1, () => vai(c, { faccia: -1 })); }
  if (c.id === 'terra') b('Italia da vicino', false, () => vai(c, { suolo: { lon: 12.4, lat: 42.2 }, d: c.R + 1900 }));
  b('Luce piena', piena, () => { piena = !piena; });
}
function scheda() {
  const c = fuoco, d = $('dati'); document.documentElement.style.setProperty('--tinta', c.col); d.replaceChildren(); for (const q in cifra) delete cifra[q];
  metti('tipo', c.di ? c.luna ? 'Satellite della Terra' : 'Luna di ' + c.padre.nome : c.exo ? c.tipo + (c.sis.dist ? ', a ' + N(c.sis.dist, c.sis.dist < 100 ? 1 : 0) + ' anni luce' : ', distanza ignota') : c.tipo); metti('nome', c.nome); metti('testo', c.txt);
  const riga = (t, x) => { if (!x) return; const r = document.createElement('div'), dd = el('dd', x); r.append(el('dt', t), dd); d.append(r); return dd; };
  if (c.aIgnota) riga('Dalla stella', 'ignota'); else if (c.padre && !c.luna) { cifra.stella = riga(c.di ? 'Distanza da ' + c.padre.nome : c.exo ? 'Dalla stella' : 'Dal Sole', '…'); } if (sis === SOLARE && c.id !== 'terra') { cifra.terra = riga('Dalla Terra', '…'); cifra.luce = riga('Viaggio della luce', '…'); }
  riga('Raggio', c.rIgnoto ? 'ignoto' : (c.rStima || c.stima ? 'circa ' : '') + N(c.R, c.R < 100 ? 1 : 0) + ' km' + (c.rStima ? ' (stimato)' : '')); riga(c.di ? 'Orbita' : 'Anno', c.eq ? c.eq[1] ? (c.aStima || c.eq[1] > 3e4 ? 'circa ' : '') + durata(c.eq[1]) : 'ignoto' : c.di ? durata(c.P) : c.padre ? durata(365.256 * (c.el || c.kep)[0] ** 1.5) : ''); riga('Giorno', c.giorno);
  riga('Temperatura', c.temp); riga('Gravità', c.g ? (c.rStima || c.stima || (c.exo && c.padre) ? 'circa ' : '') + N(c.g, c.g < 1 ? 3 : 1) + ' m/s²' : c.exo ? 'ignota' : '');
  const M = c.massa / 5.972e24; riga('Massa', !c.massa ? 'ignota' : (c.mMin ? 'almeno ' : c.mStima ? 'circa ' : '') + (M < .001 ? 'meno di un millesimo della Terra' : N(M, M < 1 ? 3 : M < 100 ? 2 : 0) + (M === 1 ? ' Terra' : ' Terre') + (c.mStima ? ' (stimata)' : ''))); if (c.exo && c.padre) riga('Scoperta', c.anno); riga('Lune conosciute', c.lune === undefined ? '' : String(c.lune));
  const k = c.R / RT, s = $('confronto'), w = s.clientWidth || 320, tr = k > 1 ? Math.max(.6, 58 / k) : 58, cr = k > 1 ? 58 : Math.max(.6, 58 * k), stessa = c.id === 'terra';
  s.setAttribute('viewBox', `0 0 ${w} 130`); s.setAttribute('aria-label', 'Confronto di grandezza con la Terra');
  s.innerHTML = (stessa ? '' : `<circle cx="${60}" cy="${122 - tr}" r="${tr}" fill="#6fb1e0"/>`) + `<circle cx="${stessa ? 60 : 60 + tr + cr + 18}" cy="${122 - cr}" r="${cr}" fill="${c.col}"/>`;
  $('confronto').parentNode.hidden = !!c.rIgnoto;
  metti('conf-testo', stessa ? 'È il metro di paragone per tutti gli altri mondi.' : k >= 1 ? `In fila, il diametro ${k > 1.15 ? 'è ' + N(k, k < 10 ? 1 : 0) + ' volte quello della Terra' : 'è quasi uguale a quello della Terra'} (in azzurro).` : `Nel diametro della Terra (in azzurro) starebbe ${N(1 / k, 1 / k < 10 ? 1 : 0)} volte.`);
  const v = $('vicini'), L = c.di ? luneDi(c.padre).filter(x => x !== c) : luneDi(c); v.replaceChildren(); if (L.length || c.di) { v.append(el('p', c.di ? 'Nello stesso sistema' : L.length > 1 ? 'Lune da visitare' : 'Luna da visitare')); for (const x of [...(c.di ? [c.padre] : []), ...L]) { const b = el('button', x.nome); b.type = 'button'; b.onclick = () => { fermaVisita(); vai(x); }; v.append(b); } }
  if (c.luna) { const p = posizione(c.padre, jd), q = lunaRel(c, jd), k = dot(nor(mul(q, -1)), nor(mul(sum(p, q), -1))); riga('Vista dalla Terra', 'illuminata al ' + N((1 + k) * 50) + '%'); }
  viste(); nota();
  $('scheda').scrollTop = 0; peso(); for (const b of $('filo').children) { const q = b.dataset.id === c.id || b.dataset.id === c.di; b.setAttribute('aria-current', q); if (q) $('filo').scrollTo({ left: b.offsetLeft - $('filo').clientWidth / 2 + 33, behavior: calmo ? 'auto' : 'smooth' }); }
}
function peso() { const c = fuoco, k = +$('peso').value; $('riga-peso').hidden = !c.g || c.id === 'terra'; if (c.g) metti('peso-qui', (c.padre && c.R > 20000 ? 'tra le sue nubi la bilancia segnerebbe ' : 'qui la bilancia segnerebbe ') + (k > 0 ? N(k * c.g / 9.81, k * c.g < 98 ? 2 : 0) + ' kg.' : '…')); }
let ultimo = 0;
function orologio() {
  const t = performance.now(); if (t - ultimo < 200) return; ultimo = t; const p = posizione(fuoco, jd);
  if (cifra.stella) cifra.stella.textContent = lontano(len(fuoco.di ? lunaRel(fuoco, jd) : p)); if (cifra.terra) { const q = len(sum(p, posizione(tutti.get('terra'), jd), -1)); cifra.terra.textContent = lontano(q); cifra.luce.textContent = luce(q); }
  if (document.activeElement !== $('data')) { const g = new Date((jd - 2440587.5) * 864e5), s = `${g.getFullYear()}-${String(g.getMonth() + 1).padStart(2, 0)}-${String(g.getDate()).padStart(2, 0)}`; if ($('data').value !== s) $('data').value = s; }
}

/* ---------- comandi ---------- */
function filo() {
  $('filo').replaceChildren(...sis.corpi.filter(c => !c.di).map(c => { const b = document.createElement('button'), i = document.createElement('i'), g = !c.padre ? 40 : Math.max(9, Math.min(36, 9 + Math.log2(c.R / 700) * 4)); b.type = 'button'; b.dataset.id = c.id; i.style.cssText = `width:${g}px;height:${g}px;--c:${c.col}`; b.append(i, c.corto && sis !== SOLARE ? 'Pianeta ' + c.corto : c.nome); b.onclick = () => { fermaVisita(); vai(c); }; return b; }));
}
function pausa(v = !corre) { corre = v; metti('pausa', v ? 'Pausa' : 'Riprendi'); }
let giro = 0;
function fermaVisita() { clearTimeout(giro); giro = 0; $('visita').setAttribute('aria-pressed', false); metti('visita', 'Visita guidata'); }
function visita() { const L = sis.corpi.filter(c => !c.di), passo = i => { if (i >= L.length) return fermaVisita(); vai(L[i]); giro = setTimeout(passo, 11000, i + 1); }; $('visita').setAttribute('aria-pressed', true); metti('visita', 'Ferma la visita'); passo(0); }
$('visita').onclick = () => giro ? fermaVisita() : visita();
$('insieme').onclick = () => { fermaVisita(); insieme(); };
$('pausa').onclick = () => pausa(); $('oggi').onclick = () => { jd = Date.now() / 864e5 + 2440587.5; };
$('data').onchange = e => { const [a, m, g] = e.target.value.split('-').map(Number); if (a >= 1800 && a < 2050) jd = new Date(a, m - 1, g, 12).getTime() / 864e5 + 2440587.5; };
$('espandi').onclick = () => { const a = $('scheda').classList.toggle('aperta'); $('espandi').setAttribute('aria-expanded', a); metti('espandi', a ? 'Riduci' : 'Scheda'); if (a) scheda(); };
try { $('peso').value = localStorage.getItem('erranti-peso') || 70; } catch {}
$('peso').oninput = e => { peso(); try { localStorage.setItem('erranti-peso', e.target.value); } catch {} };
const piano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9+]/g, '');
let catalogo = [], quanti = 60; // catalogo = tutti i pianeti di altre stelle
const TAGLIE = { tutti: () => true, terra: c => c.rTerre && c.rTerre < 1.6, super: c => c.rTerre >= 1.6 && c.rTerre < 2.2, mini: c => c.rTerre >= 2.2 && c.rTerre < 4, giganti: c => c.rTerre >= 4, miti: c => c.rTerre && c.rTerre < 1.6 && c.tK > 230 && c.tK < 330 };
const ORDINI = { vicini: (a, b) => (a.sis.dist || 1e9) - (b.sis.dist || 1e9), recenti: (a, b) => b.anno - a.anno, grandi: (a, b) => (b.rTerre || 0) - (a.rTerre || 0), piccoli: (a, b) => (a.rTerre || 1e9) - (b.rTerre || 1e9), caldi: (a, b) => (b.tK || 0) - (a.tK || 0), nome: (a, b) => a.nome.localeCompare(b.nome, 'it', { numeric: true }) };
function voce(c, sotto) {
  const li = document.createElement('li'), b = document.createElement('button'), i = document.createElement('i'), t = document.createElement('span'); i.style.setProperty('--c', c.col); b.type = 'button'; t.append(c.nome); if (sotto) t.append(el('small', sotto));
  b.append(i, t); b.onclick = () => { $('indice').close(); fermaVisita(); vai(c); }; li.append(b); return li;
}
function elenco() {
  const q = piano($('cerca').value), out = [], f = c => !q || piano(c.nome + c.sis.alt).includes(q) || piano(c.tipo).startsWith(q), sez = (t, d, L) => { const z = document.createElement('section'), u = document.createElement('ul'); u.append(...L); z.append(el('h2', t)); if (d) z.append(el('p', d)); z.append(u); out.push(z); return z; };
  const S = SOLARE.corpi.filter(f); if (S.length) sez('Sistema solare', q ? '' : 'Otto pianeti, cinque pianeti nani e le lune principali', S.map(c => voce(c)));
  if (!q) sez('Sistemi da cui cominciare', '', ALTRI.map(a => tutti.get(a.id)).map(c => voce(c, c.sis.corpi.length - 1 + (c.sis.corpi.length > 2 ? ' pianeti' : ' pianeta'))));
  $('elenco').replaceChildren(...out);
  const L = catalogo.filter(c => f(c) && TAGLIE[$('taglia').value](c)).sort(ORDINI[$('ordine').value]);
  $('lista').replaceChildren(...L.slice(0, quanti).map(c => voce(c, [c.sis.dist ? N(c.sis.dist, c.sis.dist < 100 ? 1 : 0) + ' anni luce' : 'distanza ignota', c.anno].filter(Boolean).join(', '))));
  metti('conta', L.length ? N(L.length) + (L.length === 1 ? ' pianeta' : ' pianeti') : S.length ? 'Nessun pianeta di altre stelle con questi criteri.' : 'Nessun mondo trovato. Prova con “Titano” o “Kepler”, o cambia il filtro.'); $('altri').hidden = L.length <= quanti;
}
const daCapo = () => { quanti = 60; elenco(); };
$('apri-indice').onclick = () => { $('cerca').value = ''; daCapo(); $('indice').showModal(); $('indice').scrollTop = 0; }; $('chiudi').onclick = () => $('indice').close(); $('cerca').oninput = $('taglia').onchange = $('ordine').onchange = daCapo;
$('altri').onclick = () => { quanti += 120; elenco(); };
$('caso').onclick = () => { const L = catalogo.filter(c => c !== fuoco); $('indice').close(); fermaVisita(); vai(L[Math.floor(Math.random() * L.length)]); };
$('indice').onclick = e => { if (e.target === $('indice')) $('indice').close(); };

const dita = new Map(); const zoom = f => { volo = null; const R = fuoco.R; if (fuoco.id === 'terra' && cam.d * Math.min(1, f) < R * 2) { cam.d = Math.max(R + 60, R + (cam.d - R) * f); return; } cam.d = Math.max(fuoco.R * 1.25, Math.min(esterno(sis) * 8, cam.d * f)); };
tela.onpointerdown = e => { fermaVisita(); tela.setPointerCapture(e.pointerId); dita.set(e.pointerId, [e.clientX, e.clientY]); };
tela.onpointermove = e => {
  const v = dita.get(e.pointerId); if (!v) return; const apertura = () => { const [a, b] = [...dita.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }, a0 = dita.size > 1 ? apertura() : 0; volo = null;
  if (dita.size === 1) { if (blocco) { blocco = 0; viste(); } if (suolo) { const g = Math.min(.006, (cam.d / fuoco.R - 1) * 2 / (2.75 * Math.min(W - (W > 820 ? 372 : 0), H * .82))) / G; suolo.lon -= (e.clientX - v[0]) * g / Math.max(.15, Math.cos(suolo.lat * G)); suolo.lat = Math.max(-88, Math.min(88, suolo.lat + (e.clientY - v[1]) * g)); } cam.y -= (e.clientX - v[0]) * .006; cam.p = Math.max(-1.5, Math.min(1.5, cam.p + (e.clientY - v[1]) * .006)); } dita.set(e.pointerId, [e.clientX, e.clientY]); if (a0) zoom(a0 / Math.max(1, apertura()));
};
tela.onpointerup = tela.onpointercancel = e => dita.delete(e.pointerId);
tela.addEventListener('wheel', e => { e.preventDefault(); fermaVisita(); zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .0028)); }, { passive: false });
addEventListener('keydown', e => {
  if (e.target.closest('input,select,dialog') || e.metaKey || e.ctrlKey || e.altKey) return; const L = sis.corpi.filter(c => !c.di), i = L.indexOf(fuoco.di ? fuoco.padre : fuoco);
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); fermaVisita(); vai(L[(i + (e.key === 'ArrowRight' ? 1 : L.length - 1)) % L.length]); } else if (e.key === '+') zoom(.8); else if (e.key === '-') zoom(1.25); else if (e.key === ' ' && !e.target.closest('button,summary')) { e.preventDefault(); pausa(); }
});
addEventListener('resize', misura); const daHash = () => tutti.get(decodeURIComponent(location.hash.slice(1)));
addEventListener('hashchange', () => { const c = daHash(); if (c && c !== fuoco) vai(c); });
tela.addEventListener('webglcontextlost', e => e.preventDefault()); tela.addEventListener('webglcontextrestored', () => { for (const c of tutti.values()) { c.tex = c.foto = c.foto2 = null; c.texW = 0; } cariche.length = 0; striscia = null; vicina.A = vicina.B = null; vicina.prossima = 0; prepara(); });

/* ---------- avvio ---------- */
if (gl) prepara();
if (calmo) $('ritmo').selectedIndex = 0;
const raccogli = () => { catalogo = SISTEMI.slice(1).flatMap(s => s.corpi.slice(1)); }; raccogli();
async function carica() { // il catalogo arriva dopo la prima immagine, così l'app parte subito
  try {
    const risposta = await fetch('esopianeti.csv'); if (!risposta.ok) throw Error(risposta.status);
    const nuovi = leggiCatalogo(await risposta.text()); SISTEMI.length = 1; for (const s of nuovi) { SISTEMI.push(s); registra(s); } raccogli();
    metti('stato', `${N(catalogo.length)} pianeti confermati attorno ad altre stelle, dal catalogo NASA del 30 dicembre 2026.`);
    const h = daHash(), stesso = sis === SOLARE ? null : tutti.get(fuoco.id); if (h && h.sis !== SOLARE && h !== fuoco) vai(h, { subito: true, zitto: true }); else if (stesso) vai(stesso, { subito: true, zitto: true });
  } catch { metti('stato', 'Il catalogo completo non si è caricato: qui trovi solo i sistemi scelti. Se hai aperto il file dal disco, serve un piccolo server locale o la versione online.'); }
  if ($('indice').open) elenco();
}
const inizio = daHash() || fuoco; sis = inizio.sis; misura(); filo(); nomi(); vai(inizio, { subito: true, zitto: true }); requestAnimationFrame(disegna); carica();

/* ---------- installazione e uso senza rete ---------- */
if ('serviceWorker' in navigator && isSecureContext) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  let invito = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); invito = e; $('installa').hidden = false; });
  $('installa').onclick = async () => { if (!invito) return; invito.prompt(); await invito.userChoice; invito = null; $('installa').hidden = true; };
  addEventListener('appinstalled', () => { $('installa').hidden = true; });
  $('scarica').onclick = async () => {
    const L = [...tutti.values()].filter(c => c.mappa).flatMap(c => [c.id + '-p', c.id, ...(c.anelli === 1 ? [c.id + '-a'] : []), ...(c.mappa > 1 ? [c.id + '-b'] : [])]).map(n => `mappe/${n}.jpg`), b = $('scarica'); let fatte = 0, perse = 0; b.disabled = true;
    try {
      const m = await caches.open('erranti-mappe-1'), coda = [...L]; navigator.storage?.persist?.().catch(() => {});
      await Promise.all([1, 2, 3, 4].map(async () => { for (let u; (u = coda.shift());) { try { if (!await m.match(u)) await m.add(u); } catch { perse++; } metti('scaricate', `${++fatte} di ${L.length}`); } }));
      metti('scaricate', perse ? `Mancano ${perse} file: controlla la rete e riprova.` : 'Fatto: ora hai tutte le mappe anche senza rete.');
    } catch { metti('scaricate', 'Questo browser non permette di salvare le mappe.'); }
    b.disabled = false;
  };
} else $('offline').hidden = true;
window.erranti = { vicina, dove: () => ({ ...suolo, alta: cam.d - fuoco.R, volo: !!volo }), guarda: (y, p) => { volo = null; suolo = null; blocco = 0; cam.y += y; cam.p = p; }, posizione, tutti, UA };
}
