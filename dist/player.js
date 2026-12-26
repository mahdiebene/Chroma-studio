'use strict';
(() => {
  const reel=$('#reel'), screen=$('#screen'), ctx=screen.getContext('2d',{alpha:false});
  const images=projects.map(p=>p.querySelector('img'));
  const {cuts,labels}=film, length=cuts.at(-1);
  const button=$('#playback'),advance=$('#advance');
  let position=0,playing=false,startTime=0,frame=0,active=-1,down=null;
  let texture,ready=false,run=0;
  const track=labels.map((label,i)=>{
    const tab=document.createElement('button');
    tab.setAttribute('aria-label',label);
    tab.onclick=()=>jump(i);
    $('.track').append(tab);
    return tab;
  });

  function render(){
    if(!ready || !reel.open)return;
    const index=Math.min(labels.length-1,film.sceneAt(position));
    if(index!==active){
      active=index;
      $('#chapter').textContent=labels[index];
      track.forEach((el,i)=>{
        el.toggleAttribute('data-done',i<index);
        el.setAttribute('aria-current',String(i===index));
      });
      advance.textContent=active===labels.length-1?'Make a print':'Next';
    }
    track[index].style.setProperty('--fill',(position-cuts[index])/(cuts[index+1]-cuts[index]));
    const stamp='0:'+String(Math.floor(position)).padStart(2,'0')+' / 0:24';
    if($('#time').textContent!==stamp)$('#time').textContent=stamp;
    film.draw(ctx,screen.width,screen.height,position,images,fields,texture);
  }
  function resize(){
    if(!reel.open)return;
    const w=screen.clientWidth,h=screen.clientHeight;
    const scale=Math.min(2,1550/Math.max(w,h));
    screen.width=Math.round(w*scale);
    screen.height=Math.round(h*scale);
    texture=grain.naturalWidth?ctx.createPattern(grain,'repeat'):null;
    render();
  }
  function step(now){
    if(!playing)return;
    position=clamp((now-startTime)/1000,0,length);
    render();
    if(position>=length)play(false);
    else frame=requestAnimationFrame(step);
  }
  function play(on){
    cancelAnimationFrame(frame);
    playing=on && ready && reel.open;
    if(playing){
      if(position>=length)position=0;
      startTime=performance.now()-position*1000;
      frame=requestAnimationFrame(step);
    }
    button.textContent=playing?'Pause':position>=length?'Replay':'Play';
  }
  function jump(index){
    if(!ready)return;
    const next=clamp(index,0,labels.length-1);
    const wasPlaying=playing;
    position=cuts[next]+(wasPlaying?.04:(cuts[next+1]-cuts[next])*.48);
    render();
    play(wasPlaying);
  }
  function stop(){
    run++;play(false);
    reel.close();
    down=null;
  }
  async function open(){
    const token=++run;
    active=-1;position=0;ready=false;
    $('#chapter').textContent='Loading reel…';
    button.disabled=advance.disabled=true;
    reel.showModal();
    document.documentElement.classList.add('reading');
    syncMotion();
    resize();
    ctx.fillStyle='#100d11';ctx.fillRect(0,0,screen.width,screen.height);
    try{
      images.forEach(img=>img.loading='eager');
      await Promise.all([...images,...fields,grain].map(img=>img.decode()).concat([
        document.fonts.load('160px Anton'),document.fonts.load('italic 160px Instrument')
      ]));
      if(token!==run || !reel.open)return;
      ready=true;
      button.disabled=advance.disabled=false;
      resize();
      if(motion.matches)jump(0);
      else play(true);
    }catch{
      if(token===run)$('#chapter').textContent='Couldn’t load reel. Close and retry.';
    }
  }
  $('#watch').onclick=open;
  $('#exit').onclick=stop;
  reel.onclose=()=>{
    run++;play(false);
    document.documentElement.classList.remove('reading');
    syncMotion();
  };
  button.onclick=()=>play(!playing);
  advance.onclick=()=>{
    if(active===labels.length-1){
      stop();
      requestAnimationFrame(()=>$('#playground').scrollIntoView({behavior:paused?'instant':'smooth'}));
    }else jump(active+1);
  };
  reel.onkeydown=e=>{
    if(!ready)return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();
      jump(active+(e.key==='ArrowRight'?1:-1));
    }
    if(e.code==='KeyK'){e.preventDefault();play(!playing);}
  };
  screen.onpointerdown=e=>{
    if(!e.isPrimary || !ready)return;
    screen.setPointerCapture(e.pointerId);
    down=e.clientX;
  };
  screen.onpointerup=e=>{
    if(down===null)return;
    const dx=e.clientX-down;
    if(Math.abs(dx)>35)jump(active+(dx>0?-1:1));
    else play(!playing);
    down=null;
  };
  screen.onpointercancel=()=>down=null;
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)play(false);});
  new ResizeObserver(resize).observe(screen);
})();
