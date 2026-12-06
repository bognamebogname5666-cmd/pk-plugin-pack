import { required } from './dom';

const easing = 'cubic-bezier(.19,.74,.24,1)';

export function initMotion() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const header = required('.site-header');
  const locations = Array.from(header.querySelectorAll<HTMLAnchorElement>('[data-section-link]')).map(link => ({
    link,
    section: required<HTMLElement>(link.hash)
  })).reverse();
  let scrollFrame = 0;
  let activeLink: HTMLAnchorElement | undefined;
  const syncPosition = () => {
    scrollFrame = 0;
    const beyond = scrollY > 12;
    header.classList.toggle('has-scrolled', beyond);
    if (!reduced.matches) {
      const limit = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const position = Math.min(100, Math.max(0, scrollY * 100 / limit));
      header.style.setProperty('--read-progress', `${position}%`);
    }
    const threshold = header.offsetHeight + 112;
    const current = locations.find(item => item.section.getBoundingClientRect().top <= threshold)?.link;
    if (activeLink !== current) {
      activeLink?.removeAttribute('aria-current');
      current?.setAttribute('aria-current', 'location');
      activeLink = current;
    }
  };
  const schedule = () => { if (!scrollFrame) scrollFrame = requestAnimationFrame(syncPosition); };
  window.addEventListener('scroll', schedule, { passive: true });
  new ResizeObserver(schedule).observe(document.body);
  schedule();

  const motions = new Set<Animation>();
  const remember = (animation: Animation) => {
    motions.add(animation);
    animation.addEventListener('finish', () => motions.delete(animation), { once: true });
    animation.addEventListener('cancel', () => motions.delete(animation), { once: true });
  };

  const observer = new IntersectionObserver(entries => {
    let delay = 0;
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting || !(target instanceof HTMLElement)) continue;
      observer.unobserve(target);
      if (reduced.matches || target.matches(':focus-within')) continue;
      const style = target.dataset.reveal;
      remember(target.animate([
        { opacity: .25, translate: style === 'side' ? '-21px 11px' : '0 26px', scale: style === 'lift' ? .975 : 1 },
        { opacity: 1, translate: '0 0', scale: 1 }
      ], { duration: 640, delay, fill: 'backwards', easing }));
      delay = Math.min(delay + 45, 145);
    }
  }, { threshold: .1 });

  if (!reduced.matches) {
    document.querySelectorAll<HTMLElement>('[data-intro]').forEach((item, index) => {
      const style = item.dataset.intro;
      if (item.getBoundingClientRect().bottom <= 0) return;
      if (style === 'line') {
        remember(item.animate([
          { opacity: 0, clipPath: 'inset(100% -8% -24%)', translate: '0 26px' },
          { opacity: 1, clipPath: 'inset(-15% -8% -25%)', translate: '0 0' }
        ], { duration: 760, delay: index * 78, fill: 'backwards', easing }));
        return;
      }
      remember(item.animate([
        { opacity: .08, translate: style === 'rack' ? '21px 20px' : '0 16px', scale: style === 'rack' ? .968 : 1 },
        { opacity: 1, translate: '0 0', scale: 1 }
      ], { duration: style === 'rack' ? 850 : 610, delay: index * 57, fill: 'backwards', easing }));
    });
    document.querySelectorAll<HTMLElement>('[data-reveal]').forEach(element => {
      if (element.hidden || element.getBoundingClientRect().top >= innerHeight - 40) observer.observe(element);
    });
  }

  let depth: HTMLElement | null = null;
  let pointerFrame = 0;
  let pointerX = 0;
  let pointerY = 0;
  function resetDepth() {
    if (!depth) return;
    depth.style.removeProperty('--lean-x');
    depth.style.removeProperty('--lean-y');
    depth.style.removeProperty('--spot-x');
    depth.style.removeProperty('--spot-y');
    depth = null;
  }
  document.addEventListener('pointermove', event => {
    if (reduced.matches || !finePointer.matches || event.pointerType !== 'mouse' || !(event.target instanceof Element)) return;
    const surface = event.target.closest<HTMLElement>('[data-depth], .plugin-open');
    if (surface !== depth) {
      resetDepth();
      depth = surface;
    }
    if (!depth) return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (pointerFrame) return;
    pointerFrame = requestAnimationFrame(() => {
      pointerFrame = 0;
      if (!depth) return;
      const { left, top, width, height } = depth.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (pointerX - left) / width));
      const y = Math.min(1, Math.max(0, (pointerY - top) / height));
      depth.style.setProperty('--lean-x', `${(x - .5) * 9}deg`);
      depth.style.setProperty('--lean-y', `${(.5 - y) * 7}deg`);
      depth.style.setProperty('--spot-x', `${x * 100}%`);
      depth.style.setProperty('--spot-y', `${y * 100}%`);
    });
  }, { passive: true });
  document.addEventListener('click', event => {
    if (reduced.matches || !(event.target instanceof Element)) return;
    const control = event.target.closest<HTMLElement>('.button, .hero-scenes button, .route-link, .filters button, .demo-tabs button, .demo-variants button, .play-button, .menu-toggle');
    if (!control) return;
    for (const motion of control.getAnimations()) {
      if (motion.id === 'control-response') motion.cancel();
    }
    remember(control.animate([
      { scale: .97 },
      { scale: 1.035, offset: .47 },
      { scale: 1 }
    ], { id: 'control-response', duration: 280, easing }));
  });
  window.addEventListener('pointerleave', resetDepth);
  window.addEventListener('blur', resetDepth);
  reduced.addEventListener('change', () => {
    schedule();
    if (!reduced.matches) return;
    observer.disconnect();
    resetDepth();
    for (const animation of motions) animation.cancel();
  });
}
