// The Cartographer's Vault — real-time WebGL 3D brick room.
// Perspective interior, glossy ABS plastic shading (lambert + specular + rim),
// volumetric-feel light cones, articulated fluid minifig. No library, no network.
const VS=`attribute vec3 p;attribute vec3 n;uniform mat4 mvp;uniform mat4 mdl;
varying vec3 vN;varying vec3 vW;varying vec2 vS;
void main(){vec4 w=mdl*vec4(p,1.);vW=w.xyz;vN=mat3(mdl)*n;vec4 cp=mvp*vec4(p,1.);vS=cp.xy/cp.w;gl_Position=cp;}`;
const FS=`precision highp float;varying vec3 vN;varying vec3 vW;varying vec2 vS;
uniform vec3 col;uniform vec3 emis;uniform float spec;uniform float alpha;
uniform vec3 cam;uniform float flick;uniform float mat;uniform float rough;
float hash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec3 albedo(vec3 base,vec3 P,vec3 N){
 vec2 uv=abs(N.z)>.55?P.xy:(abs(N.x)>.55?P.zy:P.xz);
 if(mat>0.5&&mat<1.5){ // wood grain
  float g=noise(vec2(uv.x*26.,uv.y*2.5))*.5+noise(uv*9.)*.3+sin(uv.x*40.+noise(uv*4.)*7.)*.1;
  return base*(.84+g*.3);}
 if(mat>1.5&&mat<2.5){ // brushed metal
  float g=noise(vec2(uv.x*160.,uv.y*6.));
  return base*(.82+g*.36);}
 if(mat>2.5&&mat<3.5){ // wallpaper damask-ish + grime
  float d=sin(uv.x*9.4)*sin(uv.y*9.4);float sp=noise(uv*34.);
  return base*(.95+d*.04+sp*.05);}
 if(mat>3.5&&mat<4.5){ // floor planks
  float row=floor(P.z*1.45);float seam=smoothstep(.0,.035,fract(P.z*1.45))*smoothstep(1.,.965,fract(P.z*1.45));
  float joint=smoothstep(.0,.02,fract(P.x*.42+row*.37))*smoothstep(1.,.98,fract(P.x*.42+row*.37));
  float g=noise(vec2(P.x*2.2,P.z*26.));
  return base*(.62+g*.5)*mix(.45,1.,seam*joint);}
 if(mat>4.5&&mat<5.5){ // fabric weave
  float w=sin(uv.x*220.)*sin(uv.y*220.);
  return base*(.92+w*.09+noise(uv*18.)*.12);}
 if(mat>5.5){ // paper / chart
  return base*(.94+noise(uv*26.)*.1);}
 return base*(.97+noise(uv*60.)*.05); // glossy ABS micro-speckle
}
vec3 light(vec3 P,vec3 N,vec3 V,vec3 lp,vec3 lc,float att){
 vec3 L=lp-P;float d=length(L);L/=d;
 float dif=max(dot(N,L),0.)/(1.+att*d*d);
 vec3 H=normalize(L+V);float shin=mix(90.,10.,rough);
 float sp=pow(max(dot(N,H),0.),shin)*spec/(1.+att*d*d);
 float fres=pow(1.-max(dot(N,V),0.),5.);
 return lc*(dif+sp*(0.35+0.65*fres));}
void main(){vec3 N=normalize(vN);vec3 V=normalize(cam-vW);
 vec3 base=albedo(col,vW,N);
 vec3 c=base*.34;
 c+=base*light(vW,N,V,vec3(-1.1,2.7,.4),vec3(1.45,.92,.52)*flick,.13);
 c+=base*light(vW,N,V,vec3(-5.2,3.8,-2.4),vec3(.5,.68,1.1)*.95,.045);
 c+=base*light(vW,N,V,vec3(3.8,4.6,3.4),vec3(.95,1.,1.05)*.62,.028);
 c+=base*light(vW,N,V,vec3(4.4,3.4,-3.2),vec3(1.,.72,.4)*.5,.12);
 float rim=pow(1.-max(dot(N,V),0.),3.);
 c+=vec3(1.,.8,.48)*rim*.34;
 // ambient occlusion: darken near floor + corners
 float ao=mix(.55,1.,smoothstep(-.1,1.6,vW.y))*mix(.78,1.,smoothstep(6.6,4.6,abs(vW.x)));
 c*=ao;
 float fog=smoothstep(10.,18.,length(cam-vW));
 c=mix(c,vec3(.045,.065,.11),fog*.5);
 c=c/(c+.72)*1.42; // filmic-ish tonemap
 float lum=dot(c,vec3(.299,.587,.114));c=mix(vec3(lum),c,1.22);
 c*=1.-.38*smoothstep(.55,1.45,length(vS*vec2(.82,1.05)));
 c=pow(c,vec3(.94,.97,1.03));
 gl_FragColor=vec4(c+emis,alpha);}`;
// --- tiny mat4 ---
const I=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function mul(a,b){const o=new Array(16);for(let r=0;r<4;r++)for(let c=0;c<4;c++)
 o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}
const T=(x,y,z)=>{const m=I();m[12]=x;m[13]=y;m[14]=z;return m};
const Sc=(x,y,z)=>{const m=I();m[0]=x;m[5]=y;m[10]=z;return m};
const Rx=a=>{const m=I(),c=Math.cos(a),s=Math.sin(a);m[5]=c;m[6]=s;m[9]=-s;m[10]=c;return m};
const Ry=a=>{const m=I(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m};
const Rz=a=>{const m=I(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[1]=s;m[4]=-s;m[5]=c;return m};
function persp(fov,asp,n,f){const t=1/Math.tan(fov/2),m=new Array(16).fill(0);
 m[0]=t/asp;m[5]=t;m[10]=(f+n)/(n-f);m[11]=-1;m[14]=2*f*n/(n-f);return m}
function look(e,c,up){const z=norm(sub(e,c)),x=norm(cross(up,z)),y=cross(z,x);
 return[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
// --- geometry ---
function geom(pos,nor){return{pos:new Float32Array(pos),nor:new Float32Array(nor),n:pos.length/3}}
function boxG(){const P=[],N=[],F=[[0,0,1],[0,0,-1],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]];
 for(const f of F){const u=f[1]?[1,0,0]:[0,1,0],v=cross(f,u);
  const q=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
  for(const[a,b]of q){P.push(...f.map((fv,i)=>fv*.5+u[i]*a*.5+v[i]*b*.5));N.push(...f)}}
 return geom(P,N)}
function cylG(seg=26){const P=[],N=[];
 for(let i=0;i<seg;i++){const a=i/seg*6.283,b=(i+1)/seg*6.283;
  const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
  P.push(ca*.5,-.5,sa*.5,cb*.5,-.5,sb*.5,cb*.5,.5,sb*.5,ca*.5,-.5,sa*.5,cb*.5,.5,sb*.5,ca*.5,.5,sa*.5);
  N.push(ca,0,sa,cb,0,sb,cb,0,sb,ca,0,sa,cb,0,sb,ca,0,sa);
  P.push(0,.5,0,ca*.5,.5,sa*.5,cb*.5,.5,sb*.5);N.push(0,1,0,0,1,0,0,1,0);
  P.push(0,-.5,0,cb*.5,-.5,sb*.5,ca*.5,-.5,sa*.5);N.push(0,-1,0,0,-1,0,0,-1,0)}
 return geom(P,N)}
function sphG(seg=26,rings=18){const P=[],N=[];
 const pt=(i,j)=>{const th=i/rings*Math.PI,ph=j/seg*6.283;
  return[Math.sin(th)*Math.cos(ph)*.5,Math.cos(th)*.5,Math.sin(th)*Math.sin(ph)*.5]};
 for(let i=0;i<rings;i++)for(let j=0;j<seg;j++){
  const a=pt(i,j),b=pt(i,j+1),c=pt(i+1,j+1),d=pt(i+1,j);
  for(const p of[a,d,c,a,c,b]){P.push(...p);const l=Math.hypot(...p)||1;N.push(p[0]/l,p[1]/l,p[2]/l)}}
 return geom(P,N)}
function coneG(seg=26){const P=[],N=[];
 for(let i=0;i<seg;i++){const a=i/seg*6.283,b=(i+1)/seg*6.283;
  const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
  P.push(0,.5,0,cb*.5,-.5,sb*.5,ca*.5,-.5,sa*.5);
  const n=norm([ca+cb,.9,sa+sb]);N.push(...n,...n,...n);
  P.push(0,-.5,0,ca*.5,-.5,sa*.5,cb*.5,-.5,sb*.5);N.push(0,-1,0,0,-1,0,0,-1,0)}
 return geom(P,N)}
let G=null,prog=null,bufs={};
function init(gl){
 const sh=(ty,src)=>{const s=gl.createShader(ty);gl.shaderSource(s,src);gl.compileShader(s);return s};
 prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));
 gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);gl.useProgram(prog);
 G={box:boxG(),cyl:cylG(),sph:sphG(),cone:coneG()};
 for(const k in G){bufs[k]={};
  for(const a of['pos','nor']){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
   gl.bufferData(gl.ARRAY_BUFFER,G[k][a],gl.STATIC_DRAW);bufs[k][a]=b}}
}
const hex=h=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255];
let GL,VP,CAM,FLICK=1;
function draw(kind,model,col,opts={}){
 const gl=GL;gl.useProgram(prog);
 const pa=gl.getAttribLocation(prog,'p'),na=gl.getAttribLocation(prog,'n');
 gl.bindBuffer(gl.ARRAY_BUFFER,bufs[kind].pos);gl.enableVertexAttribArray(pa);gl.vertexAttribPointer(pa,3,gl.FLOAT,false,0,0);
 gl.bindBuffer(gl.ARRAY_BUFFER,bufs[kind].nor);gl.enableVertexAttribArray(na);gl.vertexAttribPointer(na,3,gl.FLOAT,false,0,0);
 gl.uniformMatrix4fv(gl.getUniformLocation(prog,'mdl'),false,model);
 gl.uniformMatrix4fv(gl.getUniformLocation(prog,'mvp'),false,mul(VP,model));
 gl.uniform3fv(gl.getUniformLocation(prog,'col'),hex(col));
 gl.uniform3fv(gl.getUniformLocation(prog,'emis'),opts.emis?hex(opts.emis).map(v=>v*(opts.e||1)):[0,0,0]);
 gl.uniform1f(gl.getUniformLocation(prog,'spec'),opts.spec??.55);
 gl.uniform1f(gl.getUniformLocation(prog,'alpha'),opts.alpha??1);
 gl.uniform3fv(gl.getUniformLocation(prog,'cam'),CAM);
 gl.uniform1f(gl.getUniformLocation(prog,'flick'),FLICK);
 gl.uniform1f(gl.getUniformLocation(prog,'mat'),opts.mat??0);
 gl.uniform1f(gl.getUniformLocation(prog,'rough'),opts.rough??.35);
 if(opts.alpha!=null){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)}
 gl.drawArrays(gl.TRIANGLES,0,G[kind].n);
 if(opts.alpha!=null){gl.disable(gl.BLEND);gl.depthMask(true)}
}
const B=(x,y,z,sx,sy,sz,col,o)=>draw('box',mul(T(x,y,z),Sc(sx,sy,sz)),col,o);
const BR=(x,y,z,sx,sy,sz,rx,ry,rz,col,o)=>draw('box',
 mul(T(x,y,z),mul(Ry(ry),mul(Rx(rx),mul(Rz(rz),Sc(sx,sy,sz))))),col,o);
const CY=(x,y,z,d,h,col,o,rz=0,rx=0)=>draw('cyl',
 mul(T(x,y,z),mul(Rx(rx),mul(Rz(rz),Sc(d,h,d)))),col,o);
const SP=(x,y,z,d,col,o,sy)=>draw('sph',mul(T(x,y,z),Sc(d,sy||d,d)),col,o);
const EL=(x,y,z,sx,sy,sz,col,o)=>draw('sph',mul(T(x,y,z),Sc(sx,sy,sz)),col,o);
const CO=(x,y,z,d,h,col,o,rz=0)=>draw('cone',mul(T(x,y,z),mul(Rz(rz),Sc(d,h,d))),col,o);
function limb(x,y,z,a1,l1,a2,l2,w,col){ // articulated 2-seg limb in XY plane, joints as spheres
 const kx=x+Math.sin(a1)*l1,ky=y-Math.cos(a1)*l1;
 const ex=kx+Math.sin(a1+a2)*l2,ey=ky-Math.cos(a1+a2)*l2;
 CY((x+kx)/2,(y+ky)/2,z,w,l1,col,{spec:.5},-a1);
 CY((kx+ex)/2,(ky+ey)/2,z,w*.88,l2,col,{spec:.5},-(a1+a2));
 SP(kx,ky,z,w*1.02,col);SP(x,y,z,w*1.05,col);
 return[ex,ey]}
function studRow(x0,y,z,n,dx,col,d=.17){for(let i=0;i<n;i++)CY(x0+i*dx,y,z,d,.09,col,{spec:.8})}
const leakGlow=S=>(S.locks||0)*.22;
export function drawRoom(gl,S,t,ov){
 if(!prog)init(gl);GL=gl;
 FLICK=.88+.12*Math.sin(t*.013)+.05*Math.sin(t*.047);
 const par=((S.par||640)-640)/640;
 const zoom=S.zoom?1.55:0; CAM=[par*.55,2.72-zoom*.28,5.75-zoom];
 VP=mul(persp(1.12,1280/620,.1,40),look(CAM,[par*.2,1.92,-2],[0,1,0]));
 gl.viewport(0,0,1280,620);gl.enable(gl.DEPTH_TEST);
 gl.clearColor(.03,.045,.08,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 // ===== room shell: back wall bricks, side walls, ceiling beams, stud floor =====
 // neat aligned wall panels: one calm colour, straight seams, wainscot trim
 B(0,3.1,-4.25,13.4,6.4,.35,'#33465f',{spec:.22,mat:3,rough:.8});
 for(let i=0;i<9;i++)B(-5.6+i*1.4,3.9,-4.05,.05,4.4,.06,'#22304a',{spec:.2});
 B(0,1.62,-4.05,13.4,.1,.08,'#c9a24b',{spec:.7});
 B(0,.8,-4.08,13.4,1.55,.12,'#24334d',{spec:.3});
 for(const sx of[-6.6,6.6]){B(sx,3.1,-1.4,.35,6.4,6,'#2f415c',{spec:.22,mat:3,rough:.8});
  B(sx*.985,1.62,-1.4,.08,.1,6,'#c9a24b',{spec:.7});
  for(let i=0;i<4;i++)B(sx*.985,3.9,-3.4+i*1.45,.06,4.4,.05,'#22304a',{spec:.2})}
 B(0,6.35,-1.4,13.6,.3,6,'#1a140d',{spec:.1});
 for(let i=0;i<6;i++){B(-5+i*2,6.05,-1.2,.34,.34,5.8,'#4a3620',{spec:.3});
}
 B(0,-.12,-1.2,13.6,.24,6.4,'#6b4a2c',{spec:.5,mat:4,rough:.45});
 for(let r=0;r<7;r++)for(let ci=0;ci<22;ci++)
  CY(-6.3+ci*.6,.04,-3.9+r*.82,.24,.07,(r+ci)%2?'#5d452a':'#543e28',{spec:.55,mat:1,rough:.55});
 // rug: flat cylinder + rings
 CY(0,.03,.75,4.9,.05,'#4a1e28',{spec:.12,mat:5,rough:.92});CY(0,.045,.75,4.15,.05,'#5e2a36',{spec:.12,mat:5,rough:.9});
 CY(0,.06,.75,3.0,.05,'#23404e',{spec:.15,mat:5,rough:.88});
 for(let i=0;i<36;i++){const a=i/36*6.283;SP(Math.cos(a)*2.12,.075,.75+Math.sin(a)*2.12,.075,i%2?'#c9a24b':'#8a6238',{spec:.7})}
 for(let i=0;i<18;i++){const a=i/18*6.283;BR(Math.cos(a)*1.55,.07,.75+Math.sin(a)*1.55,.16,.03,.07,0,-a,0,'#c9a24b',{spec:.6})}
 // ===== window (moon, stars, curtains) =====
 B(-4.9,3.9,-3.95,1.9,2.5,.22,'#6b4a2a',{spec:.5});
 B(-4.9,3.9,-3.82,1.6,2.2,.06,'#12264a',{emis:'#1d3a6e',e:.55,spec:.9});
 for(let i=0;i<26;i++)SP(-5.55+(i*37%13)/10,3.05+(i*53%17)/10,-3.76,.035,'#ffeeb8',
  {emis:'#ffeeb8',e:.4+.6*Math.abs(Math.sin(t*.002+i))});
 SP(-4.45,4.55,-3.74,.42,'#f7ead0',{emis:'#f7ead0',e:.8});
 SP(-4.32,4.63,-3.72,.38,'#12264a',{spec:0});
 B(-4.9,3.9,-3.78,.09,2.2,.08,'#54381f');B(-4.9,3.9,-3.78,1.6,.09,.08,'#54381f');
 BR(-5.62,3.9,-3.7,.34,2.3,.1,0,0,.06,'#4a2432',{spec:.7});
 BR(-4.18,3.9,-3.7,.34,2.3,.1,0,0,-.06,'#4a2432',{spec:.7});
 studRow(-5.55,5.22,-3.9,5,.33,'#8a6238');
 // volumetric moon shaft
 BR(-3.4,2.6,-2.4,1.7,4.6,.05,.5,0,-.62,'#9fc4ff',{alpha:.055,emis:'#9fc4ff',e:.35,spec:0});
 // ===== bookshelf + worn gold spine =====
 B(-2.55,2.5,-3.8,1.9,4.6,.7,'#5d4026',{spec:.45});
 const bookCols=['#7e3438','#275e68','#9a7a34','#3c6030','#503a6e','#8a5526','#2e4878'];
 for(let s=0;s<4;s++){const y=.95+s*1.08;B(-2.55,y+.52,-3.42,1.66,.09,.5,'#8a6238',{spec:.6});
  for(let i=0;i<8;i++){const worn=s===1&&i===S.bookIdx;
   B(-3.22+i*.19,y+.28,-3.45,.155,.72,.42,worn?'#e8c85a':bookCols[(s*3+i)%7],
    worn?{emis:'#c9a24b',e:.35+.3*Math.sin(t*.005),spec:.9}:{spec:.55});
   B(-3.22+i*.19,y+.55,-3.22,.155,.05,.04,'#ffd873',{spec:.9})}}
 studRow(-3.25,4.86,-3.8,5,.35,'#8a6238');
 // ===== clock (clue in plain sight) =====
 CY(-.55,4.35,-3.85,1.25,.18,'#c9a24b',{spec:.95},0,Math.PI/2);
 CY(-.55,4.35,-3.74,1.05,.1,'#f7ead0',{spec:.4},0,Math.PI/2);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;
  B(-.55+Math.sin(a)*.44,4.35+Math.cos(a)*.44,-3.66,.045,i%3?.09:.15,.04,'#333333')}
 const ha=(S.clockH%12)/12*6.283,ma=S.clockM/60*6.283;
 BR(-.55+Math.sin(ha)*.15,4.35+Math.cos(ha)*.15,-3.64,.07,.34,.04,0,0,-ha,'#222222');
 BR(-.55+Math.sin(ma)*.21,4.35+Math.cos(ma)*.21,-3.64,.05,.46,.04,0,0,-ma,'#222222');
 const sa=(t/1000%60)/60*6.283;
 BR(-.55+Math.sin(sa)*.22,4.35+Math.cos(sa)*.22,-3.63,.025,.5,.03,0,0,-sa,'#c0392b',{emis:'#c0392b',e:.4});
 SP(-.55,4.35,-3.62,.11,'#c9a24b',{spec:.95});
 // ===== star chart painting (tilts) + niche gems =====
 const tilt=S.painting?-.13:0;
 BR(1.15,4.3,-3.88,1.95,1.5,.16,0,0,tilt,'#8a6238',{spec:.6});
 BR(1.15,4.3,-3.78,1.7,1.26,.06,0,0,tilt,'#16294d',{emis:'#1d3a6e',e:.35,spec:.8});
 const gemCols=['#e74c3c','#f1c40f','#2ecc71','#3498db','#e67e22'];
 const pts=[[-.62,-.3],[-.31,.18],[.02,-.08],[.35,.34],[.64,-.16]];
 for(let i=0;i<4;i++){const A=pts[i],Bp=pts[i+1];
  const mx=1.15+(A[0]+Bp[0])/2,my=4.3+(A[1]+Bp[1])/2;
  const ln=Math.hypot(Bp[0]-A[0],Bp[1]-A[1]),an=Math.atan2(Bp[1]-A[1],Bp[0]-A[0]);
  BR(mx,my,-3.72,ln,.028,.03,0,0,an+tilt,'#ffe9b0',{emis:'#ffe9b0',e:.55,spec:.8})}
 pts.forEach((p,i)=>{const pulse=.17+.04*Math.max(0,Math.sin(t*.004-i*1.25));
  SP(1.15+p[0]*Math.cos(tilt)-p[1]*Math.sin(tilt),4.3+p[0]*Math.sin(tilt)+p[1]*Math.cos(tilt),-3.7,
   pulse,gemCols[i],{emis:gemCols[i],e:.75,spec:1})});
 if(S.painting){B(1.15,4.3,-3.95,1.2,.85,.1,'#3a2a4a');
  gemCols.forEach((g,i)=>SP(.72+i*.22,4.3,-3.86,.16,g,{emis:g,e:.9,spec:1}))}
 // gears on wall, turning
 for(let i=0;i<3;i++){const gx=2.75+i*.62,gy=5.55-(i%2)*.18;
  for(let k=0;k<8;k++){const a=t*.0006*(i%2?-1:1)+k*Math.PI/4;
   BR(gx+Math.cos(a)*.21,gy+Math.sin(a)*.21,-3.9,.13,.2,.1,0,0,a-Math.PI/2,'#8a95a8',{spec:.9})}
  CY(gx,gy,-3.9,.36,.12,'#8a95a8',{spec:.9},0,Math.PI/2);
  CY(gx,gy,-3.82,.14,.14,'#2b3648',{},0,Math.PI/2)}
 // ===== dial safe (LOCK 2) =====
 B(-4.35,1.05,-1.7,2.1,2.1,1.5,'#46525f',{spec:.95,mat:2,rough:.28});
 B(-4.35,1.05,-.92,1.8,1.8,.1,'#272f3a',{spec:.6});
 studRow(-5.05,2.16,-1.7,5,.35,'#4a5566');
 const dialA=S.safeOpen?1.2:Math.sin(t*.001)*.05;
 CY(-4.35,1.18,-.82,.95,.22,'#d8dee8',{spec:1},0,Math.PI/2);
 for(let i=0;i<12;i++){const a=i*Math.PI/6+dialA;
  B(-4.35+Math.cos(a)*.4,1.18+Math.sin(a)*.4,-.68,.05,.11,.05,'#222222')}
 SP(-4.35+Math.cos(Math.PI/2+dialA)*.4,1.18+Math.sin(Math.PI/2+dialA)*.4,-.66,.11,'#c0392b',{emis:'#c0392b',e:.5});
 CY(-4.35,1.18,-.66,.36,.16,'#39466e',{spec:.9},0,Math.PI/2);
 for(let i=0;i<4;i++){const a=dialA+i*Math.PI/2;
  BR(-4.35+Math.cos(a)*.3,1.18+Math.sin(a)*.3,-.56,.09,.52,.07,0,0,a-Math.PI/2,'#c9a24b',{spec:1,mat:2,rough:.2});
  SP(-4.35+Math.cos(a)*.52,1.18+Math.sin(a)*.52,-.56,.11,'#ffd873',{spec:1,mat:2,rough:.18})}
 if(S.safeOpen)SP(-4.35,.42,-.8,.2,'#7dff9a',{emis:'#7dff9a',e:1});
 // ===== desk, drawer keypad (LOCK 1), lamp, globe =====
 B(-.2,1.62,-2.2,3.6,.22,1.5,'#75522e',{spec:.55});
 studRow(-1.75,1.78,-2.75,10,.36,'#8a6238',.16);
 for(const lx of[-1.75,1.35])B(lx,.78,-2.2,.42,1.5,1.2,'#6b4a2a',{spec:.45});
 B(-.2,1.02,-1.78,1.9,.85,.35,S.drawerOpen?'#3a6b4a':'#7a5636',{spec:.6});
 B(-.2,1.12,-1.56,.55,.1,.08,'#222222');
 for(let i=0;i<3;i++)SP(-.48+i*.28,.78,-1.56,.13,S.drawerOpen?'#7dff9a':'#e74c3c',
  {emis:S.drawerOpen?'#7dff9a':'#e74c3c',e:.9});
 // lamp: base, stem, glowing shade, light cone
 CY(-1.35,1.82,-2.3,.42,.16,'#39466e',{spec:.8});
 CY(-1.35,2.12,-2.3,.09,.5,'#8a95a8',{spec:.9});
 CO(-1.35,2.52,-2.3,.78,.55,'#ffd873',{emis:'#ffb84e',e:.85*FLICK,spec:.7});
 SP(-1.35,2.34,-2.3,.2,'#fff2cc',{emis:'#ffdf9e',e:1.6*FLICK});
 CO(-1.35,1.55,-2.15,1.9,1.9,'#ffcf8a',{alpha:.07,emis:'#ffcf8a',e:.4,spec:0});
 // globe spinning
 SP(.95,2.25,-2.35,.78,'#27677c',{spec:.85});
 for(let i=0;i<5;i++){const a=t*.0004+i*1.7;
  SP(.95+Math.cos(a)*.3,2.12+i*.09,-2.35+Math.sin(a)*.3,.3,'#3f7a44',{spec:.5})}
 CY(.95,1.8,-2.35,.5,.12,'#c9a24b',{spec:.9});
 BR(.35,1.76,-1.95,.85,.04,.55,0,.18,0,'#f7ead0',{spec:.3});
 CY(.62,1.88,-2.6,.22,.3,'#a63d40',{spec:.8});
 // ===== exit door (LOCK 3) + keypad =====
 B(4.35,2.7,-3.95,2.7,5.4,.4,'#5a4632',{spec:.45});
 studRow(3.35,5.48,-3.9,6,.4,'#8a6238');
 const open=S.doorOpen?.62:0;
 if(S.doorOpen)B(4.35,2.7,-4.05,2.2,4.9,.1,'#ffe9b0',{emis:'#ffdf9e',e:1.15});
 for(let i=0;i<5;i++)
  BR(3.48+i*.44+open,2.62,-3.68+open*.9,.4,4.85,.2,0,-open*1.15,0,i%2?'#7d4530':'#6e3a2a',{spec:.6,mat:1,rough:.5});
 for(const by of[1.05,4.15]){BR(4.35+open,by,-3.52+open*.9,2.25,.3,.12,0,-open*1.15,0,'#39404c',{spec:.9});
  for(let i=0;i<7;i++)SP(3.45+i*.3+open,by,-3.44+open*.9,.09,'#c8d0dc',{spec:1})}
 SP(5.12+open,2.62,-3.5+open*.9,.2,'#ffd873',{spec:1});
 for(const py of[3.55,1.75]){ // recessed door panels with brass trim
  BR(4.35+open,py+ .62,-3.56+open*.9,1.7,.07,.06,0,-open*1.15,0,'#c9a24b',{spec:.75});
  BR(4.35+open,py-.62,-3.56+open*.9,1.7,.07,.06,0,-open*1.15,0,'#c9a24b',{spec:.75});
  BR(3.52+open,py,-3.56+open*.9,.07,1.3,.06,0,-open*1.15,0,'#c9a24b',{spec:.75});
  BR(5.18+open,py,-3.56+open*.9,.07,1.3,.06,0,-open*1.15,0,'#c9a24b',{spec:.75})}
 BR(4.35+open,4.62,-3.58+open*.9,.78,.52,.07,0,-open*1.15,0,'#16294d',{emis:'#ffdf9e',e:.35+leakGlow(S),spec:.9});
 for(let gi=0;gi<3;gi++)BR(4.12+gi*.23+open,4.62,-3.53+open*.9,.045,.52,.04,0,-open*1.15,0,'#39404c',{spec:.9});
 if(!S.doorOpen)B(3.32,2.62,-3.6,.06,4.85,.06,'#ffdf9e',{alpha:.35+leakGlow(S)*.3,emis:'#ffdf9e',e:.8,spec:0});
 B(5.32,2.45,-3.42,.66,1.42,.16,'#222a3d',{spec:.85});
 B(5.32,2.45,-3.32,.72,1.48,.05,'#c9a24b',{spec:.8});
 B(5.32,2.9,-3.3,.48,.28,.05,S.doorOpen?'#0c2a16':'#2a0f0c',
  {emis:S.doorOpen?'#7dff9a':'#ff6a4e',e:.8});
 for(let r=0;r<4;r++)for(let ci=0;ci<3;ci++)
  B(5.15+ci*.17,2.56-r*.25,-3.3,.13,.18,.05,'#57679c',{spec:.9});
 // crates + plant foreground dressing
 B(-2.9,.42,.4,.95,.85,.95,'#b06a2e',{spec:.5});studRow(-3.2,.9,.4,3,.3,'#c98a2e');
 B(-2.82,1.12,.35,.72,.58,.72,'#c98a2e',{spec:.5});
 CY(2.95,.4,.2,.62,.8,'#a63d40',{spec:.7});
 for(let i=0;i<9;i++){const a=-.85+i*.24+Math.sin(t*.002+i)*.05;
  CO(2.95+Math.sin(a)*.3,1.15,.2,.3,1.05,'#2f6e3a',{spec:.55},-a)}
 // dust motes in the light
 for(let i=0;i<40;i++){const x=-4.5+(i*97+t*.008*(1+i%3))%9,y=.8+(i*53+Math.sin(t*.001+i)*.3)%4.2;
  SP(x,y,-1.5-(i%5)*.5,.03,'#fff0c8',{emis:'#fff0c8',e:.5,alpha:.55})}

 // ===== dressing pass: sconces, frames, molding, light pools, door light-leak =====
 for(const sx of[-6.35,6.35]){ // wall sconces with warm glow
  // framed mini-charts on side walls
  B(sx,3.15,-2.6,.1,1.25,1.05,'#8a6238',{spec:.6,mat:1,rough:.5});
  B(sx*.985,3.15,-2.6,.06,1.02,.84,'#1a3055',{emis:'#1d3a6e',e:.3,spec:.8});
  for(let i=0;i<7;i++)SP(sx*.97,2.85+(i*29%60)/100,-2.92+(i*41%64)/100,.045,'#ffeeb8',{emis:'#ffeeb8',e:.8});
 }
 // contact shadows + warm light pool under lamp / moon pool
 for(const[shx,shz,shd]of[[-4.35,-1.7,2.6],[-.2,-2.2,4.1],[-2.55,-3.7,2.3],[4.35,-3.6,3.0],[-2.9,.4,1.5],[2.95,.2,1.1]])
  CY(shx,.015,shz,shd,.03,'#05070c',{alpha:.42,spec:0});
 CY(-1.1,.02,-1.55,3.1,.03,'#ffcf8a',{alpha:.13,emis:'#ffcf8a',e:.25,spec:0});
 CY(-3.6,.02,-1.2,2.6,.03,'#9fc4ff',{alpha:.1,emis:'#9fc4ff',e:.2,spec:0});
 // dawn light leaks under exit door, grows per lock opened (rival-feed lesson, original)
 const leak=(S.locks||0);
 if(leak>0)B(4.35,.09,-3.35,2.1,.07,.5,'#ffdf9e',{alpha:.28+leak*.2,emis:'#ffdf9e',e:.9,spec:0});
 // shooting star crosses window periodically
 const starPh=(t%14000)/14000;
 if(starPh<.16){const sx2=-5.6+starPh*7,sy2=4.85-starPh*3.2;
  SP(sx2,sy2,-3.7,.07,'#ffffff',{emis:'#ffffff',e:1.6});
  BR(sx2-.22,sy2+.11,-3.7,.5,.035,.03,0,0,-.45,'#cfe4ff',{alpha:.7,emis:'#cfe4ff',e:1,spec:0})}
 // desk dressing: stacked books, compass, candle, papers, ink
 B(.28,1.82,-2.55,.62,.13,.45,'#7e3438',{spec:.6});B(.3,1.95,-2.55,.54,.12,.4,'#275e68',{spec:.6});
 CY(-.62,1.8,-1.95,.34,.07,'#c9a24b',{spec:1,mat:2,rough:.2});
 BR(-.62,1.86,-1.95,.26,.03,.05,0,t*.0005,0,'#c0392b',{spec:.8});
 CY(1.45,1.9,-2.0,.13,.34,'#f7ead0',{spec:.4});
 SP(1.45,2.16,-2.0,.09,'#ffb84e',{emis:'#ffb84e',e:1.5*FLICK});
 BR(-.95,1.75,-1.9,.7,.03,.5,0,-.3,0,'#f7ead0',{spec:.25,mat:6,rough:.9});
 // safe hinges + rivets + handle wheel spokes
 for(const hy of[.45,1.65])B(-5.32,hy,-.95,.18,.34,.14,'#222a33',{spec:.9,mat:2,rough:.3});
 for(let i=0;i<8;i++){const a=i/8*6.283;
  SP(-4.35+Math.cos(a)*.82,1.05+Math.sin(a)*.82,-.88,.07,'#c8d0dc',{spec:1,mat:2,rough:.2})}
 // bookshelf ladder + leaning books + plant on top
 BR(-1.42,2.2,-3.25,.09,4.3,.09,.16,0,0,'#8a6238',{spec:.6,mat:1,rough:.5});
 BR(-1.05,2.2,-3.25,.09,4.3,.09,.16,0,0,'#8a6238',{spec:.6,mat:1,rough:.5});
 for(let i=0;i<6;i++)B(-1.23,.75+i*.62,-3.25+i*.1,.42,.07,.09,'#c9a24b',{spec:.7});
 CY(-3.15,5.05,-3.8,.4,.42,'#a63d40',{spec:.7});
 for(let i=0;i<7;i++){const a=-.7+i*.24;CO(-3.15+Math.sin(a)*.2,5.55,-3.8,.22,.75,'#2f6e3a',{spec:.55},-a)}

 // ===== pass 4: layered density, foreground frame, living set =====
 for(const sd of[-1,1]){ // foreground brick arch pillars framing the shot
  B(sd*6.62,3.0,1.9,.55,6.4,.7,'#4a3620',{spec:.55,mat:1,rough:.5});
  B(sd*6.62,5.95,1.9,.8,.42,.9,'#8a6238',{spec:.65});
  B(sd*6.62,.35,1.9,.8,.7,.9,'#2c2116',{spec:.5});
  B(sd*6.62,3.0,2.27,.34,4.9,.05,'#5d452a',{spec:.6,mat:1,rough:.45});
  B(sd*6.62,3.0,2.3,.05,4.9,.04,'#c9a24b',{spec:.8});
  // wall panel moulding rectangles (neat, aligned)
  for(const[px,py,pw,ph2]of[[-5.9,4.6,1.1,1.5],[5.9,4.7,1.0,1.3],[-5.9,2.4,1.1,1.1]]){
   B(px,py+ph2/2,-4.02,pw,.07,.07,'#c9a24b',{spec:.7});B(px,py-ph2/2,-4.02,pw,.07,.07,'#c9a24b',{spec:.7});
   B(px-pw/2,py,-4.02,.07,ph2,.07,'#c9a24b',{spec:.7});B(px+pw/2,py,-4.02,.07,ph2,.07,'#c9a24b',{spec:.7})}}
 // chandelier: brass ring, 8 candles, hanging chains, warm glow
 for(let i=0;i<20;i++){const a=i/20*6.283;SP(Math.cos(a)*.88,5.23,-.6+Math.sin(a)*.88,.11,'#c9a24b',{spec:1,mat:2,rough:.2})}
 for(let i=0;i<8;i++){const a=i/8*6.283+Math.sin(t*.001)*.03,cx=Math.cos(a)*.88,cz=-.6+Math.sin(a)*.88;
  CY(cx,5.46,cz,.09,.3,'#f7ead0',{spec:.4});
  SP(cx,5.68,cz,.075,'#ffb84e',{emis:'#ffb84e',e:1.6*FLICK});
  BR(cx*.45,5.85,-.6+(cz+.6)*.45,.035,.85,.035,(cz+.6)*.5,0,-cx*.5,'#39404c',{spec:.8})}
 SP(0,5.18,-.6,.34,'#ffcf8a',{alpha:.16,emis:'#ffcf8a',e:.6,spec:0});
 // armchair right foreground + cushion + book
 B(5.55,.62,-.1,1.15,.95,1.0,'#4a1e28',{spec:.45,mat:5,rough:.85});
 B(5.55,1.45,.32,1.15,1.25,.36,'#5e2230',{spec:.45,mat:5,rough:.85});
 for(const sd of[-1,1]){CY(5.55+sd*.56,1.05,-.12,.34,.95,'#5e2230',{spec:.5,mat:5,rough:.85},0,Math.PI/2);
  CY(5.55+sd*.48,.15,.3,.12,.3,'#3a2a1a',{spec:.6})}
 B(5.45,1.16,-.25,.58,.13,.44,'#275e68',{spec:.6});B(5.45,1.27,-.25,.5,.08,.38,'#f7ead0',{spec:.35,mat:6,rough:.9});
 // telescope on tripod left, brass tube to window
 BR(-5.55,1.95,-2.6,.24,1.25,.24,0,0,.72,'#c9a24b',{spec:1,mat:2,rough:.18});
 BR(-5.92,2.32,-2.6,.32,.48,.32,0,0,.72,'#8a6a2a',{spec:.95,mat:2,rough:.22});
 CY(-5.12,1.6,-2.6,.15,.36,'#39466e',{spec:.85});
 for(let i=0;i<3;i++){const a=i*2.1;BR(-5.35+Math.cos(a)*.32,.68,-2.6+Math.sin(a)*.32,.07,1.35,.07,Math.sin(a)*.42,0,Math.cos(a)*.42,'#5d4026',{spec:.55})}
 // floor book stacks, scrolls, treasure chest, coat stand
 for(let i=0;i<5;i++)BR(2.15,.16+i*.17,-.9,.78-i*.05,.15,.55,0,i*.16,0,bookCols[i%7],{spec:.6});
 for(let i=0;i<4;i++)CY(2.95,.14+i*.13,-1.55,.13,1.05,'#f7ead0',{spec:.35,mat:6,rough:.9},Math.PI/2);
 B(-3.55,.42,.75,1.15,.75,.75,'#6e3a2a',{spec:.6,mat:1,rough:.5});
 BR(-3.55,.88,.75,1.2,.28,.8,0,0,0,'#7d4530',{spec:.65,mat:1,rough:.45});
 B(-3.55,.62,1.16,.28,.36,.07,'#ffd873',{spec:1,mat:2,rough:.2});
 for(const bx of[-4.05,-3.05])B(bx,.55,1.14,.1,.8,.06,'#39404c',{spec:.9});
 CY(6.0,1.7,-2.2,.13,3.4,'#5d4026',{spec:.6});
 for(let i=0;i<4;i++){const a=i*1.57+.4;BR(6.0+Math.cos(a)*.32,3.15,-2.2+Math.sin(a)*.32,.07,.75,.07,Math.sin(a)*.7,0,-Math.cos(a)*.7,'#8a6238',{spec:.65})}
 CO(6.32,2.55,-2.2,.62,1.15,'#275e68',{spec:.55,mat:5,rough:.8});
 // pulsing hotspot rings: evidence per moment at the three locks
 const ring=(rx,ry,rz,col)=>{const pr=.34+.07*Math.sin(t*.006);
  for(let i=0;i<14;i++){const a=i/14*6.283;SP(rx+Math.cos(a)*pr,ry+Math.sin(a)*pr,rz,.045,col,{emis:col,e:1.1,spec:1})}};
 if(!S.drawerOpen)ring(-.2,1.02,-1.42,'#ffd873');
 if(!S.safeOpen)ring(-4.35,1.18,-.55,'#ffd873');
 if(!S.doorOpen)ring(5.32,2.45,-3.2,'#ffd873');
 drawMinifig(S,t);
 // ===== overlay labels (2D, crisp at judging size) =====
 if(ov){const c=ov;c.clearRect(0,0,1280,620);
  const label=(x,y,txt,col='#ffd873')=>{c.save();c.font='bold 16.5px Georgia';c.textAlign='center';
   const w=c.measureText(txt).width+28;c.fillStyle='rgba(0,0,0,.82)';
   c.beginPath();c.roundRect(x-w/2,y-16,w,32,9);c.fill();
   c.lineWidth=2.4;c.strokeStyle=col;c.stroke();c.fillStyle=col;c.fillText(txt,x,y+7);c.restore()};
  const pin=(x1,y1,x2,y2,col)=>{c.save();c.strokeStyle=col;c.lineWidth=2.4;c.setLineDash([6,5]);
   c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();c.setLineDash([]);
   c.fillStyle=col;c.beginPath();c.arc(x2,y2,6,0,6.283);c.fill();
   c.strokeStyle='#000';c.lineWidth=2;c.stroke();c.restore()};
  pin(205,318,272,388,S.safeOpen?'#7dff9a':'#ffd873');
  pin(640,522,655,390,S.drawerOpen?'#7dff9a':'#ffd873');
  pin(1052,522,928,255,S.doorOpen?'#7dff9a':'#ffd873');
  label(205,300,S.safeOpen?'LOCK 2 ✓ OPEN':'LOCK 2 · DIAL SAFE',S.safeOpen?'#7dff9a':'#ffd873');
  label(640,540,S.drawerOpen?'LOCK 1 ✓ OPEN':'LOCK 1 · DRAWER KEYPAD',S.drawerOpen?'#7dff9a':'#ffd873');
  label(1052,540,S.doorOpen?'LOCK 3 ✓ ESCAPED':'LOCK 3 · EXIT DOOR KEYPAD',S.doorOpen?'#7dff9a':'#ffd873');
  if(S.painting&&!S.won)label(768,252,'HIDDEN NICHE','#7dff9a');
  if(S.won){c.fillStyle='rgba(4,8,16,.5)';c.fillRect(0,0,1280,620);
   c.fillStyle='#ffd873';c.font='bold 62px Georgia';c.textAlign='center';
   c.fillText('YOU ESCAPED THE VAULT',640,290);
   c.font='28px Georgia';c.fillStyle='#fff';
   c.fillText('Score '+S.score+' · Time left '+S.timeLeft,640,345)}}}
function drawMinifig(S,t){
 // REAL brick explorer, measured proportions (head .62 : torso .95 : legs .92),
 // sculpted hair, glossy eyes with iris+highlight, brows, nose, smile, lapel jacket,
 // scarf, belt, cuffed sleeves, C-hands, creased trousers, glossy shoes.
 // Clean mid-stride: feet planted, arms counter-swing in front of torso, head alive.
 const ph=S.poseT!=null?S.poseT:t*.011;
 const walk=S.walking||S.poseT!=null;
 const sw=walk?Math.sin(ph)*.28:Math.sin(t*.002)*.03;
 const bob=walk?Math.abs(Math.cos(ph))*.055:.015;
 const lean=walk?.11:.015;
 const x=-3.9+(S.figX-120)/1040*7.9, z=.72;
 const skin='#ffd23e',skinD='#f2b83a',jacket='#8e2f36',jacketD='#73242b',pants='#2b4470';
 CY(x,.03,z+.08,1.3,.04,'#05070c',{alpha:.55,spec:0});
 // legs: hip-hinged trouser blocks with crease stripe + glossy shoe with toe cap
 for(const sd of[-1,1]){const a=sw*sd;
  const hx=x+sd*.17,hy=1.02+bob;
  const fx=hx+Math.sin(a)*.8,fy=Math.max(.16,hy-Math.cos(a)*.8);
  SP(hx,hy,z,.34,pants,{spec:.6,mat:5,rough:.65});BR((hx+fx)/2,(hy+fy)/2,z,.36,.88,.44,0,0,-a,pants,{spec:.6,mat:5,rough:.65});BR((hx+fx)/2,(hy+fy)/2,z+.23,.05,.8,.03,0,0,-a,'#1e3358',{spec:.5});
  BR(fx+.06,.09,z+.05,.54,.18,.5,0,0,0,'#1c1410',{spec:.95,rough:.25});
  EL(fx+.27,.1,z+.05,.2,.16,.42,'#2a1e14',{spec:.95,rough:.22});
  B(fx+.05,.185,z+.05,.44,.035,.42,'#3a2a1a',{spec:.7})}
 B(x,1.12+bob,z,.76,.24,.46,pants,{spec:.55,mat:5,rough:.7}); // hips
 // torso: tapered jacket (stacked widths), shirt V, scarf, lapels, buttons, belt
 const ty=1.66+bob;
 BR(x,ty-.32,z,.74,.34,.47,0,sw*.1,lean,jacketD,{spec:.7,mat:5,rough:.6});
 BR(x,ty,z,.82,.36,.5,0,sw*.1,lean,jacket,{spec:.75,mat:5,rough:.55});
 BR(x,ty+.33,z,.88,.32,.52,0,sw*.1,lean,'#9c363e',{spec:.8,mat:5,rough:.5});
 BR(x,ty+.3,z+.25,.34,.42,.06,0,0,lean,'#f7ead0',{spec:.45,mat:5,rough:.8}); // shirt
 BR(x-.2,ty+.28,z+.27,.16,.46,.05,0,0,lean+.42,jacketD,{spec:.7}); // lapels
 BR(x+.2,ty+.28,z+.27,.16,.46,.05,0,0,lean-.42,jacketD,{spec:.7});
 BR(x,ty+.18,z+.29,.13,.34,.05,0,0,lean,'#275e68',{spec:.85}); // scarf/tie
 SP(x,ty+.38,z+.3,.09,'#c9a24b',{spec:1,mat:2,rough:.2});
 BR(x,ty-.05,z+.27,.045,.62,.04,0,0,lean,'#5e1c22',{spec:.6});BR(x+.27,ty+.02,z+.26,.2,.16,.05,0,0,lean,'#73242b',{spec:.7});BR(x+.27,ty+.11,z+.29,.2,.045,.04,0,0,lean,'#c9a24b',{spec:.9});for(let bi=0;bi<3;bi++)SP(x-.27,ty+.12-bi*.27,z+.27,.055,'#ffd873',{spec:1,mat:2,rough:.2});
 B(x,1.27+bob,z+.2,.76,.14,.1,'#2a1c10',{spec:.6,mat:1,rough:.5});
 B(x,1.27+bob,z+.26,.2,.15,.05,'#ffd873',{spec:1,mat:2,rough:.2});
 // arms: shoulder ball, tapered sleeve, elbow bend, cuff, C-hand with finger bumps
 for(const sd of[-1,1]){const a=sd>0&&S.inv.includes('Brass Lens')?2.05+Math.sin(ph)*.06:-sw*sd*1.15+sd*.3;
  SP(x+sd*.54,ty+.42,z+.12,.3,jacket,{spec:.8,mat:5,rough:.5});
  const[hx,hy]=limb(x+sd*.54,ty+.42,z+.16,a,.44,sd>0&&S.inv.includes('Brass Lens')?-.8:-.55,.4,.26,sd<0?jacketD:jacket);
  CY(hx,hy+.05,z+.16,.2,.1,'#f7ead0',{spec:.5,mat:5,rough:.8},-a+.5);
  for(let k=0;k<8;k++){const ha=2.2+k*.62;
   SP(hx+Math.cos(ha)*.11,hy-.12+Math.sin(ha)*.11,z+.16,.14,skin,{spec:.95,rough:.25,emis:'#6e4a00',e:.18})}
  if(sd>0&&S.inv.includes('Brass Lens')){
   CY(hx+.16,hy-.24,z+.24,.46,.05,'#c9a24b',{spec:1,mat:2,rough:.18},0,Math.PI/2);
   CY(hx+.16,hy-.24,z+.28,.38,.05,'#a8dcff',{alpha:.5,emis:'#a8dcff',e:.4,spec:1,rough:.08},0,Math.PI/2);
   CY(hx+.3,hy-.47,z+.22,.06,.34,'#8a6238',{spec:.7,mat:1,rough:.5},.7)}}
 // neck + head: cylinder, ears, sculpted swept hair (7 masses), alive face
 CY(x,ty+.58,z,.3,.16,skinD,{spec:.8,rough:.4});
 const hy=ty+.92,turn=walk?.16:Math.sin(t*.0011)*.14,tilt=Math.sin(ph*.5)*.045;
 CY(x,hy,z,.7,.64,skin,{spec:.95,rough:.25,emis:'#6e4a00',e:.22});CY(x,hy+.36,z,.34,.1,skin,{spec:.95,rough:.25});
 EL(x,hy-.32,z,.62,.2,.62,skin,{spec:.9,rough:.3,emis:'#6e4a00',e:.28}); // jaw round
 for(const sd of[-1,1])EL(x+sd*.36,hy-.02,z,.11,.22,.18,skinD,{spec:.85,rough:.4}); // ears
 // hair: swept cap + fringe + sideburns, glossy brown
 EL(x,hy+.3,z-.07,.68,.34,.68,'#3d2712',{spec:.75,rough:.38});
 EL(x+.04,hy+.36,z+.02,.6,.28,.58,'#4a3018',{spec:.8,rough:.35});
 for(const sd of[-1,1])EL(x+sd*.31,hy+.08,z-.06,.12,.38,.34,'#3d2712',{spec:.75,rough:.38});
 EL(x+.05,hy+.3,z+.22,.5,.18,.24,'#4a3018',{spec:.8,rough:.35}); // fringe sweep
 EL(x-.18,hy+.42,z+.08,.34,.2,.4,'#55371c',{spec:.85,rough:.32}); // swept crest L
 EL(x+.2,hy+.44,z-.02,.3,.18,.42,'#55371c',{spec:.85,rough:.32}); // swept crest R
 EL(x-.02,hy+.5,z-.14,.36,.16,.34,'#4a3018',{spec:.8,rough:.35}); // crown volume
 for(let hi=0;hi<5;hi++)EL(x-.26+hi*.13,hy+.34-Math.abs(hi-2)*.025,z+.27,.17,.15,.16,hi%2?'#55371c':'#4a3018',{spec:.85,rough:.32}); // scalloped fringe
 for(const sd of[-1,1]){EL(x+sd*.34,hy+.18,z+.1,.14,.34,.3,'#4a3018',{spec:.8,rough:.35});
  EL(x+sd*.2,hy+.48,z+.16,.22,.07,.2,'#7a5228',{spec:.95,rough:.25})} // hair shine
 EL(x+.02,hy+.56,z+.05,.3,.08,.3,'#7a5228',{spec:.95,rough:.25});
  const fx=x+Math.sin(turn)*.3,fz=z+Math.cos(turn)*.3;
 const blink=(t%3400)<130?.25:1;
 for(const sd of[-1,1]){const ex=fx+sd*.135*Math.cos(turn),ez=fz-sd*.135*Math.sin(turn);
  EL(ex,hy+.04,ez,.175,.215*blink,.07,'#ffffff',{spec:.95,rough:.15}); // eye white
  EL(ex+.02,hy+.04,ez+.04,.095,.12*blink,.05,'#6e4420',{spec:.95,rough:.15}); // iris
  EL(ex+.022,hy+.04,ez+.07,.052,.07*blink,.035,'#140e08',{spec:.95,rough:.1}); // pupil
  SP(ex+.055,hy+.11,ez+.09,.038,'#ffffff',{emis:'#ffffff',e:1.2,spec:1}); // highlight
  BR(ex,hy+.24,ez+.01,.19,.05,.05,0,-turn,sd*.14,'#332211',{spec:.6});BR(ex,hy+.16,ez+.01,.18,.028,.04,0,-turn,0,'#c98a2e',{spec:.5});} // brow+lid
 EL(fx,hy-.07,fz+.04,.08,.11,.08,skinD,{spec:.85,rough:.35}); // nose
 const open=S.won||S.drawerOpen;
 for(const sd of[-1,1])EL(fx+sd*.2,hy-.1,fz+.02,.11,.07,.04,'#f29a6a',{spec:.6,emis:'#7a3a18',e:.25});
 for(let mi=0;mi<11;mi++){const ma=Math.PI*(.14+.72*mi/10);
  SP(fx+Math.cos(ma)*.155,hy-.12-Math.sin(ma)*.1,fz+.05,.045,'#5e201c',{spec:.6})} // wide clean smile
 EL(fx,hy-.245,fz+.04,.12,.045,.035,'#d97a5a',{spec:.55,emis:'#7a3a18',e:.2}); // lower lip
}
