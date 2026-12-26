// Sample angles once. Midpoint splines keep the ink smooth at all canvas sizes.
const {drawPrint} = (() => {
  const {sin, cos, PI, sqrt} = Math;
  const tau=2*PI;
  function samples(count){
    return Array.from({length:count},(_,i)=>{
      const a=i*tau/count;
      return {a,c:cos(a),s:sin(a)};
    });
  }
  const ring=samples(56), fan=samples(48);
  const px=new Float32Array(ring.length), py=new Float32Array(ring.length);

  function loop(ctx,count){
    ctx.beginPath();
    let last=count-1;
    ctx.moveTo((px[0]+px[last])/2,(py[0]+py[last])/2);
    for(let i=0;i<count;i++){
      const j=i===last?0:i+1;
      ctx.quadraticCurveTo(px[i],py[i],(px[i]+px[j])/2,(py[i]+py[j])/2);
    }
    ctx.closePath();
  }

  // Echo. A moving focus travels through a stack of nested contours.
  function echo(ctx,t,x,y){
    ctx.lineWidth=4.65;
    for(let i=0;i<=20;i++){
      const v=i/20, radius=182-155*v;
      const dx=(18+y*8)*sin(v*5+t*.76)+x*29*v;
      const dy=12*sin(v*4-t*.56)+y*25*v;
      const angle=v*4.8+t*.66;
      for(let j=0;j<ring.length;j++){
        const {a,c,s}=ring[j];
        const r=radius*(1+.137*cos(3*a+angle)+.04*sin(2*a-t*.53));
        px[j]=dx+r*c;
        py[j]=dy+r*s*.89;
      }
      loop(ctx,ring.length);
      ctx.stroke();
    }
  }

  // Drift. Each blade has two tapered ends and a shared bend.
  function drift(ctx,t,x,y){
    const curl=.68+.16*sin(t*.71)+x*.23;
    for(let i=0;i<25;i++){
      const a=i*tau/25+t*.12;
      for(let j=0;j<fan.length;j++){
        const {c,s}=fan[j];
        const theta=a+c*curl+s*.091;
        const r=119+c*71+20*sin(theta*3+c+t*.48);
        px[j]=r*cos(theta);
        py[j]=r*sin(theta)*.86+(25+y*19)*c;
      }
      loop(ctx,fan.length);
      ctx.fill();
    }
  }

  // Pulse. Paired cubic curves make a screen-printed wave.
  function pulse(ctx,t,x,y){
    for(let i=0;i<23;i++){
      const m=i/11-1, b=154*m-6, a=32*sin(3*m+t*.86)+x*m*26;
      const r=164*sqrt(1-m*m*.76);
      const h=(135+32*cos(t*.77)+y*42)*(1-m*m);
      ctx.beginPath();
      ctx.moveTo(a-r,b);
      ctx.bezierCurveTo(a-r*.18,b-h,a+r*.18,b+h,a+r,b);
      ctx.bezierCurveTo(a+r*.18,b+h+12,a-r*.18,b-h+12,a-r,b);
      ctx.fill();
    }
  }

  const patterns=[echo,drift,pulse];
  function drawPrint(ctx,mode,cx,cy,size,time=0,lean=0,lift=0,rotation=0,ink='#100d11'){
    ctx.save();
    ctx.translate(cx,cy);
    ctx.scale(size/476,size/476);
    ctx.rotate(rotation-.41+lean*.24+.13*sin(time*.61));
    ctx.strokeStyle=ctx.fillStyle=ink;
    patterns[mode](ctx,time,lean,lift);
    ctx.restore();
  }
  return {drawPrint};
})();
