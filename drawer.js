(() => {
  const drawer = document.querySelector('.drawer');
  const header = drawer.querySelector('header');
  const sheet = matchMedia('(max-aspect-ratio: 23/20)');
  let drag = null;

  document.querySelector('.open').addEventListener('click', () => {
    drawer.showModal();
    drawer.querySelector('.scroll').scrollTop = 0;
    const x = sheet.matches ? innerWidth / 2 : drawer.offsetWidth / 2;
    const y = sheet.matches ? innerHeight : innerHeight / 2;
    dispatchEvent(new CustomEvent('look', { detail: { x, y } }));
  });

  drawer.querySelector('.close').addEventListener('click', () => drawer.close());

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
})();
