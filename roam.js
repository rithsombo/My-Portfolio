(() => {
  const drawer = document.querySelector('.drawer');
  const view = drawer.querySelector('.scroll');
  const kit = drawer.querySelector('.kit');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const G = 2000, DT = 1 / 120;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const layer = document.createElement('div');
  layer.className = 'layer';
  layer.setAttribute('aria-hidden', 'true');
  view.append(layer);
  const toys = [...kit.children].map(el => {
    const toy = document.createElement('span');
    const art = el.querySelector('i').cloneNode();
    const tip = document.createElement('span');
    toy.className = 'toy';
    toy.style.cssText = el.style.cssText;
    tip.className = 'tip';
    tip.textContent = el.textContent;
    toy.append(art, tip);
    layer.append(toy);
    return { el, toy, art, tip };
  });
  let lines = [], words = [], width = 0, bottom = 0, R = 0, frame = 0, last = 0, debt = 0, clock = 0, nextPlay = 0, held = null, over = null;

  const measure = () => {
    const base = view.getBoundingClientRect(), dy = view.scrollTop - base.top;
    const place = q => ({ l: q.left - base.left, r: q.right - base.left, t: q.top + dy, b: q.bottom + dy });
    width = view.clientWidth;
    R = width < 480 ? 20 : 23;
    drawer.style.setProperty('--toy', `${R * 2}px`);
    words = [];
    for (const e of view.querySelectorAll('h3, h4, p, .kit b')) {
      const range = document.createRange();
      range.selectNodeContents(e);
      for (const q of range.getClientRects()) {
        if (q.width < 2) continue;
        const w = place(q), tall = w.b - w.t;
        w.t += tall * .13;
        w.b -= tall * .1;
        w.kit = kit.parentElement.contains(e);
        const same = words.find(o => Math.abs(o.t - w.t) < 3 && w.l - o.r < 14 && o.l - w.r < 14);
        if (same) {
          same.l = Math.min(same.l, w.l);
          same.r = Math.max(same.r, w.r);
        } else words.push(w);
      }
    }
    const solid = [...words, ...[...view.querySelectorAll('.pal, .now svg')].map(e => {
      const q = place(e.getBoundingClientRect()), size = e.offsetWidth || q.r - q.l;
      if (e.matches('.pal')) return { l: (q.l + q.r) / 2 - size / 2 + 6, r: (q.l + q.r) / 2 + size / 2, t: q.b - size + 8, b: q.b };
      return q;
    })];
    lines = [];
    for (const w of words) {
      if (w.t < R * 2) continue;
      const y = w.t - R;
      let from = null;
      const end = x => {
        if (from !== null && x - from > 8) lines.push({ y, l: from, r: x, kit: w.kit, word: w });
        from = null;
      };
      const first = Math.max(R, w.l + 4), stop = Math.min(width - R, w.r - 4);
      for (let x = first; x <= stop; x += 2) {
        const clear = solid.every(o => {
          if (o === w) return true;
          return o.l >= x + R + 4 || o.r <= x - R - 4 || o.t >= y + R - 1 || o.b <= y - R - 3;
        });
        if (clear) from ??= x;
        else end(x - 2);
      }
      end(stop);
    }
    lines.sort((a, b) => a.y - b.y);
    const tail = view.lastElementChild === layer ? layer.previousElementSibling : view.lastElementChild;
    bottom = place(tail.getBoundingClientRect()).b + parseFloat(getComputedStyle(view).paddingBottom);
    layer.style.height = `${bottom}px`;
    for (const t of toys) {
      t.tipW = t.tip.offsetWidth;
      if (!t.on) continue;
      const gap = l => Math.abs(l.y - t.y) + Math.abs(t.x - clamp(t.x, l.l, l.r));
      t.on = lines.reduce((a, b) => gap(b) < gap(a) ? b : a, lines[0]) || null;
      if (!t.on) continue;
      t.x = clamp(t.x, t.on.l, t.on.r);
      t.y = t.on.y;
      t.zone = { line: t.on, x: t.x };
    }
  };

  const inView = (y, pad = 0) => y > view.scrollTop + pad && y < view.scrollTop + view.clientHeight - pad;
  const spotOn = (line, me, gap = R * 2.35) => {
    for (let n = 0; n < 7; n++) {
      const x = rand(line.l, line.r);
      if (!toys.some(o => o !== me && o.zone && Math.hypot((o.fly || !o.born ? o.zone.x : o.x) - x, (o.fly || !o.born ? o.zone.line.y : o.y) - line.y) < gap)) return { line, x };
    }
    return null;
  };
  const pick = (list, me) => {
    const mixed = [...list].sort(() => Math.random() - .5);
    for (const line of mixed) {
      const spot = spotOn(line, me);
      if (spot) return spot;
    }
    return null;
  };
  const enter = (t, spot, wait) => {
    Object.assign(t, { zone: spot, x: spot.x, y: spot.line.y, vx: 0, vy: 0, a: 0, w: 0, q: 0, qv: 0, ground: -1, on: null, fly: false, born: false, walk: 0, soft: true, wait });
    t.toy.classList.remove('born', 'say');
  };

  const deal = () => {
    for (const t of toys) t.zone = t.on = null;
    measure();
    const parts = 7, bands = Array.from({ length: parts }, (_, k) => lines.filter(l => Math.min(parts - 1, Math.floor(l.y / bottom * parts)) === k));
    [...toys].sort(() => Math.random() - .5).forEach((t, i) => {
      const spot = pick(bands[i % parts], t) || pick(lines, t) || { line: lines[i % lines.length], x: lines[i % lines.length].l };
      Object.assign(t, { talk: 0, stay: 0, turn: -Math.random(), beat: rand(0, 6) });
      enter(t, spot, .3 + Math.floor(i / parts) * .14 + rand(0, .14));
    });
    clock = debt = 0;
    nextPlay = 2.2;
  };

  const say = (t, time = 1.4) => { t.talk = clock + time; t.turn = clock; };
  const hop = (t, height, toX = t.x) => {
    const lift = Math.sqrt(2 * G * height);
    t.vy = -lift;
    t.vx = clamp((toX - t.x) * G / (2 * lift), -520, 520);
    t.qv -= 3;
    t.ground = -1;
    t.on = null;
    t.walk = 0;
    t.soft = false;
  };
  const travel = (t, spot, lift = 2) => {
    const land = spot.line.y, peak = Math.min(t.y, land) - R * lift;
    const up = Math.sqrt(2 * (t.y - peak) / G), down = Math.sqrt(2 * (land - peak) / G);
    t.vy = -G * up;
    t.vx = (spot.x - t.x) / (up + down);
    t.w = lift < 1 ? 0 : Math.random() < .5 ? -15 : 15;
    t.qv -= lift * 2;
    t.zone = spot;
    t.fly = true;
    t.walk = 0;
    t.soft = false;
    t.on = null;
    t.ground = -1;
    if (lift > 1) say(t, up + down + .5);
  };

  const under = (t, side) => {
    const line = t.on, x = side < 0 ? line.word.l - R - 6 : line.word.r + R + 6;
    if ((side < 0 ? line.l - line.word.l : line.word.r - line.r) > 7 || x < R || x > width - R) return null;
    const next = lines.find(l => l.y > line.y + 4 && x >= l.l && x <= l.r);
    if (!next || toys.some(o => o !== t && o.born && Math.abs(o.x - x) < R * 2.4 && o.y > line.y - R && o.y < next.y + R)) return null;
    const crossed = words.some(w => w !== line.word && w !== next.word && w.b > line.y - R * 1.6 && w.t < next.y + R - 1 && x > w.l - R - 3 && x < w.r + R + 3);
    return crossed ? null : { x, line: next };
  };

  const stroll = t => {
    if (!t.on || t === held) { t.walk = 0; return; }
    if (clock > t.until) { t.walk = 0; return; }
    const ahead = toys.some(o => o !== t && o.born && Math.abs(o.y - t.y) < R && (o.x - t.x) * t.walk > 0 && Math.abs(o.x - t.x) < R * 2.5);
    if (ahead) t.walk *= -1;
    else if (t.walk < 0 ? t.x <= t.on.l + 1 : t.x >= t.on.r - 1) {
      const way = Math.random() < .6 && under(t, t.walk);
      if (way) return travel(t, way, .5);
      t.walk *= -1;
    }
    t.vx = t.walk * 26;
  };

  const play = () => {
    nextPlay = clock + rand(1.8, 3.4);
    if (toys.filter(t => t.walk && inView(t.y)).length > 1) return;
    const ready = toys.filter(t => t.born && t.on && !t.walk && t !== held && t !== over && clock > t.stay && inView(t.y, R) && t.on.r - t.on.l > R * 1.5).sort((a, b) => a.turn - b.turn);
    if (!ready.length) return;
    const t = ready[Math.floor(Math.random() * Math.min(3, ready.length))];
    t.turn = clock;
    t.walk = t.x - t.on.l > t.on.r - t.x ? -1 : 1;
    t.until = clock + rand(4, 8);
  };

  const thud = (t, power) => { if (power > 150) t.qv += Math.min(power / 130, 5); };
  const settle = (t, line) => {
    if (t.vy > 150) thud(t, t.vy);
    t.y = line.y;
    t.ground = clock;
    t.fly = false;
    t.zone = { line, x: t.x };
    if (t.vy > 260) {
      t.vy *= -.3;
      t.vx *= .5;
      t.on = null;
    } else {
      t.vy = 0;
      t.on = line;
    }
  };

  const step = () => {
    clock += DT;
    for (const t of toys) {
      if (!t.born) {
        if (inView(t.zone.line.y, 12)) t.wait -= DT;
        if (t.wait > 0) continue;
        t.born = true;
        t.toy.classList.add('born');
      }
      if (t === held) {
        t.vx = clamp((t.toX - t.x) * 22, -2600, 2600);
        t.vy = clamp((t.toY - t.y) * 22, -2600, 2600);
      } else {
        if (t.walk) stroll(t);
        if (t.on && (t.x < t.on.l - 2 || t.x > t.on.r + 2)) t.on = null;
        if (t.on) {
          t.vy = 0;
          t.y = t.on.y;
          if (!t.walk) t.vx *= .965;
          t.ground = clock;
        } else if (t.soft) {
          t.vy = Math.min(t.vy + 700 * DT, 170);
          t.vx *= .97;
        } else t.vy += G * DT;
      }
      const lean = Math.atan2(Math.sin(t.a), Math.cos(t.a));
      if (t.walk && t.on) {
        t.a = lean + (Math.sin(clock * 8) * .13 - lean) * .08;
        t.w = 0;
      } else if (Math.abs(t.w) < 12) t.w += (-lean * 60 - t.w * 6) * DT;
      else t.w *= .988;
      const was = t.y;
      t.x += t.vx * DT;
      t.y += t.vy * DT;
      if (t.fly) {
        if (t.vy > 0 && t.y >= t.zone.line.y) {
          t.x = t.zone.x;
          t.vx = 0;
          settle(t, t.zone.line);
        }
      } else if (t !== held && !t.on && t.vy > 0) {
        const line = lines.find(l => l.y >= was - .5 && l.y <= t.y && t.x >= l.l && t.x <= l.r);
        if (line) settle(t, line);
      }
      if (t !== held && t.y > bottom + R) {
        const spot = pick(lines.filter(l => inView(l.y, R)), t) || pick(lines, t);
        if (spot) enter(t, spot, .5);
        continue;
      }
      t.a += t.w * DT;
      t.qv += (-t.q * 420 - t.qv * 17) * DT;
      t.q += t.qv * DT;
    }
    const live = toys.filter(t => t.born && !t.fly);
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < live.length; i++) {
        const a = live[i];
        for (let j = i + 1; j < live.length; j++) {
          const b = live[j];
          const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, min = R * 2.1;
          if (d2 >= min * min) continue;
          const d = Math.sqrt(d2) || .01, nx = d2 ? dx / d : 1, ny = dy / d;
          const ma = a === held ? 0 : 1, mb = b === held ? 0 : 1, sum = ma + mb;
          const fix = Math.max(0, min - d - .4) * .45 / sum;
          a.x -= nx * fix * ma; a.y -= ny * fix * ma;
          b.x += nx * fix * mb; b.y += ny * fix * mb;
          if (!a.on && a !== held && ny > .5) a.vx += dx > 0 ? -7 : 7;
          if (!b.on && b !== held && ny < -.5) b.vx += dx > 0 ? 7 : -7;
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
        if (t.on) {
          t.y = t.on.y;
          if (Math.abs(t.vx) < 150) t.x = clamp(t.x, t.on.l, t.on.r);
        }
        if (t.x < R) { t.x = R; if (t.vx < 0) t.vx *= -.4; }
        if (t.x > width - R) { t.x = width - R; if (t.vx > 0) t.vx *= -.4; }
      }
    }
    if (clock > nextPlay) play();
  };

  const draw = () => {
    for (const t of toys) {
      if (!t.born) continue;
      const q = clamp(t.q, -.22, .22) + (t.on ? Math.sin(clock * 2.1 + t.beat) * .014 : 0);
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
    view.classList.toggle('roaming', !still.matches);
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
    held.toX = clamp(point.x - base.left, R, width - R);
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
      Object.assign(t, { id: e.pointerId, fromX: e.clientX, fromY: e.clientY, moved: false, toX: t.x, toY: t.y, fly: false, on: null, walk: 0, soft: false });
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
        return;
      }
      if (e.type !== 'pointerup') return;
      hop(t, R * 3);
      t.w = Math.random() < .5 ? -22 : 22;
    };
    t.toy.addEventListener('pointerup', drop);
    t.toy.addEventListener('pointercancel', drop);
    t.el.querySelector('b').addEventListener('click', () => {
      if (!frame || t === held) return;
      const near = lines.filter(l => l.kit);
      if (!near.length) return;
      if (!t.born) {
        t.born = true;
        t.toy.classList.add('born');
      }
      t.stay = clock + 5;
      if (t.on?.kit) { hop(t, R * 2.4); say(t); return; }
      const line = near[0], far = view.clientHeight * .8;
      t.y = clamp(t.y, line.y - far, line.y + far);
      travel(t, pick(near, t) || { line, x: rand(line.l, line.r) });
    });
  }
})();
