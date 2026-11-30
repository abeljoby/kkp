const shell = document.querySelector<HTMLElement>('.lotus-shell');
if (shell) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 901px)');
  const hero = shell.querySelector<HTMLElement>('.lotus-hero')!;
  const unfold = shell.querySelector<HTMLElement>('.lotus-unfold')!;
  const photo = shell.querySelector<HTMLElement>('.lotus-photo-window')!;
  const serviceArt = shell.querySelector<HTMLElement>('.lotus-service-art')!;
  const needs = [...shell.querySelectorAll<HTMLDetailsElement>('[data-lotus-need]')];
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  // Sample four Bézier curves so the petal stays smooth at large screen sizes.
  // Matching perimeter points unfold into a rectangle without changing scroll input.
  const curves = [
    [[50,3],[58,24],[78,38],[78,57]],
    [[78,57],[78,78],[65,94],[50,94]],
    [[50,94],[35,94],[22,78],[22,57]],
    [[22,57],[22,38],[42,24],[50,3]],
  ];
  const corners = [[50,0],[100,0],[100,50],[100,100],[50,100],[0,100],[0,50],[0,0],[50,0]];
  const petal: number[][] = [];
  const full: number[][] = [];
  curves.forEach((curve, quadrant) => {
    for (let step = 0; step < 24; step++) {
      const t = step / 24;
      const u = 1 - t;
      petal.push([0,1].map((axis) => u ** 3 * curve[0][axis] + 3 * u ** 2 * t * curve[1][axis] + 3 * u * t ** 2 * curve[2][axis] + t ** 3 * curve[3][axis]));
      const edge = quadrant * 2 + Math.floor(t * 2);
      const along = (t * 2) % 1;
      full.push([0,1].map((axis) => corners[edge][axis] + (corners[edge + 1][axis] - corners[edge][axis]) * along));
    }
  });
  let frame = 0;
  let active = false;
  function render() {
    frame = 0;
    if (shell!.hidden || document.hidden) return;
    const motion = !reduced.matches && desktop.matches;
    shell!.classList.toggle('lotus-motion', motion);
    if (!motion) {
      shell!.style.removeProperty('--hero-progress');
      shell!.style.removeProperty('--unfold-progress');
      photo.style.removeProperty('clip-path');
      return;
    }
    const heroRect = hero.getBoundingClientRect();
    shell!.style.setProperty('--hero-progress', String(clamp(-heroRect.top / heroRect.height)));
    const rect = unfold.getBoundingClientRect();
    const progress = clamp(-rect.top / Math.max(1, rect.height - innerHeight));
    shell!.style.setProperty('--unfold-progress', String(progress));
    const eased = progress * progress * (3 - 2 * progress);
    photo.style.clipPath = `polygon(${petal.map(([x,y], i) => `${(x + (full[i][0] - x) * eased).toFixed(3)}% ${(y + (full[i][1] - y) * eased).toFixed(3)}%`).join(',')})`;
  }
  function schedule() {
    if (!frame && active) frame = requestAnimationFrame(render);
  }
  function visibility() {
    active = !shell!.hidden;
    shell!.classList.toggle('is-lotus-active', active);
    if (active) schedule();
    else if (frame) { cancelAnimationFrame(frame); frame = 0; }
  }
  new MutationObserver(visibility).observe(shell, { attributes: true, attributeFilter: ['hidden'] });
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule, { passive: true });
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', schedule);
  desktop.addEventListener('change', schedule);
  visibility();

  function highlight(index: number) {
    serviceArt.querySelectorAll<SVGGElement>('[data-petal-group]').forEach((petal) => petal.classList.toggle('is-highlighted', Number(petal.dataset.petalGroup) === index));
    serviceArt.querySelectorAll<HTMLElement>('[data-lotus-image]').forEach((image) => { image.hidden = Number(image.dataset.lotusImage) !== index; });
  }
  const restore = () => highlight(Number(needs.find((need) => need.open)?.dataset.lotusNeed ?? 0));
  needs.forEach((need, index) => {
    need.addEventListener('toggle', () => { if (need.open) highlight(index); });
    need.querySelector('summary')?.addEventListener('pointerenter', () => highlight(index));
    need.addEventListener('pointerleave', restore);
    need.addEventListener('focusin', () => highlight(index));
    need.addEventListener('focusout', (event) => { if (!need.contains(event.relatedTarget as Node | null)) restore(); });
  });
  restore();
  const contact = shell.querySelector<HTMLElement>('.lotus-contact-art')!;
  new IntersectionObserver(([entry]) => contact.classList.toggle('is-assembled', entry.isIntersecting), { threshold: .3 }).observe(contact);
}
