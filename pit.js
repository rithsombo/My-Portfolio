(() => {
  const pit = document.querySelector('.kit');
  const drawer = document.querySelector('.drawer');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const G = 2300, DT = 1 / 120;
  const rand = (a, b) => a + Math.random() * (b - a);
  const toys = [...pit.children].map(el => ({ el, art: el.querySelector('i'), tag: el.querySelector('b'), x: 0, y: 0, vx: 0, vy: 0, a: 0, w: 0, q: 0, qv: 0, talk: 0, floor: 0, inside: false, tagW: 0 }));
  let W = 0, H = 0, R = 0, frame = 0, last = 0, debt = 0, clock = 0, nextPlay = 0, queue = [], held = null, over = null, ready = false;

  const measure = () => {
    W = pit.clientWidth;
    H = pit.clientHeight;
    R = Math.max(26, Math.min(40, W / 16.5));
    pit.style.setProperty('--toy', `${R * 2}px`);
    for (const t of toys) t.tagW = t.tag.offsetWidth;
  };

  const fill = () => {
    pit.classList.add('pit');
    measure();
    const order = toys.map((_, i) => i).sort(() => Math.random() - .5);
    const lanes = Math.max(1, Math.floor(W / (R * 2.3)));
    order.forEach((id, n) => {
      const t = toys[id];
      t.x = (n % lanes + .5) * W / lanes + rand(-6, 6);
      t.y = -R * 1.5 - Math.floor(n / lanes) * R * 3 - rand(0, R);
      t.vx = rand(-60, 60);
      t.vy = 0;
      t.a = rand(-.9, .9);
      t.w = t.q = t.qv = t.talk = t.floor = 0;
      t.turn = -Math.random();
      t.inside = false;
    });
    clock = debt = 0;
    nextPlay = 2.4;
    queue = [];
    ready = true;
  };

  const hit = (t, power) => { if (power > 170) t.qv += Math.min(power / 130, 5); };
  const free = t => t !== held && clock - t.floor < .08 && !toys.some(o => o !== t && o.y < t.y - R * .7 && Math.abs(o.x - t.x) < R * 1.1 && t.y - o.y < R * 2.4);
  const jump = (t, height, toX = t.x) => {
    const lift = Math.sqrt(2 * G * Math.min(height, Math.max(R, t.y - R * 1.2)));
    t.vy = -lift;
    t.vx = Math.max(-620, Math.min(620, (toX - t.x) / (2 * lift / G)));
    t.qv -= 3;
    t.floor = -1;
  };
  const say = (t, time = 1.5) => { t.talk = clock + time; t.turn = clock; };

  const play = () => {
    const waiting = toys.filter(o => o !== held).sort((a, b) => a.turn - b.turn);
    const able = waiting.filter(free);
    const buried = waiting[0];
    if (Math.random() < .6 && !free(buried) && clock - buried.floor < .1) {
      for (const o of toys) {
        const dx = o.x - buried.x;
        if (o === buried || o === held || o.y > buried.y - R * .5 || Math.abs(dx) > R * 2.6) continue;
        o.vy = -rand(620, 820);
        o.vx = (Math.sign(dx) || 1) * rand(160, 380);
        o.w += rand(-9, 9);
      }
      jump(buried, H * .62, buried.x + rand(-R, R));
      say(buried);
      nextPlay = clock + rand(.75, 1.15);
      return;
    }
    if (able.length < 2) return;
    const t = able[Math.floor(Math.random() * Math.min(2, able.length))];
    const near = able.filter(o => o !== t).sort((a, b) => Math.abs(a.x - t.x) - Math.abs(b.x - t.x));
    const roll = Math.random();
    if (roll < .32) {
      const o = near[Math.floor(Math.random() * near.length)];
      say(t);
      jump(t, H * rand(.35, .6), o.x);
    } else if (roll < .55) {
      const o = near[0], side = Math.sign(o.x - t.x) || 1;
      say(t);
      jump(t, R * .5);
      t.vx = side * rand(380, 560);
      t.w += side * 6;
    } else if (roll < .8) {
      const o = near.find(n => Math.abs(n.x - t.x) > R * 1.8) || near[0], mid = (t.x + o.x) / 2, up = H * rand(.3, .45);
      say(t);
      say(o);
      jump(t, up, mid + (mid - t.x));
      jump(o, up, mid + (mid - o.x));
    } else if (roll < .92) {
      say(t);
      jump(t, H * .45);
      t.w = rand(0, 1) < .5 ? -26 : 26;
    } else {
      [...able].sort((a, b) => a.x - b.x).forEach((o, i) => queue.push([clock + i * .09, o]));
      nextPlay = clock + 2;
      return;
    }
    nextPlay = clock + rand(.4, .95);
  };

  const step = () => {
    clock += DT;
    for (const t of toys) {
      if (t === held) {
        t.vx = Math.max(-2600, Math.min(2600, (t.toX - t.x) * 22));
        t.vy = Math.max(-2600, Math.min(2600, (t.toY - t.y) * 22));
      } else {
        t.vy += G * DT;
        t.vx *= .998;
      }
      const lean = Math.atan2(Math.sin(t.a), Math.cos(t.a));
      if (Math.abs(t.w) < 14) t.w += (-lean * 55 - t.w * 5) * DT;
      else t.w *= .988;
      t.x += t.vx * DT;
      t.y += t.vy * DT;
      t.a += t.w * DT;
      t.qv += (-t.q * 420 - t.qv * 17) * DT;
      t.q += t.qv * DT;
    }
    for (let pass = 0; pass < 5; pass++) {
      for (let i = 0; i < toys.length; i++) {
        const a = toys[i];
        for (let j = i + 1; j < toys.length; j++) {
          const b = toys[j], dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, min = R * 1.94;
          if (d2 >= min * min) continue;
          const d = Math.sqrt(d2) || .01, nx = d2 ? dx / d : 1, ny = dy / d;
          const ma = a === held ? 0 : 1, mb = b === held ? 0 : 1, sum = ma + mb;
          const fix = Math.max(0, min - d - .4) * .45 / sum;
          a.x -= nx * fix * ma; a.y -= ny * fix * ma;
          b.x += nx * fix * mb; b.y += ny * fix * mb;
          if (ny > .4) a.floor = clock;
          if (ny < -.4) b.floor = clock;
          const speed = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (speed >= 0) continue;
          const push = -speed * (speed < -90 ? 1.38 : 1) / sum;
          a.vx -= nx * push * ma; a.vy -= ny * push * ma;
          b.vx += nx * push * mb; b.vy += ny * push * mb;
          const slip = (b.vx - a.vx) * -ny + (b.vy - a.vy) * nx, rub = slip * .05;
          a.vx += -ny * rub * ma; a.vy += nx * rub * ma;
          b.vx -= -ny * rub * mb; b.vy -= nx * rub * mb;
          if (!pass) {
            a.w += slip * .012; b.w += slip * .012;
            hit(a, -speed); hit(b, -speed);
          }
        }
      }
      for (const t of toys) {
        if (t.x < R) { t.x = R; if (t.vx < 0) t.vx *= -.45; }
        if (t.x > W - R) { t.x = W - R; if (t.vx > 0) t.vx *= -.45; }
        if (t.y > H - R) {
          t.y = H - R;
          t.floor = clock;
          if (t.vy > 0) { if (!pass) hit(t, t.vy); t.vy = t.vy > 90 ? -t.vy * .38 : 0; }
          t.vx *= .985;
        }
        if (t.y > R) t.inside = true;
        if (t.inside && t.y < R) { t.y = R; if (t.vy < 0) t.vy *= -.3; }
      }
    }
    while (queue.length && queue[0][0] <= clock) {
      const t = queue.shift()[1];
      if (t !== held) jump(t, R * 1.5);
    }
    if (clock > nextPlay) play();
  };

  const draw = () => {
    for (const t of toys) {
      const q = Math.max(-.22, Math.min(.22, t.q));
      t.el.style.transform = `translate(${(t.x - R).toFixed(1)}px, ${(t.y - R).toFixed(1)}px)`;
      t.art.style.transform = `translateY(${(q * R).toFixed(1)}px) scale(${(1 + q * .8).toFixed(3)}, ${(1 - q).toFixed(3)}) rotate(${t.a.toFixed(3)}rad)`;
      const loud = t === held || t === over || t.talk > clock;
      t.el.classList.toggle('say', loud);
      if (!loud) continue;
      const left = Math.max(5, Math.min(W - t.tagW - 5, t.x - t.tagW / 2)) - t.x + R;
      const top = t.y - R < 30 ? R * 2 + 4 : -26;
      t.tag.style.transform = `translate(${left.toFixed(1)}px, ${top}px)`;
    }
  };

  const tick = now => {
    frame = requestAnimationFrame(tick);
    debt = Math.min(debt + (now - last) / 1000, DT * 6);
    last = now;
    while (debt >= DT) { step(); debt -= DT; }
    draw();
  };
  const stop = () => { cancelAnimationFrame(frame); frame = 0; };
  const start = () => {
    if (frame || still.matches) return;
    if (!ready) fill();
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  new IntersectionObserver(([e]) => e.isIntersecting ? start() : stop(), { root: drawer.querySelector('.scroll'), threshold: .15 }).observe(pit);
  new ResizeObserver(() => { if (ready && pit.clientWidth) measure(); }).observe(pit);
  document.querySelector('.open').addEventListener('click', () => pit.classList.toggle('pit', !still.matches));
  drawer.addEventListener('close', () => { stop(); ready = false; held = over = null; });

  const aim = e => {
    const box = pit.getBoundingClientRect();
    held.toX = Math.max(R, Math.min(W - R, e.clientX - box.left));
    held.toY = Math.max(R, Math.min(H - R, e.clientY - box.top));
  };
  for (const t of toys) {
    t.el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') over = t; });
    t.el.addEventListener('pointerleave', () => { if (over === t) over = null; });
    t.el.addEventListener('pointerdown', e => {
      if (!frame || held || e.button) return;
      e.preventDefault();
      held = t;
      t.id = e.pointerId;
      t.fromX = e.clientX;
      t.fromY = e.clientY;
      t.moved = false;
      t.toX = t.x;
      t.toY = t.y;
      t.el.setPointerCapture(e.pointerId);
    });
    t.el.addEventListener('pointermove', e => {
      if (held !== t || e.pointerId !== t.id) return;
      if (Math.hypot(e.clientX - t.fromX, e.clientY - t.fromY) > 5) t.moved = true;
      if (t.moved) aim(e);
    });
    const drop = e => {
      if (held !== t || e.pointerId !== t.id) return;
      held = null;
      say(t);
      if (t.moved) { t.vx *= .8; t.vy *= .8; return; }
      if (e.type !== 'pointerup') return;
      jump(t, H * .6, t.x + rand(-R, R));
      t.w = Math.random() < .5 ? -24 : 24;
    };
    t.el.addEventListener('pointerup', drop);
    t.el.addEventListener('pointercancel', drop);
  }
})();
