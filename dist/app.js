'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const home=$('#home'), detail=$('#detail'), poster=$('#poster');
const control=$('#palette'), canvas=$('#print'), blend=$('#blend');
const mobile=matchMedia('(max-width:760px) and (max-aspect-ratio:6/5),(max-aspect-ratio:4/5),(max-width:540px)');
const clamp=(n,min=0,max=1)=>Math.min(max,Math.max(min,n));
const projects=$$('.project');
let paused=motion.matches, coverColor=0;
let drag=null, moved=false;
function paintCover(){
  inkField(canvas.getContext('2d'),canvas.width,canvas.height,0,coverColor);
}
function fitCanvas(){
  const w=home.clientWidth,h=home.clientHeight;
  if(!w || !h)return;
  const scale=320/Math.max(w,h);
  canvas.width=blend.width=Math.round(w*scale);
  canvas.height=blend.height=Math.round(h*scale);
  paintCover();
}

// A tap, horizontal swipe or keyboard activation changes only the colors.
// No timer, text movement or automatic changes while someone is reading.
function changeColor(step){
  blend.getAnimations().forEach(a=>a.cancel());
  blend.getContext('2d').drawImage(canvas,0,0);
  coverColor=(coverColor+step+inks.length)%inks.length;
  paintCover();
  if(!paused)blend.animate({opacity:[1,0]},{duration:780,easing:'ease-in-out'});
}
control.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0)return;
  moved=false;
  drag={x:e.clientX,y:e.clientY,id:e.pointerId};
  control.setPointerCapture(e.pointerId);
};
control.onpointercancel=()=>{drag=null;};
control.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  drag=null;
  moved=Math.hypot(dx,dy)>9;
  if(!nav.classList.contains('open') && Math.abs(dx)>38 && Math.abs(dx)>Math.abs(dy)*1.5){
    changeColor(dx>0?-1:1);
  }
};
control.onclick=e=>{
  if(!nav.classList.contains('open') && (!moved || !e.detail))changeColor(1);
};
control.onkeydown=e=>{
  if(e.key==='ArrowLeft' || e.key==='ArrowRight'){
    e.preventDefault();
    changeColor(e.key==='ArrowLeft'?-1:1);
  }
};
new ResizeObserver(fitCanvas).observe(home);
fitCanvas();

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

// The cover and photographs respond to scrolling and rest as soon as it stops.
let scrollFrame=0;
function scrollEffects(){
  scrollFrame=0;
  const viewport=innerHeight, height=home.offsetHeight;
  const positions=projects.map(p=>p.getBoundingClientRect());
  if(scrollY<=height || paused){
    control.style.transform='scale('+(1+(paused?0:.075*clamp(scrollY/height)))+')';
  }
  projects.forEach((project,i)=>{
    const {top,bottom}=positions[i];
    if((bottom<0 || top>viewport) && !paused)return;
    const entry=paused?0:clamp((top-viewport*.06)/viewport);
    project.style.setProperty('--zoom',1+.064*entry);
  });
}
function syncMotion(){
  if(!scrollFrame)scrollFrame=requestAnimationFrame(scrollEffects);
}
motion.addEventListener('change',()=>{
  paused=motion.matches;
  if(paused)blend.getAnimations().forEach(a=>a.cancel());
  syncMotion();
});
addEventListener('scroll',syncMotion,{passive:true});
addEventListener('resize',syncMotion);
document.fonts.ready.then(syncMotion);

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
    $('#cover').animate({opacity:[.35,1]},{duration:370,easing:'ease-out'});
    $('.detail-info').animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:320});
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
