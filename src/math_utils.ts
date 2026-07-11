import { RegressionMetrics } from "./types";

// Matrix operations
export function transpose(matrix: number[][]): number[][] {
  const R = matrix.length;
  if (R === 0) return [];
  const C = matrix[0].length;
  const T: number[][] = Array(C)
    .fill(0)
    .map(() => Array(R).fill(0));
  for (let r = 0; r < R; r++) {
    for (let c = 0; c < C; c++) {
      T[c][r] = matrix[r][c];
    }
  }
  return T;
}

export function multiply(A: number[][], B: number[][]): number[][] {
  const rA = A.length;
  const cA = A[0].length;
  const cB = B[0].length;
  const C: number[][] = Array(rA)
    .fill(0)
    .map(() => Array(cB).fill(0));
  for (let i = 0; i < rA; i++) {
    for (let j = 0; j < cB; j++) {
      let sum = 0;
      for (let k = 0; k < cA; k++) {
        sum += A[i][k] * B[k][j];
      }
      C[i][j] = sum;
    }
  }
  return C;
}

export function invertMatrix(M: number[][]): number[][] | null {
  const n = M.length;
  const A: number[][] = [];
  for (let i = 0; i < n; i++) {
    A[i] = [...M[i]];
    for (let j = 0; j < n; j++) {
      A[i][n + j] = i === j ? 1 : 0;
    }
  }

  // Row reductions
  for (let i = 0; i < n; i++) {
    // Partial pivoting
    let maxEl = Math.abs(A[i][i]);
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(A[k][i]) > maxEl) {
        maxEl = Math.abs(A[k][i]);
        maxRow = k;
      }
    }

    if (maxRow !== i) {
      const temp = A[i];
      A[i] = A[maxRow];
      A[maxRow] = temp;
    }

    const pivot = A[i][i];
    if (Math.abs(pivot) < 1e-12) {
      return null; // Singular matrix
    }

    for (let k = i; k < 2 * n; k++) {
      A[i][k] /= pivot;
    }

    for (let k = 0; k < n; k++) {
      if (k !== i) {
        const factor = A[k][i];
        for (let j = i; j < 2 * n; j++) {
          A[k][j] -= factor * A[i][j];
        }
      }
    }
  }

  // Extract inverse
  const inv: number[][] = Array(n)
    .fill(0)
    .map(() => Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      inv[i][j] = A[i][n + j];
    }
  }
  return inv;
}

// Calculate linear regression coefficient values
export function trainLinearRegression(
  X: number[][],
  y: number[],
  featureNames: string[]
): RegressionMetrics {
  const N = X.length;
  const P = X[0].length;

  // Add column of 1s for the intercept
  const X_aug: number[][] = [];
  for (let i = 0; i < N; i++) {
    X_aug.push([1, ...X[i]]);
  }

  const XT = transpose(X_aug);
  const XTX = multiply(XT, X_aug);

  let invXTX = invertMatrix(XTX);

  if (!invXTX) {
    // If matrix is collinear/singular, apply a minor ridge (L2) adjustment to the diagonal
    const XTX_ridge = XTX.map((row, rIdx) =>
      row.map((val, cIdx) => (rIdx === cIdx ? val + 1e-4 : val))
    );
    invXTX = invertMatrix(XTX_ridge);
  }

  if (!invXTX) {
    throw new Error("Collinear features caused singular matrices; model initialization failed.");
  }

  const Y_mat = y.map((val) => [val]);
  const XTy = multiply(XT, Y_mat);
  const beta = multiply(invXTX, XTy);

  const intercept = beta[0][0];
  const coeffValues = beta.slice(1).map((row) => row[0]);

  const coefficients: { [feature: string]: number } = {};
  featureNames.forEach((name, idx) => {
    coefficients[name] = coeffValues[idx];
  });

  // Calculate predicted values
  const predicted = X.map((row) => {
    let p = intercept;
    for (let j = 0; j < P; j++) {
      p += coeffValues[j] * row[j];
    }
    return p;
  });

  // MAE
  let absErrorX = 0;
  for (let i = 0; i < N; i++) {
    absErrorX += Math.abs(y[i] - predicted[i]);
  }
  const mae = absErrorX / N;

  // MSE
  let sqErrorX = 0;
  for (let i = 0; i < N; i++) {
    sqErrorX += Math.pow(y[i] - predicted[i], 2);
  }
  const mse = sqErrorX / N;

  // R2 Score
  let meanY = 0;
  for (let i = 0; i < N; i++) {
    meanY += y[i];
  }
  meanY /= N;

  let ssRes = 0;
  let ssTot = 0;
  for (let i = 0; i < N; i++) {
    ssRes += Math.pow(y[i] - predicted[i], 2);
    ssTot += Math.pow(y[i] - meanY, 2);
  }
  const r2 = ssTot === 0 ? 0 : 1 - ssRes / ssTot;

  // Build formula equation string
  let eq = `y = ${intercept.toFixed(3)}`;
  featureNames.forEach((name, idx) => {
    const coeffVal = coeffValues[idx];
    const sign = coeffVal >= 0 ? "+" : "-";
    eq += ` ${sign} ${Math.abs(coeffVal).toFixed(3)}*(${name})`;
  });

  return {
    mae,
    mse,
    r2,
    intercept,
    coefficients,
    equation: eq,
  };
}

// Correlation coefficient calculation
export function calculateCorrelation(x: number[], y: number[]): number {
  const n = x.length;
  if (n === 0) return 0;
  let sumX = 0,
    sumY = 0,
    sumXY = 0;
  let sumX2 = 0,
    sumY2 = 0;

  for (let i = 0; i < n; i++) {
    sumX += x[i];
    sumY += y[i];
    sumXY += x[i] * y[i];
    sumX2 += x[i] * x[i];
    sumY2 += y[i] * y[i];
  }

  const num = n * sumXY - sumX * sumY;
  const den = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
  if (den === 0) return 0;
  return Number((num / den).toFixed(2));
}
