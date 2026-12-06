import { required } from './dom';
import waveforms from '../shared/waveforms.json';
import { bandChange, bandRange, initSpectrum, type TrackId } from './spectrum';

type Track = { id: TrackId; title: string; seconds: number; note?: string };
export type DemoId = 'air' | 'facet';

const demos: Record<DemoId, { title: string; description: string; tracks: [Track, ...Track[]] }> = {
  air: {
    title: 'Vocal presence',
    description: 'Mid Air and High Air, both at 60%',
    tracks: [
      { id: 'air-dry', title: 'Dry', seconds: 8 },
      { id: 'air-wet', title: 'Processed', seconds: 8 },
      { id: 'air-delta', title: 'Delta', seconds: 8, note: 'Processed signal minus dry, boosted for listening.' }
    ]
  },
  facet: {
    title: 'Synth patches',
    description: 'Three sounds from PK Facet',
    tracks: [
      { id: 'facet-supersaw', title: 'Supersaw', seconds: 2.2 },
      { id: 'facet-glass', title: 'Glass', seconds: 2.5 },
      { id: 'facet-808', title: '808 Slide', seconds: 2.3 }
    ]
  }
};

const formatTime = (seconds: number) => {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
};

export function initAudio() {
  const panel = required('#audio-panel');
  const audio = required<HTMLAudioElement>('#audio');
  const playButton = required<HTMLButtonElement>('#audio-toggle');
  const muteButton = required<HTMLButtonElement>('#audio-mute');
  const seek = required<HTMLInputElement>('#audio-seek');
  const time = required('#audio-time');
  const wave = required('#audio-wave');
  const timeline = required('.timeline', panel);
  const monitorStatus = required('#monitor-status');
  const legend = required('#spectrum-legend');
  const reading = required('#listen-reading');
  const help = required('#listen-help');
  const airHelp = help.textContent;
  const change = required('#band-change');
  const drawSpectrum = initSpectrum(required<HTMLCanvasElement>('#spectrum-canvas'), audio, required<HTMLButtonElement>('#spectrum-focus'));
  const warning = required('#audio-error');
  const title = required('#demo-title');
  const description = required('#demo-description');
  const variants = required('#demo-variants');
  const demoButtons = Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-demo-option]'));
  let activeDemo: DemoId = 'air';
  let activeTrack = demos.air.tracks[0];
  let pendingTime: number | undefined;
  let playAttempt = 0;
  let bars: HTMLSpanElement[] = [];
  let modeMotion: Animation | undefined;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  change.textContent = `${new Intl.NumberFormat('en', { signDisplay: 'exceptZero', maximumFractionDigits: 1 }).format(bandChange)} dB`;
  required('#band-range').textContent = `Average level change at ${bandRange} kHz for this take`;

  const duration = () => Number.isFinite(audio.duration) ? audio.duration : activeTrack.seconds;

  function updateTimeline() {
    const length = duration();
    const position = pendingTime ?? audio.currentTime;
    const fraction = Math.min(position / length, 1);
    seek.value = String(Math.round(fraction * Number(seek.max)));
    seek.setAttribute('aria-valuetext', `${formatTime(position)} of ${formatTime(length)}`);
    time.textContent = `${formatTime(position)} / ${formatTime(length)}`;
    timeline.style.setProperty('--position', `${fraction * 100}%`);
    const waveform = waveforms[activeTrack.id];
    const pulse = waveform[Math.min(waveform.length - 1, Math.floor(fraction * waveform.length))] / 100;
    playButton.style.setProperty('--pulse', String(pulse));
    panel.style.setProperty('--energy', String(pulse));
    for (const [index, bar] of bars.entries()) bar.classList.toggle('is-played', (index + 1) / bars.length <= fraction);
    drawSpectrum(activeTrack.id, position);
  }

  function syncPlayback() {
    const playing = !audio.paused && !audio.ended;
    playButton.classList.toggle('is-playing', playing);
    panel.classList.toggle('is-playing', playing);
    playButton.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  }

  function loadPosition() {
    if (pendingTime === undefined || audio.readyState < HTMLMediaElement.HAVE_METADATA) return;
    audio.currentTime = Math.min(pendingTime, duration());
    pendingTime = undefined;
  }

  async function play() {
    const attempt = ++playAttempt;
    warning.hidden = true;
    try {
      await audio.play();
    } catch (error) {
      if (attempt === playAttempt && !(error instanceof DOMException && error.name === 'AbortError')) warning.hidden = false;
    }
    syncPlayback();
  }

  function renderWave() {
    bars = waveforms[activeTrack.id].map(amplitude => {
      const bar = document.createElement('span');
      bar.style.setProperty('--amplitude', `${amplitude}%`);
      return bar;
    });
    wave.replaceChildren(...bars);
  }

  function updateTrackDisplay() {
    panel.dataset.signal = activeTrack.id;
    reading.hidden = activeDemo !== 'air';
    description.textContent = activeTrack.note ?? demos[activeDemo].description;
    monitorStatus.textContent = activeTrack.title;
    legend.hidden = activeDemo !== 'air' || activeTrack.id === 'air-delta';
  }

  function selectTrack(track: Track, keepPosition = false, resume = false) {
    const position = keepPosition ? pendingTime ?? audio.currentTime : 0;
    ++playAttempt;
    activeTrack = track;
    pendingTime = position;
    warning.hidden = true;
    audio.src = `${import.meta.env.BASE_URL}media/audio/${track.id}.mp3`;
    audio.load();
    renderWave();
    updateTrackDisplay();
    modeMotion?.cancel();
    if (!reduced.matches) {
      modeMotion = wave.animate([
        { opacity: .32, transform: 'scaleY(.82)' },
        { opacity: 1, transform: 'scaleY(1)' }
      ], { duration: 300, easing: 'ease-out' });
    }
    for (const button of variants.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.track === track.id));
    }
    syncPlayback();
    updateTimeline();
    if (resume) void play();
  }

  function renderDemo() {
    const demo = demos[activeDemo];
    title.textContent = demo.title;
    help.textContent = activeDemo === 'air' ? airHelp : 'Switch between three Facet patches and watch the spectrum of each sound.';
    updateTrackDisplay();
    for (const button of demoButtons) button.setAttribute('aria-pressed', String(button.dataset.demoOption === activeDemo));
    variants.replaceChildren(...demo.tracks.map(track => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = track.title;
      button.dataset.track = track.id;
      button.setAttribute('aria-pressed', String(track.id === activeTrack.id));
      button.addEventListener('click', () => {
        if (track.id !== activeTrack.id) {
          selectTrack(track, activeDemo === 'air' && !audio.ended, !audio.paused && !audio.ended);
        }
      });
      return button;
    }));
  }

  function selectDemo(id: DemoId) {
    if (id === activeDemo) return;
    activeDemo = id;
    selectTrack(demos[id].tracks[0]);
    renderDemo();
  }

  for (const button of demoButtons) {
    button.addEventListener('click', () => selectDemo(button.dataset.demoOption === 'facet' ? 'facet' : 'air'));
  }
  playButton.addEventListener('click', () => {
    if (audio.paused || audio.ended) {
      if (audio.error) audio.load();
      if (audio.ended) audio.currentTime = 0;
      void play();
    } else {
      ++playAttempt;
      audio.pause();
    }
  });
  muteButton.addEventListener('click', () => {
    audio.muted = !audio.muted;
    muteButton.setAttribute('aria-pressed', String(audio.muted));
    muteButton.textContent = audio.muted ? 'Sound off' : 'Sound on';
  });
  seek.addEventListener('input', () => {
    pendingTime = duration() * Number(seek.value) / Number(seek.max);
    loadPosition();
    updateTimeline();
  });
  audio.addEventListener('loadedmetadata', () => {
    loadPosition();
    updateTimeline();
  });
  audio.addEventListener('timeupdate', updateTimeline);
  audio.addEventListener('error', () => { warning.hidden = false; });
  reduced.addEventListener('change', () => {
    if (reduced.matches) modeMotion?.cancel();
  });
  for (const event of ['play', 'pause', 'ended', 'emptied']) audio.addEventListener(event, syncPlayback);

  audio.preload = 'metadata';
  renderDemo();
  renderWave();
  updateTimeline();
  panel.classList.add('is-ready');
  return selectDemo;
}
