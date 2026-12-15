import type { ReactNode } from 'react';

/** Building blocks every lesson page is assembled from. */

export function LessonHeader({ kicker, title, hook }: { kicker: string; title: string; hook: ReactNode }) {
  return (
    <header className="lesson-header">
      <p className="kicker">{kicker}</p>
      <h1>{title}</h1>
      <div className="hook">{hook}</div>
    </header>
  );
}

export function Section({ title, eyebrow, children }: { title: string; eyebrow?: string; children: ReactNode }) {
  return (
    <section className="lesson-section">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2>{title}</h2>
      {children}
    </section>
  );
}

/** Visualization on the left, controls and readouts on the right (stacked on mobile). */
export function Demo({ children, controls }: { children: ReactNode; controls: ReactNode }) {
  return (
    <div className="demo">
      <div className="demo-viz">{children}</div>
      <aside className="demo-controls">{controls}</aside>
    </div>
  );
}

export function Readout({ items }: { items: { label: ReactNode; value: ReactNode; tone?: 'good' | 'bad' | 'warn' }[] }) {
  return (
    <dl className="readout">
      {items.map((it, i) => (
        <div key={i} className={it.tone}>
          <dt>{it.label}</dt>
          <dd>{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Callout({ kind = 'insight', title, children }: { kind?: 'insight' | 'warning' | 'real-world'; title?: string; children: ReactNode }) {
  const icon = kind === 'warning' ? '⚠️' : kind === 'real-world' ? '🌍' : '💡';
  return (
    <div className={`callout callout-${kind}`}>
      <span className="callout-icon" aria-hidden>
        {icon}
      </span>
      <div>
        {title && <strong>{title}</strong>}
        {children}
      </div>
    </div>
  );
}

export function Applications({ items }: { items: { icon: string; title: string; body: ReactNode }[] }) {
  return (
    <div className="applications">
      {items.map((it) => (
        <article key={it.title} className="app-card">
          <div className="app-icon" aria-hidden>
            {it.icon}
          </div>
          <h3>{it.title}</h3>
          <div>{it.body}</div>
        </article>
      ))}
    </div>
  );
}

export function TryThis({ items }: { items: ReactNode[] }) {
  return (
    <ol className="try-this">
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ol>
  );
}

/** Expandable explanation. Native <details> so it works without JS and with keyboards. */
export function Expandable({ title, children, level = 'core', open = false }: { title: string; children: ReactNode; level?: 'core' | 'deeper' | 'proof'; open?: boolean }) {
  const tag = level === 'proof' ? 'Proof' : level === 'deeper' ? 'Go deeper' : 'Explain';
  return (
    <details className={`expand expand-${level}`} open={open}>
      <summary>
        <span className="expand-tag">{tag}</span>
        {title}
      </summary>
      <div className="expand-body">{children}</div>
    </details>
  );
}
