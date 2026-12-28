(() => {
  const letters = [...document.querySelectorAll('h1 i')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const squish = (el, power) => {
    if (!el || el.getAnimations().length) return;
    const pose = (x, y) => ({ transform: `scale(${1 + x * power}, ${1 + y * power})` });
    el.animate([
      { ...pose(0, 0), easing: 'ease-out' },
      { ...pose(.2, -.34), offset: .18, easing: 'ease-in-out' },
      { ...pose(-.11, .17), offset: .42, easing: 'ease-in-out' },
      { ...pose(.06, -.08), offset: .64, easing: 'ease-in-out' },
      { ...pose(-.02, .03), offset: .83, easing: 'ease-in-out' },
      pose(0, 0),
    ], { duration: 620 });
  };
  letters.forEach((el, i) => {
    const poke = () => {
      if (still.matches) return;
      squish(el, 1);
      for (const near of [letters[i - 1], letters[i + 1]]) if (near?.parentElement === el.parentElement) squish(near, .3);
    };
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') poke(); });
    el.addEventListener('pointerdown', poke);
  });
})();
