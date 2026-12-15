import { lessons } from '.';

export default function Home() {
  return (
    <article className="home">
      <header className="home-hero">
        <p className="kicker">Interactive college math</p>
        <h1>Math you can touch, for problems that matter.</h1>
        <p className="lede">
          Every lesson starts with a real question — an epidemic, a compressed photo, a search engine — and lets you change the parameters and watch the math respond. Explanations and proofs are there when you want
          them, folded away when you don't.
        </p>
      </header>
      <div className="lesson-grid">
        {lessons.map((l, i) => (
          <a key={l.slug} href={`#/${l.slug}`} className="lesson-card">
            <span className="lesson-num">{String(i + 1).padStart(2, '0')}</span>
            <span className="lesson-area">{l.area}</span>
            <h2>{l.title}</h2>
            <p className="lesson-q">“{l.question}”</p>
            <ul className="tags">
              {l.applications.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </a>
        ))}
      </div>
      <section className="how">
        <h2>How each lesson works</h2>
        <ol>
          <li><strong>A real question.</strong> Why does this math exist? Who uses it?</li>
          <li><strong>Play first.</strong> Sliders and clickable graphs before any formulas.</li>
          <li><strong>Then the method.</strong> The key equations, with expandable explanations, derivations and proofs.</li>
          <li><strong>Where else it shows up.</strong> Applications across science, engineering, and tech.</li>
          <li><strong>Try this.</strong> Short challenges that use the interactive demos.</li>
        </ol>
      </section>
    </article>
  );
}
