// Pangasio in punti. I profili del corpo e delle pinne sono in coordinate locali.
(() => {
  'use strict';
  const el = document.getElementById('costellazione');
  if (!el) return;
  const ctx = el.getContext('2d', { alpha: true });
  if (!ctx) return;
  const { cos, sin, PI, pow, min, max } = Math, TAU = 2 * PI;
  const mix = (a, b, t) => a + (b - a) * t;
  let seed = 2675;
  function rand() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
  const noise = () => rand() - .5;
  const dots = [], links = [], stars = [], eyes = [];

  // Colore, taglia, normale della superficie, profondità e luce di ogni punto.
  function dot(x, y, z, color, size, normal = 0, flare = false) {
    const p = { x, y, z, color, size, normal, sx: 0, sy: 0, light: 1, phase: rand() * TAU };
    dots.push(p);
    if (flare) stars.push(p);
    return p;
  }
  function line(a, b) { links.push([a, b]); }
  function sample(input, t) {
    const f = t * (input.length - 1), i = f | 0, u = f - i;
    const a = input[max(0, i - 1)], b = input[i], c = input[min(input.length - 1, i + 1)];
    const d = input[min(input.length - 1, i + 2)];
    return b.map((v, j) => v + .5 * u * ((c[j] - a[j]) + u * ((2 * a[j] - 5 * v + 4 * c[j] - d[j]) + u * (3 * (v - c[j]) + d[j] - a[j]))));
  }
  function thread(path, n, size, side = 0, tint = 2) {
    let prev;
    for (let i = 0; i <= n; i++) {
      const [x,y,z] = sample(path, i / n);
      const p = dot(x, y, z * (side || 1), rand() < .6 ? tint : 1, size * (.55 + .55 * rand()), side);
      if (prev) line(prev, p);
      prev = p;
    }
  }

  // Dal muso al peduncolo caudale. Per ogni sezione, x, dorso, ventre e semilarghezza.
  const profile = [
    [-479, 5, 6, 5], [-470,-16,33,28], [-444,-37,57,51],
    [-400,-58,78,73],[-345,-78,102,90],[-275,-99,121,99],
    [-182,-120,136,101],[-87,-129,139,92],[7,-119,130,77],
    [100,-98,107,59],[185,-74,74,43],[255,-51,44,31],
    [306,-40,32,25],[350,-38,37,20]
  ];
  const rings = 105, sides = 48;
  let previous;
  for (let i = 0; i < rings; i++) {
    const row = [];
    for (let j = 0; j < sides; j++) {
      const u = min(1, max(0, (i + noise() * .94) / (rings - 1)));
      const [x, top, bottom, breadth] = sample(profile, u);
      const a = TAU * (j + noise() * .96) / sides;
      const y = mix(top, bottom, .5 + sin(a) * .5), z = breadth * cos(a);
      const glint = .5 + sin(9 * u + 2.4 * a + cos(a) * 5) * .5;
      const rim = pow(Math.abs(sin(a)), 6);
      const tint = rand() + rim * .55 + glint * .22;
      const star = rand() < .0045;
      const p = dot(x, y, z, tint > 1.06 ? 2 : tint > .68 ? 1 : 0,
        star ? 4.2 : (.65 + rand() * 1.45) * (.8 + .6 * rim + .22 * glint), cos(a), star);
      if (i > 3 && i < rings - 4 && rand() < .055) {
        const q = dots[dots.length - 1 - 3 * sides];
        const r = previous[(j + 3) % sides];
        line(p, q); line(q, r); line(r, p);
      }
      row.push(p);
    }
    previous = row;
  }

  // Raggi flessibili fra l'attaccatura e il profilo esterno delle pinne.
  function fin(base, edge, rays, steps, side = 0) {
    for (let j = 0; j <= rays; j++) {
      const u = j / rays, root = sample(base, u), tip = sample(edge, u);
      let prev;
      for (let i = 0; i <= steps; i++) {
        const rim = !j || j === rays || i === steps;
        const t = i === steps ? 1 : (i + rand() * .82) / steps;
        const [x,y,z] = root.map((v, k) => mix(v, tip[k], t));
        const p = dot(x + 7 * sin(t * PI) + noise() * 2, y + noise() * 2, z * (side || 1),
          rim || rand() < .22 ? 2 : rand() < .55 ? 0 : 1,
          (rim ? 1.3 : .5) + rand() * 1.2, side);
        if (prev && (rim || j % 3 === 0)) line(prev, p);
        prev = p;
      }
    }
  }
  fin([[-150,-113,0],[1,-106,0]],
    [[-145,-125,0],[-100,-189,5],[-38,-232,10],[-44,-175,8],[-14,-123,1]], 18, 19);
  fin([[177,-66,0],[250,-44,0]],[[184,-72,0],[214,-93,0],[227,-67,0],[250,-50,0]],9,7);
  fin([[15,118,0],[280,32,0]],[[24,128,0],[80,176,3],[127,157,6],[207,84,5],[272,39,0]],24,12);
  for (const sign of [-1,1]) {
    fin([[319,-33*sign,0],[346,-5*sign,0],[331,0,0]],
      [[311,-35*sign,0],[393,-112*sign,8],[492,-159*sign,14],
        [457,-80*sign,9],[405,-9*sign,5],[397,0,4]],27,21);
    fin([[-111,118,20],[-60,113,18]],[[-102,133,30],[-24,180,51],[-29,148,45],[-49,128,30]],11,12,sign);
    fin([[-278,43,89],[-284,59,91],[-263,73,91]],
      [[-272,49,92],[-183,61,126],[-90,118,147],[-161,115,126],[-244,88,102]],16,21,sign);
    thread([[-310,-61,62],[-270,-35,83],[-262,6,104],[-282,52,94],[-321,84,58]],29,2.1,sign);
    thread([[-303,-52,65],[-287,-23,91],[-283,13,98],[-303,52,90]],21,1.4,sign);
    thread([[-465,10,20],[-440,11,56],[-415,21,68],[-401,30,70]],16,1.85,sign);
    thread([[-457,10,38],[-484,46,87],[-495,93,124],[-480,134,148],[-443,156,159]],34,2,sign);
    thread([[-447,36,47],[-455,80,66],[-441,112,83],[-412,136,100]],22,1.55,sign);
    thread([[-250,-32,102],[-119,-43,91],[39,-36,70],[197,-22,47],[333,-7,26]],72,1.7,sign);
    eyes.push(dot(-396,-6,77 * sign,2,2,sign));
  }
  const dust = Array.from({length:190}, () => [rand(), rand(), rand(), rand()*TAU]);
  // Tre spirali di stelle si ricompongono in ordine, dal muso alla coda.
  const revealDuration = 1.86;
  for (const [i,p] of dots.entries()) {
    const r = Math.sqrt(rand());
    p.orbit = r;
    p.arm = i % 3 * TAU / 3 + r * 4.7 + noise() * 1.15;
    p.delay = .26 * (p.x + 500) / 1000 + rand() * .1;
    p.spine = max(0, 1 - Math.abs(p.y + 26 + 16 * cos(p.x / 131)) / 54);
    p.gain = 1;
    p.settled = 1;
  }
  function ease(t) {
    t = min(1,max(0,t));
    return t * t * (3 - 2 * t);
  }
  // Aloni precalcolati per mantenere l'animazione fluida sul telefono.
  function glow(rgb, core, side = 9) {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = side;
    const r = side / 2;
    const c = sprite.getContext('2d'), g = c.createRadialGradient(r,r,0,r,r,r);
    g.addColorStop(0, 'rgba(' + rgb + ',1)');
    g.addColorStop(.24, 'rgba(' + rgb + ',' + core + ')');
    g.addColorStop(.34, 'rgba(' + rgb + ',.17)');
    g.addColorStop(.66, 'rgba(' + rgb + ',.04)');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    c.fillStyle = g; c.fillRect(0,0,side,side);
    return sprite;
  }
  const sprites = [glow('38,125,255', .95),glow('88,211,255',.94),glow('237,253,255',1)];
  const light = glow('65,167,255',.32,80);
  let w = 0, h = 0, scale = 0, time = 0;
  let turn = .08, goal = turn, tilt = -.08, tiltGoal = tilt, drag = null;
  let paused = document.documentElement.classList.contains('paused');
  let reveal = paused ? 1 : 0, entered = false;
  let visible = false, previousTime = 0, request = 0;

  function render() {
    const angle = turn + sin(time * .52) * .19;
    const pitch = tilt + .045 * sin(time * .4);
    const ca = cos(angle), sa = sin(angle), cp = cos(pitch), sp = sin(pitch);
    const cx = w * .5, cy = h * .53 + 9 * scale * sin(time * 1.04);
    const pulse = ((time + 4.4) % 6.7) * 565 - 590;
    ctx.clearRect(0,0,w,h);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = .17;
    ctx.drawImage(light, cx - 520*scale, cy - 290*scale,1040*scale,580*scale);
    for (const [x,y,s,phase] of dust) {
      const r = 2 + s * 4;
      ctx.globalAlpha = .21 + .15 * cos(time * .9 + phase);
      ctx.drawImage(sprites[1],x*w+8*sin(time*.27+phase), y*h+9*cos(time*.32+phase),r,r);
    }
    for (const p of dots) {
      const t = (p.x + 480) / 980;
      const wave = cos(time * 2.3 - t * 5);
      let z = p.z + wave * (8 + 68 * t * t * t * t);
      let x = p.x - wave * wave * 15 * t * t * t * t * t;
      let y = p.y + sin(time * 1.6 + t * 3) * t * 9;
      const progress = (reveal - p.delay) / .64;
      p.settled = reveal < 1 ? ease(progress) : 1;
      if (p.settled < 1) {
        const theta = p.arm + 3.2 * reveal;
        const r = p.orbit * (1 + .12 * sin(TAU * reveal + p.phase));
        x = mix(490 * r * cos(theta),x,p.settled);
        y = mix(224 * r * sin(theta) + 32 * sin(p.phase),y,p.settled);
        z = mix(130 * sin(theta + p.phase),z,p.settled);
      }
      const depth = z * ca - x * sa;
      const perspective = scale * 1850 / (1850 - depth);
      p.sx = cx + (x * ca + z * sa) * perspective;
      p.sy = cy + (y * cp + depth * sp) * perspective;
      p.light = min(1,max(.08,.69 + min(0,p.normal*ca)*.88 + depth * .00053 + .15 * cos(p.phase + time * 1.45)));
      const crest = max(0,1 - Math.abs(p.x - pulse) / 125) * p.spine;
      const flash = reveal < 1 ? max(0,1 - Math.abs(progress - .94) * 6) : 0;
      p.gain = 1 + 1.65 * crest * crest + .29 * flash;
      p.light = min(1, p.light * (1 + crest + .45 * flash) * (.58 + .42 * p.settled));
    }
    ctx.lineWidth = .58;
    ctx.strokeStyle = '#a4e4ff';
    ctx.globalAlpha = .24;
    ctx.beginPath();
    for (const [a,b] of links) {
      if (a.light < .3 || a.settled < .987 || b.settled < .987) continue;
      ctx.moveTo(a.sx,a.sy); ctx.lineTo(b.sx,b.sy);
    }
    ctx.stroke();
    const size = min(7, max(2.5, 6.4 * scale));
    for (const p of dots) {
      if (p.light < .12) continue;
      const r = size * p.size * p.gain;
      ctx.globalAlpha = p.light;
      const sprite = sprites[p.gain > 1.35 ? 1 : p.color];
      ctx.drawImage(sprite, p.sx - r / 2, p.sy - r / 2, r, r);
    }
    for (const p of stars) {
      if (p.light < .42) continue;
      const r = max(3.2,scale*10) * (.78 + .22 * sin(p.phase + 2 * time));
      ctx.globalAlpha = p.light * .68;
      ctx.drawImage(light, p.sx - r * 2, p.sy - r * 2, r * 4, r * 4);
      ctx.beginPath();
      ctx.moveTo(p.sx - r, p.sy); ctx.lineTo(p.sx + r, p.sy);
      ctx.moveTo(p.sx, p.sy - r); ctx.lineTo(p.sx, p.sy + r);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    for (const p of eyes) {
      const side = ca * p.normal + .24 * sa;
      if (side <= .05 || p.settled < .98) continue;
      const r = 15 * scale * 1850 / (1850 - p.z * ca + p.x * sa);
      ctx.save();
      ctx.globalAlpha = min(1,side * 3) * ease((p.settled - .98) * 50);
      ctx.translate(p.sx,p.sy); ctx.scale(.48 + .52 * side, 1);
      ctx.fillStyle = '#020c1e';
      ctx.beginPath(); ctx.arc(0,0,r,0,TAU); ctx.fill();
      ctx.lineWidth = max(.8,2 * scale);
      ctx.strokeStyle = '#ffc875'; ctx.stroke();
      ctx.fillStyle = '#fff6ca';
      for (let j = 0; j < 19; j++) {
        const t = TAU*j/19;
        ctx.beginPath(); ctx.arc(r*cos(t),r*sin(t),max(.6,scale*1.9),0,TAU); ctx.fill();
      }
      ctx.beginPath(); ctx.arc(-r*.36,-r*.39,r*.2,0,TAU); ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function update(now) {
    request = 0;
    if (!visible || !w || !h || document.hidden) return;
    const elapsed = previousTime ? (now - previousTime) / 1000 : 1/30;
    const dt = min(.05,elapsed);
    if (dt < .029 && !paused && !drag) {
      request = requestAnimationFrame(update);
      return;
    }
    previousTime = now;
    if (paused) reveal = 1;
    else {
      time += dt;
      if (entered && reveal < 1) reveal = min(1,reveal + elapsed / revealDuration);
    }
    const blend = paused ? 1 : 1 - Math.exp(-dt * (drag ? 23 : 8));
    turn = mix(turn, goal, blend);
    tilt = mix(tilt, tiltGoal, blend);
    render();
    if (!paused && entered) request = requestAnimationFrame(update);
  }
  function redraw() {
    if (!request && visible && !document.hidden) request = requestAnimationFrame(update);
  }
  function sizeCanvas() {
    w = el.clientWidth; h = el.clientHeight;
    const ratio = min(2,window.devicePixelRatio || 1);
    el.width = Math.round(w * ratio); el.height = Math.round(h * ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    scale = min(w / 1120,h / 615);
    redraw();
  }
  el.style.touchAction = 'pan-y pinch-zoom';
  el.style.cursor = 'grab';
  el.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary) return;
    entered = true;
    drag = { id:e.pointerId,x:e.clientX,y:e.clientY,a:turn,b:tilt };
    el.setPointerCapture(e.pointerId);
    el.style.cursor = 'grabbing';
  });
  el.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    goal = drag.a + (e.clientX - drag.x) * TAU / w;
    tiltGoal = max(-.46, min(.46, drag.b + (e.clientY - drag.y) / h));
    redraw();
  });
  el.addEventListener('lostpointercapture', () => {
    drag = null; el.style.cursor = 'grab';
  });
  el.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') goal -= PI / 8;
    else if (e.key === 'ArrowRight') goal += PI / 8;
    else if (e.key === 'Home') { goal = .08; tiltGoal = -.08; }
    else return;
    entered = true;
    e.preventDefault(); redraw();
  });
  new MutationObserver(() => {
    paused = document.documentElement.classList.contains('paused');
    redraw();
  }).observe(document.documentElement,{ attributes:true,attributeFilter:['class'] });
  document.addEventListener('visibilitychange', () => { previousTime = 0; redraw(); });
  if ('ResizeObserver' in window) new ResizeObserver(sizeCanvas).observe(el);
  else window.addEventListener('resize',sizeCanvas);
  sizeCanvas();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (entry.intersectionRatio >= .16) entered = true;
      previousTime = 0;
      redraw();
    }, { threshold: [0,.16] }).observe(el);
  } else { entered = visible = true; redraw(); }
})();
