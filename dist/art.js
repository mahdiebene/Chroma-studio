// A tube swept along a 3D curve. Each ring is perpendicular to the local tangent.
function sculptureMesh(rings = 960, sides = 42) {
  const { sin, cos, PI, sqrt, max, min } = Math;
  const tau = PI*2, stride=6;
  const vertices = new Float32Array(rings*sides*stride);
  const indices = new Uint16Array(rings*sides*6);
  const path = new Float32Array(rings*3);
  const C = [], S = [];
  for(let j=0; j<sides; j++) {
    C.push(cos(j*tau/sides));
    S.push(sin(j*tau/sides));
  }
  for(let i=0,p=0;i<rings;i++) for(let j=0;j<sides;j++) {
    const a=i*sides+j, b=i*sides+(j+1)%sides;
    const c=(a+sides)%(rings*sides), d=(b+sides)%(rings*sides);
    indices.set([a,b,c,c,b,d],p);
    p+=6;
  }

  function update(shape, t, twist=0, tilt=0, hue=shape, from=shape, blend=1) {
    const mix=values=>values[from]+(values[shape]-values[from])*blend;
    const thickness=mix([.146,.20,.18]), fluting=mix([.013,.049,.001]);
    const stripe=mix([0,0,.43]), ribs=[120,80,96];
    const rot=mix([-.33,.16,-.55])+t*.39+.13*sin(t*1.33)+twist*.52;
    const rx=.22*sin(t*.94)+tilt, ry=.3*sin(t*.86)+twist*.48;
    const ca=cos(rot),sa=sin(rot),cb=cos(ry),sb=sin(ry),cc=cos(rx),sc=sin(rx);
    for(let i=0;i<rings;i++) {
      const u=i*tau/rings;
      let x=0,y=0,z=0;
      for (let pass=0;pass<(blend===1?1:2);pass++) {
        const mode=pass ? from : shape, weight=pass ? 1-blend : blend;
        if(mode===0) {
          x+=weight*(.27*sin(u)+.51*sin(2*u));
          y+=weight*(.27*cos(u)-.51*cos(2*u));
          z+=weight*(.32*sin(3*u));
        } else if(mode===1) {
          const r=.61+.13*cos(3*u+t);
          x+=weight*(r*cos(u));
          y+=weight*(r*sin(u)*.91);
          z+=weight*(.42*sin(2*u+t*.5));
        } else {
          x+=weight*(.72*sin(u));
          y+=weight*(.43*sin(2*u));
          z+=weight*(.38*cos(u));
        }
      }
      const a=x*cb+z*sb,b=z*cb-x*sb,c=y*cc-b*sc;
      path[i*3]=a*ca-c*sa;
      path[i*3+1]=a*sa+c*ca;
      path[i*3+2]=b*cc+y*sc;
    }
    let q=0;
    for(let i=0;i<rings;i++) {
      const u=i*tau/rings, prev=((i+rings-1)%rings)*3, next=((i+1)%rings)*3;
      let dx=path[next]-path[prev],dy=path[next+1]-path[prev+1],dz=path[next+2]-path[prev+2];
      const len=max(.00001,sqrt(dx*dx+dy*dy+dz*dz));
      dx/=len;dy/=len;dz/=len;
      const s=1/max(.0001,sqrt(dx*dx+dy*dy)), ax=-dy*s,ay=dx*s;
      const bx=-dz*ay,by=dz*ax,bz=dx*ay-dy*ax;
      const px=path[i*3],py=path[i*3+1],pz=path[i*3+2];
      const rib=u*ribs[shape]-t*2.7, old=u*ribs[from]-t*2.7;
      const crest=cos(rib)*blend+cos(old)*(1-blend);
      const radius=thickness*(1+.13*sin(3*u+t*1.8)+.1*twist*cos(5*u))+.019*crest;
      const slope=.019*(sin(rib)*ribs[shape]*blend+sin(old)*ribs[from]*(1-blend))*2*tau/(rings*len);
      const pink=.5+.5*sin(3*u+t*1.2);
      const shade=.72+.28*crest;
      const normalizer=1/sqrt(1+slope*slope);
      for(let j=0;j<sides;j++){
        const x=ax*C[j]+bx*S[j],y=ay*C[j]+by*S[j],z=bz*S[j];
        const fin=fluting*cos(5*j*tau/sides+7*u+t);
        const R=radius+fin;
        const X=px+x*R,Y=py+y*R,Z=pz+z*R;
        vertices[q++]=X;
        vertices[q++]=Y;
        vertices[q++]=Z;
        const nx=(x+dx*slope)*normalizer,ny=(y+dy*slope)*normalizer,nz=(z+dz*slope)*normalizer;
        const light=max(0,-.38*nx+.71*ny+.59*nz);
        const edge=(1-max(nz,0))**3;
        const spec=max(0,-.28*nx+.41*ny+.868*nz);
        const sq=spec*spec, fourth=sq*sq, shine=fourth*fourth*fourth*sq;
        const bounce=max(0,.54*nx-.76*ny+.36*nz)**4;
        let ao=min(1,.81+.82*Z)*shade;
        if(stripe) ao*=1-stripe+stripe*cos(4*j*tau/sides+8*u+t*2);
        const v=light*.83+.26*edge+.17;

        let r=0,g=0,b=0;
        for(let pass=0;pass<(blend===1?1:2);pass++){
          const color=pass?from:hue, w=pass?1-blend:blend;
          if(color===0) {
            r+=w*(8+40*v+226*shine+206*bounce+pink*172*v);
            g+=w*(5+12*v+237*shine+65*bounce+pink*59*v);
            b+=w*(84+354*v+85*shine+186*bounce);
          }else if(color===1) {
            r+=w*(86+380*v+156*bounce);
            g+=w*(2+8*v+128*shine+65*bounce+pink*56*v);
            b+=w*(2+4*v+68*shine+140*bounce);
          }else{
            r+=w*(3+13*v+228*shine+156*bounce);
            g+=w*(14+204*v+125*shine+62*bounce);
            b+=w*(65+180*v+183*shine+pink*167*v);
          }
        }
        vertices[q++]=min(1,r*ao/255);
        vertices[q++]=min(1,g*ao/255);
        vertices[q++]=min(1,b*ao/255);
      }
    }
  }
  return {vertices, indices, update};
}

// The hero and wallpaper share geometry but render at independent resolutions.
function makeRenderer(canvas, mesh) {
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
  if (!gl) return rasterRenderer(canvas,mesh);
  function shader(kind,source) {
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  function init(){
    const program=gl.createProgram();
    gl.attachShader(program,shader(gl.VERTEX_SHADER,
      'attribute vec3 position, color; varying mediump vec3 tint; void main(){gl_Position=vec4(position.xy*.935,-position.z*.8,1.);tint=color;}'));
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,
      'precision mediump float; varying mediump vec3 tint; void main(){gl_FragColor=vec4(tint,1.);}'));
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    for(const [i,name] of ['position','color'].entries()){
      const at=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at,3,gl.FLOAT,false,24,i*12);
    }
  }
  init();
  canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
  canvas.addEventListener('webglcontextrestored',()=>{init();canvas.dispatchEvent(new Event('repaint'));});
  return {
    interval:1000/36,
    paint(){
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.DYNAMIC_DRAW);
      gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_SHORT,0);
    }
  };
}

// Depth-buffered Canvas fallback for browsers with GPU rendering disabled.
function rasterRenderer(canvas,mesh){
  const ctx=canvas.getContext('2d'),size=canvas.width;
  const img=ctx.createImageData(size,size), pixels=img.data, depth=new Float32Array(size*size);
  const {vertices:v,indices}=mesh;
  const {max,min,ceil}=Math;
  const pos=x=>(1+.935*x)*size/2;
  return {interval:100,paint() {
    depth.fill(-2);
    pixels.fill(0);
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i]*6,b=indices[i+1]*6,c=indices[i+2]*6;
      const ax=pos(v[a]),ay=pos(-v[a+1]),bx=pos(v[b]),by=pos(-v[b+1]),cx=pos(v[c]),cy=pos(-v[c+1]);
      const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
      if(!den)continue;
      const bottom=min(size-1,max(ay,by,cy)),right=min(size-1,max(ax,bx,cx));
      const left=max(0,ceil(min(ax,bx,cx)));
      for(let y=max(0,ceil(min(ay,by,cy)));y<=bottom;y++) for(let x=left;x<=right;x++){
        const l=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/den;
        const m=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/den,n=1-l-m;
        if(l<0||m<0||n<0)continue;
        const z=l*v[a+2]+m*v[b+2]+n*v[c+2],p=y*size+x;
        if(depth[p]>z)continue;
        depth[p]=z;
        for(let k=0;k<3;k++) pixels[4*p+k]=255*(l*v[a+3+k]+m*v[b+3+k]+n*v[c+3+k]);
        pixels[4*p+3]=255;
      }
    }
    ctx.putImageData(img,0,0);
  }};
}
