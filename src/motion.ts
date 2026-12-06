export function initMotion() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches || !('IntersectionObserver' in window) || !('animate' in Element.prototype)) return;

  const play = (element: HTMLElement, shift: number, delay: number) => element.animate([
    { opacity: .22, translate: `0 ${shift}px` },
    { opacity: 1, translate: '0 0' }
  ], { duration: 560, delay, fill: 'backwards', easing: 'cubic-bezier(.2,.7,.2,1)' });

  const stop = new Set<Animation>();
  const remember = (animation: Animation) => {
    stop.add(animation);
    animation.addEventListener('finish', () => stop.delete(animation), { once: true });
    animation.addEventListener('cancel', () => stop.delete(animation), { once: true });
  };

  document.querySelectorAll<HTMLElement>('[data-intro]').forEach((element, i) => {
    if (element.getBoundingClientRect().bottom > 0) remember(play(element, 16, i * 85));
  });

  const observer = new IntersectionObserver(entries => {
    let nextDelay = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting || !(entry.target instanceof HTMLElement)) continue;
      observer.unobserve(entry.target);
      if (entry.target.matches(':focus-within')) continue;
      remember(play(entry.target, 22, nextDelay));
      nextDelay = Math.min(nextDelay + 42, 126);
    }
  }, { threshold: .12 });
  document.querySelectorAll<HTMLElement>('[data-reveal]').forEach(element => {
    if (element.hidden || element.getBoundingClientRect().top >= innerHeight) observer.observe(element);
  });
  reduced.addEventListener('change', () => {
    if (!reduced.matches) return;
    observer.disconnect();
    for (const animation of stop) animation.cancel();
  });
}
