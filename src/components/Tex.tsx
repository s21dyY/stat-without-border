import katex from 'katex';
import 'katex/dist/katex.min.css';
import { useMemo } from 'react';

/** Render a LaTeX string with KaTeX. Use `block` for display math. */
export function Tex({ children, block = false }: { children: string; block?: boolean }) {
  const html = useMemo(
    () => katex.renderToString(children, { displayMode: block, throwOnError: false, strict: 'ignore' }),
    [children, block],
  );
  const Tag = block ? 'div' : 'span';
  return <Tag className={block ? 'tex-block' : 'tex'} dangerouslySetInnerHTML={{ __html: html }} />;
}
