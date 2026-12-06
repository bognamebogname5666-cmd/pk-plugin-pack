import signal from '../shared/spectra.json';

export type TrackId = keyof typeof signal.tracks;

const traces = {
  dry: '#8ce6ce',
  wet: '#ffc58e',
  delta: '#cbc3ff',
  facet: '#70dbcc'
};
const ticks = [100, 200, 500, 1000, 2000, 4000, 8000, 16000, 18000];
const lowestDb = -90;
const highestDb = -6;

export function initSpectrum(canvas: HTMLCanvasElement, audio: HTMLAudioElement, focusButton: HTMLButtonElement) {
  const context = canvas.getContext('2d');
  if (!context) return (_track: TrackId, _position: number) => {};

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let track: TrackId = 'air-dry';
  let position = 0;
  let visible = false;
  let frame = 0;
  let width = 0;
  let height = 0;
  let focused = false;
  const lowBand = signal.highBand[0];
  const highBand = signal.highBand[1];
  const focusedTicks = [lowBand, 5000, 6000, 7000, 8000, highBand];
  const x = (frequency: number) => {
    const low = focused ? lowBand : signal.low;
    const high = focused ? highBand : signal.high;
    return Math.log(frequency / low) / Math.log(high / low) * width;
  };
  const y = (db: number) => (highestDb - Math.max(lowestDb, Math.min(db, highestDb))) / (highestDb - lowestDb) * height;

  function draw(time: number) {
    if (!context || !width || !height) return;
    context.clearRect(0, 0, width, height);
    const compare = track === 'air-dry' || track === 'air-wet';
    if (compare) {
      context.fillStyle = '#ffc58e16';
      const lower = x(signal.highBand[0]);
      context.fillRect(lower, 0, x(signal.highBand[1]) - lower, height);
    }
    context.beginPath();
    for (let i = 0; i < 5; i++) {
      const line = Math.round((height - 1) * i / 4) + .5;
      context.moveTo(0, line);
      context.lineTo(width, line);
    }
    for (const frequency of focused ? focusedTicks : ticks) {
      const line = Math.min(Math.floor(x(frequency)), width - 1) + .5;
      context.moveTo(line, 0);
      context.lineTo(line, height);
    }
    context.strokeStyle = '#c2a2d13d';
    context.lineWidth = 1;
    context.stroke();

    function curve(id: TrackId, color: string, selected: boolean) {
      if (!context) return;
      const series = signal.tracks[id];
      const index = Math.max(0, Math.min(time / signal.frameStep, series.frames.length - 1));
      const start = Math.floor(index);
      const from = time > 0 ? series.frames[start] : series.mean;
      const to = time > 0 ? series.frames[Math.min(start + 1, series.frames.length - 1)] : series.mean;
      context.beginPath();
      for (let i = 0; i < from.length; i++) {
        const frequency = signal.low * (signal.high / signal.low) ** (i / (from.length - 1));
        const horizontal = x(frequency);
        const vertical = y(from[i] + (to[i] - from[i]) * (index - start));
        if (i === 0) context.moveTo(horizontal, vertical);
        else context.lineTo(horizontal, vertical);
      }
      context.lineWidth = selected ? 1.9 : 1.15;
      context.globalAlpha = selected ? 1 : .65;
      context.strokeStyle = color;
      context.lineJoin = 'round';
      context.stroke();
      context.globalAlpha = 1;
      if (selected) {
        context.lineTo(width, height);
        context.lineTo(0, height);
        context.closePath();
        const fill = context.createLinearGradient(0, 0, 0, height);
        fill.addColorStop(0, color + '38');
        fill.addColorStop(1, color + '02');
        context.fillStyle = fill;
        context.fill();
      }
    }

    if (compare) {
      const dry = track === 'air-dry';
      curve(dry ? 'air-wet' : 'air-dry', dry ? traces.wet : traces.dry, false);
      curve(track, dry ? traces.dry : traces.wet, true);
    } else {
      curve(track, track === 'air-delta' ? traces.delta : traces.facet, true);
    }
  }

  function sync() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (!visible || motion.matches || audio.paused || audio.ended || audio.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || document.hidden) return;
    const tick = () => {
      draw(audio.currentTime);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }

  const resize = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw(position);
  };
  new ResizeObserver(resize).observe(canvas);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      sync();
    }).observe(canvas);
  } else {
    visible = true;
  }
  for (const event of ['play', 'playing', 'pause', 'waiting', 'ended', 'emptied']) audio.addEventListener(event, sync);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', sync);
  focusButton.addEventListener('click', () => {
    focused = !focused;
    focusButton.setAttribute('aria-pressed', String(focused));
    focusButton.textContent = focused ? 'Show full spectrum' : 'Zoom to 4 to 9 kHz';
    const figure = canvas.closest('figure');
    for (const axis of figure?.querySelectorAll<HTMLElement>('[data-axis]') ?? []) {
      axis.hidden = axis.dataset.axis !== (focused ? 'focus' : 'full');
    }
    draw(position);
  });
  resize();

  return (selected: TrackId, seconds: number) => {
    track = selected;
    position = seconds;
    if (!frame || audio.seeking) draw(position);
  };
}

export const bandChange = signal.highDeltaDb;
export const bandRange = signal.highBand.map(frequency => frequency / 1000).join('–');
