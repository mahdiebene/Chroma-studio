// Screen-wide ink fields for the cover, studio reel and wallpaper press.
const {inkField,drawChecks,drawStripes,drawPaper,inks}=(()=>{
  const {sin,cos,PI}=Math;
  const inks=['#100c14','#130c7a','#29082d'];
  const palettes=[
    ['#925bff','#db43f8','#ff44b5','#ff2a71','#ff4215','#ff790a','#ffb222','#fff453','#ffe474','#fff0ac'],
    ['#151560','#372dff','#376efe','#38ceff','#a2fff9','#6affa6','#98fb38','#c4ff21','#f4ff73','#f8ffcf'],
    ['#260329','#5e035e','#821cdf','#b87cfd','#ffe2fc','#ff9ad6','#ff46a5','#ff472b','#ffc7ac','#fff3e7']
  ];
  // Interpolate pigments once. Rasterize only the soft underprint at low
  // resolution. The grain, typography and hard cutouts stay at screen resolution.
  const ramps=palettes.map(palette=>{
    const colors=palette.map(hex=>parseInt(hex.slice(1),16));
    const row=new Uint8ClampedArray(1024*4);
    for(let i=0;i<1024;i++){
      const x=i/1024*(colors.length-1),a=Math.floor(x),t=x-a;
      for(let channel=0;channel<3;channel++){
        const shift=16-8*channel;
        row[4*i+channel]=((colors[a]>>shift)&255)*(1-t)+((colors[a+1]>>shift)&255)*t;
      }
      row[4*i+3]=255;
    }
    return new Uint32Array(row.buffer);
  });
  const cache=new WeakMap();
  function inkField(ctx,w,h,t=0,palette=0,pan=0,lift=0){
    let raster=cache.get(ctx);
    if(!raster || raster.width!==w || raster.height!==h){
      raster=ctx.createImageData(w,h);
      cache.set(ctx,raster);
    }
    const pixels=new Uint32Array(raster.data.buffer), colors=ramps[palette];
    const wide=w/h>1.1;
    let index=0;
    for(let i=0;i<h;i++){
      const y=i/h-.5+.06*lift;
      const a=sin(y*6+t*.74),b=sin(y*13-t*.57);
      for(let j=0;j<w;j++){
        const x=j/w-.5+.06*pan;
        const u=x+.104*a+.029*b+.063*cos(7*x-6*y+t*.74);
        const v=y+.14*sin(7*x+3*y-t*.69)+.074*sin(14*u+5*y+t*.65);
        const curl=.083*sin(14*u-7*v+t*.7)+.045*sin(21*v+13*x-t*.4);
        const d=wide ? .84*u*u+1.7*v*v+.82*u*v : 1.8*v*v+.76*u*u+1.17*u*v;
        const value=.872-1.53*d+curl+.09*cos(10*x+4*y+t*.78)+.026*sin(27*u+17*v-t);
        pixels[index++]=colors[Math.max(0,Math.min(1023,(value*1024)|0))];
      }
    }
    ctx.putImageData(raster,0,0);
  }

  // Offset the columns and rows on independent waves, like a flag caught in wind.
  function drawChecks(ctx,w,h,t,ink){
    const cols=12,rows=8;
    function point(col,row){
      const x=col/cols,y=row/rows;
      ctx.lineTo(w*(x+.042*sin(8*y+t)+.026*sin(8*x+t*.7)),
        h*(y+.125*sin(x*7-t*.7+y*1.65)+.049*cos(10*x-3*y+t)));
    }
    ctx.beginPath();
    for(let r=-2;r<rows+2;r++){
      for(let c=-2;c<cols+2;c++){
        if((c+r)%2)continue;
        const x=c/cols,y=r/rows;
        ctx.moveTo(w*(x+.042*sin(8*y+t)+.026*sin(8*x+t*.7)),
          h*(y+.125*sin(x*7-t*.7+y*1.65)+.049*cos(10*x-3*y+t)));
        for(let s=1;s<=5;s++)point(c+s/5,r);
        for(let s=1;s<=5;s++)point(c+1,r+s/5);
        for(let s=1;s<=5;s++)point(c+1-s/5,r+1);
        for(let s=1;s<=5;s++)point(c,r+1-s/5);
        ctx.closePath();
      }
    }
    ctx.fillStyle=ink;
    ctx.fill();
  }
  function drawStripes(ctx,w,h,t,ink){
    ctx.save();
    ctx.scale(w,h);
    ctx.fillStyle=ink;
    ctx.beginPath();
    for(let i=-9;i<33;i++){
      const x=i/24;
      const k=.18*sin(x*5+t);
      ctx.moveTo(x-.2,0);
      ctx.bezierCurveTo(x+.71,.22,x-.38+k,.78,x+.19,1);
      ctx.lineTo(x+.215,1);
      ctx.bezierCurveTo(x-.361+k,.78,x+.74,.22,x-.184,0);
      ctx.closePath();
    }
    ctx.fill();
    ctx.restore();
  }
  // Use the same cutouts as the live poster for the reel and the print studio.
  const glow=new Path2D(document.querySelector('.flare path').getAttribute('d'));
  const sweep=new Path2D(document.querySelector('.rush path').getAttribute('d'));
  const chalk=new Path2D(document.querySelector('.chalk path').getAttribute('d'));
  const sheet=document.createElement('canvas');
  const paper=sheet.getContext('2d');
  function drawPaper(ctx,w,h,t,pattern=0,color=0,angle=0){
    const scale=Math.min(1,270/Math.max(w,h));
    const width=Math.round(scale*w),height=Math.round(scale*h);
    if(sheet.width!==width || sheet.height!==height){
      sheet.width=width;
      sheet.height=height;
    }
    inkField(paper,width,height,t,color);
    ctx.drawImage(sheet,0,0,w,h);
    ctx.save();
    ctx.translate(w/2,h/2);
    ctx.rotate(angle);
    if(pattern){
      const d=Math.hypot(w,h);
      ctx.translate(-d/2,-d/2);
      if(pattern===1)drawChecks(ctx,d,d,t,inks[color]);
      else drawStripes(ctx,d,d,t,inks[color]);
    }else{
      const size=Math.min(w*.83,h*.57);
      ctx.save();
      ctx.translate(w*.25,-h*.34);
      ctx.scale(size/440,size/440);
      ctx.rotate(.2*sin(t));
      ctx.translate(-170,-240);
      const g=ctx.createRadialGradient(206,241,0,206,241,220);
      g.addColorStop(0,'#eaff29');
      g.addColorStop(.38,'#28f7ea');
      g.addColorStop(.92,'#3412ff');
      ctx.fillStyle=g;
      ctx.fill(glow);
      ctx.restore();
      ctx.save();
      ctx.translate(-w*.49,h*.3);
      ctx.scale(size/460,size/460);
      ctx.rotate(-.12+.17*sin(t+.8));
      ctx.translate(-180,-235);
      ctx.strokeStyle='#2c09fd';
      ctx.lineWidth=15;
      ctx.lineJoin='round';
      ctx.stroke(sweep);
      ctx.restore();
      ctx.translate(w*(w<h ? .05 : .25),h*.18);
      ctx.scale(size/675,size/675);
      ctx.strokeStyle='#fff8df';
      ctx.lineWidth=6;
      ctx.stroke(chalk);
    }
    ctx.restore();
  }
  return {inkField,drawChecks,drawStripes,drawPaper,inks};
})();
