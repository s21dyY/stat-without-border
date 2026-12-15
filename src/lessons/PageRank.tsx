import { useMemo, useState } from 'react';
import { Plot, type Pt } from '../components/Plot';
import { Slider } from '../components/Controls';
import { Tex } from '../components/Tex';
import { Applications, Callout, Demo, Expandable, LessonHeader, Readout, Section, TryThis } from '../components/Lesson';
import { fmt, pct, range } from '../math/util';
import { categorical } from '../theme';

const NAMES = ['Home', 'Recipes', 'Blog', 'Shop', 'Forum', 'Wiki'];
const N = NAMES.length;
type Links = boolean[][]; // links[i][j]: page i links to page j

const fromPairs = (pairs: [number, number][]): Links => {
  const L = NAMES.map(() => NAMES.map(() => false));
  for (const [i, j] of pairs) L[i][j] = true;
  return L;
};

const SCENARIOS: { name: string; links: Links }[] = [
  {
    name: 'A small web',
    links: fromPairs([
      [0, 1], [0, 2], [0, 3],
      [1, 0], [1, 2],
      [2, 0], [2, 1], [2, 4],
      [3, 0],
      [4, 2], [4, 5],
      [5, 0], [5, 2], [5, 4],
    ]),
  },
  {
    name: 'Shop buys links',
    links: fromPairs([
      [0, 1], [0, 2], [0, 3],
      [1, 0], [1, 2], [1, 3],
      [2, 0], [2, 1], [2, 4], [2, 3],
      [3, 0],
      [4, 2], [4, 5], [4, 3],
      [5, 0], [5, 2], [5, 4], [5, 3],
    ]),
  },
  {
    name: 'A dead end',
    links: fromPairs([
      [0, 1], [0, 2], [0, 3],
      [1, 0], [1, 2],
      [2, 0], [2, 1], [2, 4],
      [4, 2], [4, 5],
      [5, 0], [5, 2], [5, 4],
    ]),
  },
];

/** Power iteration on the Google matrix. Returns r⁽⁰⁾ … r⁽ᵗ⁾. */
function pagerank(L: Links, d: number, iters: number): number[][] {
  const out = L.map((row) => row.filter(Boolean).length);
  let r = Array(N).fill(1 / N);
  const hist = [r];
  for (let t = 0; t < iters; t++) {
    const next = Array(N).fill((1 - d) / N);
    for (let i = 0; i < N; i++) {
      if (out[i] === 0) {
        for (let j = 0; j < N; j++) next[j] += (d * r[i]) / N; // dangling page: jump anywhere
      } else {
        for (let j = 0; j < N; j++) if (L[i][j]) next[j] += (d * r[i]) / out[i];
      }
    }
    r = next;
    hist.push(r);
  }
  return hist;
}

function Graph({ links, rank }: { links: Links; rank: number[] }) {
  const W = 380;
  const H = 340;
  const cx = W / 2;
  const cy = H / 2;
  const R = 125;
  const pos = range(N).map((i) => [cx + R * Math.cos(-Math.PI / 2 + (2 * Math.PI * i) / N), cy + R * Math.sin(-Math.PI / 2 + (2 * Math.PI * i) / N)]);
  const rad = rank.map((p) => 14 + 70 * p);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="graph" role="img" aria-label="Link graph; circle size shows PageRank">
      <defs>
        <marker id="pr-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="#8a93a3" />
        </marker>
      </defs>
      {links.flatMap((row, i) =>
        row.map((on, j) => {
          if (!on) return null;
          const [x1, y1] = pos[i];
          const [x2, y2] = pos[j];
          const dx = x2 - x1;
          const dy = y2 - y1;
          const len = Math.hypot(dx, dy);
          const ux = dx / len;
          const uy = dy / len;
          // bend each edge to its left so i→j and j→i don't overlap
          const mx = (x1 + x2) / 2 - uy * 18;
          const my = (y1 + y2) / 2 + ux * 18;
          const sx = x1 + ux * rad[i];
          const sy = y1 + uy * rad[i];
          const ex = x2 - ux * (rad[j] + 3);
          const ey = y2 - uy * (rad[j] + 3);
          return <path key={`${i}-${j}`} d={`M${sx} ${sy} Q${mx} ${my} ${ex} ${ey}`} fill="none" stroke="#b8bfcc" strokeWidth={1.6} markerEnd="url(#pr-arrow)" />;
        }),
      )}
      {pos.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={rad[i]} fill={categorical[i]} fillOpacity={0.9} stroke="#fff" strokeWidth={2} />
          <text x={x} y={y - 2} textAnchor="middle" className="node-label">
            {NAMES[i]}
          </text>
          <text x={x} y={y + 11} textAnchor="middle" className="node-value">
            {pct(rank[i], 0)}
          </text>
        </g>
      ))}
    </svg>
  );
}

function PageRankDemo() {
  const [links, setLinks] = useState<Links>(SCENARIOS[0].links);
  const [d, setD] = useState(0.85);
  const [iter, setIter] = useState(30);
  const hist = useMemo(() => pagerank(links, d, 60), [links, d]);
  const rank = hist[iter];
  const order = range(N).sort((a, b) => rank[b] - rank[a]);
  const change = iter > 0 ? Math.max(...rank.map((v, i) => Math.abs(v - hist[iter - 1][i]))) : NaN;

  const toggle = (i: number, j: number) => setLinks((L) => L.map((row, a) => row.map((v, b) => (a === i && b === j ? !v : v))));

  return (
    <>
      <Demo
        controls={
          <>
            <div className="preset-row">
              {SCENARIOS.map((s) => (
                <button type="button" key={s.name} className="btn-ghost" onClick={() => setLinks(s.links)}>
                  {s.name}
                </button>
              ))}
            </div>
            <Slider label="Damping d (prob. of following a link)" value={d} min={0} max={0.99} step={0.01} onChange={setD} hint="Google's original paper used d = 0.85" />
            <Slider label="Power-iteration steps" value={iter} min={0} max={60} step={1} onChange={setIter} />
            <Readout
              items={[
                { label: 'Top page', value: `${NAMES[order[0]]} (${pct(rank[order[0]])})`, tone: 'good' },
                { label: 'Lowest page', value: `${NAMES[order[N - 1]]} (${pct(rank[order[N - 1]])})` },
                { label: 'Largest change in last step', value: Number.isFinite(change) ? fmt(change) : '—', tone: change < 1e-4 ? 'good' : 'warn' },
              ]}
            />
          </>
        }
      >
        <Graph links={links} rank={rank} />
      </Demo>
      <div className="two-col">
        <div>
          <h3 className="mini-title">Edit the links (row links to column)</h3>
          <table className="link-matrix">
            <thead>
              <tr>
                <th />
                {NAMES.map((n) => (
                  <th key={n} scope="col">
                    {n.slice(0, 4)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {NAMES.map((n, i) => (
                <tr key={n}>
                  <th scope="row">{n}</th>
                  {NAMES.map((m, j) => (
                    <td key={m}>
                      <input type="checkbox" aria-label={`${n} links to ${m}`} checked={links[i][j]} disabled={i === j} onChange={() => toggle(i, j)} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div>
          <h3 className="mini-title">Convergence of power iteration</h3>
          <Plot
            xDomain={[0, 30]}
            yDomain={[0, 0.5]}
            height={260}
            width={480}
            series={NAMES.map((name, i) => ({ points: hist.slice(0, 31).map((r, t): Pt => [t, r[i]]), color: categorical[i], width: 2, label: name }))}
            overlay={({ sx, sy }) => iter <= 30 && <line x1={sx(iter)} x2={sx(iter)} y1={sy(0)} y2={sy(0.5)} stroke="#1d2433" strokeDasharray="4 4" />}
            xLabel="iteration"
            yLabel="rank"
          />
        </div>
      </div>
    </>
  );
}

export default function PageRank() {
  return (
    <article className="lesson">
      <LessonHeader
        kicker="Eigenvectors · Markov chains"
        title="PageRank: the eigenvector that organized the web"
        hook={
          <p>
            In 1998 two grad students asked: which web pages are important? Their answer — a page is important if important pages link to it — sounds circular. Linear algebra turns that circle into an{' '}
            <strong>eigenvector</strong>, and that eigenvector became Google.
          </p>
        }
      />

      <Section eyebrow="Application" title="Rank a tiny web">
        <p>
          Imagine a "random surfer" who, at each click, follows a random link on the current page with probability <Tex>d</Tex>, or gets bored and jumps to a random page with probability <Tex>1-d</Tex>. A page's
          PageRank is the fraction of time the surfer spends there in the long run.
        </p>
        <PageRankDemo />
        <Callout title="Things to notice">
          Home ranks highly not because it has many links <em>out</em>, but because many pages link <em>in</em>. Try "Shop buys links": four extra inbound links move Shop up — this is why link farms existed, and why
          search engines later fought them.
        </Callout>
      </Section>

      <Section eyebrow="The math" title="From random surfer to eigenvector">
        <p>
          Let <Tex>M</Tex> be the matrix with <Tex>{String.raw`M_{ji} = 1/\text{outdeg}(i)`}</Tex> if page <Tex>i</Tex> links to <Tex>j</Tex>. One click of the surfer updates the probability vector{' '}
          <Tex>{String.raw`\mathbf r`}</Tex> by
        </p>
        <Tex block>{String.raw`\mathbf r^{(t+1)} = d\,M\,\mathbf r^{(t)} + \frac{1-d}{n}\mathbf 1 \;=\; G\,\mathbf r^{(t)}.`}</Tex>
        <p>
          The long-run ranking is a vector that doesn't change: <Tex>{String.raw`G\mathbf r = \mathbf r`}</Tex>. It's an <strong>eigenvector with eigenvalue 1</strong>. Repeatedly multiplying by <Tex>G</Tex> —
          the iteration slider — is called <strong>power iteration</strong>, and it's how Google computed it for billions of pages.
        </p>
        <Expandable title="Why is there always an answer, and only one?" level="proof">
          <p>
            <Tex>G</Tex> is column-stochastic (columns sum to 1) with all entries positive, thanks to the random jump. The <strong>Perron–Frobenius theorem</strong> then guarantees: eigenvalue 1 is the largest, it's
            simple, and its eigenvector can be chosen with all positive entries. So the ranking exists, is unique, and is a genuine probability distribution.
          </p>
        </Expandable>
        <Expandable title="Why power iteration converges, and how fast" level="deeper">
          <p>
            Write the start vector in the eigenbasis: <Tex>{String.raw`\mathbf r^{(0)} = \mathbf r + \sum c_k\mathbf x_k`}</Tex>. After t steps, <Tex>{String.raw`\mathbf r^{(t)} = \mathbf r + \sum c_k\lambda_k^t\mathbf x_k`}</Tex>.
            For the Google matrix <Tex>{String.raw`|\lambda_2| \le d`}</Tex>, so the error shrinks like <Tex>{String.raw`d^{\,t}`}</Tex>. With <Tex>d = 0.85</Tex>, 50 iterations give <Tex>{String.raw`0.85^{50}\approx 3\times10^{-4}`}</Tex>.
            Push d toward 0.99 and watch convergence slow down in the plot.
          </p>
        </Expandable>
        <Expandable title="What's the damping for?">
          <ul>
            <li>
              <strong>Dead ends:</strong> a page with no outgoing links would trap the surfer (see "A dead end": Shop has no links). The standard fix sends the surfer anywhere.
            </li>
            <li>
              <strong>Traps:</strong> a group of pages linking only to each other would soak up all the rank. Random jumps let the surfer escape.
            </li>
            <li>
              <strong>Math:</strong> jumps make every entry of <Tex>G</Tex> positive, which is what Perron–Frobenius needs.
            </li>
          </ul>
          <p>
            Set <Tex>d = 0</Tex>: every page gets <Tex>1/n</Tex> (links don't matter). Set <Tex>d \to 1</Tex>: links matter completely, but convergence becomes slow and fragile.
          </p>
        </Expandable>
      </Section>

      <Section eyebrow="Beyond the examples" title="Where eigenvector ranking and Markov chains are used">
        <Applications
          items={[
            { icon: '📚', title: 'Science metrics', body: <p>Eigenfactor scores rank journals by citations from influential journals, not raw citation counts.</p> },
            { icon: '🧑‍🤝‍🧑', title: 'Social networks', body: <p>Eigenvector centrality finds influencers; similar ideas power "who to follow" suggestions.</p> },
            { icon: '🧬', title: 'Biology', body: <p>GeneRank and protein-network centrality highlight genes likely to matter for a disease.</p> },
            { icon: '🏈', title: 'Sports ranking', body: <p>Beating a strong team should count more — eigenvector methods rank college teams this way.</p> },
            { icon: '⌨️', title: 'Text prediction', body: <p>Markov chains (the same stochastic matrices) were the original next-word predictors.</p> },
            { icon: '📈', title: 'Economics', body: <p>Leontief input–output models and long-run market shares are stationary vectors of linear systems.</p> },
          ]}
        />
      </Section>

      <Section eyebrow="Check yourself" title="Try this">
        <TryThis
          items={[
            'Remove every link pointing to Wiki. Does its rank drop to zero? Why not? (Hint: what does 1 − d do?)',
            'Load "A dead end". Where does Shop\'s rank go if we did not handle dead ends? Why does it still have rank here?',
            'At d = 0.5, how many iterations until the largest change is below 10⁻⁴? At d = 0.95? Compare with dᵗ.',
            'Add one link so that Forum becomes the top page using as few edits as possible.',
          ]}
        />
      </Section>
    </article>
  );
}
