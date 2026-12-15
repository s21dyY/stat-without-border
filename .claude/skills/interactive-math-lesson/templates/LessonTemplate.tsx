// Copy to src/lessons/<Topic>.tsx, replace every TODO, then register it in src/lessons/index.ts.
import { useMemo, useState } from 'react';
import { Plot, type Pt } from '../components/Plot';
import { Slider } from '../components/Controls';
import { Tex } from '../components/Tex';
import { Applications, Callout, Demo, Expandable, LessonHeader, Readout, Section, TryThis } from '../components/Lesson';
import { fmt } from '../math/util';
import { color } from '../theme';

/** One interactive model of the APPLICATION (not of the abstract method). */
function ApplicationDemo() {
  const [a, setA] = useState(1); // TODO: a real-world parameter, with real units

  // Heavy numerics live in src/math/*.ts (tested); memoize on the parameters.
  const curve = useMemo(() => Array.from({ length: 201 }, (_, i): Pt => [i / 20, Math.exp(-a * (i / 20))]), [a]);

  return (
    <Demo
      controls={
        <>
          <Slider label="TODO parameter" value={a} min={0.1} max={3} step={0.05} onChange={setA} format={(v) => `${v.toFixed(2)} /s`} hint="TODO: anchor to reality, e.g. 'typical value ≈ 1.2'" />
          <Readout items={[{ label: 'TODO: the number that answers the hook question', value: fmt(1 / a), tone: 'good' }]} />
        </>
      }
    >
      <Plot xDomain={[0, 10]} yDomain={[0, 1]} series={[{ points: curve, color: color.blue, width: 3, label: 'TODO' }]} xLabel="TODO (units)" yLabel="TODO (units)" />
    </Demo>
  );
}

export default function TopicLesson() {
  return (
    <article className="lesson">
      <LessonHeader kicker="TODO area" title="TODO: title that names the payoff" hook={<p>TODO: a concrete real-world question. Why does this math exist? Who uses it?</p>} />

      <Section eyebrow="Application" title="TODO: the hook question">
        <p>TODO: set up the model in words, then the key equation:</p>
        <Tex block>{String.raw`y' = -a\,y`}</Tex>
        <ApplicationDemo />
        <Callout title="TODO: the key insight">TODO: what should the learner notice while playing?</Callout>
        <Expandable title="TODO: plain-language intuition">…</Expandable>
        <Expandable title="TODO: derivation / theorem" level="proof">…</Expandable>
        <Expandable title="TODO: limitations & real practice" level="deeper">…</Expandable>
      </Section>

      <Section eyebrow="Beyond the examples" title="Where TODO is used">
        <Applications
          items={[
            { icon: '🏥', title: 'TODO field', body: <p>TODO: how, specifically.</p> },
            // …six cards from different fields
          ]}
        />
      </Section>

      <Section eyebrow="Check yourself" title="Try this">
        <TryThis items={['TODO: a challenge that requires the demo, ending with "why?"']} />
      </Section>
    </article>
  );
}
