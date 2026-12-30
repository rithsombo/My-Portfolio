(() => {
  const drawer = document.querySelector('.drawer');
  const header = drawer.querySelector('header');
  const sheet = matchMedia('(max-aspect-ratio: 23/20)');
  let drag = null;

  const open = document.querySelector('.open');
  let tapped = false;
  open.addEventListener('click', e => {
    tapped = e.detail > 0;
    drawer.showModal();
    drawer.querySelector('.scroll').scrollTop = 0;
    const x = sheet.matches ? innerWidth / 2 : drawer.offsetWidth / 2;
    const y = sheet.matches ? innerHeight : innerHeight / 2;
    dispatchEvent(new CustomEvent('look', { detail: { x, y } }));
  });

  drawer.querySelector('.close').addEventListener('click', () => drawer.close());
  drawer.addEventListener('close', () => open.classList.toggle('quiet', tapped));
  open.addEventListener('blur', () => { if (!drawer.open) open.classList.remove('quiet'); });

  drawer.addEventListener('click', e => {
    if (e.target !== drawer) return;
    const box = drawer.getBoundingClientRect();
    const inside = e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
    if (!inside) drawer.close();
  });

  header.addEventListener('pointerdown', e => {
    if (!sheet.matches || drag || e.button || e.target.closest('button')) return;
    drag = { id: e.pointerId, from: e.clientY, y: 0, lastY: e.clientY, lastT: e.timeStamp, speed: 0 };
    header.setPointerCapture(e.pointerId);
    drawer.classList.add('dragging');
  });

  header.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const moved = e.clientY - drag.from;
    drag.y = moved > 0 ? moved : 0;
    const dt = e.timeStamp - drag.lastT;
    if (dt > 0) drag.speed = (e.clientY - drag.lastY) / dt;
    drag.lastY = e.clientY;
    drag.lastT = e.timeStamp;
    drawer.style.transform = `translateY(${drag.y}px)`;
  });

  const release = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const { y, speed, lastT } = drag;
    const flicked = speed > .5 && e.timeStamp - lastT < 80;
    drag = null;
    drawer.getBoundingClientRect();
    drawer.classList.remove('dragging');
    if (e.type === 'pointerup' && (flicked || y > drawer.offsetHeight * .3)) drawer.close();
    drawer.style.transform = '';
  };
  header.addEventListener('pointerup', release);
  header.addEventListener('pointercancel', release);

  const pals = drawer.querySelectorAll('.pal');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const watcher = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) e.target.classList.add('up');
  }, { root: drawer.querySelector('.scroll') });
  pals.forEach(pal => {
    watcher.observe(pal);
    pal.addEventListener('click', () => {
      if (still.matches) return;
      const spin = Math.random() < .3 ? 360 : 0;
      pal.animate([
        { transform: 'scale(1.18, .78)', offset: .14 },
        { transform: `translateY(-2.2rem) rotate(${spin / 2 - 6}deg) scale(.94, 1.08)`, offset: .45 },
        { transform: `rotate(${spin}deg) scale(1.14, .84)`, offset: .78 },
        { transform: `rotate(${spin}deg)` },
      ], { duration: 620, easing: 'ease-out' });
    });
  });
  drawer.addEventListener('close', () => pals.forEach(pal => pal.classList.remove('up')));
})();
