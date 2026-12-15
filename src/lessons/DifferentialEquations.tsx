import { useMemo, useState } from 'react';
import { Plot, type Pt, type Series } from '../components/Plot';
import { Slider } from '../components/Controls';
import { Tex } from '../components/Tex';
import { Applications, Callout, Demo, Expandable, LessonHeader, Readout, Section, TryThis } from '../components/Lesson';
import { integrate } from '../math/ode';
import { fmt, pct } from '../math/util';
import { color } from '../theme';

const DRINKABLE = 60;

function CoolingDemo() {
  const [k, setK] = useState(0.07);
  const [env, setEnv] = useState(22);
  const [T0, setT0] = useState(90);
  const [clicked, setClicked] = useState<Pt[]>([]);

  const curve = (t0: number, Ts: number): Pt[] => {
    const pts: Pt[] = [];
    for (let t = t0; t <= 60.0001; t += 0.5) pts.push([t, env + (Ts - env) * Math.exp(-k * (t - t0))]);
    return pts;
  };
  const drink = T0 > DRINKABLE && env < DRINKABLE ? Math.log((T0 - env) / (DRINKABLE - env)) / k : NaN;
  const halfLife = Math.log(2) / k;

  const series: Series[] = [
    ...clicked.map(([t0, Ts], i): Series => ({ points: curve(t0, Ts), color: color.gray, width: 1.6, label: i === 0 ? 'Solutions you clicked' : undefined })),
    { points: [[0, DRINKABLE], [60, DRINKABLE]], color: color.orange, dashed: true, width: 1.5, label: 'Drinkable (60 °C)' },
    { points: [[0, env], [60, env]], color: color.teal, dashed: true, width: 1.5, label: 'Room temperature' },
    { points: curve(0, T0), color: color.blue, width: 3, label: 'Your coffee' },
  ];
  if (Number.isFinite(drink) && drink <= 60) series.push({ points: [[drink, DRINKABLE]], color: color.orange, markers: true, width: 0 });

  return (
    <Demo
      controls={
        <>
          <Slider label="Starting temperature T₀" value={T0} min={60} max={100} step={1} onChange={setT0} format={(v) => `${v} °C`} />
          <Slider label="Room temperature" value={env} min={-10} max={40} step={1} onChange={setEnv} format={(v) => `${v} °C`} />
          <Slider
            label="Cooling rate k"
            value={k}
            min={0.01}
            max={0.25}
            step={0.005}
            onChange={setK}
            format={(v) => `${v.toFixed(3)} /min`}
            hint="Thin paper cup ≈ 0.1, insulated mug ≈ 0.02"
          />
          <Readout
            items={[
              { label: 'Drinkable after', value: Number.isFinite(drink) ? `${drink.toFixed(1)} min` : T0 <= DRINKABLE ? 'already!' : 'never (room too hot)', tone: 'good' },
              { label: 'Gap to room halves every', value: `${halfLife.toFixed(1)} min` },
            ]}
          />
          <button type="button" className="btn-ghost" onClick={() => setClicked([])} disabled={!clicked.length}>
            Clear clicked curves
          </button>
        </>
      }
    >
      <Plot
        xDomain={[0, 60]}
        yDomain={[-10, 100]}
        series={series}
        field={(_t, T) => [1, -k * (T - env)]}
        xLabel="time (minutes)"
        yLabel="temperature (°C)"
        onClick={(t, T) => setClicked((c) => [...c.slice(-5), [t, T]])}
      />
      <p className="caption">
        The little arrows are the <em>slope field</em>: at each (time, temperature) the equation tells you which way the temperature is heading. <strong>Click anywhere</strong> to start a new cup there.
      </p>
    </Demo>
  );
}

function SIRDemo() {
  const [R0, setR0] = useState(2.5);
  const [days, setDays] = useState(7);
  const [vac, setVac] = useState(0);
  const [distancing, setDistancing] = useState(0);

  const res = useMemo(() => {
    const gamma = 1 / days;
    const Reff = R0 * (1 - distancing / 100);
    const beta = Reff * gamma;
    const v = vac / 100;
    const I0 = 0.001;
    const f = (_t: number, y: number[]) => [-beta * y[0] * y[1], beta * y[0] * y[1] - gamma * y[1], gamma * y[1]];
    const h = 0.25;
    const { t, y } = integrate(f, [1 - v - I0, I0, v], 0, h, 365 / h, 'rk4');
    const S: Pt[] = [];
    const I: Pt[] = [];
    const R: Pt[] = [];
    let peak = 0;
    let peakDay = 0;
    t.forEach((ti, i) => {
      if (y[i][1] > peak) {
        peak = y[i][1];
        peakDay = ti;
      }
      if (i % 4 === 0) {
        S.push([ti, 100 * y[i][0]]);
        I.push([ti, 100 * y[i][1]]);
        R.push([ti, 100 * y[i][2]]);
      }
    });
    const everInfected = 1 - v - y[y.length - 1][0];
    return { S, I, R, peak, peakDay, everInfected, Reff, Rt0: Reff * (1 - v - I0) };
  }, [R0, days, vac, distancing]);

  const herd = res.Reff > 1 ? 1 - 1 / res.Reff : 0;

  return (
    <Demo
      controls={
        <>
          <Slider label="Basic reproduction number R₀" value={R0} min={0.8} max={6} step={0.1} onChange={setR0} hint="Flu ≈ 1.3, original COVID ≈ 2.5–3, measles ≈ 12–18" />
          <Slider label="Days infectious (1/γ)" value={days} min={2} max={14} step={1} onChange={setDays} format={(v) => `${v} days`} />
          <Slider label="Vaccinated before outbreak" value={vac} min={0} max={90} step={1} onChange={setVac} format={(v) => `${v}%`} />
          <Slider label="Contact reduction (distancing)" value={distancing} min={0} max={70} step={1} onChange={setDistancing} format={(v) => `${v}%`} />
          <Readout
            items={[
              { label: 'Peak: sick at the same time', value: `${pct(res.peak)} on day ${Math.round(res.peakDay)}`, tone: res.peak > 0.1 ? 'bad' : res.peak > 0.02 ? 'warn' : 'good' },
              { label: 'Ever infected', value: pct(res.everInfected) },
              { label: 'Starting Rₜ = R₀(1−d)·S₀', value: fmt(res.Rt0), tone: res.Rt0 > 1 ? 'bad' : 'good' },
              { label: 'Herd-immunity threshold', value: pct(herd, 0) },
            ]}
          />
        </>
      }
    >
      <Plot
        xDomain={[0, 365]}
        yDomain={[0, 100]}
        series={[
          { points: res.S, color: color.blue, width: 2.5, label: 'Susceptible S' },
          { points: res.I, color: color.red, width: 3, label: 'Infected I' },
          { points: res.R, color: color.green, width: 2.5, label: 'Recovered / immune R' },
        ]}
        xLabel="days since first cases"
        yLabel="% of population"
      />
    </Demo>
  );
}

export default function DifferentialEquations() {
  return (
    <article className="lesson">
      <LessonHeader
        kicker="Differential equations · modeling"
        title="Equations that predict the future"
        hook={
          <p>
            A differential equation doesn't tell you <em>what</em> something is — it tells you <em>how it changes</em>. That's exactly the kind of knowledge we usually have: "hot things cool faster than warm
            things", "a disease spreads when sick people meet healthy people". Write the rule of change down, and calculus turns it into a forecast.
          </p>
        }
      />

      <Section eyebrow="Application 1" title="When can I drink my coffee?">
        <p>
          Newton's law of cooling says the rate a drink loses heat is proportional to how much hotter it is than the room. If <Tex>T(t)</Tex> is the temperature after <Tex>t</Tex> minutes:
        </p>
        <Tex block>{String.raw`\frac{dT}{dt} = -k\,\bigl(T - T_{\text{room}}\bigr)`}</Tex>
        <p>Before solving anything, play with the model. Which knob changes the wait time the most?</p>
        <CoolingDemo />

        <Expandable title="Read the equation like a sentence">
          <p>
            <Tex>{String.raw`\tfrac{dT}{dt}`}</Tex> is "how fast the temperature changes, in °C per minute". The right side says that speed is <em>negative</em> (cooling) when{' '}
            <Tex>{String.raw`T > T_{\text{room}}`}</Tex>, and bigger when the gap is bigger. When <Tex>{String.raw`T = T_{\text{room}}`}</Tex> the change is zero — an <strong>equilibrium</strong>. Every arrow in the slope
            field is just this sentence evaluated at one point.
          </p>
        </Expandable>
        <Expandable title="Solving it by separation of variables" level="proof">
          <p>Let <Tex>{String.raw`u = T - T_{\text{room}}`}</Tex>. Then <Tex>{String.raw`u' = -ku`}</Tex>. Separate and integrate:</p>
          <Tex block>{String.raw`\int \frac{du}{u} = \int -k\,dt \;\Rightarrow\; \ln|u| = -kt + C \;\Rightarrow\; u(t) = u_0 e^{-kt}`}</Tex>
          <Tex block>{String.raw`T(t) = T_{\text{room}} + (T_0 - T_{\text{room}})\,e^{-kt}`}</Tex>
          <p>Setting <Tex>T(t^*) = 60</Tex> and solving gives the readout in the demo:</p>
          <Tex block>{String.raw`t^* = \frac{1}{k}\ln\frac{T_0 - T_{\text{room}}}{60 - T_{\text{room}}}`}</Tex>
        </Expandable>
        <Expandable title="Real use: estimating time of death" level="deeper">
          <p>
            Forensic investigators use the same law in reverse. A body cools from about 37 °C toward room temperature. Two temperature readings an hour apart pin down <Tex>k</Tex>; solving{' '}
            <Tex>{String.raw`t^* = \frac1k \ln\frac{37 - T_{\text{room}}}{T_{\text{now}} - T_{\text{room}}}`}</Tex> estimates how long ago death occurred. (Real practice adds corrections for clothing, body mass,
            and an initial plateau — a nice example of a model being refined, not thrown away.)
          </p>
        </Expandable>
      </Section>

      <Section eyebrow="Application 2" title="How an epidemic grows — and how to stop it">
        <p>
          Split a population into <strong>S</strong>usceptible, <strong>I</strong>nfected and <strong>R</strong>ecovered fractions. New infections happen when S-people meet I-people (rate <Tex>\beta</Tex>), and the
          sick recover at rate <Tex>\gamma</Tex>:
        </p>
        <Tex block>{String.raw`\frac{dS}{dt} = -\beta S I,\qquad \frac{dI}{dt} = \beta S I - \gamma I,\qquad \frac{dR}{dt} = \gamma I`}</Tex>
        <p>
          This is a <em>system</em> of nonlinear equations — there is no tidy formula for <Tex>I(t)</Tex>. Instead we solve it numerically (see the next lesson on Euler's method). This is the model public-health
          agencies used as a starting point in 2020.
        </p>
        <SIRDemo />
        <Callout title="The one number that matters">
          Look at <Tex>{String.raw`\frac{dI}{dt} = I(\beta S - \gamma)`}</Tex>. Infections grow exactly when <Tex>{String.raw`\beta S/\gamma > 1`}</Tex>, i.e. when <Tex>{String.raw`R_t = R_0 S > 1`}</Tex>. Vaccination
          lowers <Tex>S</Tex>, distancing lowers <Tex>\beta</Tex> — both are ways of pushing <Tex>R_t</Tex> below 1. Try getting the peak under 2% using the least vaccination possible.
        </Callout>
        <Expandable title="Where does βSI come from?">
          <p>
            It's the "law of mass action" borrowed from chemistry: if people mix randomly, the number of sick–healthy encounters per day is proportional to (number of S) × (number of I). Each encounter transmits with
            some probability; <Tex>\beta</Tex> bundles contact rate × transmission probability. That's why masks (lower probability) and distancing (fewer contacts) both act on the same parameter.
          </p>
        </Expandable>
        <Expandable title="Herd immunity threshold, derived" level="proof">
          <p>
            Growth requires <Tex>{String.raw`R_0 S > 1`}</Tex>. The outbreak cannot take off if <Tex>{String.raw`S < 1/R_0`}</Tex>, i.e. if the immune fraction exceeds
          </p>
          <Tex block>{String.raw`1 - \frac{1}{R_0}.`}</Tex>
          <p>For measles (<Tex>R_0\approx 15</Tex>) that's about 93% — which is why measles outbreaks reappear when vaccination rates slip just a few points.</p>
        </Expandable>
        <Expandable title="What this model gets wrong" level="deeper">
          <ul>
            <li>Everyone mixes with everyone equally — real contact networks have households, schools, and super-spreaders.</li>
            <li>No incubation period (the SEIR model adds an "Exposed" compartment).</li>
            <li>Immunity is permanent; parameters never change. Real forecasts update <Tex>\beta</Tex> as behavior changes.</li>
          </ul>
          <p>A good modeler knows the assumptions and asks which conclusions survive when they're relaxed. The "R below 1" logic survives remarkably well.</p>
        </Expandable>
      </Section>

      <Section eyebrow="Beyond the examples" title="Where differential equations run the world">
        <Applications
          items={[
            { icon: '💊', title: 'Drug dosing', body: <p>Pharmacokinetics models drug concentration with <Tex>{String.raw`C' = -kC + \text{dose}(t)`}</Tex> to choose safe, effective dosing intervals.</p> },
            { icon: '🔌', title: 'Electronics', body: <p>An RC circuit obeys <Tex>{String.raw`RC\,V' + V = V_{in}`}</Tex> — the same shape as coffee cooling. It sets the timing in camera flashes and filters.</p> },
            { icon: '🏦', title: 'Finance', body: <p>Continuous compounding <Tex>{String.raw`P' = rP`}</Tex> and the Black–Scholes PDE for pricing options.</p> },
            { icon: '🐟', title: 'Ecology', body: <p>Predator–prey (Lotka–Volterra) and logistic growth models set fishing quotas so populations don't collapse.</p> },
            { icon: '🌡️', title: 'Climate', body: <p>Energy-balance models are ODEs for Earth's temperature; full climate models are huge systems of PDEs.</p> },
            { icon: '🔍', title: 'Forensics', body: <p>Newton's cooling run backward estimates time of death.</p> },
          ]}
        />
      </Section>

      <Section eyebrow="Check yourself" title="Try this">
        <TryThis
          items={[
            'In the coffee demo, set room temperature to 65 °C. Why does the readout say "never"? What do the slope-field arrows do near 65 °C?',
            'Double k. What happens to the drinkable time? Prove from the formula that it exactly halves.',
            'In the SIR demo with R₀ = 3, find the smallest vaccination % that keeps the peak under 1%. Compare it with the herd-immunity threshold.',
            'Set R₀ = 2.5 and distancing to 30%. Then set distancing back to 0 and vaccinate 30%. Which flattens the curve more, and why does the formula Rₜ = R₀(1−d)S₀ predict this?',
          ]}
        />
      </Section>
    </article>
  );
}
