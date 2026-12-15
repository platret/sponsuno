import{n as e,t}from"./main-D6kljKeq.js";var n=`attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`,r=`precision mediump float;
uniform sampler2D I;uniform vec2 R;uniform float T;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
void main(){
  vec2 uv=gl_FragCoord.xy/R;uv.y=1.-uv.y;
  float up=pow(clamp(1.04-uv.y,0.,1.),1.5);
  float gust=.5+.5*sin(uv.x*4.6-T*.62+uv.y*1.2+.6*sin(T*.21));gust=gust*gust*gust;
  float sway=sin(uv.x*13.-T*1.15+1.7*vn(vec2(uv.x*6.,T*.25)));
  float flutter=vn(vec2(uv.x*46.+T*1.4,uv.y*9.+T*.3))-.5;
  float bend=(.0026*sway+.0085*gust-.002+flutter*(.0018+.0045*gust))*up;
  float dip=(vn(vec2(uv.x*38.-T*.9,uv.y*7.))-.5)*.006*up*(.4+gust);
  vec4 c=texture2D(I,vec2(clamp(uv.x-bend,0.,1.),clamp(uv.y-dip,0.,1.)));
  c.rgb*=1.+(.085*gust-.022)*(.5+.5*up);
  c.rgb+=vec3(.03,.034,0.)*gust*c.a;
  gl_FragColor=c;
}`;function i(i,a){let o=i.getContext(`webgl`,{antialias:!1,premultipliedAlpha:!0,powerPreference:`low-power`});if(!o)return()=>{};let s=o.createProgram();for(let[e,t]of[[o.VERTEX_SHADER,n],[o.FRAGMENT_SHADER,r]]){let n=o.createShader(e);if(!n)return()=>{};o.shaderSource(n,t),o.compileShader(n),o.attachShader(s,n)}if(o.linkProgram(s),!o.getProgramParameter(s,o.LINK_STATUS))return()=>{};o.useProgram(s),o.bindBuffer(o.ARRAY_BUFFER,o.createBuffer()),o.bufferData(o.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),o.STATIC_DRAW);let c=o.getAttribLocation(s,`p`);o.enableVertexAttribArray(c),o.vertexAttribPointer(c,2,o.FLOAT,!1,0,0);let l=o.getUniformLocation(s,`R`),u=o.getUniformLocation(s,`T`),d=0,f=!1,p=!1,m=!1,h=8,g=0,_=()=>{let e=i.getBoundingClientRect(),t=Math.min(window.devicePixelRatio||1,1.75,2e3/Math.max(1,i.offsetWidth));e.width&&(i.width=Math.round(i.offsetWidth*t),i.height=Math.round(i.offsetHeight*t),o.viewport(0,0,i.width,i.height),m&&v())},v=()=>{o.uniform2f(l,i.width,i.height),o.uniform1f(u,h),o.drawArrays(o.TRIANGLES,0,3)},y=e=>{d=0,!(p||!f||t()||document.hidden)&&(e-g>24&&(h+=Math.min(.06,g?(e-g)/1e3:0),g=e,v()),d=requestAnimationFrame(y))},b=()=>{d||p||!m||!f||t()||document.hidden||(g=0,d=requestAnimationFrame(y))},x=()=>{p||(o.pixelStorei(o.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),o.bindTexture(o.TEXTURE_2D,o.createTexture()),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_WRAP_S,o.CLAMP_TO_EDGE),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_WRAP_T,o.CLAMP_TO_EDGE),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MIN_FILTER,o.LINEAR),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MAG_FILTER,o.LINEAR),o.texImage2D(o.TEXTURE_2D,0,o.RGBA,o.RGBA,o.UNSIGNED_BYTE,a),m=!0,v(),i.classList.add(`is-on`),b())},S=e=>{e.preventDefault(),m=!1,i.classList.remove(`is-on`)},C=new ResizeObserver(_);C.observe(i);let w=new IntersectionObserver(([e])=>{f=e.isIntersecting,b()});w.observe(i),i.addEventListener(`webglcontextlost`,S),document.addEventListener(`visibilitychange`,b);let T=e(b);return _(),a.complete&&a.naturalWidth?x():a.addEventListener(`load`,x,{once:!0}),()=>{p=!0,cancelAnimationFrame(d),C.disconnect(),w.disconnect(),T(),a.removeEventListener(`load`,x),i.removeEventListener(`webglcontextlost`,S),document.removeEventListener(`visibilitychange`,b)}}export{i as startWind};