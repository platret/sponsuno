function e(e,t){let n=(e.length-1)*48,r=new Float32Array((n+1)*7),i=new Float32Array(n+1);for(let t=0;t<=n;t++){let a=t/n*(e.length-1),o=Math.min(e.length-2,Math.floor(a)),s=a-o,c=e[Math.max(0,o-1)],l=e[o],u=e[o+1],d=e[Math.min(e.length-1,o+2)];for(let e=0;e<7;e++)r[t*7+e]=.5*(2*l[e]+(u[e]-c[e])*s+(2*c[e]-5*l[e]+4*u[e]-d[e])*s*s+(3*l[e]-c[e]-3*u[e]+d[e])*s*s*s);if(t){let e=t*7,n=e-7;i[t]=i[t-1]+Math.hypot(r[e]-r[n],r[e+1]-r[n+1],r[e+2]-r[n+2])}}let a=new Float32Array(t*7),o=0;for(let e=0;e<t;e++){let s=e/(t-1)*i[n];for(;o<n-1&&i[o+1]<s;)o++;let c=(s-i[o])/(i[o+1]-i[o]||1);for(let t=0;t<7;t++)a[e*7+t]=r[o*7+t]*(1-c)+r[(o+1)*7+t]*c}return a}function t(e,t){let n=e.getContext(`webgl2`,{antialias:!0,alpha:!0,premultipliedAlpha:!0,powerPreference:`low-power`});if(!n)return null;let r=(e,t)=>{let r=n.createProgram();for(let[i,a]of[[n.VERTEX_SHADER,e],[n.FRAGMENT_SHADER,t]]){let e=n.createShader(i);n.shaderSource(e,a),n.compileShader(e),n.attachShader(r,e)}return n.linkProgram(r),n.getProgramParameter(r,n.LINK_STATUS)?r:null},i=r(`#version 300 es
layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec3 t;layout(location=3) in vec3 uv;
uniform vec4 uView;uniform vec3 uCam;uniform mat4 uL;
out vec3 P,N,T,U;out vec4 S;
void main(){
  P=p;N=n;T=t;U=uv;S=uL*vec4(p+n*uCam.z*.0016,1.);
  float w=(uCam.z-p.z)/uCam.z;
  vec2 q=(p.xy-uCam.xy)/w+uCam.xy;
  q=(q-uView.xy)/uView.zw*2.-1.;
  gl_Position=vec4(vec2(q.x,-q.y)*w,-p.z/uCam.z*.9*w,w);
}`,`#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 P,N,T,U;in vec4 S;
uniform vec3 uCam,uKey;uniform sampler2DShadow uSh;uniform sampler2D uText;uniform vec4 uTone,uPrint;
out vec4 o;
float h1(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float box(vec3 r,vec3 c,vec3 ux,vec3 uy,vec2 s,float e){float z=dot(r,c);vec2 q=vec2(dot(r,ux),dot(r,uy))/max(z,.05);vec2 d=abs(q)-s;return step(0.,z)*(1.-smoothstep(-e,e,d.x))*(1.-smoothstep(-e,e,d.y));}
void main(){
  vec3 n=normalize(N),t=normalize(T-n*dot(normalize(N),T)),b=cross(n,t);
  // every colour below is linear light
  float thread=vn(vec2(U.y*210.,U.x*2.4))-.5,slub=vn(vec2(U.y*74.,U.x*1.1))-.5;
  vec3 nn=normalize(n+b*(thread*.10+slub*.035));
  vec3 tt=normalize(t+n*slub*.025);
  vec3 V=normalize(vec3(uCam.xy,uCam.z)-P),L=uKey,H=normalize(L+V);
  float nl=dot(nn,L);
  // shadow of the band on itself
  vec3 s=S.xyz*.5+.5;float sh=0.;float a=h1(gl_FragCoord.xy)*6.283;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));
  for(int i=0;i<24;i++){float f=float(i)+.5;float r=sqrt(f/24.);float g=f*2.39996;sh+=texture(uSh,vec3(s.xy+R*vec2(cos(g),sin(g))*r*.0085,s.z-.0012));}
  sh/=24.;
  float lit=sh*smoothstep(-.02,.62,nl);
  // woven letters: Tintenblau thread in the Bernstein ground, on the face only
  vec2 q=vec2((U.x-uPrint.x)/uPrint.y+.5,U.y/uPrint.z*.5+.5);
  float ink=uPrint.w*step(.5,U.z)*step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.)*texture(uText,clamp(q,0.,1.)).a;
  vec3 deep=mix(vec3(.060,.0075,.0022),vec3(.004,.008,.016),ink),base=mix(vec3(.92,.222,.026),vec3(.0045,.0105,.024),ink),hot=mix(vec3(1.,.47,.14),vec3(.05,.042,.04),ink);
  float wrap=clamp(nl*.55+.45,0.,1.);
  vec3 c=mix(deep,base*.52,wrap*wrap*(.3+.7*sh));
  c+=base*lit*.66;
  // satin: highlights across the threads
  float th=dot(tt,H),sn=sqrt(max(0.,1.-th*th));
  float s1=pow(sn,260.),s2=pow(sn,26.);
  c+=hot*(s2*.46+s1*1.1)*lit*uTone.x;
  // the second, broad light from the right, and the sky of the room
  vec3 L2=normalize(vec3(.82,-.1,.5)),H2=normalize(L2+V);float t2=dot(tt,H2);
  c+=base*.30*smoothstep(0.,1.,dot(nn,L2));
  c+=hot*pow(sqrt(max(0.,1.-t2*t2)),70.)*smoothstep(.05,.6,dot(nn,L2))*.22*uTone.x;
  // softboxes in the lacquer-smooth face
  vec3 r=reflect(-V,normalize(mix(n,nn,.45)));
  float k1=box(r,normalize(vec3(-.55,-.62,.56)),normalize(vec3(.75,-.66,0.)),normalize(vec3(.36,.41,.84)),vec2(.95,.24),.16);
  float k2=box(r,normalize(vec3(.86,.1,.5)),normalize(vec3(0.,1.,0.)),normalize(vec3(-.5,0.,.86)),vec2(1.2,.12),.14);
  float k3=box(r,normalize(vec3(0.,-.95,.3)),normalize(vec3(1.,0.,0.)),normalize(vec3(0.,.3,.95)),vec2(2.2,.34),.2);
  float fr=.045+.75*pow(1.-max(dot(n,V),0.),4.);
  c+=vec3(1.,.83,.64)*(k1*(.15+fr)+k3*(.05+fr*.9))*(.2+.8*sh)*uTone.y*(1.-.7*ink);
  c+=vec3(1.,.72,.5)*k2*(.06+fr*.8)*uTone.y*(1.-.7*ink);
  // cool rim: the ink-blue room at grazing angles
  float g=pow(1.-max(dot(n,V),0.),2.4);
  c=mix(c,c*.55+vec3(.040,.085,.17)*uTone.z,g*.6*(1.-.6*ink));
  // woven selvage: one fine groove near each edge
  float e=abs(U.y);
  c*=1.-.34*smoothstep(.014,.002,abs(e-.885))*step(.5,abs(U.z*2.-1.));
  c*=1.+thread*.15+slub*.05;
  c*=uTone.w;
  c=c/(1.+max(max(c.r,c.g),c.b)*.12)*1.08;
  c=pow(clamp(c,0.,1.),vec3(1./2.2));
  c+=(h1(gl_FragCoord.xy+7.)-.5)*.02;
  o=vec4(clamp(c,0.,1.),1.);
}`),a=r(`#version 300 es
layout(location=0) in vec3 p;uniform mat4 uL;void main(){gl_Position=uL*vec4(p,1.);}`,`#version 300 es
precision lowp float;void main(){}`);if(!i||!a)return null;let o=t.samples??300,s=t.camera,c=t.thickness??.1,l=2/(t.square??3.4),u=t.tone??[1,1,1,1],d=t.key??[-.5,-.62,.62],f=Math.hypot(...d),p=d.map(e=>e/f),m=Array.from({length:30},(e,t)=>{let n=t/30*Math.PI*2,r=Math.cos(n),i=Math.sin(n),a=Math.sign(r)*Math.abs(r)**l,o=Math.sign(i)*Math.abs(i)**l,s=2/l-1,u=Math.sign(a)*Math.abs(a)**s,d=Math.sign(o)*Math.abs(o)**s/c,f=Math.hypot(u,d)||1;return[a,o*c,u/f,d/f]}),h=new Float32Array((o*30+62)*12),g=new Uint32Array((o-1)*30*6+180),_=0;for(let e=0;e<o-1;e++)for(let t=0;t<30;t++){let n=e*30+t,r=e*30+(t+1)%30,i=n+30,a=r+30;g.set([n,r,i,r,a,i],_),_+=6}let v=_;for(let e=0;e<2;e++){let t=o*30+e*31;for(let e=0;e<30;e++)g.set([t,t+1+e,t+1+(e+1)%30],_),_+=3}let y=n.createVertexArray();n.bindVertexArray(y);let b=n.createBuffer();n.bindBuffer(n.ARRAY_BUFFER,b),n.bufferData(n.ARRAY_BUFFER,h.byteLength,n.DYNAMIC_DRAW),n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,n.createBuffer()),n.bufferData(n.ELEMENT_ARRAY_BUFFER,g,n.STATIC_DRAW),[[0,3,0],[1,3,3],[2,3,6],[3,3,9]].forEach(([e,t,r])=>{n.enableVertexAttribArray(e),n.vertexAttribPointer(e,t,n.FLOAT,!1,48,r*4)});let x=t.shadowSize??1024,S=n.createTexture();n.bindTexture(n.TEXTURE_2D,S),n.texImage2D(n.TEXTURE_2D,0,n.DEPTH_COMPONENT24,x,x,0,n.DEPTH_COMPONENT,n.UNSIGNED_INT,null),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_COMPARE_MODE,n.COMPARE_REF_TO_TEXTURE);let C=n.createFramebuffer();n.bindFramebuffer(n.FRAMEBUFFER,C),n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,S,0),n.bindFramebuffer(n.FRAMEBUFFER,null);let w=(e,t)=>n.getUniformLocation(e,t),T={view:w(i,`uView`),cam:w(i,`uCam`),l:w(i,`uL`),key:w(i,`uKey`),tone:w(i,`uTone`),print:w(i,`uPrint`),sh:w(i,`uSh`),text:w(i,`uText`)},E=null,D=new Float32Array(o),O=w(a,`uL`),k=new Float32Array(16);return n.enable(n.DEPTH_TEST),n.clearColor(0,0,0,0),{gl:n,setBand:(e,t,r)=>{let i=Math.abs(p[1])>.95?[1,0,0]:[0,1,0],s=i[1]*p[2]-i[2]*p[1],c=i[2]*p[0]-i[0]*p[2],l=i[0]*p[1]-i[1]*p[0],u=Math.hypot(s,c,l);s/=u,c/=u,l/=u;let d=p[1]*l-p[2]*c,f=p[2]*s-p[0]*l,_=p[0]*c-p[1]*s,v=[1e9,1e9,1e9],y=[-1e9,-1e9,-1e9],S=0,w=0;for(let n=0;n<o;n++){let i=n*7,a=Math.max(0,n-1)*7,u=Math.min(o-1,n+1)*7,g=e[u]-e[a],b=e[u+1]-e[a+1],x=e[u+2]-e[a+2],C=Math.hypot(g,b,x)||1;g/=C,b/=C,x/=C;let T=e[i+3],E=e[i+4],O=e[i+5],k=T*g+E*b+O*x,A=r?0:k;T-=A*g,E-=A*b,O-=A*x;let j=Math.hypot(T,E,O)||1;T/=j,E/=j,O/=j;let M=b*O-x*E,N=x*T-g*O,P=g*E-b*T,F=Math.hypot(M,N,P)||1;M/=F,N/=F,P/=F;let I=e[i+6],L=t?t(n/(o-1)):0,R=e[i]+M*L,z=e[i+1]+N*L,B=e[i+2]+P*L;n&&(w+=Math.hypot(e[i]-e[i-7],e[i+1]-e[i-7+1],e[i+2]-e[i-7+2])/I),D[n]=w;for(let e=0;e<30;e++){let[t,n,r,i]=m[e];h[S++]=R+(T*t+M*n)*I,h[S++]=z+(E*t+N*n)*I,h[S++]=B+(O*t+P*n)*I,h[S++]=T*r+M*i,h[S++]=E*r+N*i,h[S++]=O*r+P*i,h[S++]=g,h[S++]=b,h[S++]=x,h[S++]=w,h[S++]=t,h[S++]=+(n>0)}let V=I*1.1;[s*R+c*z+l*B,d*R+f*z+_*B,p[0]*R+p[1]*z+p[2]*B].forEach((e,t)=>{v[t]=Math.min(v[t],e-V),y[t]=Math.max(y[t],e+V)})}for(let t=0;t<2;t++){let n=(t?o-1:0)*30*12,r=t?1:-1,i=(t?o-1:0)*7,a=[h[n+6]*r,h[n+7]*r,h[n+8]*r];h.set([e[i],e[i+1],e[i+2],a[0],a[1],a[2],h[n+3],h[n+4],h[n+5],0,0,.5],S),S+=12;for(let e=0;e<30;e++){let t=n+e*12;h.set([h[t],h[t+1],h[t+2],a[0],a[1],a[2],h[t+3],h[t+4],h[t+5],0,0,.5],S),S+=12}}let T=2/(y[0]-v[0]),E=2/(y[1]-v[1]),A=-2/(y[2]-v[2]);k.set([s*T,d*E,p[0]*A,0,c*T,f*E,p[1]*A,0,l*T,_*E,p[2]*A,0,-(v[0]+y[0])/2*T,-(v[1]+y[1])/2*E,-(v[2]+y[2])/2*A,1]),n.bindBuffer(n.ARRAY_BUFFER,b),n.bufferSubData(n.ARRAY_BUFFER,0,h),n.bindFramebuffer(n.FRAMEBUFFER,C),n.viewport(0,0,x,x),n.clear(n.DEPTH_BUFFER_BIT),n.useProgram(a),n.uniformMatrix4fv(O,!1,k),n.drawElements(n.TRIANGLES,g.length,n.UNSIGNED_INT,0),n.bindFramebuffer(n.FRAMEBUFFER,null)},setPrint(e,t,r){n.activeTexture(n.TEXTURE1),n.bindTexture(n.TEXTURE_2D,n.createTexture()),n.texImage2D(n.TEXTURE_2D,0,n.RGBA,n.RGBA,n.UNSIGNED_BYTE,e),n.generateMipmap(n.TEXTURE_2D),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR_MIPMAP_LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE);let i=n.getExtension(`EXT_texture_filter_anisotropic`);i&&n.texParameterf(n.TEXTURE_2D,i.TEXTURE_MAX_ANISOTROPY_EXT,8),n.activeTexture(n.TEXTURE0),E={at:t,height:r,long:2*r*e.width/e.height}},draw(t,r=[[0,1]]){n.viewport(0,0,e.width,e.height),n.clear(n.COLOR_BUFFER_BIT|n.DEPTH_BUFFER_BIT),n.useProgram(i),n.uniform4f(T.view,t.x,t.y,t.w,t.h),n.uniform3f(T.cam,...s),n.uniformMatrix4fv(T.l,!1,k),n.uniform3f(T.key,p[0],p[1],p[2]),n.uniform4f(T.tone,...u),n.uniform1i(T.sh,0),n.uniform1i(T.text,1),n.uniform4f(T.print,E?D[Math.round(E.at*(o-1))]:0,E?E.long:1,E?E.height:1,+!!E);for(let[e,t]of r){let r=Math.round(e*(o-1)),i=Math.round(t*(o-1));i>r&&n.drawElements(n.TRIANGLES,(i-r)*30*6,n.UNSIGNED_INT,r*30*24),e<=0&&n.drawElements(n.TRIANGLES,90,n.UNSIGNED_INT,v*4),t>=1&&n.drawElements(n.TRIANGLES,90,n.UNSIGNED_INT,(v+90)*4)}},setCamera(e){s=e},destroy(){n.getExtension(`WEBGL_lose_context`)?.loseContext()}}}function n(e,t=0){let n=234.5,r=e=>Math.sign(e)*Math.abs(e)**(2/2.4),i=[],a=[];for(let e=0;e<=24;e++)a.push([102,571+e/24*-301.5,-102,0]);for(let e=1;e<=160;e++){let t=Math.PI+Math.PI*e/160,i=n*r(Math.cos(t)),o=200*r(Math.sin(t)),s=Math.sign(i)*Math.abs(i/n)**1.4/n,c=Math.sign(o)*Math.abs(o/200)**1.4/200;e===160&&(s=1,c=0);let l=Math.hypot(s,c);s/=l,c/=l;let u=Math.hypot(102*s,86*c);a.push([336.5+i,269.5+o,10404*s/u,7396*c/u])}for(let[e,t,n,r]of a)i.push([e,-t,n,-r]);for(let[e,t,n,r]of[...a].reverse())i.push([1142-e,-(571-t),n,-r]);let o=[0];for(let e=1;e<i.length;e++)o.push(o[e-1]+Math.hypot(i[e][0]-i[e-1][0],i[e][1]-i[e-1][1]));let s=new Float32Array(e*7),c=0;for(let n=0;n<e;n++){let r=n/(e-1)*o[o.length-1];for(;c<i.length-2&&o[c+1]<r;)c++;let a=(r-o[c])/(o[c+1]-o[c]||1),l=e=>i[c][e]*(1-a)+i[c+1][e]*a,u=l(2),d=l(3),f=Math.hypot(u,d);s.set([l(0),l(1),t,u/f,d/f,0,f],n*7)}return s}export{e as n,n as r,t};