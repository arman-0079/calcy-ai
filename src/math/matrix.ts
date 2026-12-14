export type Matrix = number[][];

export interface MatrixResult {
  ok: boolean;
  matrix?: Matrix;
  scalar?: number;
  vector?: number[];
  eigenvalues?: string[];
  eigenvectors?: string[][];
  steps: string[];
  latex: string;
  error?: string;
}

export function fmtM(v: number): string {
  if (!Number.isFinite(v)) return String(v);
  if (Math.abs(v) < 1e-10) return '0';
  return String(Number(v.toFixed(4)));
}

export function matrixToLatex(M: Matrix): string {
  const rows = M.map((row) => row.map((v) => fmtM(v)).join(' & ')).join(' \\\\ ');
  return `\\begin{bmatrix} ${rows} \\end{bmatrix}`;
}

export function addMatrices(A: Matrix, B: Matrix, sign: 1 | -1 = 1): MatrixResult {
  if (A.length !== B.length || A[0].length !== B[0].length) {
    return { ok: false, steps: [], latex: '', error: 'Matrices must have identical dimensions for addition/subtraction.' };
  }
  const out = A.map((row, i) => row.map((val, j) => val + sign * B[i][j]));
  return {
    ok: true,
    matrix: out,
    steps: [`Computed element-wise C[i,j] = A[i,j] ${sign === 1 ? '+' : '−'} B[i,j] for ${A.length}×${A[0].length} matrices.`],
    latex: matrixToLatex(out),
  };
}

export function multiplyMatrices(A: Matrix, B: Matrix): MatrixResult {
  if (A[0].length !== B.length) {
    return {
      ok: false,
      steps: [],
      latex: '',
      error: `Dimension mismatch: A is ${A.length}×${A[0].length} but B is ${B.length}×${B[0].length}. Columns of A must equal rows of B.`,
    };
  }
  const m = A.length;
  const n = B[0].length;
  const kDim = B.length;
  const out: Matrix = Array.from({ length: m }, () => Array(n).fill(0));
  const steps: string[] = [];

  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      let sum = 0;
      const terms: string[] = [];
      for (let k = 0; k < kDim; k++) {
        sum += A[i][k] * B[k][j];
        terms.push(`(${fmtM(A[i][k])}×${fmtM(B[k][j])})`);
      }
      out[i][j] = sum;
      if (steps.length < 9) {
        steps.push(`C[${i + 1},${j + 1}] = ${terms.join(' + ')} = ${fmtM(sum)}`);
      }
    }
  }
  return { ok: true, matrix: out, steps, latex: matrixToLatex(out) };
}

export function scalarMultiply(A: Matrix, scalar: number): MatrixResult {
  const out = A.map((row) => row.map((v) => v * scalar));
  return {
    ok: true,
    matrix: out,
    steps: [`Multiplied every entry of A by scalar k = ${fmtM(scalar)}.`],
    latex: matrixToLatex(out),
  };
}

export function transposeMatrix(A: Matrix): MatrixResult {
  const rows = A.length;
  const cols = A[0].length;
  const out: Matrix = Array.from({ length: cols }, (_, j) => Array.from({ length: rows }, (_, i) => A[i][j]));
  return {
    ok: true,
    matrix: out,
    steps: [`Swapped rows and columns: (${rows}×${cols}) → (${cols}×${rows}).`],
    latex: matrixToLatex(out),
  };
}

export function traceMatrix(A: Matrix): MatrixResult {
  if (A.length !== A[0].length) {
    return { ok: false, steps: [], latex: '', error: 'Trace is only defined for square matrices.' };
  }
  const diag = A.map((row, i) => row[i]);
  const sum = diag.reduce((a, b) => a + b, 0);
  return {
    ok: true,
    scalar: sum,
    steps: [`tr(A) = ${diag.map(fmtM).join(' + ')} = ${fmtM(sum)}`],
    latex: `\\operatorname{tr}(A) = ${fmtM(sum)}`,
  };
}

export function determinantMatrix(A: Matrix): MatrixResult {
  const n = A.length;
  if (n !== A[0].length) {
    return { ok: false, steps: [], latex: '', error: 'Determinant requires a square matrix.' };
  }
  const steps: string[] = [];

  if (n === 1) {
    return { ok: true, scalar: A[0][0], steps: [`det([${fmtM(A[0][0])}]) = ${fmtM(A[0][0])}`], latex: `\\det(A) = ${fmtM(A[0][0])}` };
  }
  if (n === 2) {
    const det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
    steps.push(`det(A) = a₁₁a₂₂ − a₁₂a₂₁ = (${fmtM(A[0][0])})(${fmtM(A[1][1])}) − (${fmtM(A[0][1])})(${fmtM(A[1][0])}) = ${fmtM(det)}`);
    return { ok: true, scalar: det, steps, latex: `\\det(A) = ${fmtM(det)}` };
  }
  if (n === 3) {
    const m00 = A[1][1] * A[2][2] - A[1][2] * A[2][1];
    const m01 = A[1][0] * A[2][2] - A[1][2] * A[2][0];
    const m02 = A[1][0] * A[2][1] - A[1][1] * A[2][0];
    const det = A[0][0] * m00 - A[0][1] * m01 + A[0][2] * m02;
    steps.push(`Cofactor expansion along Row 1:`);
    steps.push(`M₁₁ = ${fmtM(m00)},  M₁₂ = ${fmtM(m01)},  M₁₃ = ${fmtM(m02)}`);
    steps.push(`det(A) = (${fmtM(A[0][0])})(${fmtM(m00)}) − (${fmtM(A[0][1])})(${fmtM(m01)}) + (${fmtM(A[0][2])})(${fmtM(m02)}) = ${fmtM(det)}`);
    return { ok: true, scalar: det, steps, latex: `\\det(A) = ${fmtM(det)}` };
  }

  // Gaussian elimination with partial pivoting for n >= 4
  const M = A.map((r) => [...r]);
  let det = 1;
  let swaps = 0;
  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivotRow][col])) pivotRow = r;
    }
    if (Math.abs(M[pivotRow][col]) < 1e-12) {
      steps.push(`Zero pivot encountered at column ${col + 1} → matrix is singular.`);
      return { ok: true, scalar: 0, steps, latex: '\\det(A) = 0' };
    }
    if (pivotRow !== col) {
      [M[col], M[pivotRow]] = [M[pivotRow], M[col]];
      swaps++;
      steps.push(`Swapped R${col + 1} ↔ R${pivotRow + 1} (sign flip).`);
    }
    const pivot = M[col][col];
    det *= pivot;
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / pivot;
      for (let c = col; c < n; c++) M[r][c] -= factor * M[col][c];
    }
  }
  if (swaps % 2 === 1) det = -det;
  steps.push(`Product of upper-triangular pivots × (−1)^${swaps} = ${fmtM(det)}.`);
  return { ok: true, scalar: det, steps, latex: `\\det(A) = ${fmtM(det)}` };
}

export function inverseMatrix(A: Matrix): MatrixResult {
  const n = A.length;
  if (n !== A[0].length) {
    return { ok: false, steps: [], latex: '', error: 'Inverse is only defined for square matrices.' };
  }
  const aug: Matrix = A.map((row, i) => [
    ...row,
    ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  ]);
  const steps: string[] = [`Formed augmented matrix [A | I] of size ${n}×${2 * n}.`];

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(aug[r][col]) > Math.abs(aug[pivotRow][col])) pivotRow = r;
    }
    if (Math.abs(aug[pivotRow][col]) < 1e-12) {
      return {
        ok: false,
        steps: [...steps, `Zero pivot at column ${col + 1}: det(A) = 0.`],
        latex: '',
        error: 'Matrix is singular (determinant is 0) and has no inverse.',
      };
    }
    if (pivotRow !== col) {
      [aug[col], aug[pivotRow]] = [aug[pivotRow], aug[col]];
      steps.push(`R${col + 1} ↔ R${pivotRow + 1}`);
    }
    const pivot = aug[col][col];
    for (let c = 0; c < 2 * n; c++) aug[col][c] /= pivot;
    steps.push(`R${col + 1} ← R${col + 1} / ${fmtM(pivot)}`);

    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = aug[r][col];
      if (Math.abs(factor) < 1e-12) continue;
      for (let c = 0; c < 2 * n; c++) aug[r][c] -= factor * aug[col][c];
      steps.push(`R${r + 1} ← R${r + 1} − (${fmtM(factor)})·R${col + 1}`);
    }
  }

  const inv = aug.map((row) => row.slice(n));
  return { ok: true, matrix: inv, steps, latex: `A^{-1} = ${matrixToLatex(inv)}` };
}

export function rrefMatrix(A: Matrix): { rref: Matrix; rank: number; steps: string[]; latex: string } {
  const m = A.length;
  const n = A[0].length;
  const M = A.map((r) => [...r]);
  const steps: string[] = [];
  let lead = 0;

  for (let r = 0; r < m; r++) {
    if (lead >= n) break;
    let i = r;
    while (Math.abs(M[i][lead]) < 1e-12) {
      i++;
      if (i === m) {
        i = r;
        lead++;
        if (lead === n) break;
      }
    }
    if (lead >= n) break;
    if (i !== r) {
      [M[i], M[r]] = [M[r], M[i]];
      steps.push(`Swapped R${r + 1} ↔ R${i + 1}`);
    }
    const lv = M[r][lead];
    for (let j = 0; j < n; j++) M[r][j] /= lv;
    for (let k = 0; k < m; k++) {
      if (k !== r && Math.abs(M[k][lead]) > 1e-12) {
        const factor = M[k][lead];
        for (let j = 0; j < n; j++) M[k][j] -= factor * M[r][j];
      }
    }
    lead++;
  }

  const rank = M.filter((row) => row.some((v) => Math.abs(v) > 1e-9)).length;
  steps.push(`Number of non-zero pivot rows = rank(A) = ${rank}.`);
  return { rref: M, rank, steps, latex: matrixToLatex(M) };
}

export function solveLinearSystem(A: Matrix, b: number[]): MatrixResult {
  const n = A.length;
  if (n !== A[0].length || b.length !== n) {
    return { ok: false, steps: [], latex: '', error: 'Requires a square n×n matrix A and vector b of length n.' };
  }
  const aug = A.map((row, i) => [...row, b[i]]);
  const steps: string[] = ['Built augmented system [A | b] and applied Gaussian elimination with partial pivoting.'];

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(aug[r][col]) > Math.abs(aug[pivotRow][col])) pivotRow = r;
    }
    if (Math.abs(aug[pivotRow][col]) < 1e-12) {
      return { ok: false, steps, latex: '', error: 'System has no unique solution (matrix A is singular).' };
    }
    if (pivotRow !== col) {
      [aug[col], aug[pivotRow]] = [aug[pivotRow], aug[col]];
    }
    const pivot = aug[col][col];
    for (let c = col; c <= n; c++) aug[col][c] /= pivot;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = aug[r][col];
      for (let c = col; c <= n; c++) aug[r][c] -= factor * aug[col][c];
    }
  }

  const x = aug.map((row) => row[n]);
  x.forEach((val, idx) => steps.push(`x_${idx + 1} = ${fmtM(val)}`));
  return {
    ok: true,
    vector: x,
    steps,
    latex: `\\mathbf{x} = \\begin{bmatrix} ${x.map(fmtM).join(' \\\\ ')} \\end{bmatrix}`,
  };
}

export function eigenMatrix(A: Matrix): MatrixResult {
  const n = A.length;
  if (n !== A[0].length) {
    return { ok: false, steps: [], latex: '', error: 'Eigenvalues are only defined for square matrices.' };
  }

  if (n === 2) {
    const a = A[0][0], b = A[0][1], c = A[1][0], d = A[1][1];
    const tr = a + d;
    const det = a * d - b * c;
    const disc = tr * tr - 4 * det;
    const steps = [
      `Characteristic equation: λ² − tr(A)λ + det(A) = 0`,
      `tr(A) = ${fmtM(tr)},  det(A) = ${fmtM(det)}`,
      `λ² − (${fmtM(tr)})λ + (${fmtM(det)}) = 0,  Δ = ${fmtM(disc)}`,
    ];

    if (disc >= -1e-12) {
      const sq = Math.sqrt(Math.max(0, disc));
      const l1 = (tr + sq) / 2;
      const l2 = (tr - sq) / 2;
      const vecFor = (lam: number): string[] => {
        if (Math.abs(b) > 1e-10) {
          const norm = Math.hypot(b, lam - a);
          return [fmtM(b / norm), fmtM((lam - a) / norm)];
        }
        if (Math.abs(c) > 1e-10) {
          const norm = Math.hypot(lam - d, c);
          return [fmtM((lam - d) / norm), fmtM(c / norm)];
        }
        return Math.abs(a - lam) < 1e-10 ? ['1', '0'] : ['0', '1'];
      };
      const v1 = vecFor(l1);
      const v2 = vecFor(l2);
      steps.push(`λ₁ = ${fmtM(l1)},  v₁ = [${v1.join(', ')}]ᵀ`);
      steps.push(`λ₂ = ${fmtM(l2)},  v₂ = [${v2.join(', ')}]ᵀ`);
      return {
        ok: true,
        eigenvalues: [fmtM(l1), fmtM(l2)],
        eigenvectors: [v1, v2],
        steps,
        latex: `\\lambda_1 = ${fmtM(l1)},\\; \\lambda_2 = ${fmtM(l2)}`,
      };
    }

    const re = tr / 2;
    const im = Math.sqrt(Math.abs(disc)) / 2;
    const e1 = `${fmtM(re)} + ${fmtM(im)}i`;
    const e2 = `${fmtM(re)} - ${fmtM(im)}i`;
    steps.push(`Complex conjugate eigenvalues: λ₁ = ${e1}, λ₂ = ${e2}`);
    return {
      ok: true,
      eigenvalues: [e1, e2],
      steps,
      latex: `\\lambda_{1,2} = ${fmtM(re)} \\pm ${fmtM(im)}i`,
    };
  }

  // Symmetric matrix check → Jacobi eigenvalue algorithm for exact real eigenvalues/eigenvectors
  let isSymmetric = true;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (Math.abs(A[i][j] - A[j][i]) > 1e-8) isSymmetric = false;
    }
  }

  if (isSymmetric) {
    const D = A.map((r) => [...r]);
    const V: Matrix = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
    for (let iter = 0; iter < 100 * n * n; iter++) {
      let p = 0, q = 1, maxOff = 0;
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          if (Math.abs(D[i][j]) > maxOff) {
            maxOff = Math.abs(D[i][j]);
            p = i; q = j;
          }
        }
      }
      if (maxOff < 1e-11) break;
      const diff = D[q][q] - D[p][p];
      const t = Math.abs(D[p][q]) < 1e-15 ? 0 : diff === 0 ? 1 : (() => {
        const phi = diff / (2 * D[p][q]);
        return (phi >= 0 ? 1 : -1) / (Math.abs(phi) + Math.sqrt(phi * phi + 1));
      })();
      const c = 1 / Math.sqrt(1 + t * t);
      const s = t * c;
      const tau = s / (1 + c);
      const aPq = D[p][q];
      D[p][q] = 0;
      D[q][p] = 0;
      D[p][p] -= t * aPq;
      D[q][q] += t * aPq;
      for (let r = 0; r < n; r++) {
        if (r !== p && r !== q) {
          const arp = D[r][p], arq = D[r][q];
          D[r][p] = D[p][r] = arp - s * (arq + tau * arp);
          D[r][q] = D[q][r] = arq + s * (arp - tau * arq);
        }
        const vrp = V[r][p], vrq = V[r][q];
        V[r][p] = c * vrp - s * vrq;
        V[r][q] = s * vrp + c * vrq;
      }
    }
    const vals = Array.from({ length: n }, (_, i) => fmtM(D[i][i]));
    const vecs = Array.from({ length: n }, (_, j) => Array.from({ length: n }, (_, i) => fmtM(V[i][j])));
    return {
      ok: true,
      eigenvalues: vals,
      eigenvectors: vecs,
      steps: ['Matrix is real symmetric — computed orthogonal eigen-decomposition via Jacobi rotations.'],
      latex: `\\lambda = \\{${vals.join(',\\; ')}\\}`,
    };
  }

  // General real square matrix: QR iteration for real eigenvalues
  let H = A.map((r) => [...r]);
  for (let iter = 0; iter < 150; iter++) {
    // Gram-Schmidt QR
    const Q: Matrix = Array.from({ length: n }, () => Array(n).fill(0));
    const R: Matrix = Array.from({ length: n }, () => Array(n).fill(0));
    for (let j = 0; j < n; j++) {
      const v = Array.from({ length: n }, (_, i) => H[i][j]);
      for (let i = 0; i < j; i++) {
        let dot = 0;
        for (let k = 0; k < n; k++) dot += Q[k][i] * H[k][j];
        R[i][j] = dot;
        for (let k = 0; k < n; k++) v[k] -= dot * Q[k][i];
      }
      const norm = Math.sqrt(v.reduce((s, val) => s + val * val, 0)) || 1e-12;
      R[j][j] = norm;
      for (let k = 0; k < n; k++) Q[k][j] = v[k] / norm;
    }
    const prod = multiplyMatrices(R, Q);
    if (!prod.matrix) break;
    H = prod.matrix;
  }
  const vals = Array.from({ length: n }, (_, i) => fmtM(H[i][i]));
  return {
    ok: true,
    eigenvalues: vals,
    steps: [
      'Applied iterative QR factorization (A_k = Q_k R_k, A_{k+1} = R_k Q_k) to approximate real eigenvalues.',
      'Note: For complex eigenvalues on n ≥ 3 non-symmetric matrices, verify with the AI Math Solver.',
    ],
    latex: `\\lambda \\approx \\{${vals.join(',\\; ')}\\}`,
  };
}
