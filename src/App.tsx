import { useEffect, useState } from 'react';
import { lessons } from './lessons';
import Home from './lessons/Home';

function useHashRoute() {
  const read = () => window.location.hash.replace(/^#\/?/, '');
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => {
      setRoute(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export default function App() {
  const route = useHashRoute();
  const idx = lessons.findIndex((l) => l.slug === route);
  const lesson = idx >= 0 ? lessons[idx] : null;

  useEffect(() => {
    document.title = lesson ? `${lesson.title} · Math Without Borders` : 'Math Without Borders';
  }, [lesson]);

  return (
    <div className="app">
      <header className="topbar">
        <a href="#/" className="brand">
          <span className="brand-mark">∂</span> Math Without Borders
        </a>
        <nav aria-label="Lessons">
          {lessons.map((l) => (
            <a key={l.slug} href={`#/${l.slug}`} aria-current={l.slug === route ? 'page' : undefined}>
              {l.short}
            </a>
          ))}
        </nav>
      </header>
      <main>
        {lesson ? <lesson.Component key={lesson.slug} /> : <Home />}
        {lesson && (
          <nav className="pager" aria-label="Lesson navigation">
            {idx > 0 ? <a href={`#/${lessons[idx - 1].slug}`}>← {lessons[idx - 1].title}</a> : <a href="#/">← All lessons</a>}
            {idx < lessons.length - 1 ? <a href={`#/${lessons[idx + 1].slug}`}>{lessons[idx + 1].title} →</a> : <a href="#/">All lessons →</a>}
          </nav>
        )}
      </main>
      <footer className="footer">Built with TypeScript, React and KaTeX. All computation runs in your browser.</footer>
    </div>
  );
}
