# Math Without Borders

Interactive, **application-first** lessons in college mathematics. Every lesson starts from a real problem, lets you drag parameters and watch graphs respond, and keeps derivations and proofs in expandable panels.

| Lesson | Hook question | Interactive demos |
| --- | --- | --- |
| Differential equations | When can I drink my coffee? How do we stop an epidemic? | Slope field with click-to-start solutions, SIR model with vaccination and distancing |
| Euler's method | Why do planets in video games fly away? | Step-size explorer with a stability warning, a convergence plot (Euler vs RK4), and orbit energy drift |
| SVD | How can you store a photo with 80% fewer numbers? | Rank-k image compression (including your own photo), rotate → stretch → rotate geometry |
| PageRank | How did Google decide which page matters? | Editable link graph, damping, and power-iteration convergence |
| Fourier series | How does your phone compress a song? | Harmonic synthesis you can **listen to**, and a noise filter built on the DFT |

## Stack

- **TypeScript + React 18**, bundled with **Vite**
- **KaTeX** for math, and a hand-written SVG `Plot` component (no chart library)
- Numerics (RK4, Jacobi SVD, DFT, power iteration) written in TypeScript and tested with **Vitest**
- Deployed on **Vercel**; every push to `main` goes to production

## Develop

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # numerical tests
npm run build    # type-check + production build into dist/
```

## Adding a lesson

This repo includes a Claude Code skill at [`.claude/skills/interactive-math-lesson/`](.claude/skills/interactive-math-lesson/SKILL.md). It describes the teaching structure, the component APIs and the deploy steps, and ships with a lesson template. In Claude Code, ask for something like *"add a lesson on least squares regression"* and the skill guides the build.

By hand:

1. Copy `.claude/skills/interactive-math-lesson/templates/LessonTemplate.tsx` to `src/lessons/YourTopic.tsx`.
2. Put the numerics in `src/math/` and add tests for them.
3. Register the lesson in `src/lessons/index.ts`.
