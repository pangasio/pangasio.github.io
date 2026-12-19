// Movimento relativo delle scene e particelle luminose nell'acqua.
(() => {
  'use strict';
  const root = document.documentElement;
  const hero = document.querySelector('.hero');
  const deck = document.querySelector('.founders');
  const canvas = document.getElementById('pulviscolo');
  const source = hero.querySelector('.gills');
  let dark = Number(hero.style.getPropertyValue('--dark'));
  const {sin,cos,PI} = Math;
  const bubbles = [], waves = [];
  let nextBreath = .8, scrollDepth = 0;
  let rim;
  const schools = Array.from({length: 2},(_,i) =>
    Array.from({length:i ? 11 : 17},(_,j) => ({
      gap: Math.sqrt(j)*.037 + Math.random()*.022,
      rise: (Math.random()-.5)*Math.sqrt(j)*.031,
      length: .019 + Math.random()*.021,
      phase: Math.random()*6.28
    }))
  );
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const clamp = f => Math.max(0, Math.min(1, f));
  let w, h, dots, visible = true, stopped = root.classList.contains('paused');
  let dx = 0, dy = 0, px = 0, py = 0, frame = 0, previous = 0, elapsed = 0, scrollFrame = 0;
  function resize() {
    w = hero.offsetWidth;
    h = hero.offsetHeight;
    const dpr = Math.min(1.6, window.devicePixelRatio || 1);
    canvas.width = w*dpr;
    canvas.height = h*dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    dots = Array.from({length:Math.min(780,Math.round(115+w*h/2200))}, () => ({
      x:Math.random()*w, y:Math.random()*h, r:.28 + Math.pow(Math.random(),4)*1.45,
      p:Math.random()*6.28, speed:2.1 + Math.random()*6, a:.16+Math.random()*.54
    }));
    position();
    makeSprites();
    draw();
  }
  function position() {
    scrollFrame = 0;
    const ratio = stopped ? 0 : clamp(-hero.getBoundingClientRect().top / h);
    const curve = ratio * ratio;
    scrollDepth = h*ratio*.34;
    hero.style.setProperty('--shift1', -w*ratio*.46+'px');
    hero.style.setProperty('--shift2', w*ratio*.45+'px');
    hero.style.setProperty('--fishX', -w*curve*.77+'px');
    hero.style.setProperty('--pitch', (-11.5 + ratio*25)+'deg');
    hero.style.setProperty('--travel', h*ratio*.34+'px');
    hero.style.setProperty('--zoom', 1+ratio*.62);
    const open = stopped ? 1 : clamp((innerHeight-deck.getBoundingClientRect().top)/(innerHeight*.6));
    deck.style.setProperty('--fanLeft', (-10*open)+'deg');
    deck.style.setProperty('--fanRight', (10*open)+'deg');
  }
  // I riflessi si calcolano una sola volta per ogni dimensione della scena.
  function makeSprites(){
    function sprite(radius,colors) {
      const result = document.createElement('canvas');
      result.width=result.height=radius*2;
      const paint=result.getContext('2d');
      const gradient=paint.createRadialGradient(radius,radius,0,radius,radius,radius);
      for (const [stop,color] of colors) gradient.addColorStop(stop,color);
      paint.fillStyle=gradient;
      paint.fillRect(0,0,radius*2,radius*2);
      return result;
    }
    rim=sprite(32,[[0,'#bedbff00'],[.55,'#8bd3ff05'],[.78,'#b4e6ff2d'],[.86,'#c7efff85'],[.93,'#54caff1f'],[1,'#8bd3ff00']]);
    const g=rim.getContext('2d');
    g.strokeStyle='#e3faff';g.lineCap='round';g.lineWidth=3.3;
    g.beginPath();g.arc(32,32,24,3.55,4.35);g.stroke();
    g.beginPath();g.arc(32,32,26,.76,1.22);g.stroke();
  }
  // Piccoli banchi in lontananza. Il colpo di coda precede la spinta del corpo.
  function school(t){
    ctx.globalCompositeOperation='source-over';
    for (let k=0;k<schools.length;k++) {
      const dir = k ? -1 : 1;
      const distance = ((t/(k?49:41) + (k ? .28 : .34))%1)*1.54 - .27;
      for(const f of schools[k]){
        const wave = t*4.8 + f.phase;
        const x = w*((k?1:0) + dir*(distance-f.gap+.004*sin(wave)));
        const y = h*((k ? .38 : .69) + f.rise+.032*sin(3*distance+f.phase*.25)+.005*sin(wave*.65));
        const l = Math.min(42,Math.max(14,f.length*w)) * (k ? .8 : 1);
        if (x<-l || x>w+l) continue;
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(dir*(.05*sin(wave*.6)-.13));
        ctx.scale(l*dir,l);
        ctx.globalAlpha=(k ? .31 : .41)*(.8+.2*sin(t+f.phase));
        const tail=.105*sin(wave);
        ctx.fillStyle='#001333';
        ctx.beginPath();
        ctx.moveTo(.48,.015);
        ctx.quadraticCurveTo(.36,-.14,.095,-.115);
        ctx.lineTo(-.04,-.23);ctx.lineTo(-.05,-.101);
        ctx.quadraticCurveTo(-.26,-.033,-.44,tail-.04);
        ctx.lineTo(-.66,tail-.175);ctx.lineTo(-.57,tail);ctx.lineTo(-.66,tail+.17);ctx.lineTo(-.44,tail+.03);
        ctx.quadraticCurveTo(-.16,.082,.01,.12);
        ctx.quadraticCurveTo(.33,.16,.48,.015);ctx.fill();
        ctx.lineWidth=.016;
        ctx.strokeStyle='#b9e8ff';
        ctx.beginPath();ctx.moveTo(.42,-.036);ctx.quadraticCurveTo(.31,-.123,.06,-.105);ctx.stroke();
        ctx.restore();
      }
    }
  }
  function refract(t){
    ctx.globalCompositeOperation='lighter';
    ctx.save();
    const cx=w*(.6+.055*sin(t*.27));
    const spread = Math.max(130,.39*w);
    const gradient = ctx.createLinearGradient(cx-spread,0,cx+spread,0);
    gradient.addColorStop(0,'#55bfff00');gradient.addColorStop(.5,'#c9fcffdb');gradient.addColorStop(1,'#55bfff00');
    ctx.strokeStyle=gradient;
    // Le increspature si allargano e perdono contrasto con la profondità.
    for(let i=0;i<19;i++){
      const level=i/19;
      ctx.globalAlpha=(1-level)*(.14-.055*dark);
      ctx.lineWidth=.55 + 1.15*(.5+.5*cos(t+i));
      ctx.beginPath();
      for(let x=0;x<w+10;x+=8){
        const y=h*level*.127+(4+4*level)*sin(x*.018+t*.52+i*.48)+3*cos(x*.053-t*.65+level*10)+1.4*sin(x*.085+t+i);
        ctx.lineTo(x,y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  function breathe(t) {
    if(t>=nextBreath && scrollDepth<h*.15){
      const o=source.getBoundingClientRect(), b=canvas.getBoundingClientRect();
      for(let i=0;i<5;i++){
        bubbles.push({x:o.x-b.x,y:o.y-b.y,born:t+i*.13,r:1.55+Math.random()*4.6,phase:Math.random()*2*PI,speed:45+Math.random()*46});
      }
      nextBreath=t+4.3+Math.random()*3;
    }
    ctx.globalCompositeOperation='screen';
    for(let i=bubbles.length-1;i>=0;i--){
      const p=bubbles[i], age=t-p.born;
      if(age<0)continue;
      const x=p.x+12*(sin(p.phase+age*2)-sin(p.phase))-age*10;
      const y=p.y-age*p.speed;
      if(y<-12 || age>4){ bubbles.splice(i,1);continue; }
      const r=p.r*(.7+age*.16);
      ctx.globalAlpha=.72*clamp(age*5)*clamp((4-age)*.7);
      ctx.drawImage(rim,x-r,y-r,2*r,2*r);
    }
  }
  function surface(t) {
    ctx.globalCompositeOperation='lighter';
    ctx.strokeStyle='#bcefff';
    for(let i=waves.length-1;i>=0;i--){
      const p=waves[i], age=(t-p.born)/1.5;
      if(age>=1){waves.splice(i,1);continue}
      const radius = 6+Math.min(190,w*.33)*(1-(1-age)**2);
      for(let j=0;j<3;j++){
        ctx.globalAlpha=.43*(1-age)**2/(1+j*.6);
        ctx.lineWidth=1.5-j*.35;
        ctx.beginPath();ctx.ellipse(p.x,p.y,radius*(1-.12*j),radius*(.73-.09*j),-.16,0,PI*2);ctx.stroke();
      }
    }
  }
  function draw(){
    const t = elapsed * .001;

    ctx.clearRect(0,0,w,h);
    school(t);
    refract(t);
    ctx.fillStyle = '#d5faff';
    ctx.globalCompositeOperation = 'lighter';
    for (const pt of dots) {
      const x = pt.x+Math.sin(pt.p+t*.34)*16;
      const y = h-((pt.y+t*pt.speed*(.64+pt.r*.5))%h);
      ctx.globalAlpha=clamp((.69+.28*Math.sin(pt.p+t*.84))*pt.a*(.87+dark*.87));
      ctx.beginPath();
      ctx.arc(x,y,pt.r,0,Math.PI*2);
      ctx.fill();
      if(pt.r>1.3){
        ctx.globalAlpha*=.14;
        ctx.beginPath();
        ctx.arc(x,y,pt.r*2.7,0,Math.PI*2);
        ctx.fill();
      }
    }
    if(!stopped){breathe(t);surface(t)}
    ctx.globalAlpha=1;
  }
  function animate(now){
    if (!previous) previous = now;
    const step = now-previous;
    if (step>=32) {
      previous=now;
      elapsed+=Math.min(step,60);
      px+=(dx-px)*.084;
      py+=(dy-py)*.084;
      if (Math.abs(dx-px)>.01 || Math.abs(dy-py)>.01) {
        hero.style.setProperty('--dx',px.toFixed(2)+'px');
        hero.style.setProperty('--dy',py.toFixed(2)+'px');
      }
      draw();
    }
    frame = requestAnimationFrame(animate);
  }
  function toggle() {
    cancelAnimationFrame(frame);
    previous=0;
    stopped=root.classList.contains('paused');
    if(visible && !stopped && !document.hidden && !document.querySelector('dialog[open]')) frame=requestAnimationFrame(animate);
    if(stopped){
      hero.style.setProperty('--dx','0px');
      hero.style.setProperty('--dy','0px');
      dx=dy=px=py=0;
      draw();
    }
    position();
  }
  hero.addEventListener('pointermove',ev=>{
    if(stopped || ev.pointerType==='touch')return;
    const rect=hero.getBoundingClientRect();
    dx = ((ev.clientX-rect.left)/w-.5)*Math.min(52,w*.04);
    dy = ((ev.clientY-rect.top)/h-.5)*28;
  });
  hero.addEventListener('pointerdown',ev=>{
    if(stopped || !ev.isPrimary || ev.button!==0 || ev.target.closest('a,button')) return;
    const rect=canvas.getBoundingClientRect(), x=ev.clientX-rect.x, y=ev.clientY-rect.y;
    waves.push({x,y,born:elapsed/1000});
    if(waves.length>5)waves.shift();
  },{passive:true});
  hero.addEventListener('pointerleave',()=>{dx=dy=0;});
  window.addEventListener('scroll',()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(position);},{passive:true});
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',toggle);
  hero.addEventListener('luce',()=>{
    dark=Number(hero.style.getPropertyValue('--dark'));
    if(stopped)draw();
  });
  const listener=new MutationObserver(toggle);
  listener.observe(root,{attributes:true,attributeFilter:['class']});
  document.querySelectorAll('dialog').forEach(el=>listener.observe(el,{attributes:true,attributeFilter:['open']}));
  resize();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;toggle()}).observe(hero);
  }
  toggle();
})();
