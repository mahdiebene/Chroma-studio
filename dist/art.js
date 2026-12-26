// Flat ink separations shared by the moving cover, reel and print studio.
const {drawPrint, inks} = (()=>{
  const {PI,sin,cos}=Math, tau=2*PI;
  const inks=['#100c14','#0c125e','#30092a'];
  const colors=[
    ['#4010ff','#9900ff','#fa25c5','#ff3410','#ff9b00','#ffe232'],
    ['#1435ff','#007eff','#00edec','#82fe4a','#ecff26','#fff7ca'],
    ['#6101ec','#c42bff','#ff78db','#fff0dd','#ff4817','#ff0051']
  ];

  function wash(ctx,palette,x1,y1,x2,y2){
    const g=ctx.createLinearGradient(x1,y1,x2,y2);
    const stops=colors[palette];
    stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color));
    return g;
  }

  // Interleave three turns of a single continuous path. Varying the spacing
  // of the stripes sends a traveling wave along the folds without a texture map.
  const divisions=120;
  const path=Array.from({length:divisions*3},(_,j)=>{
    const a=tau*j/(divisions*3);
    const u=sin(a)+2*sin(2*a), v=cos(a)-2*cos(2*a);
    const dx=cos(a)+4*cos(2*a), dy=-sin(a)+4*sin(2*a);
    const len=Math.hypot(dx,dy);
    return {a,u,v,nx:dy/len,ny:-dx/len,x:0,y:0,w:0,p:0};
  });
  function echo(ctx,t,x,y,pal){
    ctx.rotate(-.42+t*.115+x*.36);
    for(const point of path){
      const {a,u,v}=point;
      const s=112+4*sin(a*2-t*.73)+x*5;
      point.x=u*s+9*cos(a*3+t*.63);
      point.y=v*(s+y*8);
      point.w=85+9*cos(a*3-t*.87)+6*sin(a*2+t*.65);
      point.p=.32*sin(3*a+t*1.3)+.18*sin(a*2-t*.9);
    }
    const color=wash(ctx,pal,-241,269,182,-288);
    function band(start,stop,outer,inner){
      for(let j=start;j<=stop;j++){
        const {x,y,w,p,nx,ny}=path[j%path.length];
        const d=w*(outer+p*(1-outer*outer));
        if(j===start)ctx.moveTo(x+nx*d,y+ny*d);
        else ctx.lineTo(x+nx*d,y+ny*d);
      }
      for(let j=stop;j>=start;j--){
        const {x,y,w,p,nx,ny}=path[j%path.length];
        const d=w*(inner+p*(1-inner*inner));
        ctx.lineTo(x+nx*d,y+ny*d);
      }
      ctx.closePath();
    }
    // Print the full silhouette first. Cut the two overpasses out of
    // each run of stripes so no pair of antialiased edges meet at a seam.
    ctx.beginPath();
    band(0,path.length,1,-1);
    ctx.fillStyle=color;
    ctx.fill();
    ctx.fillStyle=inks[pal];
    for(let i=0;i<6;i++){
      // Split each turn at the outside bend. The extra sample at the
      // joint keeps the ink continuous at fractional canvas scales.
      const start=15+Math.floor(i/2)*divisions;
      const second=i%2;
      const cross=start+(second?330:210);
      const from=start+(second?56:0), to=start+(second?divisions:57);
      ctx.save();
      ctx.beginPath();
      ctx.rect(-500,-500,1000,1000);
      band(cross-21,cross+22,1,-1);
      ctx.clip('evenodd');
      ctx.beginPath();
      for(let k=0;k<12;k++){
        const a=k/12;
        band(from,to,1-a*2,1-(a+(.24+.51*a)/12)*2);
      }
      ctx.fill();
      ctx.restore();
    }
  }

  // A fan of swept wedges. Each face catches a second, offset pass of ink.
  function drift(ctx,t,x,y,pal){
    ctx.rotate(t*.19-.1);
    ctx.scale(.93,.93);
    const color=wash(ctx,pal,-285,-180,211,310);
    function blade(f){
      const p=1+f*.25;
      ctx.beginPath();
      ctx.moveTo(62,-9);
      ctx.bezierCurveTo(125,-188,315*p,-245,402,-8);
      ctx.bezierCurveTo(256*p,-69,137,6,62,9);
      ctx.closePath();
    }
    for(let pass=0;pass<2;pass++){
      ctx.fillStyle=pass?inks[pal]:color;
      for(let j=0;j<22;j++){
        const a=j*tau/22,bend=sin(t*.68+3*a);
        ctx.save();
        ctx.rotate(a+.11*bend+x*.4);
        const scale=1+.12*cos(a*3-t*.98)+.06*sin(a*2+t);
        ctx.scale(scale,scale*(.71+.29*bend+y*.24));
        if(pass){ctx.scale(.997,.46);ctx.rotate(.065);}
        blade(bend);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // Pulse uses broad, scalloped rings, each with its own phase.
  const petals=Array.from({length:280},(_,k)=>{
    const a=tau*k/280;
    return {u:cos(a),v:sin(a),c:cos(7*a),s:sin(7*a),h:cos(3*a),k:sin(3*a)};
  });
  function pulse(ctx,t,x,y,pal){
    const color=wash(ctx,pal,-200,334,144,-357);
    ctx.rotate(.12*t);
    ctx.scale(.93,.93);
    const ct=cos(t),st=sin(t);
    for(let j=0;j<24;j++){
      const f=j/24,r=372-355*f;
      ctx.fillStyle=j%2?inks[pal]:color;
      ctx.beginPath();
      const wave=sin(f*6+t),phase=cos(f*6+t);
      const dx=f*(30*ct+x*50),dy=f*(26*st+y*52);
      for(const {u,v,c,s,h,k} of petals){
        const radius=r*(1+.17*(s*phase+c*wave)+.068*(h*ct+k*st));
        ctx.lineTo(radius*u+dx,radius*v+dy);
      }
      ctx.closePath();
      ctx.fill();
    }
  }

  const patterns=[echo,drift,pulse];
  function drawPrint(ctx,mode,cx,cy,size,time=0,lean=0,lift=0,rotation=0,pal=mode){
    ctx.save();
    ctx.translate(cx,cy);
    ctx.scale(size/1000,size/1000);
    ctx.rotate(rotation+lean*.15+.09*sin(time*.69));
    patterns[mode](ctx,time,lean,lift,pal);
    ctx.restore();
  }
  return {drawPrint,inks};
})();
