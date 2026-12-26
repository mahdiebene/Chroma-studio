'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const fields = $$('#fields img'), scenes = $$('.scene');
const home = $('#home'), canvas = $('#print'), hero = canvas.getContext('2d');
const toggle = $('#motion'), detail = $('#detail');
const sheets = $$('.sheet'), surface = $('.hero-content');
const artwork=$('.artwork');
const tiles=$('#tiles'), streak=$('#streak');
const lines = $$('h1 span'), mobile = matchMedia('(max-width:760px) and (max-aspect-ratio:6/5),(max-aspect-ratio:4/5),(max-width:540px)');
const clamp = (v,min=0,max=1) => Math.max(min,Math.min(max,v));
const smooth = p => p*p*(3-2*p);
const duration = 8400;
const letters = $$('h1 path');
const easeOut = 'cubic-bezier(.19,.82,.17,1)';
let paused = motion.matches, visible = false, frame, last;
let current=0,elapsed=0,seconds=0,lastPaint=0;
let aimX = 0, aimY = 0, x = 0, y = 0, drag = null;
let turn;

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

function paintHero(){
  if(current===0){
    inkField(hero,canvas.width,canvas.height,seconds,0,x,y);
  }else{
    const sheet=current===1?tiles:streak;
    const ctx=sheet.getContext('2d');
    ctx.clearRect(0,0,sheet.width,sheet.height);
    if(current===1)drawChecks(ctx,sheet.width,sheet.height,seconds+x,'#111015');
    else drawStripes(ctx,sheet.width,sheet.height,seconds*.65+y,'#fd3c23');
  }
}

function fitCanvas(){
  if(!home.clientWidth || !home.clientHeight)return;
  const ratio=home.clientWidth/home.clientHeight;
  const w=Math.round(Math.sqrt(36000*ratio));
  canvas.width=w;
  canvas.height=Math.round(w/ratio);
  // Reserve the higher resolution layer for hard edges.
  const target=Math.min(1536,Math.max(700,Math.round(home.clientWidth*1.45)));
  streak.width=target;
  streak.height=Math.min(1500,Math.round(target/ratio));
  tiles.width=Math.min(1200,target);
  tiles.height=Math.min(1100,streak.height);
  paintHero();
}

// Both compositions remain visible while the paper edge crosses the screen.
function chooseScene(i){
  if(i===current)return;
  turn?.cancel();
  const previous=current;
  current=i;
  home.dataset.print=['heat','cut','press'][i];
  elapsed=0;
  sheets.forEach((sheet,k)=>{
    sheet.classList.toggle('front',k===i);
    sheet.classList.toggle('back',!paused && k===previous);
    scenes[k].setAttribute('aria-pressed',String(k===i));
    scenes[k].style.removeProperty('--progress');
  });
  if(!paused){
    const cuts=[
      ['inset(0 0 100% 0)','inset(0 0 0% 0)'],
      ['polygon(105% 0,125% 0,125% 100%,125% 100%)','polygon(-25% 0,125% 0,125% 100%,0% 100%)'],
      ['inset(0 100% 0 0)','inset(0 0% 0 0)']
    ];
    turn=sheets[i].animate({clipPath:cuts[i]},{duration:750,easing:'cubic-bezier(.65,0,.18,1)'});
    turn.onfinish=()=>sheets[previous].classList.remove('back');
  }
  typeset();
  paintHero();
}

function tick(now){
  const dt=clamp(now-last,0,64);
  last=now;
  seconds+=dt*.00074;
  if(!drag)elapsed+=dt;

  const response=1-Math.exp(-dt/145);
  x+=(aimX-x)*response;
  y+=(aimY-y)*response;
  if(elapsed>=duration) chooseScene((current+1)%scenes.length);
  else if(now-lastPaint>=30){
    paintHero();
    lastPaint=now;
    scenes[current].style.setProperty('--progress',elapsed/duration);
  }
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
    turn?.cancel();
    sheets.forEach(sheet=>sheet.classList.remove('back'));
    [...letters,$('.signature path')].forEach(el=>el.getAnimations().forEach(a=>a.cancel()));
  }
  paintHero();
  syncMotion();
  queueScroll();
}
new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;
  syncMotion();
}).observe(home);
new ResizeObserver(fitCanvas).observe(home);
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
surface.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0)return;
  drag={x:e.clientX,y:e.clientY};
  surface.setPointerCapture(e.pointerId);
};
surface.onpointerup=e=>{
  if(!drag || !e.isPrimary)return;
  const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)<8)chooseScene((current+1)%3);
  else if(Math.abs(dx)>38 && Math.abs(dx)>Math.abs(dy)*1.4){
    chooseScene((current+(dx>0?2:1))%3);
  }
  relax();
};
surface.onpointercancel=relax;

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
    artwork.style.scale=1+progress*.16;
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
    if(i===0||i===2)project.style.setProperty('--pen',smooth(clamp((pos-.08)*1.55)));
    if(i===1)project.style.setProperty('--slice',enter*44+'%');
    if(i===2)project.style.setProperty('--iris',(76-60*smooth(clamp((pos-.12)*1.6)))+'%');
    if(i===3)project.style.setProperty('--spill',enter*63+'%');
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
    if(target.id==='studio' && isIntersecting && !paused){
      $('.signature path').animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:1050,easing:easeOut});
    }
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
  $('#title').textContent=project.querySelector('strong').textContent.trim();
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
  drawPaper(ctx,w,h,0,pattern,color,angle*Math.PI/180);
  if(label){
    ctx.save();
    const text=label.toUpperCase();
    ctx.translate(w/2,h/2);
    ctx.scale(w/1080,h/1920);
    ctx.rotate(-.076);
    ctx.font='260px Anton, Inter, sans-serif';
    const metrics=ctx.measureText(text);
    const width=Math.max(1,metrics.width);
    const height=Math.max(1,metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent);
    const sx=Math.min(2.45,936/width),sy=Math.min(1.45,sx*1.9,320/height);
    ctx.fillStyle=pattern?'#fff8ed':inks[color];
    ctx.fillRect(-width*sx/2-34,-height*sy/2-33,width*sx+68,height*sy+66);
    ctx.fillStyle=pattern?inks[color]:'#fff8ed';
    ctx.scale(sx,sy);
    ctx.fillText(text,-width/2,(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2);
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
    renderPoster(poster,shape,palette,Number(twist.value));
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
grain.addEventListener('load',requestPoster);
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
    await Promise.all([grain.decode(),document.fonts.load('260px Anton')]);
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
