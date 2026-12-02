import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const INPUT_DIR = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const FACES = 'URFDLB';
const POWERS = ['', '2', "'"];

const fIdx = (face, n) => 9 * FACES.indexOf(face) + n - 1;
const CORNER_FACELET = [
  [fIdx('U', 9), fIdx('R', 1), fIdx('F', 3)], [fIdx('U', 7), fIdx('F', 1), fIdx('L', 3)],
  [fIdx('U', 1), fIdx('L', 1), fIdx('B', 3)], [fIdx('U', 3), fIdx('B', 1), fIdx('R', 3)],
  [fIdx('D', 3), fIdx('F', 9), fIdx('R', 7)], [fIdx('D', 1), fIdx('L', 9), fIdx('F', 7)],
  [fIdx('D', 7), fIdx('B', 9), fIdx('L', 7)], [fIdx('D', 9), fIdx('R', 9), fIdx('B', 7)],
];
const EDGE_FACELET = [
  [fIdx('U', 6), fIdx('R', 2)], [fIdx('U', 8), fIdx('F', 2)], [fIdx('U', 4), fIdx('L', 2)], [fIdx('U', 2), fIdx('B', 2)],
  [fIdx('D', 6), fIdx('R', 8)], [fIdx('D', 2), fIdx('F', 8)], [fIdx('D', 4), fIdx('L', 8)], [fIdx('D', 8), fIdx('B', 8)],
  [fIdx('F', 6), fIdx('R', 4)], [fIdx('F', 4), fIdx('L', 6)], [fIdx('B', 6), fIdx('L', 4)], [fIdx('B', 4), fIdx('R', 6)],
];
const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

const BASIC = [
  { cp: [3, 0, 1, 2, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [4, 1, 2, 0, 7, 5, 6, 3], co: [2, 0, 0, 1, 1, 0, 0, 2], ep: [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [1, 5, 2, 3, 0, 4, 6, 7], co: [1, 2, 0, 0, 2, 1, 0, 0], ep: [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0] },
  { cp: [0, 1, 2, 3, 5, 6, 7, 4], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [0, 2, 6, 3, 4, 1, 5, 7], co: [0, 1, 2, 0, 0, 2, 1, 0], ep: [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [0, 1, 3, 7, 4, 5, 2, 6], co: [0, 0, 1, 2, 0, 0, 2, 1], ep: [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1] },
];

class Cube {
  constructor(o) {
    this.cp = o ? o.cp.slice() : [0, 1, 2, 3, 4, 5, 6, 7];
    this.co = o ? o.co.slice() : [0, 0, 0, 0, 0, 0, 0, 0];
    this.ep = o ? o.ep.slice() : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    this.eo = o ? o.eo.slice() : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  }
  cornerMul(m) {
    const cp = new Array(8), co = new Array(8);
    for (let i = 0; i < 8; i++) {
      const f = m.cp[i];
      cp[i] = this.cp[f];
      co[i] = (this.co[f] + m.co[i]) % 3;
    }
    this.cp = cp; this.co = co;
    return this;
  }
  edgeMul(m) {
    const ep = new Array(12), eo = new Array(12);
    for (let i = 0; i < 12; i++) {
      const f = m.ep[i];
      ep[i] = this.ep[f];
      eo[i] = (this.eo[f] + m.eo[i]) & 1;
    }
    this.ep = ep; this.eo = eo;
    return this;
  }
  inverse() {
    const inv = new Cube();
    for (let i = 0; i < 8; i++) {
      inv.cp[this.cp[i]] = i;
      inv.co[this.cp[i]] = (3 - this.co[i]) % 3;
    }
    for (let i = 0; i < 12; i++) {
      inv.ep[this.ep[i]] = i;
      inv.eo[this.ep[i]] = this.eo[i];
    }
    return inv;
  }
  isSolved() {
    for (let i = 0; i < 8; i++) if (this.cp[i] !== i || this.co[i] !== 0) return false;
    for (let i = 0; i < 12; i++) if (this.ep[i] !== i || this.eo[i] !== 0) return false;
    return true;
  }
  static fromFacelets(s) {
    const c = new Cube();
    for (let i = 0; i < 8; i++) {
      const fs = CORNER_FACELET[i];
      let ori = 0;
      for (; ori < 3; ori++) if (s[fs[ori]] === 'U' || s[fs[ori]] === 'D') break;
      const c1 = s[fs[(ori + 1) % 3]], c2 = s[fs[(ori + 2) % 3]];
      for (let j = 0; j < 8; j++) {
        if (c1 === CORNER_COLOR[j][1] && c2 === CORNER_COLOR[j][2]) {
          c.cp[i] = j; c.co[i] = ori % 3; break;
        }
      }
    }
    for (let i = 0; i < 12; i++) {
      const fs = EDGE_FACELET[i];
      const a = s[fs[0]], b = s[fs[1]];
      for (let j = 0; j < 12; j++) {
        if (a === EDGE_COLOR[j][0] && b === EDGE_COLOR[j][1]) { c.ep[i] = j; c.eo[i] = 0; break; }
        if (a === EDGE_COLOR[j][1] && b === EDGE_COLOR[j][0]) { c.ep[i] = j; c.eo[i] = 1; break; }
      }
    }
    return c;
  }
}

// 120-degree diagonal rotation (x,y,z) -> (y,z,x): U->R, R->F, F->U, D->L, L->B, B->D
const FACE_BASIS = [
  [[0, 1, 0], [1, 0, 0], [0, 0, 1]],
  [[1, 0, 0], [0, 0, -1], [0, -1, 0]],
  [[0, 0, 1], [1, 0, 0], [0, -1, 0]],
  [[0, -1, 0], [1, 0, 0], [0, 0, -1]],
  [[-1, 0, 0], [0, 0, 1], [0, -1, 0]],
  [[0, 0, -1], [-1, 0, 0], [0, -1, 0]],
];
const posMap = new Map();
const stickerPos = new Array(54);
for (let fi = 0; fi < 6; fi++) {
  const [n, r, d] = FACE_BASIS[fi];
  for (let row = -1; row <= 1; row++) {
    for (let col = -1; col <= 1; col++) {
      const idx = fi * 9 + (row + 1) * 3 + (col + 1);
      const p = [n[0] * 3 + r[0] * col + d[0] * row, n[1] * 3 + r[1] * col + d[1] * row, n[2] * 3 + r[2] * col + d[2] * row];
      stickerPos[idx] = p;
      posMap.set(p.join(','), idx);
    }
  }
}
const ROT54 = new Int8Array(54);
for (let i = 0; i < 54; i++) {
  const [x, y, z] = stickerPos[i];
  ROT54[i] = posMap.get(`${y},${z},${x}`);
}
const ROT_COLOR = { U: 'R', R: 'F', F: 'U', D: 'L', L: 'B', B: 'D' };
const ROT_FACE_1 = [1, 2, 0, 4, 5, 3]; // U->R, R->F, F->U, D->L, L->B, B->D
const ROT_FACE_2 = [2, 0, 1, 5, 3, 4]; // U->F, R->U, F->R, D->B, L->D, B->L
const ROT_MOVE_1 = Uint8Array.from({ length: 18 }, (_, m) => ROT_FACE_1[(m / 3) | 0] * 3 + (m % 3));
const ROT_MOVE_2 = Uint8Array.from({ length: 18 }, (_, m) => ROT_FACE_2[(m / 3) | 0] * 3 + (m % 3));

function rotateFacelets(s) {
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[ROT54[i]] = ROT_COLOR[s[i]];
  return out.join('');
}

const Cnk = (n, k) => {
  if (n < k) return 0;
  if (k > n / 2) k = n - k;
  let s = 1;
  for (let i = n, j = 1; i !== n - k; i--, j++) s = (s * i) / j;
  return s;
};
const fact = (n) => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
const rotL = (a, l, r) => { const t = a[l]; for (let i = l; i < r; i++) a[i] = a[i + 1]; a[r] = t; };
const rotR = (a, l, r) => { const t = a[r]; for (let i = r; i > l; i--) a[i] = a[i - 1]; a[l] = t; };

function permCoord(corners, start, end, fromEnd = false) {
  const maxOur = end - start, maxB = fact(maxOur + 1), maxAll = corners ? 7 : 11, prop = corners ? 'cp' : 'ep';
  const our = new Int8Array(maxOur + 1);
  return {
    set(cube, idx) {
      for (let i = 0; i <= maxOur; i++) our[i] = i + start;
      let b = idx % maxB, a = (idx / maxB) | 0;
      const p = cube[prop];
      for (let i = 0; i <= maxAll; i++) p[i] = -1;
      for (let j = 1; j <= maxOur; j++) {
        let k = b % (j + 1); b = (b / (j + 1)) | 0;
        while (k-- > 0) rotR(our, 0, j);
      }
      let x = maxOur;
      if (fromEnd) {
        for (let j = 0; j <= maxAll; j++) {
          const c = Cnk(maxAll - j, x + 1);
          if (a >= c) { p[j] = our[maxOur - x]; a -= c; x--; }
        }
      } else {
        for (let j = maxAll; j >= 0; j--) {
          const c = Cnk(j, x + 1);
          if (a >= c) { p[j] = our[x]; a -= c; x--; }
        }
      }
    },
    get(cube) {
      const p = cube[prop];
      let a = 0, b = 0, x = 0;
      if (fromEnd) {
        for (let j = maxAll; j >= 0; j--) if (p[j] >= start && p[j] <= end) { a += Cnk(maxAll - j, x + 1); our[maxOur - x++] = p[j]; }
      } else {
        for (let j = 0; j <= maxAll; j++) if (p[j] >= start && p[j] <= end) { a += Cnk(j, x + 1); our[x++] = p[j]; }
      }
      for (let j = maxOur; j >= 0; j--) {
        let k = 0;
        while (our[j] !== start + j) { rotL(our, 0, j); k++; }
        b = (j + 1) * b + k;
      }
      return a * maxB + b;
    },
  };
}

const COORD = {
  twist: {
    set(c, v) { let p = 0; for (let i = 6; i >= 0; i--) { const o = v % 3; v = (v / 3) | 0; c.co[i] = o; p += o; } c.co[7] = (3 - (p % 3)) % 3; },
    get(c) { let v = 0; for (let i = 0; i < 7; i++) v = 3 * v + c.co[i]; return v; },
  },
  flip: {
    set(c, v) { let p = 0; for (let i = 10; i >= 0; i--) { const o = v & 1; v >>= 1; c.eo[i] = o; p += o; } c.eo[11] = p & 1; },
    get(c) { let v = 0; for (let i = 0; i < 11; i++) v = (v << 1) | c.eo[i]; return v; },
  },
  URFtoDLF: permCoord(true, 0, 5),
  URtoUL: permCoord(false, 0, 2),
  UBtoDF: permCoord(false, 3, 5),
  URtoDF: permCoord(false, 0, 5),
  FRtoBR: permCoord(false, 8, 11, true),
};

const cornerParity = (c) => {
  let s = 0;
  for (let i = 7; i >= 1; i--) for (let j = i - 1; j >= 0; j--) if (c.cp[j] > c.cp[i]) s++;
  return s & 1;
};

const N_TWIST = 2187, N_FLIP = 2048, N_FRtoBR = 11880, N_SLICE1 = 495, N_SLICE2 = 24;
const N_URFtoDLF = 20160, N_URtoDF = 20160, N_URtoUL = 1320, N_UBtoDF = 1320;
const PARITY_MOVE = [
  Uint8Array.from([1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1]),
  Uint8Array.from([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
];
const MOVES2 = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];
const IN_MOVES2 = new Uint8Array(18);
for (const m of MOVES2) IN_MOVES2[m] = 1;
const NEXT1 = Array.from({ length: 7 }, (_, last) => {
  const out = [];
  for (let f = 0; f < 6; f++) if (last === 6 || (f !== last && f !== last - 3)) for (let p = 0; p < 3; p++) out.push(f * 3 + p);
  return Uint8Array.from(out);
});
const NEXT2 = Array.from({ length: 7 }, (_, last) =>
  Uint8Array.from(MOVES2.filter((m) => last === 6 || (((m / 3) | 0) !== last && ((m / 3) | 0) !== last - 3)))
);

function buildMoveTable(corners, coord, size) {
  const t = new Uint16Array(size * 18);
  const c = new Cube();
  const mul = corners ? 'cornerMul' : 'edgeMul';
  for (let i = 0; i < size; i++) {
    COORD[coord].set(c, i);
    const base = i * 18;
    for (let j = 0; j < 6; j++) {
      const b = BASIC[j];
      for (let k = 0; k < 3; k++) {
        c[mul](b);
        t[base + j * 3 + k] = COORD[coord].get(c);
      }
      c[mul](b);
    }
  }
  return t;
}

function bfsPrune(size, moves, step) {
  const dist = new Uint8Array(size).fill(255);
  const q = new Int32Array(size);
  dist[0] = 0;
  let head = 0, tail = 1;
  q[0] = 0;
  const ml = moves.length;
  while (head < tail) {
    const cur = q[head++];
    const nd = dist[cur] + 1;
    for (let k = 0; k < ml; k++) {
      const nxt = step(cur, moves[k]);
      if (dist[nxt] === 255) {
        dist[nxt] = nd;
        q[tail++] = nxt;
      }
    }
  }
  return dist;
}

const twistMove = buildMoveTable(true, 'twist', N_TWIST);
const flipMove = buildMoveTable(false, 'flip', N_FLIP);
const frtobrMove = buildMoveTable(false, 'FRtoBR', N_FRtoBR);
const urftodlfMove = buildMoveTable(true, 'URFtoDLF', N_URFtoDLF);
const urtodfMove = buildMoveTable(false, 'URtoDF', N_URtoDF);
const urtoulMove = buildMoveTable(false, 'URtoUL', N_URtoUL);
const ubtodfMove = buildMoveTable(false, 'UBtoDF', N_UBtoDF);

const sliceMove = new Uint16Array(N_SLICE1 * 18);
for (let s = 0; s < N_SLICE1; s++) {
  for (let m = 0; m < 18; m++) sliceMove[s * 18 + m] = (frtobrMove[s * 24 * 18 + m] / 24) | 0;
}
const slice2Move = new Uint8Array(N_SLICE2 * 18);
for (let s = 0; s < N_SLICE2; s++) {
  for (let m = 0; m < 18; m++) slice2Move[s * 18 + m] = frtobrMove[s * 18 + m];
}

const mergeURtoDF = new Int16Array(336 * 336);
{
  const a = new Cube(), b = new Cube();
  for (let x = 0; x < 336; x++) {
    COORD.URtoUL.set(a, x);
    for (let y = 0; y < 336; y++) {
      COORD.UBtoDF.set(b, y);
      let ok = true;
      for (let i = 0; i < 8; i++) {
        if (a.ep[i] !== -1) {
          if (b.ep[i] !== -1) { ok = false; break; }
          b.ep[i] = a.ep[i];
        }
      }
      mergeURtoDF[x * 336 + y] = ok ? COORD.URtoDF.get(b) : -1;
    }
  }
}

const ALL18 = Array.from({ length: 18 }, (_, i) => i);
const sliceTwist = bfsPrune(N_SLICE1 * N_TWIST, ALL18, (i, m) => {
  const s = i % N_SLICE1, tw = (i / N_SLICE1) | 0;
  return twistMove[tw * 18 + m] * N_SLICE1 + sliceMove[s * 18 + m];
});
const sliceFlip = bfsPrune(N_SLICE1 * N_FLIP, ALL18, (i, m) => {
  const s = i % N_SLICE1, fl = (i / N_SLICE1) | 0;
  return flipMove[fl * 18 + m] * N_SLICE1 + sliceMove[s * 18 + m];
});
const flipTwist = bfsPrune(N_FLIP * N_TWIST, ALL18, (i, m) => {
  const tw = i % N_TWIST, fl = (i / N_TWIST) | 0;
  return flipMove[fl * 18 + m] * N_TWIST + twistMove[tw * 18 + m];
});
const sliceURFtoDLFParity = bfsPrune(N_SLICE2 * N_URFtoDLF * 2, MOVES2, (i, m) => {
  const p = i & 1, s = (i >> 1) % N_SLICE2, c = ((i >> 1) / N_SLICE2) | 0;
  return ((urftodlfMove[c * 18 + m] * N_SLICE2 + slice2Move[s * 18 + m]) << 1) | PARITY_MOVE[p][m];
});
const sliceURtoDFParity = bfsPrune(N_SLICE2 * N_URtoDF * 2, MOVES2, (i, m) => {
  const p = i & 1, s = (i >> 1) % N_SLICE2, c = ((i >> 1) / N_SLICE2) | 0;
  return ((urtodfMove[c * 18 + m] * N_SLICE2 + slice2Move[s * 18 + m]) << 1) | PARITY_MOVE[p][m];
});

function makeView(cA, cB, cC, faceMap, inverted) {
  const fr0 = COORD.FRtoBR.get(cA);
  const fr1 = COORD.FRtoBR.get(cB);
  const fr2 = COORD.FRtoBR.get(cC);
  return {
    fl0: COORD.flip.get(cA), tw0: COORD.twist.get(cA), sl0: (fr0 / 24) | 0,
    fl1: COORD.flip.get(cB), tw1: COORD.twist.get(cB), sl1: (fr1 / 24) | 0,
    fl2: COORD.flip.get(cC), tw2: COORD.twist.get(cC), sl2: (fr2 / 24) | 0,
    frtobr0: fr0,
    parity0: cornerParity(cA),
    urftodlf0: COORD.URFtoDLF.get(cA),
    urtoul0: COORD.URtoUL.get(cA),
    ubtodf0: COORD.UBtoDF.get(cA),
    faceMap,
    inverted,
  };
}

function mapMoves(raw, faceMap, inverted) {
  const out = new Array(raw.length);
  if (!inverted) {
    for (let i = 0; i < raw.length; i++) {
      const m = raw[i];
      out[i] = faceMap[(m / 3) | 0] * 3 + (m % 3);
    }
  } else {
    for (let i = 0; i < raw.length; i++) {
      const m = raw[raw.length - 1 - i];
      out[i] = faceMap[(m / 3) | 0] * 3 + (2 - (m % 3));
    }
  }
  return out;
}

function solveCube(facelets, perViewBudget) {
  const f0 = facelets;
  const f1 = rotateFacelets(f0);
  const f2 = rotateFacelets(f1);
  const c0 = Cube.fromFacelets(f0);
  const c1 = Cube.fromFacelets(f1);
  const c2 = Cube.fromFacelets(f2);
  if (c0.isSolved()) return [];
  const ci0 = c0.inverse(), ci1 = c1.inverse(), ci2 = c2.inverse();

  const ID_FACE = [0, 1, 2, 3, 4, 5];
  const views = [
    makeView(c0, c1, c2, ID_FACE, false),
    makeView(ci0, ci1, ci2, ID_FACE, true),
    makeView(c1, c2, c0, ROT_FACE_2, false),
    makeView(ci1, ci2, ci0, ROT_FACE_2, true),
    makeView(c2, c0, c1, ROT_FACE_1, false),
    makeView(ci2, ci0, ci1, ROT_FACE_1, true),
  ];

  const path = new Uint8Array(64);
  let best = null;
  let bestLen = 23;
  let viewSpent = 0;
  let viewStop = false;
  let curView = null;

  function hAxis(fl, tw, sl) {
    let h = sliceFlip[fl * N_SLICE1 + sl];
    const h2 = sliceTwist[tw * N_SLICE1 + sl];
    if (h2 > h) h = h2;
    const h3 = flipTwist[fl * N_TWIST + tw];
    return h3 > h ? h3 : h;
  }

  let p2Left = 0;

  function phase2(depth, togo, urtodf, urftodlf, frtobr, parity, last) {
    if (++viewSpent > perViewBudget && best !== null) { viewStop = true; return false; }
    if (best !== null && --p2Left < 0) return false;
    const dA = sliceURtoDFParity[((urtodf * N_SLICE2 + frtobr) << 1) | parity];
    const dB = sliceURFtoDLFParity[((urftodlf * N_SLICE2 + frtobr) << 1) | parity];
    const h = dA > dB ? dA : dB;
    if (h > togo) return false;
    if (togo === 0) return h === 0;
    const next = NEXT2[last];
    for (let k = 0; k < next.length; k++) {
      const m = next[k];
      path[depth] = m;
      if (phase2(
        depth + 1, togo - 1,
        urtodfMove[urtodf * 18 + m],
        urftodlfMove[urftodlf * 18 + m],
        slice2Move[frtobr * 18 + m],
        PARITY_MOVE[parity][m],
        (m / 3) | 0
      )) return true;
      if (viewStop || (best !== null && p2Left < 0)) return false;
    }
    return false;
  }

  function startPhase2(d1) {
    let urftodlf = curView.urftodlf0;
    let frtobr = curView.frtobr0;
    let parity = curView.parity0;
    let urtoul = curView.urtoul0;
    let ubtodf = curView.ubtodf0;
    for (let i = 0; i < d1; i++) {
      const m = path[i];
      urftodlf = urftodlfMove[urftodlf * 18 + m];
      frtobr = frtobrMove[frtobr * 18 + m];
      parity = PARITY_MOVE[parity][m];
      urtoul = urtoulMove[urtoul * 18 + m];
      ubtodf = ubtodfMove[ubtodf * 18 + m];
    }
    const urtodf = mergeURtoDF[urtoul * 336 + ubtodf];
    const dA = sliceURtoDFParity[((urtodf * N_SLICE2 + frtobr) << 1) | parity];
    const dB = sliceURFtoDLFParity[((urftodlf * N_SLICE2 + frtobr) << 1) | parity];
    const d2min = dA > dB ? dA : dB;
    const maxD2 = bestLen - 1 - d1;
    if (d2min > maxD2) return;
    const last = d1 === 0 ? 6 : (path[d1 - 1] / 3) | 0;
    p2Left = 20000;
    for (let d2 = d2min; d2 <= maxD2 && d1 + d2 < bestLen; d2++) {
      if (phase2(d1, d2, urtodf, urftodlf, frtobr, parity, last)) {
        const cand = mapMoves(path.subarray(0, d1 + d2), curView.faceMap, curView.inverted);
        best = cand;
        bestLen = cand.length;
        return;
      }
      if (viewStop || (best !== null && p2Left < 0)) return;
    }
  }

  function phase1(depth, togo, fl0, tw0, sl0, fl1, tw1, sl1, fl2, tw2, sl2, last) {
    if (++viewSpent > perViewBudget && best !== null) { viewStop = true; return; }
    if (sliceFlip[fl0 * N_SLICE1 + sl0] > togo) return;
    if (sliceTwist[tw0 * N_SLICE1 + sl0] > togo) return;
    if (togo < 10 && flipTwist[fl0 * N_TWIST + tw0] > togo) return;
    const remTotal = bestLen - 1 - depth;
    if (remTotal < 11) {
      if (sliceFlip[fl1 * N_SLICE1 + sl1] > remTotal) return;
      if (sliceTwist[tw1 * N_SLICE1 + sl1] > remTotal) return;
      if (flipTwist[fl1 * N_TWIST + tw1] > remTotal) return;
      if (sliceFlip[fl2 * N_SLICE1 + sl2] > remTotal) return;
      if (sliceTwist[tw2 * N_SLICE1 + sl2] > remTotal) return;
      if (flipTwist[fl2 * N_TWIST + tw2] > remTotal) return;
    }
    if (togo === 0) {
      if (depth === 0 || !IN_MOVES2[path[depth - 1]]) startPhase2(depth);
      return;
    }
    const next = NEXT1[last];
    for (let k = 0; k < next.length; k++) {
      const m = next[k];
      const m1 = ROT_MOVE_1[m];
      const m2 = ROT_MOVE_2[m];
      path[depth] = m;
      phase1(
        depth + 1, togo - 1,
        flipMove[fl0 * 18 + m], twistMove[tw0 * 18 + m], sliceMove[sl0 * 18 + m],
        flipMove[fl1 * 18 + m1], twistMove[tw1 * 18 + m1], sliceMove[sl1 * 18 + m1],
        flipMove[fl2 * 18 + m2], twistMove[tw2 * 18 + m2], sliceMove[sl2 * 18 + m2],
        (m / 3) | 0
      );
      if (viewStop || depth + togo >= bestLen) return;
    }
  }

  const spentByView = new Int32Array(6);
  const doneByView = new Uint8Array(6);
  for (let d1 = 0; d1 < bestLen; d1++) {
    let anyActive = false;
    for (let v = 0; v < 6 && d1 < bestLen; v++) {
      if (doneByView[v]) continue;
      anyActive = true;
      curView = views[v];
      viewSpent = spentByView[v];
      viewStop = false;
      phase1(0, d1, curView.fl0, curView.tw0, curView.sl0, curView.fl1, curView.tw1, curView.sl1, curView.fl2, curView.tw2, curView.sl2, 6);
      spentByView[v] = viewSpent;
      if (viewStop) doneByView[v] = 1;
    }
    if (!anyActive) break;
  }
  return best ?? [];
}

const PER_VIEW_BUDGET = 6_000_000;
for (const id of readdirSync(INPUT_DIR).sort()) {
  const facelets = readFileSync(join(INPUT_DIR, id, 'cube.txt'), 'utf8').trim();
  const moves = solveCube(facelets, PER_VIEW_BUDGET);
  mkdirSync(join(OUTPUT_DIR, id), { recursive: true });
  writeFileSync(join(OUTPUT_DIR, id, 'solution.txt'), moves.map((m) => FACES[(m / 3) | 0] + POWERS[m % 3]).join(' ') + '\n');
}
