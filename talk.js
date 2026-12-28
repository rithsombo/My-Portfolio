(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const W = 706, H = 1064, PAD = 40;
  const touch = matchMedia('(hover: none)').matches;
  const crew = {
    frog: { box: [370, 45, 505, 150], left: [372, 78], right: [500, 120], says: ['We were just talking about you.', 'Act normal. They’re looking.', 'Breathe quieter.'] },
    banana: { box: [292, 150, 492, 290], left: [290, 200], right: [494, 185], says: [touch ? 'You hold your phone weird.' : 'You move your mouse weird.', 'No, keep staring. It’s not awkward.'] },
    duck: { box: [222, 246, 345, 340], left: [226, 285], right: [348, 300], says: ['Is that your real face?', 'You blinked first.', 'Don’t turn around.'] },
    database: { box: [235, 340, 383, 455], left: [234, 395], right: [386, 395], says: ['Saved that face. Forever.', 'I remember everything.'] },
    octopus: { box: [150, 455, 395, 585], left: [146, 520], right: [396, 520], says: ['Eight arms. Not one wave for you.', 'We all saw that.'] },
    server: { box: [219, 585, 440, 670], left: [217, 625], right: [443, 625], says: ['zzz… your tabs… so many tabs… zzz'] },
    pancakes: { box: [190, 670, 430, 800], left: [184, 735], right: [432, 735], says: ['You look hungry. It’s sad.', 'We voted. It wasn’t good.'] },
    monitor: { box: [150, 800, 450, 990], left: [152, 850], right: [450, 850], says: ['I can see you too, you know.', 'Is that your thinking face?'] },
  };
  const ouch = ['Did I say you could touch me?', 'Wash your hands first.', 'Bold of you.', 'I’m telling Rith.', 'Personal space?', 'You done?', 'That’s going in my diary.'];
  const mix = list => list.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]);

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.setAttribute('aria-hidden', 'true');
  document.body.append(bubble);
  let deck = [], pokes = [], hide = 0, next = 0, wait = 8500, shown = 0, lastWho = '';

  const frame = () => {
    const el = document.querySelector('canvas.stack');
    if (!el) return null;
    const box = el.getBoundingClientRect(), k = Math.min(box.height / H, box.width / W);
    return { k, x: box.left + (box.width - W * k) / 2, y: box.bottom - (H - PAD) * k };
  };
  const seat = (who, forced) => {
    const f = frame();
    if (!f) return null;
    const w = bubble.offsetWidth, h = bubble.offsetHeight;
    const busy = [...document.querySelectorAll('h1, .info > p > *, .info > p:first-child, nav a')].map(e => e.getBoundingClientRect());
    const spots = [0, -.5, .5, -1, 1, -1.6, 1.6].flatMap(slide => ['left', 'right'].map(side => {
      const [ax, ay] = crew[who][side];
      const x = f.x + ax * f.k + (side === 'left' ? -w - 12 : 12);
      const y = Math.max(8, Math.min(innerHeight - h - 8, f.y + ay * f.k - h * .6 + slide * h));
      const tail = Math.max(19, Math.min(h - 19, f.y + ay * f.k - y));
      const fits = x >= 8 && x + w <= innerWidth - 8;
      const clear = !busy.some(b => b.left < x + w + 6 && b.right > x - 6 && b.top < y + h + 6 && b.bottom > y - 6);
      return { side, x, y, tail, fits, clear };
    }));
    return spots.find(s => s.fits && s.clear) || (forced ? spots.find(s => s.fits) : null) || null;
  };
  const say = (who, line, forced) => {
    if (document.hidden || document.querySelector('dialog[open]')) return false;
    bubble.classList.remove('on');
    bubble.style.transition = 'none';
    bubble.textContent = line;
    bubble.style.width = '';
    bubble.style.scale = '1';
    const words = document.createRange(), trim = getComputedStyle(bubble);
    words.selectNodeContents(bubble);
    bubble.style.width = `${Math.ceil(words.getBoundingClientRect().width + parseFloat(trim.paddingLeft) * 2) + 1}px`;
    bubble.style.scale = '';
    const spot = seat(who, forced);
    if (!spot) return false;
    bubble.classList.toggle('right', spot.side === 'right');
    bubble.style.left = `${spot.x}px`;
    bubble.style.top = `${spot.y}px`;
    bubble.style.setProperty('--tail', `${spot.tail}px`);
    bubble.getBoundingClientRect();
    bubble.style.transition = '';
    bubble.classList.add('on');
    clearTimeout(hide);
    hide = setTimeout(() => bubble.classList.remove('on'), 1700 + line.length * 45);
    lastWho = who;
    return true;
  };
  const queue = ms => { clearTimeout(next); next = setTimeout(chat, ms); };
  const chat = () => {
    if (!deck.length) deck = mix(Object.entries(crew).flatMap(([who, c]) => c.says.map(line => [who, line])));
    for (let n = 0; n < deck.length; n++) {
      const [who, line] = deck[n];
      if (who === lastWho || !say(who, line)) continue;
      deck.splice(n, 1);
      shown++;
      break;
    }
    queue(wait + Math.min(shown, 8) * 1200 + Math.random() * 2500);
  };
  const find = e => {
    const f = frame();
    if (!f || !e.target.matches('canvas.stack')) return null;
    const x = (e.clientX - f.x) / f.k, y = (e.clientY - f.y) / f.k;
    return Object.keys(crew).find(who => { const [l, t, r, b] = crew[who].box; return x >= l && x <= r && y >= t && y <= b; });
  };

  addEventListener('pointerdown', e => {
    const who = find(e);
    if (!who) return;
    if (!pokes.length) pokes = mix(ouch);
    say(who, pokes.pop(), true);
    queue(wait);
  });
  addEventListener('pointermove', e => {
    if (e.target.matches?.('canvas.stack')) e.target.style.cursor = find(e) ? 'pointer' : '';
  }, { passive: true });
  addEventListener('hush', () => {
    bubble.classList.remove('on');
    clearTimeout(next);
    next = setTimeout(() => { say(mix(Object.keys(crew))[0], 'You still there?') || say('banana', 'You still there?') || say('frog', 'You still there?'); queue(wait); }, 1500);
  });
  addEventListener('resize', () => bubble.classList.remove('on'));
  addEventListener('look', () => bubble.classList.remove('on'));
  queue(3800);
})();
