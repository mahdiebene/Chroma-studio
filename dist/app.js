'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const fields = $$('#fields img'), scenes = $$('.scene');
const home = $('#home'), canvas = $('#print'), hero = canvas.getContext('2d');
const toggle = $('#motion'), detail = $('#detail');
const lines = $$('h1 span'), mobile = matchMedia('(max-width:760px) and (max-aspect-ratio:6/5),(max-aspect-ratio:4/5),(max-width:540px)');
const clamp = (v,min=0,max=1) => Math.max(min,Math.min(max,v));
const smooth = p => p*p*(3-2*p);
const duration = 8400;
const letters = $$('h1 path');
const easeOut = 'cubic-bezier(.19,.82,.17,1)';
let paused = motion.matches, visible = false, frame, last;
let current = 0, elapsed = 0, seconds = 0, transition = 1;
let aimX = 0, aimY = 0, x = 0, y = 0, drag = null;
let previous = 0, snapshot = null;

function reveal(el) {
  if(paused) return;
  el.animate([
    {transform:'translateY(.12em) skewX(-4deg)'},
    {transform:'none'}
  ], {duration:830,easing:'cubic-bezier(.2,.74,.18,1)'});
}

// A quick wave on the baseline connects a change in the print to the lettering.
function typeset(entering=false){
  if(paused) return;
  letters.forEach((path,i)=>{
    path.getAnimations().forEach(a=>a.cancel());
    const sign=i<6?-1:1;
    const frames=entering ? [
      {transform:'translateY('+(sign*19)+'%) scaleY(.54)'},
      {transform:'translateY(0) scaleY(1)'}
    ] : [
      {transform:'none'},
      {transform:'translateY('+(sign*5)+'%) scaleY(.83)',offset:.4},
      {transform:'none'}
    ];
    path.animate(frames,{
      duration:entering?800:510,
      delay:(i%6)*42+Math.floor(i/6)*68,
      easing:entering?easeOut:'cubic-bezier(.48,0,.24,1)',fill:'backwards'
    });
  });
}

// The cut takes its shape from the print coming in.
function aperture(mode,p,size){
  const path=new Path2D(), c=size/2;
  if(mode===1){
    // Offset shutters, alternating from either edge.
    for(let j=0;j<9;j++){
      const w=size*smooth(clamp(p*1.42-j*.052));
      path.rect(j%2?size-w:0,j*size/9,w,size/9);
    }
  }else if(mode===2){
    for(let j=0;j<180;j++){
      const angle=j*Math.PI/90;
      const radius=size*.67*smooth(p)*(1+.14*Math.sin(7*angle-4*p));
      path.lineTo(c+radius*Math.cos(angle),c+radius*Math.sin(angle));
    }
    path.closePath();
  }else{
    const edge=(1.5*smooth(p)-.25)*size;
    path.moveTo(0,0);
    path.lineTo(edge+size*.12,0);
    path.bezierCurveTo(edge-size*.39,c,edge+size*.36,c,edge-size*.12,size);
    path.lineTo(0,size);
    path.closePath();
  }
  return path;
}

function paintHero(){
  const size=canvas.width, mid=size/2;
  hero.clearRect(0,0,size,size);
  if(transition<1) {
    const incoming=aperture(current,transition,size);
    const outgoing=new Path2D(incoming);
    outgoing.rect(0,0,size,size);
    hero.save();
    hero.clip(outgoing,'evenodd');
    if(snapshot) hero.drawImage(snapshot,0,0,size,size);
    else drawPrint(hero,previous,mid,mid,size,seconds,x,y);
    hero.restore();
    hero.save();
    hero.clip(incoming);
    drawPrint(hero,current,mid,mid,size,seconds,x,y);
    hero.restore();
  }else{
    snapshot=null;
    drawPrint(hero,current,mid,mid,size,seconds,x,y);
  }
  scenes[current].style.setProperty('--progress',elapsed/duration);
}

function fitCanvas(){
  const side=Math.max(canvas.clientWidth,canvas.clientHeight);
  const size=clamp(Math.round(side*clamp(devicePixelRatio,1.3,2)),440,1400);
  if(size!==canvas.width){
    canvas.width=canvas.height=size;
    paintHero();
  }
}

function chooseScene(i){
  if(i===current) return;
  if(transition<1 && !paused){
    snapshot=document.createElement('canvas');
    snapshot.width=snapshot.height=canvas.width;
    snapshot.getContext('2d').drawImage(canvas,0,0);
  }
  previous=current;
  current=i;
  home.style.setProperty("--ink",inks[current]);
  home.dataset.print=['echo','drift','pulse'][i];
  transition=paused?1:0;
  elapsed=0;
  fields.forEach((image,k)=>{
    image.classList.toggle('active',k===i);
    scenes[k].setAttribute('aria-pressed',String(k===i));
    scenes[k].style.removeProperty('--progress');
  });
  typeset();
  paintHero();
}

function tick(now){
  const dt=clamp(now-last,0,64);
  last=now;
  seconds+=dt*.00089;
  if(!drag)elapsed+=dt;
  transition=clamp(transition+dt/940);
  const response=1-Math.exp(-dt/145);
  x+=(aimX-x)*response;
  y+=(aimY-y)*response;
  if(elapsed>=duration) chooseScene((current+1)%scenes.length);
  else paintHero();
  frame=requestAnimationFrame(tick);
}
function syncMotion(){
  cancelAnimationFrame(frame);
  if(!paused && visible && !document.hidden && !detail.open && !$('#reel').open && !nav.classList.contains('open')){
    last=performance.now();
    frame=requestAnimationFrame(tick);
  }
}
function pause(value){
  paused=value;
  document.documentElement.classList.toggle('paused',paused);
  toggle.setAttribute('aria-label',paused?'Play motion':'Pause motion');
  if(paused){
    transition=1;
    [...letters,canvas].forEach(el=>el.getAnimations().forEach(a=>a.cancel()));
  }
  paintHero();
  syncMotion();
  queueScroll();
}
new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;
  syncMotion();
}).observe(canvas);
new ResizeObserver(fitCanvas).observe(canvas);
document.addEventListener('visibilitychange',syncMotion);
motion.addEventListener('change',()=>pause(motion.matches));
toggle.onclick=()=>pause(!paused);
scenes.forEach((button,i)=>{
  button.onclick=()=>chooseScene(i);
  button.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    const next=(i+(e.key==='ArrowRight'?1:scenes.length-1))%scenes.length;
    scenes[next].focus();
    chooseScene(next);
  };
});
function relax(){drag=null;aimX=aimY=0;}
home.addEventListener('pointermove',e=>{
  if(paused || !e.isPrimary || (e.pointerType==='touch' && !drag)) return;
  aimX=clamp(e.clientX/innerWidth-.5,-.5,.5);
  aimY=clamp(e.clientY/innerHeight-.5,-.5,.5);
});
home.addEventListener('pointerleave',relax);
canvas.onpointerdown=e=>{
  if(!e.isPrimary)return;
  drag={x:e.clientX,y:e.clientY};
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointerup=e=>{
  if(!drag || !e.isPrimary)return;
  const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)<8)chooseScene((current+1)%3);
  else if(Math.abs(dx)>38 && Math.abs(dx)>Math.abs(dy)*1.4){
    chooseScene((current+(dx>0?2:1))%3);
  }
  relax();
};
canvas.onpointercancel=relax;

const menu=$('#menu'),nav=$('#nav');
function setMenu(open){
  if(open===nav.classList.contains('open'))return;
  menu.setAttribute('aria-expanded',String(open));
  menu.textContent=open?'Close':'Menu';
  nav.classList.toggle('open',open);
  if(open && !paused)nav.animate([{opacity:0,transform:'translateY(-9px)'},{opacity:1,transform:'none'}],{duration:240,easing:'ease-out'});
  syncMotion();
}
mobile.addEventListener('change',()=>setMenu(false));
menu.onclick=()=>{
  setMenu(!nav.classList.contains('open'));
  if(nav.classList.contains('open'))nav.firstElementChild.focus({preventScroll:true});
};
document.addEventListener('click',e=>{if(!menu.contains(e.target))setMenu(false);});
document.addEventListener('focusin',e=>{if(!e.target.closest('header'))setMenu(false);});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && nav.classList.contains('open')){setMenu(false);menu.focus();}
});

const projects=$$('.project'), stack=$('.projects');
projects.forEach((project,i)=>{
  const layer=document.createElement('span');
  layer.className='print-layer';
  layer.setAttribute('aria-hidden','true');
  if(i===0){
    // One set of tapered Bézier bands, composited as a single moving layer.
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 1400 400');
    svg.setAttribute('preserveAspectRatio','none');
    for(let j=0;j<15;j++){
      const stripe=document.createElementNS(svg.namespaceURI,'path');
      const edge=k=>{
        const a=k/30;
        return [20+290*a,310+90*a,-120+530*a,134+140*a,412-98*a,-42+378*a,40+320*a];
      };
      const [u,v,w,x,y,z,t]=edge(2*j), [a,b,c,d,e,f,g]=edge(2*j+1);
      stripe.setAttribute('d',`M0 ${u} C320 ${v} 470 ${w} 700 ${x} C930 ${y} 1030 ${z} 1400 ${t} L1400 ${g} C1030 ${f} 930 ${e} 700 ${d} C470 ${c} 320 ${b} 0 ${a}Z`);
      svg.append(stripe);
    }
    layer.append(svg);
  }else if(i===1 || i===3){
    for(let k=0;k<6;k++){
      const row=document.createElement('span');
      row.textContent=(project.querySelector('strong').textContent+' ').repeat(4);
      layer.append(row);
    }
  }
  project.prepend(layer);
});
const poster=$('#poster'),contact=$('footer h2');
const statement=$('.studio-copy p');
const spectrum=$('.spectrum g');
for(let k=0;k<24;k++){
  const ellipse=document.createElementNS(spectrum.namespaceURI,'ellipse');
  const a=k/23;
  ellipse.setAttribute('cx',42+396*a);
  ellipse.setAttribute('cy',75);
  ellipse.setAttribute('rx',28);
  ellipse.setAttribute('ry',55+16*Math.sin(2*a*Math.PI));
  ellipse.style.animationDelay=(-a*3.4)+'s';
  spectrum.append(ellipse);
}
const words=statement.textContent.split(' ').map(str=>{
  const word=document.createElement('span');
  word.className='word';
  word.textContent=str;
  return word;
});
statement.replaceChildren(...words.flatMap(word=>[word,' ']));

// Read geometry once, then update only the posters crossing the viewport.
let scrollFrame=0;
const lastPosition=[];
function scrollEffects(){
  scrollFrame=0;
  const viewport=innerHeight;
  const st=stack.getBoundingClientRect();
  const height=st.height/projects.length;
  const textTop=statement.getBoundingClientRect().top;
  const progress=paused?0:clamp(scrollY/home.offsetHeight);
  if(progress<1 || paused){
    canvas.style.transform='rotate('+(progress*21)+'deg) scale('+(1+progress*.16)+')';
    lines.forEach((line,i)=>line.style.translate=(progress*(i?1:-1)*9)+'vw 0');
  }
  projects.forEach((project,i)=>{
    const distance=st.top+i*height;
    const pos=paused?0:clamp(distance/(distance>0?viewport:height),-1,1);
    project.classList.toggle('covered',distance<=-height);
    if(lastPosition[i]===pos)return;
    lastPosition[i]=pos;
    const enter=smooth(Math.max(0,pos)),leave=smooth(Math.max(0,-pos));
    const dir=i%2===0?-1:1;
    project.style.setProperty('--drift',(enter-leave)*12+'vw');
    project.style.setProperty('--shift',dir*(enter*15+leave*5)+'vw');
    project.style.setProperty('--turn',dir*(enter*9-leave*6)+'deg');
    project.style.setProperty('--lift',enter*5-leave*7+'svh');
    project.style.setProperty('--size',1-enter*.14-leave*.08);
    if(i===2)project.style.setProperty('--iris',(76-60*smooth(clamp((pos-.12)*1.6)))+'%');
  });
  const lit=paused?1:clamp((viewport*.94-textTop)/(viewport*.42));
  words.forEach((word,i)=>word.classList.toggle('dim',i>=words.length*lit));
}
function queueScroll(){
  if(!scrollFrame)scrollFrame=requestAnimationFrame(scrollEffects);
}
addEventListener('scroll',queueScroll,{passive:true});
addEventListener('resize',queueScroll);
document.fonts.ready.then(queueScroll);
const onscreen=new IntersectionObserver(entries=>{
  entries.forEach(({target,isIntersecting})=>{
    target.classList.toggle('in-view',isIntersecting);
    if(target===contact && isIntersecting)reveal(target);
  });
});
[home,...projects,$('#studio'),contact,$('footer')].forEach(el=>onscreen.observe(el));

const stories = [
  'A record sleeve built around the instant a beat slips out of sync. The portrait drags across the cover while the title stays perfectly still. The orange label carries that streak of color onto the turntable.',
  'A festival identity designed to catch your eye from a moving bike. The type stretches from edge to edge, with a blue coil cutting across the letters like a burst of feedback.',
  'A study of how a flower might hold on to the last light of the day. Cool, translucent layers build up around a single hot orange center, leaving a trace of movement in the petals.',
  'A fragrance concept that borrows its shapes from a drop of liquid. The rounded lettering, pink glass, and mirrored cap each bend the light a little differently.'
];
let projectIndex=0;
function showProject(i) {
  projectIndex=i;
  detail.dataset.project=['phase','offgrid','bloom','melt'][i];
  const project=projects[i], image=project.querySelector('img');
  $('#cover').src=image.src;
  $('#cover').alt=image.alt;
  $('#title').textContent=project.querySelector('strong').textContent;
  $('#discipline').textContent=project.querySelector('.project-info span').textContent+' · Concept';
  $('#story').textContent=stories[i];
  if(!detail.open) detail.showModal();
  document.documentElement.classList.add('reading');
  if(!paused){
    $("#cover").animate([{clipPath:"inset(0 100% 0 0)"},{clipPath:"inset(0)"}],{duration:520,easing:"cubic-bezier(.21,.8,.18,1)"});
    $(".detail-info").animate([{opacity:0,transform:"translateY(25px)"},{opacity:1,transform:"none"}],{duration:400});
  }
  detail.scrollTop=0;
  syncMotion();
}
projects.forEach((project,i)=>project.onclick=()=>showProject(i));
$('#more').onclick=()=>showProject((projectIndex+1)%projects.length);
$('#close').onclick=()=>detail.close();
detail.onclick=e=>{if(e.target===detail) detail.close();};
detail.onclose=()=>{
  document.documentElement.classList.remove('reading');
  syncMotion();
};

// Keep the interactive preview light. Allocate a full-resolution print only on save.
const grain=new Image(),twist=$('#twist'),shapes=$$('#shapes button'),colors=$$('#colors button');
let shape=0,palette=0,posterFrame=0,posterReady=false;
const nameField=$('#name');
function renderPoster(target,pattern,color,angle,label=nameField.value.trim()){

  const ctx=target.getContext('2d'), w=target.width, h=target.height;
  ctx.drawImage(fields[color],0,0,w,h);
  const wash=ctx.createLinearGradient(0,0,w,h);
  wash.addColorStop(0,'#fffae6b5');
  wash.addColorStop(.58,'#fffae619');
  wash.addColorStop(1,'#fffae69a');
  ctx.fillStyle=wash;
  ctx.fillRect(0,0,w,h);
  // A full-bleed crop on blank prints leaves more space for the clock.
  const scale=label?1.19:1.66;
  drawPrint(ctx,pattern,w*.5,h*(label ? .5 : .57),w*scale,0,0,0,angle*Math.PI/180,color);
  if(label){
    const text=label.toUpperCase();
    ctx.save();
    ctx.scale(w/1080,h/1920);
    ctx.fillStyle=ctx.strokeStyle=inks[color];
    ctx.font='260px Anton, Inter, sans-serif';
    const metrics=ctx.measureText(text);
    const width=Math.max(1,metrics.width);
    const height=Math.max(1,metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent);
    const sx=Math.min(2.45,978/width),sy=Math.min(1.58,sx*1.87,345/height);
    const x=(1080-width*sx)/2;
    function imprint(y,outline){
      ctx.save();
      ctx.translate(x,y+metrics.actualBoundingBoxAscent*sy);
      ctx.scale(sx,sy);
      ctx.lineWidth=5/Math.sqrt(sx*sy);
      if(outline)ctx.strokeText(text,0,0);
      else ctx.fillText(text,0,0);
      ctx.restore();
    }
    imprint(245-height*sy*.5,false);
    imprint(1675-height*sy*.5,true);
    ctx.restore();
  }
  if(grain.naturalWidth){
    ctx.save();
    ctx.scale(w/1080,w/1080);
    ctx.globalAlpha=.092;
    ctx.fillStyle=ctx.createPattern(grain,'repeat');
    ctx.fillRect(0,0,1080,1920);
    ctx.restore();
  }
}
function requestPoster(){
  if(!posterReady || posterFrame)return;
  posterFrame=requestAnimationFrame(()=>{
    posterFrame=0;
    if(fields[palette].naturalWidth)renderPoster(poster,shape,palette,Number(twist.value));
  });
}
function refresh(){
  [shapes,colors].forEach((options,k)=>options.forEach((option,i)=>{
    option.setAttribute('aria-pressed',String(i===(k?palette:shape)));
  }));
  $('.preview').style.backgroundImage='url('+fields[palette].src+')';
  requestPoster();
  if(!paused)poster.animate([{scale:'.974'},{scale:'1'}],{duration:320,easing:'cubic-bezier(.22,.8,.12,1)'});
}
const previewObserver=new IntersectionObserver(([entry])=>{
  if(entry.isIntersecting){
    posterReady=true;
    requestPoster();
    previewObserver.disconnect();
  }
},{rootMargin:'400px'});
previewObserver.observe(poster);
for(const asset of [grain,...fields])asset.addEventListener('load',requestPoster);
grain.src='art/grain.png';
shapes.forEach((button,i)=>button.onclick=()=>{shape=i;refresh();});
colors.forEach((button,i)=>button.onclick=()=>{palette=i;refresh();});
nameField.oninput=requestPoster;
document.fonts.ready.then(requestPoster);
twist.oninput=()=>{
  $('#playground output').textContent=twist.value+'°';
  twist.setAttribute('aria-valuetext',twist.value+' degrees');
  requestPoster();
};
// Drag horizontally on the paper. Vertical gestures keep scrolling the page.
let rotationStart;
poster.onpointerdown=e=>{
  if(!e.isPrimary)return;
  rotationStart={x:e.clientX,angle:Number(twist.value)};
  poster.setPointerCapture(e.pointerId);
};
poster.onpointermove=e=>{
  if(!rotationStart || !e.isPrimary)return;
  const diff=360*(e.clientX-rotationStart.x)/poster.offsetWidth;
  twist.value=Math.round(((rotationStart.angle+diff+180)%360+360)%360-180);
  twist.oninput();
};
poster.onlostpointercapture=()=>{rotationStart=null;};
$('#shuffle').onclick=()=>{
  shape=(shape+1+Math.floor(Math.random()*2))%3;
  palette=(palette+1+Math.floor(Math.random()*2))%3;
  twist.value=Math.floor(Math.random()*361)-180;
  twist.oninput();
  refresh();
};
$('#save').onclick=async()=>{
  const save=$('#save'), pattern=shape,color=palette,angle=Number(twist.value),label=nameField.value.trim();
  save.disabled=true;
  try{
    await Promise.all([fields[color].decode(),grain.decode(),document.fonts.load('260px Anton')]);
    const output=document.createElement('canvas');
    output.width=1080;
    output.height=1920;
    renderPoster(output,pattern,color,angle,label);
    const png=await new Promise(resolve=>output.toBlob(resolve,'image/png'));
    const link=document.createElement('a');
    link.download='chroma-'+shapes[pattern].textContent.toLowerCase()+'.png';
    link.href=URL.createObjectURL(png);
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    save.textContent='Download wallpaper';
  }catch{
    save.textContent='Couldn’t export. Retry';
  }finally{save.disabled=false;}
};
let timer;
$('#copy').onclick=async()=>{
  const address=$('#address');
  try{
    await navigator.clipboard.writeText(address.textContent);
    $('#feedback').textContent='Email copied';
  } catch {
    const selection=window.getSelection(), range=document.createRange();
    range.selectNodeContents(address);selection.removeAllRanges();selection.addRange(range);
    $('#feedback').textContent='Email selected. Use Copy to save it.';
  }
  clearTimeout(timer);
  timer=setTimeout(()=>$('#feedback').textContent='',3500);
};

fitCanvas();
pause(motion.matches);
typeset(true);
if(!paused)canvas.animate([
  {scale:'.7',rotate:'-32deg'},
  {scale:'1',rotate:'0deg'}
],{duration:1150,easing:easeOut});
