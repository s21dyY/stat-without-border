/** Numerical ODE solvers for systems y' = f(t, y). */
export type Vec = number[];
export type Deriv = (t: number, y: Vec) => Vec;
export type Method = 'euler' | 'rk4';

const axpy = (y: Vec, d: Vec, h: number): Vec => y.map((v, i) => v + h * d[i]);

/** One step of the forward (explicit) Euler method: y_{n+1} = y_n + h f(t_n, y_n). */
export function eulerStep(f: Deriv, t: number, y: Vec, h: number): Vec {
  return axpy(y, f(t, y), h);
}

/** One step of the classical fourth-order Runge–Kutta method. */
export function rk4Step(f: Deriv, t: number, y: Vec, h: number): Vec {
  const k1 = f(t, y);
  const k2 = f(t + h / 2, axpy(y, k1, h / 2));
  const k3 = f(t + h / 2, axpy(y, k2, h / 2));
  const k4 = f(t + h, axpy(y, k3, h));
  return y.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}

/**
 * Integrate from t0 using a fixed step h for `steps` steps.
 * Returns every computed state (steps + 1 entries).
 */
export function integrate(
  f: Deriv,
  y0: Vec,
  t0: number,
  h: number,
  steps: number,
  method: Method = 'rk4',
): { t: number[]; y: Vec[] } {
  const step = method === 'euler' ? eulerStep : rk4Step;
  const t = [t0];
  const y = [y0];
  let cur = y0;
  for (let n = 0; n < steps; n++) {
    cur = step(f, t0 + n * h, cur, h);
    t.push(t0 + (n + 1) * h);
    y.push(cur);
  }
  return { t, y };
}
