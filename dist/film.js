// A 24-second print sequence. Each shot can be rendered at any time, in either orientation.
const film = (() => {
  const cuts=[0,3,7.5,12,16.5,21,24];
  const labels=['Chroma Studio','Phase','Offgrid','Afterbloom','Melt','Playground'];
  const ink='#100d11', cream='#fff7eb', acid='#d9ff24', blue='#182ce4';
  const {PI,sin,cos,min,max}=Math;
  const unit=n=>min(max(n,0),1);
  const glide=t=>1-(1-unit(t))**4;
  const ease=t=>unit(t)**2*(3-2*unit(t));
  const sceneAt=sec=>cuts.slice(1).filter(c=>sec>=c).length;
  const widths=new Map();
  // Reuse the actual outlines in the masthead for the opening titles.
  const logo=[...document.querySelectorAll('h1 svg')].map(svg=>({
    width:svg.viewBox.baseVal.width,
    letters:[...svg.querySelectorAll('path')].map(path=>({
      outline:new Path2D(path.getAttribute('d')),
      offset:path.parentNode.transform.baseVal.getItem(0).matrix.e
    }))
  }));

  function draw(ctx,w,h,sec,images,papers,texture){
    const shot=min(5,sceneAt(sec));
    const t=(sec-cuts[shot])/(cuts[shot+1]-cuts[shot]);
    const tall=w/h<.93, side=min(w,h);
    const fill=(color,x=0,y=0,width=w,height=h)=>{
      ctx.fillStyle=color;ctx.fillRect(x,y,width,height);
    };
    const local=(x,y,rot,fn)=>{
      ctx.save();ctx.translate(x,y);ctx.rotate(rot);fn();ctx.restore();
    };
    function photo(im,x,y,width,height,zoom=1,focus=.5){
      if(!im.naturalWidth)return;
      const s=max(width/im.naturalWidth,height/im.naturalHeight)*zoom;
      const sw=width/s,sh=height/s;
      ctx.drawImage(im,(im.naturalWidth-sw)*focus,(im.naturalHeight-sh)*.5,sw,sh,x,y,width,height);
    }
    // Letterpress coordinates are the center and the visible cap height.
    function type(str,x,y,width,height,color,style='solid'){
      const italic=style==='serif';
      const font=italic?'italic 160px Instrument':'160px Anton';
      ctx.save();ctx.font=font;ctx.textBaseline='alphabetic';
      if(!widths.has(font+str))widths.set(font+str,ctx.measureText(str).width);
      const widthAtSize=widths.get(font+str);
      ctx.translate(x,y);
      ctx.scale(width/widthAtSize,height/(italic?114:139));
      if(style==='outline'){
        ctx.lineWidth=1.4;ctx.strokeStyle=color;ctx.strokeText(str,-widthAtSize/2,69);
      }else{
        ctx.fillStyle=color;ctx.fillText(str,-widthAtSize/2,italic?52:69);
      }
      ctx.restore();
    }
    function gradient(i){
      fill(cream);
      const z=.1*t;
      ctx.drawImage(papers[i],-z*w,-z*h,w*(1+2*z),h*(1+2*z));
    }
    function cover(){
      gradient(0);
      const grow=glide(t*3.6);
      const size=side*(.55+.42*grow);
      local(w*.5,h*.5,0,()=>{
        if(!tall)ctx.scale(min(w/h*.74,1.56),.51);
        drawPrint(ctx,0,0,0,tall?min(size,h*.42):size,t*5,0,0,t*.65);
      });
      logo.forEach(({letters,width},line)=>{
        const direction=line?1:-1;
        const cap=h*(tall ? .134 : .187);
        const span=w*(tall ? .92 : .8);
        local(w*.5-span*.5,h*(line ? .805 : .195)-cap*.5,0,()=>{
          ctx.scale(span/width,cap/166);
          ctx.fillStyle=ink;
          letters.forEach(({outline,offset},index)=>{
            const lift=glide(4.9*t-.12*index-.12*line);
            local(offset,direction*(1-lift)*460,0,()=>ctx.fill(outline,'evenodd'));
          });
        });
      });
      // Invert a moving slice through the ink.
      ctx.save();
      ctx.globalCompositeOperation='difference';
      fill('#ffffff',0,h*(1.32-1.7*t),w,h*.15);
      ctx.restore();
    }
    function phase(){
      fill('#fa461b');
      const a=glide(t*4);
      const r=tall?h*.234:side*.386;
      local(w*(tall ? .54 : .74),h*(tall ? .54 : .51),3*t,()=>{
        ctx.beginPath();ctx.arc(0,0,r,0,2*PI);ctx.clip();
        fill('#110c10',-r,-r,r*2,r*2);
        for(let k=0;k<13;k++){
          ctx.beginPath();ctx.arc(0,0,r*(.31+k*.053),-.4,.48);ctx.strokeStyle='#706361';ctx.lineWidth=r*.012;ctx.stroke();ctx.rotate(.025);
        }
        fill('#ff4c1b',-r*.14,-r*.14,r*.28,r*.28);
      });
      const x=tall ? .5 : .208, tw=tall ? .94 : .357;
      for(let i=0;i<4;i++){
        const slide=1-glide(t*4-i*.24);
        type('PHASE',w*(x-slide*.66),h*((tall ? .202 : .242)+i*(tall ? .195 : .166)),tw*w,h*(tall ? .174 : .154),ink,i===0||i===3?'solid':'outline');
      }
      const width=tall?w*.9:min(w*.48,h*.84);
      local(w*(tall ? .49 : .667)+w*(1-a),h*(tall ? .505 : .485),-.14+.14*t,()=>{
        photo(images[0],-width*.5,-width*.375,width,width*.75,1+.11*t);
      });
    }
    function offgrid(){
      fill(acid);
      const bar=tall?h*.127:h*.16;
      for(let j=0;j<9;j++){
        const shift=((j%2===0?1:-1)*t*.7-.2)*w;
        const step=w*(tall ? .94 : .63);
        for(let i=-1;i<4;i++)type('OFFGRID',shift+i*step,bar*(j+.45),step*.973,bar*.92,blue);
      }
      const start=glide(t*3.3),ratio=tall ? .48 : .58;
      const rw=w*1.13,rh=h*ratio;
      local(w*.5,h*.5,-.11+.11*t,()=>{
        ctx.beginPath();
        for(let j=0;j<7;j++){
          const open=glide(t*4.5-(j%3)*.32);
          ctx.rect(-rw/2+rw*j/7,-rh*.5*open,rw/7+1,rh*open);
        }
        ctx.clip();
        photo(images[1],-rw/2,-rh/2,rw,rh,1.25-.14*start,.28+.4*t);
      });
    }
    function bloom(){
      fill('#191358');
      const image=images[2];
      ctx.save();
      ctx.beginPath();
      for(let j=0;j<=140;j++){
        const a=j/140*2*PI,r=Math.hypot(w,h)*(.1+.54*glide(t*2.65))*(1+.13*cos(7*a+5*t));
        ctx.lineTo(w*.5+r*cos(a),h*.5+r*sin(a));
      }
      ctx.closePath();ctx.clip();
      photo(image,0,0,w,h,1.36-.32*t,.46+.14*t);
      const fade=ctx.createLinearGradient(0,0,0,h);
      fade.addColorStop(0,'#06051c80');fade.addColorStop(.5,'#06051c08');fade.addColorStop(1,'#06051cb5');
      fill(fade);ctx.restore();
      const open=glide(t*3);
      if(tall){
        type('After',w*.33,h*(.255-.1*open),w*.58,h*.126,cream,'serif');
        type('bloom',w*.57,h*(.7+.1*open),w*.74,h*.143,cream,'serif');
      }else{
        type('Afterbloom',w*.49,h*(.676-.36*(1-open)),w*.82,h*.26,cream,'serif');
      }
    }
    function melt(){
      const pink='#ffaccb',red='#a0003d';
      fill(pink);
      const easeIn=glide(t*3.7);
      const x=w*(tall ? .5 : .665),width=tall?w*.9:min(w*.50,h*.9);
      const caps=height=>height*(.91+.09*sin(t*2*PI));
      for(let j=0;j<4;j++){
        const u=j/3;
        const center=w*((tall ? .5 : .202)+(tall ? .046 : .018)*sin(5*t+u*2.6));
        type('MELT',center,h*(.204+.194*j),w*(tall ? .84 : .34),caps(h*.184),red,j%2?'outline':'solid');
      }
      local(x,h*(.52+(1-easeIn)*.86),.18-.22*t,()=>{
        photo(images[3],-width/2,-width*.375,width,width*.75,1.03+.08*sin(t*PI));
      });
    }
    function finish(){
      gradient(1);
      const bounce=glide(t*3);
      const span=tall ? .148 : .21;
      local(w/2,h/2,0,()=>{
        if(!tall)ctx.scale(min(w/h*.72,1.5),.46);
        drawPrint(ctx,1,0,0,min(side,h*(tall ? .41 : .88))*(1+.06*sin(t*3)),t*6,0,0,t*.4);
      });
      type('MAKE IT',w*(.5-.55*(1-bounce)),h*.187,w*.89,span*h,ink);
      type('YOURS',w*(.5+.55*(1-bounce)),h*.806,w*.89,span*h,ink);
    }
    ctx.save();
    [cover,phase,offgrid,bloom,melt,finish][shot]();
    const wipe=ease((t-.88)/.12);
    if(wipe && shot!==5){
      const next=['#fa461b',acid,'#191358','#ffaccb','#cbff48'][shot];
      ctx.save();ctx.translate(0,h*(1.32-1.66*wipe));ctx.rotate(-.18*min(1,h/w));
      fill(next,-w,0,3*w,h*1.8);
      ctx.restore();
    }
    if(texture){
      ctx.globalAlpha=.085;
      fill(texture);
    }
    ctx.restore();
  }
  return {draw,cuts,labels,sceneAt};
})();
