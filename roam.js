(() => {
  const drawer = document.querySelector('.drawer');
  const view = drawer.querySelector('.scroll');
  const kit = drawer.querySelector('.kit');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const G = 2000, DT = 1 / 120;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const toys = [...kit.children].map(el => {
    const tip = document.createElement('span');
    tip.className = 'tip';
    tip.setAttribute('aria-hidden', 'true');
    tip.textContent = el.textContent;
    const toy = document.createElement('span');
    toy.className = 'toy';
    toy.setAttribute('aria-hidden', 'true');
    const art = el.querySelector('i');
    art.before(toy);
    toy.append(art, tip);
    return { el, toy, art, tip };
  });
  let zones = [], left = 0, right = 0, bottom = 0, R = 0, frame = 0, last = 0, debt = 0, clock = 0, nextPlay = 0, held = null, over = null;

  const measure = () => {
    const base = view.getBoundingClientRect(), dy = view.scrollTop - base.top;
    const box = (e, inset = 0) => {
      const r = e.getBoundingClientRect();
      return { l: r.left - base.left + inset, r: r.right - base.left - inset, t: r.top + dy + inset, b: r.bottom + dy };
    };
    R = view.clientWidth < 480 ? 21 : 26;
    drawer.style.setProperty('--toy', `${R * 2}px`);
    zones = [...view.querySelectorAll('section')].map((s, i) => {
      const list = box(s.querySelector('ul')), solid = [];
      left = list.l;
      right = list.r;
      if (i) solid.push(box(s.querySelector('.top > div')));
      else {
        const name = box(s.querySelector('.now svg'));
        solid.push({ l: left - 40, r: name.r + 6, t: -4000, b: list.t });
      }
      const pal = s.querySelector('.pal');
      if (pal) solid.push({ l: right - pal.offsetWidth + 10, r: right + 60, t: -4000, b: list.t, wall: true });
      const end = pal ? right - pal.offsetWidth + 10 : right;
      const from = i ? left : solid[0].r;
      return { floor: list.t - 3, solid, from, end, room: Math.min(5, Math.floor((end - from) / (R * 2.15))) };
    });
    bottom = box(view.lastElementChild).b;
    for (const t of toys) t.tipW = t.tip.offsetWidth;
  };

  const crowd = k => toys.filter(t => t.zone === k).length;
  const spot = z => rand(z.from + R, Math.max(z.from + R + 1, z.end - R));
  const inView = (y, pad = 0) => y > view.scrollTop + pad && y < view.scrollTop + view.clientHeight - pad;

  const deal = () => {
    measure();
    const order = [...toys].sort(() => Math.random() - .5);
    const seats = [];
    for (let n = 0; seats.length < toys.length && n < 9; n++) zones.forEach((z, k) => { if (n < z.room || (z.room && n > 5)) seats.push([k, n]); });
    order.forEach((t, i) => {
      const [k, n] = seats[i], z = zones[k], used = Math.min(z.room, 3);
      Object.assign(t, { zone: k, x: clamp(z.from + (z.end - z.from) * (n % used + .5) / used + rand(-8, 8), z.from + R, z.end - R), y: z.floor - R - 150 - rand(0, 40), vx: 0, vy: 0, a: rand(-.7, .7), w: 0, q: 0, qv: 0, talk: 0, stay: 0, turn: -Math.random(), ground: -1, fly: false, loose: false, born: false, wait: .3 + n * .13 + rand(0, .12) });
      t.toy.classList.remove('born', 'say');
    });
    clock = debt = 0;
    nextPlay = 1.7;
  };

  const say = (t, time = 1.4) => { t.talk = clock + time; t.turn = clock; };
  const hop = (t, height, toX = t.x) => {
    const lift = Math.sqrt(2 * G * height);
    t.vy = -lift;
    t.vx = clamp((toX - t.x) * G / (2 * lift), -520, 520);
    t.qv -= 3;
    t.ground = -1;
  };
  const travel = (t, k) => {
    const z = zones[k], land = z.floor - R, peak = Math.min(t.y - R * 1.6, land - R * 4.2);
    const up = Math.sqrt(2 * (t.y - peak) / G), down = Math.sqrt(2 * (land - peak) / G);
    t.vy = -G * up;
    t.vx = (spot(z) - t.x) / (up + down);
    t.w = rand(0, 1) < .5 ? -15 : 15;
    t.qv -= 4;
    t.zone = k;
    t.fly = true;
    t.loose = false;
    t.ground = -1;
    say(t, up + down + .5);
  };

  const play = () => {
    nextPlay = clock + rand(.6, 1.15);
    const ready = toys.filter(t => t.born && !t.fly && t !== held && clock > t.stay && clock - t.ground < .1 && inView(t.y, R)).sort((a, b) => a.turn - b.turn);
    if (!ready.length) return;
    const t = ready[Math.floor(Math.random() * Math.min(3, ready.length))];
    const mates = ready.filter(o => o !== t && o.zone === t.zone).sort((a, b) => Math.abs(a.x - t.x) - Math.abs(b.x - t.x));
    const roll = Math.random();
    const doors = [t.zone - 1, t.zone + 1].filter(k => zones[k] && crowd(k) < zones[k].room);
    if (doors.length && (roll < .45 || !mates.length)) return travel(t, doors[Math.floor(Math.random() * doors.length)]);
    say(t);
    if (!mates.length) return hop(t, R * 2.4, spot(zones[t.zone]));
    const o = mates[0], side = Math.sign(o.x - t.x) || 1;
    if (roll < .62) {
      hop(t, R * .5);
      t.vx = side * rand(300, 430);
      t.w += side * 6;
    } else if (roll < .84) {
      const mid = (t.x + o.x) / 2;
      say(o);
      hop(t, R * 2.6, 2 * mid - t.x);
      hop(o, R * 2.6, 2 * mid - o.x);
    } else hop(t, R * 3, o.x + side * R * 2);
  };

  const thud = (t, power) => { if (power > 150) t.qv += Math.min(power / 130, 5); };
  const push = (t, nx, ny, depth) => {
    t.x += nx * depth;
    t.y += ny * depth;
    const speed = t.vx * nx + t.vy * ny;
    if (ny < -.5) t.ground = clock;
    if (speed >= 0) return;
    if (ny < -.5) thud(t, -speed);
    const kick = -speed * (speed < -90 ? 1.36 : 1);
    t.vx += nx * kick;
    t.vy += ny * kick;
    if (ny < -.5) t.vx *= .985;
  };

  const step = () => {
    clock += DT;
    for (const t of toys) {
      if (!t.born) {
        const z = zones[t.zone];
        if (inView(z.floor, 20)) t.wait -= DT;
        if (t.wait > 0) continue;
        t.born = true;
        t.toy.classList.add('born');
      }
      if (t === held) {
        t.vx = clamp((t.toX - t.x) * 22, -2600, 2600);
        t.vy = clamp((t.toY - t.y) * 22, -2600, 2600);
      } else {
        t.vy += G * DT;
        t.vx *= .998;
      }
      const lean = Math.atan2(Math.sin(t.a), Math.cos(t.a));
      if (Math.abs(t.w) < 12) t.w += (-lean * 60 - t.w * 6) * DT;
      else t.w *= .988;
      t.x += t.vx * DT;
      t.y += t.vy * DT;
      t.a += t.w * DT;
      t.qv += (-t.q * 420 - t.qv * 17) * DT;
      t.q += t.qv * DT;
      if (t.loose) {
        const k = zones.findIndex(z => z.room && z.floor - R >= t.y - 2);
        t.zone = k < 0 ? zones.length - 1 : k;
      }
      if (t.fly && t.vy > 0 && t.y > zones[t.zone].floor - R * 5) t.fly = false;
    }
    const live = toys.filter(t => t.born && !t.fly);
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < live.length; i++) {
        const a = live[i];
        for (let j = i + 1; j < live.length; j++) {
          const b = live[j];
          if (a.zone !== b.zone && a !== held && b !== held) continue;
          const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, min = R * 1.94;
          if (d2 >= min * min) continue;
          const d = Math.sqrt(d2) || .01, nx = d2 ? dx / d : 1, ny = dy / d;
          const ma = a === held ? 0 : 1, mb = b === held ? 0 : 1, sum = ma + mb;
          const fix = Math.max(0, min - d - .4) * .45 / sum;
          a.x -= nx * fix * ma; a.y -= ny * fix * ma;
          b.x += nx * fix * mb; b.y += ny * fix * mb;
          if (ny > .5) a.ground = clock;
          if (ny < -.5) b.ground = clock;
          const speed = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (speed >= 0) continue;
          const kick = -speed * (speed < -90 ? 1.4 : 1) / sum;
          a.vx -= nx * kick * ma; a.vy -= ny * kick * ma;
          b.vx += nx * kick * mb; b.vy += ny * kick * mb;
          if (!pass) {
            const slip = (b.vx - a.vx) * -ny + (b.vy - a.vy) * nx;
            a.w += slip * .012; b.w += slip * .012;
            thud(a, -speed); thud(b, -speed);
          }
        }
      }
      for (const t of live) {
        if (t === held) continue;
        const z = zones[t.zone];
        if (t.x < left + R) push(t, 1, 0, left + R - t.x);
        if (t.x > right - R) push(t, -1, 0, t.x - right + R);
        if (t.loose && t.y < z.floor - R * 5) continue;
        for (const s of z.solid) {
          const px = clamp(t.x, s.l, s.r), py = clamp(t.y, s.t, s.b), dx = t.x - px, dy = t.y - py, d = Math.hypot(dx, dy);
          if (d >= R) continue;
          if (d > .01) push(t, dx / d, dy / d, R - d);
          else if (s.t < -1000) push(t, s.wall ? -1 : 1, 0, 3);
          else push(t, 0, -1, 3);
        }
        if (t.y > z.floor - R) {
          push(t, 0, -1, t.y - z.floor + R);
          t.loose = false;
        }
      }
    }
    for (const t of toys) if (t.loose && t.ground === clock) t.loose = false;
    if (clock > nextPlay) play();
  };

  const draw = () => {
    for (const t of toys) {
      if (!t.born) continue;
      const q = clamp(t.q, -.22, .22);
      t.toy.style.transform = `translate(${(t.x - R).toFixed(1)}px, ${(t.y - R).toFixed(1)}px)`;
      t.art.style.transform = `translateY(${(q * R).toFixed(1)}px) scale(${(1 + q * .8).toFixed(3)}, ${(1 - q).toFixed(3)}) rotate(${t.a.toFixed(3)}rad)`;
      const loud = t === held || t === over || t.talk > clock;
      t.toy.classList.toggle('say', loud);
      const x = clamp(t.x - t.tipW / 2, 6, view.clientWidth - t.tipW - 6) - t.x + R;
      t.tip.style.transform = `translate(${x.toFixed(1)}px, ${t.y - R - view.scrollTop < 28 ? R * 2 + 4 : -25}px)`;
    }
  };

  const tick = now => {
    frame = requestAnimationFrame(tick);
    debt = Math.min(debt + (now - last) / 1000, DT * 6);
    last = now;
    if (held) aim();
    while (debt >= DT) { step(); debt -= DT; }
    draw();
  };

  document.querySelector('.open').addEventListener('click', () => {
    kit.classList.toggle('roam', !still.matches);
    cancelAnimationFrame(frame);
    frame = 0;
    if (still.matches) return;
    deal();
    last = performance.now();
    frame = requestAnimationFrame(tick);
  });
  drawer.addEventListener('close', () => { cancelAnimationFrame(frame); frame = 0; held = over = null; });
  const refit = () => { if (frame) measure(); };
  new ResizeObserver(refit).observe(view);
  document.fonts?.ready.then(refit);

  let point = null;
  const aim = () => {
    if (!held.moved) return;
    const base = view.getBoundingClientRect();
    held.toX = clamp(point.x - base.left, left + R, right - R);
    held.toY = clamp(point.y - base.top + view.scrollTop, R, bottom - R);
  };
  for (const t of toys) {
    t.toy.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') over = t; });
    t.toy.addEventListener('pointerleave', () => { if (over === t) over = null; });
    t.toy.addEventListener('pointerdown', e => {
      if (!frame || held || e.button) return;
      e.preventDefault();
      held = t;
      point = { x: e.clientX, y: e.clientY };
      Object.assign(t, { id: e.pointerId, fromX: e.clientX, fromY: e.clientY, moved: false, toX: t.x, toY: t.y, fly: false, loose: false });
      t.toy.setPointerCapture(e.pointerId);
    });
    t.toy.addEventListener('pointermove', e => {
      if (held !== t || e.pointerId !== t.id) return;
      point = { x: e.clientX, y: e.clientY };
      if (Math.hypot(e.clientX - t.fromX, e.clientY - t.fromY) > 5) t.moved = true;
    });
    const drop = e => {
      if (held !== t || e.pointerId !== t.id) return;
      held = null;
      say(t);
      if (t.moved) {
        t.vx *= .75;
        t.vy *= .75;
        t.loose = true;
        return;
      }
      if (e.type !== 'pointerup') return;
      hop(t, R * 4, t.x + rand(-R, R));
      t.w = Math.random() < .5 ? -22 : 22;
    };
    t.toy.addEventListener('pointerup', drop);
    t.toy.addEventListener('pointercancel', drop);
    t.el.querySelector('b').addEventListener('click', () => {
      if (!frame || t === held) return;
      const home = zones.findIndex((_, k) => view.querySelectorAll('section')[k].contains(kit));
      if (!t.born) {
        t.born = true;
        t.toy.classList.add('born');
      }
      if (t.zone === home && !t.fly) { hop(t, R * 4); say(t); return; }
      t.stay = clock + 5;
      const far = view.clientHeight * .8;
      t.y = clamp(t.y, zones[home].floor - far, zones[home].floor + far);
      travel(t, home);
    });
  }
})();
