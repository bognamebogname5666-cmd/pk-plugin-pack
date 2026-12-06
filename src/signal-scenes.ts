import { required } from './dom';

const bell = (value: number, center: number, spread: number) => Math.exp(-(((value - center) / spread) ** 2));

const scenes = {
  contour: {
    name: 'PK Contour',
    type: 'параметрический эквалайзер',
    size: [1352, 761],
    colors: ['#b66bff', '#dcc4ff', '#e8fa97'],
    shape: (x: number, depth: number, phase: number) =>
      .48 * bell(x, .17 + depth * .13, .10) -
      .32 * bell(x, .43 + depth * .12, .13) +
      (.93 + .06 * Math.sin(phase)) * bell(x, .74 - depth * .12, .105) +
      .3 * bell(x, .98 - depth * .11, .10)
  },
  tame: {
    name: 'PK Tame',
    type: 'подавитель резонансов',
    size: [1252, 737],
    colors: ['#f5b080', '#ffcf90', '#e4ec9a'],
    shape: (x: number, depth: number, phase: number) =>
      (.55 + .36 * depth) * bell(x, .31 + .025 * Math.sin(phase), .059 + .09 * depth) +
      (.92 - .54 * depth) * bell(x, .62 - .03 * Math.sin(phase), .048 + .085 * depth) -
      .25 * bell(x, .89 - depth * .12, .12)
  },
  facet: {
    name: 'PK Facet',
    type: 'волновой синтезатор',
    size: [1302, 841],
    colors: ['#66e1c1', '#c0f4a7', '#ac91f5'],
    shape: (x: number, depth: number, phase: number) => {
      const t = (x - .02) * 9 - depth * .95 + Math.sin(phase * .65) * .22;
      return .52 * Math.sin(t) + (.1 + .2 * depth) * Math.sin(t * 2) + .1 * Math.sin(t * 3);
    }
  }
};

type Scene = keyof typeof scenes;

export function initSignalScenes() {
  const stage = required('#signal-stage');
  const canvas = required<HTMLCanvasElement>('#signal-art');
  const context = canvas.getContext('2d');
  const artwork = required<HTMLImageElement>('#signal-plugin');
  const caption = required('#signal-caption');
  const choices = required('#hero-scenes');
  const buttons = Array.from(choices.querySelectorAll<HTMLButtonElement>('[data-scene-choice]'));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let current: Scene = 'contour';
  let previous: Scene = current;
  let changed = 0;
  let sequence = 0;
  let frame = 0;
  let lastPaint = 0;
  let visible = true;
  let width = 0;
  let height = 0;
  let artworkMotion: Animation | undefined;

  function paint(now: number) {
    if (!context || !width || !height) return;
    const moving = !reduced.matches;
    const phase = moving ? now / 2600 : 0;
    const step = moving ? Math.min(1, (now - changed) / 580) : 1;
    const mix = 1 - (1 - step) ** 3;
    context.clearRect(0, 0, width, height);
    const ink = context.createLinearGradient(0, 0, width, 0);
    const colors = scenes[current].colors;
    ink.addColorStop(0, colors[0]);
    ink.addColorStop(.47, colors[1]);
    ink.addColorStop(1, colors[2]);
    context.strokeStyle = ink;
    const lineCount = width < 420 ? 31 : 47;
    for (let n = 0; n < lineCount; n++) {
      const depth = n / (lineCount - 1);
      context.beginPath();
      for (let sample = 0; sample <= 82; sample++) {
        const x = sample / 82;
        const old = scenes[previous].shape(x, depth, phase);
        const shape = step < 1 ? old + (scenes[current].shape(x, depth, phase) - old) * mix : scenes[current].shape(x, depth, phase);
        const lift = .36 + .66 * (1 - depth);
        const y = (.47 + depth * .43 - shape * .34 * lift + .035 * Math.sin(x * 7 + phase * .4)) * height;
        if (sample === 0) context.moveTo(-1, y);
        else context.lineTo(x * (width + 2) - 1, y);
      }
      context.lineWidth = n % 10 === 0 ? 1.3 : .85;
      context.globalAlpha = .42 + .42 * (1 - depth);
      context.stroke();
    }
    context.globalAlpha = 1;
  }

  function tick(now: number) {
    if (now - lastPaint > 32) {
      lastPaint = now;
      paint(now);
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (!context || !visible || reduced.matches || document.hidden) return;
    frame = requestAnimationFrame(tick);
  }

  function resize() {
    if (!context) return;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const dpi = Math.min(devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(width * dpi);
    canvas.height = Math.round(height * dpi);
    context.setTransform(dpi, 0, 0, dpi, 0, 0);
    paint(performance.now());
  }

  async function selectScene(next: Scene) {
    if (next === current) return;
    previous = current;
    current = next;
    changed = performance.now();
    stage.dataset.scene = next;
    const scene = scenes[next];
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.sceneChoice === next));
    if (!frame) paint(changed);

    const request = ++sequence;
    const src = `./media/ui/${next}.webp`;
    const nextImage = new Image();
    nextImage.src = src;
    await nextImage.decode().catch(() => {});
    if (request !== sequence) return;
    [artwork.width, artwork.height] = scene.size;
    artwork.src = src;
    artwork.alt = next === 'contour' ? 'Интерфейс эквалайзера PK Contour с настроенными полосами' : `Интерфейс ${scene.name}`;
    caption.textContent = `${scene.name} — ${scene.type}`;
    artworkMotion?.cancel();
    if (!reduced.matches) {
      artworkMotion = artwork.animate([
        { opacity: .42, transform: 'translateY(15px) scale(.975)' },
        { opacity: 1, transform: 'translateY(0) scale(1)' }
      ], { duration: 440, easing: 'cubic-bezier(.2,.75,.3,1)' });
    }
  }

  for (const button of buttons) button.addEventListener('click', () => {
    const id = button.dataset.sceneChoice;
    if (id === 'contour' || id === 'tame' || id === 'facet') void selectScene(id);
  });
  choices.addEventListener('keydown', event => {
    const n = buttons.findIndex(button => button === event.target);
    if (n < 0) return;
    const destinations: Record<string, number> = {
      ArrowLeft: (n + buttons.length - 1) % buttons.length,
      ArrowRight: (n + 1) % buttons.length,
      Home: 0,
      End: buttons.length - 1
    };
    const target = destinations[event.key];
    if (target === undefined) return;
    event.preventDefault();
    buttons[target].focus();
    buttons[target].click();
  });
  choices.hidden = false;
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(stage);
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', () => {
    if (reduced.matches) artworkMotion?.cancel();
    paint(performance.now());
    sync();
  });
  resize();
  sync();
}
