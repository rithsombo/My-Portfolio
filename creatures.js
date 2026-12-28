(() => {
  const poster = document.querySelector('.stack');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const META = {"sprites":{"star":[0,0,163,212,485,260],"monitor":[165,0,212,179,197,781],"moct":[379,0,255,173,145,430],"pancakes":[0,214,179,159,217,651],"octopus":[181,214,222,155,164,448],"frog":[405,214,118,147,369,3],"database":[525,214,148,130,235,332],"banana":[0,375,200,128,292,121],"server":[202,375,221,123,219,560],"duck":[425,375,97,109,241,246],"ground":[0,505,624,91,12,910],"flag":[0,598,97,85,487,0],"kick":[99,598,51,80,381,218],"armML":[152,598,56,75,156,818],"armPL":[210,598,48,58,185,714],"armPR":[260,598,45,54,382,723],"armMR":[307,598,74,48,371,875],"mfrog":[383,598,45,48,344,29],"cubeA":[430,598,50,46,180,429],"mbanana":[482,598,31,46,436,237],"cubeB":[515,598,50,42,145,484],"cubeC":[567,598,51,42,348,452],"mduck":[620,598,45,42,208,222],"mball":[0,685,58,40,540,894],"wingL":[60,685,42,40,219,306],"wingR":[104,685,37,40,313,280],"mmonitor":[143,685,35,38,172,781],"ball":[180,685,37,37,500,879],"mserver":[219,685,34,34,414,679],"p_ground0":[255,685,25,25,107,966],"p_ground1":[282,685,25,25,144,963],"p_ball0":[309,685,24,24,498,883],"p_monitor0":[335,685,21,21,256,829],"p_monitor1":[358,685,21,21,288,834],"p_database1":[381,685,19,19,334,364],"p_octopus1":[402,685,19,19,283,463],"p_banana1":[423,685,18,18,401,150],"p_duck0":[443,685,17,17,257,259],"p_database0":[462,685,17,17,313,370],"p_banana0":[481,685,16,16,376,137],"p_duck1":[499,685,16,16,290,248],"p_octopus0":[517,685,16,16,250,457],"p_frog0":[535,685,15,15,395,54],"p_frog1":[552,685,15,15,423,52]},"eyes":{"frog":[[402.5,62,9.5,402.4,61.5,3.1],[431,60.5,9.5,430.4,59.4,3.2]],"banana":[[387,148,10.5,384.4,144.9,3.7],[410,159,11,409.8,158.8,4.6]],"duck":[[261.5,271,12.5,265.9,267.4,4.0],[296,260,10,298.4,256.6,3.9]],"database":[[312.5,375,15.5,321.6,379.0,4.4],[345,367,15.5,343.6,373.6,5.3]],"octopus":[[261.5,476,15,258.0,465.8,3.9],[295,481.5,15.5,292.5,472.1,5.0]],"monitor":[[268.5,843,18,267.0,839.7,6.5],[305.5,849,18.5,298.4,844.5,6.2]],"ground":[[112,979,18,119.6,978.6,8.4],[148,977,18,156.3,975.7,8.2]],"ball":[[518,897,18,510.5,895.1,8.0]]}};
  const { sprites, eyes } = META;
  const W = 706, H = 1064, PAD = 40, STEP = 1000 / 12;
  const { sin, cos, PI, max, min, abs, hypot } = Math;

  const LIDS = {
    frog: ['#9ccbaa', '#5f9a78'], banana: ['#fbd12a', '#dba000'], database: ['#e3d3b8', '#a8906d'],
    octopus: ['#6788c4', '#38549a'], monitor: ['#8dbd93', '#4f8560'], ground: ['#fbeccb', '#d3ae78'], ball: ['#fbeccb', '#d3ae78'],
  };

  const TOWER = [
    { name: 'monitor', pivot: [290, 952], top: 160, sway: .35 },
    { name: 'pancakes', pivot: [302, 795], top: 122, sway: .8 },
    { name: 'server', pivot: [318, 673], top: 100, sway: .9 },
    { name: 'octopus', pivot: [310, 578], top: 124, sway: 1.1 },
    { name: 'database', pivot: [296, 453], top: 112, sway: 1.3 },
    { name: 'duck', pivot: [292, 342], top: 45, sway: 1.5 },
    { name: 'banana', pivot: [400, 290], top: 143, sway: 1.7 },
    { name: 'frog', pivot: [426, 147], top: 100, sway: 2 },
  ];

  const canvas = document.createElement('canvas');
  canvas.className = 'stack';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const atlas = new Image();
  const pointer = { x: 0, y: 0, at: 0, mouse: false };
  const mood = { now: 0, hush: false, until: 0, next: 9000, lost: 0 };
  let scale = 1, begin = 0, last = -1;

  const put = (name, dx = 0, dy = 0) => {
    const [x, y, w, h, ox, oy] = sprites[name];
    ctx.drawImage(atlas, x, y, w, h, ox + dx, oy + dy, w, h);
  };
  const around = (x, y, angle, sx, sy, fn) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle * PI / 180);
    ctx.scale(sx, sy);
    ctx.translate(-x, -y);
    fn();
    ctx.restore();
  };
  const spin = (name, x, y, angle) => around(x, y, angle, 1, 1, () => put(name));
  const flicker = (name, t, offset) => { if ((t * 2.2 + offset) % 3 < 2) put(name, ((t * 6 | 0) % 2) * 1.2, 0); };

  const drawEyes = (name, t, seed) => {
    const { now, hush } = mood;
    const blink = !hush && name !== 'duck' && (t + seed * 1.37) % (3.4 + seed % 3 * .9) < .17;
    const at = pointer.mouse ? ctx.getTransform().inverse().transformPoint(new DOMPoint(pointer.x * scale, pointer.y * scale)) : null;
    const [first] = eyes[name];
    const near = at ? hypot(at.x - first[0], at.y - first[1]) : 1e9;
    const shy = !hush && near < 105;
    const glance = !at && (now / 1000 + seed * .5) % 6 > 4;
    const lid = hush || shy || name === 'duck' ? 0 : .8;
    eyes[name].forEach(([ex, ey, er, px, py, pr], i) => {
      if (blink) {
        const clay = ctx.createRadialGradient(ex - er * .3, ey - er * .4, er * .1, ex, ey, er * 1.15);
        clay.addColorStop(0, LIDS[name][0]);
        clay.addColorStop(1, LIDS[name][1]);
        ctx.fillStyle = clay;
        ctx.beginPath();
        ctx.arc(ex, ey, er, 0, 2 * PI);
        ctx.fill();
        ctx.strokeStyle = 'rgba(40, 26, 14, .75)';
        ctx.lineWidth = max(1.6, er * .16);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(ex, ey - er * .25, er * .72, .18 * PI, .82 * PI);
        ctx.stroke();
        return;
      }
      let ux = 0, uy = 0;
      if (at) {
        const dx = at.x - ex, dy = at.y - ey, d = hypot(dx, dy) || 1;
        if (shy) { ux = dx > 0 ? -.75 : .75; uy = -.65; }
        else if (lid) { ux = max(-1, min(1, dx / 45)); uy = max(.12, min(.6, dy / 260)); }
        else { const k = min(1, d / 60); ux = dx / d * k; uy = dy / d * k; }
      } else if (!hush) {
        ux = glance ? (seed % 2 ? .95 : -.95) : 0;
        uy = lid ? .25 : 0;
      }
      const reach = max(er - pr - 1.8, 0);
      put(`p_${name}${i}`, ex + ux * reach - px, ey + uy * reach - py);
      if (!lid) return;
      const edge = ey - er * (1 - lid), half = Math.sqrt(er * er - (edge - ey) ** 2), tilt = er * .14 * (i ? -1 : 1);
      ctx.fillStyle = LIDS[name][0];
      ctx.beginPath();
      ctx.arc(ex, ey, er * 1.05, PI + Math.asin((ey - edge) / er), -Math.asin((ey - edge) / er));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(40, 26, 14, .8)';
      ctx.lineWidth = max(1.8, er * .17);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - half, edge - tilt);
      ctx.lineTo(ex + half, edge + tilt);
      ctx.stroke();
    });
  };

  const pop = p => {
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    const q = p - 1;
    return 1 + 2.9 * q * q * q + 1.9 * q * q;
  };

  const toss = (t, period, offset, height) => {
    const p = ((t / period + offset) % 1 + 1) % 1;
    if (p > .55) return [0, 0];
    const q = p / .55;
    return [-4 * height * q * (1 - q), q * 90];
  };

  const cube = (name, x, y, t, period, offset, height) => {
    const [dy, turn] = toss(t, period, offset, height);
    ctx.save();
    ctx.translate(0, dy);
    spin(name, x, y, turn);
    ctx.restore();
  };

  const wave = (t, speed, amount, phase = 0) => sin(t * speed + phase) * amount;

  const BODY = {
    monitor(t) {
      spin('armML', 203, 878, 5 + wave(t, 7, 11) * (sin(t * .9) > -.2 ? 1 : .15));
      put('monitor');
      spin('armMR', 377, 911, wave(t, 2.4, 6));
      drawEyes('monitor', t, 0);
      flicker('mmonitor', t, 0);
    },
    pancakes(t) {
      spin('armPL', 227, 757, wave(t, 5, 8));
      spin('armPR', 387, 764, wave(t, 5, -8));
      put('pancakes');
    },
    server(t) {
      put('server');
      flicker('mserver', t, 1);
    },
    octopus(t) {
      put('octopus');
      cube('cubeA', 208, 453, t, 1.5, 0, 46);
      cube('cubeB', 170, 508, t, 1.5, .34, 40);
      cube('cubeC', 374, 475, t, 1.5, .67, 60);
      drawEyes('octopus', t, 3);
      flicker('moct', t, 2);
    },
    database(t) {
      put('database');
      drawEyes('database', t, 4);
    },
    duck(t) {
      const flap = sin(t * 1.1) > .2 ? wave(t, 16, 16) : wave(t, 3, 4);
      put('duck');
      spin('wingL', 254, 325, flap);
      spin('wingR', 322, 304, -flap);
      drawEyes('duck', t, 5);
      flicker('mduck', t, .5);
    },
    banana(t) {
      spin('kick', 394, 224, wave(t, 3.2, 13));
      put('banana');
      drawEyes('banana', t, 6);
      flicker('mbanana', t, 1.5);
    },
    frog(t) {
      const [x, y, w, h, ox, oy] = sprites.flag;
      for (let i = 0; i < w; i++) {
        const far = i / w;
        const lift = sin(t * 6 - far * 5) * 5 * far;
        ctx.drawImage(atlas, x + i + (i ? 0 : 1), y, 1, h, ox + i - (i ? 0 : 2), oy + lift, i ? (i < w - 1 ? 1.6 : 1) : 3.6, h);
      }
      put('frog');
      drawEyes('frog', t, 7);
      flicker('mfrog', t, 2.5);
    },
  };

  const drawTower = (i, t, age) => {
    const node = TOWER[i];
    if (!node) return;
    const start = .15 + i * .13;
    const grown = pop((age - start) / .42);
    if (!grown) return;
    const [x, y] = node.pivot;
    const calm = min(1, max(0, (age - 1.2) / 1.2));
    const angle = wave(t, 1.5, node.sway, -i * .55) * calm;
    let squash = 1 + wave(t, node.name === 'server' ? 1.6 : 3, node.name === 'server' ? .018 : .012, i) * calm;
    const landed = age - start - .13;
    if (landed > 0 && landed < .3 && TOWER[i + 1]) squash -= .06 * sin(landed / .3 * PI);
    if (i === 0) squash = min(squash, 1);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle * PI / 180);
    ctx.translate(-x, -y);
    around(x, y, 0, grown * (2 - squash), grown * squash, () => BODY[node.name](t));
    ctx.translate(0, node.top * (1 - squash));
    drawTower(i + 1, t, age);
    ctx.restore();
  };

  const drawScene = (t, age) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, 0, PAD * scale);
    put('ground');
    drawEyes('ground', t, 8);

    const hop = abs(sin(t * 3.1)), low = max(0, .16 - hop) * 1.1;
    ctx.save();
    ctx.translate(0, 58 - hop * 74);
    around(518, 915, 0, 1 + low, 1 - low, () => { put('ball'); drawEyes('ball', t, 9); });
    if (hop > .55) put('mball', 0, 4);
    ctx.restore();

    drawTower(0, t, age);

    const drop = pop((age - 1.2) / .6);
    if (drop) {
      ctx.save();
      ctx.translate(wave(t, .8, 10), wave(t, 1.3, 13));
      around(577, 275, wave(t, 1.6, 6, 1), drop, drop, () => put('star'));
      ctx.restore();
    }
  };

  const fit = () => {
    const box = canvas.getBoundingClientRect();
    const shown = min(box.height / H, box.width / W) || 1;
    scale = min(2, max(.5, shown * devicePixelRatio));
    canvas.width = Math.round(W * scale);
    canvas.height = Math.round(H * scale);
    last = -1;
  };

  const frame = now => {
    requestAnimationFrame(frame);
    if (!begin) begin = now;
    const age = (now - begin) / 1000;
    const step = age < 2 ? STEP / 2 : STEP;
    const tick = Math.floor((now - begin) / step) * step;
    if (tick === last) return;
    last = tick;
    mood.now = now;
    if (!mood.hush && age > 5 && now - pointer.at > 7000 && now > mood.next && !document.querySelector('dialog[open]')) {
      mood.hush = true;
      mood.until = now + 2600;
      dispatchEvent(new Event('hush'));
    }
    if (mood.hush) {
      mood.lost += step;
      if (now > mood.until) {
        mood.hush = false;
        mood.next = now + 24000;
      }
    }
    const t = (tick - mood.lost) / 1000;
    drawScene(t, t);
  };

  const look = (x, y) => {
    const box = canvas.getBoundingClientRect();
    const shown = min(box.height / H, box.width / W) || 1;
    pointer.x = (x - box.left - (box.width - W * shown) / 2) / shown;
    pointer.y = (y - box.bottom) / shown + H;
    pointer.at = performance.now();
    if (mood.hush) mood.until = min(mood.until, pointer.at + 250);
  };
  addEventListener('pointermove', e => { pointer.mouse = e.pointerType === 'mouse'; look(e.clientX, e.clientY); }, { passive: true });
  addEventListener('look', e => { pointer.mouse = true; look(e.detail.x, e.detail.y); });

  poster.style.visibility = 'hidden';
  atlas.onerror = () => { poster.style.visibility = ''; };
  atlas.onload = () => {
    canvas.width = W;
    canvas.height = H;
    poster.replaceWith(canvas);
    fit();
    addEventListener('resize', fit);
    requestAnimationFrame(frame);
  };
  atlas.src = 'creatures.webp';
})();
