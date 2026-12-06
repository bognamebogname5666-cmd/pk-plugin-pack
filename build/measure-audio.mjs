import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const originalAir = process.argv[2];
if (!originalAir) throw new Error('Pass the original PluginPack references/listen/air directory.');

const sampleRate = 44100;
const fftSize = 4096;
const frameStep = 0.09;
const low = 100;
const high = 18000;
const pointCount = 58;
const frequencies = Array.from({ length: pointCount }, (_, i) => low * (high / low) ** (i / (pointCount - 1)));
const hann = Float64Array.from({ length: fftSize }, (_, i) => (1 - Math.cos(2 * Math.PI * i / (fftSize - 1))) / 2);
const reversed = Uint16Array.from({ length: fftSize }, (_, i) => {
  let value = i;
  let reverse = 0;
  for (let size = fftSize; size > 1; size >>= 1) {
    reverse = (reverse << 1) | (value & 1);
    value >>= 1;
  }
  return reverse;
});

function ffmpeg(args, input) {
  const result = spawnSync('ffmpeg', ['-v', 'error', ...args], { input, maxBuffer: 30_000_000 });
  if (result.status !== 0) throw new Error(result.error?.message ?? result.stderr.toString());
  return result.stdout;
}

function decode(path, channels) {
  const data = ffmpeg(['-i', path, '-ac', String(channels), '-ar', String(sampleRate), '-f', 'f32le', '-']);
  return Float32Array.from({ length: data.length / 4 }, (_, i) => data.readFloatLE(i * 4));
}

const drySource = decode(resolve(originalAir, '00_vocal_dry.wav'), 2);
const wetSource = decode(resolve(originalAir, 'pk_air_mid60_high60.wav'), 2);
if (drySource.length !== wetSource.length) throw new Error('A/B source lengths differ.');
const delta = wetSource.map((sample, i) => sample - drySource[i]);
const peak = delta.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0);
if (!peak) throw new Error('The source files have no difference.');
const gain = Math.min(10, 10 ** (-3 / 20) / peak);
const pcm = Buffer.alloc(delta.length * 4);
delta.forEach((sample, i) => pcm.writeFloatLE(sample * gain, i * 4));
const audioDir = resolve('public/media/audio');
ffmpeg([
  '-y', '-f', 'f32le', '-ar', String(sampleRate), '-ac', '2', '-i', '-',
  '-c:a', 'libmp3lame', '-q:a', '2', resolve(audioDir, 'air-delta.mp3')
], pcm);

const toDb = power => Math.max(-96, Math.round(10 * Math.log10(power)));
const binScale = 16 / (fftSize ** 2);
const binAt = frequency => frequency * fftSize / sampleRate;
const powerPoints = power => frequencies.map((frequency, index) => {
  const lower = index === 0 ? frequency * .96 : Math.sqrt(frequency * frequencies[index - 1]);
  const upper = index === pointCount - 1 ? frequency * 1.04 : Math.sqrt(frequency * frequencies[index + 1]);
  const start = Math.max(1, Math.ceil(binAt(lower)));
  const end = Math.max(start, Math.floor(binAt(upper)));
  let sum = 0;
  for (let i = start; i <= end; i++) sum += power[i];
  return toDb(sum / (end - start + 1));
});

function measure(samples) {
  const real = new Float64Array(fftSize);
  const imag = new Float64Array(fftSize);
  const mean = new Float64Array(fftSize / 2);
  const frames = [];
  for (let center = 0; center < samples.length; center += Math.round(frameStep * sampleRate)) {
    imag.fill(0);
    for (let i = 0; i < fftSize; i++) real[reversed[i]] = (samples[center + i - fftSize / 2] ?? 0) * hann[i];
    for (let size = 2; size <= fftSize; size *= 2) {
      for (let j = 0; j < size / 2; j++) {
        const angle = -2 * Math.PI * j / size;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        for (let a = j; a < fftSize; a += size) {
          const b = a + size / 2;
          const re = cos * real[b] - sin * imag[b];
          const im = sin * real[b] + cos * imag[b];
          real[b] = real[a] - re;
          imag[b] = imag[a] - im;
          real[a] += re;
          imag[a] += im;
        }
      }
    }
    const power = mean.map((_, i) => (real[i] ** 2 + imag[i] ** 2) * binScale);
    power.forEach((value, i) => { mean[i] += value; });
    frames.push(powerPoints(power));
  }
  return { mean: mean.map(value => value / frames.length), frames };
}

const names = ['air-dry', 'air-wet', 'air-delta', 'facet-supersaw', 'facet-glass', 'facet-808'];
const samples = Object.fromEntries(names.map(name => [name, decode(resolve(audioDir, name + '.mp3'), 1)]));
const measured = Object.fromEntries(names.map(name => [name, measure(samples[name])]));
const spectrum = Object.fromEntries(names.map(name => [name, {
  mean: powerPoints(measured[name].mean),
  frames: measured[name].frames
}]));

function bandEnergy(power, from, to) {
  return power.slice(Math.ceil(binAt(from)), Math.floor(binAt(to)) + 1).reduce((sum, value) => sum + value, 0);
}
const highBand = [4000, 9000];
const [before, after] = ['air-dry', 'air-wet'].map(name => bandEnergy(measured[name].mean, ...highBand));
const highDeltaDb = Math.round(100 * Math.log10(after / before)) / 10;
const waveformRms = Object.fromEntries(names.map(name => [name, Array.from({ length: 64 }, (_, i) => {
  const segment = samples[name].subarray(Math.floor(i * samples[name].length / 64), Math.floor((i + 1) * samples[name].length / 64));
  return Math.sqrt(segment.reduce((energy, value) => energy + value ** 2, 0) / segment.length);
})]));
const airPeak = Math.max(...waveformRms['air-dry'], ...waveformRms['air-wet']);
const waveforms = Object.fromEntries(names.map(name => {
  const values = waveformRms[name];
  const ownPeak = Math.max(...values);
  const reference = name === 'air-dry' || name === 'air-wet' ? airPeak : ownPeak;
  return [name, values.map(value => Math.round(4 + 94 * (value / reference) ** .7))];
}));
writeFileSync('shared/spectra.json', JSON.stringify({ frameStep, low, high, highBand, highDeltaDb, tracks: spectrum }) + '\n');
const lines = names.map(name => `  ${JSON.stringify(name)}: [${waveforms[name].join(', ')}]`);
writeFileSync('shared/waveforms.json', `{\n${lines.join(',\n')}\n}\n`);
console.log(`High band difference: ${highDeltaDb} dB. Delta preview gain: ${(20 * Math.log10(gain)).toFixed(1)} dB.`);
