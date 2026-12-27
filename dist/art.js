// Screen-wide ink fields for the cover, studio reel and wallpaper press.
const {inkField,drawPaper,inks}=(()=>{
  const {sin,cos}=Math;
  const inks=['#181319','#162e36','#302039'];
  const palettes=[
    ['#b49bdc','#e49db9','#fa9390','#ff986b','#ffbc87','#ffdaae','#ffebcd','#fff0db'],
    ['#8ea1ce','#80b6d5','#82d4c8','#ade0bd','#ceecb0','#e6edbe','#f8f1ca','#fff5de'],
    ['#ef8894','#f1a3ac','#e8aecd','#c7a6e4','#cdbced','#e4d3eb','#f6e1e5','#fff2ed']
  ];
  // Build the palette once. Only the soft color field needs to be rasterized.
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
  function inkField(ctx,w,h,t=0,palette=0,angle=0){
    let raster=cache.get(ctx);
    if(!raster || raster.width!==w || raster.height!==h){
      raster=ctx.createImageData(w,h);
      cache.set(ctx,raster);
    }
    const pixels=new Uint32Array(raster.data.buffer), colors=ramps[palette];
    const c=cos(angle),s=sin(angle);
    let index=0;
    for(let i=0;i<h;i++){
      const v=i/h-.5;
      for(let j=0;j<w;j++){
        const u=j/w-.5;
        const x=c*u+s*v,y=c*v-s*u;
        const bend=y-.61*x+.102*sin(x*6.2-.5+t*.45)+.046*cos(y*7.5+x*4.7+t*.25);
        const width=.315+.065*cos(x*5-y*4+t*.6);
        const light=.12+.88*Math.exp(-bend*bend/(width*width));
        const tint=.094*sin(7*y+3*x-.3+t*.46)+.055*cos(y*5-7*x+t*.32);
        pixels[index++]=colors[Math.max(0,Math.min(1023,((light+tint)*1024)|0))];
      }
    }
    ctx.putImageData(raster,0,0);
  }

  // Offset the columns and rows on independent waves, like a flag caught in wind.
  function drawChecks(ctx,w,h,t,ink){
    const cols=8,rows=6;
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
    for(let i=-5;i<17;i++){
      const x=i/12;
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
  const sheet=document.createElement('canvas');
  const paper=sheet.getContext('2d');
  function drawPaper(ctx,w,h,t,pattern=0,color=0,angle=0){
    const scale=Math.min(1,270/Math.max(w,h));
    const width=Math.round(scale*w),height=Math.round(scale*h);
    if(sheet.width!==width || sheet.height!==height){
      sheet.width=width;
      sheet.height=height;
    }
    inkField(paper,width,height,t,color,angle);
    ctx.drawImage(sheet,0,0,w,h);
    ctx.save();
    ctx.translate(w/2,h/2);
    ctx.rotate(angle);
    if(pattern){
      const d=Math.hypot(w,h);
      ctx.translate(-d/2,-d/2);
      if(pattern===1)drawChecks(ctx,d,d,t,inks[color]);
      else drawStripes(ctx,d,d,t,inks[color]);
    }
    ctx.restore();
  }
  return {inkField,drawPaper,inks};
})();
