/** Small dense linear-algebra helpers, written for clarity over speed. */

export interface SVDResult {
  /** Left singular vectors, as columns (each of length m). */
  U: Float64Array[];
  /** Singular values, sorted descending. */
  S: number[];
  /** Right singular vectors, as columns (each of length n). */
  V: Float64Array[];
}

export function transpose(A: number[][]): number[][] {
  return A[0].map((_, j) => A.map((row) => row[j]));
}

/**
 * Thin SVD A = U Σ Vᵀ by one-sided Jacobi (Hestenes) rotations.
 * Rotates pairs of columns of A until they are mutually orthogonal;
 * the column norms are then the singular values. Accurate and simple,
 * fine for matrices up to a few hundred columns.
 */
export function svd(A: number[][]): SVDResult {
  const m = A.length;
  const n = A[0].length;
  if (m < n) {
    const r = svd(transpose(A));
    return { U: r.V, S: r.S, V: r.U };
  }
  const W = Array.from({ length: n }, (_, j) => Float64Array.from(A, (row) => row[j]));
  const V = Array.from({ length: n }, (_, j) => {
    const c = new Float64Array(n);
    c[j] = 1;
    return c;
  });

  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        const wp = W[p];
        const wq = W[q];
        let alpha = 0;
        let beta = 0;
        let gamma = 0;
        for (let i = 0; i < m; i++) {
          alpha += wp[i] * wp[i];
          beta += wq[i] * wq[i];
          gamma += wp[i] * wq[i];
        }
        if (Math.abs(gamma) <= 1e-15 * Math.sqrt(alpha * beta)) continue;
        off = Math.max(off, Math.abs(gamma) / Math.sqrt(alpha * beta));
        const zeta = (beta - alpha) / (2 * gamma);
        const t = (zeta >= 0 ? 1 : -1) / (Math.abs(zeta) + Math.sqrt(1 + zeta * zeta));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = c * t;
        for (let i = 0; i < m; i++) {
          const a = wp[i];
          const b = wq[i];
          wp[i] = c * a - s * b;
          wq[i] = s * a + c * b;
        }
        const vp = V[p];
        const vq = V[q];
        for (let i = 0; i < n; i++) {
          const a = vp[i];
          const b = vq[i];
          vp[i] = c * a - s * b;
          vq[i] = s * a + c * b;
        }
      }
    }
    if (off < 1e-12) break;
  }

  const sig = W.map((col) => Math.hypot(...col));
  const order = sig.map((_, i) => i).sort((a, b) => sig[b] - sig[a]);
  return {
    S: order.map((i) => sig[i]),
    U: order.map((i) => {
      const col = W[i];
      return sig[i] > 1e-300 ? col.map((v) => v / sig[i]) : col;
    }),
    V: order.map((i) => V[i]),
  };
}

/** Best rank-k approximation A_k = Σ_{i<k} σ_i u_i v_iᵀ (Eckart–Young). */
export function lowRank({ U, S, V }: SVDResult, k: number): Float64Array[] {
  const m = U[0].length;
  const n = V[0].length;
  const rows = Array.from({ length: m }, () => new Float64Array(n));
  for (let r = 0; r < Math.min(k, S.length); r++) {
    const u = U[r];
    const v = V[r];
    const s = S[r];
    for (let i = 0; i < m; i++) {
      const su = s * u[i];
      if (su === 0) continue;
      const row = rows[i];
      for (let j = 0; j < n; j++) row[j] += su * v[j];
    }
  }
  return rows;
}
