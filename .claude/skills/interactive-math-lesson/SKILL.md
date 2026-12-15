---
name: interactive-math-lesson
description: Build or extend an interactive, application-first website that teaches college-level math (differential equations, numerical methods like Euler/RK4, linear algebra like SVD/eigenvectors/PageRank, Fourier analysis, probability, optimization, etc.) with TypeScript + React, live graphs, parameter sliders and expandable explanations, then publish it to GitHub and deploy on Vercel. Use when the user asks to add a new math lesson or topic, create a math-teaching web page, make a math concept interactive, or deploy/update the math site.
---

# Interactive math lesson builder

This skill builds lessons for **Math Without Borders**, a Vite + React + TypeScript site that teaches college math through its **applications**. Each lesson is a single page with live, parameter-driven
visualizations and folded-away explanations. Everything runs in the browser, with no backend.

## Core principle: application first

Students should finish a lesson knowing **why the method exists and who uses it**, not only how to run it. Every lesson follows this arc, in this order:

1. **A real question** (`LessonHeader` hook + first `Section`). Open with a concrete problem: "When can I drink my coffee?", "How do you store a photo with fewer numbers?". Never open with a definition.
2. **Play first** (`Demo`). Give the learner an interactive model of the application *before* the derivation. Sliders use real-world units and ranges (°C, days, %, Hz) and include hints that anchor them to reality ("measles ≈ 12–18").
3. **Then the method.** Show the key equation(s) with `Tex`, connected explicitly to what the learner just manipulated.
4. **Layered explanations** (`Expandable`):
   - `level="core"` (**Explain**): intuition in plain words.
   - `level="proof"` (**Proof**): derivation, theorem, or error analysis.
   - `level="deeper"` (**Go deeper**): limitations, real-world refinements, connections to other lessons.
5. **Where it is used** (`Applications`). Six cards drawn from different fields (tech, medicine, engineering, science, finance, AI). Each card says *how* the math is used, in one or two sentences.
6. **Try this** (`TryThis`). Three or four challenges that **require using the demos** and end with "why?".

Also weave in at least one `Callout kind="real-world"` that links the concept to something surprising, for example "gradient descent is Euler's method".

## Project layout

```
src/
  components/
    Plot.tsx        SVG plot: lines, markers, direction fields, onClick, overlay, xTicks
    Controls.tsx    Slider, Segmented (radio buttons), Check
    Lesson.tsx      LessonHeader, Section, Demo, Readout, Callout, Applications, TryThis, Expandable
    Tex.tsx         KaTeX renderer: <Tex>{String.raw`...`}</Tex>, add `block` for display math
  math/
    ode.ts          eulerStep, rk4Step, integrate
    linalg.ts       svd (one-sided Jacobi), lowRank, transpose
    util.ts         niceTicks, fmt, pct, range, mulberry32 (seeded RNG), gaussian
    math.test.ts    vitest tests for all numerics
  lessons/
    index.ts        lesson registry (order = nav order)
    Home.tsx        landing page cards, generated from the registry
    <Topic>.tsx     one file per lesson
  theme.ts          plot colors with fixed meanings
  styles.css        all styling (no CSS framework)
```

Routing is hash-based (`#/svd`), so Vercel needs no rewrites.

## Adding a new lesson: step by step

1. **Plan the application before the math.** Write down the hook question, one or two demos, which parameters the learner controls, what the readouts compute, and six application cards.
2. **Put numerics in `src/math/`**, not in components. Keep the functions pure and typed, and add tests to `src/math/math.test.ts`: a known closed-form answer, the convergence order, or a reconstruction identity.
3. **Copy `templates/LessonTemplate.tsx`** (next to this file) to `src/lessons/<Topic>.tsx` and fill it in.
4. **Register the lesson** in `src/lessons/index.ts` with `slug`, `title`, `short` (nav label), `area`, `question` (the hook), `applications` (three tags) and `Component`.
5. **Verify** by running `npm test` and `npm run build`; both must pass. Then `npm run dev` and look at the page. With Chrome available, take a headless screenshot:
   `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --window-size=1280,2400 --virtual-time-budget=4000 --screenshot=out.png "http://localhost:5173/#/<slug>"`
6. **Ship**: commit, push, and Vercel redeploys automatically (see Deploy below).

## Component conventions

- **`Plot`**: pass `xDomain` / `yDomain` explicitly. Choose fixed domains so axes don't jump while dragging; compute bounds only when values can legitimately explode, and clamp them (see `EulerMethod.tsx`). Use `field` for slope fields, `onClick` for "click to set the initial condition", `overlay` for custom SVG (arrows, a sun, stems), and `markers` for discrete steps. For square geometry, use `width={460} height={450}` so units stay equal.
- **Colors** (`theme.ts`) keep one meaning across lessons: blue = main or exact quantity, orange = approximation or threshold, red = danger or error, green = good or recovered, gray = reference or background.
- **`Slider`**: always give a `format` that shows units. Choose `min`, `max` and `step` so every value is numerically safe; no NaN, no freezing.
- **`Readout`**: show the numbers that answer the hook question ("Drinkable after 8.3 min"). Use `tone` (`good`/`warn`/`bad`) to flag outcomes.
- **Performance**: wrap heavy computation in `useMemo` keyed on the parameters. Keep each recompute under about 30 ms so sliders feel live. Downsample long trajectories to ≤3000 points.
- **Math text**: use `String.raw` template literals inside `<Tex>` so backslashes survive.
- **Determinism**: use `mulberry32(seed)` for random data, so every visitor sees the same figure.
- **Privacy**: user uploads (images, data) are processed in the browser only. Say so in the UI.
- **Accessibility**: use `Expandable`, which is native `<details>`, and the labelled `Slider` / `Segmented`. Never encode meaning by color alone; add legend labels.

## Pitfalls

- KaTeX: `\text{}` needs `String.raw`, and in JSX `{` inside text must be wrapped as an expression: `<Tex>{String.raw`\frac{a}{b}`}</Tex>`.
- Don't call DOM APIs (`document.createElement`) during render; do it in `useEffect` (see `SVD.tsx`).
- Explicit Euler and other numerics can blow up. That is often the lesson, but `Plot` clamps pixel coordinates, so make sure the readouts also handle `Infinity`/`NaN` (`fmt` does).
- TypeScript is `strict` with `noUnusedLocals`, and `npm run build` type-checks first.

## Ideas for future lessons

Each pairs a topic with its application hook:
- Least squares / linear regression: fit a trend to real data and see how outliers pull the line.
- Laplace transforms: car suspension (damped oscillator) and step response.
- Gradient descent and convexity: train a tiny model, with learning-rate stability.
- Markov chains: weather or text generation, with stationary distributions.
- Newton's method: GPS position solving, square roots, basins of attraction.
- Linear programming: diet or production planning with a draggable feasible region.
- Heat equation (PDE): cooling a rod, with explicit-scheme stability.
- Bayes' theorem: medical test false positives.
- Complex numbers and phasors: AC circuits.

## Deploy (GitHub + Vercel)

The repo is connected to Vercel, so **every push to `main` deploys to production**, and pushes to other branches get preview URLs.

- First-time GitHub setup: `gh repo create <name> --public --source=. --push`
- First-time Vercel setup, either way:
  - Dashboard: vercel.com/new → import the GitHub repo. The framework (Vite) is auto-detected from `vercel.json`.
  - CLI: `npx vercel login`, then `npx vercel link`, then `npx vercel --prod`. Connecting the Git repo in the project settings enables auto-deploy on push.
- `vercel.json` pins `framework: vite`, `buildCommand: npm run build` and `outputDirectory: dist`.
- Always run `npm test && npm run build` before pushing. A failing type check fails the Vercel build.
