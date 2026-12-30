// Hand-written WebGL2 scene: the shop's diamond logo and six collections on a turntable.
{
const cv=document.getElementById('gl'), gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
if(!gl){document.documentElement.classList.add('nogl')}else{
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const {sin,cos,PI,abs,max,min,pow,sqrt,hypot}=Math, T=2*PI;
/* ---------- matrices (column major) ---------- */
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
const M=(x=0,y=0,z=0,ry=0,rx=0,s=1,rz=0)=>{const a=cos(ry),b=sin(ry),c=cos(rx),d=sin(rx),e=cos(rz),f=sin(rz);
  // T * Ry * Rx * Rz * S
  return new Float32Array([(a*e+b*d*f)*s,c*f*s,(-b*e+a*d*f)*s,0,(-a*f+b*d*e)*s,c*e*s,(b*f+a*d*e)*s,0,b*c*s,-d*s,a*c*s,0,x,y,z,1])};
/* ---------- geometry ---------- */
const norm=v=>{const l=hypot(...v)||1;return v.map(x=>x/l)}, sub=(a,b)=>a.map((x,i)=>x-b[i]), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const surf=(nu,nv,f)=>{const P=[],N=[],U=[],I=[],e=1e-3;
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv,p=f(u,v);P.push(...p);U.push(u,v);
    const v0=min(max(v,e*2),1-e*2);
    N.push(...norm(cross(sub(f(u+e,v0),f(u-e,v0)),sub(f(u,v0+e),f(u,v0-e)))))}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;I.push(a,b,a+1,a+1,b,b+1)}
  return{P,N,U,I}};
const cr=(p,t)=>{const n=p.length-1,x=min(max(t,0),1)*n,i=min(x|0,n-1),f=x-i,g=k=>p[min(max(k,0),n)],a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);
  return b.map((_,k)=>.5*(2*b[k]+(c[k]-a[k])*f+(2*a[k]-5*b[k]+4*c[k]-d[k])*f*f+(3*b[k]-a[k]-3*c[k]+d[k])*f*f*f))};
const ln=(p,t)=>{const n=p.length-1,x=min(max(t,0),1)*n,i=min(x|0,n-1),f=x-i;return p[i].map((a,k)=>a+(p[i+1][k]-a)*f)};
const lathe=(p,nu=64,nv=48,mod,line)=>surf(nu,nv,(u,v)=>{const[r,y]=(line?ln:cr)(p,v),a=u*T,m=mod?mod(a,v,r):[1,1];return[cos(a)*r*m[0],y,sin(a)*r*m[1]]});
const tube=(path,rad,nu=10,nv=48,flat=1)=>{const R=typeof rad=='function'?rad:()=>rad;
  return surf(nu,nv,(u,v)=>{const e=.004,p=path(v),t=norm(sub(path(v+e),path(v-e)));let up=abs(t[2])>.92?[0,1,0]:[0,0,1];const b=norm(cross(t,up)),n=cross(b,t),r=R(v),a=u*T;
    return p.map((x,k)=>x+r*(cos(a)*b[k]*flat+sin(a)*n[k]))})};
const bar=(a,b,r,nu=6)=>tube(v=>a.map((x,k)=>x+(b[k]-x)*v),r,nu,1);
const ball=(r=1,n=20)=>surf(n,n>>1,(u,v)=>[r*sin(v*PI)*cos(u*T),r*cos(v*PI),r*sin(v*PI)*sin(u*T)]);
const move=(m,x=0,y=0,z=0,s=1)=>({...m,P:m.P.map((p,i)=>p*s+[x,y,z][i%3])});
const join=(...ms)=>{const o={P:[],N:[],U:[],I:[]};for(const m of ms.flat()){const b=o.P.length/3;for(const x of m.P)o.P.push(x);for(const x of m.N)o.N.push(x);for(const x of m.U)o.U.push(x);for(const x of m.I)o.I.push(x+b)}return o};
const up=m=>{const va=gl.createVertexArray();gl.bindVertexArray(va);[[m.P,3],[m.N,3],[m.U,2]].forEach(([d,n],i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,0,0)});
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(m.I),gl.STATIC_DRAW);return{va,n:m.I.length}};
/* ---------- shaders ---------- */
const VS=`#version 300 es
precision highp float;
layout(location=0)in vec3 P;layout(location=1)in vec3 N;layout(location=2)in vec2 U;
uniform mat4 uM,uVP,uL;uniform vec2 uOff;uniform float uT;uniform vec4 uCloth;
out vec3 wp,wn;out vec2 uv;out vec4 sp;
vec3 drape(vec3 p){float h=1.-U.y,a=uCloth.x*(.55+.6*U.y),k=uCloth.y;
  float w=sin(p.x*k+uCloth.z+sin(p.y*1.3+uT*.6+uCloth.z)*.5*U.y);
  p.z+=a*w+a*.45*sin(p.x*k*2.3+uCloth.z*2.+p.y*.8)+U.y*U.y*.10*sin(uT*.8+p.x*1.5+uCloth.z);
  p.x+=a*.35*cos(p.x*k*1.0+uCloth.z);return p;}
void main(){vec3 p=P,n=N;
  if(uCloth.x>0.){float e=.01;vec3 a=drape(p);vec3 b=drape(p+vec3(e,0,0)),c=drape(p+vec3(0,e,0));n=normalize(cross(b-a,c-a));p=a;}
  vec4 w=uM*vec4(p,1);wp=w.xyz;wn=mat3(uM)*n;uv=U;sp=uL*w;gl_Position=uVP*w;gl_Position.xy+=uOff*gl_Position.w;}`;
const NOISE=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.5+ns(p*2.1+7.)*.27+ns(p*4.3+3.)*.15+ns(p*8.7)*.08;}
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
`;
const FS=`#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 wp,wn;in vec2 uv;in vec4 sp;out vec4 o;
uniform vec3 uCam,uCol,uCol2,uBg,uKey;uniform vec4 uMat,uQ;uniform int uP;uniform sampler2D uTex;uniform sampler2DShadow uSh;
${NOISE}
float bx(vec3 d,vec3 c,vec2 s,float b){vec3 u=normalize(cross(vec3(0,1,.001),c)),v=cross(c,u);float t=dot(d,c);if(t<.02)return 0.;vec2 q=abs(vec2(dot(d,u),dot(d,v))/t)-s;
  return (1.-smoothstep(-b,b,q.x))*(1.-smoothstep(-b,b,q.y))*smoothstep(.02,.3,t);}
vec3 env(vec3 d,float r){float b=.035+r*1.1,k=1./(1.+r*1.6);
  vec3 c=mix(uBg*.30+vec3(.10,.085,.07),uBg*.9+vec3(.16,.15,.15),smoothstep(-.35-r*.4,.75+r*.3,d.y));
  c+=vec3(1.,.96,.9)*3.4*k*bx(d,normalize(vec3(-.75,.62,.62)),vec2(.42,.55),b);
  c+=vec3(.86,.93,1.)*2.2*k*bx(d,normalize(vec3(.95,.25,.42)),vec2(.13,1.05),b);
  c+=vec3(1.,.97,.93)*1.9*k*bx(d,normalize(vec3(.12,1.,.05)),vec2(.5,.35),b);
  c+=vec3(1.,.9,.82)*.75*k*bx(d,normalize(vec3(-.25,.05,1.)),vec2(.10,.75),b);
  c+=vec3(1.)*1.5*k*bx(d,normalize(vec3(-.9,.2,-.6)),vec2(.2,.8),b);
  return c;}
float shade(){vec3 q=sp.xyz*.5+.5;if(any(greaterThan(abs(q-.5),vec3(.499))))return 1.;float s=0.,e=1./1024.;
  for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++)s+=texture(uSh,vec3(q.xy+vec2(i,j)*e*1.7,q.z-.004));return s/25.;}
vec3 bump(vec3 n,float h,float k){vec3 a=dFdx(wp),b=dFdy(wp),r1=cross(b,n),r2=cross(n,a);float d=dot(a,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*n-k*g);}
float line(float x,float w){float a=fwidth(x)*1.2;return 1.-smoothstep(w-a,w+a,abs(x));}
void main(){vec3 V=normalize(uCam-wp),n=normalize(wn);if(dot(n,V)<0.)n=-n;
  vec3 c=uCol;float me=uMat.x,ro=uMat.y,cc=uMat.z,al=uMat.w,ao=1.,sheen=0.;const float TAU=6.28318;
  const vec3 G=vec3(.98,.67,.27);
  if(uP==1){ // gold bands and a vine of petals on porcelain: uQ = band centre, half width, repeats
    float x=uv.x*uQ.z,y=(uv.y-uQ.x)/uQ.y,g=line(abs(y)-1.,.07);
    float fx=fract(x)-.5;float a=atan(y*.55,fx),r=length(vec2(fx,y*.55));
    g=max(g,1.-smoothstep(-.02,.02,r-.20-.13*abs(cos(a*3.))));
    g=min(g,max(smoothstep(.055,.075,r),0.)+line(abs(y)-1.,.07));
    float s=sin(x*TAU)*.42;g=max(g,line(y-s,.06)*step(.36,r));
    if(uQ.w>0.)g=max(g,smoothstep(uQ.w-.004,uQ.w+.004,uv.y));
    c=mix(c,G,g);me=mix(me,1.,g);ro=mix(ro,.22,g);
  }else if(uP==2){ // engraved steel rosette (polar)
    float r=uv.y,a=uv.x*TAU;float h=0.;
    float p=abs(sin(a*8.)),k=smoothstep(.02,.0,abs(r-(.30+.16*p)))+smoothstep(.02,.0,abs(r-(.14+.12*abs(cos(a*4.)))));
    k+=smoothstep(.015,.0,abs(r-.52-.035*abs(sin(a*24.))))+smoothstep(.01,.0,abs(r-.60));
    k+=smoothstep(.5,.2,length(vec2(fract(a*48./TAU)-.5,(r-.565)*18.)));
    h=k;n=bump(n,h*step(r,.7),.006);ro+=.12*min(k,1.)*step(r,.7);c*=1.-.25*min(k,1.)*step(r,.7);
  }else if(uP==3){ // walnut
    vec2 q=wp.xy*vec2(1.2,9.);float w=fb(q+fb(q*.6)*2.);float g=fract(w*5.);c=mix(uCol,uCol2,g*.55+.35*ns(wp.xy*vec2(6.,90.)));n=bump(n,g,.002);
  }else if(uP==4){ // lacquer with gold veins
    vec2 q=uv*uQ.xy+uQ.zw;float w=fb(q+vec2(fb(q*1.3+4.)*2.2,fb(q+9.)*2.));float v=smoothstep(.028,.0,abs(w-.5))+.7*smoothstep(.012,.0,abs(w-.62));v=min(v,1.);c=mix(c,G,v);me=v;ro=mix(uMat.y,.25,v);
  }else if(uP==5){vec4 t=texture(uTex,uv);c=pow(t.rgb,vec3(2.2));if(uQ.x>0.){float ink=1.-smoothstep(.1,.45,t.r);me=mix(me,0.,ink);ro=mix(ro,.5,ink);}
  }else if(uP==6){ // abaya: gold embroidery at the front opening and hem
    float x=(uv.x-.25)*uQ.x;float d=abs(x);float e=line(d-.10,.012)+line(d-.42,.012);
    vec2 q=vec2((d-.26)/.13,fract(uv.y*uQ.y)*2.-1.);float a=atan(q.y,q.x),r=length(q);e+=(1.-smoothstep(-.05,.05,r-.5-.4*abs(cos(a*2.5))))*step(.15,r);
    float hm=uv.y>.93?1.:0.;vec2 w=vec2(fract(uv.x*46.)*2.-1.,(uv.y-.965)/.022);e+=hm*(1.-smoothstep(-.06,.06,length(w)-.45-.4*abs(cos(atan(w.y,w.x)*2.))));
    e=min(e,1.)*step(uv.y,1.);c=mix(c,G,e);me=e;ro=mix(ro,.32,e);n=bump(n,e,.006);sheen=.5*(1.-e);
  }else if(uP==7){vec2 q=vec2(uv.x*uQ.x+uv.y*uQ.y,uv.x*uQ.x-uv.y*uQ.y);vec2 f=abs(fract(q)-.5);float h=sqrt(max(0.,(.5-max(f.x,f.y))*2.));n=bump(n,h,.035);c*=.55+.45*smoothstep(0.,.35,h);
  }else if(uP==8){float w=sin(wp.y*900.)*.5;sheen=1.;c*=.94+.06*fb(uv*vec2(8.,200.));
  }else if(uP==9){ // knit
    vec2 q=uv*uQ.xy;float r=floor(q.y),fx=fract(q.x)-.5,y=fract(q.y);float st=abs(fract(q.y+abs(fx)*1.6)-.5);float h=(1.-smoothstep(.0,.5,st))*(1.-pow(abs(abs(fx)-.25)*4.,2.)*.8);n=bump(n,h,.02);c*=.45+.7*h;sheen=.4;
  }else if(uP==10){float r=uv.y*uQ.x+uv.x;float h=abs(fract(r)-.5)*2.;c*=.35+.75*smoothstep(.0,.6,h);n=bump(n,h,.01);sheen=.5;
  }else if(uP==12){ // bridal embroidery on satin
    vec2 g=uv*uQ.xy;g.x+=.5*mod(floor(g.y),2.);vec2 q=fract(g)*2.-1.;float a=atan(q.y,q.x),r=length(q),e=(1.-smoothstep(-.05,.05,r-.34-.34*abs(cos(a*2.5))))*step(.1,r);
    e*=smoothstep(.15,.95,uv.y+.25*h2(floor(g)));c=mix(c,G,e);me=e;ro=mix(ro,.3,e);n=bump(n,e,.008);sheen=1.-e;
  }else if(uP==13){ // velvet turntable
    sheen=.8;c*=.8+.25*fb(wp.xz*22.);}
  vec3 R=reflect(-V,n);float nv=max(dot(n,V),0.),sh=shade();
  vec3 L=normalize(vec3(-.55,.95,.6));float nl=max(dot(n,L),0.);
  if(al<.99){ // glass
    vec3 f=n;if(uP==11){vec2 q=uv*uQ.xy;f=bump(n,abs(fract(q.x+q.y)-.5)+abs(fract(q.x-q.y)-.5),uQ.z);}
    float F=.04+.96*pow(1.-max(dot(f,V),0.),4.);vec3 r=env(reflect(-V,f),.02),t=vec3(env(refract(-V,f,.70),.05).r,env(refract(-V,f,.68),.05).g,env(refract(-V,f,.66),.05).b);
    vec3 k=r*(F+.10)+t*.30*c;float a=clamp(al+F*.7,0.,1.);o=vec4(pow(aces(k),vec3(1./2.2)),a);return;}
  vec3 f0=mix(vec3(.04),c,me),F=f0+(max(vec3(1.-ro),f0)-f0)*pow(1.-nv,5.);
  vec3 irr=mix(uBg*.35+.05,uBg*.5+vec3(.36,.35,.36),n.y*.5+.5);
  vec3 dif=c*(1.-me)*(irr+uKey*nl*sh*1.35);
  float occ=mix(.45,1.,sh)*mix(.7,1.,smoothstep(-1.,.2,n.y));
  vec3 k=dif*ao+env(R,ro)*F*mix(1.,occ,.7);
  if(cc>0.)k+=env(R,.03)*(.04+.7*pow(1.-nv,5.))*cc*occ;
  if(sheen>0.){vec3 H=normalize(L+V);float an=pow(max(0.,1.-abs(dot(n,H)-.93)*3.),3.);k+=c*sheen*(pow(1.-nv,3.)*.9+an*.9*sh);}
  o=vec4(pow(aces(k*1.06),vec3(1./2.2)),1);}`;
const BV=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,.9999,1);}`;
const BF=`#version 300 es
precision highp float;out vec4 o;uniform vec2 uR,uC;uniform float uT,uS;uniform vec3 uBg;
${NOISE}
float H(vec2 p){p=mat2(.82,-.57,.57,.82)*p;p+=.55*vec2(sin(p.y*.9+uT*.10+uS*.5),sin(p.x*.7-uT*.08));p+=.22*vec2(sin(p.y*2.3+1.7),sin(p.x*1.9+uT*.06));p+=.07*sin(p.yx*5.1+p.xy*2.+uT*.12);
  float a=sin(p.x*3.1+.6*sin(p.y*1.3));return (a*.5+.5)*(a*.5+.5)*.62+.16*sin(p.x*7.3+p.y*1.1+1.4*sin(p.y*.8))+.05*sin(p.x*15.+p.y*2.);}
void main(){vec2 p=(gl_FragCoord.xy-.5*uR)/min(uR.x,uR.y)*2.;p.y-=uS*.45;float e=.012,h=H(p);
  vec3 n=normalize(vec3(h-H(p+vec2(e,0)),h-H(p+vec2(0,e)),e*2.6));
  vec3 L=normalize(vec3(-.5,.6,.65));float d=max(dot(n,L),0.),s=pow(max(dot(n,normalize(L+vec3(0,0,1))),0.),14.),r=pow(1.-n.z,2.);
  vec3 c=uBg*(.05+.52*d*d)+uBg*s*.75+(uBg*.5+.03)*r*.25;
  vec2 q=(gl_FragCoord.xy/uR-uC)*vec2(uR.x/uR.y,1.);c*=mix(1.15,.42,smoothstep(.1,.95,length(q)));
  c+=(h2(gl_FragCoord.xy)-.5)*.006;o=vec4(pow(aces(max(c,0.)),vec3(1./2.2)),1);}`;
const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))console.error(gl.getProgramInfoLog(p));const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a]=gl.getUniformLocation(p,a)}return{p,u}};
const main=prog(VS,FS), back=prog(BV,BF), dep=prog(VS,`#version 300 es
precision lowp float;void main(){}`);
/* ---------- shadow map ---------- */
const SM=1024,stx=gl.createTexture(),sfb=gl.createFramebuffer();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,stx);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,SM,SM);
for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
gl.bindFramebuffer(gl.FRAMEBUFFER,sfb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,stx,0);gl.drawBuffers([gl.NONE]);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
const lightVP=c=>{const f=norm([-.55,.95,.6]),x=norm(cross([0,1,0],f)),y=cross(f,x),s=1/2.7,z=1/5,d=v=>v[0]*c[0]+v[1]*c[1]+v[2]*c[2];
  return new Float32Array([x[0]*s,y[0]*s,-f[0]*z,0,x[1]*s,y[1]*s,-f[1]*z,0,x[2]*s,y[2]*s,-f[2]*z,0,-d(x)*s,-d(y)*s,d(f)*z,1])};
/* ---------- textures drawn in 2D ---------- */
const tex=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);const a=gl.getExtension('EXT_texture_filter_anisotropic');if(a)gl.texParameterf(gl.TEXTURE_2D,a.TEXTURE_MAX_ANISOTROPY_EXT,8);return t};
const ribbonT=tex(2048,360,(x,w,h)=>{const g=x.createLinearGradient(0,0,w,0);[[0,'#c98f45'],[.12,'#e9c98d'],[.4,'#fff3da'],[.6,'#fff3da'],[.88,'#e9c98d'],[1,'#c98f45']].forEach(a=>g.addColorStop(...a));x.fillStyle=g;x.fillRect(0,0,w,h);x.fillStyle='#17120c';x.font='700 208px Montserrat,"Helvetica Neue",Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';const s='HASSANZADA',st=158;[...s].forEach((c,i)=>x.fillText(c,w/2+(i-4.5)*st,h/2+10));x.strokeStyle='#8a5a1e';x.lineWidth=8;x.strokeRect(-10,8,w+20,h-16)});
const faceT=tex(1024,1024,(x,w)=>{const c=w/2;x.fillStyle='#e8bd62';x.fillRect(0,0,w,w);x.translate(c,c);
  x.lineWidth=5;x.strokeStyle='#9c6d1d';for(let i=0;i<12;i++){x.save();x.rotate(i*PI/6);x.beginPath();x.ellipse(0,-170,58,130,0,0,T);x.fillStyle='#f3d893';x.fill();x.stroke();x.restore()}
  'XII I II III IV V VI VII VIII IX X XI'.split(' ').forEach((s,i)=>{x.save();x.rotate(i*PI/6);x.translate(0,-388);x.fillStyle='#fffdf8';x.beginPath();x.moveTo(-72,-88);x.quadraticCurveTo(0,-106,72,-88);x.lineTo(52,82);x.quadraticCurveTo(0,96,-52,82);x.closePath();x.fill();x.stroke();x.fillStyle='#101a38';x.font='700 104px "Times New Roman",Times,serif';x.textAlign='center';x.textBaseline='middle';x.scale(s.length>3?.52:s.length>2?.68:.85,1.15);x.fillText(s,0,2);x.restore()});
  x.beginPath();x.arc(0,0,58,0,T);x.fillStyle='#e8bd62';x.fill();x.stroke()});
/* ---------- materials: colour, [metal, rough, clearcoat, alpha], pattern ---------- */
const hex=s=>[1,3,5].map(i=>pow(parseInt(s.substr(i,2),16)/255,2.2));
const mat=(c,m,p=0,q=[0,0,0,0],x={})=>({c:typeof c=='string'?hex(c):c,m,p,q,...x});
const gold=mat([1,.70,.30],[1,.16,0,1]),goldS=mat([.98,.66,.27],[1,.32,0,1]),steel=mat([.90,.91,.93],[1,.10,0,1]);
const china=(a,b,n,rim=0)=>mat('#f7f3ee',[0,.35,1,1],1,[a,b,n,rim]),white=mat('#f7f3ee',[0,.35,1,1]);
const glass=(q=[0,0,0,0])=>mat([1,1,1],[0,.02,0,.09],q[0]?11:0,q);
const part=(m,t,L=M(),x={})=>({...up(m),t,L,...x});
/* ---------- the shop's diamond ---------- */
const diamond=()=>{const n=8,ring=(r,y,o=0)=>[...Array(n)].map((_,i)=>{const a=(i+o)*T/n;return[cos(a)*r,y,sin(a)*r]}),A=ring(.63,.36),B=ring(1,0),C=[0,-1.34,0],w=.026,bars=[],fac={P:[],N:[],U:[],I:[]};
  const tri=(a,b,c)=>{const k=fac.P.length/3,m=norm(cross(sub(b,a),sub(c,a)));fac.P.push(...a,...b,...c);fac.N.push(...m,...m,...m);fac.U.push(0,0,1,0,0,1);fac.I.push(k,k+1,k+2)};
  for(let i=0;i<n;i++){const j=(i+1)%n;bars.push(bar(A[i],A[j],w,8),bar(B[i],B[j],w,8),bar(A[i],B[i],w,8),bar(B[i],C,w,8),move(ball(w*1.35,10),...A[i]),move(ball(w*1.35,10),...B[i]));tri(A[i],A[j],B[i]);tri(A[j],B[j],B[i]);tri(B[i],B[j],C);tri(A[i],A[j],[0,.36,0])}
  bars.push(move(ball(.05,14),...C));return[join(bars),fac]};
const [dBars,dFac]=diamond();
const ribbon=surf(90,8,(u,v)=>{const x=(u-.5)*2.5,k=x/1.25;const y=-.56+.17*sin(k*2.6)+(v-.5)*.36;const z=.98-.42*k*k-(abs(k)>.8?pow((abs(k)-.8)*5,2)*.35:0);return[x,y,z]});
/* ---------- tea set ---------- */
const pot=join(lathe([[.02,0],[.27,0],[.3,.02],[.29,.06],[.44,.2],[.55,.42],[.50,.66],[.33,.82],[.27,.86],[.26,.88]],72,60)),potLid=lathe([[.285,.875],[.29,.9],[.25,.95],[.13,1.03],[.04,1.06],[.0,1.065]],48,24),knob=join(lathe([[.0,1.04],[.05,1.06],[.035,1.10],[.08,1.15],[.055,1.22],[.0,1.26]],28,24));
const spout=tube(v=>cr([[.42,.28,0],[.60,.34,0],[.72,.52,0],[.78,.74,0],[.90,.86,0]],v),v=>.125-.085*pow(v,.8),20,36),spTip=tube(v=>cr([[.86,.83,0],[.885,.85,0],[.91,.868,0]],v),.047,20,6);
const potH=tube(v=>cr([[-.36,.74,0],[-.60,.86,0],[-.82,.72,0],[-.80,.48,0],[-.62,.34,0],[-.47,.27,0]],v),v=>.033+.012*sin(v*PI),12,44);
const cupB=lathe([[.0,.03],[.10,.03],[.11,0],[.12,.03],[.19,.10],[.24,.22],[.265,.33],[.25,.33],[.22,.2],[.15,.09],[0,.06]],48,44),cupR=tube(v=>[.258*cos(v*T),.332,.258*sin(v*T)],.0085,8,48),cupH=tube(v=>cr([[.24,.28,0],[.36,.30,0],[.39,.2,0],[.31,.11,0],[.20,.12,0]],v),.017,10,28);
const tea=lathe([[.0,.27],[.232,.27]],40,2,null,1),sauc=lathe([[0,.0],[.17,0],[.19,.015],[.33,.045],[.40,.07],[.405,.076],[.33,.06],[.18,.028],[0,.02]],64,40),saucR=tube(v=>[.402*cos(v*T),.074,.402*sin(v*T)],.008,8,56);
const plate=lathe([[0,0],[.5,0],[.56,.02],[.78,.07],[.92,.10],[.925,.108],[.78,.085],[.57,.04],[.5,.025],[0,.02]],96,60),plateR=tube(v=>[.922*cos(v*T),.105,.922*sin(v*T)],.011,8,80);
const chP=china(.42,.13,12),chL=china(.42,.24,9),chC=china(.42,.07,9),chS=china(.66,.075,14),chPl=china(.66,.075,22);
const teapot=(L)=>[part(pot,chP,L),part(potLid,chL,L),part(knob,gold,L),part(spout,white,L),part(spTip,gold,L),part(potH,gold,L)];
const cup=(L,t='#7a2c08')=>[part(cupB,chC,L),part(cupR,gold,L),part(cupH,gold,L),part(tea,mat(t,[0,.08,1,1]),L),part(sauc,chS,L),part(saucR,gold,L)];
/* ---------- clock ---------- */
const scroll=(x,y,s,f=1,k=1)=>tube(v=>{const a=v*2.1*T*.8,r=s*(1-.82*v);return[x+f*(r*cos(a)-s),y+k*r*sin(a),0]},v=>.026*(1-.45*v),8,54);
const col=(x,z)=>{const g=lathe([[.0,.16],[.085,.16],[.085,1.42],[0,1.42]],6,3,null,1);return move(g,x,0,z)};
const capP=[[.0,1.40],[.10,1.40],[.115,1.43],[.085,1.47],[.11,1.52],[.12,1.55],[.07,1.58],[.05,1.62],[.085,1.68],[.06,1.75],[.03,1.80],[.045,1.84],[.02,1.92],[0,1.99]],footP=[[.13,.06],[.13,.09],[.10,.12],[.115,.15],[.10,.18],[.085,.22],[.0,.22]],midP=[[.086,.78],[.112,.80],[.112,.84],[.086,.86]];
const pos4=[[-.66,.2],[.66,.2],[-.66,-.2],[.66,-.2]];
const clockGold=join(pos4.map(([x,z])=>[move(lathe(capP,22,60),x,0,z),move(lathe(footP,22,24),x,0,z),move(lathe(midP,22,10),x,0,z)]).flat(),
  tube(v=>[.455*cos(v*T),1.22+.455*sin(v*T),.10],.05,14,90),tube(v=>[.385*cos(v*T),1.22+.385*sin(v*T),.135],.02,10,80),
  [...Array(44)].map((_,i)=>{const a=i*T/44;return move(ball(.027,8),.505*cos(a),1.22+.505*sin(a),.10)}),
  [1,-1].map(f=>[scroll(f*.0,1.86,.14,-f),scroll(f*.02,2.06,.10,-f,1),scroll(f*.03,.62,.15,-f,-1),scroll(f*.30,.70,.11,-f,1),scroll(f*.62,1.72,.09,f,1),scroll(f*.62,.72,.08,f,-1)]).flat(),
  move(lathe([[0,1.68],[.05,1.70],[.13,1.82],[.09,1.88],[.12,1.93],[.05,1.98],[.03,2.06],[.075,2.13],[.04,2.22],[0,2.34]],26,60),0,0,0),
  bar([-.66,.86,.2],[-.42,1.05,.1],.02,8),bar([.66,.86,.2],[.42,1.05,.1],.02,8),bar([-.66,1.47,-.2],[.66,1.47,-.2],.022,8));
const slab=(w,h,d,y)=>surf(64,12,(u,v)=>{const a=u*T,p=8,c=cos(a),s=sin(a),r=pow(pow(abs(c),p)+pow(abs(s),p),-1/p),q=[0,1,1.012,1.012,1,0],yy=[0,0,.12,.88,1,1],x=ln(q.map((e,i)=>[e,yy[i]]),v);return[c*r*x[0]*w,y+x[1]*h,s*r*x[0]*d]});
const drum=lathe([[0,-.1],[.46,-.1],[.46,.1]],72,4,null,1),face=surf(72,2,(u,v)=>[v*.40*cos(u*T),v*.40*sin(u*T),0]);
face.U=face.P.reduce((a,p,i)=>{if(i%3<2)a.push(p/.8+.5);return a},[]);
const hand=(l,w)=>join(surf(8,20,(u,v)=>{const k=w*(.35+sin(min(v*1.15,1)*PI)*.9)*(1-v*.6);return[cos(u*T)*k,v*l-.04,sin(u*T)*.008]}),lathe([[0,0]],3,1));
const hb=(l,w)=>surf(8,24,(u,v)=>{const k=w*(.4+abs(sin(v*PI*1.6))*.9)*(1-v*.55);return[cos(u*T)*k,v*l-.05,sin(u*T)*.008]});
const pend=join(bar([0,0,0],[0,-.62,0],.011,8),surf(36,18,(u,v)=>[.13*sin(v*PI)*cos(u*T),-.70+.13*sin(v*PI)*sin(u*T),.035*cos(v*PI)]),tube(v=>[.13*cos(v*T),-.70+.13*sin(v*T),0],.016,8,40));
/* ---------- trays ---------- */
const sup=(ax,az,p)=>a=>{const c=cos(a),s=sin(a),r=pow(pow(abs(c),p)+pow(abs(s),p),-1/p);return[r*ax,r*az]};
const trayP=[[0,0],[.35,0],[.70,.0],[.80,.015],[.90,.06],[.99,.085],[1,.09]];
const roundT=lathe(trayP,120,50),beads=(ax,az,p,n,r,y=.095)=>join([...Array(n)].map((_,i)=>{const a=i*T/n,m=sup(ax,az,p)(a);return move(ball(r,9),cos(a)*m[0]*1.01,y,sin(a)*m[1]*1.01)}));
const loop=(ax,az,p,r,y=.09)=>tube(v=>{const a=v*T,m=sup(ax,az,p)(a);return[cos(a)*m[0],y,sin(a)*m[1]]},r,10,140);
const grip=(x,f)=>tube(v=>{const a=(v-.5)*PI;return[x+f*.17*cos(a),.10+.05*cos(a),.24*sin(a)]},v=>.024+.012*sin(v*PI),10,36);
const rectT=lathe([[0,0],[.86,0],[.90,.01],[.93,.13],[.99,.15],[1,.14],[.97,.0]],120,40,(a)=>sup(1.02,.66,9)(a),1);
const flatUV=(m,sx,sz)=>{m.U=m.P.reduce((a,p,i)=>{if(i%3==0)a.push(p*sx+.5);if(i%3==2)a.push(p*sz+.5);return a},[]);return m};
/* ---------- thermos and glasses ---------- */
const jug=lathe([[0,0],[.30,0],[.315,.03],[.31,.10],[.345,.26],[.33,.62],[.255,.95],[.215,1.10],[.215,1.16]],96,70,(a,v)=>{const k=1+.022*pow(abs(sin(a*9)),1.0)*sin(min(max((v-.22)/.62,0),1)*PI);return[k,k]}),
 jugG=join(lathe([[.318,.0],[.332,.015],[.332,.07],[.318,.09]],64,14),lathe([[.218,1.08],[.236,1.10],[.236,1.15],[.222,1.17]],64,14),move(ball(.045,14),0,1.40,0),tube(v=>cr([[-.19,1.22,0],[-.40,1.24,0],[-.52,1.02,0],[-.47,.66,0],[-.325,.46,0]],v),v=>.03+.01*sin(v*PI),12,44)),
 jugL=lathe([[.222,1.16],[.225,1.24],[.17,1.31],[.06,1.35],[0,1.355]],56,24),jugS=surf(24,16,(u,v)=>{const a=(u-.5)*1.5,r=.21+v*.13*pow(cos(a*1.0),3);return[r*cos(a),1.06+v*.15,r*sin(a)*(1-.35*v)]});
const tumO=lathe([[0,0],[.15,0],[.165,.02],[.175,.2],[.195,.42]],48,30),tumI=lathe([[0,.06],[.14,.06],[.18,.42],[.195,.42]],48,20);
/* ---------- fashion ---------- */
const fold=(a,v)=>{const k=pow(max(0,(v-.36)/.64),1.25);return 1+k*(.10*sin(a*11+sin(v*3)*.8)+.05*sin(a*19+2.))};
const abaya=lathe([[.10,1.98],[.16,1.955],[.34,1.86],[.33,1.70],[.31,1.52],[.29,1.36],[.34,1.12],[.42,.82],[.51,.5],[.60,.2],[.66,.05]],160,110,(a,v)=>{const s=v<.25?1:1,k=fold(a,v);return[k*(1.08-.05*v),k*(.66+.30*v)]});
const sleeve=f=>surf(48,60,(u,v)=>{const p=cr([[.24,1.84,0],[.37,1.70,.01],[.46,1.45,.05],[.53,1.18,.10],[.58,.94,.16]],v),r=(.105+.10*v*v)*(1+.13*v*sin(u*T*6+v*2)),a=u*T;return[f*(p[0]+r*cos(a)*.8),p[1]+r*cos(a)*.32,p[2]+r*sin(a)]});
const cuff=f=>tube(v=>{const r=.205*(1+.13*sin(v*T*6+2)),a=v*T;return[f*(.58+r*cos(a)*.8),.945+r*cos(a)*.32,.16+r*sin(a)]},.014,8,90);
const neck=lathe([[.105,1.95],[.09,2.03],[.085,2.10],[.10,2.13],[.05,2.17],[.045,2.20],[.07,2.24],[.0,2.30]],32,40);
const bagF=(u,v)=>{const a=u*T,b=(v-.5)*PI,q=(x,e)=>Math.sign(x)*pow(abs(x),e),y=q(sin(b),.45),c=q(cos(b),.35),t=1.0-.12*(y*.5+.5);return[.40*c*q(cos(a),.5)*t,.27+.25*y,.15*c*q(sin(a),.7)*(1-.45*(y*.5+.5))]};
const bag=surf(64,40,bagF),bagUV=(bag.U=bag.P.reduce((a,p,i)=>{if(i%3<2)a.push(p);return a},[])),bagH=join([.05,-.05].map(z=>tube(v=>{const a=v*PI;return[.21*cos(a),.50+.26*sin(a),z]},.0165,10,40)),[...Array(4)].map((_,i)=>move(ball(.026,10),i%2?.21:-.21,.505,i<2?.05:-.05)),surf(28,8,(u,v)=>{const a=u*T;return[.055*cos(a)*sin(v*PI),.40+.045*sin(a)*sin(v*PI),.135+.018*-cos(v*PI)]}),lathe([[0,0]],3,1));
/* ---------- fabrics ---------- */
const cloth=(w,h)=>surf(90,60,(u,v)=>[(u-.5)*w,-v*h,0]),clA=cloth(.62,1.92),clB=cloth(.98,2.02);
const roll=join(tube(v=>[(v-.5)*1.5,0,0],.17,40,2)),rollE=join([-1,1].map(f=>surf(48,2,(u,v)=>[f*.75,v*.17*cos(u*T),v*.17*sin(u*T)]))),core=bar([-.80,0,0],[.80,0,0],.035,14);
const rail=join(bar([-1.55,2.2,-.15],[1.55,2.2,-.15],.028,16),[-1,1].map(f=>[move(ball(.06,16),f*1.57,2.2,-.15),bar([f*1.42,.05,-.15],[f*1.42,2.2,-.15],.024,14),move(lathe([[.17,0],[.17,.03],[.05,.06],[.03,.1]],28,12),f*1.42,0,-.15)]).flat());
const satin=(c,q=8,x=[0,0,0,0])=>mat(c,[0,.34,0,1],q,x);
const cen=satin('#c9a7b4');
/* ---------- groups ---------- */
const plinth=[part(lathe([[0,0],[1.60,0],[1.66,-.02],[1.68,-.06],[1.68,-.16],[1.6,-.2]],120,30,null,1),mat([.3,.3,.3],[0,.8,0,1],13,[0,0,0,0],{bg:1})),part(join(tube(v=>[1.685*cos(v*T),-.045,1.685*sin(v*T)],.018,8,140),tube(v=>[1.685*cos(v*T),-.17,1.685*sin(v*T)],.018,8,140)),gold)];
const now=()=>{const d=new Date();return d.getHours()%12*3600+d.getMinutes()*60+d.getSeconds()+d.getMilliseconds()/1000};
const G=[
 {bg:'#6b1c4e',s:1.42,y:.18,float:1,parts:[part(dBars,gold),part(ribbon,mat([1,1,1],[.25,.32,0,1],5,[0,0,0,0],{tex:ribbonT}),M(),{fix:1}),...teapot(M(0,-.33,0,0,0,.56)).map(p=>({...p,spin:-1.7})),part(dFac,glass())]},
 {bg:'#24386f',s:.98,y:-1.2,parts:[...plinth,part(join(slab(.95,.07,.42,0)),gold),part(slab(.88,.05,.37,.07),mat('#fbfaf7',[0,.2,1,1],4,[2.2,2.2,3,1])),
   part(clockGold,gold,M(0,.06)),part(drum,goldS,M(0,1.28,0,0,PI/2)),part(face,mat([1,1,1],[.55,.35,.5,1],5,[1,0,0,0],{tex:faceT}),M(0,1.28,.115)),
   part(hb(.33,.026),mat('#0d1020',[0,.3,1,1]),M(),{an:t=>M(0,1.28,.150,0,0,1,-now()/3600*T/12*1)}),part(hb(.22,.032),mat('#0d1020',[0,.3,1,1]),M(),{an:t=>M(0,1.28,.140,0,0,1,-now()/43200*T)}),
   part(pend,gold,M(),{an:t=>M(0,.86,.02,0,0,.82,.13*sin(t*2.6))}),...pos4.map(([x,z])=>part(col(x,z),glass([3,9,.03,0]),M(0,.06)))]},
 {bg:'#8c2a50',s:1.1,y:-.92,parts:[...plinth,...teapot(M(-.22,0,-.12,-.35,0,1.12)),...cup(M(.88,0,.42,-.6)),...cup(M(-.98,0,.68,2.6)),...cup(M(.12,0,1.04,-1.0)),
   part(plate,chPl,M(.52,.94,-.92,-.12,PI/2-.2,1)),part(plateR,gold,M(.52,.94,-.92,-.12,PI/2-.2,1))]},
 {bg:'#145a55',s:1.08,y:-.95,parts:[...plinth,
   part(roundT,mat([.90,.91,.93],[1,.10,0,1],2),M(-.50,1.02,-.60,.22,PI/2-.2,1)),part(join(beads(1,1,2,72,.036),loop(1,1,2,.022,.08),grip(1.0,1),grip(-1.0,-1)),gold,M(-.50,1.02,-.60,.22,PI/2-.2,1)),
   part(flatUV(rectT,1/2,1/2),mat('#08080a',[0,.42,.12,1],4,[4,4,1,2]),M(.72,.62,-.12,-.30,PI/2-.24,.86)),part(loop(1.02,.66,9,.022,.148),gold,M(.72,.62,-.12,-.30,PI/2-.24,.86)),
   part(rectT,mat('#8a4d22',[0,.4,.5,1],3,[0,0,0,0],{c2:hex('#3c1a08')}),M(-.42,.03,.80,.16,0,.66)),part(join(grip(.98,1),grip(-.98,-1)),gold,M(-.42,.03,.80,.16,0,.66)),
   ...[[-.72,.78],[-.40,.92],[-.12,.70]].flatMap(([x,z])=>[part(tumO,glass([10,5,.05,0]),M(x,.06,z,0,0,.72)),part(tumI,glass(),M(x,.06,z,0,0,.72))])]},
 {bg:'#9c4238',s:1.12,y:-.86,parts:[...plinth,...[['#f6f2ec',-.02,-.10,-.35,1.2],['#55606f',-.94,-.02,-.1,1.02],['#c9a48c',.90,-.12,-.75,1.08]].flatMap(([c,x,z,r,s])=>{const L=M(x,0,z,r,0,s);return[part(jug,mat(c,[0,.3,1,1]),L),part(jugG,gold,L),part(jugL,mat(c,[0,.3,1,1]),L),part(jugS,mat(c,[0,.3,1,1]),L)]}),
   ...[[-.52,.82],[-.05,.98],[.44,.84]].flatMap(([x,z])=>[part(tumO,glass([10,5,.05,0]),M(x,0,z)),part(tumI,glass(),M(x,0,z))])]},
 {bg:'#80633f',s:.98,y:-1.16,parts:[...plinth,part(abaya,mat('#17131a',[0,.5,0,1],6,[9,24,0,0]),M(-.28,.02,-.1,0)),part(join(sleeve(1),sleeve(-1)),mat('#17131a',[0,.5,0,1],13),M(-.28,.02,-.1)),part(join(cuff(1),cuff(-1)),gold,M(-.28,.02,-.1)),part(neck,gold,M(-.28,.02,-.1)),
   part(bag,mat('#8c1d3f',[0,.33,.8,1],7,[7,7,0,0]),M(.86,.0,.62,-.35,0,1.02)),part(bagH,gold,M(.86,.0,.62,-.35,0,1.02))]},
 {bg:'#47306f',s:.98,y:-1.14,parts:[...plinth,part(rail,gold),
   part(clA,satin('#1d2f74'),M(-1.12,2.2,-.15),{cloth:[.055,17,1]}),part(clA,satin('#f3e9dc',12,[7,16,0,0]),M(1.12,2.2,-.15),{cloth:[.055,15,4]}),part(clB,cen,M(0,2.2,-.12),{cloth:[.075,13,2.2]}),
   ...[['#0f5b4c',-.30,.17,.72,.12,10],['#d9b26a',.36,.17,1.06,-.06,10]].flatMap(([c,x,y,z,r])=>{const L=M(x,y,z,r);return[part(roll,satin(c),L),part(rollE,satin(c,10,[9,0,0,0]),L),part(core,mat('#e9e2d6',[0,.7,0,1]),L)]}),
   ...(()=>{const L=M(.02,.48,.86,.04);return[part(roll,satin('#efe6e2',9,[40,60,0,0]),L),part(rollE,satin('#efe6e2',10,[9,0,0,0]),L),part(core,mat('#e9e2d6',[0,.7,0,1]),L)]})()]}
];
G.forEach(g=>g.b=hex(g.bg));
window.setSatin=c=>{cen.c=hex(c);dirty=true};
/* ---------- view, scroll, drag ---------- */
const wideQ=matchMedia("(min-width:900px),(min-width:600px) and (max-height:500px)");let wide=false,W=0,H=0,dpr=1,off=[0,0],dist=10,dirty=true,yaw=0,vy=0,drag=null,S=0,tops=[],endY=0;
const secs=[...document.querySelectorAll('[data-g]')];
 // on short phones the diamond shrinks to stay between the header and the shop name
const fitHero=()=>{const g=G[0];g.s=1.42;g.y=.18;const h=document.querySelector('#home h1');if(wide||!h)return;
  const px=H/2/Math.tan(.24)/dist,free=h.offsetTop-70,k=min(1,free/(2.75*px));if(k<1){g.s=1.42*k;g.y=(H*(1-off[1])/2-70-free/2)/px+.70*k}};
const size=()=>{W=cv.clientWidth;H=cv.clientHeight;dpr=min(devicePixelRatio||1,W<700?2:1.6);cv.width=W*dpr;cv.height=H*dpr;wide=wideQ.matches;
  off=wide?[.40,-.02]:[0,.36];const asp=W/H,f=1/Math.tan(.24),need=wide?1.95:1.86; // half extents to fit
  dist=wide?max(f*need/ .86,f*1.9/(asp*.58)):max(f*1.62/.56,f*need/asp);
  fitHero();tops=secs.map(s=>s.offsetTop);const l=secs[secs.length-1];endY=l.offsetTop+l.offsetHeight;dirty=true};
addEventListener('resize',size);new ResizeObserver(size).observe(document.body);document.fonts&&document.fonts.ready.then(size);
const target=()=>{const y=scrollY;let i=0;while(i<tops.length-1&&y>=tops[i+1])i++;if(i==tops.length-1)return i;const f=(y-tops[i])/(tops[i+1]-tops[i]),t=min(max((f-.22)/.6,0),1);return i+t*t*(3-2*t)};
const hero=document.getElementById('stage');
hero.addEventListener('pointerdown',e=>{if(e.target.closest('a,button'))return;drag=[e.clientX,yaw];});
addEventListener('pointermove',e=>{if(!drag)return;const d=(e.clientX-drag[0])*.009,n=drag[1]+d;vy=n-yaw;yaw=n;dirty=true});
for(const k of['pointerup','pointercancel'])addEventListener(k,()=>drag=null);
document.addEventListener('keydown',e=>{if(e.target.matches('input'))return;if(e.key=='ArrowLeft')vy=-.09;if(e.key=='ArrowRight')vy=.09});
const persp=a=>{const f=1/Math.tan(.24),n=1,r=40;return new Float32Array([f/a,0,0,0,0,f,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0])};
const I4=M();
const draw=(g,L,t,pr,VP,LV,pass)=>{const u=pr.u;for(const p of g.parts){const gls=p.t.m[3]<.99;if(pass==0&&gls||pass==1&&gls||pass==2&&!gls)continue;
  let m=p.an?p.an(t):p.L;if(p.spin)m=mul(M(0,0,0,L.y*p.spin),m);m=mul(p.fix?L.f:L.m,m);
  gl.uniformMatrix4fv(u.uM,false,m);gl.uniform4f(u.uCloth,...(p.cloth||[0,0,0]),0);
  if(pass){const k=p.t;gl.uniform3fv(u.uCol,k.bg?g.b.map(x=>x*.5+.008):k.c);gl.uniform3fv(u.uCol2,k.c2||k.c);gl.uniform4fv(u.uMat,k.m);gl.uniform4fv(u.uQ,k.q);gl.uniform1i(u.uP,k.p);if(k.tex){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,k.tex)}}
  gl.bindVertexArray(p.va);gl.drawElements(gl.TRIANGLES,p.n,gl.UNSIGNED_INT,0)}};
let last=0,T0=0,frames=0;
const frame=ms=>{requestAnimationFrame(frame);const dt=min((ms-last)/1000,.05);last=ms;
  if(document.hidden||scrollY>endY)return;
  const goal=target(),old=S;S+=(goal-S)*(still||!frames?1:1-pow(.0008,dt));if(abs(goal-S)<1e-4)S=goal;
  if(!drag){yaw+=vy;vy*=.93;if(abs(vy)<.0004)vy=0}
  if(still){if(!dirty&&S==old&&!vy)return}else T0+=dt;
  dirty=false;frames++;const t=T0;
  const i0=min(S|0,G.length-1),i1=min(i0+1,G.length-1),f=S-i0,bg=G[i0].b.map((a,k)=>a+(G[i1].b[k]-a)*f);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.useProgram(back.p);gl.uniform2f(back.u.uR,cv.width,cv.height);gl.uniform2f(back.u.uC,.5+off[0]/2,.5+off[1]/2);gl.uniform1f(back.u.uT,t);gl.uniform1f(back.u.uS,scrollY/H);gl.uniform3fv(back.u.uBg,bg);gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.DEPTH_TEST);
  const pit=.13,cam=[0,sin(pit)*dist,cos(pit)*dist],view=new Float32Array([1,0,0,0,0,cos(pit),sin(pit),0,0,-sin(pit),cos(pit),0,0,0,-dist,1]),VP=mul(persp(W/H),view);
  G.forEach((g,i)=>{const d=i-S;if(abs(d)>.97)return;const a=d*1.25,R=wide?6:4.6,x=sin(a)*R,z=(cos(a)-1)*R*1.25,sway=still?-.25:g.float?t*.35:sin(t*.45)*.34-.12;
    const y=g.y+(g.float&&!still?sin(t*1.1)*.05:0),ry=sway+yaw+d*2.2,L={m:M(x,y,z,ry,g.float?.10:0,g.s),f:M(x,y,z,g.float?sin(t*.6)*.10+yaw*.0:0,0,g.s),y:ry},c=[x,y+(g.float?0:1)*g.s,z],LV=lightVP(c);
    gl.bindFramebuffer(gl.FRAMEBUFFER,sfb);gl.viewport(0,0,SM,SM);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(dep.p);gl.uniformMatrix4fv(dep.u.uVP,false,LV);if(dep.u.uOff)gl.uniform2f(dep.u.uOff,0,0);gl.uniform1f(dep.u.uT,t);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(2,3);draw(g,L,t,dep,LV,LV,0);gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);const u=main.u;gl.useProgram(main.p);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,stx);gl.uniform1i(u.uSh,1);gl.uniform1i(u.uTex,0);
    gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniformMatrix4fv(u.uL,false,LV);gl.uniform2fv(u.uOff,off);gl.uniform1f(u.uT,t);gl.uniform3fv(u.uCam,cam);gl.uniform3fv(u.uBg,g.b);gl.uniform3f(u.uKey,1,.95,.88);
    draw(g,L,t,main,VP,LV,1);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);draw(g,L,t,main,VP,LV,2);gl.depthMask(true);gl.disable(gl.BLEND)});
  if(frames==2)cv.classList.add('on')};
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();document.documentElement.classList.add('nogl')});
size();requestAnimationFrame(frame);
}}
