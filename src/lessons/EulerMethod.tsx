import { useMemo, useState } from 'react';
import { Plot, type Pt } from '../components/Plot';
import { Check, Slider } from '../components/Controls';
import { Tex } from '../components/Tex';
import { Applications, Callout, Demo, Expandable, LessonHeader, Readout, Section, TryThis } from '../components/Lesson';
import { integrate, rk4Step } from '../math/ode';
import { fmt } from '../math/util';
import { color } from '../theme';

const K = 0.15;
const ENV = 20;
const TS = 90;
const T_END = 40;
const exact = (t: number) => ENV + (TS - ENV) * Math.exp(-K * t);
const cooling = (_t: number, y: number[]) => [-K * (y[0] - ENV)];

function EulerCooling() {
  const [h, setH] = useState(4);

  const pts = useMemo(() => {
    const n = Math.floor(T_END / h + 1e-9);
    const { t, y } = integrate(cooling, [TS], 0, h, n, 'euler');
    return t.map((ti, i): Pt => [ti, y[i][0]]);
  }, [h]);
  const exactPts = useMemo(() => Array.from({ length: 201 }, (_, i): Pt => [(i * T_END) / 200, exact((i * T_END) / 200)]), []);

  const last = pts[pts.length - 1];
  const err = Math.abs(last[1] - exact(last[0]));
  const hk = h * K;
  const ys = pts.map((p) => p[1]);
  const yDomain: [number, number] = [Math.max(-250, Math.min(0, ...ys) - 5), Math.min(350, Math.max(100, ...ys) + 5)];

  return (
    <Demo
      controls={
        <>
          <Slider label="Step size h" value={h} min={0.5} max={16} step={0.5} onChange={setH} format={(v) => `${v} min`} />
          <Readout
            items={[
              { label: 'Steps taken', value: pts.length - 1 },
              { label: 'Growth factor per step 1 − hk', value: fmt(1 - hk), tone: hk < 1 ? 'good' : hk < 2 ? 'warn' : 'bad' },
              { label: `Error at t = ${fmt(last[0])}`, value: `${fmt(err)} °C`, tone: err < 1 ? 'good' : err < 10 ? 'warn' : 'bad' },
            ]}
          />
          {hk >= 2 ? (
            <Callout kind="warning" title="Unstable!">
              hk = {fmt(hk)} &gt; 2, so each step multiplies the error by |1 − hk| &gt; 1. The simulation explodes even though real coffee never does.
            </Callout>
          ) : hk > 1 ? (
            <Callout kind="warning" title="Overshoot">
              hk = {fmt(hk)} &gt; 1: each step jumps <em>past</em> room temperature, so the answer zig-zags.
            </Callout>
          ) : (
            <Callout>Shrink h and watch the error shrink in proportion — halve h, halve the error.</Callout>
          )}
        </>
      }
    >
      <Plot
        xDomain={[0, T_END]}
        yDomain={yDomain}
        series={[
          { points: exactPts, color: color.blue, width: 3, label: 'Exact solution' },
          { points: pts, color: color.orange, width: 2, markers: true, label: "Euler's method" },
          { points: [[0, ENV], [T_END, ENV]], color: color.teal, dashed: true, width: 1.5, label: 'Room temperature' },
        ]}
        xLabel="time (minutes)"
        yLabel="temperature (°C)"
      />
    </Demo>
  );
}

function ConvergencePlot() {
  const data = useMemo(() => {
    const hs = [2, 1, 0.5, 0.25, 0.125, 0.0625, 0.03125];
    const T = 8;
    const err = (h: number, m: 'euler' | 'rk4') => {
      const n = Math.round(T / h);
      const { y } = integrate(cooling, [TS], 0, h, n, m);
      return Math.abs(y[n][0] - exact(T));
    };
    return {
      euler: hs.map((h): Pt => [Math.log10(h), Math.log10(err(h, 'euler'))]),
      rk4: hs.map((h): Pt => [Math.log10(h), Math.log10(err(h, 'rk4'))]),
    };
  }, []);
  return (
    <Plot
      xDomain={[-1.6, 0.4]}
      yDomain={[-12, 2]}
      height={300}
      series={[
        { points: data.euler, color: color.orange, markers: true, label: 'Euler — slope ≈ 1' },
        { points: data.rk4, color: color.purple, markers: true, label: 'Runge–Kutta 4 — slope ≈ 4' },
      ]}
      xLabel="log₁₀(step size h)"
      yLabel="log₁₀(error)"
    />
  );
}

type OrbitMethod = 'euler' | 'symplectic' | 'rk4';
const METHODS: OrbitMethod[] = ['euler', 'symplectic', 'rk4'];
const ORBIT_COLORS: Record<OrbitMethod, string> = { euler: color.orange, symplectic: color.green, rk4: color.purple };
const ORBIT_LABELS: Record<OrbitMethod, string> = { euler: 'Forward Euler', symplectic: 'Semi-implicit Euler', rk4: 'Runge–Kutta 4' };

function simulateOrbit(method: OrbitMethod, h: number, T: number) {
  let s = [1, 0, 0, 1]; // x, y, vx, vy — circular orbit with GM = 1, period 2π
  const f = (_t: number, u: number[]) => {
    const r3 = Math.hypot(u[0], u[1]) ** 3;
    return [u[2], u[3], -u[0] / r3, -u[1] / r3];
  };
  const n = Math.ceil(T / h);
  const every = Math.max(1, Math.floor(n / 3000));
  const pts: Pt[] = [[s[0], s[1]]];
  for (let i = 0; i < n; i++) {
    if (method === 'euler') {
      const d = f(0, s);
      s = s.map((v, j) => v + h * d[j]);
    } else if (method === 'symplectic') {
      const d = f(0, s);
      const vx = s[2] + h * d[2];
      const vy = s[3] + h * d[3];
      s = [s[0] + h * vx, s[1] + h * vy, vx, vy];
    } else {
      s = rk4Step(f, 0, s, h);
    }
    if (i % every === 0) pts.push([s[0], s[1]]);
    if (Math.hypot(s[0], s[1]) > 100) break;
  }
  const energy = 0.5 * (s[2] ** 2 + s[3] ** 2) - 1 / Math.hypot(s[0], s[1]);
  return { pts, energy };
}

function OrbitDemo() {
  const [h, setH] = useState(0.1);
  const [orbits, setOrbits] = useState(3);
  const [show, setShow] = useState<Record<OrbitMethod, boolean>>({ euler: true, symplectic: true, rk4: false });
  const methods = METHODS;
  const sims = useMemo(
    () => Object.fromEntries(METHODS.map((m) => [m, simulateOrbit(m, h, orbits * 2 * Math.PI)])) as Record<OrbitMethod, ReturnType<typeof simulateOrbit>>,
    [h, orbits],
  );

  return (
    <Demo
      controls={
        <>
          <Slider label="Time step h" value={h} min={0.01} max={0.4} step={0.01} onChange={setH} hint="One orbit takes 2π ≈ 6.28 time units" />
          <Slider label="Number of orbits" value={orbits} min={1} max={10} step={1} onChange={setOrbits} />
          {methods.map((m) => (
            <Check key={m} label={ORBIT_LABELS[m]} color={ORBIT_COLORS[m]} checked={show[m]} onChange={(v) => setShow({ ...show, [m]: v })} />
          ))}
          <Readout
            items={methods.map((m) => {
              const drift = (sims[m].energy - -0.5) / 0.5;
              return { label: `${ORBIT_LABELS[m]} energy drift`, value: `${drift > 0 ? '+' : ''}${(drift * 100).toFixed(2)}%`, tone: Math.abs(drift) < 0.01 ? 'good' : Math.abs(drift) < 0.2 ? 'warn' : 'bad' };
            })}
          />
        </>
      }
    >
      <Plot
        xDomain={[-2.5, 2.5]}
        yDomain={[-2.5, 2.5]}
        width={460}
        height={450}
        series={[
          { points: Array.from({ length: 129 }, (_, i): Pt => [Math.cos((i * Math.PI) / 64), Math.sin((i * Math.PI) / 64)]), color: color.blue, dashed: true, width: 1.5, label: 'True orbit' },
          ...methods.filter((m) => show[m]).map((m) => ({ points: sims[m].pts, color: ORBIT_COLORS[m], width: 1.8, label: ORBIT_LABELS[m] })),
        ]}
        overlay={({ sx, sy }) => <circle cx={sx(0)} cy={sy(0)} r={9} fill="#f5b700" stroke="#c98a00" />}
        xLabel="x"
        yLabel="y"
      />
    </Demo>
  );
}

export default function EulerMethod() {
  return (
    <article className="lesson">
      <LessonHeader
        kicker="Numerical methods"
        title="Euler's method: simulating the world one step at a time"
        hook={
          <p>
            Most differential equations that matter — weather, epidemics, a car crash in a video game — have no formula for their solution. Computers solve them anyway, by taking tiny steps. Euler's method is the
            simplest way to do it, and understanding <em>how it fails</em> is the key to every simulation you'll ever trust.
          </p>
        }
      />

      <Section eyebrow="The idea" title="Follow the arrow, then look again">
        <p>
          A differential equation <Tex>{String.raw`y' = f(t, y)`}</Tex> tells you the slope at every point. So: stand at your current point, walk a short distance <Tex>h</Tex> in the direction of the slope, and repeat.
        </p>
        <Tex block>{String.raw`y_{n+1} = y_n + h\, f(t_n, y_n), \qquad t_{n+1} = t_n + h`}</Tex>
        <p>Here's the cooling coffee from the previous lesson (<Tex>{String.raw`T' = -0.15\,(T - 20)`}</Tex>), simulated with Euler's method. Each orange segment is one step along the tangent line.</p>
        <EulerCooling />
        <Expandable title="Why is it the tangent line?">
          <p>
            Taylor's theorem says <Tex>{String.raw`y(t+h) = y(t) + h\,y'(t) + \tfrac{h^2}{2}y''(\xi)`}</Tex>. Euler keeps the first two terms — the tangent line — and throws away the rest. The thrown-away piece,
            of size <Tex>{String.raw`\tfrac{h^2}{2}|y''|`}</Tex>, is the <strong>local error</strong> made on each step.
          </p>
        </Expandable>
        <Expandable title="Why the error is proportional to h (first-order)" level="proof">
          <p>
            Each step makes an error of order <Tex>h^2</Tex>. To reach a fixed time <Tex>T</Tex> you take <Tex>T/h</Tex> steps, so the errors add up to roughly <Tex>{String.raw`(T/h)\cdot C h^2 = C T h`}</Tex>. Global
            error <Tex>{String.raw`= O(h)`}</Tex>: halve the step, halve the error, double the work. That's the slope-1 line below.
          </p>
        </Expandable>
        <Expandable title="Why it explodes when hk > 2" level="proof">
          <p>For <Tex>{String.raw`y' = -k(y - c)`}</Tex>, one Euler step gives</p>
          <Tex block>{String.raw`y_{n+1} - c = (1 - hk)\,(y_n - c) \;\Rightarrow\; y_n - c = (1-hk)^n (y_0 - c).`}</Tex>
          <p>
            The true gap shrinks like <Tex>{String.raw`e^{-kt}`}</Tex>. The numerical gap shrinks only if <Tex>{String.raw`|1 - hk| < 1`}</Tex>, i.e. <Tex>{String.raw`0 < h < 2/k`}</Tex>. This is called the{' '}
            <strong>stability limit</strong>. "Stiff" problems — chemistry, circuits — have huge <Tex>k</Tex>, forcing tiny steps, which is why engineers use implicit methods for them.
          </p>
        </Expandable>
      </Section>

      <Section eyebrow="Accuracy vs cost" title="How fast does the error shrink?">
        <p>
          On a log–log plot, an error that behaves like <Tex>{String.raw`C h^p`}</Tex> is a straight line with slope <Tex>p</Tex>. Euler has <Tex>p=1</Tex>. The classic Runge–Kutta method (RK4) samples the slope four
          times per step and gets <Tex>p=4</Tex>: halving <Tex>h</Tex> cuts the error 16×.
        </p>
        <ConvergencePlot />
        <Expandable title="What is RK4 actually doing?" level="deeper">
          <p>Instead of trusting the slope at the start of the step, it estimates the slope at the start, twice at the midpoint, and at the end, then takes a weighted average:</p>
          <Tex block>{String.raw`y_{n+1} = y_n + \tfrac{h}{6}\left(k_1 + 2k_2 + 2k_3 + k_4\right)`}</Tex>
          <p>It's Simpson's rule for ODEs. Python's <code>scipy.integrate.solve_ivp</code> defaults to RK45, an adaptive cousin that also picks <Tex>h</Tex> automatically.</p>
        </Expandable>
      </Section>

      <Section eyebrow="Application" title="Why game planets fly away (and how engines fix it)">
        <p>
          A planet orbiting a sun obeys Newton's law <Tex>{String.raw`\ddot{\mathbf r} = -\mathbf r/|\mathbf r|^3`}</Tex>. Write it as a first-order system in position and velocity and apply Euler. The exact orbit is a
          circle that repeats forever. Forward Euler's orbit spirals <em>outward</em>: every step slightly overshoots along the tangent, adding a little energy each time.
        </p>
        <OrbitDemo />
        <Callout title="A one-line fix with big consequences">
          <p>
            <strong>Semi-implicit (symplectic) Euler</strong> updates velocity first, then uses the <em>new</em> velocity to move the position. Same cost, same order of accuracy — but its energy error stays bounded
            forever instead of growing. That's why physics engines in games (Box2D, Unity, Godot) use it, and why astronomers simulate the solar system for billions of years with its higher-order relatives.
          </p>
        </Callout>
        <Expandable title="Why forward Euler gains energy on an orbit" level="deeper">
          <p>
            For uniform circular motion the velocity is perpendicular to the position. Forward Euler moves along the tangent: <Tex>{String.raw`|\mathbf r_{n+1}|^2 = |\mathbf r_n|^2 + h^2|\mathbf v_n|^2`}</Tex>, so the
            radius grows by a factor of about <Tex>{String.raw`\sqrt{1+h^2}`}</Tex> every step — always outward, never back. Errors that all push the same way accumulate; errors that alternate cancel.
          </p>
        </Expandable>
        <Callout kind="real-world" title="You've used Euler's method if you've trained a neural network">
          Gradient descent, <Tex>{String.raw`\theta_{n+1} = \theta_n - \eta\,\nabla L(\theta_n)`}</Tex>, is exactly Euler's method applied to the "gradient flow" ODE <Tex>{String.raw`\theta' = -\nabla L(\theta)`}</Tex>.
          The learning rate <Tex>\eta</Tex> is the step size — and a learning rate that's too big makes training diverge for the same reason the coffee simulation exploded when <Tex>{String.raw`hk > 2`}</Tex>.
        </Callout>
      </Section>

      <Section eyebrow="Beyond the examples" title="Where step-by-step simulation is used">
        <Applications
          items={[
            { icon: '🎮', title: 'Game physics', body: <p>Every frame (h ≈ 1/60 s) an engine advances positions and velocities with a semi-implicit Euler step.</p> },
            { icon: '🚀', title: 'Spaceflight', body: <p>Trajectory design integrates gravity from many bodies with high-order adaptive methods; tiny errors become thousands of km.</p> },
            { icon: '🌦️', title: 'Weather forecasting', body: <p>Forecast models step the atmosphere forward minutes at a time; the stability limit links the time step to the grid size (CFL condition).</p> },
            { icon: '🧠', title: 'Machine learning', body: <p>Gradient descent is Euler's method; "neural ODEs" and diffusion-model samplers use ODE solvers directly.</p> },
            { icon: '⚡', title: 'Circuit simulation', body: <p>SPICE simulates chips with implicit methods because circuits are stiff — explicit Euler would need absurdly small steps.</p> },
            { icon: '🦠', title: 'Epidemic forecasting', body: <p>The SIR curves in the previous lesson were drawn by a numerical solver, not a formula.</p> },
          ]}
        />
      </Section>

      <Section eyebrow="Check yourself" title="Try this">
        <TryThis
          items={[
            'In the coffee demo, find the largest h for which the Euler curve never dips below room temperature. Explain it with the factor 1 − hk.',
            'Read the error at h = 2 and h = 1. Is the ratio close to 2? What does that say about the order of the method?',
            'In the orbit demo, set h = 0.05 and 10 orbits. Then double h. How does forward Euler\'s energy drift change? How does semi-implicit Euler\'s?',
            'RK4 costs 4 slope evaluations per step. For an error of 10⁻⁶ on the convergence plot, which method needs fewer total evaluations?',
          ]}
        />
      </Section>
    </article>
  );
}
