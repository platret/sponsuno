function e(e,t,n){let r=e.getContext(`webgl`,{antialias:!1,alpha:!0,premultipliedAlpha:!0,powerPreference:`low-power`}),i=t.querySelectorAll(`[data-lamp]`),a=t.querySelector(`[data-aim]`);if(!r||i.length<2||!a)return null;let o=(e,t)=>{let n=r.createShader(e);return r.shaderSource(n,t),r.compileShader(n),n},s=r.createProgram();if(r.attachShader(s,o(r.VERTEX_SHADER,`attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`)),r.attachShader(s,o(r.FRAGMENT_SHADER,`
precision highp float;
uniform vec2 res, la, lb, aim;
uniform float time, unit;
const vec3 HOT = vec3(1., .90, .74);
const vec3 BERNSTEIN = vec3(.95, .50, .20);
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
float n2(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(h21(i), h21(i + vec2(1.,0.)), f.x), mix(h21(i + vec2(0.,1.)), h21(i + vec2(1.,1.)), f.x), f.y);
}
float fbm(vec2 p){ return .55*n2(p) + .29*n2(p*2.07 + 7.1) + .16*n2(p*4.3 + 3.7); }
// x: how much light of this lamp hangs in the air at p, y: how hot it is
vec2 cone(vec2 p, vec2 l, float seed){
  vec2 d = (p - l)/unit;
  float r = length(d) + .0001;
  vec2 ax = normalize(aim - l);
  float c = dot(d/r, ax), s = ax.x*d.y/r - ax.y*d.x/r;
  float ang = atan(s, c);
  float body = exp(-ang*ang/.16) + .22*exp(-ang*ang/.9);
  float shafts = .62 + .75*n2(vec2(ang*11. + seed, time*.06 + seed)) * n2(vec2(ang*27. - seed, 3. - time*.045));
  float fall = 1./(1. + r*1.5 + r*r*1.1);
  return vec2(body*shafts*fall, exp(-r*5.));
}
void main(){
  vec2 p = gl_FragCoord.xy, q = p/unit;
  vec2 a = cone(p, la, 2.3), b = cone(p, lb, 9.1);
  float haze = fbm(q*1.9 + vec2(time*.035, -time*.014) + fbm(q*1.1 - time*.02)*.8);
  haze = smoothstep(.18, .86, haze);
  float air = (a.x + b.x)*(.10 + .62*haze) + a.x*b.x*.9*haze;
  vec3 col = mix(BERNSTEIN, HOT, clamp(a.y + b.y + air*.35, 0., 1.))*air*.62;
  // Motes: one per cell, drifting up, seen only where light passes
  vec2 m = q*vec2(15., 15.) + vec2(sin(time*.11)*.6, -time*.16);
  vec2 id = floor(m), f = fract(m) - .5;
  float rnd = h21(id);
  vec2 o = vec2(h21(id + 3.1), h21(id + 8.7)) - .5;
  float tw = .5 + .5*sin(time*(.5 + rnd) + rnd*40.);
  col += HOT*step(.80, rnd)*smoothstep(.055, .0, length(f - o*.7))*tw*(a.x + b.x)*1.2;
  col += (h21(p + fract(time))/255. - .002); // dither: no bands in the dark
  gl_FragColor = vec4(max(col, 0.), 0.); // alpha 0 with premultiplied colour = pure added light
}`)),r.linkProgram(s),!r.getProgramParameter(s,r.LINK_STATUS))return null;r.useProgram(s),r.bindBuffer(r.ARRAY_BUFFER,r.createBuffer()),r.bufferData(r.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),r.STATIC_DRAW);let c=r.getAttribLocation(s,`p`);r.enableVertexAttribArray(c),r.vertexAttribPointer(c,2,r.FLOAT,!1,0,0);let l=e=>r.getUniformLocation(s,e),u={res:l(`res`),la:l(`la`),lb:l(`lb`),aim:l(`aim`),time:l(`time`),unit:l(`unit`)},d=!1,f=!1,p=0,m=14,h=0,g=()=>{r.uniform1f(u.time,m),r.drawArrays(r.TRIANGLE_STRIP,0,4)},_=()=>!n&&!f&&d&&!document.hidden,v=e=>{p=0,_()&&(p=requestAnimationFrame(v),h||=e,!(e-h<30)&&(m+=Math.min(.06,(e-h)/1e3),h=e,g()))},y=()=>{_()&&!p&&(h=0,p=requestAnimationFrame(v))},b=()=>{let t=.55,n=e.clientWidth,o=e.clientHeight;if(!n||!o)return;e.width=Math.round(n*t),e.height=Math.round(o*t),r.viewport(0,0,e.width,e.height);let s=r=>{let i=e.getBoundingClientRect(),a=r.getBoundingClientRect(),o=i.width/n||1;return[(a.left+a.width/2-i.left)/o*t,e.height-(a.top+a.height/2-i.top)/o*t]};r.uniform2f(u.res,e.width,e.height),r.uniform2f(u.la,...s(i[0])),r.uniform2f(u.lb,...s(i[1])),r.uniform2f(u.aim,...s(a)),r.uniform1f(u.unit,Math.max(e.height,e.width*.6)),g()},x=new IntersectionObserver(([e])=>{d=e.isIntersecting,y()});x.observe(e);let S=new ResizeObserver(b);return S.observe(e),document.addEventListener(`visibilitychange`,y),b(),{setPaused(e){f=e,y()},destroy(){cancelAnimationFrame(p),x.disconnect(),S.disconnect(),document.removeEventListener(`visibilitychange`,y),r.getExtension(`WEBGL_lose_context`)?.loseContext()}}}export{e as startFloodlight};