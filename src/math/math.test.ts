import { describe, expect, it } from 'vitest';
import { integrate } from './ode';
import { lowRank, svd } from './linalg';
import { mulberry32, niceTicks } from './util';

describe('ODE solvers', () => {
  const growth = (_t: number, y: number[]) => [y[0]];

  it('Euler converges to e for y′ = y with first-order error', () => {
    const err = (h: number) => {
      const n = Math.round(1 / h);
      const { y } = integrate(growth, [1], 0, h, n, 'euler');
      return Math.abs(y[n][0] - Math.E);
    };
    expect(err(0.001)).toBeLessThan(2e-3);
    const ratio = err(0.01) / err(0.005);
    expect(ratio).toBeGreaterThan(1.9);
    expect(ratio).toBeLessThan(2.1);
  });

  it('RK4 is fourth-order accurate', () => {
    const err = (h: number) => {
      const n = Math.round(1 / h);
      const { y } = integrate(growth, [1], 0, h, n, 'rk4');
      return Math.abs(y[n][0] - Math.E);
    };
    expect(err(0.01)).toBeLessThan(1e-8);
    const ratio = err(0.1) / err(0.05);
    expect(ratio).toBeGreaterThan(14);
    expect(ratio).toBeLessThan(18);
  });
});

describe('SVD', () => {
  it('finds the known singular values of a 2×2 matrix', () => {
    const { S } = svd([
      [3, 0],
      [4, 5],
    ]);
    expect(S[0]).toBeCloseTo(Math.sqrt(45), 10);
    expect(S[1]).toBeCloseTo(Math.sqrt(5), 10);
  });

  for (const [m, n] of [
    [7, 5],
    [4, 9],
    [6, 6],
  ]) {
    it(`reconstructs a random ${m}×${n} matrix with orthonormal factors`, () => {
      const rand = mulberry32(m * 100 + n);
      const A = Array.from({ length: m }, () => Array.from({ length: n }, () => rand() * 2 - 1));
      const r = svd(A);
      const k = Math.min(m, n);
      expect(r.S.length).toBe(k);
      for (let i = 1; i < k; i++) expect(r.S[i]).toBeLessThanOrEqual(r.S[i - 1]);
      const B = lowRank(r, k);
      for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) expect(B[i][j]).toBeCloseTo(A[i][j], 9);
      const dot = (a: Float64Array, b: Float64Array) => a.reduce((s, v, i) => s + v * b[i], 0);
      for (let i = 0; i < k; i++)
        for (let j = 0; j < k; j++) {
          expect(dot(r.U[i], r.U[j])).toBeCloseTo(i === j ? 1 : 0, 9);
          expect(dot(r.V[i], r.V[j])).toBeCloseTo(i === j ? 1 : 0, 9);
        }
    });
  }

  it('rank-1 approximation error equals the remaining singular values (Eckart–Young)', () => {
    const rand = mulberry32(42);
    const A = Array.from({ length: 5 }, () => Array.from({ length: 4 }, () => rand()));
    const r = svd(A);
    const B = lowRank(r, 1);
    let fro = 0;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) fro += (A[i][j] - B[i][j]) ** 2;
    const tail = r.S.slice(1).reduce((s, v) => s + v * v, 0);
    expect(fro).toBeCloseTo(tail, 9);
  });
});

describe('niceTicks', () => {
  it('produces round ticks', () => {
    expect(niceTicks(0, 100, 5)).toEqual([0, 20, 40, 60, 80, 100]);
    expect(niceTicks(-1, 1, 4)).toEqual([-1, -0.5, 0, 0.5, 1]);
  });
});
