const P=[
{n:"Euler-3D",d:"Interactive real-time 3D physics and fluid simulation built with WebGL.",t:["TypeScript","WebGL"],demo:"https://umangnamdeo.github.io/Euler-3D/",src:"https://github.com/Umangnamdeo/Euler-3D"},
{n:"AudioSplit",d:"A privacy-focused web app for audio extraction and multi-track stem separation, including MP4 to MP3, in the browser.",t:["TypeScript","Web Audio"],demo:"https://umangnamdeo.github.io/AudioSplit/",src:"https://github.com/Umangnamdeo/AudioSplit"},
{n:"AeroStudio",d:"An interactive digital wind tunnel that brings aerodynamic evaluation of car designs into the browser.",t:["TypeScript","Three.js"],demo:"https://umangnamdeo.github.io/AeroStudio/",src:"https://github.com/Umangnamdeo/AeroStudio",note:"A visual approximation, not a validated CFD solver."},
{n:"Sonic-Space",d:"A browser-native spatial audio workstation for shaping sound and acoustic environments in real time.",t:["TypeScript","Web Audio"],demo:"https://umangnamdeo.github.io/Sonic-Space/",src:"https://github.com/Umangnamdeo/Sonic-Space",note:""}];
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
var mo=null;
const R=document.documentElement,rm={matches:false,addEventListener(){}};/* animations always on: many devices report 'reduce motion' by accident (power saver, Windows animation setting) */
R.classList.toggle('rmo',rm.matches);
/* sound: synthesised live with Web Audio, no audio files. Stays off until the visitor turns it on. */
const SND=(()=>{let ctx=null,out=null,on=false,lh=0,gest=false;try{on=localStorage.getItem('snd')==='on'}catch(e){}
['pointerdown','keydown'].forEach(ev=>addEventListener(ev,()=>{gest=true},{once:true,capture:true}));
const init=()=>{if(ctx)return true;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;ctx=new AC();const c=ctx.createDynamicsCompressor();out=ctx.createGain();out.gain.value=.6;out.connect(c);c.connect(ctx.destination);return true};
const tone=(f,t,d,o={})=>{const{type='sine',v=.1,to=0,a=.006}=o,x=ctx.createOscillator(),g=ctx.createGain();x.type=type;x.frequency.setValueAtTime(f,t);to&&x.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+d);x.connect(g);g.connect(out);x.start(t);x.stop(t+d+.05)};
const hiss=(t,d,o={})=>{const{v=.08,f=1200,to=0,q=1.2,swell=0}=o,n=Math.max(1,ctx.sampleRate*d|0),b=ctx.createBuffer(1,n,ctx.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=Math.random()*2-1;const s=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=b;fl.type='bandpass';fl.Q.value=q;fl.frequency.setValueAtTime(f,t);to&&fl.frequency.exponentialRampToValueAtTime(to,t+d);if(swell){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+swell)}else g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(fl);fl.connect(g);g.connect(out);s.start(t)};
const S={
ink:t=>hiss(t,1.2,{v:.07,f:180,to:1900,q:.7,swell:.45}),
hover:t=>tone(2100,t,.04,{v:.02,type:'triangle'}),
click:t=>{tone(560,t,.09,{v:.06,type:'triangle',to:300});hiss(t,.035,{v:.03,f:3500})},
whoosh:t=>hiss(t,.45,{v:.07,f:350,to:2600,q:.9,swell:.15}),
open:t=>{tone(330,t,.18,{v:.05,type:'triangle'});tone(495,t+.06,.22,{v:.05,type:'triangle'})},
day:t=>[523.25,659.25,783.99].forEach((f,i)=>tone(f,t+i*.07,.35,{v:.05})),
night:t=>[783.99,659.25,523.25,392].forEach((f,i)=>tone(f,t+i*.08,.4,{v:.05})),
goal:t=>{hiss(t,2.2,{v:.12,f:900,q:.6,swell:.5});const w=ctx.createOscillator(),l=ctx.createOscillator(),lg=ctx.createGain(),g=ctx.createGain();w.frequency.value=2900;l.frequency.value=32;lg.gain.value=70;l.connect(lg);lg.connect(w.frequency);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.05,t+.02);g.gain.setValueAtTime(.05,t+.5);g.gain.exponentialRampToValueAtTime(.0001,t+.6);w.connect(g);g.connect(out);w.start(t);l.start(t);w.stop(t+.65);l.stop(t+.65);[392,523.25,659.25,783.99,1046.5].forEach((f,i)=>tone(f,t+.7+i*.09,.5,{v:.05,type:'triangle'}))}};
return{get on(){return on},
play(n){if(!on||!gest||!S[n])return;if(n==='hover'){const now=performance.now();if(now-lh<70)return;lh=now}if(!init())return;if(ctx.state==='suspended')ctx.resume();S[n](ctx.currentTime)},
set(v){on=!!v;try{localStorage.setItem('snd',on?'on':'off')}catch(e){}if(on&&init()){ctx.resume();S.click(ctx.currentTime)}}}})();
const track=$('#track');
track.innerHTML=P.map((p,i)=>`<article class="proj" aria-label="${p.n}">
<div class="win"><div class="chrome"><b aria-hidden="true"><i></i><i></i><i></i></b><span>${p.demo?p.demo.replace('https://',''):'No live demo yet'}</span>${p.demo?`<a href="${p.demo}" target="_blank" rel="noopener noreferrer" aria-label="Open ${p.n} live demo">Open ↗</a>`:''}</div>
<div class="shot">${p.demo?`<div class="fb">Live preview loading. If it stays blank, this site blocks embedding here. Use Open ↗.</div><iframe title="${p.n} live preview" src="${p.demo}" loading="lazy" tabindex="-1" referrerpolicy="no-referrer"></iframe><button class="sw" type="button">Interact</button>`:`<div class="fb">${p.n} has no hosted demo yet.<br>The source is on GitHub.</div>`}</div></div>
<div class="info"><p class="n sm">Project ${i+1} of ${P.length}</p><h3 class="disp">${p.n}</h3><p class="d">${p.d}</p><ul class="tech">${p.t.map(t=>`<li>${t}</li>`).join('')}</ul>
<div class="btns">${p.demo?`<a class="btn fill" href="${p.demo}" target="_blank" rel="noopener noreferrer" data-mag>Live demo</a>`:`<span class="btn" aria-disabled="true">No live demo yet</span>`}<a class="btn" href="${p.src}" target="_blank" rel="noopener noreferrer" data-mag>Source code</a></div>${p.note?`<p class="note">${p.note}</p>`:''}</div></article>`).join('');
/* scale iframes to fit frame */
function fit(){const m=$$('.shot').map(s=>({f:$('iframe',s),w:s.clientWidth,h:s.clientHeight}));m.forEach(({f,w,h})=>{if(!f||!w)return;const k=w/1280;f.style.transform=`scale(${k})`;f.style.height=(h/k)+'px'})}
let fitT=0;const fitL=()=>{cancelAnimationFrame(fitT);fitT=requestAnimationFrame(fit)};
new ResizeObserver(fitL).observe(track);addEventListener('load',fit);
$$('.sw').forEach(b=>b.onclick=()=>{const s=b.parentElement,on=s.classList.toggle('live');b.textContent=on?'Done':'Interact'});
/* layout mode: pinned horizontal on wide screens, stacked otherwise */
var docH=1;const U={pg:$('#pg'),cnt:$('#cnt'),pv:$('#pv'),nx:$('#nx'),spi:$('#spi')};
const work=$('#work'),pin=$('.pin'),low=innerWidth<768||(navigator.hardwareConcurrency||8)<=4,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));let idx=0;
function mode(){const st=rm.matches;R.classList.toggle('stack',st);work.style.height=st?'auto':`${P.length*70+30}vh`;if(st)[pin,...$$('.proj')].forEach(e=>{e.style.transform=e.style.opacity=''});ringEl&&ringSize();fit();upd();fxMeasure()}
function upd(){if(R.classList.contains('stack'))return;const r=work.getBoundingClientRect(),max=work.offsetHeight-innerHeight,q=Math.min(1,Math.max(0,-r.top/Math.max(1,max)));
ringT=q;ringKick();U.pg.style.transform=`scaleX(${q})`;
const ni=Math.round(q*(P.length-1));if(ni!==idx||!U.init){const first=!U.init;U.init=1;idx=ni;first||SND.play('whoosh');U.cnt.textContent=`${idx+1} of ${P.length}`;U.pv.disabled=idx<=0;U.nx.disabled=idx>=P.length-1}
const en=clamp(1-r.top/(innerHeight*.75)),ex=clamp(r.bottom/(innerHeight*.75)),pv=Math.min(en,ex);
window._hp=r.top<innerHeight*.5&&r.bottom>innerHeight*.5;pin.style.opacity=pv>=.999?'':pv.toFixed(3);pin.style.transform=pv>=.999?'':`perspective(1200px) translate3d(0,${((1-en)*60-(1-ex)*40).toFixed(0)}px,0) rotateX(${((1-en)*8-(1-ex)*6).toFixed(1)}deg) scale(${(.94+.06*pv).toFixed(3)})`}
function go(i){i=Math.max(0,Math.min(P.length-1,i));const max=work.offsetHeight-innerHeight;scrollTo({top:work.offsetTop+max*i/(P.length-1)+1})}
$('#pv').onclick=()=>go(idx-1);$('#nx').onclick=()=>go(idx+1);
let tk=0;addEventListener('scroll',()=>{tk||(tk=requestAnimationFrame(()=>{tk=0;upd();fxRun();U.spi.style.transform=`scaleX(${clamp(scrollY/Math.max(1,docH-innerHeight))})`}))},{passive:true});addEventListener('resize',mode);rm.addEventListener('change',mode);mode();
/* 3D scroll fx: continuous top/bottom fade + depth, driven by scroll position */
var fxEls=null;
function fxMeasure(){fxEls=rm.matches?[]:$$('.fx'+(R.classList.contains('stack')?',.proj':'')).map(el=>{el.style.transform='';return{el}});fxEls.forEach(o=>{const r=o.el.getBoundingClientRect();o.top=r.top+scrollY;o.h=r.height;o.s=parseFloat(o.el.dataset.s||0);o.t='tilt' in o.el.dataset});docH=document.documentElement.scrollHeight;fxRun()}
function fxRun(){if(!fxEls)return;const vh=innerHeight,z=vh*.3,k=low?.5:1;
fxEls.forEach(o=>{const top=o.top-scrollY,bot=top+o.h;if(bot<-100||top>vh+100){if(!o.off){o.el.style.opacity=0;o.ov='';o.off=1}return}o.off=0;
const a=clamp((vh-top)/z),b=clamp(bot/z),e=x=>x*x*(3-2*x),ae=e(a),be=e(b),v=Math.min(ae,be),py=(top+o.h/2-vh/2)*o.s;
const ov=v.toFixed(3);if(o.ov!==ov){o.ov=ov;o.el.style.opacity=ov}
const tf=`perspective(1000px) translate3d(0,${((1-ae)*80*k+py-(1-be)*40*k).toFixed(1)}px,${(-(1-v)*160*k).toFixed(0)}px) rotateX(${(((1-ae)*22-(1-be)*16)*k).toFixed(1)}deg) rotateY(${((1-v)*(o.s<0?-6:6)*k).toFixed(1)}deg) scale(${(.88+.12*v).toFixed(3)})`+(o.t?' rotateY(calc(var(--mx,0)*7deg)) rotateX(calc(var(--my,0)*-5deg))':'');if(o.tf!==tf){o.tf=tf;o.el.style.transform=tf}})}
$$('.cat').forEach(c=>$$('li',c).forEach((l,i)=>l.style.setProperty('--i',i)));
$$('.cat,#ct,.mail,.soc,.skills .note').forEach(e=>e.classList.add('fx'));
document.fonts&&document.fonts.ready.then(fxMeasure);addEventListener('load',fxMeasure);
/* Heatwave background. Vanilla WebGL stand-in using the React Bits Heatwave prop names (the original source was not attached). */
(()=>{const cfg={colors:['#4a3a9c','#8eb2ea','#6e8c3c','#d6f2ef','#f2d48c'],source:'bottom',spacing:1,spread:1,heat:1,speed:1,mouse:true,click:true};
const c=$('#hw'),gl=c.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'low-power'});if(!gl)return;
const f=x=>x.toFixed(2),fs=`precision mediump float;uniform vec2 R,U,K;uniform float T,M,KT,A;uniform vec3 C[5];
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return .55*n(p)+.3*n(p*2.1)+.15*n(p*4.3);}
void main(){vec2 uv=gl_FragCoord.xy/R;float ar=R.x/R.y;vec2 d=(uv-U)*vec2(ar,1.);float md=exp(-dot(d,d)*16.)*M;
float ring=exp(-pow((length((uv-K)*vec2(ar,1.))-KT*.9)*14.,2.))*(1.-KT)*step(0.,KT);
float w=fb(vec2(uv.x*ar*2.5*${f(cfg.spacing)}+T*.1,uv.y*1.5-T*.35))-.5;float y=uv.y+w*.2*${f(cfg.spread)}+md*.2+ring*.1;
float f=exp(-y*2.4/${f(cfg.spread)});float band=.5+.5*sin(y*24.*${f(cfg.spread)}-T*2.2+w*9.);
float I=(f*(.5+.5*band)+md*.4+ring*.5)*${f(cfg.heat)};float L=clamp(I,0.,1.)*4.;
vec3 col=mix(C[0],C[1],clamp(L,0.,1.));col=mix(col,C[2],clamp(L-1.,0.,1.));col=mix(col,C[3],clamp(L-2.,0.,1.));col=mix(col,C[4],clamp(L-3.,0.,1.));
float a=smoothstep(.02,.9,I)*A;gl_FragColor=vec4(col*a,a);}`;
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},pr=gl.createProgram();
gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){c.remove();return}
gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const pl=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(pl);gl.vertexAttribPointer(pl,2,gl.FLOAT,false,0,0);
const L=n=>gl.getUniformLocation(pr,n),rgb=cfg.colors.flatMap(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255));gl.uniform3fv(L('C'),rgb);
const setA=d=>{const light=R.dataset.theme?R.dataset.theme==='light':matchMedia('(prefers-color-scheme:light)').matches;gl.uniform1f(L('A'),light?.3:.55);d&&draw()};setA();window._hwA=setA;
let T=3,last=0,m=0,mt=0,u=[.5,.3],tu=[.5,.3],kt=-1,kp=[.5,.5],raf=0,fc=0;
const size=()=>{const s=low?.3:.45;c.width=Math.round(innerWidth*s);c.height=Math.round(innerHeight*s);gl.viewport(0,0,c.width,c.height);draw()};
function draw(){gl.uniform2f(L('R'),c.width,c.height);gl.uniform1f(L('T'),T);gl.uniform1f(L('M'),m);gl.uniform2f(L('U'),u[0],u[1]);gl.uniform2f(L('K'),kp[0],kp[1]);gl.uniform1f(L('KT'),kt);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3)}
const sched=()=>{if(!raf&&!rm.matches&&!document.hidden)raf=requestAnimationFrame(frame)};
function frame(t){raf=0;if(window._hp||window._mo){last=t;sched();return}if(t-last<(low?48:32)){sched();return}const dt=Math.min(.05,(t-last)/1000);last=t;T+=dt*cfg.speed;m+=((mt>0?1:0)-m)*.08;mt=Math.max(0,mt-dt);u[0]+=(tu[0]-u[0])*.1;u[1]+=(tu[1]-u[1])*.1;if(kt>=0){kt+=dt/1.8;if(kt>1)kt=-1}draw();sched()}
addEventListener('pointermove',e=>{if(rm.matches||e.pointerType!=='mouse')return;if(scrollY<innerHeight){const hh=$('.hero h1');hh.style.setProperty('--mx',(e.clientX/innerWidth-.5).toFixed(2));hh.style.setProperty('--my',(e.clientY/innerHeight-.5).toFixed(2))}if(cfg.mouse){tu=[e.clientX/innerWidth,1-e.clientY/innerHeight];mt=.6}},{passive:true});
addEventListener('pointerdown',e=>{if(cfg.click&&!rm.matches){kp=[e.clientX/innerWidth,1-e.clientY/innerHeight];kt=0}},{passive:true});
document.addEventListener('visibilitychange',()=>{last=performance.now();sched()});addEventListener('resize',size);size();sched()})();
/* circular 3D carousel: previews sit on a ring that spins with scroll */
var ringEl=null,cards=[],infoEls=[],RR=0;
function ringBuild(){if(rm.matches)return;ringEl=document.createElement('div');ringEl.className='ring';const inf=document.createElement('div'),pl=document.createElement('div');inf.className='infos';pl.className='plist';const ps=$$('.proj',track),N=ps.length;
for(let s=0;s<N*2;s++){const k=s%N,w=$('.win',ps[k]).cloneNode(true),f=$('iframe',w);w.classList.add('card');w.dataset.k=k;
if(s>=N){w.dataset.c=1;w.setAttribute('aria-hidden','true')}else{w.tabIndex=0;w.setAttribute('role','button');w.setAttribute('aria-label','Open details for '+P[k].n)}
if(f){f.dataset.u=f.getAttribute('src');f.removeAttribute('src')}
const fb=$('.fb',w);if(f&&fb)fb.textContent=P[k].n;const sw=$('.sw',w);sw&&sw.remove();ringEl.append(w);cards.push(w)}
ps.forEach(p=>{const i=$('.info',p).cloneNode(true);inf.append(i);infoEls.push(i);$$('iframe',p).forEach(f=>f.removeAttribute('src'));pl.append(p)});
track.replaceChildren(ringEl,inf,pl);
cards.forEach(c=>{c.onclick=e=>{if(e.target.closest('a'))return;openMd(+c.dataset.k)};c.onkeydown=e=>{if(e.target!==c)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();openMd(+c.dataset.k)}}})}
function ringSize(){const H=ringEl.clientHeight,N=cards.length,W=innerWidth<820?innerWidth*.58:Math.min(innerWidth*.27,H*1.25,440),h=Math.min(H,W*.82);RR=W/2/Math.tan(Math.PI/N)*1.12+12;cards.forEach((c,i)=>{c.style.width=W+'px';c.style.height=h+'px';c.style.top=(H-h)/2+'px';c.style.marginLeft=-W/2+'px';c.style.transform=`rotateY(${i*360/N}deg) translateZ(${RR}px)`});fit()}
var ringT=0,ringQ=0,ringRun=0,offT=0,offQ=0,ringFi=-1; /* off* = extra rotation (in projects) added while the pointer is over the ring */
function ringKick(){if(!ringRun){ringRun=1;requestAnimationFrame(ringTick)}}
function ringTick(){ringQ+=(ringT-ringQ)*.14;offQ+=(offT-offQ)*.12;if(Math.abs(ringT-ringQ)<.0004)ringQ=ringT;if(Math.abs(offT-offQ)<.0004)offQ=offT;ringUpd(ringQ);ringRun=(ringT!==ringQ||offT!==offQ)?1:0;if(ringRun)requestAnimationFrame(ringTick)}
function ringUpd(q){if(!ringEl||R.classList.contains('stack'))return;const S=cards.length,N=infoEls.length,st=360/S,a=(q*(N-1)+offQ)*st;
ringEl.style.transform=`translateZ(${-RR}px) rotateX(-9deg) rotateY(${(-a).toFixed(2)}deg)`;
cards.forEach((c,i)=>{const f=Math.cos((i*st-a)*Math.PI/180),o=(f+1)/2,fr=$('iframe',c);c.style.opacity=(.2+.8*o*o*(3-2*o)).toFixed(3);c.style.pointerEvents=f>-.3?'auto':'none';
if(fr){if(f>.92&&!window._mo&&fr.dataset.on!=='1'){fr.src=fr.dataset.u;fr.dataset.on='1'}else if((f<.75||window._mo)&&fr.dataset.on==='1'){fr.src='about:blank';fr.dataset.on='0'}}});
const fi=((Math.round(q*(N-1)+offQ)%N)+N)%N;if(fi!==ringFi){const first=ringFi<0;ringFi=fi;U.cnt.textContent=`${fi+1} of ${N}`;!first&&offT!==0&&SND.play('whoosh')}
const P2=N*st;infoEls.forEach((e,k)=>{const d=(((a-k*st)%P2)+P2*1.5)%P2-P2/2,p=clamp(1-Math.abs(d)/st*1.6),ps=p.toFixed(2);if(e._p!==ps){e._p=ps;e.style.setProperty('--p',ps);e.style.pointerEvents=p>.5?'auto':'none'}})}
/* project pop-up */
const md=$('#md');let mprev;
function fitM(){const s=$('.mshot',md),f=$('iframe',s);f&&(f.style.transform=`scale(${s.clientWidth/1280})`)}
function openMd(k){const p=P[k];mprev=document.activeElement;$('#mdT').textContent=p.n;$('#mdD').textContent=p.d;$('#mdN').textContent=p.note||'';$('#mdTech').innerHTML=p.t.map(t=>`<li>${t}</li>`).join('');
$('#mdDl').innerHTML=`<div><dt>Status</dt><dd>${p.demo?'Live demo available':'In development, no live demo yet'}</dd></div><div><dt>Type</dt><dd>Original project</dd></div><div><dt>Language</dt><dd>${p.t[0]}</dd></div><div><dt>Source</dt><dd><a href="${p.src}" target="_blank" rel="noopener noreferrer">${p.src.replace('https://','')}</a></dd></div>`;
$('#mdUrl').textContent=p.demo?p.demo.replace('https://',''):'No live demo yet';
$('.mshot',md).innerHTML=p.demo?`<iframe title="${p.n} live preview" src="${p.demo}" referrerpolicy="no-referrer"></iframe>`:`<div class="fb">${p.n} has no hosted demo yet.<br>The source is on GitHub.</div>`;
$('#mdB').innerHTML=(p.demo?`<a class="btn fill" href="${p.demo}" target="_blank" rel="noopener noreferrer">Live demo</a>`:'<span class="btn" aria-disabled="true">No live demo yet</span>')+`<a class="btn" href="${p.src}" target="_blank" rel="noopener noreferrer">Source code</a>`;
window._mo=1;SND.play('open');ringEl&&ringUpd(ringQ);md.hidden=false;R.style.overflow='hidden';requestAnimationFrame(()=>{md.classList.add('on');fitM()});$('.mx',md).focus()}
function closeMd(){if(md.hidden)return;md.classList.remove('on');window._mo=0;ringEl&&ringUpd(ringQ);setTimeout(()=>{md.hidden=true;$('.mshot',md).innerHTML='';R.style.overflow='';mprev&&mprev.focus&&mprev.focus()},rm.matches?0:350)}
md.addEventListener('click',e=>{if(e.target.classList.contains('mbg')||e.target.closest('.mx'))closeMd()});
addEventListener('keydown',e=>{if(e.key==='Escape')closeMd()});addEventListener('resize',fitM);
/* click spark */
(()=>{if(rm.matches)return;const c=document.createElement('canvas');c.setAttribute('aria-hidden','true');c.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:150';document.body.append(c);const x=c.getContext('2d'),D=Math.min(devicePixelRatio||1,2);let S=[],raf=0;
const rs=()=>{c.width=innerWidth*D;c.height=innerHeight*D};rs();addEventListener('resize',rs);
function tick(t){x.clearRect(0,0,c.width,c.height);S=S.filter(s=>t-s.t<650);x.lineWidth=2*D;x.lineCap='round';S.forEach(s=>{const k=(t-s.t)/650,d=s.r*(1-Math.pow(1-k,3)),l=14*(1-k),ca=Math.cos(s.a),sa=Math.sin(s.a);x.strokeStyle=s.c;x.globalAlpha=1-k;x.beginPath();x.moveTo((s.x+ca*d)*D,(s.y+sa*d)*D);x.lineTo((s.x+ca*(d+l))*D,(s.y+sa*(d+l))*D);x.stroke()});x.globalAlpha=1;raf=S.length?requestAnimationFrame(tick):0;if(!raf)x.clearRect(0,0,c.width,c.height)}
addEventListener('pointerdown',e=>{if(e.button)return;const t=performance.now(),col=getComputedStyle(R).getPropertyValue('--ac').trim()||'#9db7ff';for(let i=0;i<10;i++)S.push({x:e.clientX,y:e.clientY,a:i/10*6.283+Math.random()*.3,r:26+Math.random()*22,t,c:col});raf||(raf=requestAnimationFrame(tick))},{passive:true})})();
ringBuild();mode();
/* hover the ring: the wheel spins it endlessly (wraps through all projects); leave and it returns to scroll control */
(()=>{if(!ringEl)return;let wt;
ringEl.addEventListener('wheel',e=>{if(e.ctrlKey||R.classList.contains('stack')||window._mo)return;const r=work.getBoundingClientRect();if(r.top>1||r.bottom<innerHeight-1)return;
e.preventDefault();const u=e.deltaMode===1?16:e.deltaMode===2?innerHeight:1,d=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*u;offT+=d/(innerHeight*.7);ringKick();
clearTimeout(wt);wt=setTimeout(()=>{const b=ringT*(infoEls.length-1);offT=Math.round(b+offT)-b;ringKick()},160)},{passive:false});
ringEl.addEventListener('pointerleave',e=>{if(e.pointerType==='touch')return;clearTimeout(wt);const n=infoEls.length,k=Math.round(offQ/n)*n;offQ-=k;offT=0;ringKick()})})();
/* liquid-glass highlight follows the pointer */
const gls=$$('.gl');
/* reveals */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.15});$$('.rv,.cat').forEach(e=>io.observe(e));
/* cursor, glow, magnetic */
const cur=$('#cur'),glow=$('#glow');
const mags=$$('[data-mag]');
function pmove(e){if(scrollY<innerHeight){const g=$('#hero').getBoundingClientRect();glow.style.setProperty('--x',(e.clientX-g.left)+'px');glow.style.setProperty('--y',(e.clientY-g.top)+'px')}
gls.forEach(g=>{if(g.closest('[hidden]'))return;const r=g.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;g.style.setProperty('--gx',(e.clientX-r.left)+'px');g.style.setProperty('--gy',(e.clientY-r.top)+'px')});
if(e.pointerType!=='mouse'||rm.matches)return;cur.classList.add('on');cur.style.transform=`translate3d(${e.clientX}px,${e.clientY}px,0)`;cur.classList.toggle('big',!!e.target.closest('a,button'));
mags.forEach(b=>{const r=b.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);b.style.transform=Math.hypot(dx,dy)<90?`translate(${dx*.25}px,${dy*.3}px)`:''})}
let pe=null,pr=0;addEventListener('pointermove',e=>{pe=e;pr||(pr=requestAnimationFrame(()=>{pr=0;pmove(pe)}))},{passive:true});
/* theme toggle */
const thb=$('#th'),eff=()=>R.dataset.theme||(matchMedia('(prefers-color-scheme:light)').matches?'light':'dark');
function syncTh(){const l=eff()==='light';thb.textContent=l?'☾':'☀';thb.setAttribute('aria-label',l?'Switch to dark theme':'Switch to light theme');$('meta[name=theme-color]').content=l?'#f3f1ed':'#0a0a0a';window._hwA&&window._hwA(1)}
/* theme change as ink bleeding across the page: an organic, noisy blob grows from the button via the View Transitions API */
let inking=0;
function ink(x,y,apply){if(inking)return;if(!document.startViewTransition||rm.matches){apply();return}inking=1;
const vt=document.startViewTransition(apply);vt.finished.finally(()=>{inking=0});
vt.ready.then(()=>{const W=innerWidth,H=innerHeight,maxR=Math.max(Math.hypot(x,y),Math.hypot(W-x,y),Math.hypot(x,H-y),Math.hypot(W-x,H-y))*1.15,N=110,F=44,K=[[3,.42,.9],[5,.3,-1.3],[8,.2,1.7],[13,.12,-2.1],[21,.06,2.6]],ph=K.map(()=>Math.random()*6.283),fr=[];
for(let f=0;f<=F;f++){const t=f/F,R0=maxR*(1-Math.pow(1-t,2.4)),A=.55*Math.pow(1-t,1.3),pts=[];
for(let i=0;i<N;i++){const a=i/N*6.2832;let n=0;K.forEach((k,j)=>{n+=k[1]*Math.sin(a*k[0]+ph[j]+t*k[2]*3)});const r=Math.max(2,R0*(1+A*n));pts.push(`${(x+Math.cos(a)*r).toFixed(1)}px ${(y+Math.sin(a)*r).toFixed(1)}px`)}
fr.push({clipPath:`polygon(${pts.join(',')})`,offset:t})}
R.animate(fr,{duration:1500,easing:'linear',pseudoElement:'::view-transition-new(root)',fill:'forwards'})}).catch(()=>{inking=0})}
thb.onclick=()=>{const n=eff()==='light'?'dark':'light',r=thb.getBoundingClientRect();SND.play('ink');SND.play(n==='light'?'day':'night');ink(r.left+r.width/2,r.top+r.height/2,()=>{R.dataset.theme=n;try{localStorage.setItem('th',n)}catch(e){}syncTh()})};
matchMedia('(prefers-color-scheme:light)').addEventListener('change',()=>{if(!R.dataset.theme)syncTh()});syncTh();
/* sound toggle + interaction sounds */
const sdb=$('#sd'),syncSd=()=>{sdb.classList.toggle('off',!SND.on);sdb.setAttribute('aria-pressed',SND.on);sdb.setAttribute('aria-label',SND.on?'Sound on, click to mute':'Sound off, click to turn on')};
sdb.onclick=()=>{SND.set(!SND.on);syncSd()};syncSd();
let lastH=null;document.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;const t=e.target.closest&&e.target.closest('a,button,.card,.cat li');if(t&&t!==lastH){lastH=t;SND.play('hover')}else if(!t)lastH=null});
addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('a,button,.card'))SND.play('click')},{passive:true});
/* easter egg: Konami code, typing "goal", or tapping the copyright line 5 times */
const toast=m=>{let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';t.setAttribute('role','status');document.body.append(t)}t.textContent=m;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),4200)};
function goal(){if($('.egg'))return;SND.play('goal');toast('Goal! You found the easter egg. Plays football, ships code.');if(rm.matches)return;const w=document.createElement('div');w.className='egg';w.setAttribute('aria-hidden','true');w.innerHTML='<div class="goal disp">Goal!</div>';for(let i=0;i<36;i++){const b=document.createElement('b');b.textContent='⚽';b.style.cssText=`left:${(Math.random()*100).toFixed(1)}%;font-size:${(18+Math.random()*26).toFixed(0)}px;animation-duration:${(1.8+Math.random()*2).toFixed(2)}s;animation-delay:${(Math.random()*.9).toFixed(2)}s;--dx:${((Math.random()-.5)*160).toFixed(0)}px;--r:${((Math.random()-.5)*900).toFixed(0)}deg`;w.append(b)}document.body.append(w);setTimeout(()=>w.remove(),4400)}
(()=>{const seq=['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];let i=0,buf='';
addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input,textarea'))return;const k=e.key.length===1?e.key.toLowerCase():e.key;i=k===seq[i]?i+1:(k===seq[0]?1:0);if(i===seq.length){i=0;goal()}if(e.key.length===1){buf=(buf+k).slice(-4);if(buf==='goal'){buf='';goal()}}});
let taps=0,tt;const cp=$('.foot span');cp&&cp.addEventListener('click',()=>{taps++;clearTimeout(tt);tt=setTimeout(()=>taps=0,1500);if(taps>=5){taps=0;goal()}})})();
const T0=document.title;document.addEventListener('visibilitychange',()=>{document.title=document.hidden?'Come back, the ball’s still rolling ⚽':T0});
/* intro */
const done=()=>{const el=$('#intro');R.classList.add('ready');el.classList.add('go');R.style.overflow='';setTimeout(()=>el.remove(),1200)};
if(rm.matches){$('#intro')?.remove();R.classList.add('ready')}else{R.style.overflow='hidden';$$('#intro .iname span').forEach((s,li)=>{const t=[...s.textContent];s.textContent='';t.forEach((c,i)=>{const e=document.createElement('i');e.className='il';e.textContent=c;e.style.setProperty('--i',i+li*5);s.append(e)})});const n=$('#icn'),bar=$('#ib'),T=2300,t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/T),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;n.textContent=String(Math.round(e*100)).padStart(3,'0');bar.style.transform=`scaleX(${e})`;if(k<1)requestAnimationFrame(f);else setTimeout(done,350)})(t0)}
