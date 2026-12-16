/* Ebele · 3D-lager met afmetingen (web component <ebele-lager>) */
(() => {
'use strict';
if (typeof customElements === 'undefined' || customElements.get('ebele-lager')) return;
const pi=Math.PI,tau=2*pi,{sin,cos,sqrt,abs,min,max,round,floor,ceil,hypot}=Math,clamp=(v,l,h)=>max(l,min(h,v));
const sizes=[[10,30,9],[12,32,10],[15,35,11],[17,40,12],[20,47,14],[25,52,15],[30,62,16],[35,72,17],[40,80,18],[45,85,19],[50,90,20],[55,100,21],[60,110,22],[65,120,23],[70,125,24],[75,130,25]];
const fields = ['d', 'D', 'B'];
const limits = ([d,D]) => [[3,min(100,D-6)],[max(12,d+6),180],[3,50]];
function valid(values){
 if(!Array.isArray(values)||values.length!==3||!values.every(v=>Number.isFinite(v)&&Number.isInteger(2*v)))return false;
 return limits(values).every(([lo,hi],i)=>values[i]>=lo&&values[i]<=hi);
}
function initial(host){
 const index=Number(host.getAttribute('lager'))-6200;
 return (sizes[index]||sizes[5]).slice();
}
class EbeleLager extends HTMLElement {
 static get observedAttributes(){return ['lager','afdichting','maatlijnen','draaien','lang']}
 constructor(){
  super();this.attachShadow({mode:'open'});this._model=null;this._dims=null;
 }
 connectedCallback(){
  if(!this._model)this._model=mount(this,this.shadowRoot,this._dims||initial(this));
 }
 disconnectedCallback(){
  if(!this._model)return;
  this._dims=this.afmetingen;this._model.dispose();this._model=null;
 }
 attributeChangedCallback(name,oldVal,newVal){
  if(oldVal===newVal)return;
  if(name==='lager')this.afmetingen=initial(this);
  else if(name==='lang'&&this._model){this.disconnectedCallback();this.connectedCallback()}
  else this._model?.refresh(name);
 }
 get afmetingen(){return this._model?.read()||this._dims?.slice()||initial(this)}
 set afmetingen(v){
  if(!valid(v))throw new RangeError('Ongeldige afmetingen. Gebruik [d, D, B] in millimeters, in stappen van 0,5 mm.');
  this._dims=v.slice();this._model?.set(v);
 }
 herstel(){this._dims=null;this._model?.reset()}
}
function mount(host,root,values){
 const en=(host.lang||host.closest('[lang]')?.lang||document.documentElement.lang||'nl').toLowerCase().startsWith('en');
 const words=(nl,eng)=>en?eng:nl;
 const labels=words(['Binnendiameter','Buitendiameter','Breedte'],['Bore diameter','Outer diameter','Width']);
 const fmt=x=>en?String(x):String(x).replace('.',',');
 const sizeName=()=>dims.map(fmt).join(' × ')+' mm';
 const $=id=>root.getElementById(id);
 const modelLabel=words('Draai door te slepen. Zoom met twee vingers of met + en −. Dubbelklik voor de beginstand.','Drag to rotate. Pinch or use + and − to zoom. Double-click to reset the view.');
 const choose=words('Standaardmaat','Standard size');
 const custom=words('Eigen maat','Custom size');
 const measureLabel=words('Maatlijnen','Dimensions');
 root.innerHTML=`
 <style>
 :host{display:block;width:100%;min-width:0;--accent:var(--ebele-accent,#006cba);--ink:var(--ebele-ink,#102542)}
 :host([hidden]){display:none}
 :host([zonder-bediening]) .tools,:host([zonder-bediening]) .grid,:host([zonder-bediening]) #err{display:none}
 *{box-sizing:border-box}
 .unit{container-type:inline-size;color:var(--ink);font:400 14px/1.35 system-ui,"Segoe UI",sans-serif}
 canvas{display:block;width:100%;height:var(--ebele-height,clamp(240px,72cqi,510px));cursor:grab;touch-action:none;outline-offset:-3px}
 canvas:active{cursor:grabbing}
 button,select,input{font:inherit;color:inherit;min-width:0;margin:0}
 :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
 .tools{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;margin:10px 0 15px}
 button,select,.number{border:1px solid #cbd6e3;background:#fff;border-radius:8px;min-height:40px}
 select,button{cursor:pointer;padding:8px 11px;font-weight:600}
 select{width:100%;text-overflow:ellipsis}
 button{display:inline-flex;align-items:center;justify-content:center;gap:7px;line-height:1.15}
 button[aria-pressed=true]{color:var(--accent);border-color:currentColor;background:#eff8ff}
 svg{width:18px;height:18px;flex-shrink:0}
 .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
 .field{display:grid;grid-template-columns:minmax(0,1fr);align-items:center;gap:6px}
 label{font-size:13px;font-weight:550}
 i{color:var(--accent);margin-left:3px}
 .number{display:flex;align-items:center;padding:0 10px;gap:4px;font-size:13px;color:#516478}
 .number:focus-within{outline:2px solid var(--accent);outline-offset:1px}
 input[type=number]{background:transparent;border:0;color:var(--ink);width:100%;font-size:16px;font-weight:600;outline:none;padding:6px 0;font-variant-numeric:tabular-nums}
 input[type=range]{width:100%;accent-color:var(--accent);height:24px;cursor:pointer}
 #err:not(:empty){font-size:13px;color:#a21c15;margin-top:8px}
 @container (max-width:480px){
 .grid{grid-template-columns:1fr;gap:8px}
 .field{grid-template-columns:minmax(0,1fr) 91px;gap:0 10px}
 label{grid-area:1/1}
 .number{grid-area:1/2/3/3;padding:0 8px}
 input[type=range]{grid-area:2/1}
 .tools{gap:7px;margin-bottom:12px}
 select,button{padding:7px;font-size:13px}
 }
 @container (max-width:350px){.tools{grid-template-columns:1fr}.number{padding:0 5px}}
 </style>
 <div class="unit">
  <canvas id="model" tabindex="0" aria-label="${modelLabel}"></canvas>
  <div class="tools">
   <select id="type" aria-label="${choose}">
    ${sizes.map((s,i)=>'<option value="'+i+'">'+(6200+i)+'  ·  '+s.join(' × ')+' mm</option>').join('')}
    <option value="-1">${custom}</option>
   </select>
   <button id="lines" type="button" aria-pressed="false">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5v14M22 5v14M5 12h14M9 8l-4 4 4 4M15 8l4 4-4 4"/></svg>${measureLabel}
   </button>
  </div>
  <div class="grid">${labels.map((title,i)=>`<div class="field">
   <label for="n${i}">${title} <i>${fields[i]}</i></label>
   <div class="number"><input id="n${i}" type="number" step="0.5" inputmode="decimal" aria-label="${title} (mm)" aria-describedby="err"><span>mm</span></div>
   <input id="s${i}" type="range" step="0.5" aria-label="${title}">
  </div>`).join('')}</div>
  <div role="status" id="err"></div>
 </div>`;
 const cv=$('model'),ctx=cv.getContext('2d');
 const sealOf=()=>max(0,['open','2z','2rs'].indexOf((host.getAttribute('afdichting')||'').toLowerCase()));
 let detail=1,dims=values.slice(),seal=sealOf(),parts=[],R,I,H,P,A,N,stamp,code;
 let yaw=-.59,pitch=.32,zoom=1,spin=0,lines=host.hasAttribute('maatlijnen');
 let running=host.hasAttribute('draaien')&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
function makeStamp(){
 const c=document.createElement('canvas');c.width=4096;c.height=256;const g=c.getContext('2d');
 g.font='bold 161px Arial, Liberation Sans, sans-serif';g.fillStyle='white';g.textAlign='center';g.textBaseline='middle';
 g.fillText('E B E L E     •     '+code.split('').join(' '),2048,133,3850);
 stamp=g.getImageData(0,0,4096,256).data;
}
// Mesh components in millimetres. Axis Z is the bearing axis.
function part(name,mat,travel,speed=0){
 const m={name,mat,travel,speed,p:[],n:[],f:[]};parts.push(m);return m;
}
function vert(m,x,y,z,nx,ny,nz){m.p.push(x,y,z);m.n.push(nx,ny,nz)}
function quad(m,i,j,k,l,flip=false){if(flip)m.f.push(i,k,j,i,l,k);else m.f.push(i,j,k,i,k,l)}
// Revolve a counterclockwise profile with separately finished surfaces.
function lathe(m,path,seg=detail===2?512:192,ox=0,oy=0){
 for(let k=1;k<path.length;k++){
  const [a,b,u,v]=path[k-1],[c,d,w,q]=path[k],len=hypot(d-b,c-a);if(len<1e-8)continue;
  const smooth=path[k-1].length>2&&path[k].length>2;
  const nx=smooth?u:(d-b)/len,nz=smooth?v:(a-c)/len,tx=smooth?w:nx,tz=smooth?q:nz;
  let base=m.p.length/3;
  for(let i=0;i<seg;i++){
   let t=i*tau/seg,x=cos(t),y=sin(t);
   vert(m,ox+a*x,oy+a*y,b,nx*x,nx*y,nz);vert(m,ox+c*x,oy+c*y,d,tx*x,tx*y,tz);
   let j=base+2*i,h=base+2*((i+1)%seg);quad(m,j,h,h+1,j+1);
  }
 }
}
function arc(path,x,z,r,t0,t1,k=detail===2?10:6){
 for(let i=0;i<=k;i++){let t=t0+(t1-t0)*i/k;path.push([x+r*cos(t),z+r*sin(t),cos(t),sin(t)])}
}
function race(outer){
 let m=part(outer?'Buitenring':'Binnenring',0,outer?-1.68:1.28,outer?0:1);
 let edge=outer?R:I,dir=outer?1:-1,rf=A*1.065,shoulder=.70*A,lip=P+dir*shoulder;
 let path=[],bevel=min((abs(edge-lip))*.19,H*.135),b=min(.10*A,bevel*.54);
 // Build the outer profile, then reflect its radius to obtain the inner race.
 let e=abs(edge-P),l=shoulder;
 arc(path,e-bevel,-H+bevel,bevel,-pi/2,0);
 arc(path,e-bevel,H-bevel,bevel,0,pi/2);
 arc(path,l+b,H-b,b,pi/2,pi);
 let t0=Math.acos((l+rf-A)/rf);
 path.push([l,rf*sin(t0)+b*.7]);
 for(let j=0;j<=20*detail;j++){let t=t0*(1-j/(10*detail));path.push([A-rf+rf*cos(t),rf*sin(t),-cos(t),-sin(t)])}
 path.push([l,-rf*sin(t0)-b*.7]);arc(path,l+b,-H+b,b,pi,1.5*pi);path.push(path[0]);
 if(!outer)path.reverse();
 lathe(m,path.map(p=>p.length==2?[P+dir*p[0],p[1]]:[P+dir*p[0],p[1],dir*p[2],p[3]]));
}
function sphere(m,x,y,z,r,s=36,k=24,flat=1){
 let start=m.p.length/3;
 for(let j=0;j<=k;j++){
  const a=pi*(j/k-.5),h=sin(a),rho=cos(a);
  for(let i=0;i<s;i++){
   const t=tau*i/s,u=rho*cos(t),v=rho*sin(t),len=hypot(u,v,h/flat);
   vert(m,x+r*u,y+r*v,z+flat*r*h,u/len,v/len,h/flat/len);
   if(j){let b=start+(j-1)*s+i,d=start+(j-1)*s+(i+1)%s;
    if(j>1)m.f.push(b,d,d+s);if(j<k)m.f.push(b,d+s,b+s)}
  }
 }
}
// Two pressed cage halves. Each window follows the curvature of its ball.
function cage(){
 const m=part('Kooi',2,-.72,.5),rivets=part('Klinknagels',3,-.72,.5);
 const half=.626,delta=pi/N,arc=P*delta/A,opening=.495;
 const K=detail===2?28:12,steps=detail===2?18:8;
 for(let i=0;i<N;i++){
  const angle=i*tau/N;
  for(let side of [-1,1]){
   function point(u,v,layer,cap=true){
    const t=angle+v*A/P,ct=cos(t),st=sin(t),r=P+u*A;
    const dx=(r*ct-P*cos(angle))/A,dy=(r*st-P*sin(angle))/A,ds=dx*dx+dy*dy;
    const f=1.023*1.023-ds,b=sqrt(f*f+.0022),q=sqrt(.0004+.5*(f+b)),height=q+layer*.072;
    const nx=dx*.5*(1+f/b)/q,ny=dy*.5*(1+f/b)/q,len=hypot(nx,ny,1),mult=(layer?1:-1)/len;
    return [r*ct,r*st,side*height*A,nx*mult,ny*mult,side*mult];
   }
   function boundary(j){
    const f=(j%K)/K,d=f*2-1;
    return [[half,d*arc],[-d*half,arc],[-half,-d*arc],[d*half,-arc]][floor(j/K)%4]
   }
   for(let j=0;j<K*4;j++){
    const [u,v]=boundary(j),d=hypot(u,v),p=opening/d,base=m.p.length/3;
    for(let k=0;k<=steps;k++){
     const kf=p+(1-p)*k/steps;
     for(let layer of [0,1])vert(m,...point(u*kf,v*kf,layer));
     if(j<K*4){
      const offset=2*(steps+1),ii=base+k*2,next=ii+offset*(j===K*4-1?1-K*4:1);
      if(k<steps){
       quad(m,ii,ii+2,next+2,next,side>0);quad(m,ii+1,ii+3,next+3,next+1,side<0);
      }
     }
    }
   }
   for(let j=0;j<K*4;j++){
    const [u,v]=boundary(j),[u2,v2]=boundary(j+1);
    for(let outer of [0,1]){
     if(outer&&floor(j/K)%2==1)continue;
     let b=m.p.length/3;
     for(let [a,t] of [[u,v],[u2,v2]]){
      const k=outer?1:opening/hypot(a,t),theta=angle+t*k*A/P;
      let nx=outer?Math.sign(a)*cos(theta):-(a*cos(angle)-t*sin(angle))/hypot(a,t);
      let ny=outer?Math.sign(a)*sin(theta):-(a*sin(angle)+t*cos(angle))/hypot(a,t);
      for(let layer of [0,1]){let pt=point(a*k,t*k,layer);vert(m,pt[0],pt[1],pt[2],nx,ny,0)}
     }
     quad(m,b,b+2,b+3,b+1,outer?side<0:side>0);
    }
   }
   sphere(rivets,P*cos(angle+delta),P*sin(angle+delta),side*.106*A,A*.19,24*detail,12*detail,.48);
  }
 }
}
function build(level=2){
 detail=level;
 parts=[];I=dims[0]/2;R=dims[1]/2;H=dims[2]/2;P=(R+I)/2;
 A=min((R-I)*.31,H*.685);N=clamp(round(1.94*P/A),5,40);
 race(true);race(false);
 let balls=part('Kogels',1,0,.5);
 for(let i=0;i<N;i++){let t=tau*i/N;sphere(balls,P*cos(t),P*sin(t),0,A,48*detail,32*detail)}
 cage();
 if(seal){
  for(let side of [-1,1]){
   let m=part(side>0?'Afdichting voor':'Afdichting achter',seal==1?4:5,side*2.59);
   let path=[[-.688,-.24],[.69,-.24],[.69,-.09],[.64,-.05],[.54,-.05],[.5,-.105],[.38,-.105],[.35,-.06],[-.34,-.06],[-.41,-.14],[-.53,-.14],[-.56,-.075],[-.655,-.075],[-.688,-.12],[-.688,-.24]];
   if(side<0)path.reverse();lathe(m,path.map(([r,z])=>[P+r*A,side*(H+z*A)]));
  }
 }
 for(let m of parts){m.p=new Float32Array(m.p);m.n=new Float32Array(m.n);m.f=new Uint32Array(m.f);m.v=new Float32Array(m.p.length);m.norm=new Float32Array(m.p.length)}
 makeStamp();
}
// Device-resolution renderer. A separate 2D layer carries the shadow and dimension marks.
const vertShader=`#version 300 es
precision highp float;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 nor;
uniform vec4 box,rot;
uniform vec4 move;
uniform vec4 measure4;
out vec3 localPos;
out vec3 normalView;
out vec3 localN;
vec3 transformP(vec3 p,float delta) {
 float x=p.x*move.y-p.y*move.x;
 float y=p.x*move.x+p.y*move.y;
 float z=p.z+delta;
 vec2 v=vec2(x*rot.y+z*rot.x,z*rot.y-x*rot.x);
 return vec3(v.x,y*rot.w-v.y*rot.z,y*rot.z+v.y*rot.w);
}
void main(){
 vec3 p=transformP(pos,move.z);
 localPos=pos;localN=nor;
 normalView=transformP(nor,0.);
 gl_Position=vec4(box.xy+p.xy*box.zw,-p.z/(measure4.x*4.+measure4.y*1.1),1.);
}`;
const fragShader=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec3 localPos;
in vec3 normalView;
in vec3 localN;
uniform vec4 rot,move,measure4;
uniform float spreadF;
uniform sampler2D engraving;
out vec4 color;
float band(float x,float middle,float size,float edge){
 return 1.-smoothstep(size-edge,size+edge,abs(x-middle));
}
float hash(vec2 p){
 vec3 h=fract(p.xyx*vec3(.1031,.1021,.0973));
 h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);
}
float studio(vec3 v, float b){
 float u=v.x, h=v.y;
 float sky=.12+.21*(.5+.5*h)+.16*v.z;
 sky+=.41*smoothstep(-.05,.34,-h)+.18*band(h,-.54,.18,b+.045);
 sky+=.71*band(h+.30*u,.58,.245,b)+.51*band(u-.22*h,-.75,.125,b);
 sky+=.50*band(u+.11*h,.65,.14,b);
 sky-=.27*band(h+.13*u,.007,.084,b)+.25*band(u+.18*h,-.38,.085,b);
 sky+=.29*band(u-.13*h,.24,.046,b)*smoothstep(0.,.78,v.z);
 return clamp(sky,.047,1.08);
}
void main(){
 vec3 p=localPos,n=normalize(normalView),nl=normalize(localN);
 float R=measure4.x,H=measure4.y,P=measure4.z,A=measure4.w;
 float r=length(p.xy),z=abs(p.z),I=2.*P-R;
 float theta=atan(p.y,p.x);
 vec2 dir=vec2(p.x*move.y-p.y*move.x,p.x*move.x+p.y*move.y)/r;
 vec3 refl=2.*n.z*n-vec3(0.,0.,1.);
 int kind=int(move.w+.5);
 if(kind==1||kind==3)refl.xy+=dir*.14;
 float env=studio(refl,kind==1?.065:.128);
 float grain=hash(gl_FragCoord.xy)-.5;
 float m=abs(nl.z);
 float L=env,ao=1.;
 vec3 tint=vec3(.957,.981,1.026);
 if(kind==0||kind==4){
  float face=smoothstep(.924,.9999,m);
  float a=atan(dir.y*rot.w+dir.x*rot.x*rot.z,dir.x*rot.y);
  float stripe=cos(2.*a-1.11+rot.x*.54+rot.z*.35);
  float lobe=.62+.242*stripe+.095*cos(4.*a+1.6)+.092*band(stripe,.76,.14,.12)+.073*sin(a+.7);
  lobe-=.12*band(stripe,-.87,.07,.08);
  float groove=r*147.;
  float grind=.019*sin(groove+1.8*sin(41.*r))*(1.-smoothstep(1.3,3.8,fwidth(groove)));
  float finish=sin(z*108.+sin(z*21.))*.015*(1.-smoothstep(1.5,4.,fwidth(z)*108.));
  L=mix(.84*env+.096+.052*n.y+finish,.89*lobe+.11*env+grind,face)+grain*.031;
  float edge=min(R-r,r-I);
  float inside=smoothstep(.03*A,.21*A,edge);
  ao*=1.-inside*(1.-spreadF*.85)*.74*smoothstep(.02*A,1.04*A,H-z);
  if(r<I+.05*A)ao*=.49+.51*pow(clamp(z/H,0.,1.),1.1);
  if(kind==4){ao*=.86;tint=vec3(.896,.97,1.067);}
  float mid=(R+P+.7*A)*.5,ht=(R-P-.7*A)*.56;
  vec2 uv=vec2(.5+(1.570796327-theta)*mid/(16.*ht),.5-(r-mid)/ht);
  float alpha=texture(engraving,uv).a;
  if(kind==0&&r>P&&p.z>H-.04*A)L=mix(L,.106+.065*L,alpha*face*.87);
  if(kind==0&&r<P&&p.z>H-.04*A){
   float dotR=length(p.xy-(I+P-.70*A)*.5*vec2(.66746,-.74464));
   L*=.33+.67*smoothstep(.072*A,.087*A,dotR);
  }
 }else if(kind==1){
  float side=abs(r-P)/A;
  ao=1.-(1.-spreadF)*(.59*side*side+.42*(1.-smoothstep(.2,.99,z/A)));
  L=clamp(1.27*env-.114+.075*n.y,.067,1.07);
  tint=vec3(.935,.981,1.045);
 }else if(kind==2||kind==3){
  float d=abs(r-P)/A;
  L=env*.57+.3+n.y*.12+grain*.025;
  tint=vec3(1.05,.81,.50);
  if(kind==3){tint=vec3(1.09,.86,.54);L=.76*env+.17;}
  ao=1.-(1.-spreadF)*(.12+.37*d+.21*(1.-smoothstep(.08,.98,z/A)));
 }else{
  L=.119+n.y*.061+env*.082+grain*.012+.053*cos(2.*theta-.5);
  tint=vec3(.47,.74,1.16);
  if(m<.95)L*=.66;
 }
 color=vec4(tint*L*ao,1.);
}`;
function createGPU(){
 try{
  const c=document.createElement('canvas'),gl=c.getContext('webgl2',{alpha:true,antialias:true,depth:true,premultipliedAlpha:true,preserveDrawingBuffer:false});
  if(!gl||!gl.createShader)return null;
  const program=gl.createProgram();
  for(let [type,src] of [[gl.VERTEX_SHADER,vertShader],[gl.FRAGMENT_SHADER,fragShader]]){
   const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
  const u={};for(const k of ['box','rot','measure4','move','spreadF','engraving'])u[k]=gl.getUniformLocation(program,k);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.uniform1i(u.engraving,0);
  let sets=[],previous=null;
  function refreshMesh(){
   for(let o of sets){gl.deleteVertexArray(o.vao);o.buffers.forEach(b=>gl.deleteBuffer(b))}
   sets=parts.map(m=>{
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);
    let buffers=[m.p,m.n,m.f].map((data,index)=>{
     const buf=gl.createBuffer(),target=index===2?gl.ELEMENT_ARRAY_BUFFER:gl.ARRAY_BUFFER;
     gl.bindBuffer(target,buf);gl.bufferData(target,data,gl.STATIC_DRAW);
     if(index<2){gl.enableVertexAttribArray(index);gl.vertexAttribPointer(index,3,gl.FLOAT,false,0,0)}
     return buf;
    });
    return {vao,buffers,m};
   });
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,4096,256,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(stamp.buffer));
   gl.generateMipmap(gl.TEXTURE_2D);previous=parts;
  }
  c.addEventListener('webglcontextlost',e=>{e.preventDefault();gpu=null;invalidate()});
  const render=(a,b,quality,cx,cy,scale,sx,y0,p0,rev)=>{
   if(gl.isContextLost())return null;
   if(c.width!==a||c.height!==b){c.width=a;c.height=b}
   if(gl.drawingBufferWidth!==a||gl.drawingBufferHeight!==b)return null;
   if(previous!==parts)refreshMesh();
   gl.viewport(0,0,a,b);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
   gl.uniform4f(u.measure4,R,H,P,A);gl.uniform1f(u.spreadF,rev);
   function view(x,angle){
    gl.uniform4f(u.box,2*x*quality/a-1,1-2*cy*quality/b,scale*quality*2/a,scale*quality*2/b);
    gl.uniform4f(u.rot,sin(angle),cos(angle),sin(p0),cos(p0));
    for(let {vao,m} of sets){
     const theta=spin*(m.speed===.5?.5*(1-A/P):m.speed);
     gl.uniform4f(u.move,sin(theta),cos(theta),m.travel*R*rev,m.mat);
     gl.bindVertexArray(vao);gl.drawElements(gl.TRIANGLES,m.f.length,gl.UNSIGNED_INT,0);
    }
   }
   view(cx,y0);if(lines)view(sx,pi/2);
   if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)return null;
   return c;
  };
  render.dispose=()=>gl.getExtension('WEBGL_lose_context')?.loseContext();
  return render;
 }catch(e){console.warn(e);return null}
}
let gpu=createGPU();

// Orthographic software renderer. Only the nearest visible fragment gets shaded.
let W,hgt,im,dep,normal,attr,localZ,angleBuf,mat,stampR;
function allocate(w,h){
 if(W===w&&hgt===h)return;
 W=w;hgt=h;let size=w*h;im=ctx.createImageData(w,h);dep=new Float32Array(size);normal=new Float32Array(size*3);attr=new Float32Array(size);localZ=new Float32Array(size);angleBuf=new Float32Array(size);mat=new Uint8Array(size);
}
function raster(m,cx,cy,scale,yaw0,pitch0,explode0){
 const {v,n,p,norm,f}=m,sy=sin(yaw0),cyaw=cos(yaw0),s=sin(pitch0),c=cos(pitch0),tr=m.travel*R*explode0;
 const a=spin*(m.speed===.5?.5*(1-A/P):m.speed),sn=sin(a),cs=cos(a);
 for(let i=0;i<p.length;i+=3){
  let x=p[i]*cs-p[i+1]*sn,y=p[i]*sn+p[i+1]*cs,z=p[i+2]+tr;
  let z1=z*cyaw-x*sy;
  v[i]=cx+(x*cyaw+z*sy)*scale;v[i+1]=cy-(y*c-z1*s)*scale;v[i+2]=y*s+z1*c;
  x=n[i]*cs-n[i+1]*sn;y=n[i]*sn+n[i+1]*cs;z=n[i+2];
  z1=z*cyaw-x*sy;
  norm[i]=x*cyaw+z*sy;norm[i+1]=y*c-z1*s;norm[i+2]=y*s+z1*c;
 }
 for(let t=0;t<f.length;t+=3){
  let i=f[t]*3,j=f[t+1]*3,k=f[t+2]*3, x=v[i],y=v[i+1],bx=v[j]-x,by=v[j+1]-y,dx=v[k]-x,dy=v[k+1]-y;
  let determinant=bx*dy-by*dx;if(abs(determinant)<1e-6)continue;
  let l=max(0,ceil(min(x,v[j],v[k]))),r=min(W-1,floor(max(x,v[j],v[k]))),lo=max(0,ceil(min(y,v[j+1],v[k+1]))),hi=min(hgt-1,floor(max(y,v[j+1],v[k+1])));
  if(l>r||lo>hi)continue;
  let du=dy/determinant,dv=-by/determinant,uy=-dx/determinant,vy=bx/determinant;
  for(let row=lo;row<=hi;row++){
   let u=(l-x)*du+(row-y)*uy,vv=(l-x)*dv+(row-y)*vy;
   for(let col=l,index=row*W+l;col<=r;col++,index++,u+=du,vv+=dv){
    if(u<-.00001||vv<-.00001||u+vv>1.00001)continue;
    let q=1-u-vv,z=v[i+2]*q+v[j+2]*u+v[k+2]*vv;
    if(z<=dep[index])continue;
    dep[index]=z;mat[index]=m.mat;let ii=3*index;
    normal[ii]=norm[i]*q+norm[j]*u+norm[k]*vv;
    normal[ii+1]=norm[i+1]*q+norm[j+1]*u+norm[k+1]*vv;
    normal[ii+2]=norm[i+2]*q+norm[j+2]*u+norm[k+2]*vv;
    let X=p[i]*q+p[j]*u+p[k]*vv,Y=p[i+1]*q+p[j+1]*u+p[k+1]*vv;
    attr[index]=sqrt(X*X+Y*Y);localZ[index]=p[i+2]*q+p[j+2]*u+p[k+2]*vv;
    angleBuf[index]=Math.atan2(Y,X)+a;
   }
  }
 }
}
// Gradient softboxes and black flags in a virtual photography studio
function smooth(x){x=clamp(x,0,1);return x*x*(3-2*x)}
function band(v,center,r,blur){return smooth((r+blur-abs(v-center))/(2*blur))}
function shade(scale,yaw0,pitch0,ex){
 const data=im.data,sy=sin(yaw0),cy=cos(yaw0),sp=sin(pitch0),cp=cos(pitch0);
 const ax=sy,ay=-cy*sp,az=cy*cp;
 for(let i=0;i<W*hgt;i++){
  if(dep[i]<-1e6)continue;
  let kind=mat[i],ii=i*3,nx=normal[ii],ny=normal[ii+1],nz=normal[ii+2],len=1/sqrt(nx*nx+ny*ny+nz*nz+.0000001);
  nx*=len;ny*=len;nz*=len;
  let r=attr[i],z=localZ[i],th=angleBuf[i],axial=abs(nx*ax+ny*ay+nz*az);
  let u=2*nz*nx,v=2*nz*ny,w=2*nz*nz-1;
  if(kind===1||kind===3){u+=.16*cos(th);v+=.16*sin(th)}
  let blur=kind===1?.065:.128;
  let env=42+58*(v*.5+.5)+87*smooth(-v*3)+56*band(v,-.55,.14,blur+.03);
  env+=146*band(v+.33*u,.56,.25,blur)+100*band(u-.28*v,-.71,.12,blur);
  env+=95*band(u+.09*v,.69,.145,blur)+33*w;
  env-=78*band(v+.16*u,.005,.084,blur)+77*band(u+.2*v,-.44,.09,blur);
  env+=48*band(u-.1*v,.19,.05,blur)*smooth(w*3);
  env=clamp(env,16,282);
  let ao=1,L=env,red=.96,green=.99,blue=1.04;
  let noise=((Math.imul(i,1597334677)^Math.imul(i+1801,3812015801))>>>20)/4096-.5;
  let grain=sin(r*125+2*sin(34*r)+noise*.8)*4*smooth((scale-25)*.033)+noise*8;
  if(kind==0||kind==4){
   let face=smooth((axial-.945)*19);
   let radial=cos(th)*cy,vertical=sin(th)*cp+cos(th)*sy*sp;
   let a=Math.atan2(vertical,radial);
   let stripe=cos(2*a-1.08+sy*.58+sp*.3);
   let lobe=155+65*stripe+23*cos(4*a+1.6)+30*band(stripe,.76,.13,.1)+23*sin(a+.7);
   lobe-=32*band(stripe,-.87,.07,.08);
   L=(1-face)*(.88*env+21+10*ny+sin(z*86)*3*smooth((scale-20)*.05)+noise*6)+face*(.82*lobe+.18*env+grain);
   let dist=abs(r-P),edge=min(R-r,r-I);
   let recess=dist<(R-I)*.5-.07*A&&abs(z)<H-.06*A;
   if(recess)ao*=1-(1-ex*.85)*.65*smooth((H-abs(z))/(.82*A));
   if(r<I+.05*A)ao*=.63+.37*abs(z)/H;
   if(kind==4){ao*=.86;blue=1.08}
   if(kind===0&&face>.96&&r<P&&z>H-.04*A){
    const innerMid=(I+P-.70*A)*.5;
    let theta=th-spin;
    if((r-innerMid)**2+2*r*innerMid*(1-cos(theta+.84))<(.08*A)**2)L*=.38;
   }
   if(kind==0&&face>.96&&r>P&&z>H-.04*A){
    let mid=(R+P+.7*A)/2,ht=(R-P-.7*A)*.56;
    let px=round((pi/2-th)*mid*256/ht+2048),py=round(128-(r-mid)*256/ht);
    if(px>=0&&px<4096&&py>=0&&py<256){
     let alpha=stamp[(px+4096*py)*4+3]/255;L=L*(1-.79*alpha)+15*alpha;
    }
   }
  }else if(kind==1){
   let side=abs(r-P)/A;
   ao=1-(1-ex)*(.64*side*side+.30*(1-smooth(abs(z)/A)));
   L=clamp((env-46)*1.28+27+ny*15,19,280)+noise*3;
   if(!ex)L*=.66+.34*smooth((abs(z)/A-.35)*1.65);
   blue=1.07;red=.93;
  }else if(kind==2||kind==3){
   L=env*.57+76+ny*28+noise*6;
   red=1.07;green=.824;blue=.505;
   if(kind==3){red=1.18;green=.91;blue=.53;L=env*.81+46}
   ao=1-(1-ex)*(.12+.37*abs(r-P)/A+.21*(1-smooth(abs(z)/A)));
  }else{
   L=26+ny*14+env*.082+noise*5+12*cos(th*2-.5);
   red=.48;green=.75;blue=1.21;
   if(axial<.95)L*=.66;
  }
  // Short-range contact shadow from neighbouring surfaces
  if(kind!==0||axial<.96){
   let oc=0,st=max(1,round(scale*A*.042)),threshold=A*.065;
   if(i>W*st+st&&i<W*(hgt-st)-st){
    for(let d of [st,-st,st*W,-st*W]){
     let dz=dep[i+d]-dep[i];
     if(dz>threshold&&dz<A*1.6)oc+=min(1,dz/(A*.26));
    }
   }
   ao*=1-.032*oc;
  }
  let end=i*4;L*=ao;
  data[end]=L*red;data[end+1]=L*green;data[end+2]=L*blue;data[end+3]=255;
 }
}
const temp=document.createElement('canvas'),g=temp.getContext('2d');
function renderTo(target,w,h,quality){
 let rev=0,y0=lines?0:yaw,p0=lines?0:pitch;
 let travel=rev*(seal?2.59:1.68)*R;
 let halfW=R*abs(cos(y0))+(H+travel)*abs(sin(y0));
 let halfH=R*hypot(cos(p0),sin(y0)*sin(p0))+(H+travel)*abs(cos(y0)*sin(p0));
 let scale=lines?min((max(w,110)-85)/(R*2.1+H*2),max(10,h-100)/(2*R)):zoom*min(w*.445/max(halfW,.5*R),h*.435/max(halfH,.72*R));
 let centerOffset=seal?0:.20*rev*R*scale;
 let cx=lines?(w-2*H*scale-53)/2:w*.5+sin(y0)*centerOffset,cy=lines?h*.5:h*.47+sin(p0)*cos(y0)*centerOffset;
 let a=round(w*quality),b=round(h*quality);
 let sx=cx+R*scale+48+H*scale;
  target.clearRect(0,0,w,h);
 
 if(!lines){
  target.save();target.translate(w/2+.03*scale*R,h*.47+scale*halfH-.004*h);
  target.scale(scale*max(.48*R,halfW)*1.07,scale*R*.106);
  let grad=target.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,'rgba(20,33,48,'+(.34-.18*rev)+')');grad.addColorStop(.46,'rgba(32,45,63,0.12)');grad.addColorStop(1,'rgba(66,77,92,0)');
  target.fillStyle=grad;target.fillRect(-1,-1,2,2);target.restore();
 }
 target.imageSmoothingEnabled=true;target.imageSmoothingQuality='high';
 let frame=null;
 if(gpu){
  try{
   frame=gpu(a,b,quality,cx,cy,scale,sx,y0,p0,rev);
  }catch(e){gpu=null;console.warn(e)}
 }
 if(frame)target.drawImage(frame,0,0,w,h);
 else {
  // Overlap software strips so contact shadows remain continuous at high resolution.
  const tile=min(b,max(128,2*floor(920000/a))),pad=tile===b?0:ceil(scale*quality*A*.042)+3;
  const bh=tile+pad*2;
  allocate(a,bh);
  if(temp.width!==a||temp.height!==bh){temp.width=a;temp.height=bh}
  for(let offset=0;offset<b;offset+=tile){
   const rows=min(tile,b-offset);dep.fill(-1e8);im.data.fill(0);
   for(let m of parts)raster(m,cx*quality,cy*quality-offset+pad,scale*quality,y0,p0,rev);
   if(lines)for(let m of parts)raster(m,sx*quality,cy*quality-offset+pad,scale*quality,pi/2,0,0);
   shade(scale*quality,y0,p0,rev);
   g.putImageData(im,0,0);
   target.drawImage(temp,0,pad,a,rows,0,offset*h/b,w,rows*h/b);
  }
 }
 if(lines)measure(target,cx,cy,sx,scale,w);
}
function measure(t,x,y,sx,k,w){
 t.save();t.strokeStyle='#0663df';t.fillStyle='#0654bd';t.lineWidth=1.15;t.font='600 13px Arial';t.textAlign='center';t.textBaseline='middle';
 function line(a,b,c,d){t.beginPath();t.moveTo(a,b);t.lineTo(c,d);t.stroke()}
 function mark(a,b,y0,y1,label,side){
  let s=side?1:-1;line(a,y0,a,y1+s*5);line(b,y0,b,y1+s*5);line(a,y1,b,y1);
  for(let v of [a,b]){let u=v==a?1:-1;line(v,y1,v+u*5,y1-2.5);line(v,y1,v+u*5,y1+2.5)}
  let half=t.measureText(label).width/2+3;
  t.fillText(label,clamp((a+b)/2,half,w-half),y1+14*s);
 }
 mark(x-R*k,x+R*k,y,y-R*k-15,'D = '+fmt(dims[1])+' mm',false);
 mark(x-I*k,x+I*k,y,y+R*k+15,'d = '+fmt(dims[0])+' mm',true);
 mark(sx-H*k,sx+H*k,y-R*k,y-R*k-15,'B = '+fmt(dims[2])+' mm',false);
 t.restore();
}
let active=false,last=0,settle=0,queued=0,dirty=true,visible=true,closed=false;
function draw(quick){
 const w=round(cv.clientWidth),h=round(cv.clientHeight);if(!w||!h)return;
 const dpr=globalThis.devicePixelRatio||1;
 let ratio=gpu?min(quick?max(dpr,1.5):max(dpr,2.5),quick?2.5:3,(quick?1792:2800)/max(w,h)):quick?min(1.35,max(1.0,720/sqrt(w*h))):min(3,1900/sqrt(w*h));
 const a=round(w*ratio),b=round(h*ratio);if(cv.width!==a||cv.height!==b){cv.width=a;cv.height=b}
 ctx.setTransform(a/w,0,0,b/h,0,0);
 renderTo(ctx,w,h,ratio);
}
function tick(t){
 queued=0;
 if(closed||!visible||!cv.clientWidth||!cv.clientHeight)return;
 const dt=last?min(.065,(t-last)/1000):0;last=t;
 const moving=running&&!lines&&!pointers.size;
 if(moving)spin+=dt*1.5;
 const quick=active||moving;
 if(dirty||(!quick&&detail!==2)){build(quick?1:2);dirty=false}
 draw(quick);
 if(moving)invalidate();
}
function invalidate(fast=false){
 if(closed||!visible)return;
 if(fast){active=true;clearTimeout(settle);settle=setTimeout(()=>{active=false;invalidate()},155)}
 if(!queued)queued=requestAnimationFrame(tick);
}
function sync(notify=false){
 const idx=sizes.findIndex(s=>s.every((v,i)=>v===dims[i]));
 $('type').value=String(idx);
 code=(idx<0?dims.join('×'):String(idx+6200))+(seal?seal===1?'-2Z':'-2RS':'');
 const bounds=limits(dims);
 for(let i=0;i<3;i++){
  const n=$('n'+i),s=$('s'+i),[lo,hi]=bounds[i];
  n.min=s.min=lo;n.max=s.max=hi;
  if(n!==root.activeElement||n.valueAsNumber!==dims[i])n.value=dims[i];
  s.value=dims[i];s.setAttribute('aria-valuetext',fmt(dims[i])+' mm');
 }
 $('err').textContent='';
 cv.setAttribute('aria-label',words('Kogellager ','Ball bearing ')+code+', '+sizeName()+'. '+modelLabel);
 dirty=true;invalidate(true);
 if(notify)host.dispatchEvent(new CustomEvent('maatwijziging',{bubbles:true,composed:true,
  detail:{lager:idx<0?null:6200+idx,d:dims[0],D:dims[1],B:dims[2],afmetingen:dims.slice(),afdichting:['open','2z','2rs'][seal]}}));
}
function setSize(next){
 const changed=dims.some((v,i)=>v!==next[i]);
 dims=next.slice();sync(changed);
}
function refresh(name){
 if(name==='afdichting'){seal=sealOf();sync();return}
 if(name==='draaien')running=host.hasAttribute('draaien');
 lines=host.hasAttribute('maatlijnen');
 $('lines').setAttribute('aria-pressed',String(lines));invalidate();
}
function home(){yaw=-.59;pitch=.32;zoom=1;host.removeAttribute('maatlijnen');invalidate()}
$('lines').onclick=()=>host.toggleAttribute('maatlijnen');
$('type').onchange=e=>{
 const idx=Number(e.target.value);
 if(idx<0){$('n0').focus();$('n0').select();return}
 zoom=1;setSize(sizes[idx]);
};
for(let i=0;i<3;i++){
 const n=$('n'+i),slider=$('s'+i);
 function apply(v){
  const next=dims.slice();next[i]=v;
  if(!valid(next)){
   const [lo,hi]=limits(dims)[i];
   $('err').textContent=words('Kies '+lo+' tot '+hi+' mm in stappen van 0,5 mm.','Choose '+lo+' to '+hi+' mm in 0.5 mm steps.');
   return;
  }
  setSize(next);
 }
 slider.oninput=()=>apply(slider.valueAsNumber);
 n.oninput=()=>apply(n.valueAsNumber);
 n.onkeydown=e=>{if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();n.blur()}};
 n.onblur=()=>{n.value=dims[i];$('err').textContent='';if($('type').value==='-1')sync()};
}
function magnify(k){if(lines)home();zoom=clamp(zoom*k,.48,3.8);invalidate(true)}
cv.addEventListener('wheel',e=>{
 if(!e.ctrlKey&&!e.metaKey&&root.activeElement!==cv)return;
 e.preventDefault();magnify(Math.exp(clamp(-e.deltaY*.0016,-.3,.3)))
},{passive:false});
function orbit(dx,dy){
 if(lines){host.removeAttribute('maatlijnen');yaw=pitch=0;zoom=1}
 yaw+=dx;pitch=clamp(pitch+dy,-pi/2,pi/2);invalidate(true);
}
let pointers=new Map();
function distance(){let [[a,b],[c,d]]=[...pointers.values()];return max(2,hypot(a-c,b-d))}
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY])};
cv.onpointermove=e=>{
 if(!pointers.has(e.pointerId))return;
 let [x,y]=pointers.get(e.pointerId),d=pointers.size===2?distance():0;
 pointers.set(e.pointerId,[e.clientX,e.clientY]);
 if(d)magnify(distance()/d);
 else if(pointers.size===1)orbit((e.clientX-x)*.009,(e.clientY-y)*.009);
};
cv.onlostpointercapture=cv.onpointerup=cv.onpointercancel=e=>{pointers.delete(e.pointerId);invalidate()};
cv.ondblclick=home;
cv.onkeydown=e=>{
 const action=new Map([['ArrowLeft',()=>orbit(-.1,0)],['ArrowRight',()=>orbit(.1,0)],['ArrowUp',()=>orbit(0,-.1)],['ArrowDown',()=>orbit(0,.1)],['+',()=>magnify(1.15)],['-',()=>magnify(1/1.15)],['Home',home],[' ',()=>host.toggleAttribute('draaien')]]).get(e.key);
 if(action){e.preventDefault();action()}
};
const pointersObserver=new ResizeObserver(()=>invalidate(true));
pointersObserver.observe(cv);
const visibilityObserver=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{
 visible=entries[entries.length-1].isIntersecting;
 if(visible){last=0;invalidate()}
 else{cancelAnimationFrame(queued);queued=0}
});
visibilityObserver?.observe(cv);
sync();refresh('maatlijnen');
return {
 read:()=>dims.slice(),set:setSize,refresh,
 reset(){home();spin=0;setSize(initial(host))},
 dispose(){
  closed=true;pointersObserver.disconnect();visibilityObserver?.disconnect();
  clearTimeout(settle);cancelAnimationFrame(queued);gpu?.dispose?.();
  parts=[];root.replaceChildren();
 }
};
}
customElements.define('ebele-lager',EbeleLager);
})();
