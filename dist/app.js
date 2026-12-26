'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const fields = $$('#fields img'), scenes=$$('.scene');
const home=$('#home'), stage=$('.stage'), sculpture=$('#sculpture');
const toggle=$('#motion'), detail=$('#detail');
const clamp = (x,min=0,max=1) => Math.max(min,Math.min(max,x));
let paused=motion.matches, visible=true, last=0, frame=0;
let current=0, previous=0, elapsed=0, seconds=0, transition=1;
let aimX=0, aimY=0, x=0, y=0;
const duration=9200;
const mobile=matchMedia('(max-width:760px), (max-aspect-ratio:4/5)');

function split(el) {
  const text=el.textContent;
  el.setAttribute('aria-label',text);
  el.replaceChildren(...Array.from(text,letter=>{
    const span=document.createElement('i');
    span.className='letter';
    span.setAttribute('aria-hidden','true');
    span.textContent=letter===' '?' ':letter;
    return span;
  }));
}
const lines=$$('h1 span');
lines.forEach(split);
split($('footer h2'));
function wave(el,first=false) {
  if(paused)return;
  el.querySelectorAll('.letter').forEach((letter,i)=>{
    letter.getAnimations().forEach(a=>a.cancel());
    letter.animate([
      {transform:first?'translateY(15%) scaleY(.15)':'scaleY(1)'},
      {transform:'scaleY(.76) skewX(-9deg)',offset:.32},
      {transform:'scaleY(1.07) skewX(3deg)',offset:.65},
      {transform:'none'}
    ],{duration:first?720:580,delay:i*46,easing:'cubic-bezier(.34,.04,.16,1)'});
  });
}
const webgl=!!sculpture.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
const mesh=sculptureMesh(mobile.matches?720:960,mobile.matches?32:40);
sculpture.width=sculpture.height=webgl?Math.min(1400,Math.max(760,Math.ceil(stage.clientWidth*devicePixelRatio))):480;
const hero=makeRenderer(sculpture,mesh);
function paintHero(){
  const ease=transition*transition*(3-2*transition);
  mesh.update(current,seconds,x,y,current,previous,ease);
  hero.paint();
  const progress=paused?1:elapsed/duration;
  scenes[current].style.setProperty('--progress',progress);
}
function chooseScene(i) {
  if(i===current) {elapsed=0;return;}
  previous=current;
  current=i;
  transition=paused?1:0;
  elapsed=0;
  fields.forEach((image,k)=>{
    image.classList.toggle('active',k===i);
    scenes[k].setAttribute('aria-pressed',String(k===i));
    scenes[k].style.removeProperty('--progress');
  });
  lines.forEach(line=>wave(line));
  paintHero();
}
function tick(now) {
  const delta=now-last;
  if(delta>=hero.interval-1) {
    last=now;
    const dt=Math.min(delta,115);
    seconds+=dt*.00099;
    elapsed+=dt;
    transition=clamp(transition+dt/840);
    x+=(aimX-x)*.13;
    y+=(aimY-y)*.13;
    if(elapsed>=duration) chooseScene((current+1)%3);
    else paintHero();
  }
  frame=requestAnimationFrame(tick);
}
function syncMotion(){
  cancelAnimationFrame(frame);
  if(!paused && visible && !document.hidden && !detail.open) {
    last=performance.now();
    frame=requestAnimationFrame(tick);
  }
}
function pause(value){
  paused=value;
  document.documentElement.classList.toggle('paused',paused);
  toggle.textContent=paused?'Play':'Pause';
  toggle.setAttribute('aria-label',toggle.textContent+' motion');
  if(paused) {
    transition=1;
    document.querySelectorAll('.letter').forEach(l=>l.getAnimations().forEach(a=>a.cancel()));
  }
  paintHero();
  syncMotion();
  scrollEffects();
}
new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;
  syncMotion();
}).observe(home);
document.addEventListener('visibilitychange',syncMotion);
sculpture.addEventListener('repaint',paintHero);
motion.addEventListener('change',()=>pause(motion.matches));
toggle.onclick=()=>pause(!paused);
scenes.forEach((button,i)=>{
  button.onclick=()=>chooseScene(i);
  button.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const next=(i+(e.key==='ArrowRight'?1:2))%3;
    scenes[next].focus();
    chooseScene(next);
  };
});
let drag=null;
home.addEventListener('pointermove',e=>{
  if(paused) return;
  aimX=(e.clientX/innerWidth-.5)*.85;
  aimY=(e.clientY/innerHeight-.5)*.58;
});
home.addEventListener('pointerleave',()=>{aimX=0;aimY=0;});
sculpture.onpointerdown=e=>{
  drag=e.clientX;
  sculpture.setPointerCapture(e.pointerId);
};
sculpture.onpointerup=e=>{
  if(drag===null)return;
  const dx=e.clientX-drag;
  if(Math.abs(dx)>35) chooseScene((current+(dx>0?2:1))%3);
  drag=null;
  aimX=aimY=0;
};
sculpture.onpointercancel=()=>{drag=null;aimX=aimY=0;};

const menu=$('#menu'),nav=$('#nav');
function setMenu(open) {
  menu.setAttribute('aria-expanded',String(open));
  menu.textContent=open?'Close':'Menu';
  nav.classList.toggle('open',open);
  if(open && !paused) nav.animate([{clipPath:'inset(0 0 100%)'},{clipPath:'inset(0)'}],{duration:380,easing:'ease-out'});
}
menu.onclick=()=>{
  setMenu(!nav.classList.contains('open'));
  if(nav.classList.contains('open')) nav.firstElementChild.focus({preventScroll:true});
};
document.addEventListener('click',e=>{if(!menu.contains(e.target))setMenu(false);});
document.addEventListener('focusin',e=>{if(!e.target.closest('header'))setMenu(false);});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && nav.classList.contains('open')){setMenu(false);menu.focus();}
});

// Approach, settle and stack the posters without intercepting native scrolling.
const band=$('.band'), projects=$$('.project'), stack=$('.projects');
for(let i=0;i<5;i++){
  const copy=band.firstElementChild.cloneNode(true);
  copy.setAttribute('aria-hidden','true');
  band.append(copy);
}
projects.forEach((project,i)=>{
  const layer=document.createElement('span');
  layer.className='print-layer';
  layer.setAttribute('aria-hidden','true');
  if(i===1 || i===3){
    for(let k=0;k<4;k++){
      const row=document.createElement('span');
      row.textContent=(project.querySelector('strong').textContent+' ').repeat(7);
      layer.append(row);
    }
  }
  project.prepend(layer);
});
const statement=$('.studio-copy p');
const words=statement.textContent.split(' ').map(str=>{
  const word=document.createElement('span');
  word.className='word';word.textContent=str;
  return word;
});
statement.replaceChildren(...words.flatMap(word=>[word,' ']));
const poster=$('#poster'), contact=$('footer h2');
let scrollFrame=0;
function scrollEffects(){
  scrollFrame=0;
  const screen=innerHeight;
  const st=stack.getBoundingClientRect();
  const projectHeight=st.height/projects.length;
  const textTop=statement.getBoundingClientRect().top;
  const paperTop=poster.parentElement.getBoundingClientRect().top;
  const progress=paused?0:clamp(scrollY/home.offsetHeight);
  stage.style.translate='0 '+(progress*16)+'vh';
  sculpture.style.rotate=(progress*42)+'deg';
  sculpture.style.scale=String(1+progress*.48);
  lines.forEach((line,i)=>line.style.translate=(progress*(i?1:-1)*48)+'vw 0');
  projects.forEach((project,i)=>{
    const position=st.top+i*projectHeight;
    const enter=paused?0:clamp(position/screen);
    const leave=paused?0:clamp(-position/projectHeight);
    const dir=i%2===0?-1:1;
    project.style.setProperty('--drift',(enter*20-leave*20)+'vw');
    project.style.setProperty('--shift',(dir*(enter**2*42+leave*7))+'vw');
    project.style.setProperty('--turn',(dir*(enter*18-leave*12))+'deg');
    project.style.setProperty('--lift',enter*8-leave*15+'vh');
    project.style.setProperty('--size',1-enter*.28-leave*.14);
  });
  const percent=clamp((screen*.96-textTop)/(screen*.47));
  words.forEach((word,i)=>word.classList.toggle('dim',!paused && i>=words.length*percent));
  poster.style.setProperty('--roll',(paused?0:clamp(paperTop/screen-.15,-1,1)*11)+'deg');
}
function queueScroll(){
  if(!scrollFrame) scrollFrame=requestAnimationFrame(scrollEffects);
}
addEventListener('scroll',queueScroll,{passive:true});
addEventListener('resize',queueScroll);
document.fonts.ready.then(queueScroll);
new IntersectionObserver(([entry])=>{if(entry.isIntersecting)wave(contact,true);},{threshold:.35}).observe(contact);
$$('details').forEach(item=>item.ontoggle=()=>{
  if(item.open && !paused) item.querySelector('p').animate([{opacity:0,transform:'translateY(-10px)'},{opacity:1,transform:'none'}],{duration:310});
  queueScroll();
});
const stories = [
  'A record sleeve built around the instant a beat slips out of sync. The portrait drags across the cover while the title stays perfectly still. The orange label carries that streak of color onto the turntable.',
  'A festival identity designed to catch your eye from a moving bike. The type stretches from edge to edge, with a blue coil cutting across the letters like a burst of feedback.',
  'A study of how a flower might hold on to the last light of the day. Cool, translucent layers build up around a single hot orange center, leaving a trace of movement in the petals.',
  'A fragrance concept that borrows its shapes from a drop of liquid. The rounded lettering, pink glass, and mirrored cap each bend the light a little differently.'
];
let projectIndex=0;
function showProject(i) {
  projectIndex=i;
  const project=projects[i], image=project.querySelector('img');
  $('#cover').src=image.src;
  $('#cover').alt=image.alt;
  $('#title').textContent=project.querySelector('strong').textContent;
  $('#discipline').textContent=project.querySelector('.project-info span').textContent+' · Concept';
  $('#story').textContent=stories[i];
  if(!detail.open) detail.showModal();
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
detail.onclose=syncMotion;

// Draw the printable frame separately so preview changes never interrupt the hero.
const ctx=poster.getContext('2d'),renderTarget=document.createElement('canvas');
renderTarget.width=renderTarget.height=1080;
const grain=new Image(),twist=$('#twist'),shapes=$$('#shapes button'),colors=$$('#colors button');
let shape=0,palette=0,printRenderer=null,printMesh,posterReady=false,posterFrame=0;
function paintPoster(){
  posterFrame=0;
  if(!posterReady||!fields[palette].naturalWidth)return;
  if(!printRenderer){
    printMesh=sculptureMesh();
    printRenderer=makeRenderer(renderTarget,printMesh);
  }
  const amount=Number(twist.value)/100;
  printMesh.update(shape,amount*3.1,amount,0,palette);
  printRenderer.paint();
  ctx.drawImage(fields[palette],0,0,1080,1920);
  ctx.drawImage(renderTarget,0,420);
  if(grain.naturalWidth){
    ctx.globalAlpha=.11;
    ctx.fillStyle=ctx.createPattern(grain,'repeat');
    ctx.fillRect(0,0,1080,1920);
    ctx.globalAlpha=1;
  }
}
function requestPoster(){
  if(!posterFrame)posterFrame=requestAnimationFrame(paintPoster);
}
function refresh(){
  [shapes,colors].forEach((options,k)=>options.forEach((option,i)=>{
    option.setAttribute('aria-pressed',String(i===(k?palette:shape)));
  }));
  $('.preview').style.backgroundImage='url('+fields[palette].src+')';
  requestPoster();
  if(!paused)poster.animate([{transform:'rotate(-4deg) scale(.92)'},{transform:'rotate(0) scale(1)'}],{duration:430,easing:'cubic-bezier(.22,.8,.12,1)'});
}
const previewObserver=new IntersectionObserver(([entry])=>{
  if(entry.isIntersecting){
    posterReady=true;
    requestPoster();
    previewObserver.disconnect();
  }
},{rootMargin:'500px'});
previewObserver.observe(poster);
for(const asset of [grain,...fields])asset.addEventListener('load',requestPoster);
grain.src='art/grain.png';
renderTarget.addEventListener('repaint',requestPoster);
shapes.forEach((button,i)=>button.onclick=()=>{shape=i;refresh();});
colors.forEach((button,i)=>button.onclick=()=>{palette=i;refresh();});
twist.oninput=requestPoster;
$('#shuffle').onclick=()=>{
  shape=(shape+1+Math.floor(Math.random()*2))%3;
  palette=(palette+1+Math.floor(Math.random()*2))%3;
  twist.value=Math.floor(Math.random()*201)-100;
  refresh();
};
$('#save').onclick=async()=>{
  const save=$('#save');
  save.disabled=true;
  try{
    await Promise.all([fields[palette].decode(),grain.decode()]);
    posterReady=true;
    paintPoster();
    const png=await new Promise(resolve=>poster.toBlob(resolve,'image/png'));
    const link=document.createElement('a');
    link.download='chroma-'+shapes[shape].textContent.toLowerCase()+'.png';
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

pause(motion.matches);
lines.forEach(line=>wave(line,true));
