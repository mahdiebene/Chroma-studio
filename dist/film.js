// A 24-second print sequence. Each shot can be rendered at any time, in either orientation.
const film = (() => {
  const cuts=[0,3,7.5,12,16.5,21,24];
  const labels=['Chroma Studio','Phase','Offgrid','Afterbloom','Melt','Playground'];
  const ink='#100d11', cream='#fff7eb';
  const backgrounds=[null,'#ffb793','#e2e7cf','#191740','#ffc4cc',null];
  const {min,max}=Math;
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

  function draw(ctx,w,h,sec,images,texture){
    const shot=min(5,sceneAt(sec));
    const t=(sec-cuts[shot])/(cuts[shot+1]-cuts[shot]);
    const tall=w/h<1;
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
      ctx.fillStyle=color;
      ctx.fillText(str,-widthAtSize/2,italic?52:69);
      ctx.restore();
    }

    function cover(){
      const span=min(w*(tall ? .84 : .68),1.14*h);
      const cap=span*(tall ? .23 : .2);
      logo.forEach(({letters,width},line)=>{
        const length=span*width/logo[0].width;
        local((w-length)/2,h*.5+(line ? .018 : -1.018)*cap,0,()=>{
          ctx.transform(1,0,-.09,1,.045*cap,0);
          ctx.scale(length/width,cap/166);
          ctx.fillStyle=ink;
          letters.forEach(({outline,offset},index)=>{
            const lift=glide(2.7*t-.045*index-.12*line);
            local(offset,(1-lift)*50,0,()=>ctx.fill(outline,'evenodd'));
          });
        });
      });
    }

    function spread(i,title,color,angle,serif=false){
      const right=i===3;
      const settle=glide(t*2.7);
      const width=tall?min(w*.89,h*.64):min(w*.492,h*.78);
      const x=tall?w*.5:w*(right ? .307 : .693);
      const y=tall?h*.59:h*.5;
      const span=tall?min(.72*w,.42*h):.31*w;
      const cap=min(span*(i===1 ? .31 : .44),h*(tall ? .128 : .22));
      const textX=tall?w*.5:w*(right ? .772 : .228);
      const textY=tall?y-width*.405-cap*.92:h*.5;
      type(title,textX,textY+h*.035*(1-settle),span,cap,color,serif?'serif':'solid');
      local(x,y+h*.05*(1-settle),angle*(1.2-.56*t),()=>{
        photo(images[i],-width/2,-width*.375,width,width*.75,1.07-.07*t);
      });
    }
    function bloom(){
      photo(images[2],0,0,w,h,1.14-.12*t,.48+.06*t);
      const shadow=ctx.createLinearGradient(0,h*.4,0,h);
      shadow.addColorStop(0,'#09082c00');
      shadow.addColorStop(1,'#09082cbf');
      fill(shadow);
      const span=min(w*.82,h*1.53);
      type('Afterbloom',w*.49,h*(.73-.045*glide(t*2)),span,span*.19,cream,'serif');
    }
    function finish(){
      const span=min(w*.78,h*.92);
      const cap=span*.23;
      ['MAKE IT','YOURS'].forEach((word,i)=>{
        const y=h*.5+(i?1:-1)*cap*.58;
        type(word,w*.5,y+(1-glide(t*2.6-i*.1))*cap*.35,span*(i ? .87 : 1),cap,ink);
      });
    }

    // Fade through the next paper color. Keep only one composition visible.
    ctx.save();
    if(backgrounds[shot])fill(backgrounds[shot]);
    else drawPaper(ctx,w,h,t*1.7,0,shot===5?2:0);
    ctx.globalAlpha=ease(t/.19);
    switch(shot){
      case 0: cover();break;
      case 1: spread(0,'PHASE',ink,-.083);break;
      case 2: spread(1,'OFFGRID','#192450',.035);break;
      case 3: bloom();break;
      case 4: spread(3,'Melt','#701535',-.035,true);break;
      case 5: finish();break;
    }
    if(t>.825 && shot<5){
      ctx.globalAlpha=ease((t-.825)/.175);
      if(shot===4)drawPaper(ctx,w,h,0,0,2);
      else fill(backgrounds[shot+1]);
    }
    if(texture){
      ctx.globalAlpha=.052;
      fill(texture);
    }
    ctx.restore();
  }
  return {draw,cuts,labels,sceneAt};
})();
