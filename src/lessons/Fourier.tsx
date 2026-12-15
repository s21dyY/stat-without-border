import { useMemo, useState } from 'react';
import { Plot, type Pt } from '../components/Plot';
import { Segmented, Slider } from '../components/Controls';
import { Tex } from '../components/Tex';
import { Applications, Callout, Demo, Expandable, LessonHeader, Readout, Section, TryThis } from '../components/Lesson';
import { fmt, gaussian, mulberry32 } from '../math/util';
import { color } from '../theme';

type Wave = 'square' | 'sawtooth' | 'triangle';
const PI = Math.PI;

/** Fourier sine coefficient b_k of each wave on [−π, π]. */
function coeff(w: Wave, k: number): number {
  if (w === 'square') return k % 2 ? 4 / (PI * k) : 0;
  if (w === 'sawtooth') return (2 * (k % 2 ? 1 : -1)) / (PI * k);
  return k % 2 ? (8 / (PI * PI * k * k)) * (((k - 1) / 2) % 2 ? -1 : 1) : 0;
}
function target(w: Wave, x: number): number {
  if (w === 'square') return Math.sign(Math.sin(x));
  if (w === 'sawtooth') return ((((x + PI) % (2 * PI)) + 2 * PI) % (2 * PI) - PI) / PI;
  return (2 / PI) * Math.asin(Math.sin(x));
}

function playWave(w: Wave, N: number) {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  const real = new Float32Array(N + 1);
  const imag = new Float32Array(N + 1);
  for (let k = 1; k <= N; k++) imag[k] = coeff(w, k);
  const osc = ctx.createOscillator();
  osc.setPeriodicWave(ctx.createPeriodicWave(real, imag));
  osc.frequency.value = 220;
  const gain = ctx.createGain();
  const t = ctx.currentTime;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(0.18, t + 0.04);
  gain.gain.setValueAtTime(0.18, t + 1.0);
  gain.gain.linearRampToValueAtTime(0, t + 1.2);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 1.25);
  osc.onended = () => ctx.close();
}

function SeriesDemo() {
  const [w, setW] = useState<Wave>('square');
  const [N, setN] = useState(5);
  const { tgt, approx, rms, maxV } = useMemo(() => {
    const tgt: Pt[] = [];
    const approx: Pt[] = [];
    let se = 0;
    let maxV = -Infinity;
    const M = 800;
    for (let i = 0; i <= M; i++) {
      const x = -2 * PI + (4 * PI * i) / M;
      let s = 0;
      for (let k = 1; k <= N; k++) s += coeff(w, k) * Math.sin(k * x);
      const f = target(w, x);
      tgt.push([x, f]);
      approx.push([x, s]);
      se += (s - f) ** 2;
      maxV = Math.max(maxV, s);
    }
    return { tgt, approx, rms: Math.sqrt(se / (M + 1)), maxV };
  }, [w, N]);
  const nonzero = Array.from({ length: N }, (_, i) => coeff(w, i + 1)).filter((c) => c !== 0).length;

  return (
    <Demo
      controls={
        <>
          <Segmented
            label="Wave"
            value={w}
            onChange={setW}
            options={[
              { value: 'square', label: 'Square' },
              { value: 'sawtooth', label: 'Sawtooth' },
              { value: 'triangle', label: 'Triangle' },
            ]}
          />
          <Slider label="Harmonics used N" value={N} min={1} max={60} step={1} onChange={setN} />
          <Readout
            items={[
              { label: 'Non-zero sine waves added', value: nonzero },
              { label: 'RMS error', value: fmt(rms) },
              { label: 'Highest point (target max = 1)', value: fmt(maxV), tone: maxV > 1.05 ? 'warn' : 'good' },
            ]}
          />
          <button type="button" className="btn" onClick={() => playWave(w, N)}>
            🔊 Listen (220 Hz)
          </button>
          <small className="muted">More harmonics → brighter, buzzier sound. One harmonic is a pure tone.</small>
        </>
      }
    >
      <Plot
        xDomain={[-2 * PI, 2 * PI]}
        yDomain={[-1.5, 1.5]}
        height={300}
        series={[
          { points: tgt, color: color.gray, width: 2, dashed: true, label: 'Target wave' },
          { points: approx, color: color.blue, width: 2.5, label: `Sum of first ${N} harmonics` },
        ]}
        xTicks={[-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2].map((m) => m * PI)}
        xTickFormat={(v) => {
          const m = Math.round((2 * v) / PI);
          return m === 0 ? '0' : `${m % 2 ? `${m}/2` : m / 2 === 1 ? '' : m / 2 === -1 ? '−' : m / 2}π`.replace('-', '−');
        }}
        xLabel="x"
        yLabel="f(x)"
      />
      <Plot
        xDomain={[0, Math.max(N, 10) + 1]}
        yDomain={[0, 1.4]}
        height={170}
        overlay={({ sx, sy }) =>
          Array.from({ length: N }, (_, i) => {
            const b = Math.abs(coeff(w, i + 1));
            return <line key={i} x1={sx(i + 1)} x2={sx(i + 1)} y1={sy(0)} y2={sy(b)} stroke={color.blue} strokeWidth={Math.max(2, 220 / Math.max(N, 10))} />;
          })
        }
        xLabel="harmonic k (frequency = k × 220 Hz)"
        yLabel="|bₖ|"
      />
    </Demo>
  );
}

/* ----- Noise filtering with the DFT ----- */
const L = 256;
const clean = Array.from({ length: L }, (_, n) => Math.sin((2 * PI * 3 * n) / L) + 0.5 * Math.sin((2 * PI * 7 * n) / L));

function dft(x: number[]) {
  const re: number[] = [];
  const im: number[] = [];
  for (let k = 0; k < x.length; k++) {
    let a = 0;
    let b = 0;
    for (let n = 0; n < x.length; n++) {
      const th = (-2 * PI * k * n) / x.length;
      a += x[n] * Math.cos(th);
      b += x[n] * Math.sin(th);
    }
    re.push(a);
    im.push(b);
  }
  return { re, im };
}

function FilterDemo() {
  const [noise, setNoise] = useState(0.6);
  const [cutoff, setCutoff] = useState(10);
  const noisy = useMemo(() => {
    const rand = mulberry32(7);
    return clean.map((v) => v + noise * gaussian(rand));
  }, [noise]);
  const spec = useMemo(() => dft(noisy), [noisy]);
  const filtered = useMemo(() => {
    const out: number[] = [];
    for (let n = 0; n < L; n++) {
      let s = 0;
      for (let k = 0; k < L; k++) {
        const freq = Math.min(k, L - k);
        if (freq > cutoff) continue;
        const th = (2 * PI * k * n) / L;
        s += spec.re[k] * Math.cos(th) - spec.im[k] * Math.sin(th);
      }
      out.push(s / L);
    }
    return out;
  }, [spec, cutoff]);
  const err = (a: number[]) => Math.sqrt(a.reduce((s, v, i) => s + (v - clean[i]) ** 2, 0) / L);
  const mags: Pt[] = Array.from({ length: L / 2 }, (_, k) => [k, (2 * Math.hypot(spec.re[k], spec.im[k])) / L]);

  return (
    <Demo
      controls={
        <>
          <Slider label="Noise level" value={noise} min={0} max={1.5} step={0.05} onChange={setNoise} />
          <Slider label="Keep frequencies up to" value={cutoff} min={1} max={64} step={1} onChange={setCutoff} />
          <Readout
            items={[
              { label: 'Error of noisy signal', value: fmt(err(noisy)), tone: 'bad' },
              { label: 'Error after filtering', value: fmt(err(filtered)), tone: err(filtered) < err(noisy) / 2 ? 'good' : 'warn' },
              { label: 'Coefficients kept', value: `${Math.min(L, 2 * cutoff + 1)} of ${L}` },
            ]}
          />
        </>
      }
    >
      <Plot
        xDomain={[0, L]}
        yDomain={[-3.5, 3.5]}
        height={280}
        series={[
          { points: noisy.map((v, i): Pt => [i, v]), color: color.gray, width: 1, label: 'Measured (noisy)' },
          { points: clean.map((v, i): Pt => [i, v]), color: color.green, width: 2, dashed: true, label: 'True signal' },
          { points: filtered.map((v, i): Pt => [i, v]), color: color.blue, width: 2.5, label: 'Filtered' },
        ]}
        xLabel="sample"
        yLabel="value"
      />
      <Plot
        xDomain={[0, 64]}
        yDomain={[0, 1.2]}
        height={170}
        series={[{ points: [[cutoff + 0.5, 0], [cutoff + 0.5, 1.2]], color: color.orange, dashed: true, width: 2, label: 'Cutoff' }]}
        overlay={({ sx, sy }) =>
          mags.slice(0, 65).map(([k, m]) => <line key={k} x1={sx(k)} x2={sx(k)} y1={sy(0)} y2={sy(m)} stroke={k <= cutoff ? color.blue : color.gray} strokeWidth={4} />)
        }
        xLabel="frequency (cycles per window)"
        yLabel="amplitude"
      />
    </Demo>
  );
}

export default function Fourier() {
  return (
    <article className="lesson">
      <LessonHeader
        kicker="Fourier analysis"
        title="Fourier series: every signal is a chord"
        hook={
          <p>
            A violin and a flute playing the same note sound different because they mix different <em>harmonics</em>. Fourier's insight: <strong>any</strong> repeating signal is a sum of sine waves. Switching from
            "value over time" to "amount of each frequency" is how your phone compresses music, cleans up calls, and how MRI machines build images.
          </p>
        }
      />

      <Section eyebrow="Application 1" title="Build a sound out of sine waves">
        <p>A periodic function on <Tex>{String.raw`[-\pi,\pi]`}</Tex> can be written as</p>
        <Tex block>{String.raw`f(x) = \sum_{k=1}^{\infty} b_k \sin(kx), \qquad b_k = \frac{1}{\pi}\int_{-\pi}^{\pi} f(x)\sin(kx)\,dx`}</Tex>
        <p>(These odd waves need only sines; in general you also get cosines.) Add harmonics one at a time and listen to the difference.</p>
        <SeriesDemo />
        <Expandable title="Why does the integral formula pick out bₖ?" level="proof">
          <p>Sines of different frequencies are orthogonal — like perpendicular vectors:</p>
          <Tex block>{String.raw`\int_{-\pi}^{\pi}\sin(jx)\sin(kx)\,dx = \begin{cases}\pi & j = k\\ 0 & j\ne k\end{cases}`}</Tex>
          <p>
            Multiply <Tex>{String.raw`f = \sum b_j\sin(jx)`}</Tex> by <Tex>{String.raw`\sin(kx)`}</Tex> and integrate: every term vanishes except <Tex>{String.raw`j = k`}</Tex>, leaving <Tex>{String.raw`\pi b_k`}</Tex>.
            It's exactly projecting a vector onto an orthonormal basis — the same idea as the SVD lesson, in infinite dimensions.
          </p>
        </Expandable>
        <Expandable title="The Gibbs phenomenon: the overshoot that never goes away" level="deeper">
          <p>
            For the square wave, the partial sums overshoot the jump by about 9% (peak ≈ 1.18) no matter how large N gets — the spike just gets narrower. The RMS error still goes to zero. In engineering this shows up as
            "ringing" artifacts around sharp edges in JPEG images and audio.
          </p>
        </Expandable>
        <Expandable title="Smoothness ↔ fast decay" level="deeper">
          <p>
            The square wave jumps, and its coefficients decay like <Tex>1/k</Tex>. The triangle wave is continuous with corners, and they decay like <Tex>{String.raw`1/k^2`}</Tex> — compare the spectrum bars. Smoother
            signals need fewer harmonics, which is why smooth sounds compress better.
          </p>
        </Expandable>
      </Section>

      <Section eyebrow="Application 2" title="Clean a noisy measurement">
        <p>
          A sensor records a signal buried in random noise. In the time domain they're tangled together, but in the frequency domain the signal lives in a few low frequencies while noise is spread everywhere. Keep
          the low frequencies, zero the rest, transform back. That's a <strong>low-pass filter</strong>, computed here with the discrete Fourier transform (DFT).
        </p>
        <FilterDemo />
        <Callout kind="real-world" title="The algorithm that made it practical">
          The DFT of <Tex>n</Tex> samples naively costs <Tex>{String.raw`n^2`}</Tex> operations. The Fast Fourier Transform (FFT, Cooley–Tukey 1965) does it in <Tex>{String.raw`n\log n`}</Tex>. For a 1-second
          audio clip (44,100 samples) that's ~2,000× faster — the difference between impossible and real-time.
        </Callout>
        <Expandable title="Why does filtering trade noise for sharpness?" level="deeper">
          <p>
            Cut too low and you also remove real detail (try a cutoff of 4: the 7-cycle component vanishes). Cut too high and noise leaks back. Choosing the cutoff is a bias–variance trade-off — the same one you meet in
            statistics and machine learning.
          </p>
        </Expandable>
      </Section>

      <Section eyebrow="Beyond the examples" title="Where Fourier analysis is used">
        <Applications
          items={[
            { icon: '🎵', title: 'MP3 & AAC audio', body: <p>Split sound into frequency bands and drop the ones your ear can't hear — ~10× smaller files.</p> },
            { icon: '🖼️', title: 'JPEG images', body: <p>The cosine transform on 8×8 blocks; high-frequency coefficients are quantized away.</p> },
            { icon: '🏥', title: 'MRI scanners', body: <p>An MRI machine measures the Fourier transform of your body's tissue; an inverse FFT produces the image.</p> },
            { icon: '📶', title: 'Wi-Fi & 4G/5G', body: <p>OFDM transmits data on many orthogonal frequencies at once, built on the FFT.</p> },
            { icon: '🎤', title: 'Noise cancellation', body: <p>Headphones and call software filter or cancel noise in the frequency domain.</p> },
            { icon: '🌋', title: 'Seismology', body: <p>Frequency content of ground motion distinguishes earthquakes from explosions and sets building codes.</p> },
          ]}
        />
      </Section>

      <Section eyebrow="Check yourself" title="Try this">
        <TryThis
          items={[
            'For the square wave, why do N = 2 and N = 1 give the same picture? Which bₖ are zero, and what symmetry causes it?',
            'Push N to 60 for the square wave. Does the "highest point" readout approach 1? Relate this to the Gibbs phenomenon.',
            'In the filter demo, find the cutoff that minimizes the error. Why is it close to 7?',
            'Listen to the triangle wave with N = 1 and N = 60. Why do they sound almost the same, while the square wave changes a lot?',
          ]}
        />
      </Section>
    </article>
  );
}
