var Z=[{id:"emerald",shortLabel:"EM",name:"翡翠暗夜",code:"LAB 01 · AGENT ENGINEERING",metric:"SYSTEMS · 2026",titlePrimary:"构建可控的",titleAccent:"AI 应用与 Agent",titleSuffix:"。",lead:"项目 · 复盘 · 真实边界下的工程实践。",bg:"#070d0b",accent:"#10b981",inks:["#10b981","#34d399","#0ea5e9","#6ee7b7"],lightMode:!1},{id:"amber",shortLabel:"AM",name:"琥珀微光",code:"LAB 02 · RUNTIME & EVAL",metric:"TRACE · VERIFY",titlePrimary:"把模糊的智能，做成",titleAccent:"可核验",titleSuffix:"的系统。",lead:"RAG · 权限边界 · 模型评测与对照实验。",bg:"#0c0907",accent:"#f59e0b",inks:["#f59e0b","#fb923c","#ea580c","#fde68a"],lightMode:!1},{id:"paper",shortLabel:"IN",name:"宣纸水墨",code:"LAB 03 · FIELD NOTES",metric:"INK · ARCHIVE",titlePrimary:"用代码与记录，沉淀",titleAccent:"每一次落地",titleSuffix:"。",lead:"从架构草图到上线验收的完整工程笔记。",bg:"#f3f4f6",accent:"#2563eb",inks:["#2563eb","#0d9488","#4f46e5","#0284c7"],lightMode:!0},{id:"neon",shortLabel:"NE",name:"午夜霓虹",code:"LAB 04 · FULL-STACK LAB",metric:"BUILD · SHIP",titlePrimary:"让想法快速成形，保持",titleAccent:"清晰的边界",titleSuffix:"。",lead:"舆情监测 · 治理平台 · 零依赖 Agent 实验。",bg:"#090814",accent:"#ec4899",inks:["#ec4899","#38bdf8","#8b5cf6","#a78bfa"],lightMode:!1}],le=`#version 300 es
in vec2 aPosition;
uniform vec2 uTexelSize;
out vec2 vUv;
out vec2 vLeft;
out vec2 vRight;
out vec2 vTop;
out vec2 vBottom;

void main() {
  vUv = aPosition * 0.5 + 0.5;
  vLeft = vUv - vec2(uTexelSize.x, 0.0);
  vRight = vUv + vec2(uTexelSize.x, 0.0);
  vTop = vUv + vec2(0.0, uTexelSize.y);
  vBottom = vUv - vec2(0.0, uTexelSize.y);
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`,se=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
in vec2 vLeft;
in vec2 vRight;
in vec2 vTop;
in vec2 vBottom;
out vec4 fragColor;
`,k={splat:`
uniform sampler2D uTarget;
uniform float uAspect;
uniform float uRadius;
uniform vec3 uColor;
uniform vec2 uPoint;

void main() {
  vec2 delta = vUv - uPoint;
  delta.x *= uAspect;
  float influence = exp(-dot(delta, delta) / max(uRadius, 0.0001));
  vec3 base = texture(uTarget, vUv).rgb;
  fragColor = vec4(base + influence * uColor, 1.0);
}`,advect:`
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 uSimTexel;
uniform float uDt;
uniform float uDissipation;

void main() {
  vec2 coord = vUv - uDt * texture(uVelocity, vUv).xy * uSimTexel;
  vec4 sampled = texture(uSource, coord);
  fragColor = sampled / (1.0 + uDissipation * uDt);
}`,divergence:`
uniform sampler2D uVelocity;

void main() {
  float L = texture(uVelocity, vLeft).x;
  float R = texture(uVelocity, vRight).x;
  float T = texture(uVelocity, vTop).y;
  float B = texture(uVelocity, vBottom).y;
  vec2 C = texture(uVelocity, vUv).xy;
  if (vLeft.x < 0.0) L = -C.x;
  if (vRight.x > 1.0) R = -C.x;
  if (vTop.y > 1.0) T = -C.y;
  if (vBottom.y < 0.0) B = -C.y;
  float div = 0.5 * (R - L + T - B);
  fragColor = vec4(div, 0.0, 0.0, 1.0);
}`,curl:`
uniform sampler2D uVelocity;

void main() {
  float L = texture(uVelocity, vLeft).y;
  float R = texture(uVelocity, vRight).y;
  float T = texture(uVelocity, vTop).x;
  float B = texture(uVelocity, vBottom).x;
  float vorticity = 0.5 * (R - L - T + B);
  fragColor = vec4(vorticity, 0.0, 0.0, 1.0);
}`,vorticity:`
uniform sampler2D uVelocity;
uniform sampler2D uCurl;
uniform float uCurlStrength;
uniform float uDt;

void main() {
  float L = texture(uCurl, vLeft).x;
  float R = texture(uCurl, vRight).x;
  float T = texture(uCurl, vTop).x;
  float B = texture(uCurl, vBottom).x;
  float C = texture(uCurl, vUv).x;
  vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(L) - abs(R));
  force /= length(force) + 0.0001;
  force *= uCurlStrength * C;
  vec2 vel = texture(uVelocity, vUv).xy;
  fragColor = vec4(vel + force * uDt, 0.0, 1.0);
}`,clear:`
uniform sampler2D uTexture;
uniform float uValue;

void main() {
  fragColor = uValue * texture(uTexture, vUv);
}`,pressure:`
uniform sampler2D uPressure;
uniform sampler2D uDivergence;

void main() {
  float L = texture(uPressure, vLeft).x;
  float R = texture(uPressure, vRight).x;
  float T = texture(uPressure, vTop).x;
  float B = texture(uPressure, vBottom).x;
  float div = texture(uDivergence, vUv).x;
  float p = 0.25 * (L + R + B + T - div);
  fragColor = vec4(p, 0.0, 0.0, 1.0);
}`,gradientSubtract:`
uniform sampler2D uPressure;
uniform sampler2D uVelocity;

void main() {
  float L = texture(uPressure, vLeft).x;
  float R = texture(uPressure, vRight).x;
  float T = texture(uPressure, vTop).x;
  float B = texture(uPressure, vBottom).x;
  vec2 vel = texture(uVelocity, vUv).xy;
  vel -= vec2(R - L, T - B);
  fragColor = vec4(vel, 0.0, 1.0);
}`,display:`
uniform sampler2D uDye;
uniform vec3 uBg;
uniform float uLightMode;

float luma(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}

void main() {
  vec3 c = texture(uDye, vUv).rgb;
  vec3 cL = texture(uDye, vLeft).rgb;
  vec3 cR = texture(uDye, vRight).rgb;
  vec3 cT = texture(uDye, vTop).rgb;
  vec3 cB = texture(uDye, vBottom).rgb;

  // Compute subtle surface normal from dye density gradient for glossy fluid relief
  float dx = luma(cR) - luma(cL);
  float dy = luma(cT) - luma(cB);
  vec3 normal = normalize(vec3(dx * 2.4, dy * 2.4, 0.22));
  vec3 lightDir = normalize(vec3(-0.35, 0.55, 0.76));
  float diffuse = clamp(dot(normal, lightDir) * 0.5 + 0.5, 0.0, 1.0);
  float specular = pow(clamp(dot(normal, normalize(lightDir + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 18.0);

  vec3 mapped = 1.0 - exp(-c * 1.15);
  float density = clamp(max(mapped.r, max(mapped.g, mapped.b)), 0.0, 1.0);
  vec3 glow = (cL + cR + cT + cB) * 0.11;

  vec3 color;
  if (uLightMode > 0.5) {
    // Ink-on-paper mode: pigments absorb into warm paper with crisp sheen
    vec3 pigment = mix(uBg, mapped * (0.78 + 0.28 * diffuse), clamp(density * 1.12, 0.0, 0.96));
    color = pigment + vec3(0.06) * specular * density;
  } else {
    // Luminous dark fluid mode: rich ink + soft specular + ambient glow
    vec3 lit = mapped * (0.76 + 0.34 * diffuse) + glow * 0.38;
    color = uBg + lit + vec3(0.14) * specular * density;
  }

  fragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}`};function oe(y){const c=y.replace("#","").trim();return c.length!==6?[.05,.08,.07]:[Number.parseInt(c.slice(0,2),16)/255,Number.parseInt(c.slice(2,4),16)/255,Number.parseInt(c.slice(4,6),16)/255]}function ce(y,c={}){const M=y.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,preserveDrawingBuffer:!1,powerPreference:"high-performance"});if(!M)return null;const e=M;if(!(e.getExtension("EXT_color_buffer_float")||e.getExtension("EXT_color_buffer_half_float")))return null;const S=e.getExtension("OES_texture_half_float_linear")||e.getExtension("OES_texture_float_linear")?e.LINEAR:e.NEAREST,q=Number(e.getParameter(e.MAX_TEXTURE_SIZE))||2048,b=Math.min(q,2048),w={simResolution:128,densityDissipation:.92,velocityDissipation:.28,pressureDecay:.8,pressureIterations:20,curlStrength:28,splatRadius:.22,splatForce:5600},N=[];function Y(t,i){const o=e.createShader(t);return o?(e.shaderSource(o,i),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS)?o:(e.deleteShader(o),null)):null}function A(t){const i=Y(e.VERTEX_SHADER,le),o=Y(e.FRAGMENT_SHADER,se+t);if(!i||!o)return i&&e.deleteShader(i),o&&e.deleteShader(o),null;const a=e.createProgram();if(!a)return e.deleteShader(i),e.deleteShader(o),null;if(e.attachShader(a,i),e.attachShader(a,o),e.bindAttribLocation(a,0,"aPosition"),e.linkProgram(a),e.deleteShader(i),e.deleteShader(o),!e.getProgramParameter(a,e.LINK_STATUS))return e.deleteProgram(a),null;N.push(a);const u={},d=e.getProgramParameter(a,e.ACTIVE_UNIFORMS);for(let m=0;m<d;m++){const s=e.getActiveUniform(a,m);s&&(u[s.name]=e.getUniformLocation(a,s.name))}return{program:a,uniforms:u}}function U(t,i,o,a,u,d,m){e.activeTexture(e.TEXTURE0);const s=e.createTexture();if(!s)return null;e.bindTexture(e.TEXTURE_2D,s),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,u),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,u),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,o,t,i,0,a,e.HALF_FLOAT,null);const g=e.createFramebuffer();if(!g)return e.deleteTexture(s),null;e.bindFramebuffer(e.FRAMEBUFFER,g),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,s,0);const v=e.checkFramebufferStatus(e.FRAMEBUFFER);return e.viewport(0,0,t,i),e.clearColor(0,0,0,1),e.clear(e.COLOR_BUFFER_BIT),e.bindFramebuffer(e.FRAMEBUFFER,null),v!==e.FRAMEBUFFER_COMPLETE?(e.deleteFramebuffer(g),e.deleteTexture(s),null):(d.push(s),m.push(g),{texture:s,fbo:g,width:t,height:i,texelX:1/t,texelY:1/i})}function O(t,i,o,a,u,d,m){const s=U(t,i,o,a,u,d,m),g=U(t,i,o,a,u,d,m);if(!s||!g)return null;const v={read:s,write:g,swap(){const C=v.read;v.read=v.write,v.write=C}};return v}function G(t){const i=Math.max(window.innerWidth,1)/Math.max(window.innerHeight,1),o=Math.min(Math.max(i,.35),2.8);let a,u;return o>=1?(a=Math.round(t*o),u=t):(a=t,u=Math.round(t/o)),a>b&&(u=Math.max(1,Math.round(u*b/a)),a=b),u>b&&(a=Math.max(1,Math.round(a*b/u)),u=b),[Math.max(1,a),Math.max(1,u)]}function H(t){if(t){for(const i of t.fbos)e.deleteFramebuffer(i);for(const i of t.textures)e.deleteTexture(i);t.fbos.length=0,t.textures.length=0}}function K(){const t=[],i=[],o=Math.min(window.innerWidth,window.innerHeight)<600?512:1024,[a,u]=G(w.simResolution),[d,m]=G(o),s=Math.max(window.innerWidth,1)/Math.max(window.innerHeight,1),g=O(a,u,e.RGBA16F,e.RGBA,S,t,i),v=O(d,m,e.RGBA16F,e.RGBA,S,t,i),C=U(a,u,e.RGBA16F,e.RGBA,e.NEAREST,t,i),ne=U(a,u,e.RGBA16F,e.RGBA,e.NEAREST,t,i),ie=O(a,u,e.RGBA16F,e.RGBA,e.NEAREST,t,i);if(!g||!v||!C||!ne||!ie){for(const $ of i)e.deleteFramebuffer($);for(const $ of t)e.deleteTexture($);return null}return{velocity:g,dye:v,divergence:C,curl:ne,pressure:ie,textures:t,fbos:i,aspect:s}}function z(t,i){for(const o of N)e.deleteProgram(o);t&&e.deleteBuffer(t),i&&e.deleteVertexArray(i),N.length=0}const x=e.createVertexArray(),F=e.createBuffer();if(!x||!F)return z(F,x),null;e.bindVertexArray(x),e.bindBuffer(e.ARRAY_BUFFER,F),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);const W={splat:A(k.splat),advect:A(k.advect),divergence:A(k.divergence),curl:A(k.curl),vorticity:A(k.vorticity),clear:A(k.clear),pressure:A(k.pressure),gradientSubtract:A(k.gradientSubtract),display:A(k.display)};if(Object.values(W).some(t=>t===null))return z(F,x),null;const h=W,j=K();if(!j)return z(F,x),null;let r=j,T={bg:[.03,.05,.04],inks:[[.06,.72,.51],[.2,.83,.6]],lightMode:!1},L=0,P=!1,_=!1,I=performance.now(),D=0;function p(t,i){return e.activeTexture(e.TEXTURE0+t),e.bindTexture(e.TEXTURE_2D,i),t}function E(t){t===null?(e.viewport(0,0,e.drawingBufferWidth,e.drawingBufferHeight),e.bindFramebuffer(e.FRAMEBUFFER,null)):(e.viewport(0,0,t.width,t.height),e.bindFramebuffer(e.FRAMEBUFFER,t.fbo)),e.bindVertexArray(x),e.drawArrays(e.TRIANGLE_STRIP,0,4)}function V(){L!==0&&(cancelAnimationFrame(L),L=0)}function X(){P||_||document.hidden||L!==0||(I=performance.now(),L=requestAnimationFrame(ee))}function n(t,i,o,a,u,d=1){if(P||_)return;const m=Math.max(y.width,1)/Math.max(y.height,1),s=w.splatRadius/100*d,g=m>1?s*m:s,v=h.splat;e.useProgram(v.program),e.uniform2f(v.uniforms.uTexelSize,r.velocity.read.texelX,r.velocity.read.texelY),e.uniform1i(v.uniforms.uTarget,p(0,r.velocity.read.texture)),e.uniform1f(v.uniforms.uAspect,m),e.uniform2f(v.uniforms.uPoint,t,i),e.uniform3f(v.uniforms.uColor,o,a,0),e.uniform1f(v.uniforms.uRadius,g),E(r.velocity.write),r.velocity.swap(),e.uniform2f(v.uniforms.uTexelSize,r.dye.read.texelX,r.dye.read.texelY),e.uniform1i(v.uniforms.uTarget,p(0,r.dye.read.texture)),e.uniform3f(v.uniforms.uColor,u[0],u[1],u[2]),e.uniform1f(v.uniforms.uRadius,g*1.15),E(r.dye.write),r.dye.swap()}function l(t,i,o){if(P||_)return;const a=o.length>0?o:T.inks,u=8;for(let d=0;d<u;d++){const m=Math.PI*2*d/u+(Math.random()-.5)*.45,s=280+Math.random()*240,g=Math.cos(m)*s,v=Math.sin(m)*s,C=a[d%a.length];n(t+Math.cos(m)*.012,i+Math.sin(m)*.012,g,v,[C[0]*.9,C[1]*.9,C[2]*.9],1.35)}}function f(){if(P||_)return;const t=Math.min(window.devicePixelRatio||1,2),i=Math.max(1,Math.floor(window.innerWidth*t)),o=Math.max(1,Math.floor(window.innerHeight*t));(y.width!==i||y.height!==o)&&(y.width=i,y.height=o);const a=Math.max(window.innerWidth,1)/Math.max(window.innerHeight,1);if(Math.abs(a-r.aspect)/r.aspect>.12){const u=K();u&&(H(r),r=u,T.inks.length>0&&l(.62,.48,T.inks))}}function R(t){e.disable(e.BLEND);const i=h.curl;e.useProgram(i.program),e.uniform2f(i.uniforms.uTexelSize,r.velocity.read.texelX,r.velocity.read.texelY),e.uniform1i(i.uniforms.uVelocity,p(0,r.velocity.read.texture)),E(r.curl);const o=h.vorticity;e.useProgram(o.program),e.uniform2f(o.uniforms.uTexelSize,r.velocity.read.texelX,r.velocity.read.texelY),e.uniform1i(o.uniforms.uVelocity,p(0,r.velocity.read.texture)),e.uniform1i(o.uniforms.uCurl,p(1,r.curl.texture)),e.uniform1f(o.uniforms.uCurlStrength,w.curlStrength),e.uniform1f(o.uniforms.uDt,t),E(r.velocity.write),r.velocity.swap();const a=h.divergence;e.useProgram(a.program),e.uniform2f(a.uniforms.uTexelSize,r.velocity.read.texelX,r.velocity.read.texelY),e.uniform1i(a.uniforms.uVelocity,p(0,r.velocity.read.texture)),E(r.divergence);const u=h.clear;e.useProgram(u.program),e.uniform2f(u.uniforms.uTexelSize,r.pressure.read.texelX,r.pressure.read.texelY),e.uniform1i(u.uniforms.uTexture,p(0,r.pressure.read.texture)),e.uniform1f(u.uniforms.uValue,w.pressureDecay),E(r.pressure.write),r.pressure.swap();const d=h.pressure;e.useProgram(d.program),e.uniform2f(d.uniforms.uTexelSize,r.velocity.read.texelX,r.velocity.read.texelY),e.uniform1i(d.uniforms.uDivergence,p(0,r.divergence.texture));for(let g=0;g<w.pressureIterations;g++)e.uniform1i(d.uniforms.uPressure,p(1,r.pressure.read.texture)),E(r.pressure.write),r.pressure.swap();const m=h.gradientSubtract;e.useProgram(m.program),e.uniform2f(m.uniforms.uTexelSize,r.velocity.read.texelX,r.velocity.read.texelY),e.uniform1i(m.uniforms.uPressure,p(0,r.pressure.read.texture)),e.uniform1i(m.uniforms.uVelocity,p(1,r.velocity.read.texture)),E(r.velocity.write),r.velocity.swap();const s=h.advect;e.useProgram(s.program),e.uniform2f(s.uniforms.uTexelSize,r.velocity.read.texelX,r.velocity.read.texelY),e.uniform2f(s.uniforms.uSimTexel,r.velocity.read.texelX,r.velocity.read.texelY),e.uniform1i(s.uniforms.uVelocity,p(0,r.velocity.read.texture)),e.uniform1i(s.uniforms.uSource,p(1,r.velocity.read.texture)),e.uniform1f(s.uniforms.uDt,t),e.uniform1f(s.uniforms.uDissipation,w.velocityDissipation),E(r.velocity.write),r.velocity.swap(),e.uniform2f(s.uniforms.uTexelSize,r.dye.read.texelX,r.dye.read.texelY),e.uniform1i(s.uniforms.uVelocity,p(0,r.velocity.read.texture)),e.uniform1i(s.uniforms.uSource,p(1,r.dye.read.texture)),e.uniform1f(s.uniforms.uDissipation,w.densityDissipation),E(r.dye.write),r.dye.swap()}function B(){const t=h.display;e.useProgram(t.program),e.uniform2f(t.uniforms.uTexelSize,r.dye.read.texelX,r.dye.read.texelY),e.uniform1i(t.uniforms.uDye,p(0,r.dye.read.texture)),e.uniform3f(t.uniforms.uBg,T.bg[0],T.bg[1],T.bg[2]),e.uniform1f(t.uniforms.uLightMode,T.lightMode?1:0),E(null)}function ee(t){if(L=0,P||_||document.hidden)return;const i=Math.min((t-I)/1e3,.0167);if(I=t,D+=i,D>4.2&&T.inks.length>0){D=0;const o=.56+Math.random()*.28,a=.32+Math.random()*.36,u=Math.random()*Math.PI*2,d=T.inks[Math.floor(Math.random()*T.inks.length)];n(o,a,Math.cos(u)*260,Math.sin(u)*260,[d[0]*.65,d[1]*.65,d[2]*.65],1.2)}R(i),B(),L=requestAnimationFrame(ee)}const te=()=>{document.hidden?V():X()},re=t=>{t.preventDefault(),_=!0,V(),c.onContextLost?.()};return f(),window.addEventListener("resize",f),document.addEventListener("visibilitychange",te),y.addEventListener("webglcontextlost",re),X(),{setPalette(t){T=t},move(t,i,o,a,u){D=0,n(t,i,o*w.splatForce,a*w.splatForce,[u[0]*.72,u[1]*.72,u[2]*.72],.95)},burst(t,i,o){D=0,l(t,i,o)},resize:f,destroy(){P||(P=!0,V(),window.removeEventListener("resize",f),document.removeEventListener("visibilitychange",te),y.removeEventListener("webglcontextlost",re),H(r),z(F,x))}}}var fe="luanluan1_entered",ae="luanluan1_ink_theme";function de(){return window.swup}var J=null;function Q(){const y=document.querySelector("[data-ink-entry]");if(!y||y.dataset.inkBound==="1")return;const c=y,M=c.dataset.inkEntry==="splash";if(M&&document.documentElement.dataset.inkSplash!=="active")return;c.dataset.inkBound="1",c.dataset.inkReady="1",c.classList.remove("ink-no-gl");const e=new AbortController,{signal:S}=e,q=c.querySelector("[data-ink-canvas]"),b=c.querySelector("[data-ink-title]"),w=c.querySelector("[data-ink-lead]"),N=c.querySelector("[data-ink-code]"),Y=c.querySelector("[data-ink-metric]"),A=Array.from(c.querySelectorAll("[data-theme-btn]")),U=c.querySelector("[data-ink-enter]"),O=Array.from(c.querySelectorAll("[data-ink-nav]")),G=[],H=document.activeElement instanceof HTMLElement?document.activeElement:null;function K(){if(M){for(const n of Array.from(document.body.children))n===c||!(n instanceof HTMLElement)||(G.push({el:n,prevInert:n.inert,prevAriaHidden:n.getAttribute("aria-hidden")}),n.inert=!0,n.setAttribute("aria-hidden","true"));U?.focus({preventScroll:!0})}}function z(n){for(;G.length>0;){const l=G.pop();l&&(l.el.inert=l.prevInert,l.prevAriaHidden===null?l.el.removeAttribute("aria-hidden"):l.el.setAttribute("aria-hidden",l.prevAriaHidden))}n&&H&&H.isConnected&&H.focus({preventScroll:!0})}K();let x=null;const F=window.matchMedia("(prefers-reduced-motion: reduce)").matches;if(q&&!F)try{x=ce(q,{onContextLost:()=>{c.classList.add("ink-no-gl")}})}catch(n){console.warn("Ink fluid initialization failed:",n)}x||c.classList.add("ink-no-gl");let W=Z[0],h=[];function j(){let n=null;try{n=localStorage.getItem(ae)}catch{}const l=Z.filter(R=>R.id!==n),f=l.length>0?l:Z;return f[Math.floor(Math.random()*f.length)]}function r(n,l){W=n,c.dataset.themeId=n.id,c.style.setProperty("--ink-bg",n.bg),c.style.setProperty("--ink-accent",n.accent);try{localStorage.setItem(ae,n.id)}catch{}if(b){b.replaceChildren(),b.append(document.createTextNode(n.titlePrimary)),b.append(document.createElement("br"));const f=document.createElement("span");f.textContent=n.titleAccent,b.append(f),b.append(document.createTextNode(n.titleSuffix))}w&&(w.textContent=n.lead),N&&(N.textContent=n.code),Y&&(Y.textContent=n.metric);for(const f of A)f.setAttribute("aria-pressed",f.dataset.themeBtn===n.id?"true":"false");h=n.inks.map(oe),x&&(x.setPalette({bg:oe(n.bg),inks:h,lightMode:n.lightMode}),l&&x.burst(.58+Math.random()*.22,.4+Math.random()*.22,h))}for(const n of A)n.addEventListener("click",l=>{l.stopPropagation();const f=Z.find(R=>R.id===n.dataset.themeBtn);f&&f.id!==W.id&&r(f,!0)},{signal:S});r(j(),!0);let T=null,L=null,P=0;const _=()=>{if(h.length===0)return[.1,.75,.55];const n=h.length*36;return P=(P+1)%n,h[Math.floor(P/36)%h.length]};c.addEventListener("pointermove",n=>{if(!x)return;const l=n.clientX/Math.max(window.innerWidth,1),f=1-n.clientY/Math.max(window.innerHeight,1);if(T!==null&&L!==null){const R=l-T,B=f-L;Math.abs(R)+Math.abs(B)>5e-4&&x.move(l,f,R,B,_())}T=l,L=f},{signal:S}),c.addEventListener("pointerdown",n=>{if(!x||n.target?.closest("a, button"))return;const l=n.clientX/Math.max(window.innerWidth,1),f=1-n.clientY/Math.max(window.innerHeight,1),R=[...h].sort(()=>Math.random()-.5);x.burst(l,f,R)},{signal:S}),c.addEventListener("pointerleave",()=>{T=null,L=null},{signal:S});let I=!1,D=0,p=null;function E(n=!1){I||(I=!0,D!==0&&(window.clearTimeout(D),D=0),M&&document.documentElement.dataset.inkSplash==="leaving"&&delete document.documentElement.dataset.inkSplash,e.abort(),p&&(p(),p=null),z(n),delete c.dataset.inkBound,delete c.dataset.inkReady,x&&(x.destroy(),x=null),J===E&&(J=null))}J=E;function V(){try{sessionStorage.setItem(fe,"1")}catch{}}function X(n=!1,l=!0){if(V(),!!M){if(n){delete document.documentElement.dataset.inkSplash,E(l);return}document.documentElement.dataset.inkSplash!=="leaving"&&(document.documentElement.dataset.inkSplash="leaving",D=window.setTimeout(()=>{D=0,delete document.documentElement.dataset.inkSplash,E(l)},420))}}window.addEventListener("keydown",n=>{if(M){if(n.key==="Escape"){n.preventDefault(),X(!1,!0);return}if(n.key==="Tab"){const l=Array.from(c.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'));if(l.length===0)return;const f=l[0],R=l[l.length-1],B=document.activeElement;n.shiftKey?(B===f||!c.contains(B))&&(n.preventDefault(),R.focus()):(B===R||!c.contains(B))&&(n.preventDefault(),f.focus())}}},{signal:S}),U?.addEventListener("click",()=>{M?X(!1,!0):V()},{signal:S});for(const n of O)n.addEventListener("click",()=>{M?X(!0,!1):V()},{signal:S});if(M){const n=()=>{const l=de();l?.hooks&&!p&&!I&&(p=l.hooks.on("visit:start",()=>{X(!0,!1)}))};n(),document.addEventListener("swup:enable",n,{once:!0,signal:S})}window.addEventListener("pagehide",()=>{E(!1)},{once:!0,signal:S})}var ue=window;ue.__inkGlobalListenersBound||(ue.__inkGlobalListenersBound=!0,window.addEventListener("pageshow",y=>{document.documentElement.dataset.inkSplash==="leaving"&&delete document.documentElement.dataset.inkSplash,y.persisted&&(J?.(),Q())}),window.addEventListener("luanluan1:open-splash",()=>{Q()}));document.readyState==="loading"?document.addEventListener("DOMContentLoaded",Q,{once:!0}):Q();
