/* 小型线性代数 / 几何 / 随机数库。向量 = 数组，矩阵 = 行数组的数组。角度一律弧度。 */
(function (root) {
  const LA = {};
  const isM = a => Array.isArray(a[0]);
  LA.zeros = (n, m) => m == null ? Array(n).fill(0) : Array.from({ length: n }, () => Array(m).fill(0));
  LA.I = n => LA.zeros(n, n).map((r, i) => (r[i] = 1, r));
  LA.diag = d => LA.zeros(d.length, d.length).map((r, i) => (r[i] = d[i], r));
  LA.clone = A => isM(A) ? A.map(r => r.slice()) : A.slice();
  LA.T = A => A[0].map((_, j) => A.map(r => r[j]));
  LA.mul = (A, B, ...rest) => { let C; if (typeof A === 'number') C = LA.scale(B, A); else if (!isM(B)) C = A.map(r => r.reduce((s, x, k) => s + x * B[k], 0)); else C = A.map(r => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0))); return rest.length ? LA.mul(C, ...rest) : C; };
  LA.add = (A, B, k = 1) => isM(A) ? A.map((r, i) => r.map((x, j) => x + k * B[i][j])) : A.map((x, i) => x + k * B[i]);
  LA.sub = (A, B) => LA.add(A, B, -1);
  LA.scale = (A, k) => isM(A) ? A.map(r => r.map(x => x * k)) : A.map(x => x * k);
  LA.dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  LA.norm = a => Math.sqrt((isM(a) ? a.flat() : a).reduce((s, x) => s + x * x, 0));
  LA.unit = a => { const n = LA.norm(a) || 1; return a.map(x => x / n); };
  LA.cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  LA.outer = (a, b) => a.map(x => b.map(y => x * y));
  LA.trace = A => A.reduce((s, r, i) => s + r[i], 0);
  LA.solve = (A0, b0) => { /* 高斯消元（部分选主元）；b 可以是向量或矩阵；奇异时返回 null */
    const n = A0.length, vec = !isM(b0), A = A0.map((r, i) => r.concat(vec ? [b0[i]] : b0[i])), m = A[0].length;
    for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; if (Math.abs(A[p][c]) < 1e-13) return null;[A[c], A[p]] = [A[p], A[c]]; for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c] / A[c][c]; if (f) for (let k = c; k < m; k++) A[r][k] -= f * A[c][k]; } }
    const X = A.map((r, i) => r.slice(n).map(x => x / r[i])); return vec ? X.map(r => r[0]) : X;
  };
  LA.inv = A => LA.solve(A, LA.I(A.length));
  LA.det = A0 => { const A = LA.clone(A0), n = A.length; let d = 1; for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; if (Math.abs(A[p][c]) < 1e-15) return 0; if (p !== c) { [A[c], A[p]] = [A[p], A[c]]; d = -d; } d *= A[c][c]; for (let r = c + 1; r < n; r++) { const f = A[r][c] / A[c][c]; for (let k = c; k < n; k++) A[r][k] -= f * A[c][k]; } } return d; };
  LA.eigSym = A0 => { /* Jacobi：实对称矩阵，返回 {w: 从大到小, V: 列为特征向量} */
    const n = A0.length, A = LA.clone(A0), V = LA.I(n);
    for (let s = 0; s < 60; s++) { let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] ** 2; if (off < 1e-22) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { if (Math.abs(A[p][q]) < 1e-18) continue; const t0 = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = Math.sign(t0 || 1) / (Math.abs(t0) + Math.sqrt(t0 * t0 + 1)), c = 1 / Math.sqrt(t * t + 1), s1 = t * c;
        for (let k = 0; k < n; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - s1 * b; A[k][q] = s1 * a + c * b; }
        for (let k = 0; k < n; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s1 * b; A[q][k] = s1 * a + c * b; }
        for (let k = 0; k < n; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s1 * b; V[k][q] = s1 * a + c * b; } } }
    const o = A.map((r, i) => i).sort((i, j) => A[j][j] - A[i][i]); return { w: o.map(i => A[i][i]), V: V.map(r => o.map(i => r[i])) };
  };
  LA.svd = A => { /* A = U diag(S) Vᵀ，m×n 任意；U: m×k, V: n×n（含零空间），k=min(m,n) */
    const m = A.length, n = A[0].length;
    let W = LA.T(A), V = LA.I(n); /* 单边 Jacobi：W 的行 = A 的列 */
    for (let s = 0; s < 60; s++) { let ch = 0; for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { const a = LA.dot(W[p], W[p]), b = LA.dot(W[q], W[q]), g = LA.dot(W[p], W[q]); if (Math.abs(g) <= 1e-15 * Math.sqrt(a * b) || Math.abs(g) < 1e-300) continue; ch = 1; const z = (b - a) / (2 * g), t = Math.sign(z || 1) / (Math.abs(z) + Math.sqrt(1 + z * z)), c = 1 / Math.sqrt(1 + t * t), si = c * t; for (let k = 0; k < m; k++) { const x = W[p][k], y = W[q][k]; W[p][k] = c * x - si * y; W[q][k] = si * x + c * y; } for (let k = 0; k < n; k++) { const x = V[k][p], y = V[k][q]; V[k][p] = c * x - si * y; V[k][q] = si * x + c * y; } } if (!ch) break; }
    const S = W.map(LA.norm), o = S.map((_, i) => i).sort((i, j) => S[j] - S[i]), k = Math.min(m, n), s0 = S[o[0]] || 1, U = [];
    for (let i = 0; i < k; i++) { let u = S[o[i]] > 1e-12 * s0 ? LA.scale(W[o[i]], 1 / S[o[i]]) : null; if (!u) { for (let e = 0; e < m && !u; e++) { let v = Array(m).fill(0); v[e] = 1; U.forEach(x => { v = LA.add(v, x, -LA.dot(v, x)); }); if (LA.norm(v) > .3) u = LA.unit(v); } u = u || Array(m).fill(0); } U.push(u); }
    return { U: LA.T(U), S: o.slice(0, k).map(i => S[i]), V: V.map(r => o.map(i => r[i])) };
  };
  LA.pinv = (A, tol = 1e-10) => { const { U, S, V } = LA.svd(A), k = S.length, Vk = V.map(r => r.slice(0, k)); return LA.mul(Vk.map(r => r.map((x, j) => S[j] > tol * S[0] ? x / S[j] : 0)), LA.T(U)); };
  LA.rank = (A, tol = 1e-9) => { const { S } = LA.svd(A); return S.filter(s => s > tol * (S[0] || 1)).length; };
  LA.lstsq = (A, b) => LA.mul(LA.pinv(A), b);
  LA.nullvec = A => { const { V } = LA.svd(A.length < A[0].length ? A.concat(LA.zeros(A[0].length - A.length, A[0].length)) : A); return V.map(r => r[r.length - 1]); };
  LA.chol = A => { const n = A.length, L = LA.zeros(n, n); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; L[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-14)) : s / L[j][j]; } return L; };
  /* ---- 旋转 / 位姿 ---- */
  LA.rot2 = a => [[Math.cos(a), -Math.sin(a)], [Math.sin(a), Math.cos(a)]];
  LA.rotx = a => { const c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, -s], [0, s, c]]; };
  LA.roty = a => { const c = Math.cos(a), s = Math.sin(a); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; };
  LA.rotz = a => { const c = Math.cos(a), s = Math.sin(a); return [[c, -s, 0], [s, c, 0], [0, 0, 1]]; };
  LA.hat = w => [[0, -w[2], w[1]], [w[2], 0, -w[0]], [-w[1], w[0], 0]];
  LA.vee = W => [W[2][1], W[0][2], W[1][0]];
  LA.axisAngle = (k, a) => { const K = LA.hat(LA.unit(k)); return LA.add(LA.add(LA.I(3), K, Math.sin(a)), LA.mul(K, K), 1 - Math.cos(a)); };
  LA.expSO3 = w => { const t = LA.norm(w); return t < 1e-12 ? LA.I(3) : LA.axisAngle(w, t); };
  LA.logSO3 = R => { const c = Math.max(-1, Math.min(1, (LA.trace(R) - 1) / 2)), t = Math.acos(c); if (t < 1e-9) return [0, 0, 0]; if (Math.PI - t < 1e-6) { const B = LA.add(R, LA.I(3)), j = [0, 1, 2].sort((a, b) => B[b][b] - B[a][a])[0]; return LA.scale(LA.unit(B.map(r => r[j])), t); } return LA.scale(LA.vee(LA.sub(R, LA.T(R))), t / (2 * Math.sin(t))); };
  LA.rt = (R, t) => [[...R[0], t[0]], [...R[1], t[1]], [...R[2], t[2]], [0, 0, 0, 1]];
  LA.R = T => T.slice(0, 3).map(r => r.slice(0, 3));
  LA.t = T => [T[0][3], T[1][3], T[2][3]];
  LA.invT = T => { const Rt = LA.T(LA.R(T)); return LA.rt(Rt, LA.scale(LA.mul(Rt, LA.t(T)), -1)); };
  LA.pt = (T, p) => LA.mul(T, [p[0], p[1], p[2], 1]).slice(0, 3);
  LA.trans = (x, y, z) => LA.rt(LA.I(3), [x, y, z]);
  LA.expSE3 = (v, w) => { const t = LA.norm(w), W = LA.hat(w), W2 = LA.mul(W, W), V = t < 1e-9 ? LA.I(3) : LA.add(LA.add(LA.I(3), W, (1 - Math.cos(t)) / (t * t)), W2, (t - Math.sin(t)) / (t ** 3)); return LA.rt(LA.expSO3(w), LA.mul(V, v)); };
  /* DH：dh = 标准（远端）Rz(θ)Tz(d)Tx(a)Rx(α)；dhc = Craig 改进（近端）Rx(α_{i-1})Tx(a_{i-1})Rz(θ_i)Tz(d_i) */
  LA.dh = (th, d, a, al) => { const c = Math.cos(th), s = Math.sin(th), ca = Math.cos(al), sa = Math.sin(al); return [[c, -s * ca, s * sa, a * c], [s, c * ca, -c * sa, a * s], [0, sa, ca, d], [0, 0, 0, 1]]; };
  LA.dhc = (al, a, d, th) => { const c = Math.cos(th), s = Math.sin(th), ca = Math.cos(al), sa = Math.sin(al); return [[c, -s, 0, a], [s * ca, c * ca, -sa, -sa * d], [s * sa, c * sa, ca, ca * d], [0, 0, 0, 1]]; };
  LA.chain = Ts => { const out = [LA.I(4)]; Ts.forEach(T => out.push(LA.mul(out[out.length - 1], T))); return out; };
  /* ---- 标量小工具 ---- */
  LA.clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  LA.lerp = (a, b, k) => Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * k) : a + (b - a) * k;
  LA.ease = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
  LA.seg = (t, a, b) => LA.ease((t - a) / (b - a));
  LA.linspace = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
  LA.range = (n, f = i => i) => Array.from({ length: n }, (_, i) => f(i));
  LA.sum = a => a.reduce((s, x) => s + x, 0);
  LA.mean = a => LA.sum(a) / a.length;
  LA.wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  LA.deg = a => a * 180 / Math.PI; LA.rad = a => a * Math.PI / 180;
  LA.sigmoid = x => 1 / (1 + Math.exp(-x));
  LA.softmax = a => { const m = Math.max(...a), e = a.map(x => Math.exp(x - m)), s = LA.sum(e); return e.map(x => x / s); };
  LA.gauss = (x, m = 0, s = 1) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
  LA.mvn = (x, m, S) => { const d = LA.sub(x, m); return Math.exp(-.5 * LA.dot(d, LA.solve(S, d))) / Math.sqrt((2 * Math.PI) ** x.length * LA.det(S)); };
  LA.rng = seed => { let a = (seed || 1) >>> 0; const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.n = (m = 0, s = 1) => m + s * Math.sqrt(-2 * Math.log(1 - f())) * Math.cos(2 * Math.PI * f()); f.int = n => Math.floor(f() * n); f.pick = a => a[f.int(a.length)]; f.mvn = (m, S) => { const L = LA.chol(S); return LA.add(m, LA.mul(L, m.map(() => f.n()))); }; f.shuffle = b => { const a = b.slice(); for (let i = a.length - 1; i > 0; i--) { const j = f.int(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; }; return f; };
  LA.rk4 = (f, x, h) => { const k1 = f(x), k2 = f(LA.add(x, k1, h / 2)), k3 = f(LA.add(x, k2, h / 2)), k4 = f(LA.add(x, k3, h)); return x.map((v, i) => v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])); };
  LA.fmt = (x, n = 2) => { const v = +x; if (!isFinite(v)) return '—'; const s = v.toFixed(n); return (+s === 0 ? (0).toFixed(n) : s).replace('-', '−'); };
  /* 矩阵 → TeX（给 info / 例题用） */
  LA.tex = (A, n = 2) => { const f = x => { const s = (+x).toFixed(n); return String(+s === 0 ? 0 : +s); }; const M = isM(A) ? A : A.map(x => [x]); return '\\begin{bmatrix}' + M.map(r => r.map(f).join('&')).join('\\\\') + '\\end{bmatrix}'; };
  root.LA = LA;
})(typeof window !== 'undefined' ? window : globalThis);
