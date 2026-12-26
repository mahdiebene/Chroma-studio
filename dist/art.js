// All drawings use a centered 512-unit square, shared by the hero and print canvas.
function drawForm(ctx, type, twist, phase = 0) {
  const {PI, cos, sin} = Math, tau = 2 * PI;
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = '#0b0b09';
  ctx.save();
  ctx.scale(.975, 1.115);
  ctx.rotate(-.72 + twist * .4 + phase * .056);
  const count = [38, 36, 28][type];
  for (let i = 0; i < count; i++) {
    const a = i * tau / count;
    ctx.beginPath();
    if (type === 0) {
      const r = 130 + 15 * sin(3*a + .3 + twist);
      ctx.ellipse(cos(a)*r*1.075, sin(a)*r*.72, 106 + 14*sin(2*a), 48 + 9*twist,
        a*1.5 + .165 + phase*.13 + twist*1.8, 0, tau);
      ctx.lineWidth = 5.05;
      ctx.stroke();
    } else if (type === 1) {
      for (let j = 0; j <= 160; j++) {
        const b = j * tau / 160, u = cos(b);
        const angle = a + (.8 + .38*twist + phase*.14)*u + sin(b)*2.05/count;
        const r = 132 + 74*u + 24*sin(angle*3 + u*1.5 + twist*2);
        ctx.lineTo(r*cos(angle), r*sin(angle)*.85 + u*32);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      const r = 122 + 13*cos(a*4 + twist*2);
      ctx.ellipse(cos(a)*r, sin(a)*r*.86, 97, 12 + 4*phase, a*2 + twist*2 + .4 + phase*.23, 0, tau);
      ctx.fill();
    }
  }
  ctx.restore();
  function sparkle(x,y,r) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(r,1.14*r);
    ctx.beginPath();
    ctx.moveTo(0,-1);
    ctx.bezierCurveTo(.095,-.28,.22,-.105,1,0);
    ctx.bezierCurveTo(.22,.105,.095,.28,0,1);
    ctx.bezierCurveTo(-.095,.28,-.22,.105,-1,0);
    ctx.bezierCurveTo(-.22,-.105,-.095,-.28,0,-1);
    ctx.fill();
    ctx.restore();
  }
  sparkle(-185, -163, 26 + phase*2);
  sparkle(188, 160, 20 - phase*2);
  sparkle(213, 131, 8);
  ctx.restore();
}
