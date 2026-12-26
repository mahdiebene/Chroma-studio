'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const fields = $$('#fields img');
const sculpture = $('#sculpture');
const hero = sculpture.getContext('2d');
const shapes = $$('#shapes button');
const colors = $$('#colors button');
let featured = 0, phase = 0, heroVisible = true, frame, last = 0;
function paintHero() {
  const size = sculpture.width;
  hero.setTransform(1,0,0,1,0,0);
  hero.clearRect(0,0,size,size);
  hero.translate(size/2,size/2);
  hero.scale(size/512,size/512);
  drawForm(hero, featured, 0, Math.sin(phase));
}
function animate(now) {
  if (now - last >= 40) {
    phase += Math.min(70, now-last)*.00062;
    last = now;
    paintHero();
  }
  frame = requestAnimationFrame(animate);
}
function syncMotion() {
  cancelAnimationFrame(frame);
  if (!motion.matches && heroVisible && !document.hidden && !$('#detail').open)
    frame = requestAnimationFrame(animate);
}
paintHero();
new IntersectionObserver(([entry]) => {
  heroVisible=entry.isIntersecting;
  syncMotion();
}).observe(sculpture);
document.addEventListener('visibilitychange', syncMotion);
motion.addEventListener('change', syncMotion);
function changeArtwork(delta) {
  featured = (featured + delta + fields.length) % fields.length;
  fields.forEach((field,i) => field.classList.toggle('active',i===featured));
  $('#current').textContent = '0'+(featured+1);
  $('#art-title').textContent = shapes[featured].textContent;
  paintHero();
  if (!motion.matches) sculpture.animate([
    {opacity:.15,scale:'.92',rotate:'-7deg'}, {opacity:1,scale:'1',rotate:'0deg'}
  ], {duration:500,easing:'cubic-bezier(.15,.65,.3,1)'});
}
$('#prev').onclick = () => changeArtwork(-1);
$('#next').onclick = () => changeArtwork(1);
let start;
sculpture.addEventListener('pointerdown', e => {
  start = e.clientX;
  sculpture.setPointerCapture(e.pointerId);
});
sculpture.addEventListener('pointerup', e => {
  const dx=e.clientX-start;
  if (Math.abs(dx)>40) changeArtwork(dx>0?-1:1);
  start=undefined;
});
sculpture.addEventListener('pointercancel',()=>start=undefined);

const menu = $('#menu'), nav = $('#nav');
function setMenu(open) {
  menu.setAttribute('aria-expanded',String(open));
  nav.classList.toggle('open',open);
}
menu.onclick = () => {
  setMenu(!nav.classList.contains('open'));
  if (nav.classList.contains('open')) nav.firstElementChild.focus({preventScroll:true});
};
document.addEventListener('click', e => { if (!menu.contains(e.target)) setMenu(false); });
document.addEventListener('focusin', e => {if (!e.target.closest('header')) setMenu(false);});
document.addEventListener('keydown', e => {
  if(e.key==='Escape' && nav.classList.contains('open')) {setMenu(false);menu.focus();}
  if(e.target.closest('.switcher') && ['ArrowLeft','ArrowRight'].includes(e.key))
    changeArtwork(e.key==='ArrowLeft'?-1:1);
});

const projects = $$('.project'), detail = $('#detail');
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
  detail.scrollTop=0;
  syncMotion();
}
projects.forEach((project,i)=>project.onclick=()=>showProject(i));
$('#more').onclick=()=>showProject((projectIndex+1)%projects.length);
$('#close').onclick=()=>detail.close();
detail.onclick=e=>{if(e.target===detail) detail.close();};
detail.onclose=syncMotion;

const poster=$('#poster'), ctx=poster.getContext('2d');
const grain=new Image();
grain.src='art/grain.png';
let shape=0, palette=0;
const paper=document.createElement('canvas');
paper.width=poster.width;
paper.height=poster.height;
const bg=paper.getContext('2d');
function paintPaper() {
  const field=fields[palette];
  if (!field.naturalWidth) return;
  bg.drawImage(field,0,0,paper.width,paper.height);
  if (grain.naturalWidth) {
    bg.globalAlpha=.095;
    bg.fillStyle=bg.createPattern(grain,'repeat');
    bg.fillRect(0,0,paper.width,paper.height);
    bg.globalAlpha=1;
  }
  paintPoster();
}
function paintPoster() {
  ctx.drawImage(paper,0,0);
  ctx.save();
  ctx.translate(poster.width/2,poster.height/2);
  ctx.scale(1.96,1.96);
  drawForm(ctx,shape,Number($('#twist').value)/100);
  ctx.restore();
}
for (const asset of [grain,...fields]) asset.addEventListener('load',paintPaper);
paintPaper();
for(const options of [shapes,colors]) {
  options.forEach((button,index)=>button.onclick=()=>{
    options.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
    if(options===shapes) {shape=index;paintPoster();}
    else {palette=index;paintPaper();}
  });
}
$('#twist').oninput=paintPoster;
$('#save').onclick=async()=>{
  try {
    await Promise.all([fields[palette].decode(),grain.decode()]);
    paintPaper();
    const link=document.createElement('a');
    link.download='chroma-'+shapes[shape].textContent.toLowerCase()+'.png';
    link.href=poster.toDataURL('image/png');
    document.body.append(link);link.click();link.remove();
  } catch {
    $('#save').textContent='Couldn’t export. Retry';
  }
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
