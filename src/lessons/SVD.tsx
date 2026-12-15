import { useEffect, useMemo, useRef, useState } from 'react';
import { Plot, type Pt } from '../components/Plot';
import { Segmented, Slider } from '../components/Controls';
import { Tex } from '../components/Tex';
import { Applications, Callout, Demo, Expandable, LessonHeader, Readout, Section, TryThis } from '../components/Lesson';
import { lowRank, svd } from '../math/linalg';
import { fmt, pct } from '../math/util';
import { color } from '../theme';

/* ---------------- 2×2 geometry ---------------- */

const PRESETS: { name: string; A: [number, number, number, number] }[] = [
  { name: 'Shear', A: [1, 1, 0, 1] },
  { name: 'Stretch', A: [2, 0, 0, 0.5] },
  { name: 'Rotate 30°', A: [0.87, -0.5, 0.5, 0.87] },
  { name: 'Squash to a line', A: [1, 2, 0.5, 1] },
];

const circle: Pt[] = Array.from({ length: 121 }, (_, i) => [Math.cos((i * Math.PI) / 60), Math.sin((i * Math.PI) / 60)]);
// A letter "F" so you can see rotations and reflections.
const letterF: Pt[] = [
  [-0.3, -0.6],
  [-0.3, 0.6],
  [0.35, 0.6],
  [NaN, NaN],
  [-0.3, 0.1],
  [0.2, 0.1],
];

function GeometryDemo() {
  const [A, setA] = useState<[number, number, number, number]>([1.2, 0.9, 0.3, 1.1]);
  const [stage, setStage] = useState(3);
  const dec = useMemo(
    () =>
      svd([
        [A[0], A[1]],
        [A[2], A[3]],
      ]),
    [A],
  );
  const [s1, s2] = dec.S;
  const [v1, v2] = dec.V;
  const [u1, u2] = dec.U;

  const map = (p: Pt): Pt => {
    if (stage === 0) return p;
    const q: Pt = [v1[0] * p[0] + v1[1] * p[1], v2[0] * p[0] + v2[1] * p[1]]; // Vᵀp
    if (stage === 1) return q;
    const r: Pt = [s1 * q[0], s2 * q[1]]; // ΣVᵀp
    if (stage === 2) return r;
    return [r[0] * u1[0] + r[1] * u2[0], r[0] * u1[1] + r[1] * u2[1]]; // UΣVᵀp
  };
  const arrow = (p: Pt, c: string, key: string) => {
    const q = map(p);
    return { key, q, c };
  };
  const arrows = [arrow([v1[0], v1[1]], color.red, 'v1'), arrow([v2[0], v2[1]], color.purple, 'v2')];
  const set = (i: number) => (v: number) => setA((a) => a.map((x, j) => (j === i ? v : x)) as typeof A);
  const det = A[0] * A[3] - A[1] * A[2];
  const stageText = [
    <>Start: the unit circle, with the two special input directions <b style={{ color: color.red }}>v₁</b> and <b style={{ color: color.purple }}>v₂</b>.</>,
    <>
      Apply <Tex>{String.raw`V^\top`}</Tex>: a pure rotation (maybe a flip) lining v₁, v₂ up with the axes. Nothing is stretched yet.
    </>,
    <>
      Apply <Tex>\Sigma</Tex>: stretch along the axes by σ₁ = {fmt(s1)} and σ₂ = {fmt(s2)}. The circle becomes an ellipse.
    </>,
    <>
      Apply <Tex>U</Tex>: rotate the ellipse into place. The result is exactly what <Tex>A</Tex> does in one go.
    </>,
  ];

  return (
    <Demo
      controls={
        <>
          <div className="matrix-input">
            <Tex>{'A ='}</Tex>
            <div className="matrix-grid">
              {A.map((v, i) => (
                <Slider key={i} label={['a₁₁', 'a₁₂', 'a₂₁', 'a₂₂'][i]} value={v} min={-2} max={2} step={0.05} onChange={set(i)} format={(x) => x.toFixed(2)} />
              ))}
            </div>
          </div>
          <div className="preset-row">
            {PRESETS.map((p) => (
              <button type="button" key={p.name} className="btn-ghost" onClick={() => setA(p.A)}>
                {p.name}
              </button>
            ))}
          </div>
          <Segmented
            label="Stage"
            value={stage}
            onChange={setStage}
            options={[
              { value: 0, label: 'x' },
              { value: 1, label: 'Vᵀx' },
              { value: 2, label: 'ΣVᵀx' },
              { value: 3, label: 'UΣVᵀx' },
            ]}
          />
          <p className="stage-text">{stageText[stage]}</p>
          <Readout
            items={[
              { label: 'Singular values σ₁, σ₂', value: `${fmt(s1)}, ${fmt(s2)}` },
              { label: '|det A| = σ₁σ₂ (area scale)', value: `${fmt(Math.abs(det))} = ${fmt(s1 * s2)}` },
              { label: 'Condition number σ₁/σ₂', value: s2 > 1e-9 ? fmt(s1 / s2) : '∞ (rank 1)', tone: s2 < 1e-9 || s1 / s2 > 20 ? 'bad' : 'good' },
            ]}
          />
        </>
      }
    >
      <Plot
        xDomain={[-3, 3]}
        yDomain={[-3, 3]}
        width={460}
        height={450}
        series={[
          { points: circle, color: color.gray, dashed: true, width: 1.2, label: 'Unit circle (before)' },
          { points: circle.map(map), color: color.blue, width: 2.5, label: 'After this stage' },
          { points: letterF.map((p) => (Number.isNaN(p[0]) ? p : map(p))), color: color.ink, width: 3 },
        ]}
        overlay={({ sx, sy }) => (
          <>
            {arrows.map(({ key, q, c }) => (
              <g key={key}>
                <line x1={sx(0)} y1={sy(0)} x2={sx(q[0])} y2={sy(q[1])} stroke={c} strokeWidth={3} />
                <circle cx={sx(q[0])} cy={sy(q[1])} r={5} fill={c} />
              </g>
            ))}
          </>
        )}
        xLabel="x₁"
        yLabel="x₂"
      />
    </Demo>
  );
}

/* ---------------- Image compression ---------------- */

type Img = number[][]; // grayscale rows, values 0..1

function toGray(d: ImageData): Img {
  const out: Img = [];
  for (let i = 0; i < d.height; i++) {
    const row: number[] = [];
    for (let j = 0; j < d.width; j++) {
      const o = 4 * (i * d.width + j);
      row.push((0.299 * d.data[o] + 0.587 * d.data[o + 1] + 0.114 * d.data[o + 2]) / 255);
    }
    out.push(row);
  }
  return out;
}

function makeDefaultImage(size = 128): Img {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const s = size / 128;
  const sky = g.createLinearGradient(0, 0, 0, size);
  sky.addColorStop(0, '#9cc3ff');
  sky.addColorStop(1, '#f4f8ff');
  g.fillStyle = sky;
  g.fillRect(0, 0, size, size);
  g.fillStyle = '#ffd34d';
  g.beginPath();
  g.arc(98 * s, 26 * s, 14 * s, 0, 2 * Math.PI);
  g.fill();
  g.fillStyle = '#4b5d73';
  g.beginPath();
  g.moveTo(0, 92 * s);
  g.lineTo(30 * s, 52 * s);
  g.lineTo(55 * s, 80 * s);
  g.lineTo(80 * s, 44 * s);
  g.lineTo(128 * s, 96 * s);
  g.lineTo(128 * s, 128 * s);
  g.lineTo(0, 128 * s);
  g.fill();
  g.fillStyle = '#2f7d4f';
  g.fillRect(0, 100 * s, size, 28 * s);
  g.fillStyle = '#c9463d';
  g.fillRect(14 * s, 82 * s, 28 * s, 24 * s);
  g.fillStyle = '#7a2a24';
  g.beginPath();
  g.moveTo(10 * s, 84 * s);
  g.lineTo(28 * s, 68 * s);
  g.lineTo(46 * s, 84 * s);
  g.fill();
  g.fillStyle = '#fff';
  g.fillRect(24 * s, 92 * s, 8 * s, 14 * s);
  g.fillStyle = '#111';
  g.font = `bold ${22 * s}px Georgia, serif`;
  g.fillText('SVD', 66 * s, 122 * s);
  return toGray(g.getImageData(0, 0, size, size));
}

function GrayCanvas({ rows, label }: { rows: ArrayLike<number>[]; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const h = rows.length;
  const w = rows[0]?.length ?? 0;
  useEffect(() => {
    const c = ref.current;
    if (!c || !w) return;
    c.width = w;
    c.height = h;
    const g = c.getContext('2d')!;
    const img = g.createImageData(w, h);
    for (let i = 0; i < h; i++)
      for (let j = 0; j < w; j++) {
        const v = Math.max(0, Math.min(255, Math.round(rows[i][j] * 255)));
        const o = 4 * (i * w + j);
        img.data[o] = img.data[o + 1] = img.data[o + 2] = v;
        img.data[o + 3] = 255;
      }
    g.putImageData(img, 0, 0);
  }, [rows, w, h]);
  return (
    <figure className="gray-canvas">
      <canvas ref={ref} aria-label={label} />
      <figcaption>{label}</figcaption>
    </figure>
  );
}

function CompressionDemo() {
  const [img, setImg] = useState<Img | null>(null);
  const [k, setK] = useState(10);
  useEffect(() => setImg(makeDefaultImage()), []);
  const dec = useMemo(() => (img ? svd(img) : null), [img]);
  const approx = useMemo(() => (dec ? lowRank(dec, k) : null), [dec, k]);

  const onFile = (f?: File) => {
    if (!f) return;
    const url = URL.createObjectURL(f);
    const im = new Image();
    im.onload = () => {
      const scale = Math.min(1, 160 / Math.max(im.width, im.height));
      const w = Math.max(8, Math.round(im.width * scale));
      const h = Math.max(8, Math.round(im.height * scale));
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d')!;
      g.drawImage(im, 0, 0, w, h);
      setImg(toGray(g.getImageData(0, 0, w, h)));
      URL.revokeObjectURL(url);
    };
    im.src = url;
  };

  if (!img || !dec || !approx) return <p>Computing SVD…</p>;
  const m = img.length;
  const n = img[0].length;
  const r = Math.min(m, n);
  const kk = Math.min(k, r);
  const total = dec.S.reduce((acc, v) => acc + v * v, 0);
  // relative Frobenius error after keeping i terms: sqrt(Σ_{j>i} σ_j²) / ‖A‖
  let tail = total;
  const errCurve: Pt[] = [[0, 100]];
  dec.S.forEach((s, i) => {
    tail -= s * s;
    errCurve.push([i + 1, 100 * Math.sqrt(Math.max(0, tail) / total)]);
  });
  const relErr = errCurve[kk][1] / 100;
  const kept = 1 - relErr * relErr;
  const storage = (kk * (m + n + 1)) / (m * n);

  return (
    <Demo
      controls={
        <>
          <Slider label="Rank k (number of terms)" value={kk} min={1} max={r} step={1} onChange={setK} />
          <Readout
            items={[
              { label: 'Numbers stored', value: `${(kk * (m + n + 1)).toLocaleString()} vs ${(m * n).toLocaleString()}` },
              { label: 'Size relative to original', value: pct(storage), tone: storage < 0.3 ? 'good' : storage < 1 ? 'warn' : 'bad' },
              { label: 'Energy kept Σσᵢ² (i ≤ k) / Σσᵢ²', value: pct(kept, 2) },
              { label: 'Relative error ‖A − Aₖ‖/‖A‖', value: pct(relErr, 2) },
            ]}
          />
          <label className="file-btn">
            Use your own photo
            <input type="file" accept="image/*" onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
          <small className="muted">Your photo stays in your browser; it is resized to ≤160 px and converted to grayscale.</small>
        </>
      }
    >
      <div className="image-pair">
        <GrayCanvas rows={img} label={`Original (${n}×${m} = ${(m * n).toLocaleString()} numbers)`} />
        <GrayCanvas rows={approx} label={`Rank ${kk} approximation`} />
      </div>
      <Plot
        xDomain={[0, r]}
        yDomain={[0, Math.ceil(errCurve[1][1] / 5) * 5 + 5]}
        height={220}
        series={[
          { points: errCurve.slice(1), color: color.blue, width: 2.5, label: 'Relative error of the rank-k image' },
          { points: [[kk, 0], [kk, 100]], color: color.orange, dashed: true, width: 2, label: `k = ${kk}` },
        ]}
        xLabel="number of singular values kept (k)"
        yLabel="% error"
      />
    </Demo>
  );
}

export default function SVDLesson() {
  return (
    <article className="lesson">
      <LessonHeader
        kicker="Linear algebra"
        title="The singular value decomposition: finding what matters in data"
        hook={
          <p>
            Every matrix — a photo, a table of movie ratings, a set of survey answers — can be split into a sum of simple "layers", ordered from most to least important. Keep the important layers, drop the rest,
            and you've compressed, denoised, or summarized your data. That's the SVD, and it's arguably the most useful idea in applied linear algebra.
          </p>
        }
      />

      <Section eyebrow="Application 1" title="Compress a photo by keeping only the important layers">
        <p>
          A grayscale image is just a matrix of brightness values. The SVD writes it as a sum of rank-one "layers", each an outer product of a column pattern and a row pattern, weighted by a{' '}
          <strong>singular value</strong> <Tex>{String.raw`\sigma_i`}</Tex>:
        </p>
        <Tex block>{String.raw`A = \sigma_1 \mathbf u_1 \mathbf v_1^\top + \sigma_2 \mathbf u_2 \mathbf v_2^\top + \cdots, \qquad \sigma_1 \ge \sigma_2 \ge \cdots \ge 0`}</Tex>
        <p>Drag the slider to keep only the first k layers. How few do you need before you'd accept the image?</p>
        <CompressionDemo />
        <Callout title="Why this works">
          Real images aren't random: neighbouring rows look alike. So a handful of patterns explains most of the picture, and the singular values drop off fast. The error curve above plunges for the first few k, then
          flattens: the later layers only add fine detail and noise.
        </Callout>
        <Expandable title="It's not just good — it's the best possible (Eckart–Young)" level="proof">
          <p>
            Among <em>all</em> matrices of rank at most k, the truncated SVD <Tex>{String.raw`A_k = \sum_{i\le k}\sigma_i\mathbf u_i\mathbf v_i^\top`}</Tex> is the closest to <Tex>A</Tex>:
          </p>
          <Tex block>{String.raw`\min_{\operatorname{rank} B \le k} \|A - B\|_F = \|A - A_k\|_F = \sqrt{\sigma_{k+1}^2 + \cdots + \sigma_r^2}.`}</Tex>
          <p>That's the "relative error" readout. No clever compression scheme restricted to rank k can beat it.</p>
        </Expandable>
        <Expandable title="Storage arithmetic" level="deeper">
          <p>
            An <Tex>m\times n</Tex> image needs <Tex>mn</Tex> numbers. Rank k needs k columns <Tex>{String.raw`\mathbf u_i`}</Tex> (m numbers each), k rows <Tex>{String.raw`\mathbf v_i`}</Tex> (n each) and k singular
            values: <Tex>{String.raw`k(m+n+1)`}</Tex>. It pays off when <Tex>{String.raw`k < \frac{mn}{m+n+1}`}</Tex>. (JPEG uses a different transform — the DCT, see the Fourier lesson — but the "keep the big
            coefficients" idea is the same.)
          </p>
        </Expandable>
      </Section>

      <Section eyebrow="The geometry" title="Every matrix is rotate → stretch → rotate">
        <p>
          Why should every matrix have such a decomposition? Because of a geometric fact: any linear map sends the unit circle to an ellipse. The SVD names the pieces:
        </p>
        <Tex block>{String.raw`A = U\,\Sigma\,V^\top \quad\text{(rotate, stretch along axes, rotate)}`}</Tex>
        <p>Step through the stages below, or edit the matrix. The red and purple arrows are the right singular vectors — the input directions that get stretched the most and the least.</p>
        <GeometryDemo />
        <Expandable title="How to compute it by hand">
          <p>
            <Tex>{String.raw`A^\top A = V\Sigma^2V^\top`}</Tex>, so the <Tex>{String.raw`\mathbf v_i`}</Tex> are eigenvectors of the symmetric matrix <Tex>{String.raw`A^\top A`}</Tex> and{' '}
            <Tex>{String.raw`\sigma_i = \sqrt{\lambda_i}`}</Tex>. Then <Tex>{String.raw`\mathbf u_i = A\mathbf v_i/\sigma_i`}</Tex>. (Software avoids forming <Tex>{String.raw`A^\top A`}</Tex> because it squares the
            condition number; this site uses one-sided Jacobi rotations instead.)
          </p>
        </Expandable>
        <Expandable title="Condition number: why some systems are fragile" level="deeper">
          <p>
            Solving <Tex>A\mathbf x = \mathbf b</Tex> means undoing the stretch. A direction squashed by a tiny <Tex>{String.raw`\sigma_2`}</Tex> gets blown up by <Tex>{String.raw`1/\sigma_2`}</Tex> when you invert,
            amplifying any noise in <Tex>{String.raw`\mathbf b`}</Tex> by up to <Tex>{String.raw`\kappa = \sigma_1/\sigma_2`}</Tex>. Try "Squash to a line": <Tex>{String.raw`\sigma_2 \to 0`}</Tex>, the ellipse
            collapses, and the system can't be solved reliably. Engineers check <Tex>\kappa</Tex> before trusting a computed answer.
          </p>
        </Expandable>
      </Section>

      <Section eyebrow="Beyond the examples" title="Where the SVD is used">
        <Applications
          items={[
            {
              icon: '🎬',
              title: 'Recommendation systems',
              body: <p>A users × movies ratings matrix is approximately low-rank: a few "taste" factors explain most preferences. Low-rank factorization powered the Netflix Prize winners.</p>,
            },
            { icon: '📊', title: 'PCA in statistics', body: <p>Principal component analysis is the SVD of centered data. The top singular vectors are the directions of greatest variance.</p> },
            { icon: '🔎', title: 'Search & language', body: <p>Latent semantic analysis takes the SVD of a word × document matrix to find topics, so "car" can match "automobile".</p> },
            { icon: '🧬', title: 'Genomics', body: <p>SVD of gene-expression data separates real biological signal from lab-batch noise.</p> },
            { icon: '📡', title: 'Signal denoising', body: <p>Noise spreads across all singular values; signal concentrates in the top few. Truncate to clean up.</p> },
            { icon: '🤖', title: 'Efficient AI', body: <p>LoRA fine-tunes large language models with low-rank weight updates — rank-k matrices, exactly the idea above.</p> },
          ]}
        />
      </Section>

      <Section eyebrow="Check yourself" title="Try this">
        <TryThis
          items={[
            'Find the smallest k where you can read the word "SVD" in the default image. What fraction of the storage is that?',
            'Upload a photo of a checkerboard-like or striped pattern, and one of a face. Which needs a larger k for the same quality? Why?',
            'In the geometry demo, set A to a pure rotation. What are σ₁ and σ₂? What does that tell you about rotations?',
            'Choose a matrix with det A = 0. What happens to σ₂, the ellipse, and the condition number?',
          ]}
        />
      </Section>
    </article>
  );
}
