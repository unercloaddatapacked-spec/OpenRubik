function createCubeEngine() {
  "use strict";
  const FACES = "URFDLB";
  const FACE_NORMALS = [
    [0, 1, 0],
    [1, 0, 0],
    [0, 0, 1],
    [0, -1, 0],
    [-1, 0, 0],
    [0, 0, -1],
  ];
  const SUF = ["", "2", "'"];
  const AX = {
    U: [0, 1, 0],
    D: [0, -1, 0],
    R: [1, 0, 0],
    L: [-1, 0, 0],
    F: [0, 0, 1],
    B: [0, 0, -1],
    M: [-1, 0, 0],
    E: [0, -1, 0],
    S: [0, 0, 1],
    x: [1, 0, 0],
    y: [0, 1, 0],
    z: [0, 0, 1],
  };
  const GEO = {},
    PERM = {},
    INFO = {};
  function dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  function geo(N) {
    if (GEO[N]) return GEO[N];
    const m = N - 1,
      n2 = N * N,
      pos = [],
      nor = [],
      fof = [],
      map = new Map();
    for (let f = 0; f < 6; f++)
      for (let r = 0; r < N; r++)
        for (let c = 0; c < N; c++) {
          let x, y, z;
          if (f === 0) {
            x = -m + 2 * c;
            y = m;
            z = -m + 2 * r;
          } else if (f === 1) {
            x = m;
            y = m - 2 * r;
            z = m - 2 * c;
          } else if (f === 2) {
            x = -m + 2 * c;
            y = m - 2 * r;
            z = m;
          } else if (f === 3) {
            x = -m + 2 * c;
            y = -m;
            z = m - 2 * r;
          } else if (f === 4) {
            x = -m;
            y = m - 2 * r;
            z = -m + 2 * c;
          } else {
            x = m - 2 * c;
            y = m - 2 * r;
            z = -m;
          }
          const i = f * n2 + r * N + c;
          pos[i] = [x, y, z];
          nor[i] = FACE_NORMALS[f];
          fof[i] = f;
          map.set(x + "," + y + "," + z + "|" + f, i);
        }
    return (GEO[N] = { N, n2, total: 6 * n2, pos, nor, fof, map });
  }
  function normalFace(v) {
    for (let f = 0; f < 6; f++) {
      const n = FACE_NORMALS[f];
      if (n[0] === v[0] && n[1] === v[1] && n[2] === v[2]) return f;
    }
    return -1;
  }
  function rotClockwise(v, k, q) {
    let x = v[0],
      y = v[1],
      z = v[2];
    for (let i = 0; i < q; i++) {
      const cx = k[1] * z - k[2] * y,
        cy = k[2] * x - k[0] * z,
        cz = k[0] * y - k[1] * x;
      const d = k[0] * x + k[1] * y + k[2] * z;
      x = -cx + k[0] * d;
      y = -cy + k[1] * d;
      z = -cz + k[2] * d;
    }
    return [x + 0, y + 0, z + 0];
  }
  function moveInfo(N, tok) {
    const key = N + "|" + tok;
    if (key in INFO) return INFO[key];
    let res = null;
    const mt = /^([UDRLFBudrlfbMESxyz])(2|')?$/.exec(tok);
    if (mt) {
      const L = mt[1],
        q = mt[2] === undefined ? 1 : mt[2] === "2" ? 2 : 3;
      let k = null,
        kind = "";
      if ("UDRLFB".indexOf(L) >= 0) {
        k = AX[L];
        kind = "face";
      } else if ("udrlfb".indexOf(L) >= 0) {
        if (N >= 3) {
          k = AX[L.toUpperCase()];
          kind = "wide";
        }
      } else if ("MES".indexOf(L) >= 0) {
        if (N % 2 === 1) {
          k = AX[L];
          kind = "slice";
        }
      } else {
        k = AX[L];
        kind = "all";
      }
      if (k) {
        const m = N - 1;
        const test =
          kind === "face"
            ? function (p) {
                return dot(p, k) === m;
              }
            : kind === "wide"
              ? function (p) {
                  return dot(p, k) >= m - 2;
                }
              : kind === "slice"
                ? function (p) {
                    return dot(p, k) === 0;
                  }
                : function () {
                    return true;
                  };
        res = { name: L + SUF[q - 1], k: k, q: q, kind: kind, test: test };
      }
    }
    INFO[key] = res;
    return res;
  }
  function movePerm(N, tok) {
    const info = moveInfo(N, tok);
    if (!info) throw new Error("Unknown move: " + tok);
    const key = N + "|" + info.name;
    if (PERM[key]) return PERM[key];
    const g = geo(N),
      dest = new Array(g.total);
    for (let i = 0; i < g.total; i++) {
      const p = g.pos[i];
      if (!info.test(p)) {
        dest[i] = i;
        continue;
      }
      const np = rotClockwise(p, info.k, info.q);
      const nf = normalFace(rotClockwise(g.nor[i], info.k, info.q));
      dest[i] = g.map.get(np[0] + "," + np[1] + "," + np[2] + "|" + nf);
    }
    return (PERM[key] = dest);
  }
  function applyPerm(s, dest) {
    const o = s.slice();
    for (let i = 0; i < dest.length; i++) o[dest[i]] = s[i];
    return o;
  }
  function applyMoves(N, s, moves) {
    for (const m of moves) s = applyPerm(s, movePerm(N, m));
    return s;
  }
  function solvedState(N) {
    const n2 = N * N,
      a = [];
    for (let i = 0; i < 6 * n2; i++) a.push((i / n2) | 0);
    return a;
  }
  function isSolvedState(N, s) {
    const n2 = N * N,
      seen = new Set();
    for (let f = 0; f < 6; f++) {
      const c = s[f * n2];
      if (c < 0 || seen.has(c)) return false;
      seen.add(c);
      for (let i = 1; i < n2; i++) if (s[f * n2 + i] !== c) return false;
    }
    return true;
  }
  function invertMove(n) {
    const l = n[n.length - 1];
    return l === "'" ? n.slice(0, -1) : l === "2" ? n : n + "'";
  }
  function invertAlg(a) {
    return a.slice().reverse().map(invertMove);
  }
  function parseAlg(N, str) {
    const toks = String(str)
      .replace(/[’‘`´]/g, "'")
      .replace(/[(),]/g, " ")
      .split(/\s+/)
      .filter(Boolean);
    const moves = [];
    for (const t of toks) {
      const t1 = t.replace(/2'|'2/, "2"),
        t2 = /^[URFDLB]w/.test(t1) ? t1[0].toLowerCase() + t1.slice(2) : t1,
        info = moveInfo(N, t2);
      if (!info) return { error: "Unknown move: " + t };
      moves.push(info.name);
    }
    return { moves: moves };
  }
  function nameOfId(m) {
    return FACES[(m / 3) | 0] + SUF[m % 3];
  }

  const CF = [
    [8, 9, 20],
    [6, 18, 38],
    [0, 36, 47],
    [2, 45, 11],
    [29, 26, 15],
    [27, 44, 24],
    [33, 53, 42],
    [35, 17, 51],
  ];
  const CC = [
    [0, 1, 2],
    [0, 2, 4],
    [0, 4, 5],
    [0, 5, 1],
    [3, 2, 1],
    [3, 4, 2],
    [3, 5, 4],
    [3, 1, 5],
  ];
  const EF = [
    [5, 10],
    [7, 19],
    [3, 37],
    [1, 46],
    [32, 16],
    [28, 25],
    [30, 43],
    [34, 52],
    [23, 12],
    [21, 41],
    [50, 39],
    [48, 14],
  ];
  const EC = [
    [0, 1],
    [0, 2],
    [0, 4],
    [0, 5],
    [3, 1],
    [3, 2],
    [3, 4],
    [3, 5],
    [2, 1],
    [2, 4],
    [5, 4],
    [5, 1],
  ];
  function idc() {
    return {
      cp: [0, 1, 2, 3, 4, 5, 6, 7],
      co: [0, 0, 0, 0, 0, 0, 0, 0],
      ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    };
  }
  function parity(a) {
    let p = 0;
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[j] < a[i]) p ^= 1;
    return p;
  }
  function parseCorners(f) {
    const cp = [],
      co = [];
    for (let i = 0; i < 8; i++) {
      let ori = 0;
      for (; ori < 3; ori++) {
        const v = f[CF[i][ori]];
        if (v === 0 || v === 3) break;
      }
      if (ori === 3) return { err: "One of the corners has no white or yellow sticker." };
      const c0 = f[CF[i][ori]],
        c1 = f[CF[i][(ori + 1) % 3]],
        c2 = f[CF[i][(ori + 2) % 3]];
      let j = 0;
      for (; j < 8; j++) if (CC[j][0] === c0 && CC[j][1] === c1 && CC[j][2] === c2) break;
      if (j === 8) return { err: "One of the corners has an impossible color combination." };
      cp[i] = j;
      co[i] = ori;
    }
    if (new Set(cp).size !== 8) return { err: "Two corners came out identical. Check the colors." };
    let s = 0;
    for (const o of co) s += o;
    if (s % 3)
      return {
        err: "One corner is colored with the wrong twist: its colors go in the reverse order. Check the corners.",
        cp: cp,
        co: co,
        tw: s % 3,
      };
    return { cp: cp, co: co };
  }
  function toCubie(f) {
    const c = parseCorners(f);
    if (c.err) return c;
    const ep = [],
      eo = [];
    for (let i = 0; i < 12; i++) {
      let j = 0,
        ok = false;
      for (; j < 12; j++) {
        if (f[EF[i][0]] === EC[j][0] && f[EF[i][1]] === EC[j][1]) {
          ep[i] = j;
          eo[i] = 0;
          ok = true;
          break;
        }
        if (f[EF[i][0]] === EC[j][1] && f[EF[i][1]] === EC[j][0]) {
          ep[i] = j;
          eo[i] = 1;
          ok = true;
          break;
        }
      }
      if (!ok) return { err: "One of the edges has an impossible color combination." };
    }
    if (new Set(ep).size !== 12) return { err: "Two edges came out identical. Check the colors." };
    let s = 0;
    for (const o of eo) s += o;
    if (s % 2) return { err: "One edge is colored backwards: its two colors are swapped. Check the edges." };
    if (parity(c.cp) !== parity(ep))
      return { err: "Two corners or two edges are swapped (parity). Check whether two pieces got mixed up." };
    return { cp: c.cp, co: c.co, ep: ep, eo: eo };
  }
  function fromCubie(c) {
    const f = new Array(54);
    for (let k = 0; k < 6; k++) f[k * 9 + 4] = k;
    for (let i = 0; i < 8; i++) {
      const j = c.cp[i],
        o = c.co[i];
      for (let n = 0; n < 3; n++) f[CF[i][(n + o) % 3]] = CC[j][n];
    }
    for (let i = 0; i < 12; i++) {
      const j = c.ep[i],
        o = c.eo[i];
      for (let n = 0; n < 2; n++) f[EF[i][(n + o) % 2]] = EC[j][n];
    }
    return f;
  }
  function cmul(A, B) {
    const r = { cp: [], co: [], ep: [], eo: [] };
    for (let i = 0; i < 8; i++) {
      r.cp[i] = A.cp[B.cp[i]];
      r.co[i] = (A.co[B.cp[i]] + B.co[i]) % 3;
    }
    for (let i = 0; i < 12; i++) {
      r.ep[i] = A.ep[B.ep[i]];
      r.eo[i] = (A.eo[B.ep[i]] + B.eo[i]) & 1;
    }
    return r;
  }
  let MC = null;
  function getMoveCubes() {
    if (MC) return MC;
    MC = [];
    for (let f = 0; f < 6; f++) {
      let s = solvedState(3);
      const p = movePerm(3, FACES[f]);
      for (let q = 1; q <= 3; q++) {
        s = applyPerm(s, p);
        MC.push(toCubie(s));
      }
    }
    return MC;
  }
  function isSolvedCubie(c) {
    for (let i = 0; i < 8; i++) if (c.cp[i] !== i || c.co[i] !== 0) return false;
    for (let i = 0; i < 12; i++) if (c.ep[i] !== i || c.eo[i] !== 0) return false;
    return true;
  }
  function Cnk(n, k) {
    if (n < k) return 0;
    if (k > n / 2) k = n - k;
    let s = 1;
    for (let i = n, j = 1; i > n - k; i--, j++) {
      s *= i;
      s = (s / j) | 0;
    }
    return s;
  }
  function twistOf(c) {
    let t = 0;
    for (let i = 0; i < 7; i++) t = 3 * t + c.co[i];
    return t;
  }
  function setTwist(c, t) {
    let p = 0;
    for (let i = 6; i >= 0; i--) {
      c.co[i] = t % 3;
      p += c.co[i];
      t = (t / 3) | 0;
    }
    c.co[7] = (3 - (p % 3)) % 3;
  }
  function flipOf(c) {
    let t = 0;
    for (let i = 0; i < 11; i++) t = 2 * t + c.eo[i];
    return t;
  }
  function setFlip(c, t) {
    let p = 0;
    for (let i = 10; i >= 0; i--) {
      c.eo[i] = t & 1;
      p += c.eo[i];
      t >>= 1;
    }
    c.eo[11] = p & 1;
  }
  function sliceOf(c) {
    let a = 0,
      x = 0;
    for (let j = 11; j >= 0; j--)
      if (c.ep[j] >= 8) {
        a += Cnk(11 - j, x + 1);
        x++;
      }
    return a;
  }
  function permIndex(a) {
    const n = a.length;
    let r = 0;
    for (let i = 0; i < n; i++) {
      let c = 0;
      for (let j = i + 1; j < n; j++) if (a[j] < a[i]) c++;
      r = r * (n - i) + c;
    }
    return r;
  }
  function permFromIndex(r, n) {
    const d = new Array(n);
    for (let i = n - 1; i >= 0; i--) {
      const b = n - i;
      d[i] = r % b;
      r = (r / b) | 0;
    }
    const av = [];
    for (let i = 0; i < n; i++) av.push(i);
    const a = [];
    for (let i = 0; i < n; i++) a.push(av.splice(d[i], 1)[0]);
    return a;
  }
  function epFromSlice(pos) {
    const ep = [];
    let s = 8,
      o = 0;
    for (let i = 0; i < 12; i++) ep[i] = pos.indexOf(i) >= 0 ? s++ : o++;
    return ep;
  }
  function buildPrune(nA, nB, mvA, mvB, nm) {
    const size = nA * nB,
      d = new Int8Array(size).fill(-1);
    d[0] = 0;
    let depth = 0;
    for (;;) {
      let prog = 0;
      for (let i = 0; i < size; i++) {
        if (d[i] !== depth) continue;
        const a = (i / nB) | 0,
          b = i - a * nB;
        for (let m = 0; m < nm; m++) {
          const j = mvA[a * nm + m] * nB + mvB[b * nm + m];
          if (d[j] < 0) {
            d[j] = depth + 1;
            prog++;
          }
        }
      }
      if (!prog) break;
      depth++;
    }
    return d;
  }
  let T3 = null;
  const P2M = [0, 1, 2, 9, 10, 11, 4, 7, 13, 16];
  function initTables3() {
    if (T3) return T3;
    const mc = getMoveCubes();
    const tw = new Int16Array(2187 * 18),
      fl = new Int16Array(2048 * 18),
      sl = new Int16Array(495 * 18);
    for (let t = 0; t < 2187; t++) {
      const a = idc();
      setTwist(a, t);
      for (let m = 0; m < 18; m++) tw[t * 18 + m] = twistOf(cmul(a, mc[m]));
    }
    for (let t = 0; t < 2048; t++) {
      const a = idc();
      setFlip(a, t);
      for (let m = 0; m < 18; m++) fl[t * 18 + m] = flipOf(cmul(a, mc[m]));
    }
    const slicePos = new Array(495);
    for (let a = 0; a < 12; a++)
      for (let b = a + 1; b < 12; b++)
        for (let c = b + 1; c < 12; c++)
          for (let d = c + 1; d < 12; d++) {
            const p = [a, b, c, d];
            slicePos[sliceOf({ ep: epFromSlice(p) })] = p;
          }
    for (let s = 0; s < 495; s++) {
      const a = idc();
      a.ep = epFromSlice(slicePos[s]);
      for (let m = 0; m < 18; m++) sl[s * 18 + m] = sliceOf(cmul(a, mc[m]));
    }
    const cpM = new Uint16Array(40320 * 10),
      epM = new Uint16Array(40320 * 10),
      slM = new Uint16Array(24 * 10);
    for (let i = 0; i < 40320; i++) {
      const a = permFromIndex(i, 8);
      const c1 = idc();
      c1.cp = a;
      const c2 = idc();
      c2.ep = a.concat([8, 9, 10, 11]);
      for (let k = 0; k < 10; k++) {
        cpM[i * 10 + k] = permIndex(cmul(c1, mc[P2M[k]]).cp);
        epM[i * 10 + k] = permIndex(cmul(c2, mc[P2M[k]]).ep.slice(0, 8));
      }
    }
    for (let i = 0; i < 24; i++) {
      const a = permFromIndex(i, 4);
      const c = idc();
      c.ep = [0, 1, 2, 3, 4, 5, 6, 7].concat(
        a.map(function (v) {
          return v + 8;
        }),
      );
      for (let k = 0; k < 10; k++)
        slM[i * 10 + k] = permIndex(
          cmul(c, mc[P2M[k]])
            .ep.slice(8)
            .map(function (v) {
              return v - 8;
            }),
        );
    }
    const p2set = new Uint8Array(18);
    for (const m of P2M) p2set[m] = 1;
    T3 = {
      mc: mc,
      twM: tw,
      flM: fl,
      slM: sl,
      cpM: cpM,
      epM: epM,
      slM2: slM,
      p2set: p2set,
      pST: buildPrune(495, 2187, sl, tw, 18),
      pSF: buildPrune(495, 2048, sl, fl, 18),
      pSC: buildPrune(24, 40320, slM, cpM, 10),
      pSE: buildPrune(24, 40320, slM, epM, 10),
    };
    return T3;
  }
  function solve3Cubie(c, timeMs, stopAt) {
    const T = initTables3(),
      t0 = Date.now();
    const tw0 = twistOf(c),
      fl0 = flipOf(c),
      sl0 = sliceOf(c);
    const path = [],
      path2 = [];
    let best = null,
      limit = 31,
      nodes = 0;
    function p2(cp, ep, sl, depth, last) {
      if (depth === 0) return cp === 0 && ep === 0 && sl === 0;
      const h = Math.max(T.pSC[sl * 40320 + cp], T.pSE[sl * 40320 + ep]);
      if (h > depth) return false;
      for (let k = 0; k < 10; k++) {
        const m = P2M[k],
          f = (m / 3) | 0;
        if (last >= 0) {
          const lf = (last / 3) | 0;
          if (f === lf || (f % 3 === lf % 3 && f < lf)) continue;
        }
        path2.push(m);
        if (p2(T.cpM[cp * 10 + k], T.epM[ep * 10 + k], T.slM2[sl * 10 + k], depth - 1, m)) return true;
        path2.pop();
      }
      return false;
    }
    function tryP2() {
      if (best && Date.now() - t0 > timeMs) return true;
      const room = Math.min(limit - path.length, 18);
      if (room < 0) return false;
      let cc = c;
      for (const m of path) cc = cmul(cc, T.mc[m]);
      const cp = permIndex(cc.cp),
        ep = permIndex(cc.ep.slice(0, 8)),
        sl = permIndex(
          cc.ep.slice(8).map(function (v) {
            return v - 8;
          }),
        );
      const last = path.length ? path[path.length - 1] : -1;
      for (let d2 = 0; d2 <= room; d2++) {
        path2.length = 0;
        if (p2(cp, ep, sl, d2, last)) {
          best = path.concat(path2);
          limit = best.length - 1;
          return best.length <= stopAt;
        }
      }
      return false;
    }
    function p1(tw, fl, sl, depth, last) {
      if (depth === 0) {
        if (tw || fl || sl) return false;
        if (path.length && T.p2set[path[path.length - 1]]) return false;
        return tryP2();
      }
      if ((++nodes & 4095) === 0 && best && Date.now() - t0 > timeMs) return true;
      const h = Math.max(T.pST[sl * 2187 + tw], T.pSF[sl * 2048 + fl]);
      if (h > depth) return false;
      for (let m = 0; m < 18; m++) {
        const f = (m / 3) | 0;
        if (last >= 0) {
          const lf = (last / 3) | 0;
          if (f === lf || (f % 3 === lf % 3 && f < lf)) continue;
        }
        path.push(m);
        if (p1(T.twM[tw * 18 + m], T.flM[fl * 18 + m], T.slM[sl * 18 + m], depth - 1, m)) return true;
        path.pop();
      }
      return false;
    }
    for (let d1 = 0; d1 <= Math.min(limit, 20); d1++) {
      path.length = 0;
      if (p1(tw0, fl0, sl0, d1, -1)) break;
    }
    if (!best) throw new Error("No solution found");
    return best;
  }
  let T2 = null;
  const P7 = [0, 1, 2, 3, 4, 5, 7];
  function init2() {
    if (T2) return T2;
    const mc = getMoveCubes(),
      inv7 = { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 7: 6 };
    const pm = new Uint16Array(5040 * 9),
      tm = new Uint16Array(729 * 9);
    for (let p = 0; p < 5040; p++) {
      const a = permFromIndex(p, 7),
        cp = [0, 1, 2, 3, 4, 5, 6, 7];
      for (let i = 0; i < 7; i++) cp[P7[i]] = P7[a[i]];
      const c = idc();
      c.cp = cp;
      for (let m = 0; m < 9; m++) {
        const r = cmul(c, mc[m]),
          na = [];
        for (let i = 0; i < 7; i++) na.push(inv7[r.cp[P7[i]]]);
        pm[p * 9 + m] = permIndex(na);
      }
    }
    for (let t = 0; t < 729; t++) {
      const c = idc();
      let x = t,
        s = 0;
      for (let i = 5; i >= 0; i--) {
        c.co[P7[i]] = x % 3;
        s += c.co[P7[i]];
        x = (x / 3) | 0;
      }
      c.co[7] = (3 - (s % 3)) % 3;
      for (let m = 0; m < 9; m++) {
        const r = cmul(c, mc[m]);
        let nt = 0;
        for (let i = 0; i < 6; i++) nt = nt * 3 + r.co[P7[i]];
        tm[t * 9 + m] = nt;
      }
    }
    const dist = new Int8Array(5040 * 729).fill(-1);
    dist[0] = 0;
    for (let d = 0; ; d++) {
      let nf = 0;
      for (let i = 0; i < dist.length; i++) {
        if (dist[i] !== d) continue;
        const p = (i / 729) | 0,
          t = i - p * 729;
        for (let m = 0; m < 9; m++) {
          const j = pm[p * 9 + m] * 729 + tm[t * 9 + m];
          if (dist[j] < 0) {
            dist[j] = d + 1;
            nf++;
          }
        }
      }
      if (!nf) break;
    }
    return (T2 = { pm: pm, tm: tm, dist: dist, inv7: inv7 });
  }
  function descend2(T, p, t) {
    const ids = [];
    let idx = p * 729 + t;
    while (idx !== 0) {
      const d = T.dist[idx];
      let moved = false;
      for (let m = 0; m < 9; m++) {
        const np = T.pm[p * 9 + m],
          nt = T.tm[t * 9 + m],
          j = np * 729 + nt;
        if (T.dist[j] === d - 1) {
          ids.push(m);
          p = np;
          t = nt;
          idx = j;
          moved = true;
          break;
        }
      }
      if (!moved) throw new Error("2×2: path not found");
    }
    return ids;
  }
  let ROT2 = null;
  function rotations2() {
    if (ROT2) return ROT2;
    const ident = [];
    for (let i = 0; i < 24; i++) ident.push(i);
    const gens = ["x", "x'", "x2", "y", "y'", "y2", "z", "z'", "z2"];
    const seen = new Map();
    seen.set(ident.join(), { seq: [], perm: ident });
    let frontier = [{ seq: [], perm: ident }];
    for (let depth = 0; depth < 2; depth++) {
      const next = [];
      for (const node of frontier)
        for (const g of gens) {
          const p = movePerm(2, g),
            comp = node.perm.map(function (d) {
              return p[d];
            }),
            key = comp.join();
          if (!seen.has(key)) {
            const o = { seq: node.seq.concat(g), perm: comp };
            seen.set(key, o);
            next.push(o);
          }
        }
      frontier = next;
    }
    ROT2 = Array.from(seen.values());
    for (const r of ROT2) {
      let nors = FACE_NORMALS.map(function (v) {
        return v;
      });
      for (const tok of r.seq) {
        const info = moveInfo(2, tok);
        nors = nors.map(function (v) {
          return rotClockwise(v, info.k, info.q);
        });
      }
      r.faceMap = nors.map(normalFace);
    }
    return ROT2;
  }
  function lift2(s) {
    const f = new Array(54);
    for (let k = 0; k < 6; k++) for (let i = 0; i < 9; i++) f[k * 9 + i] = k;
    for (let k = 0; k < 6; k++)
      for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) f[k * 9 + r * 6 + c * 2] = s[k * 4 + r * 2 + c];
    return f;
  }
  function solve2(state) {
    const T = init2(),
      rots = rotations2();
    let best = null;
    for (const rot of rots) {
      const ps = applyPerm(state, rot.perm);
      const a = ps[14],
        b = ps[23],
        c = ps[18];
      let fm = null;
      for (const r2 of rots) {
        const m = r2.faceMap;
        if (m[a] === 3 && m[b] === 5 && m[c] === 4) {
          fm = m;
          break;
        }
      }
      if (!fm) continue;
      const cc = parseCorners(
        lift2(
          ps.map(function (v) {
            return fm[v];
          }),
        ),
      );
      if (cc.err || !(cc.cp[6] === 6 && cc.co[6] === 0)) continue;
      const arr = P7.map(function (pos) {
        return T.inv7[cc.cp[pos]];
      });
      const p = permIndex(arr);
      let tt = 0;
      for (let i = 0; i < 6; i++) tt = tt * 3 + cc.co[P7[i]];
      const ids = descend2(T, p, tt);
      if (best && ids.length >= best.length) continue;
      const real = [];
      for (const id of ids) {
        const g = (id / 3) | 0;
        let f = 0;
        for (; f < 6; f++) if (rot.faceMap[f] === g) break;
        real.push(FACES[f] + SUF[id % 3]);
      }
      best = real;
    }
    if (!best) return { ok: false, error: "Could not determine the cube position." };
    return { ok: true, moves: best };
  }
  const QUALITY = { fast: [150, 24], good: [1200, 21], deep: [6000, 19] };
  const CN = ["white", "red", "green", "yellow", "orange", "blue"];
  const FN = ["up", "right", "front", "down", "left", "back"];
  function liftBack(N, i) {
    if (N === 3) return i;
    const k = (i / 9) | 0,
      p = i % 9,
      r = (p / 3) | 0,
      c = p % 3;
    return k * 4 + (r >> 1) * 2 + (c >> 1);
  }
  function m34(x) {
    const k = (x / 9) | 0,
      p = x % 9,
      r = (p / 3) | 0,
      c = p % 3;
    return k * 16 + (r === 1 ? 1 : r === 0 ? 0 : 3) * 4 + (c === 1 ? 1 : c === 0 ? 0 : 3);
  }
  function cellOf(N, x) {
    return N === 3 ? x : N === 2 ? liftBack(2, x) : m34(x);
  }
  function lift3(N, s) {
    if (N === 3) return s;
    if (N === 2) return lift2(s);
    const f = new Array(54);
    for (let x = 0; x < 54; x++) f[x] = s[m34(x)];
    return f;
  }
  function cubieOf(N, i) {
    const g = geo(N),
      p = g.pos[i],
      cells = [],
      lab = [];
    for (let f = 0; f < 6; f++) {
      const j = g.map.get(p[0] + "," + p[1] + "," + p[2] + "|" + f);
      if (j !== undefined) {
        cells.push(j);
        lab.push(FACES[f]);
      }
    }
    return { l: lab.join(""), c: cells };
  }
  function labOf(idx) {
    return idx
      .map(function (x) {
        return FACES[(x / 9) | 0];
      })
      .join("");
  }
  function lineText(segs) {
    return segs
      .map(function (g) {
        return typeof g === "string" ? g : g.l;
      })
      .join("");
  }
  function edgeSlots3(f) {
    const ep = [],
      eo = [];
    for (let i = 0; i < 12; i++) {
      ep[i] = -1;
      for (let j = 0; j < 12; j++) {
        if (f[EF[i][0]] === EC[j][0] && f[EF[i][1]] === EC[j][1]) {
          ep[i] = j;
          eo[i] = 0;
          break;
        }
        if (f[EF[i][0]] === EC[j][1] && f[EF[i][1]] === EC[j][0]) {
          ep[i] = j;
          eo[i] = 1;
          break;
        }
      }
    }
    return { ep: ep, eo: eo };
  }
  function diagnose(N, s) {
    const n2 = N * N,
      bad = new Set(),
      lines = [];
    const add = function (segs, cells) {
      lines.push(segs);
      if (cells)
        cells.forEach(function (i) {
          bad.add(i);
        });
    };
    const done = function (soft) {
      return { items: lines, msg: lines.map(lineText).join("\n"), bad: Array.from(bad), soft: !!soft };
    };
    const blank = [];
    for (let i = 0; i < s.length; i++) if (s[i] < 0) blank.push(i);
    if (blank.length) {
      add(
        [
          blank.length === 1
            ? "1 sticker is not painted yet."
            : blank.length + " stickers are not painted yet.",
        ],
        blank,
      );
      return done();
    }
    const cnt = [0, 0, 0, 0, 0, 0];
    for (const v of s) cnt[v]++;
    const cm = [];
    for (let k = 0; k < 6; k++)
      if (cnt[k] !== n2) {
        if (cnt[k] < n2) {
          cm.push([["Too few " + CN[k] + " stickers: " + cnt[k] + " of " + n2 + "."], []]);
          continue;
        }
        const off = [],
          all = [];
        for (let i = 0; i < s.length; i++)
          if (s[i] === k) {
            all.push(i);
            if (((i / n2) | 0) !== k) off.push(i);
          }
        const cells = off.length ? off : all,
          segs = ["Too many " + CN[k] + " stickers: " + cnt[k] + " of " + n2 + ". Check these pieces: "],
          seen = {};
        cells.forEach(function (i) {
          const cb = cubieOf(N, i),
            key = cb.c.join();
          if (seen[key]) return;
          seen[key] = 1;
          if (Object.keys(seen).length > 1) segs.push(" ");
          segs.push(cb);
        });
        segs.push(".");
        cm.push([segs, cells]);
      }
    if (cm.length) {
      cm.forEach(function (e) {
        add(e[0], e[1]);
      });
      return done();
    }
    if (N === 3) {
      for (let k = 0; k < 6; k++)
        if (s[k * 9 + 4] !== k)
          add(["Center ", { l: FACES[k], c: [k * 9 + 4] }, " must be " + CN[k] + "."], [k * 9 + 4]);
      if (lines.length) return done();
    }
    const f = lift3(N, s),
      seenC = {};
    for (let i = 0; i < 8; i++) {
      const idx = CF[i],
        cols = idx.map(function (x) {
          return f[x];
        }),
        cells = idx.map(function (x) {
          return cellOf(N, x);
        });
      const pc = { l: labOf(idx), c: cells };
      let ori = 0,
        n = 0;
      for (let t = 0; t < 3; t++)
        if (cols[t] === 0 || cols[t] === 3) {
          n++;
          ori = t;
        }
      let j = -1;
      if (n === 1) {
        const a = cols[ori],
          b = cols[(ori + 1) % 3],
          c = cols[(ori + 2) % 3];
        for (let q = 0; q < 8; q++)
          if (CC[q][0] === a && CC[q][1] === b && CC[q][2] === c) {
            j = q;
            break;
          }
      }
      if (j < 0) {
        let why = "this combination of colors does not exist.";
        let opp = null;
        for (let u = 0; u < 3; u++)
          for (let w = u + 1; w < 3; w++) if (Math.abs(cols[u] - cols[w]) === 3) opp = [cols[u], cols[w]];
        if (opp) why = CN[opp[0]] + " and " + CN[opp[1]] + " are opposite colors and never share a corner.";
        else if (n === 0) why = "it has no white or yellow sticker.";
        else if (n > 1) why = "it has more than one white or yellow sticker.";
        else {
          const a = cols[ori],
            b = cols[(ori + 1) % 3],
            c = cols[(ori + 2) % 3],
            key = [a, b, c].slice().sort().join();
          for (let q = 0; q < 8; q++)
            if (CC[q].slice().sort().join() === key) {
              const s1 = (ori + 1) % 3,
                s2 = (ori + 2) % 3;
              why =
                "these colors form a real corner, but in mirrored order. Swap the " +
                CN[b] +
                " sticker on the " +
                FN[(idx[s1] / 9) | 0] +
                " face with the " +
                CN[c] +
                " sticker on the " +
                FN[(idx[s2] / 9) | 0] +
                " face.";
              break;
            }
        }
        add(
          [
            "Corner ",
            pc,
            " (" +
              cols
                .map(function (c) {
                  return CN[c];
                })
                .join(", ") +
              "): " +
              why,
          ],
          cells,
        );
        continue;
      }
      (seenC[j] = seenC[j] || []).push(pc);
    }
    for (const j in seenC)
      if (seenC[j].length > 1) {
        const segs = [
            "Corner " +
              CC[j]
                .map(function (c) {
                  return CN[c];
                })
                .join("-") +
              " appears " +
              seenC[j].length +
              " times: ",
          ],
          cells = [];
        seenC[j].forEach(function (p, i) {
          if (i) segs.push(i === seenC[j].length - 1 ? " and " : ", ");
          segs.push(p);
          p.c.forEach(function (x) {
            cells.push(x);
          });
        });
        segs.push(".");
        add(segs, cells);
      }
    if (N === 3) {
      const seenE = {};
      for (let i = 0; i < 12; i++) {
        const idx = EF[i],
          a = f[idx[0]],
          b = f[idx[1]],
          pe = { l: labOf(idx), c: idx.slice() };
        let j = -1;
        for (let q = 0; q < 12; q++)
          if ((EC[q][0] === a && EC[q][1] === b) || (EC[q][0] === b && EC[q][1] === a)) {
            j = q;
            break;
          }
        if (j < 0) {
          let why = "this combination of colors does not exist.";
          if (a === b) why = "both stickers have the same color.";
          else if (Math.abs(a - b) === 3)
            why = CN[a] + " and " + CN[b] + " are opposite colors and never share an edge.";
          add(["Edge ", pe, " (" + CN[a] + ", " + CN[b] + "): " + why], idx);
          continue;
        }
        (seenE[j] = seenE[j] || []).push(pe);
      }
      for (const j in seenE)
        if (seenE[j].length > 1) {
          const segs = [
              "Edge " +
                EC[j]
                  .map(function (c) {
                    return CN[c];
                  })
                  .join("-") +
                " appears " +
                seenE[j].length +
                " times: ",
            ],
            cells = [];
          seenE[j].forEach(function (p, i) {
            if (i) segs.push(i === seenE[j].length - 1 ? " and " : ", ");
            segs.push(p);
            p.c.forEach(function (x) {
              cells.push(x);
            });
          });
          segs.push(".");
          add(segs, cells);
        }
    }
    if (N === 4) {
      const T = g4(),
        byPair = {};
      T.ws.forEach(function (sl, k) {
        const a = s[sl[0]],
          b = s[sl[1]],
          pw = {
            l: FACES[T.g.fof[sl[0]]] + FACES[T.g.fof[sl[1]]] + (T.dedges[T.dOf[k]].indexOf(k) + 1),
            c: [sl[0], sl[1]],
          };
        if (a === b || Math.abs(a - b) === 3) {
          add(
            [
              "Edge piece ",
              pw,
              " (" +
                CN[a] +
                ", " +
                CN[b] +
                "): " +
                (a === b
                  ? "both stickers have the same color."
                  : CN[a] + " and " + CN[b] + " are opposite colors and never share an edge."),
            ],
            pw.c,
          );
          return;
        }
        const key = Math.min(a, b) + "-" + Math.max(a, b),
          h = (T.wbit[k] + (a < b ? 0 : 1)) % 2;
        (byPair[key] = byPair[key] || []).push({ p: pw, h: h });
      });
      for (const key in byPair) {
        const list = byPair[key],
          nm = key
            .split("-")
            .map(function (v) {
              return CN[+v];
            })
            .join("-"),
          cells = [];
        list.forEach(function (w) {
          w.p.c.forEach(function (x) {
            cells.push(x);
          });
        });
        const segs = [];
        list.forEach(function (w, i) {
          if (i) segs.push(i === list.length - 1 ? " and " : ", ");
          segs.push(w.p);
        });
        if (list.length !== 2)
          add(["Edge pieces " + nm + " appear " + list.length + " times: "].concat(segs, ["."]), cells);
        else if (list[0].h === list[1].h)
          add(
            [
              "The two " + nm + " edge pieces ",
              list[0].p,
              " and ",
              list[1].p,
              " are colored the same way round. One of them has its two colors swapped.",
            ],
            cells,
          );
      }
    }
    if (lines.length) return done();
    const cc = parseCorners(f),
      cornerChips = [];
    for (let i = 0; i < 8; i++) {
      if (i) cornerChips.push(" ");
      cornerChips.push({
        l: labOf(CF[i]),
        c: CF[i].map(function (x) {
          return cellOf(N, x);
        }),
      });
    }
    if (cc.tw)
      add(
        [
          "The corner twists do not add up: one corner is turned 120 degrees the wrong way. Check the corners: ",
        ].concat(cornerChips, ["."]),
      );
    if (N === 3) {
      const e = edgeSlots3(f);
      let so = 0;
      for (const o of e.eo) so += o;
      if (so % 2) {
        const chips = [];
        for (let i = 0; i < 12; i++) {
          if (i) chips.push(" ");
          chips.push({ l: labOf(EF[i]), c: EF[i].slice() });
        }
        add(
          ["The edge flips do not add up: one edge is flipped the wrong way. Check the edges: "].concat(
            chips,
            ["."],
          ),
        );
      }
      if (cc.cp && parity(cc.cp) !== parity(e.ep))
        add([
          "Two pieces are swapped: two edges or two corners are in each other's place. This cannot happen on a real cube, so one of them is painted wrong.",
        ]);
    }
    if (lines.length) return done(true);
    return null;
  }
  let BT = null;
  function stKey(c) {
    let s = "";
    for (let i = 0; i < 8; i++) s += c.cp[i] + "" + c.co[i];
    for (let i = 0; i < 12; i++) s += c.ep[i].toString(16) + c.eo[i];
    return s;
  }
  function invIds(p) {
    const r = [];
    for (let i = p.length - 1; i >= 0; i--) {
      const m = p[i];
      r.push(((m / 3) | 0) * 3 + (2 - (m % 3)));
    }
    return r;
  }
  function pruneMove(last, m) {
    if (last < 0) return false;
    const f = (m / 3) | 0,
      lf = (last / 3) | 0;
    return f === lf || (f % 3 === lf % 3 && f < lf);
  }
  function getBT() {
    if (BT) return BT;
    const mc = getMoveCubes(),
      map = new Map();
    let frontier = [{ c: idc(), p: [] }];
    map.set(stKey(idc()), []);
    for (let d = 1; d <= 4; d++) {
      const nf = [];
      for (const n of frontier) {
        const last = n.p.length ? n.p[n.p.length - 1] : -1;
        for (let m = 0; m < 18; m++) {
          if (pruneMove(last, m)) continue;
          const c2 = cmul(n.c, mc[m]),
            k = stKey(c2);
          if (map.has(k)) continue;
          const p = n.p.concat(m);
          map.set(k, p);
          nf.push({ c: c2, p: p });
        }
      }
      frontier = nf;
    }
    return (BT = map);
  }
  function biSolve(c) {
    const mc = getMoveCubes(),
      T = getBT();
    let best = null,
      frontier = [{ c: c, p: [] }];
    const seen = new Set([stKey(c)]);
    for (let d = 0; d <= 4; d++) {
      if (best && best.length <= d) break;
      for (const n of frontier) {
        const P = T.get(stKey(n.c));
        if (P !== undefined) {
          const tot = n.p.length + P.length;
          if (!best || tot < best.length) best = n.p.concat(invIds(P));
        }
      }
      if (d === 4) break;
      const nf = [];
      for (const n of frontier) {
        const last = n.p.length ? n.p[n.p.length - 1] : -1;
        for (let m = 0; m < 18; m++) {
          if (pruneMove(last, m)) continue;
          const c2 = cmul(n.c, mc[m]),
            k = stKey(c2);
          if (seen.has(k)) continue;
          seen.add(k);
          nf.push({ c: c2, p: n.p.concat(m) });
        }
      }
      frontier = nf;
    }
    return best;
  }
  function solveValid(N, state, quality) {
    const q = QUALITY[quality] || QUALITY.good;
    if (N === 3) {
      const c = toCubie(state);
      if (isSolvedCubie(c)) return { ok: true, moves: [] };
      const bs = biSolve(c);
      if (bs) return { ok: true, moves: bs.map(nameOfId) };
      return { ok: true, moves: solve3Cubie(c, q[0], q[1]).map(nameOfId) };
    }
    if (isSolvedState(2, state)) return { ok: true, moves: [] };
    return solve2(state);
  }
  let G4 = null,
    LIB4 = null,
    SCH4 = null;
  const OLL4 = "r U2 x r U2 r U2 r' U2 l U2 r' U2 r U2 r' U2 r'";
  const PLL4 = "b2 B2 U r' B r U' r' B' r B2 b2 l2 D2 D B u B' D' B u' B' D2 l2";
  function tok4(s) {
    return s.replace(/x/g, "r l'").split(/\s+/).filter(Boolean);
  }
  function simplify4(m) {
    const o = [];
    for (const t of m) {
      const l = o.length ? o[o.length - 1] : null;
      if (l && l[0] === t[0]) {
        const a = l.length === 1 ? 1 : l[1] === "2" ? 2 : 3,
          b = t.length === 1 ? 1 : t[1] === "2" ? 2 : 3,
          s = (a + b) % 4;
        o.pop();
        if (s) o.push(t[0] + (s === 1 ? "" : s === 2 ? "2" : "'"));
      } else o.push(t);
    }
    return o;
  }
  function g4() {
    if (G4) return G4;
    const g = geo(4),
      names = [];
    for (const L of "URFDLBurfdlb") for (const s of ["", "2", "'"]) names.push(L + s);
    const perms = {};
    for (const n of names) perms[n] = Int16Array.from(movePerm(4, n));
    const cen = [],
      isC = new Uint8Array(96),
      isK = new Uint8Array(96);
    for (let i = 0; i < 96; i++) {
      const p = i % 16,
        r = p >> 2,
        c = p & 3;
      if (r >= 1 && r <= 2 && c >= 1 && c <= 2) {
        isC[i] = 1;
        cen.push(i);
      } else if ((r === 0 || r === 3) && (c === 0 || c === 3)) isK[i] = 1;
    }
    const by = {};
    for (let i = 0; i < 96; i++)
      if (!isC[i] && !isK[i]) {
        const k = g.pos[i].join(",");
        (by[k] = by[k] || []).push(i);
      }
    const ws = Object.keys(by).map(function (k) {
      return by[k].sort(function (a, b) {
        return g.fof[a] - g.fof[b];
      });
    });
    const slotOf = new Int16Array(96).fill(-1);
    ws.forEach(function (s, k) {
      slotOf[s[0]] = k;
      slotOf[s[1]] = k;
    });
    const dmap = {},
      dedges = [];
    ws.forEach(function (s, k) {
      const key = g.fof[s[0]] * 6 + g.fof[s[1]];
      if (!(key in dmap)) {
        dmap[key] = dedges.length;
        dedges.push([]);
      }
      dedges[dmap[key]].push(k);
    });
    const dOf = new Int16Array(24);
    dedges.forEach(function (d, i) {
      d.forEach(function (k) {
        dOf[k] = i;
      });
    });
    const wbit = ws.map(function (s) {
      const p = g.pos[s[0]],
        na = FACE_NORMALS[g.fof[s[0]]],
        nb = FACE_NORMALS[g.fof[s[1]]];
      const ax = [0, 0, 0];
      let inner = 0;
      for (let k = 0; k < 3; k++)
        if (Math.abs(p[k]) === 1) {
          ax[k] = 1;
          inner = p[k];
        }
      const d =
        na[0] * (nb[1] * ax[2] - nb[2] * ax[1]) -
        na[1] * (nb[0] * ax[2] - nb[2] * ax[0]) +
        na[2] * (nb[0] * ax[1] - nb[1] * ax[0]);
      return d * inner > 0 ? 1 : 0;
    });
    return (G4 = {
      g: g,
      names: names,
      perms: perms,
      cen: cen,
      isC: isC,
      isK: isK,
      ws: ws,
      slotOf: slotOf,
      dedges: dedges,
      dOf: dOf,
      wbit: wbit,
    });
  }
  function schemes4() {
    if (SCH4) return SCH4;
    const gens = ["x", "y", "z"].map(function (t) {
      const info = moveInfo(4, t);
      return FACE_NORMALS.map(function (v) {
        return normalFace(rotClockwise(v, info.k, info.q));
      });
    });
    const id = [0, 1, 2, 3, 4, 5],
      seen = new Map();
    seen.set(id.join(), id);
    let fr = [id];
    while (fr.length) {
      const nx = [];
      for (const m of fr)
        for (const gn of gens) {
          const c = m.map(function (f) {
              return gn[f];
            }),
            k = c.join();
          if (!seen.has(k)) {
            seen.set(k, c);
            nx.push(c);
          }
        }
      fr = nx;
    }
    return (SCH4 = Array.from(seen.values()));
  }
  function seqPerm4(T, seq) {
    let pos = new Int16Array(96);
    for (let i = 0; i < 96; i++) pos[i] = i;
    for (const n of seq) {
      const p = T.perms[n];
      for (let i = 0; i < 96; i++) pos[i] = p[pos[i]];
    }
    return pos;
  }
  function invPerm4(P) {
    const r = new Int16Array(96);
    for (let i = 0; i < 96; i++) r[P[i]] = i;
    return r;
  }
  function lib4() {
    if (LIB4) return LIB4;
    const T = g4(),
      nm = T.names,
      A = nm.map(function (n) {
        const p = seqPerm4(T, [n]);
        return { n: n, p: p, i: invPerm4(p) };
      });
    const C = new Map(),
      W = new Map();
    for (const a of A)
      for (const b of nm) {
        if (b[0] === a.n[0]) continue;
        for (const c of nm) {
          if (c[0] === b[0]) continue;
          void c;
          break;
        }
        break;
      }
    const B = [];
    for (const a of nm)
      for (const b of nm) {
        if (b[0] === a[0]) continue;
        const seq = [a, b, invertMove(a)],
          p = seqPerm4(T, seq);
        B.push({ seq: seq, p: p, i: invPerm4(p) });
      }
    const P = new Int16Array(96);
    for (const x of A)
      for (const y of B) {
        let moved = 0,
          cm = 0;
        const xp = x.p,
          xi = x.i,
          yp = y.p,
          yi = y.i;
        for (let i = 0; i < 96; i++) {
          const v = yi[xi[yp[xp[i]]]];
          P[i] = v;
          if (v !== i) {
            moved++;
            if (T.isC[i]) cm++;
          }
        }
        if (!moved) continue;
        const alg = [x.n].concat(y.seq, [invertMove(x.n)], y.seq.slice().reverse().map(invertMove));
        if (cm === 3) {
          const from = [],
            to = [];
          let ok = true;
          for (const c of T.cen)
            if (P[c] !== c) {
              if (!T.isC[P[c]]) {
                ok = false;
                break;
              }
              from.push(c);
              to.push(P[c]);
            }
          if (ok && from.length === 3) {
            const k = from.join() + "|" + to.join(),
              o = C.get(k);
            if (!o || o.alg.length > alg.length) C.set(k, { alg: alg, from: from, to: to });
          }
        } else if (cm === 0) {
          let ok = true;
          const f = [],
            t = [];
          for (let s = 0; s < 24 && ok; s++) {
            const a = T.ws[s][0],
              b = T.ws[s][1],
              pa = P[a],
              pb = P[b];
            if (pa === a && pb === b) continue;
            const s2 = T.slotOf[pa];
            if (s2 < 0 || s2 === s || T.slotOf[pb] !== s2) {
              ok = false;
              break;
            }
            f.push(a, b);
            t.push(pa, pb);
          }
          if (ok && f.length === 6) {
            const k = f.join() + "|" + t.join(),
              o = W.get(k);
            if (!o || o.alg.length > alg.length) W.set(k, { alg: alg, from: f, to: t });
          }
        }
      }
    const norm = function (e) {
      const idx = e.from.map(function (_, i) {
        return i;
      });
      const step = e.from.length === 3 ? 1 : 2;
      const groups = [];
      for (let i = 0; i < e.from.length; i += step) groups.push(i);
      groups.sort(function (a, b) {
        return e.from[a] - e.from[b];
      });
      const f = [],
        t = [];
      for (const gi of groups)
        for (let j = 0; j < step; j++) {
          f.push(e.from[gi + j]);
          t.push(e.to[gi + j]);
        }
      void idx;
      return { alg: e.alg, from: f, to: t };
    };
    const close = function (M) {
      const out = new Map();
      for (const [k, v] of M) out.set(k, norm(v));
      let fr = Array.from(out.values());
      for (let depth = 0; depth < 4 && fr.length; depth++) {
        const nx = [];
        for (const e of fr)
          for (const n of nm) {
            const gp = T.perms[invertMove(n)],
              f = e.from.map(function (i) {
                return gp[i];
              }),
              t = e.to.map(function (i) {
                return gp[i];
              });
            const ne = norm({ alg: [n].concat(e.alg, [invertMove(n)]), from: f, to: t }),
              k = ne.from.join() + "|" + ne.to.join();
            if (!out.has(k)) {
              out.set(k, ne);
              nx.push(ne);
            }
          }
        fr = nx;
      }
      return Array.from(out.values());
    };
    const c = close(C),
      w = close(W);
    for (const e of w) {
      e.ded = [];
      for (const i of e.from) {
        const d = T.dOf[T.slotOf[i]];
        if (e.ded.indexOf(d) < 0) e.ded.push(d);
      }
    }
    return (LIB4 = { c: c, w: w });
  }
  function m34(x) {
    const k = (x / 9) | 0,
      p = x % 9,
      r = (p / 3) | 0,
      c = p % 3;
    const r4 = r === 1 ? 1 : r === 0 ? 0 : 3,
      c4 = c === 1 ? 1 : c === 0 ? 0 : 3;
    return k * 16 + r4 * 4 + c4;
  }
  function to3of4(st, lab) {
    const f = new Array(54);
    for (let x = 0; x < 54; x++) f[x] = lab[st[m34(x)]];
    return f;
  }
  function labOfCenters4(st) {
    const lab = [];
    for (let f = 0; f < 6; f++) lab[st[f * 16 + 5]] = f;
    return lab;
  }
  function edgesOf3(f) {
    const ep = [],
      eo = [];
    for (let i = 0; i < 12; i++) {
      let ok = false;
      for (let j = 0; j < 12; j++) {
        if (f[EF[i][0]] === EC[j][0] && f[EF[i][1]] === EC[j][1]) {
          ep[i] = j;
          eo[i] = 0;
          ok = true;
          break;
        }
        if (f[EF[i][0]] === EC[j][1] && f[EF[i][1]] === EC[j][0]) {
          ep[i] = j;
          eo[i] = 1;
          ok = true;
          break;
        }
      }
      if (!ok) return null;
    }
    return { ep: ep, eo: eo };
  }
  function reducedFlags4(st) {
    for (let f = 0; f < 6; f++) {
      const c = st[f * 16 + 5];
      for (const k of [6, 9, 10]) if (st[f * 16 + k] !== c) return null;
    }
    const lab = labOfCenters4(st);
    if (new Set(lab).size !== 6) return null;
    const f = to3of4(st, lab),
      cc = parseCorners(f);
    if (cc.err) return null;
    const e = edgesOf3(f);
    if (!e || new Set(e.ep).size !== 12) return null;
    let so = 0;
    for (const o of e.eo) so += o;
    return { f: f, flip: so % 2 === 1, perm: parity(cc.cp) !== parity(e.ep) };
  }
  function pairedAt(st, T, d) {
    const a = T.ws[T.dedges[d][0]],
      b = T.ws[T.dedges[d][1]];
    return st[a[0]] === st[b[0]] && st[a[1]] === st[b[1]];
  }
  function solve4(state, quality) {
    const T = g4(),
      L = lib4(),
      rots = schemes4(),
      moves = [];
    let best = null,
      bs = -1;
    for (const rho of rots) {
      const lab = [];
      for (let f = 0; f < 6; f++) lab[f] = rho[f];
      const f = to3of4(state, lab),
        cc = parseCorners(f);
      if (cc.err) continue;
      let s = 0;
      for (let f2 = 0; f2 < 6; f2++) for (const k of [5, 6, 9, 10]) if (lab[state[f2 * 16 + k]] === f2) s++;
      if (s > bs) {
        bs = s;
        best = rho;
      }
    }
    if (!best) return { ok: false, error: "The corners do not match any valid color scheme." };
    const want = new Array(96).fill(-1);
    for (let f = 0; f < 6; f++) {
      let col = 0;
      for (let c = 0; c < 6; c++) if (best[c] === f) col = c;
      for (const k of [5, 6, 9, 10]) want[f * 16 + k] = col;
    }
    let st = state.slice();
    const run = function (alg) {
      st = applyMoves(4, st, alg);
      for (const m of alg) moves.push(m);
    };
    for (let it = 0; it < 80; it++) {
      let done = true;
      for (const c of T.cen)
        if (st[c] !== want[c]) {
          done = false;
          break;
        }
      if (done) break;
      let bestE = null,
        bg = 0;
      for (const e of L.c) {
        let gn = 0;
        for (let k = 0; k < 3; k++) {
          const a = e.from[k],
            b = e.to[k];
          gn += (st[a] === want[b] ? 1 : 0) - (st[b] === want[b] ? 1 : 0);
        }
        if (gn > bg || (gn === bg && bestE && gn > 0 && e.alg.length < bestE.alg.length)) {
          bg = gn;
          bestE = e;
        }
      }
      if (!bestE) return { ok: false, error: "Centers could not be solved." };
      run(bestE.alg);
    }
    const oll = tok4(OLL4),
      pll = tok4(PLL4);
    let tog = 0;
    for (let it = 0; it < 120; it++) {
      let un = 0;
      for (let d = 0; d < 12; d++) if (!pairedAt(st, T, d)) un++;
      if (!un) break;
      let bestE = null,
        bg = 0;
      for (const e of L.w) {
        let before = 0,
          after = 0;
        for (const d of e.ded) {
          if (pairedAt(st, T, d)) before++;
          const a = T.ws[T.dedges[d][0]],
            b = T.ws[T.dedges[d][1]];
          const v = function (i) {
            const j = e.to.indexOf(i);
            return j < 0 ? st[i] : st[e.from[j]];
          };
          if (v(a[0]) === v(b[0]) && v(a[1]) === v(b[1])) after++;
        }
        const gn = after - before;
        if (gn > bg || (gn === bg && bestE && gn > 0 && e.alg.length < bestE.alg.length)) {
          bg = gn;
          bestE = e;
        }
      }
      if (bestE) {
        run(bestE.alg);
        continue;
      }
      if (tog >= 4) return { ok: false, error: "Edges could not be paired." };
      tog++;
      run(oll);
    }
    for (let it = 0; it < 6; it++) {
      const fl = reducedFlags4(st);
      if (!fl) return { ok: false, error: "The cube could not be reduced." };
      if (!fl.flip && !fl.perm) break;
      if (fl.flip) run(oll);
      else run(pll);
    }
    const fl = reducedFlags4(st);
    if (!fl || fl.flip || fl.perm) return { ok: false, error: "Parity could not be fixed." };
    const r = solveValid(3, fl.f, quality || "fast");
    if (!r.ok) return r;
    for (const m of r.moves) moves.push(m);
    st = applyMoves(4, st, r.moves);
    if (!isSolvedState(4, st)) return { ok: false, error: "The solution check failed." };
    return { ok: true, moves: simplify4(moves) };
  }

  function mism(N, f) {
    let n = 0;
    if (N === 3) {
      for (let k = 0; k < 54; k++) if (k % 9 !== 4 && f[k] !== ((k / 9) | 0)) n++;
      return n;
    }
    for (let i = 0; i < 8; i++) for (let k = 0; k < 3; k++) if (f[CF[i][k]] !== ((CF[i][k] / 9) | 0)) n++;
    return n;
  }
  function defectsOf(N, f) {
    const cc = parseCorners(f),
      tw = cc.tw || 0;
    let fl = 0,
      par = 0;
    if (N === 3) {
      const e = edgeSlots3(f);
      let so = 0;
      for (const o of e.eo) so += o;
      fl = so % 2;
      if (cc.cp) par = parity(cc.cp) !== parity(e.ep) ? 1 : 0;
    }
    return { tw: tw, fl: fl, par: par };
  }
  function candTw(f, tw) {
    const ccw = tw === 1,
      out = [];
    for (let i = 0; i < 8; i++) {
      const idx = CF[i],
        g = f.slice();
      for (let k = 0; k < 3; k++) g[idx[k]] = f[idx[ccw ? (k + 1) % 3 : (k + 2) % 3]];
      out.push(g);
    }
    return out;
  }
  function candFl(f) {
    const out = [];
    for (let i = 0; i < 12; i++) {
      const g = f.slice(),
        a = EF[i][0],
        b = EF[i][1];
      g[a] = f[b];
      g[b] = f[a];
      out.push(g);
    }
    return out;
  }
  function candPar(f) {
    const out = [];
    for (let i = 0; i < 8; i++)
      for (let j = i + 1; j < 8; j++) {
        const g = f.slice();
        for (let k = 0; k < 3; k++) {
          g[CF[i][k]] = f[CF[j][k]];
          g[CF[j][k]] = f[CF[i][k]];
        }
        out.push(g);
      }
    for (let i = 0; i < 12; i++)
      for (let j = i + 1; j < 12; j++) {
        const g = f.slice();
        for (let k = 0; k < 2; k++) {
          g[EF[i][k]] = f[EF[j][k]];
          g[EF[j][k]] = f[EF[i][k]];
        }
        out.push(g);
      }
    return out;
  }
  function downFrom(N, g, s) {
    if (N === 3) return g;
    const o = s.slice();
    for (let i = 0; i < 8; i++)
      for (let k = 0; k < 3; k++) {
        const x = CF[i][k];
        o[cellOf(N, x)] = g[x];
      }
    return o;
  }
  function quickSolve(N, st, m) {
    if (N === 3) {
      const c = toCubie(st);
      if (c.err) return null;
      if (isSolvedCubie(c)) return [];
      if (m <= 16) {
        const bs = biSolve(c);
        if (bs) return bs.map(nameOfId);
      }
      try {
        return solve3Cubie(c, 20, 23).map(nameOfId);
      } catch (e) {
        return null;
      }
    }
    const r = N === 4 ? solve4(st, "fast") : solve2(st);
    return r.ok ? r.moves : null;
  }
  function describeLeft(N, fin) {
    const f = lift3(N, fin),
      out = [],
      tc = [];
    for (let k = 0; k < 6; k++) {
      if (N !== 2) {
        tc[k] = f[k * 9 + 4];
        continue;
      }
      const cn = [0, 0, 0, 0, 0, 0];
      for (let i = 0; i < 8; i++)
        for (let q = 0; q < 3; q++) if (((CF[i][q] / 9) | 0) === k) cn[f[CF[i][q]]]++;
      let b = 0;
      for (let c = 1; c < 6; c++) if (cn[c] > cn[b]) b = c;
      tc[k] = b;
    }
    const tg = function (idx) {
      return idx.map(function (x) {
        return tc[(x / 9) | 0];
      });
    };
    const cols = function (idx) {
      return idx.map(function (x) {
        return f[x];
      });
    };
    const key = function (a) {
      return a.slice().sort().join();
    };
    const pc = function (idx) {
      return {
        l: labOf(idx),
        c: idx.map(function (x) {
          return cellOf(N, x);
        }),
      };
    };
    const dc = [];
    for (let i = 0; i < 8; i++) {
      const idx = CF[i],
        c = cols(idx),
        t = tg(idx);
      if (c[0] === t[0] && c[1] === t[1] && c[2] === t[2]) continue;
      let rot = 0;
      for (let r = 1; r < 3; r++)
        if (
          c.every(function (v, k) {
            return v === t[(k + r) % 3];
          })
        )
          rot = r;
      if (rot)
        out.push([
          "Corner ",
          pc(idx),
          " is twisted: turn it 120 degrees " +
            (rot === 1 ? "clockwise" : "counterclockwise") +
            " to put it in place.",
        ]);
      else dc.push(i);
    }
    if (
      dc.length === 2 &&
      key(cols(CF[dc[0]])) === key(tg(CF[dc[1]])) &&
      key(cols(CF[dc[1]])) === key(tg(CF[dc[0]]))
    )
      out.push(["Corners ", pc(CF[dc[0]]), " and ", pc(CF[dc[1]]), " are swapped: swap them back."]);
    else
      dc.forEach(function (i) {
        out.push(["Corner ", pc(CF[i]), " is in the wrong place."]);
      });
    if (N === 3) {
      const de = [];
      for (let i = 0; i < 12; i++) {
        const idx = EF[i],
          c = cols(idx),
          t = tg(idx);
        if (c[0] === t[0] && c[1] === t[1]) continue;
        if (c[0] === t[1] && c[1] === t[0])
          out.push(["Edge ", pc(idx), " is flipped: flip it over to put it in place."]);
        else de.push(i);
      }
      if (
        de.length === 2 &&
        key(cols(EF[de[0]])) === key(tg(EF[de[1]])) &&
        key(cols(EF[de[1]])) === key(tg(EF[de[0]]))
      )
        out.push(["Edges ", pc(EF[de[0]]), " and ", pc(EF[de[1]]), " are swapped: swap them back."]);
      else
        de.forEach(function (i) {
          out.push(["Edge ", pc(EF[i]), " is in the wrong place."]);
        });
    }
    return out;
  }
  function forgive(N, s, quality) {
    const f = lift3(N, s),
      df = defectsOf(N, f),
      stages = [];
    if (df.tw)
      stages.push(function (g) {
        return candTw(g, df.tw);
      });
    if (N === 3 && df.fl) stages.push(candFl);
    if (N === 3 && df.par) stages.push(candPar);
    if (!stages.length) return null;
    let cur = f;
    for (let k = 0; k < stages.length - 1; k++) {
      const list = stages[k](cur);
      let b = list[0],
        bm = mism(N, b);
      for (let i = 1; i < list.length; i++) {
        const m = mism(N, list[i]);
        if (m < bm) {
          bm = m;
          b = list[i];
        }
      }
      cur = b;
    }
    const list = stages[stages.length - 1](cur).map(function (g) {
      return { g: g, m: mism(N, g) };
    });
    list.sort(function (a, b) {
      return a.m - b.m;
    });
    const t0 = Date.now();
    let best = null,
      bestG = null;
    for (const it of list) {
      if (best && Date.now() - t0 > 3000) break;
      const mv = quickSolve(N, downFrom(N, it.g, s), it.m);
      if (mv && (!best || mv.length < best.length)) {
        best = mv;
        bestG = it.g;
      }
      if (best && (best.length <= 8 || N === 4)) break;
    }
    if (!best) return null;
    let moves = best;
    if (N !== 4) {
      try {
        const r = solveValid(N, downFrom(N, bestG, s), quality);
        if (r.ok && r.moves.length <= moves.length) moves = r.moves;
      } catch (e) {}
    }
    return { ok: true, moves: moves, leftover: describeLeft(N, applyMoves(N, s, moves)) };
  }
  function apiSolve(N, state, quality) {
    const d = diagnose(N, state);
    if (d) {
      if (d.soft) {
        const r = forgive(N, state, quality);
        if (r) return r;
      }
      return { ok: false, error: d.msg, bad: d.bad, items: d.items };
    }
    const r = N === 4 ? solve4(state, "fast") : solveValid(N, state, quality);
    if (!r.ok) return r;
    if (!isSolvedState(N, applyMoves(N, state, r.moves)))
      return { ok: false, error: "The solution did not pass the final check. Try the solve again." };
    return r;
  }
  function scramble4(len) {
    const out = [];
    let pf = -1,
      pa = -1,
      pa2 = -1;
    while (out.length < len) {
      const f = (Math.random() * 6) | 0,
        ax = f % 3;
      if (f === pf) continue;
      if (ax === pa && ax === pa2) continue;
      const wide = Math.random() < 0.4;
      out.push((wide ? FACES[f].toLowerCase() : FACES[f]) + SUF[(Math.random() * 3) | 0]);
      pf = f;
      pa2 = pa;
      pa = ax;
    }
    return out;
  }
  function apiScramble(N, len) {
    len = Math.max(4, Math.min(80, len | 0));
    if (N === 4) return { alg: scramble4(len) };
    const faces = N === 2 ? [0, 1, 2] : [0, 1, 2, 3, 4, 5],
      solved = solvedState(N);
    let best = null,
      bestScore = 1e9;
    for (let attempt = 0; attempt < 300; attempt++) {
      const ids = [],
        out = [];
      while (ids.length < len) {
        const cand = [];
        for (const f of faces) {
          const n = ids.length;
          if (n > 0 && f % 3 === ids[n - 1] % 3) continue;
          if (N === 3 && n > 1 && f === ids[n - 2]) continue;
          cand.push(f);
        }
        const f = cand[(Math.random() * cand.length) | 0];
        ids.push(f);
        out.push(FACES[f] + SUF[(Math.random() * 3) | 0]);
      }
      const st = applyMoves(N, solved, out);
      let score;
      if (N === 2) {
        const d = solve2(st).moves.length;
        score = Math.max(0, Math.min(len - 1, 9) - d);
      } else {
        let same = 0;
        for (let i = 0; i < 54; i++) if (i % 9 !== 4 && st[i] === ((i / 9) | 0)) same++;
        score = Math.max(0, same - (len >= 15 ? 18 : 28));
      }
      if (score < bestScore) {
        bestScore = score;
        best = out;
      }
      if (score === 0) break;
    }
    return { alg: best };
  }
  function apiWarmup() {
    initTables3();
    init2();
    rotations2();
    getBT();
    return true;
  }
  const OPPF = { U: "D", D: "U", L: "R", R: "L", F: "B", B: "F" };
  function explainRun(N, start, alg, obs) {
    const n = alg.length;
    if (n > 60 || n < 1) return null;
    const eq = function (a, b) {
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
      return true;
    };
    if (eq(obs, start) || isSolvedState(N, obs) || eq(obs, applyMoves(N, start, alg))) return null;
    const faceOf = function (m) {
      return m[0].toUpperCase();
    };
    const sufOf = function (m) {
      return m.slice(1);
    };
    const build = function (m, f, s) {
      return (m[0] !== m[0].toUpperCase() ? f.toLowerCase() : f) + s;
    };
    function alts(m) {
      const f = faceOf(m),
        s = sufOf(m),
        o = [];
      if (s === "") o.push({ m: build(m, f, "'"), t: "flip" }, { m: build(m, f, "2"), t: "amount" });
      else if (s === "'") o.push({ m: build(m, f, ""), t: "flip" }, { m: build(m, f, "2"), t: "amount" });
      else o.push({ m: build(m, f, ""), t: "amount" }, { m: build(m, f, "'"), t: "amount" });
      o.push({ m: build(m, OPPF[f], s), t: "face" });
      o.push({ m: "", t: "skip" });
      return o;
    }
    function baseMove(i, sys) {
      const m = alg[i],
        s = sufOf(m);
      if (s !== "2" && sys.indexOf(faceOf(m)) >= 0) return build(m, faceOf(m), s === "" ? "'" : "");
      return m;
    }
    function dfs(i, s, devs, sys, list) {
      if (i === n) return eq(s, obs) ? list : null;
      const bm = baseMove(i, sys);
      const r = dfs(i + 1, applyPerm(s, movePerm(N, bm)), devs, sys, list);
      if (r) return r;
      if (devs > 0) {
        const a = alts(bm);
        for (let j = 0; j < a.length; j++) {
          if (a[j].m === alg[i] && bm !== alg[i]) {
            continue;
          }
          const ns = a[j].m ? applyPerm(s, movePerm(N, a[j].m)) : s;
          const r2 = dfs(
            i + 1,
            ns,
            devs - 1,
            sys,
            list.concat([{ i: i, from: alg[i], to: a[j].m, t: a[j].t }]),
          );
          if (r2) return r2;
        }
      }
      return null;
    }
    const faces = ["U", "R", "F", "D", "L", "B"];
    const subsets = [];
    for (let mask = 1; mask < 64; mask++) {
      const f = [];
      for (let b = 0; b < 6; b++) if ((mask >> b) & 1) f.push(faces[b]);
      subsets.push(f);
    }
    subsets.sort(function (a, b) {
      return a.length - b.length;
    });
    for (let q = 0; q < subsets.length; q++) {
      const r = dfs(0, start, 0, subsets[q], []);
      if (r) return { sys: subsets[q], devs: r };
    }
    const maxDev = N === 4 ? 2 : n <= 30 ? 3 : 2;
    for (let k = 1; k <= maxDev; k++) {
      let r = dfs(0, start, k, [], []);
      if (r) return { sys: [], devs: r };
      if (k < 3) {
        for (let b = 0; b < 6; b++) {
          r = dfs(0, start, k, [faces[b]], []);
          if (r) return { sys: [faces[b]], devs: r };
        }
      }
    }
    return null;
  }
  const API = {
    FACES: FACES,
    geo: geo,
    moveInfo: moveInfo,
    movePerm: movePerm,
    applyPerm: applyPerm,
    applyMoves: applyMoves,
    parseAlg: parseAlg,
    invertMove: invertMove,
    invertAlg: invertAlg,
    solvedState: solvedState,
    isSolvedState: isSolvedState,
    normalFace: normalFace,
    rotClockwise: rotClockwise,
    diagnose: diagnose,
    solve: apiSolve,
    explain: explainRun,
    scramble: apiScramble,
    warmup: apiWarmup,
    _t: { toCubie: toCubie, cmul: cmul, init2: init2, rotations2: rotations2, nameOfId: nameOfId, idc: idc },
  };
  return API;
}

function createPuzzleEngine() {
  const cache = {};
  const tableCache = {};

  function sub(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }
  function add(a, b) {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  }
  function mul(a, k) {
    return [a[0] * k, a[1] * k, a[2] * k];
  }
  function dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }
  function cross(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }
  function norm(a) {
    return Math.sqrt(dot(a, a));
  }
  function unit(a) {
    return mul(a, 1 / norm(a));
  }

  function centroid(poly) {
    const s = [0, 0, 0];
    poly.forEach(function (p) {
      s[0] += p[0];
      s[1] += p[1];
      s[2] += p[2];
    });
    return mul(s, 1 / poly.length);
  }

  function shrink(poly, k) {
    const c = centroid(poly);
    return poly.map(function (p) {
      return add(c, mul(sub(p, c), k));
    });
  }

  function rotate(v, axis, angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const d = dot(axis, v);
    const x = cross(axis, v);
    return [
      v[0] * c + x[0] * s + axis[0] * d * (1 - c),
      v[1] * c + x[1] * s + axis[1] * d * (1 - c),
      v[2] * c + x[2] * s + axis[2] * d * (1 - c),
    ];
  }

  function closeTo(a, b) {
    return Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6 && Math.abs(a[2] - b[2]) < 1e-6;
  }

  function buildSkewb() {
    const faceDefs = [
      { name: "U", n: [0, 1, 0], a: [1, 0, 0], b: [0, 0, -1], gx: 1, gy: 0 },
      { name: "R", n: [1, 0, 0], a: [0, 0, -1], b: [0, 1, 0], gx: 2, gy: 1 },
      { name: "F", n: [0, 0, 1], a: [1, 0, 0], b: [0, 1, 0], gx: 1, gy: 1 },
      { name: "D", n: [0, -1, 0], a: [1, 0, 0], b: [0, 0, 1], gx: 1, gy: 2 },
      { name: "L", n: [-1, 0, 0], a: [0, 0, 1], b: [0, 1, 0], gx: 0, gy: 1 },
      { name: "B", n: [0, 0, -1], a: [-1, 0, 0], b: [0, 1, 0], gx: 3, gy: 1 },
    ];
    const scale = 0.55;
    const cell = 100;
    const half = 44;
    const stickers = [];
    const faces = [];
    const netStickers = [];
    const labels = [];
    const cornerSlots = [
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
    ];

    faceDefs.forEach(function (f, fi) {
      faces.push({ name: f.name, color: fi, normal: f.n });
      const cx = f.gx * cell + cell / 2 + 4;
      const cy = f.gy * cell + cell / 2 + 4;
      function p3(ta, tb) {
        return add(f.n, add(mul(f.a, ta), mul(f.b, tb)));
      }
      function p2(ta, tb) {
        return [cx + ta * half, cy - tb * half];
      }
      function shrink2(poly, k) {
        let sx = 0;
        let sy = 0;
        poly.forEach(function (p) {
          sx += p[0];
          sy += p[1];
        });
        sx /= poly.length;
        sy /= poly.length;
        return poly.map(function (p) {
          return [sx + (p[0] - sx) * k, sy + (p[1] - sy) * k];
        });
      }
      const centrePoly = [p3(1, 0), p3(0, 1), p3(-1, 0), p3(0, -1)];
      const centreNet = [p2(1, 0), p2(0, 1), p2(-1, 0), p2(0, -1)];
      stickers.push({
        face: fi,
        full: centrePoly.map(function (p) {
          return mul(p, scale);
        }),
        normal: f.n,
        piece: "centre " + f.name,
      });
      netStickers.push(shrink2(centreNet, 0.94));
      cornerSlots.forEach(function (s) {
        const poly = [p3(s[0], s[1]), p3(s[0], 0), p3(0, s[1])];
        const cornerVec = add(f.n, add(mul(f.a, s[0]), mul(f.b, s[1])));
        stickers.push({
          face: fi,
          full: poly.map(function (p) {
            return mul(p, scale);
          }),
          normal: f.n,
          corner: cornerVec,
          piece: "corner",
        });
        const net =
          s[0] === s[1]
            ? [p2(s[0], s[1]), p2(s[0], 0), p2(0, s[1])]
            : [p2(s[0], s[1]), p2(0, s[1]), p2(s[0], 0)];
        netStickers.push(shrink2(net, 0.94));
      });
      labels.push({ text: f.name, x: cx, y: cy + 4 });
    });

    const cornerName = function (v) {
      return (v[1] > 0 ? "U" : "D") + (v[2] > 0 ? "F" : "B") + (v[0] > 0 ? "R" : "L");
    };
    stickers.forEach(function (s) {
      s.centre = centroid(s.full);
      s.poly = shrink(s.full, 0.92);
      if (s.corner) s.piece = "corner " + cornerName(s.corner);
    });

    const moveDefs = [
      { name: "U", corner: [-1, 1, -1] },
      { name: "R", corner: [1, -1, -1] },
      { name: "L", corner: [-1, -1, 1] },
      { name: "B", corner: [-1, -1, -1] },
    ];
    const moves = moveDefs.map(function (m) {
      const axis = unit(mul(m.corner, -1));
      const members = [];
      stickers.forEach(function (s, i) {
        const d = dot(s.centre, m.corner);
        if (d > 1e-9) members.push(i);
      });
      return {
        name: m.name,
        axis: axis,
        angle: (2 * Math.PI) / 3,
        members: members,
        tip: false,
        vertex: unit(m.corner),
      };
    });

    const groups = { corners: [], centres: [] };
    const byCorner = {};
    stickers.forEach(function (s, i) {
      if (s.corner) {
        const k = cornerName(s.corner);
        (byCorner[k] = byCorner[k] || []).push(i);
      } else {
        groups.centres.push([i]);
      }
    });
    Object.keys(byCorner).forEach(function (k) {
      const idx = byCorner[k];
      const v = [0, 0, 0];
      const cv = stickers[idx[0]].corner;
      const out = [cv[0] > 0 ? 1 : -1, cv[1] > 0 ? 1 : -1, cv[2] > 0 ? 1 : -1];
      v[0] = out[0];
      v[1] = out[1];
      v[2] = out[2];
      idx.sort(function (p, q) {
        function ang(i) {
          const n = stickers[i].normal;
          const ref = unit(sub(n, mul(unit(v), dot(n, unit(v)))));
          const base = unit(sub([1, 0, 0], mul(unit(v), dot([1, 0, 0], unit(v)))));
          const x = dot(ref, base);
          const y = dot(cross(base, ref), unit(v));
          return Math.atan2(y, x);
        }
        return ang(p) - ang(q);
      });
      groups.corners.push(idx);
    });

    return {
      kind: "skewb",
      colorCount: 6,
      stickers: stickers,
      faces: faces,
      moves: moves,
      groups: groups,
      net: { width: cell * 4 + 8, height: cell * 3 + 8, labels: labels, stickers: netStickers },
    };
  }

  function buildPyra() {
    const r = Math.sqrt(8) / 3;
    const V = {
      U: [0, 1, 0],
      L: [-r * Math.cos(Math.PI / 6), -1 / 3, r * Math.sin(Math.PI / 6)],
      R: [r * Math.cos(Math.PI / 6), -1 / 3, r * Math.sin(Math.PI / 6)],
      B: [0, -1 / 3, -r],
    };
    const faceDefs = [
      { name: "F", verts: ["U", "L", "R"] },
      { name: "Lf", verts: ["U", "L", "B"] },
      { name: "Rt", verts: ["U", "R", "B"] },
      { name: "D", verts: ["L", "R", "B"] },
    ];
    const opposite = { F: "B", Lf: "R", Rt: "L", D: "U" };
    const net2 = {};
    const side = 150;
    const h = (side * Math.sqrt(3)) / 2;
    const ox = 160;
    const oy = 20;
    const U2 = [ox + side, oy];
    const L2 = [ox + side - side / 2, oy + h];
    const R2 = [ox + side + side / 2, oy + h];
    function reflect(p, a, b) {
      const ab = [b[0] - a[0], b[1] - a[1]];
      const len2 = ab[0] * ab[0] + ab[1] * ab[1];
      const t = ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1]) / len2;
      const f = [a[0] + t * ab[0], a[1] + t * ab[1]];
      return [2 * f[0] - p[0], 2 * f[1] - p[1]];
    }
    net2.F = { U: U2, L: L2, R: R2 };
    net2.Lf = { U: U2, L: L2, B: reflect(R2, U2, L2) };
    net2.Rt = { U: U2, R: R2, B: reflect(L2, U2, R2) };
    net2.D = { L: L2, R: R2, B: reflect(U2, L2, R2) };

    const stickers = [];
    const faces = [];
    const netStickers = [];
    const labels = [];
    const scale = 1;

    function bary(tri, i, j, k) {
      return add(add(mul(tri[0], i / 3), mul(tri[1], j / 3)), mul(tri[2], k / 3));
    }
    function bary2(tri, i, j, k) {
      return [
        (tri[0][0] * i) / 3 + (tri[1][0] * j) / 3 + (tri[2][0] * k) / 3,
        (tri[0][1] * i) / 3 + (tri[1][1] * j) / 3 + (tri[2][1] * k) / 3,
      ];
    }
    function shrink2(poly, k) {
      let sx = 0;
      let sy = 0;
      poly.forEach(function (p) {
        sx += p[0];
        sy += p[1];
      });
      sx /= poly.length;
      sy /= poly.length;
      return poly.map(function (p) {
        return [sx + (p[0] - sx) * k, sy + (p[1] - sy) * k];
      });
    }

    faceDefs.forEach(function (f, fi) {
      const tri = f.verts.map(function (v) {
        return V[v];
      });
      const tri2 = f.verts.map(function (v) {
        return net2[f.name][v];
      });
      const nrm = unit(mul(V[opposite[f.name]], -1));
      faces.push({ name: f.name, color: fi, normal: nrm });
      const cells = [];
      for (let i = 0; i <= 2; i++) {
        for (let j = 0; j <= 2 - i; j++) {
          const k = 2 - i - j;
          cells.push([
            [i + 1, j, k],
            [i, j + 1, k],
            [i, j, k + 1],
          ]);
        }
      }
      for (let i = 0; i <= 1; i++) {
        for (let j = 0; j <= 1 - i; j++) {
          const k = 1 - i - j;
          cells.push([
            [i, j + 1, k + 1],
            [i + 1, j, k + 1],
            [i + 1, j + 1, k],
          ]);
        }
      }
      cells.forEach(function (c) {
        const full = c.map(function (b) {
          return bary(tri, b[0], b[1], b[2]);
        });
        const netPoly = c.map(function (b) {
          return bary2(tri2, b[0], b[1], b[2]);
        });
        stickers.push({ face: fi, full: full, normal: nrm, piece: "" });
        netStickers.push(shrink2(netPoly, 0.92));
      });
      const cn = [(tri2[0][0] + tri2[1][0] + tri2[2][0]) / 3, (tri2[0][1] + tri2[1][1] + tri2[2][1]) / 3];
      labels.push({ text: f.name, x: cn[0], y: cn[1] + 5 });
    });
    stickers.forEach(function (s) {
      s.centre = centroid(s.full);
      s.poly = shrink(s.full, 0.9);
    });

    const names = ["U", "L", "R", "B"];
    const moves = [];
    const tips = [];
    const axes = {};
    names.forEach(function (n) {
      const vhat = unit(V[n]);
      axes[n] = vhat;
      const layerM = [];
      const tipM = [];
      stickers.forEach(function (s, i) {
        const t = (dot(s.centre, vhat) + 1 / 3) / (4 / 3);
        if (t > 2 / 3 + 1e-9) tipM.push(i);
        if (t > 1 / 3 + 1e-9) layerM.push(i);
      });
      moves.push({
        name: n,
        axis: mul(vhat, -1),
        angle: (2 * Math.PI) / 3,
        members: layerM,
        tip: false,
        vertex: vhat,
      });
      tips.push({
        name: n.toLowerCase(),
        axis: mul(vhat, -1),
        angle: (2 * Math.PI) / 3,
        members: tipM,
        tip: true,
        vertex: vhat,
      });
    });
    tips.forEach(function (t) {
      moves.push(t);
    });

    const groups = { tips: [], axes: [], edges: [] };
    names.forEach(function (n) {
      const tipM = tips
        .filter(function (t) {
          return t.name === n.toLowerCase();
        })[0]
        .members.slice();
      const layerM = moves.filter(function (m) {
        return m.name === n;
      })[0].members;
      const axisM = layerM.filter(function (i) {
        return tipM.indexOf(i) < 0 && isDown(i);
      });
      function isDown(i) {
        return i % 9 >= 6;
      }
      function ordered(arr) {
        const v = axes[n];
        const ref = unit(sub([1, 0, 0], mul(v, dot([1, 0, 0], v))));
        return arr.slice().sort(function (p, q) {
          function ang(i) {
            const c = sub(stickers[i].centre, mul(v, dot(stickers[i].centre, v)));
            return Math.atan2(dot(cross(ref, c), v), dot(ref, c));
          }
          return ang(p) - ang(q);
        });
      }
      groups.tips.push(ordered(tipM));
      groups.axes.push(ordered(axisM));
    });
    const edgePairs = [
      ["U", "L"],
      ["U", "R"],
      ["U", "B"],
      ["L", "R"],
      ["L", "B"],
      ["R", "B"],
    ];
    edgePairs.forEach(function (e) {
      const mid = mul(add(V[e[0]], V[e[1]]), 0.5);
      const cand = [];
      stickers.forEach(function (s, i) {
        if (norm(sub(s.centre, mid)) < 0.35) cand.push(i);
      });
      const inTipOrAxis = {};
      groups.tips.concat(groups.axes).forEach(function (g) {
        g.forEach(function (i) {
          inTipOrAxis[i] = true;
        });
      });
      groups.edges.push(
        cand.filter(function (i) {
          return !inTipOrAxis[i];
        }),
      );
    });

    stickers.forEach(function (s, i) {
      groups.tips.forEach(function (g, gi) {
        if (g.indexOf(i) >= 0) s.piece = "tip " + names[gi];
      });
      groups.axes.forEach(function (g, gi) {
        if (g.indexOf(i) >= 0) s.piece = "axis " + names[gi];
      });
      groups.edges.forEach(function (g, gi) {
        if (g.indexOf(i) >= 0) s.piece = "edge " + edgePairs[gi].join("");
      });
    });

    return {
      kind: "pyra",
      colorCount: 4,
      stickers: stickers,
      faces: faces,
      moves: moves,
      groups: groups,
      net: { width: 2 * side + 2 * ox - side, height: oy * 2 + h * 2, labels: labels, stickers: netStickers },
    };
  }

  function finish(def) {
    const stickers = def.stickers;
    const perms = {};
    def.moves.forEach(function (m) {
      const perm = [];
      for (let i = 0; i < stickers.length; i++) perm.push(i);
      m.members.forEach(function (i) {
        const c = rotate(stickers[i].centre, m.axis, m.angle);
        const n = rotate(stickers[i].normal, m.axis, m.angle);
        let found = -1;
        for (let j = 0; j < stickers.length; j++) {
          if (
            closeTo(stickers[j].centre, c) &&
            closeTo(stickers[j].normal, n) &&
            stickers[j].full.length === stickers[i].full.length
          ) {
            found = j;
            break;
          }
        }
        perm[i] = found;
      });
      perms[m.name] = perm;
      const inv = [];
      for (let i = 0; i < perm.length; i++) inv[perm[i]] = i;
      perms[m.name + "'"] = inv;
    });
    def.perms = perms;
    def.home = stickers.map(function (s) {
      return s.face;
    });
    def.stickerCount = stickers.length;
    return def;
  }

  function get(kind) {
    if (!cache[kind]) cache[kind] = finish(kind === "skewb" ? buildSkewb() : buildPyra());
    return cache[kind];
  }

  function info(kind) {
    const d = get(kind);
    return {
      kind: d.kind,
      colorCount: d.colorCount,
      stickerCount: d.stickerCount,
      faces: d.faces,
      stickers: d.stickers.map(function (s) {
        return {
          face: s.face,
          poly: s.poly,
          full: s.full,
          centre: s.centre,
          normal: s.normal,
          piece: s.piece,
        };
      }),
      home: d.home,
      moves: d.moves.map(function (m) {
        return {
          name: m.name,
          axis: m.axis,
          angle: m.angle,
          members: m.members,
          tip: m.tip,
          vertex: m.vertex,
        };
      }),
      net: d.net,
    };
  }

  function invert(name) {
    return name.charAt(name.length - 1) === "'" ? name.slice(0, -1) : name + "'";
  }

  function apply(kind, state, moves) {
    const d = get(kind);
    let s = state.slice();
    moves.forEach(function (m) {
      const p = d.perms[m];
      const o = s.slice();
      for (let i = 0; i < p.length; i++) o[p[i]] = s[i];
      s = o;
    });
    return s;
  }

  function solved(kind) {
    return get(kind).home.slice();
  }

  function layerNames(kind) {
    const d = get(kind);
    const out = [];
    d.moves.forEach(function (m) {
      if (!m.tip) {
        out.push(m.name);
        out.push(m.name + "'");
      }
    });
    return out;
  }

  function tipMask(kind) {
    const d = get(kind);
    const mask = {};
    if (kind === "pyra")
      d.groups.tips.forEach(function (g) {
        g.forEach(function (i) {
          mask[i] = true;
        });
      });
    return mask;
  }

  function keyOf(state, mask) {
    let s = "";
    for (let i = 0; i < state.length; i++) s += mask[i] ? "0" : state[i];
    return s;
  }

  function table(kind) {
    if (tableCache[kind]) return tableCache[kind];
    const d = get(kind);
    const mask = tipMask(kind);
    const names = layerNames(kind);
    const map = {};
    let frontier = [{ s: d.home.slice(), path: [], last: "" }];
    map[keyOf(d.home, mask)] = [];
    for (let depth = 1; depth <= 6; depth++) {
      const next = [];
      frontier.forEach(function (node) {
        names.forEach(function (m) {
          if (node.last && m.charAt(0) === node.last) return;
          const s = apply(kind, node.s, [m]);
          const k = keyOf(s, mask);
          if (map[k] === undefined) {
            const path = node.path.concat([m]);
            map[k] = path;
            next.push({ s: s, path: path, last: m.charAt(0) });
          }
        });
      });
      frontier = next;
    }
    tableCache[kind] = { map: map, mask: mask, names: names };
    return tableCache[kind];
  }

  function warmup(kind) {
    table(kind);
    return true;
  }

  function pieceGroups(kind) {
    const g = get(kind).groups;
    return g;
  }

  function sameCycle(a, b) {
    if (a.length !== b.length) return false;
    for (let r = 0; r < a.length; r++) {
      let ok = true;
      for (let i = 0; i < a.length; i++) {
        if (a[(i + r) % a.length] !== b[i]) {
          ok = false;
          break;
        }
      }
      if (ok) return true;
    }
    return false;
  }

  function diagnose(kind, state) {
    const d = get(kind);
    if (!Array.isArray(state) || state.length !== d.stickerCount) {
      return { msg: "The colours are incomplete.", bad: [] };
    }
    const per = d.stickerCount / d.colorCount;
    const count = [];
    for (let i = 0; i < d.colorCount; i++) count.push(0);
    for (let i = 0; i < state.length; i++) {
      if (!(state[i] >= 0 && state[i] < d.colorCount)) {
        return { msg: "Some stickers have no colour yet.", bad: [i] };
      }
      count[state[i]]++;
    }
    for (let c = 0; c < d.colorCount; c++) {
      if (count[c] !== per) {
        return {
          msg: "Each colour must appear exactly " + per + " times, but one appears " + count[c] + " times.",
          bad: [],
        };
      }
    }
    const g = pieceGroups(kind);
    const home = d.home;
    function check(list, label, cyclic) {
      const seen = {};
      for (let gi = 0; gi < list.length; gi++) {
        const cols = list[gi].map(function (i) {
          return state[i];
        });
        let match = -1;
        for (let hi = 0; hi < list.length; hi++) {
          const hc = list[hi].map(function (i) {
            return home[i];
          });
          if (cyclic ? sameCycle(cols, hc) : cols.slice().sort().join() === hc.slice().sort().join()) {
            match = hi;
            break;
          }
        }
        if (match < 0) {
          return {
            msg: "A " + label + " shows colours that do not exist together on this puzzle.",
            bad: list[gi],
          };
        }
        if (seen[match] !== undefined) {
          return {
            msg: "Two " + label + "s have the same colours, so one is entered wrongly.",
            bad: list[gi].concat(list[seen[match]]),
          };
        }
        seen[match] = gi;
      }
      return null;
    }
    let r = null;
    if (kind === "skewb") {
      r = check(g.corners, "corner", true);
      if (!r) {
        const seen = {};
        for (let i = 0; i < g.centres.length; i++) {
          const c = state[g.centres[i][0]];
          if (seen[c])
            return { msg: "Two centres have the same colour.", bad: [g.centres[i][0], seen[c] - 1] };
          seen[c] = g.centres[i][0] + 1;
        }
      }
    } else {
      r = check(g.tips, "tip", true) || check(g.axes, "axis piece", true) || check(g.edges, "edge", false);
    }
    if (r) return r;
    const res = search(kind, state);
    if (!res) {
      return {
        msg: "This arrangement cannot be reached with legal turns. A piece is twisted, flipped or swapped.",
        bad: [],
      };
    }
    return null;
  }

  function search(kind, state) {
    const t = table(kind);
    const names = t.names;
    const d = get(kind);
    let found = null;
    for (let limit = 0; limit <= 5; limit++) {
      found = dfsExact(limit);
      if (found) return found;
    }
    function dfsExact(limit) {
      let best = null;
      function go(s, depth, path, last) {
        const k = keyOf(s, t.mask);
        if (depth === 0) {
          const hit = t.map[k];
          if (hit !== undefined) {
            const cand = path.concat(hit.slice().reverse().map(invert));
            if (!best || cand.length < best.length) best = cand;
          }
          return;
        }
        for (let i = 0; i < names.length; i++) {
          const m = names[i];
          if (last && m.charAt(0) === last) continue;
          go(apply(kind, s, [m]), depth - 1, path.concat([m]), m.charAt(0));
        }
      }
      go(state, limit, [], "");
      return best;
    }
    return null;
  }

  function simplify(moves) {
    const out = [];
    moves.forEach(function (m) {
      if (out.length && out[out.length - 1] === invert(m)) out.pop();
      else out.push(m);
    });
    return out;
  }

  function solve(kind, state) {
    const bad = diagnose(kind, state);
    if (bad) return { ok: false, error: bad.msg };
    const d = get(kind);
    let moves = simplify(search(kind, state) || []);
    let s = apply(kind, state, moves);
    if (kind === "pyra") {
      ["u", "l", "r", "b"].forEach(function (t) {
        const one = apply(kind, s, [t]);
        const two = apply(kind, s, [t, t]);
        const tipIdx = d.moves.filter(function (m) {
          return m.name === t;
        })[0].members;
        function ok(arr) {
          return tipIdx.every(function (i) {
            return arr[i] === d.home[i];
          });
        }
        if (ok(s)) return;
        if (ok(one)) {
          moves.push(t);
          s = one;
        } else if (ok(two)) {
          moves.push(t + "'");
          s = apply(kind, s, [t + "'"]);
        }
      });
    }
    return { ok: true, moves: moves };
  }

  function scramble(kind, len) {
    const d = get(kind);
    const n = len || 11;
    const names = d.moves
      .filter(function (m) {
        return !m.tip;
      })
      .map(function (m) {
        return m.name;
      });
    const alg = [];
    let last = "";
    while (alg.length < n) {
      const pool = names.filter(function (x) {
        return x !== last;
      });
      const m = pool[Math.floor(Math.random() * pool.length)];
      last = m;
      alg.push(Math.random() < 0.5 ? m : m + "'");
    }
    if (kind === "pyra") {
      ["u", "l", "r", "b"].forEach(function (t) {
        if (Math.random() < 0.6) alg.push(Math.random() < 0.5 ? t : t + "'");
      });
    }
    return { alg: alg, state: apply(kind, d.home, alg) };
  }

  return {
    info: info,
    apply: apply,
    solved: solved,
    scramble: scramble,
    diagnose: diagnose,
    solve: solve,
    warmup: warmup,
    invert: invert,
  };
}

function createMirrorEngine(cube) {
  const HN = [
    [0, 1, 0],
    [1, 0, 0],
    [0, 0, 1],
    [0, -1, 0],
    [-1, 0, 0],
    [0, 0, -1],
  ];
  const UPV = [
    [0, 0, -1],
    [0, 1, 0],
    [0, 1, 0],
    [0, 0, 1],
    [0, 1, 0],
    [0, 1, 0],
  ];
  const RIGHTV = [
    [1, 0, 0],
    [0, 0, -1],
    [1, 0, 0],
    [1, 0, 0],
    [0, 0, 1],
    [-1, 0, 0],
  ];
  const g = cube.geo(3);
  const solved = cube.solvedState(3);
  const byCell = new Map();
  for (let i = 0; i < g.total; i++) {
    const key = g.pos[i].join(",");
    if (!byCell.has(key)) byCell.set(key, []);
    byCell.get(key).push(i);
  }
  const cellList = Array.from(byCell.values());
  const corners = cellList.filter(function (c) {
    return c.length === 3;
  });
  const edges = cellList.filter(function (c) {
    return c.length === 2;
  });
  const centres = cellList.filter(function (c) {
    return c.length === 1;
  });
  const positions = corners.concat(edges);

  function cross(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }
  function rotationOf(idxs, cols) {
    const R = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ];
    const bodies = [],
      worlds = [];
    for (let k = 0; k < idxs.length; k++) {
      bodies.push(HN[cols[k]]);
      worlds.push(g.nor[idxs[k]]);
    }
    if (idxs.length === 2) {
      bodies.push(cross(bodies[0], bodies[1]));
      worlds.push(cross(worlds[0], worlds[1]));
    }
    for (let k = 0; k < bodies.length; k++)
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R[i][j] += worlds[k][i] * bodies[k][j];
    return R;
  }
  function det(R) {
    return (
      R[0][0] * (R[1][1] * R[2][2] - R[1][2] * R[2][1]) -
      R[0][1] * (R[1][0] * R[2][2] - R[1][2] * R[2][0]) +
      R[0][2] * (R[1][0] * R[2][1] - R[1][1] * R[2][0])
    );
  }
  function bodyAxis(R, v) {
    let best = 0,
      bv = -1;
    for (let j = 0; j < 3; j++) {
      const d = Math.abs(R[0][j] * v[0] + R[1][j] * v[1] + R[2][j] * v[2]);
      if (d > bv) {
        bv = d;
        best = j;
      }
    }
    return best;
  }
  function cellObs(idxs, cols) {
    if (idxs.length === 1) return [4];
    const home = [0, 0, 0];
    for (let k = 0; k < cols.length; k++) for (let a = 0; a < 3; a++) home[a] += HN[cols[k]][a];
    const R = rotationOf(idxs, cols);
    return idxs.map(function (i) {
      const f = g.fof[i];
      return (home[bodyAxis(R, RIGHTV[f])] + 1) * 3 + (home[bodyAxis(R, UPV[f])] + 1);
    });
  }
  function obsOf(state) {
    const out = new Array(g.total).fill(4);
    for (const idxs of cellList) {
      const o = cellObs(
        idxs,
        idxs.map(function (i) {
          return state[i];
        }),
      );
      idxs.forEach(function (i, k) {
        out[i] = o[k];
      });
    }
    return out;
  }
  function permutations(a) {
    if (a.length <= 1) return [a.slice()];
    const out = [];
    for (let i = 0; i < a.length; i++) {
      const rest = a.slice(0, i).concat(a.slice(i + 1));
      for (const p of permutations(rest)) out.push([a[i]].concat(p));
    }
    return out;
  }
  const pieces = positions.map(function (idxs) {
    return idxs.map(function (i) {
      return solved[i];
    });
  });
  function placements(idxs, cols) {
    const out = [];
    for (const arr of permutations(cols)) {
      if (idxs.length === 3 && det(rotationOf(idxs, arr)) < 0) continue;
      out.push({ cols: arr, obs: cellObs(idxs, arr) });
    }
    return out;
  }
  const table = positions.map(function (idxs) {
    const per = [];
    pieces.forEach(function (cols, p) {
      if (cols.length !== idxs.length) return;
      for (const pl of placements(idxs, cols)) per.push({ p: p, cols: pl.cols, obs: pl.obs });
    });
    return per;
  });

  function reconstruct(obsIn) {
    const cand = positions.map(function (idxs, pos) {
      return table[pos].filter(function (c) {
        for (let k = 0; k < idxs.length; k++) if (c.obs[k] !== obsIn[idxs[k]]) return false;
        return true;
      });
    });
    const bad = [];
    positions.forEach(function (idxs, pos) {
      if (cand[pos].length) return;
      idxs.forEach(function (i, k) {
        const ok = table[pos].some(function (c) {
          return c.obs[k] === obsIn[i];
        });
        if (!ok) bad.push(i);
      });
      if (
        !idxs.some(function (i) {
          return bad.indexOf(i) >= 0;
        })
      )
        idxs.forEach(function (i) {
          bad.push(i);
        });
    });
    if (bad.length) return { ok: false, kind: "shape", bad: bad };
    const rank = [2, 0, 1];
    function axisOfNormal(n) {
      return n[0] !== 0 ? 0 : n[1] !== 0 ? 1 : 2;
    }
    function cornerTwist(idxs, arr) {
      let r = 0,
        kk = 0;
      idxs.forEach(function (i, k) {
        if (g.nor[i][1] !== 0) r = k;
        if (arr[k] === 0 || arr[k] === 3) kk = k;
      });
      const n = idxs.map(function (i) {
        return g.nor[i];
      });
      const sign = det([n[0], n[1], n[2]]) > 0 ? 1 : -1;
      return (((sign > 0 ? kk - r : r - kk) % 3) + 3) % 3;
    }
    function edgeFlip(idxs, arr, pieceCols) {
      const a0 = axisOfNormal(g.nor[idxs[0]]),
        a1 = axisOfNormal(g.nor[idxs[1]]);
      const refK = rank[a0] <= rank[a1] ? 0 : 1;
      const goodAxis = rank[axisOfNormal(HN[pieceCols[0]])] <= rank[axisOfNormal(HN[pieceCols[1]])] ? 0 : 1;
      return arr[refK] === pieceCols[goodAxis] ? 0 : 1;
    }
    cand.forEach(function (list, pos) {
      const idxs = positions[pos];
      list.forEach(function (c) {
        c.tw = idxs.length === 3 ? cornerTwist(idxs, c.cols) : edgeFlip(idxs, c.cols, pieces[c.p]);
      });
    });
    const order = positions
      .map(function (_, i) {
        return i;
      })
      .sort(function (a, b) {
        const ca = positions[a].length === 3 ? 0 : 1,
          cb = positions[b].length === 3 ? 0 : 1;
        if (ca !== cb) return ca - cb;
        return cand[a].length - cand[b].length;
      });
    const used = new Array(pieces.length).fill(false);
    const chosen = new Array(positions.length).fill(null);
    let nodes = 0,
      best = null,
      bestCost = Infinity,
      leaves = 0,
      twistSum = 0,
      flipSum = 0,
      cost = 0;
    function leaf() {
      const st = solved.slice();
      positions.forEach(function (idxs, pos) {
        idxs.forEach(function (i, k) {
          st[i] = chosen[pos].cols[k];
        });
      });
      return cube.diagnose(3, st) ? null : st;
    }
    function homeCost(pos, c) {
      const idxs = positions[pos];
      if (c.p !== pos) return 3;
      for (let k = 0; k < idxs.length; k++) if (c.cols[k] !== solved[idxs[k]]) return 1;
      return 0;
    }
    function dfs(d) {
      if (nodes > 300000 || leaves >= 600 || cost >= bestCost) return;
      nodes++;
      if (d === order.length) {
        const st = leaf();
        if (st) {
          leaves++;
          if (cost < bestCost) {
            bestCost = cost;
            best = st;
          }
        }
        return;
      }
      const pos = order[d];
      const isCorner = positions[pos].length === 3;
      for (const c of cand[pos]) {
        if (used[c.p]) continue;
        used[c.p] = true;
        chosen[pos] = c;
        cost += c.hc;
        if (isCorner) twistSum += c.tw;
        else flipSum += c.tw;
        const lastCorner = d === 7,
          lastEdge = d === order.length - 1;
        const ok = (!lastCorner || twistSum % 3 === 0) && (!lastEdge || flipSum % 2 === 0);
        if (ok) dfs(d + 1);
        cost -= c.hc;
        if (isCorner) twistSum -= c.tw;
        else flipSum -= c.tw;
        used[c.p] = false;
      }
    }
    cand.forEach(function (list, pos) {
      list.forEach(function (c) {
        c.hc = homeCost(pos, c);
      });
      list.sort(function (a, b) {
        return a.hc - b.hc;
      });
    });
    dfs(0);
    if (!best) return { ok: false, kind: nodes > 300000 ? "limit" : "state", bad: [] };
    return { ok: true, state: best };
  }

  const faceMoves = [];
  "URFDLB".split("").forEach(function (f, fi) {
    ["", "'", "2"].forEach(function (q) {
      faceMoves.push({ name: f + q, face: fi, perm: cube.movePerm(3, f + q) });
    });
  });
  const opposite = [3, 4, 5, 0, 1, 2];
  function quick(obsIn, maxDepth) {
    const target = obsIn.join();
    for (let depth = 1; depth <= maxDepth; depth++) {
      const seq = [];
      let hit = null;
      const walk = function (state, last, left) {
        if (hit) return;
        if (left === 0) {
          if (obsOf(state).join() === target) hit = { state: state, seq: seq.slice() };
          return;
        }
        for (const m of faceMoves) {
          if (m.face === last) continue;
          if (last >= 0 && opposite[last] === m.face && m.face < last) continue;
          seq.push(m.name);
          walk(cube.applyPerm(state, m.perm), m.face, left - 1);
          seq.pop();
          if (hit) return;
        }
      };
      walk(solved.slice(), -1, depth);
      if (hit) return hit;
    }
    return null;
  }
  function solve(obsIn) {
    const q = quick(obsIn, 4);
    if (q) {
      return {
        ok: true,
        start: q.state,
        moves: cube.invertAlg(q.seq),
      };
    }
    const r = reconstruct(obsIn);
    if (!r.ok) return r;
    const s = cube.solve(3, r.state, "good");
    if (!s.ok) return { ok: false, kind: "state", bad: [] };
    return { ok: true, start: r.state, moves: s.moves };
  }
  function isSolvedObs(state) {
    const a = obsOf(state),
      b = obsOf(solved);
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }
  return {
    obs: obsOf,
    reconstruct: reconstruct,
    solve: solve,
    isSolved: isSolvedObs,
    solvedObs: obsOf(solved),
  };
}

function createEngines() {
  const cube = createCubeEngine();
  const pz = createPuzzleEngine();
  const mir = createMirrorEngine(cube);
  const extra = {
    mirObs: mir.obs,
    mirReconstruct: mir.reconstruct,
    mirSolve: mir.solve,
    mirIsSolved: mir.isSolved,
    mirSolvedObs: mir.solvedObs,
    pzInfo: pz.info,
    pzApply: pz.apply,
    pzSolve: pz.solve,
    pzDiagnose: pz.diagnose,
    pzScramble: pz.scramble,
    pzWarmup: pz.warmup,
  };
  return Object.assign({}, cube, extra);
}

const ENGINE_SRC =
  [createCubeEngine, createPuzzleEngine, createMirrorEngine, createEngines]
    .map(function (f) {
      return f.toString();
    })
    .join("\n") + "\nvar API = createEngines();";

(function () {
  "use strict";
  const $ = function (id) {
    return document.getElementById(id);
  };
  const E = createEngines();
  const COLORS = ["#f4f4f4", "#ec3030", "#52d467", "#f3ee1f", "#e89c1f", "#2b61ff"];
  const BLANK = "repeating-linear-gradient(45deg,#c4cbd6,#c4cbd6 4px,#e6eaf0 4px,#e6eaf0 8px)";
  const FT = [
    "rotateX(90deg)",
    "rotateY(90deg)",
    "",
    "rotateX(-90deg)",
    "rotateY(-90deg)",
    "rotateY(180deg)",
  ];
  const UPV = [
    [0, 0, -1],
    [0, 1, 0],
    [0, 1, 0],
    [0, 0, 1],
    [0, 1, 0],
    [0, 1, 0],
  ];
  const RIGHTV = [
    [1, 0, 0],
    [0, 0, -1],
    [1, 0, 0],
    [1, 0, 0],
    [0, 0, 1],
    [-1, 0, 0],
  ];
  const ICON = {
    rew: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M3 8a5 5 0 1 0 1.6-3.7M3 2v3.5h3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    play: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M4 2l10 6-10 6z" fill="currentColor"/></svg>',
    stop: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="3" y="3" width="10" height="10" fill="currentColor"/></svg>',
  };
  const LOGO =
    '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">' +
    '<g stroke="#111" stroke-width="1.6" stroke-linejoin="round">' +
    '<polygon points="50,3 68,13 50,23 32,13" fill="#52d467"/>' +
    '<polygon points="32,13 50,23 50,43 32,33" fill="#ec3030"/>' +
    '<polygon points="68,13 50,23 50,43 68,33" fill="#2b61ff"/></g>' +
    '<g stroke="#111" stroke-width=".8" fill="none"><path d="M41 18L41 38M32 23L50 33M59 18L59 38M68 23L50 33M41 8L59 18M59 8L41 18"/></g>' +
    '<text x="50" y="70" text-anchor="middle" font-family="system-ui,Arial,sans-serif" font-weight="900" font-size="27" fill="#000">Open</text>' +
    '<text x="50" y="96" text-anchor="middle" font-family="system-ui,Arial,sans-serif" font-weight="900" font-size="27" fill="#000">Rubik</text></svg>';

  function el(tag, cls) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    return e;
  }
  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }
  function say(node, text, kind) {
    node.textContent = text || "";
    node.className = "err" + (kind ? " " + kind : "");
  }
  function paintEl(e, v) {
    e.style.background = v < 0 ? BLANK : COLORS[v];
  }
  function dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }
  function toEng(m) {
    return /^[URFDLB]w/.test(m) ? m[0].toLowerCase() + m.slice(2) : m;
  }
  function disp(m) {
    return m[0] !== m[0].toUpperCase() ? m[0].toUpperCase() + "w" + m.slice(1) : m;
  }
  function sleep(ms) {
    return new Promise(function (r) {
      setTimeout(r, ms);
    });
  }
  function segmented(node, opts, val, cb) {
    node.innerHTML = "";
    opts.forEach(function (o) {
      const b = el("button");
      b.textContent = o.label;
      b.dataset.v = o.v;
      if (String(o.v) === String(val)) b.classList.add("on");
      b.onclick = function () {
        Array.prototype.forEach.call(node.children, function (c) {
          c.classList.toggle("on", c === b);
        });
        cb(o.v);
      };
      node.appendChild(b);
    });
    return {
      set: function (v) {
        Array.prototype.forEach.call(node.children, function (c) {
          c.classList.toggle("on", c.dataset.v === String(v));
        });
      },
    };
  }
  async function copyText(t) {
    try {
      await navigator.clipboard.writeText(t);
      return true;
    } catch (e) {
      const ta = el("textarea");
      ta.value = t;
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (_) {}
      ta.remove();
      return ok;
    }
  }
  function plural(n) {
    return n === 1 ? "move" : "moves";
  }

  const FNAME = { U: "up", D: "down", L: "left", R: "right", F: "front", B: "back" };
  function fname(m) {
    const U = m[0].toUpperCase();
    return (m[0] !== U ? "wide " : "") + FNAME[U];
  }
  function moveIcon(name, N) {
    const ch = name[0],
      U = ch.toUpperCase(),
      wide = ch !== U,
      two = name.indexOf("2") > 0,
      prime = name[name.length - 1] === "'";
    const cell = 28 / N,
      t = wide ? cell * 2 : cell;
    function sq(x, y, w, h) {
      return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="1.5" class="hl"/>';
    }
    let hl;
    if (U === "U") hl = sq(2, 2, 28, t);
    else if (U === "D") hl = sq(2, 30 - t, 28, t);
    else if (U === "L") hl = sq(2, 2, t, 28);
    else if (U === "R") hl = sq(30 - t, 2, t, 28);
    else hl = sq(2, 2, 28, 28);
    const dirs = { U: "←", D: "→", L: "↓", R: "↑" },
      flip = { "←": "→", "→": "←", "↑": "↓", "↓": "↑" };
    let g;
    if (U === "F") g = prime ? "↺" : "↻";
    else if (U === "B") g = prime ? "↻" : "↺";
    else {
      g = dirs[U] || "↻";
      if (prime) g = flip[g];
    }
    let grid = "";
    for (let k = 1; k < N; k++) {
      const v = (2 + cell * k).toFixed(1);
      grid += "M" + v + " 2V30M2 " + v + "H30";
    }
    return (
      '<svg viewBox="0 0 32 32" width="34" height="34"><rect x="2" y="2" width="28" height="28" rx="2" class="' +
      (U === "B" ? "gb gbb" : "gb") +
      '"/>' +
      hl +
      '<path class="gl" d="' +
      grid +
      '"/>' +
      '<text x="16" y="' +
      (N === 2 ? "22" : "23") +
      '" text-anchor="middle" class="gt">' +
      g +
      "</text>" +
      (two ? '<text x="24.5" y="13" text-anchor="middle" class="g2">2</text>' : "") +
      "</svg>"
    );
  }
  const TURN = {
    U: ["front edge goes left", "front edge goes right"],
    D: ["front edge goes right", "front edge goes left"],
    L: ["front edge goes down", "front edge goes up"],
    R: ["front edge goes up", "front edge goes down"],
    F: ["clockwise as you look at it", "counterclockwise as you look at it"],
    B: [
      "top edge goes left, counterclockwise as seen from the front",
      "top edge goes right, clockwise as seen from the front",
    ],
  };
  const LAYER = { U: "Top", D: "Bottom", L: "Left", R: "Right", F: "Front", B: "Back" };
  function moveWords(m) {
    const ch = m[0],
      U = ch.toUpperCase(),
      wide = ch !== U,
      two = m.indexOf("2") > 0,
      prime = m[m.length - 1] === "'";
    return LAYER[U] + (wide ? " two layers" : " layer") + ": " + (two ? "half turn" : TURN[U][prime ? 1 : 0]);
  }
  function chipHTML(m, N) {
    return moveIcon(m, N) + "<span>" + disp(m) + "</span><small>" + fname(m) + "</small>";
  }

  const WORKER_GLUE =
    "\nself.onmessage=function(e){var d=e.data;try{var r=API[d.cmd].apply(null,d.args);self.postMessage({id:d.id,ok:true,res:r});}catch(err){self.postMessage({id:d.id,ok:false,err:String(err&&err.message||err)});}};\n";
  let worker = null,
    wid = 0;
  const pending = new Map();
  function direct(cmd, args, resolve, reject) {
    setTimeout(function () {
      try {
        resolve(E[cmd].apply(null, args));
      } catch (err) {
        reject(err);
      }
    }, 20);
  }
  try {
    const url = URL.createObjectURL(new Blob([ENGINE_SRC + WORKER_GLUE], { type: "text/javascript" }));
    worker = new Worker(url);
    worker.onmessage = function (e) {
      const d = e.data,
        p = pending.get(d.id);
      if (!p) return;
      pending.delete(d.id);
      if (d.ok) p.resolve(d.res);
      else p.reject(new Error(d.err));
    };
    worker.onerror = function () {
      worker = null;
      pending.forEach(function (p) {
        direct(p.cmd, p.args, p.resolve, p.reject);
      });
      pending.clear();
    };
  } catch (e) {
    worker = null;
  }
  function callEngine(cmd, args) {
    return new Promise(function (resolve, reject) {
      if (worker) {
        const id = ++wid;
        pending.set(id, { resolve: resolve, reject: reject, cmd: cmd, args: args });
        worker.postMessage({ id: id, cmd: cmd, args: args });
      } else direct(cmd, args, resolve, reject);
    });
  }
  callEngine("warmup", []).catch(function () {});

  function cloneTag(t) {
    return { pos: t.pos.slice(), nor: t.nor.slice(), up: t.up.slice() };
  }
  function advanceTag(N, tag, moves) {
    const t = cloneTag(tag);
    for (const m of moves) {
      const info = E.moveInfo(N, m);
      if (info.test(t.pos)) {
        t.pos = E.rotClockwise(t.pos, info.k, info.q);
        t.nor = E.rotClockwise(t.nor, info.k, info.q);
        t.up = E.rotClockwise(t.up, info.k, info.q);
      }
    }
    return t;
  }

  class CubeView {
    constructor(o) {
      this.netEl = o.netEl;
      this.stageEl = o.stageEl;
      this.editable = !!o.editable;
      this.onPaint = o.onPaint || null;
      this.onStroke = o.onStroke || null;
      this.yaw = -36;
      this.pitch = -26;
      this.vx = 0;
      this.vy = 0;
      this.drag = false;
      this.pending = 0;
      this.chain = Promise.resolve();
      this.painting = false;
      this.lastPaint = -1;
      this.raf = 0;
      this.marks = [];
      this.picked = [];
      this.bindStage();
      const self = this;
      window.addEventListener("pointerup", function () {
        self.painting = false;
        self.lastPaint = -1;
      });
      this.setSize(o.N || 3);
    }
    get busy() {
      return this.pending > 0;
    }
    defaultTag() {
      const g = this.g,
        i = this.N === 3 ? 4 : this.N === 4 ? 5 : 0;
      return { pos: g.pos[i].slice(), nor: g.nor[i].slice(), up: UPV[g.fof[i]].slice() };
    }
    setSize(N) {
      this.N = N;
      this.g = E.geo(N);
      this.state = E.solvedState(N);
      this.marks = [];
      this.tag = null;
      this.logo = null;
      this.build();
      this.tag = this.defaultTag();
      this.render();
    }
    setEditable(v) {
      this.editable = v;
      this.netEl.classList.toggle("edit", v);
    }
    mark(list) {
      this.clearMarks();
      this.marks = list.slice();
      for (const i of this.marks) {
        if (this.cells[i]) this.cells[i].classList.add("bad");
        if (this.sts[i]) this.sts[i].classList.add("bad");
      }
    }
    clearMarks() {
      for (const i of this.marks) {
        if (this.cells[i]) this.cells[i].classList.remove("bad");
        if (this.sts[i]) this.sts[i].classList.remove("bad");
      }
      this.marks = [];
      this.clearPick();
    }
    hl(cells) {
      this.clearPick();
      this.picked = cells.slice();
      for (const i of this.picked) {
        if (this.cells[i]) this.cells[i].classList.add("pick");
        if (this.sts[i]) this.sts[i].classList.add("pick");
      }
    }
    clearPick() {
      for (const i of this.picked) {
        if (this.cells[i]) this.cells[i].classList.remove("pick");
        if (this.sts[i]) this.sts[i].classList.remove("pick");
      }
      this.picked = [];
    }
    pick(cells) {
      this.clearPick();
      this.picked = cells.slice();
      for (const i of this.picked) {
        if (this.cells[i]) this.cells[i].classList.add("pick");
        if (this.sts[i]) this.sts[i].classList.add("pick");
      }
      this.lookAt(this.picked);
    }
    lookAt(cells) {
      const g = this.g;
      let x = 0,
        y = 0,
        z = 0;
      for (const i of cells) {
        const p = g.pos[i],
          q = g.nor[i];
        x += p[0] + q[0];
        y += p[1] + q[1];
        z += p[2] + q[2];
      }
      const r = Math.hypot(x, z),
        self = this;
      const ty = r > 1e-6 ? (Math.atan2(-x, z) * 180) / Math.PI : this.yaw;
      const tp = clamp((Math.atan2(-y, r) * 180) / Math.PI, -70, 70);
      const dy = ((((ty - this.yaw) % 360) + 540) % 360) - 180,
        y0 = this.yaw,
        p0 = this.pitch,
        t0 = performance.now();
      this.vx = this.vy = 0;
      const step = function (t) {
        const k = Math.min(1, (t - t0) / 380),
          e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        self.yaw = y0 + dy * e;
        self.pitch = p0 + (tp - p0) * e;
        self.applyView();
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
    build() {
      const N = this.N,
        g = this.g,
        m = N - 1,
        self = this;
      const net = this.netEl;
      net.innerHTML = "";
      net.className = "net n" + N + (this.editable ? " edit" : "");
      this.cells = new Array(g.total);
      for (let f = 0; f < 6; f++) {
        const fe = el("div", "nf nf" + f);
        for (let r = 0; r < N; r++)
          for (let c = 0; c < N; c++) {
            const i = f * g.n2 + r * N + c,
              ce = el("div", "nc");
            ce.dataset.i = i;
            fe.appendChild(ce);
            this.cells[i] = ce;
          }
        net.appendChild(fe);
      }
      net.onpointerdown = function (e) {
        if (!self.editable) return;
        const ce = e.target.closest && e.target.closest(".nc");
        if (!ce) return;
        self.painting = true;
        if (self.onStroke) self.onStroke();
        self.lastPaint = +ce.dataset.i;
        if (self.onPaint) self.onPaint(self.lastPaint);
        e.preventDefault();
      };
      net.onpointermove = function (e) {
        if (!self.painting || !self.editable) return;
        const t = document.elementFromPoint(e.clientX, e.clientY),
          ce = t && t.closest && t.closest(".nc");
        if (!ce || ce.parentNode.parentNode !== net) return;
        const i = +ce.dataset.i;
        if (i === self.lastPaint) return;
        self.lastPaint = i;
        if (self.onPaint) self.onPaint(i);
      };
      const S = N === 2 ? 88 : N === 3 ? 60 : 46;
      const st = this.stageEl;
      st.innerHTML = "";
      const scene = el("div", "scene"),
        cube = el("div", "cube3d");
      scene.appendChild(cube);
      st.appendChild(scene);
      this.cubeEl = cube;
      this.cubies = [];
      this.sts = new Array(g.total);
      const coords = [];
      for (let k = 0; k < N; k++) coords.push(-m + 2 * k);
      for (const x of coords)
        for (const y of coords)
          for (const z of coords) {
            if (Math.abs(x) !== m && Math.abs(y) !== m && Math.abs(z) !== m) continue;
            const cb = el("div", "cubie"),
              base = "translate3d(" + (x * S) / 2 + "px," + (-y * S) / 2 + "px," + (z * S) / 2 + "px)";
            cb.style.transform = base;
            cb._base = base;
            cb._pos = [x, y, z];
            for (let f = 0; f < 6; f++) {
              const fc = el("div", "fc");
              fc.style.width = S + "px";
              fc.style.height = S + "px";
              fc.style.left = -S / 2 + "px";
              fc.style.top = -S / 2 + "px";
              fc.style.transform = FT[f] + " translateZ(" + S / 2 + "px)";
              const i = g.map.get(x + "," + y + "," + z + "|" + f);
              if (i !== undefined) {
                const s = el("div", "st");
                fc.appendChild(s);
                this.sts[i] = s;
              }
              cb.appendChild(fc);
            }
            cube.appendChild(cb);
            this.cubies.push(cb);
          }
      this.applyView();
    }
    applyView() {
      this.cubeEl.style.transform = "rotateX(" + this.pitch + "deg) rotateY(" + this.yaw + "deg)";
    }
    placeLogo() {
      const t = this.tag;
      if (!t) return;
      const f = E.normalFace(t.nor),
        i = this.g.map.get(t.pos[0] + "," + t.pos[1] + "," + t.pos[2] + "|" + f);
      if (i === undefined || !this.sts[i]) return;
      const deg = Math.round((Math.atan2(dot(t.up, RIGHTV[f]), dot(t.up, UPV[f])) * 180) / Math.PI);
      if (!this.logo) {
        this.logo = el("div", "logo");
        this.logo.innerHTML = LOGO;
      }
      if (this.logo.parentNode !== this.sts[i]) this.sts[i].appendChild(this.logo);
      this.logo.style.transform = "rotate(" + deg + "deg)";
    }
    render() {
      if (this.skin) {
        this.skin(this);
        return;
      }
      for (let i = 0; i < this.g.total; i++) {
        paintEl(this.cells[i], this.state[i]);
        paintEl(this.sts[i], this.state[i]);
      }
      this.placeLogo();
    }
    bindStage() {
      const st = this.stageEl,
        self = this;
      let last = null;
      st.addEventListener("pointerdown", function (e) {
        last = { x: e.clientX, y: e.clientY };
        self.drag = true;
        self.vx = self.vy = 0;
        try {
          st.setPointerCapture(e.pointerId);
        } catch (_) {}
        st.classList.add("grab");
      });
      st.addEventListener("pointermove", function (e) {
        if (!last) return;
        const dx = e.clientX - last.x,
          dy = e.clientY - last.y;
        last = { x: e.clientX, y: e.clientY };
        self.yaw += dx * 0.6;
        self.pitch = clamp(self.pitch - dy * 0.6, -89, 89);
        self.vx = dx * 0.6;
        self.vy = -dy * 0.6;
        self.applyView();
      });
      const end = function () {
        last = null;
        self.drag = false;
        st.classList.remove("grab");
        self.kick();
      };
      st.addEventListener("pointerup", end);
      st.addEventListener("pointercancel", end);
      st.addEventListener("dblclick", function () {
        self.yaw = -36;
        self.pitch = -26;
        self.vx = self.vy = 0;
        self.applyView();
      });
    }
    kick() {
      if (this.raf) return;
      const self = this;
      const loop = function () {
        self.raf = 0;
        if (!self.drag) {
          self.yaw += self.vx;
          self.pitch = clamp(self.pitch + self.vy, -89, 89);
          self.vx *= 0.94;
          self.vy *= 0.94;
          self.applyView();
        }
        if (!self.drag && (Math.abs(self.vx) > 0.02 || Math.abs(self.vy) > 0.02))
          self.raf = requestAnimationFrame(loop);
      };
      this.raf = requestAnimationFrame(loop);
    }
    animateMove(name, ms) {
      const self = this;
      return new Promise(function (resolve) {
        const info = E.moveInfo(self.N, name),
          dest = E.movePerm(self.N, name);
        const group = self.cubies.filter(function (c) {
          return info.test(c._pos);
        });
        const ang = info.q === 3 ? -90 : info.q * 90,
          k = info.k;
        const finish = function () {
          self.state = E.applyPerm(self.state, dest);
          self.tag = advanceTag(self.N, self.tag, [name]);
          for (const c of group) c.style.transform = c._base;
          self.render();
          resolve();
        };
        if (ms <= 0) {
          finish();
          return;
        }
        const t0 = performance.now();
        const step = function (t) {
          const p = Math.min(1, (t - t0) / ms),
            e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          const tr = "rotate3d(" + k[0] + "," + -k[1] + "," + k[2] + "," + ang * e + "deg) ";
          for (const c of group) c.style.transform = tr + c._base;
          if (p < 1) requestAnimationFrame(step);
          else finish();
        };
        requestAnimationFrame(step);
      });
    }
    move(name, ms) {
      this.clearMarks();
      this.pending++;
      const self = this;
      this.chain = this.chain
        .then(function () {
          return self.animateMove(name, ms);
        })
        .then(function () {
          self.pending--;
        });
      return this.chain;
    }
    seq(names, ms) {
      let p = this.chain;
      for (const n of names) p = this.move(n, ms);
      return p;
    }
    setState(s, tag) {
      this.clearMarks();
      this.pending++;
      const self = this;
      this.chain = this.chain.then(function () {
        self.state = s.slice();
        self.tag = tag ? cloneTag(tag) : self.defaultTag();
        self.render();
        self.pending--;
      });
      return this.chain;
    }
    idle() {
      return this.chain;
    }
  }

  function makePlayer(p, view, getN, ad) {
    $(p + "-player").innerHTML =
      '<div class="row">' +
      '<div class="frac"><span id="' +
      p +
      '-cur">0</span><i></i><span id="' +
      p +
      '-tot">0</span></div>' +
      '<button class="btn sq" id="' +
      p +
      '-rew" aria-label="To start"></button>' +
      '<button class="btn sq" id="' +
      p +
      '-prev">&lt;</button>' +
      '<button class="btn sq" id="' +
      p +
      '-next">&gt;</button>' +
      '<button class="btn sq" id="' +
      p +
      '-play" aria-label="Play"></button>' +
      '<button class="btn wide" id="' +
      p +
      '-rev">Reverse</button>' +
      '<div class="speed"><input type="range" id="' +
      p +
      '-sp" min="0" max="2" step="0.05" value="0.6"><span id="' +
      p +
      '-spv">0.60 s/move</span></div>' +
      '<button class="btn" id="' +
      p +
      '-copy">Copy</button></div>';
    const c = function (s) {
      return $(p + "-" + s);
    };
    const chipsBox = $(ad ? ad.box : p === "s" ? "s-chips" : "m-chips");
    let moves = [],
      idx = 0,
      start = null,
      startTag = null,
      dir = 0,
      chips = [];
    c("rew").innerHTML = ICON.rew;
    function ms() {
      return +c("sp").value * 1000;
    }
    function upd() {
      c("cur").textContent = idx;
      c("tot").textContent = moves.length;
      chips.forEach(function (ch, i) {
        ch.classList.toggle("done", i < idx);
        ch.classList.toggle("next", i === idx);
      });
      if (matchMedia("(max-width:760px) and (pointer:coarse)").matches) {
        const nx = chips[idx];
        if (nx && nx.scrollIntoView)
          nx.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
      }
      c("play").innerHTML = dir > 0 ? ICON.stop : ICON.play;
      c("rev").classList.toggle("on", dir < 0);
      const has = moves.length > 0;
      ["rew", "prev", "next", "play", "rev", "copy"].forEach(function (k) {
        c(k).classList.toggle("dis", !has);
      });
    }
    function build() {
      chipsBox.innerHTML = "";
      chips = [];
      moves.forEach(function (m, i) {
        const ch = el("div", "chip");
        ch.innerHTML = ad ? ad.chip(m) : chipHTML(m, getN());
        ch.title = ad ? ad.words(m) : moveWords(m);
        ch.onclick = function () {
          jump(i);
        };
        chipsBox.appendChild(ch);
        chips.push(ch);
      });
    }
    async function stepF() {
      if (idx >= moves.length) return;
      const m = moves[idx];
      idx++;
      upd();
      await view.move(m, ms());
    }
    async function stepB() {
      if (idx <= 0) return;
      const m = moves[idx - 1];
      idx--;
      upd();
      await view.move(ad ? ad.invert(m) : E.invertMove(m), ms());
    }
    async function run(d) {
      if (!moves.length) return;
      if (dir === d) {
        dir = 0;
        upd();
        return;
      }
      if (d > 0 && idx >= moves.length) {
        dir = 0;
        await view.idle();
        await view.setState(start, startTag);
        idx = 0;
      }
      if (d < 0 && idx <= 0) return;
      dir = d;
      upd();
      while (dir === d && (d > 0 ? idx < moves.length : idx > 0)) {
        if (d > 0) await stepF();
        else await stepB();
        if (ms() <= 0) await sleep(0);
      }
      if (dir === d) dir = 0;
      upd();
    }
    function jump(i) {
      dir = 0;
      const part = moves.slice(0, i);
      if (ad) view.setState(ad.apply(start, part));
      else view.setState(E.applyMoves(getN(), start, part), advanceTag(getN(), startTag, part));
      idx = i;
      upd();
    }
    c("next").onclick = function () {
      if (view.busy || !moves.length) return;
      dir = 0;
      stepF();
    };
    c("prev").onclick = function () {
      if (view.busy || !moves.length) return;
      dir = 0;
      stepB();
    };
    c("play").onclick = function () {
      run(1);
    };
    c("rev").onclick = function () {
      run(-1);
    };
    c("rew").onclick = function () {
      dir = 0;
      view.setState(start, startTag);
      idx = 0;
      upd();
    };
    c("sp").oninput = function () {
      c("spv").textContent = (+this.value).toFixed(2) + " s/move";
    };
    c("copy").onclick = async function () {
      if (moves.length) {
        const ok = await copyText(moves.map(disp).join(" "));
        c("copy").textContent = ok ? "Copied" : "Error";
        setTimeout(function () {
          c("copy").textContent = "Copy";
        }, 1200);
      }
    };
    upd();
    return {
      load: function (mv, st, tag) {
        dir = 0;
        moves = mv.slice();
        start = st.slice();
        startTag = tag ? cloneTag(tag) : null;
        idx = 0;
        build();
        upd();
      },
      clear: function () {
        dir = 0;
        moves = [];
        idx = 0;
        start = null;
        chipsBox.innerHTML = "";
        chips = [];
        upd();
      },
      stop: function () {
        dir = 0;
        upd();
      },
      end: function () {
        if (moves.length) jump(moves.length);
      },
      get start() {
        return start;
      },
      get startTag() {
        return startTag;
      },
      get moves() {
        return moves;
      },
      get idx() {
        return idx;
      },
    };
  }

  const PYRA_COLORS = ["#52d467", "#ec3030", "#2b61ff", "#f3ee1f"];
  const PZ_VIEW = { pyra: { yaw: -52, pitch: 24 }, skewb: { yaw: -35, pitch: 28 } };
  const PZ_TITLE = { pyra: "Pyraminx", skewb: "Skewb" };
  const PZ_MOVES = { pyra: ["U", "L", "R", "B", "u", "l", "r", "b"], skewb: ["U", "R", "L", "B"] };

  function pzColors(kind) {
    return kind === "pyra" ? PYRA_COLORS : COLORS;
  }
  function pzColorOf(kind) {
    return function (c) {
      return c < 0 ? "#c4cbd6" : pzColors(kind)[c];
    };
  }

  function viewRot(v, yaw, pitch) {
    const ya = (yaw * Math.PI) / 180,
      pa = (pitch * Math.PI) / 180;
    const cy = Math.cos(ya),
      sy = Math.sin(ya),
      cp = Math.cos(pa),
      sp = Math.sin(pa);
    const x1 = v[0] * cy + v[2] * sy,
      z1 = -v[0] * sy + v[2] * cy;
    return [x1, v[1] * cp - z1 * sp, v[1] * sp + z1 * cp];
  }
  function axisRot(v, a, ang) {
    const c = Math.cos(ang),
      s = Math.sin(ang),
      d = a[0] * v[0] + a[1] * v[1] + a[2] * v[2];
    const x = [a[1] * v[2] - a[2] * v[1], a[2] * v[0] - a[0] * v[2], a[0] * v[1] - a[1] * v[0]];
    return [
      v[0] * c + x[0] * s + a[0] * d * (1 - c),
      v[1] * c + x[1] * s + a[1] * d * (1 - c),
      v[2] * c + x[2] * s + a[2] * d * (1 - c),
    ];
  }
  function projectPt(p) {
    const f = 4 / (4 - p[2]);
    return [p[0] * f, -p[1] * f];
  }
  function ptsAttr(list) {
    return list
      .map(function (p) {
        return p[0].toFixed(4) + "," + p[1].toFixed(4);
      })
      .join(" ");
  }

  function buildScene(info, state, yaw, pitch, anim, colorOf) {
    const list = [];
    info.stickers.forEach(function (s, i) {
      let pts = s.poly,
        full = s.full,
        nrm = s.normal;
      if (anim && anim.set.has(i)) {
        pts = pts.map(function (p) {
          return axisRot(p, anim.axis, anim.angle);
        });
        full = full.map(function (p) {
          return axisRot(p, anim.axis, anim.angle);
        });
        nrm = axisRot(nrm, anim.axis, anim.angle);
      }
      const rn = viewRot(nrm, yaw, pitch);
      if (rn[2] <= 0.001) return;
      const rp = pts.map(function (p) {
        return viewRot(p, yaw, pitch);
      });
      const rf = full.map(function (p) {
        return viewRot(p, yaw, pitch);
      });
      let z = 0;
      rp.forEach(function (p) {
        z += p[2];
      });
      list.push({
        i: i,
        z: z / rp.length,
        pts: rp.map(projectPt),
        full: rf.map(projectPt),
        fill: colorOf(state[i]),
      });
    });
    list.sort(function (a, b) {
      return a.z - b.z;
    });
    return list;
  }

  function sceneSVG(list, hi) {
    let out = "";
    list.forEach(function (q) {
      const on = hi && hi.has(q.i);
      const dim = hi && hi.size && !on;
      out +=
        "<g" +
        (dim ? ' opacity=".35"' : "") +
        '><polygon points="' +
        ptsAttr(q.full) +
        '" fill="#0c0e12"/>' +
        '<polygon points="' +
        ptsAttr(q.pts) +
        '" fill="' +
        q.fill +
        '"' +
        (on ? ' style="stroke:var(--accent);stroke-width:.045;stroke-linejoin:round"' : "") +
        "/></g>";
    });
    return out;
  }

  function miniPuzzle(kind, hiList, size, state) {
    const info = E.pzInfo(kind);
    const list = buildScene(
      info,
      state || info.home,
      PZ_VIEW[kind].yaw,
      PZ_VIEW[kind].pitch,
      null,
      pzColorOf(kind),
    );
    const hi = hiList ? new Set(hiList) : null;
    return (
      '<svg class="mini" width="' +
      size +
      '" height="' +
      size +
      '" viewBox="-1.25 -1.25 2.5 2.5">' +
      sceneSVG(list, hi) +
      "</svg>"
    );
  }

  function miniCube(N, size) {
    const cells = [];
    const faces = [
      { n: [0, 1, 0], a: [1, 0, 0], b: [0, 0, -1], c: 0 },
      { n: [0, 0, 1], a: [1, 0, 0], b: [0, 1, 0], c: 2 },
      { n: [1, 0, 0], a: [0, 0, -1], b: [0, 1, 0], c: 1 },
    ];
    const pad = 0.06;
    faces.forEach(function (f) {
      for (let i = 0; i < N; i++)
        for (let j = 0; j < N; j++) {
          const u0 = -1 + (2 * i) / N + pad / N,
            u1 = -1 + (2 * (i + 1)) / N - pad / N,
            v0 = 1 - (2 * (j + 1)) / N + pad / N,
            v1 = 1 - (2 * j) / N - pad / N;
          const q = [
            [u0, v0],
            [u1, v0],
            [u1, v1],
            [u0, v1],
          ].map(function (t) {
            return [
              f.n[0] + f.a[0] * t[0] + f.b[0] * t[1],
              f.n[1] + f.a[1] * t[0] + f.b[1] * t[1],
              f.n[2] + f.a[2] * t[0] + f.b[2] * t[1],
            ].map(function (x) {
              return x * 0.56;
            });
          });
          cells.push({ pts: q, c: f.c, n: f.n });
        }
    });
    let out = "";
    cells.forEach(function (q) {
      const pr = q.pts.map(function (p) {
        return projectPt(viewRot(p, -35, 26));
      });
      out +=
        '<polygon points="' +
        ptsAttr(pr) +
        '" fill="' +
        COLORS[q.c] +
        '" stroke="#0c0e12" stroke-width=".06" stroke-linejoin="round"/>';
    });
    return (
      '<svg class="mini" width="' +
      size +
      '" height="' +
      size +
      '" viewBox="-1.25 -1.25 2.5 2.5">' +
      out +
      "</svg>"
    );
  }

  class PolyView {
    constructor(kind, svg) {
      this.kind = kind;
      this.info = E.pzInfo(kind);
      this.svg = svg;
      this.state = this.info.home.slice();
      this.yaw = PZ_VIEW[kind].yaw;
      this.pitch = PZ_VIEW[kind].pitch;
      this.anim = null;
      this.hi = null;
      this.busy = false;
      this.chain = Promise.resolve();
      svg.setAttribute("viewBox", "-1.3 -1.3 2.6 2.6");
      svg.setAttribute("class", "pzsvg");
      this.bind();
      this.render();
    }
    bind() {
      const self = this;
      let drag = null;
      this.svg.addEventListener("pointerdown", function (e) {
        drag = { x: e.clientX, y: e.clientY };
        try {
          self.svg.setPointerCapture(e.pointerId);
        } catch (err) {}
      });
      this.svg.addEventListener("pointermove", function (e) {
        if (!drag) return;
        self.yaw += (e.clientX - drag.x) * 0.6;
        self.pitch = Math.max(-85, Math.min(85, self.pitch + (e.clientY - drag.y) * 0.6));
        drag = { x: e.clientX, y: e.clientY };
        self.render();
      });
      const end = function () {
        drag = null;
      };
      this.svg.addEventListener("pointerup", end);
      this.svg.addEventListener("pointercancel", end);
    }
    render() {
      const list = buildScene(this.info, this.state, this.yaw, this.pitch, this.anim, pzColorOf(this.kind));
      this.svg.innerHTML = sceneSVG(list, this.hi);
    }
    setHighlight(list) {
      this.hi = list && list.length ? new Set(list) : null;
      this.render();
    }
    membersOf(name) {
      const base = name.replace("'", "");
      const m = this.info.moves.filter(function (x) {
        return x.name === base;
      })[0];
      return m ? m.members : [];
    }
    setState(s) {
      this.state = s.slice();
      this.render();
      if (this.onChange) this.onChange(this.state);
      return Promise.resolve();
    }
    animate(name, ms) {
      const self = this;
      const prime = name.length > 1 && name.charAt(name.length - 1) === "'";
      const base = prime ? name.slice(0, -1) : name;
      const mv = this.info.moves.filter(function (x) {
        return x.name === base;
      })[0];
      function finish() {
        self.anim = null;
        self.state = E.pzApply(self.kind, self.state, [name]);
        self.busy = false;
        self.render();
        if (self.onChange) self.onChange(self.state);
      }
      if (ms <= 30) {
        finish();
        return Promise.resolve();
      }
      this.busy = true;
      const set = new Set(mv.members),
        sign = prime ? -1 : 1;
      return new Promise(function (res) {
        const t0 = performance.now();
        function step(now) {
          const k = Math.min(1, (now - t0) / ms);
          const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          self.anim = { set: set, axis: mv.axis, angle: sign * mv.angle * e };
          self.render();
          if (k < 1) requestAnimationFrame(step);
          else {
            finish();
            res();
          }
        }
        requestAnimationFrame(step);
      });
    }
    move(name, ms) {
      const self = this;
      this.chain = this.chain.then(function () {
        return self.animate(name, ms);
      });
      return this.chain;
    }
    idle() {
      return this.chain;
    }
  }

  class PolyNet {
    constructor(kind, svg, cb) {
      this.kind = kind;
      this.info = E.pzInfo(kind);
      this.svg = svg;
      this.cb = cb;
      this.cells = [];
      this.marks = new Set();
      const net = this.info.net;
      svg.setAttribute("viewBox", "0 0 " + net.width + " " + net.height);
      svg.setAttribute("class", "pznet");
      let html = "";
      net.stickers.forEach(function (poly, i) {
        html +=
          '<polygon data-i="' +
          i +
          '" points="' +
          poly
            .map(function (p) {
              return p[0].toFixed(1) + "," + p[1].toFixed(1);
            })
            .join(" ") +
          '"/>';
      });
      net.labels.forEach(function (l) {
        html +=
          '<text x="' + l.x + '" y="' + l.y + '" text-anchor="middle" class="pzlab">' + l.text + "</text>";
      });
      svg.innerHTML = html;
      this.cells = Array.prototype.slice.call(svg.querySelectorAll("polygon"));
      const self = this;
      let down = false;
      function paintAt(e) {
        const t = document.elementFromPoint(e.clientX, e.clientY);
        if (t && t.dataset && t.dataset.i !== undefined) self.cb.onPaint(+t.dataset.i);
      }
      svg.addEventListener("pointerdown", function (e) {
        down = true;
        self.cb.onStroke();
        paintAt(e);
        try {
          svg.setPointerCapture(e.pointerId);
        } catch (err) {}
      });
      svg.addEventListener("pointermove", function (e) {
        if (down) paintAt(e);
      });
      const end = function () {
        down = false;
      };
      svg.addEventListener("pointerup", end);
      svg.addEventListener("pointercancel", end);
    }
    render(state) {
      const f = pzColorOf(this.kind),
        marks = this.marks;
      this.cells.forEach(function (c, i) {
        c.style.fill = f(state[i]);
        c.classList.toggle("mk", marks.has(i));
      });
    }
    mark(list) {
      this.marks = new Set(list || []);
    }
  }

  function pzChip(kind, m) {
    const base = m.replace("'", "");
    const prime = m.length > 1 && m.charAt(m.length - 1) === "'";
    const info = E.pzInfo(kind);
    const mv = info.moves.filter(function (x) {
      return x.name === base;
    })[0];
    const lab = mv.tip ? "tip" : prime ? "counter" : "clockwise";
    return miniPuzzle(kind, mv.members, 38) + "<span>" + m + "</span><small>" + lab + "</small>";
  }
  function pzWords(kind, m) {
    const base = m.replace("'", "");
    const prime = m.length > 1 && m.charAt(m.length - 1) === "'";
    const info = E.pzInfo(kind);
    const mv = info.moves.filter(function (x) {
      return x.name === base;
    })[0];
    const v = base.toUpperCase();
    return (
      (mv.tip ? "Turn only the tip at corner " : "Turn the layer at corner ") +
      v +
      (prime ? " counterclockwise" : " clockwise") +
      ", looking at that corner"
    );
  }

  function buildPuzzlePage(kind) {
    const root = $("tab-" + kind);
    const names = PZ_MOVES[kind];
    root.innerHTML =
      '<h2 class="sec">Solver</h2>' +
      '<div class="view"><div class="netbox"><svg id="' +
      kind +
      '-net"></svg></div><div class="stage pzst" id="' +
      kind +
      '-stage"><svg id="' +
      kind +
      '-svg"></svg></div></div>' +
      '<div class="low">' +
      '<div id="' +
      kind +
      '-edit">' +
      '<div class="row" style="gap:36px"><div class="palette" id="' +
      kind +
      '-pal"></div><div class="mvpad" id="' +
      kind +
      '-pad"></div></div>' +
      '<div class="row"><button class="btn" id="' +
      kind +
      '-blank">Clear</button><button class="btn" id="' +
      kind +
      '-reset">Reset</button><button class="btn" id="' +
      kind +
      '-scr">Scramble</button><button class="btn dis" id="' +
      kind +
      '-undo">Undo</button><button class="btn primary" id="' +
      kind +
      '-solve">Solve</button></div>' +
      "</div>" +
      '<div id="' +
      kind +
      '-sol" hidden><div class="soltitle" id="' +
      kind +
      '-soltitle"></div><div class="chips" id="' +
      kind +
      '-chips"></div><div id="' +
      kind +
      '-player"></div><button class="btn primary" id="' +
      kind +
      '-back">Back</button></div>' +
      '<div class="err" id="' +
      kind +
      '-msg"></div>' +
      "</div>" +
      '<h2 class="sec">Play</h2>' +
      '<div class="view1"><div class="stage pzst" id="' +
      kind +
      '-pstage"><svg id="' +
      kind +
      '-psvg"></svg></div></div>' +
      '<div class="low">' +
      '<div class="mvpad centered" id="' +
      kind +
      '-ppad"></div>' +
      '<div class="row"><button class="btn primary" id="' +
      kind +
      '-pgo">Scramble</button><button class="btn" id="' +
      kind +
      '-preset">Solved</button><button class="btn" id="' +
      kind +
      '-psend">To solver</button></div>' +
      "</div>";

    const info = E.pzInfo(kind);
    const colorOf = pzColorOf(kind);
    const view = new PolyView(kind, $(kind + "-svg"));
    const pview = new PolyView(kind, $(kind + "-psvg"));
    view.onChange = function (s) {
      net.render(s);
    };
    const msg = $(kind + "-msg");
    let st = info.home.slice(),
      color = 0,
      mode = "edit";
    const hist = [];
    function updUndo() {
      $(kind + "-undo").classList.toggle("dis", !hist.length);
    }
    const net = new PolyNet(kind, $(kind + "-net"), {
      onStroke: function () {
        if (view.busy || mode !== "edit") return;
        hist.push(st.slice());
        updUndo();
        net.mark([]);
      },
      onPaint: function (i) {
        if (view.busy || mode !== "edit") return;
        if (st[i] === color) return;
        st[i] = color;
        net.render(st);
        view.setState(st);
      },
    });
    function sync() {
      net.render(st);
      view.setState(st);
    }
    const pal = $(kind + "-pal");
    function buildPal() {
      pal.innerHTML = "";
      for (let c = 0; c < info.colorCount; c++) {
        const b = el("div", "pc" + (c === color ? " on" : ""));
        b.style.background = pzColors(kind)[c];
        b.onclick = function () {
          color = c;
          Array.prototype.forEach.call(pal.children, function (x) {
            x.classList.toggle("on", x === b);
          });
        };
        pal.appendChild(b);
      }
    }
    buildPal();
    const pad = $(kind + "-pad");
    [
      names,
      names.map(function (n) {
        return n + "'";
      }),
    ].forEach(function (row) {
      const r = el("div", "mvrow");
      row.forEach(function (m) {
        const b = el("button", "mv");
        b.textContent = m;
        b.onclick = function () {
          if (mode !== "edit" || view.busy) return;
          say(msg, "");
          hist.push(st.slice());
          updUndo();
          net.mark([]);
          view.move(m, 190).then(function () {
            st = view.state.slice();
            net.render(st);
          });
        };
        r.appendChild(b);
      });
      pad.appendChild(r);
    });
    $(kind + "-blank").onclick = function () {
      if (mode !== "edit" || view.busy) return;
      hist.push(st.slice());
      updUndo();
      st = st.map(function () {
        return -1;
      });
      net.mark([]);
      say(msg, "");
      sync();
    };
    $(kind + "-reset").onclick = function () {
      if (mode !== "edit" || view.busy) return;
      hist.push(st.slice());
      updUndo();
      st = info.home.slice();
      net.mark([]);
      say(msg, "");
      sync();
    };
    $(kind + "-scr").onclick = async function () {
      if (mode !== "edit" || view.busy) return;
      const r = await callEngine("pzScramble", [kind, kind === "skewb" ? 14 : 12]);
      hist.push(st.slice());
      updUndo();
      st = r.state.slice();
      net.mark([]);
      say(msg, "");
      sync();
    };
    $(kind + "-undo").onclick = function () {
      if (mode !== "edit" || view.busy || !hist.length) return;
      st = hist.pop();
      updUndo();
      net.mark([]);
      say(msg, "");
      sync();
    };

    const adapter = {
      apply: function (s, m) {
        return E.pzApply(kind, s, m);
      },
      invert: function (m) {
        return m.charAt(m.length - 1) === "'" ? m.slice(0, -1) : m + "'";
      },
      chip: function (m) {
        return pzChip(kind, m);
      },
      words: function (m) {
        return pzWords(kind, m);
      },
      tag: function (t) {
        return null;
      },
      adv: function (t, m) {
        return null;
      },
      box: kind + "-chips",
    };
    const player = makePlayer(
      kind,
      view,
      function () {
        return kind;
      },
      adapter,
    );
    const prow = $(kind + "-player").querySelector(".row");
    prow.insertBefore($(kind + "-back"), prow.firstChild);
    function enter(moves, start) {
      mode = "sol";
      $(kind + "-edit").hidden = true;
      $(kind + "-sol").hidden = false;
      $(kind + "-soltitle").textContent = moves.length + " " + plural(moves.length);
      view.setState(start);
      player.load(moves, start, null);
    }
    let startKeep = null;
    $(kind + "-back").onclick = function () {
      const s = startKeep;
      mode = "edit";
      player.stop();
      player.clear();
      $(kind + "-sol").hidden = true;
      $(kind + "-edit").hidden = false;
      if (s) st = s.slice();
      sync();
    };
    $(kind + "-solve").onclick = async function () {
      if (mode !== "edit" || view.busy) return;
      say(msg, "");
      net.mark([]);
      net.render(st);
      if (st.indexOf(-1) >= 0) {
        say(msg, "Fill in every sticker first.");
        return;
      }
      const btn = $(kind + "-solve");
      btn.disabled = true;
      try {
        const d = await callEngine("pzDiagnose", [kind, st]);
        if (d) {
          say(msg, d.msg, "bad");
          net.mark(d.bad);
          net.render(st);
          btn.disabled = false;
          return;
        }
        const r = await callEngine("pzSolve", [kind, st]);
        if (!r.ok) {
          say(msg, r.error, "bad");
          btn.disabled = false;
          return;
        }
        if (!r.moves.length) {
          say(msg, "Already solved. Nothing to do.");
          btn.disabled = false;
          return;
        }
        startKeep = st.slice();
        enter(r.moves, st.slice());
      } catch (e) {
        say(msg, "Error: " + e.message, "bad");
      }
      btn.disabled = false;
    };

    const ppad = $(kind + "-ppad");
    [
      names,
      names.map(function (n) {
        return n + "'";
      }),
    ].forEach(function (row) {
      const r = el("div", "mvrow");
      row.forEach(function (m) {
        const b = el("button", "mv");
        b.textContent = m;
        const hi = function () {
          pview.setHighlight(pview.membersOf(m));
        };
        const lo = function () {
          pview.setHighlight(null);
        };
        b.onmouseenter = hi;
        b.onmouseleave = lo;
        b.onfocus = hi;
        b.onblur = lo;
        b.onpointerdown = hi;
        b.onclick = function () {
          hi();
          pview.move(m, 260).then(function () {
            pview.setHighlight(null);
          });
        };
        r.appendChild(b);
      });
      ppad.appendChild(r);
    });
    $(kind + "-pgo").onclick = async function () {
      const r = await callEngine("pzScramble", [kind, kind === "skewb" ? 14 : 12]);
      await pview.idle();
      await pview.setState(r.state);
    };
    $(kind + "-preset").onclick = function () {
      pview.setState(info.home);
    };
    $(kind + "-psend").onclick = function () {
      st = pview.state.slice();
      hist.length = 0;
      updUndo();
      net.mark([]);
      if (mode !== "edit") {
        mode = "edit";
        player.stop();
        player.clear();
        $(kind + "-sol").hidden = true;
        $(kind + "-edit").hidden = false;
      }
      sync();
      say(msg, "");
      root.querySelector(".sec").scrollIntoView({ behavior: "smooth", block: "start" });
    };
    sync();
    return {
      pause: function () {
        player.stop();
      },
      refresh: function () {
        buildPal();
        net.render(st);
        view.render();
        pview.render();
      },
    };
  }

  const PUZ_LABEL = {
    mirror: "Mirror",
    2: "2×2",
    3: "3×3",
    4: "4×4",
    pyra: "Pyraminx",
    skewb: "Skewb",
    rem: "Rem-Level",
  };
  const FACE_NAMES = {
    cube: ["Top", "Right", "Front", "Bottom", "Left", "Back"],
    pyra: ["Front", "Left", "Right", "Bottom"],
  };
  const ACCENTS = ["#de6a00", "#1f6feb", "#2e9e4f", "#d62b36", "#7c4dff", "#d6336c"];
  const DEFAULT_COLORS = { cube: COLORS.slice(), pyra: PYRA_COLORS.slice() };

  function darken(hex, k) {
    const n = parseInt(hex.slice(1), 16),
      r = (n >> 16) & 255,
      g = (n >> 8) & 255,
      b = n & 255;
    const f = function (v) {
      return Math.round(v * (1 - k))
        .toString(16)
        .padStart(2, "0");
    };
    return "#" + f(r) + f(g) + f(b);
  }
  function lsGet(k) {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  }
  function lsSet(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch (e) {}
  }
  function applyAccent(hex) {
    document.documentElement.style.setProperty("--accent", hex);
    document.documentElement.style.setProperty("--accent-d", darken(hex, 0.14));
  }
  function loadSavedColors() {
    const a = lsGet("ob-accent");
    if (a && /^#[0-9a-f]{6}$/i.test(a)) applyAccent(a);
    [
      ["ob-colors-cube", COLORS],
      ["ob-colors-pyra", PYRA_COLORS],
    ].forEach(function (p) {
      const raw = lsGet(p[0]);
      if (!raw) return;
      try {
        const arr = JSON.parse(raw);
        if (
          Array.isArray(arr) &&
          arr.length === p[1].length &&
          arr.every(function (x) {
            return /^#[0-9a-f]{6}$/i.test(x);
          })
        ) {
          arr.forEach(function (x, i) {
            p[1][i] = x;
          });
        }
      } catch (e) {}
    });
  }
  loadSavedColors();

  const MIR_SIZE = [0.5, 0.74, 0.98];
  const MIR_COLORS = [
    ["Silver", "#c3c8d0"],
    ["Gold", "#d9b13b"],
    ["Blue", "#4d8fe8"],
    ["Green", "#43b86a"],
    ["Rose", "#e08aa0"],
    ["Black", "#4a4f58"],
  ];
  function applyMirrorColor(hex) {
    const n = parseInt(hex.slice(1), 16),
      r = (n >> 16) & 255,
      g = (n >> 8) & 255,
      b = n & 255;
    const mix = function (c, t, k) {
      return Math.round(c + (t - c) * k);
    };
    const hx = function (a, b2, c) {
      return (
        "#" +
        [a, b2, c]
          .map(function (v) {
            return v.toString(16).padStart(2, "0");
          })
          .join("")
      );
    };
    const root = document.documentElement.style;
    root.setProperty("--mir-a", hx(mix(r, 255, 0.62), mix(g, 255, 0.62), mix(b, 255, 0.62)));
    root.setProperty("--mir-b", hex);
    root.setProperty("--mir-c", hx(mix(r, 0, 0.42), mix(g, 0, 0.42), mix(b, 0, 0.42)));
  }
  (function () {
    const saved = lsGet("ob-mirror");
    applyMirrorColor(/^#[0-9a-f]{6}$/i.test(saved || "") ? saved : MIR_COLORS[0][1]);
  })();

  function mirrorSkin(getMode) {
    return function (view) {
      const colour = getMode() === "colour";
      const ob = colour ? E.mirObs(view.state) : view.state;
      for (let i = 0; i < view.g.total; i++) {
        const v = ob[i],
          cell = view.cells[i],
          st = view.sts[i];
        let mi = cell._mi;
        if (!mi) {
          mi = el("i", "mi");
          cell.appendChild(mi);
          cell._mi = mi;
        }
        if (v < 0) {
          cell.style.background = BLANK;
          mi.style.display = "none";
          st.style.background = BLANK;
          st.style.inset = "6%";
        } else {
          const ins =
            ((1 - MIR_SIZE[v % 3]) / 2) * 100 + "% " + ((1 - MIR_SIZE[Math.floor(v / 3)]) / 2) * 100 + "%";
          cell.style.background = "";
          mi.style.display = "";
          mi.style.inset = ins;
          st.style.background = "";
          st.style.inset = ins;
        }
      }
    };
  }

  function buildMirrorPage() {
    const root = $("tab-mirror");
    root.innerHTML =
      '<h2 class="sec">Solver</h2>' +
      '<div class="view"><div class="netbox" id="mir-net"></div><div class="stage" id="mir-stage"></div></div>' +
      '<div class="low">' +
      '<div id="mir-edit">' +
      '<div class="row"><div class="palette mpal" id="mir-pal"></div></div>' +
      '<div class="row"><button class="btn" id="mir-blank">Clear</button><button class="btn" id="mir-reset">Reset</button><button class="btn" id="mir-scr">Scramble</button><button class="btn dis" id="mir-undo">Undo</button><button class="btn primary" id="mir-solve">Solve</button></div>' +
      "</div>" +
      '<div id="mir-sol" hidden><div class="soltitle" id="mir-soltitle"></div><div class="chips" id="mir-chips"></div><div id="mir-player"></div><button class="btn primary" id="mir-back">Back</button></div>' +
      '<div class="err" id="mir-msg"></div>' +
      "</div>" +
      '<h2 class="sec">Play</h2>' +
      '<div class="view"><div class="netbox" id="mp-net"></div><div class="stage" id="mp-stage"></div></div>' +
      '<div class="low">' +
      '<div class="mvpad centered" id="mp-pad"></div>' +
      '<div class="row"><button class="btn primary" id="mp-go">Scramble</button><button class="btn" id="mp-reset">Solved</button><button class="btn" id="mp-send">To solver</button></div>' +
      '<div class="row mcols" id="mp-cols"></div>' +
      '<div class="err" id="mp-msg"></div>' +
      "</div>";

    let mode = "edit",
      cls = 0,
      keep = null;
    const hist = [];
    const msg = $("mir-msg");
    const view = new CubeView({
      netEl: $("mir-net"),
      stageEl: $("mir-stage"),
      N: 3,
      editable: true,
      onStroke: function () {
        if (view.busy || mode !== "edit") return;
        view.clearMarks();
        hist.push(view.state.slice());
        updUndo();
      },
      onPaint: function (i) {
        if (view.busy || mode !== "edit") return;
        if (i % 9 === 4) return;
        view.state[i] = cls;
        view.render();
      },
    });
    view.setEditable(true);
    view.skin = mirrorSkin(function () {
      return mode === "sol" ? "colour" : "edit";
    });
    const solvedObs = E.mirSolvedObs.slice();
    view.state = solvedObs.slice();
    view.render();

    function updUndo() {
      $("mir-undo").classList.toggle("dis", !hist.length);
    }
    const pal = $("mir-pal");
    for (let h = 0; h < 3; h++) {
      for (let w = 0; w < 3; w++) {
        const v = w * 3 + h;
        const b = el("div", "pc msw" + (v === cls ? " on" : ""));
        const r = el("i", "");
        r.style.width = MIR_SIZE[w] * 100 + "%";
        r.style.height = MIR_SIZE[h] * 100 + "%";
        b.appendChild(r);
        b.onclick = function () {
          cls = v;
          Array.prototype.forEach.call(pal.children, function (x) {
            x.classList.toggle("on", x === b);
          });
        };
        pal.appendChild(b);
      }
    }

    const adapter = {
      apply: function (s, m) {
        return E.applyMoves(3, s, m);
      },
      invert: function (m) {
        return E.invertMove(m);
      },
      chip: function (m) {
        return chipHTML(m, 3);
      },
      words: function (m) {
        return moveWords(m);
      },
      box: "mir-chips",
    };
    const player = makePlayer(
      "mir",
      view,
      function () {
        return 3;
      },
      adapter,
    );
    const prow = $("mir-player").querySelector(".row");
    prow.insertBefore($("mir-back"), prow.firstChild);

    $("mir-blank").onclick = function () {
      if (mode !== "edit" || view.busy) return;
      hist.push(view.state.slice());
      updUndo();
      view.clearMarks();
      say(msg, "");
      view.state = view.state.map(function (v, i) {
        return i % 9 === 4 ? 4 : -1;
      });
      view.render();
    };
    $("mir-reset").onclick = function () {
      if (mode !== "edit" || view.busy) return;
      hist.push(view.state.slice());
      updUndo();
      view.clearMarks();
      say(msg, "");
      view.state = solvedObs.slice();
      view.render();
    };
    $("mir-scr").onclick = async function () {
      if (mode !== "edit" || view.busy) return;
      const r = await callEngine("scramble", [3, 25]);
      hist.push(view.state.slice());
      updUndo();
      view.clearMarks();
      say(msg, "");
      view.state = E.mirObs(E.applyMoves(3, E.solvedState(3), r.alg));
      view.render();
    };
    $("mir-undo").onclick = function () {
      if (mode !== "edit" || view.busy || !hist.length) return;
      view.clearMarks();
      say(msg, "");
      view.state = hist.pop();
      updUndo();
      view.render();
    };
    function leave() {
      mode = "edit";
      player.stop();
      player.clear();
      $("mir-sol").hidden = true;
      $("mir-edit").hidden = false;
      if (keep) {
        view.state = keep.slice();
        view.render();
      }
    }
    $("mir-back").onclick = leave;
    $("mir-solve").onclick = async function () {
      if (mode !== "edit" || view.busy) return;
      say(msg, "");
      view.clearMarks();
      const ob = view.state.slice();
      if (
        ob.some(function (v) {
          return v < 0;
        })
      ) {
        say(msg, "Fill in every sticker first.");
        return;
      }
      if (ob.join() === solvedObs.join()) {
        say(msg, "The cube is already solved", "ok");
        return;
      }
      const btn = $("mir-solve");
      btn.disabled = true;
      try {
        const r = await callEngine("mirSolve", [ob]);
        if (!r.ok) {
          if (r.kind === "shape") {
            say(msg, "These sizes do not fit those places on the cube. Check the marked stickers.", "bad");
            view.mark(r.bad);
          } else if (r.kind === "limit") {
            say(msg, "This cube took too long to work out. Check the sizes and try again.", "bad");
          } else {
            say(msg, "These sizes cannot come from a real cube. Check the sizes again.", "bad");
          }
        } else if (!r.moves.length) {
          say(msg, "The cube is already solved", "ok");
        } else {
          keep = ob.slice();
          mode = "sol";
          $("mir-edit").hidden = true;
          $("mir-sol").hidden = false;
          $("mir-soltitle").textContent = r.moves.length + " " + plural(r.moves.length);
          view.state = r.start.slice();
          view.render();
          player.load(r.moves, r.start, null);
        }
      } catch (e) {
        say(msg, "Error: " + e.message, "bad");
      }
      btn.disabled = false;
    };

    const pview = new CubeView({ netEl: $("mp-net"), stageEl: $("mp-stage"), N: 3, editable: false });
    pview.skin = mirrorSkin(function () {
      return "colour";
    });
    pview.render();
    const pmsg = $("mp-msg");
    function cellsOf(m) {
      const d = E.movePerm(3, toEng(m)),
        r = [];
      for (let i = 0; i < d.length; i++) if (d[i] !== i) r.push(i);
      return r;
    }
    const pad = $("mp-pad");
    [
      ["F", "R", "U", "B", "L", "D"],
      ["F'", "R'", "U'", "B'", "L'", "D'"],
    ].forEach(function (row) {
      const r = el("div", "mvrow");
      row.forEach(function (m) {
        const b = el("button", "mv");
        b.textContent = m;
        const on = function () {
          if (!pview.busy) pview.hl(cellsOf(m));
        };
        const off = function () {
          if (!pview.busy) pview.clearPick();
        };
        b.onmouseenter = on;
        b.onmouseleave = off;
        b.onfocus = on;
        b.onblur = off;
        b.onclick = function () {
          if (pview.busy) return;
          const cells = cellsOf(m);
          pview.move(m, 260);
          pview.hl(cells);
          pview.idle().then(function () {
            pview.clearPick();
          });
        };
        r.appendChild(b);
      });
      pad.appendChild(r);
    });
    $("mp-go").onclick = async function () {
      if (pview.busy) return;
      const r = await callEngine("scramble", [3, 25]);
      await pview.idle();
      pview.setState(E.applyMoves(3, E.solvedState(3), r.alg));
    };
    $("mp-reset").onclick = function () {
      if (pview.busy) return;
      pview.setState(E.solvedState(3));
    };
    $("mp-send").onclick = async function () {
      await pview.idle();
      if (mode !== "edit") leave();
      view.clearMarks();
      view.state = E.mirObs(pview.state);
      hist.length = 0;
      updUndo();
      view.render();
      say(msg, "");
      root.querySelector(".sec").scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const cols = $("mp-cols");
    const sw = el("div", "msws");
    MIR_COLORS.forEach(function (c) {
      const b = el("button", "msw2");
      b.style.setProperty("--c", c[1]);
      b.title = c[0];
      b.setAttribute("aria-label", c[0]);
      b.onclick = function () {
        applyMirrorColor(c[1]);
        lsSet("ob-mirror", c[1]);
        custom.value = c[1];
      };
      sw.appendChild(b);
    });
    const lab = el("label", "mcustom");
    lab.title = "Custom colour";
    const custom = document.createElement("input");
    custom.type = "color";
    custom.value = (lsGet("ob-mirror") || MIR_COLORS[0][1]).toLowerCase();
    custom.oninput = function () {
      applyMirrorColor(custom.value);
      lsSet("ob-mirror", custom.value);
    };
    lab.appendChild(custom);
    const title = el("span", "mtitle");
    title.textContent = "Cube colour";
    cols.appendChild(title);
    cols.appendChild(sw);
    cols.appendChild(lab);

    return {
      pause: function () {
        player.stop();
      },
      refresh: function () {
        view.render();
        pview.render();
      },
    };
  }

  function saveTheme(t) {
    try {
      document.cookie = "theme=" + t + "; max-age=31536000; path=/; SameSite=Lax";
    } catch (e) {}
    try {
      localStorage.setItem("theme", t);
    } catch (e) {}
  }
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    $("theme").setAttribute("aria-checked", t === "dark" ? "true" : "false");
  }
  applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");
  $("theme").onclick = function () {
    const t = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(t);
    saveTheme(t);
  };

  let curTab = "solver",
    curP = "3";
  const ICONS = {
    mirror: "6-icon.png",
    2: "icon.png",
    3: "1-icon.png",
    4: "2-icon.png",
    pyra: "4-icon.png",
    skewb: "5-icon.png",
    rem: "3-icon.png",
  };
  function updKnob() {
    const cube = curP === "2" || curP === "3" || curP === "4";
    $("theme").setAttribute("data-n", cube ? curP : "3");
    const f = $("fav");
    if (f) {
      const file = ICONS[curP];
      if (f.getAttribute("href") !== file) {
        f.setAttribute("href", file);
        f.setAttribute("type", "image/png");
      }
    }
    Colors.icon();
  }
  const PzPages = { pyra: null, skewb: null, mirror: null };
  function showPuzzle(p) {
    curP = p;
    curTab = p === "rem" ? "rem" : p === "pyra" || p === "skewb" || p === "mirror" ? "pz" : "solver";
    Array.prototype.forEach.call($("tabs").children, function (b) {
      b.classList.toggle("on", b.dataset.p === p);
    });
    const cube = curTab === "solver";
    $("tab-solver").classList.toggle("on", cube);
    $("tab-scrambler").classList.toggle("on", cube);
    $("tab-pyra").classList.toggle("on", p === "pyra");
    $("tab-skewb").classList.toggle("on", p === "skewb");
    $("tab-mirror").classList.toggle("on", p === "mirror");
    $("tab-rem").classList.toggle("on", p === "rem");
    $("timer").hidden = p === "rem";
    Solver.pause();
    Scr.pause();
    Rem.pause();
    if (PzPages.pyra) PzPages.pyra.pause();
    if (PzPages.skewb) PzPages.skewb.pause();
    if (PzPages.mirror) PzPages.mirror.pause();
    if (cube) {
      Solver.setSize(+p);
      Scr.setSize(+p);
    }
    Timer.setPuzzle(p);
    updKnob();
    lsSet("ob-puz", p);
  }
  $("tabs").onclick = function (e) {
    const b = e.target.closest("button");
    if (b) showPuzzle(b.dataset.p);
  };

  const Solver = (function () {
    let N = 3,
      color = 0,
      mode = "edit",
      solving = false;
    const hist = [];
    const view = new CubeView({
      netEl: $("s-net"),
      stageEl: $("s-stage"),
      N: 3,
      editable: true,
      onStroke: function () {
        if (view.busy) return;
        view.clearMarks();
        hist.push({ snap: view.state.slice(), tag: cloneTag(view.tag) });
        updUndo();
      },
      onPaint: function (i) {
        if (view.busy || mode !== "edit") return;
        if (N === 3 && i % 9 === 4) return;
        view.state[i] = color;
        view.render();
      },
    });
    view.setEditable(true);
    const msg = $("s-msg");
    const player = makePlayer("s", view, function () {
      return N;
    });
    const prow = $("s-player").querySelector(".row");
    prow.insertBefore($("s-back"), prow.firstChild);
    const sizeSeg = segmented(
      $("s-size"),
      [
        { v: 2, label: "2×2" },
        { v: 3, label: "3×3" },
        { v: 4, label: "4×4" },
      ],
      3,
      function (v) {
        setN(v);
      },
    );
    const pal = $("s-pal");
    [0, 1, 2, 3, 4, 5].forEach(function (cc) {
      const b = el("div", "pc" + (cc === 0 ? " on" : ""));
      b.style.background = COLORS[cc];
      b.onclick = function () {
        color = cc;
        Array.prototype.forEach.call(pal.children, function (x) {
          x.classList.toggle("on", x === b);
        });
      };
      pal.appendChild(b);
    });
    [
      ["F", "R", "U", "B", "L", "D"],
      ["F'", "R'", "U'", "B'", "L'", "D'"],
    ].forEach(function (row, ri) {
      const box = $(ri ? "s-mv2" : "s-mv1");
      row.forEach(function (m) {
        const b = el("button", "mv");
        b.textContent = m;
        b.onclick = function () {
          doMove(m);
        };
        box.appendChild(b);
      });
    });
    [
      ["Fw", "Rw", "Uw", "Bw", "Lw", "Dw"],
      ["Fw'", "Rw'", "Uw'", "Bw'", "Lw'", "Dw'"],
    ].forEach(function (row, ri) {
      const box = $(ri ? "s-mv4" : "s-mv3");
      row.forEach(function (m) {
        const b = el("button", "mv");
        b.textContent = m;
        b.onclick = function () {
          doMove(toEng(m));
        };
        box.appendChild(b);
      });
    });
    function updUndo() {
      $("s-undo").classList.toggle("dis", !hist.length);
    }
    function doMove(m) {
      if (mode !== "edit") return;
      say(msg, "");
      hist.push({ mv: m });
      updUndo();
      view.move(m, 190);
    }
    function syncPad() {
      $("s-mv3").hidden = $("s-mv4").hidden = N !== 4;
      $("s-alg").placeholder = N === 4 ? "Algorithm, e.g. F Rw2 U'" : "Algorithm, e.g. F R2 U'";
    }
    function showLines(lines, head, atEnd) {
      msg.className = "err";
      msg.textContent = "";
      if (head) {
        const t = el("div");
        t.textContent = head;
        msg.appendChild(t);
      }
      lines.forEach(function (segs) {
        const ln = el("div");
        segs.forEach(function (g) {
          if (typeof g === "string") {
            ln.appendChild(document.createTextNode(g));
            return;
          }
          const b = el("button", "pbtn");
          b.type = "button";
          b.textContent = g.l;
          b.onclick = function () {
            Array.prototype.forEach.call(msg.querySelectorAll(".pbtn.on"), function (x) {
              x.classList.remove("on");
            });
            b.classList.add("on");
            if (atEnd) player.end();
            view.pick(g.c);
          };
          ln.appendChild(b);
        });
        msg.appendChild(ln);
      });
    }
    function showProblem(r) {
      showLines(r.items || [], "", false);
      if (r.bad && r.bad.length) view.mark(r.bad);
    }
    function setN(n) {
      if (mode !== "edit") exitSolution(true);
      N = n;
      view.setSize(n);
      hist.length = 0;
      updUndo();
      $("s-alg").value = "";
      say(msg, "");
      syncPad();
    }
    $("s-undo").onclick = function () {
      if (mode !== "edit" || view.busy || !hist.length) return;
      const e = hist.pop();
      updUndo();
      say(msg, "");
      if (e.mv) view.move(E.invertMove(e.mv), 160);
      else view.setState(e.snap, e.tag);
    };
    $("s-reset").onclick = function () {
      if (mode !== "edit" || view.busy) return;
      hist.push({ snap: view.state.slice(), tag: cloneTag(view.tag) });
      updUndo();
      say(msg, "");
      view.setState(E.solvedState(N));
    };
    $("s-blank").onclick = function () {
      if (mode !== "edit" || view.busy) return;
      hist.push({ snap: view.state.slice(), tag: cloneTag(view.tag) });
      updUndo();
      say(msg, "");
      const s = new Array(N * N * 6).fill(-1);
      if (N === 3) for (let f = 0; f < 6; f++) s[f * 9 + 4] = f;
      view.setState(s, view.tag);
    };
    function applyAlgText() {
      if (mode !== "edit") return;
      const r = E.parseAlg(N, $("s-alg").value);
      if (r.error) {
        say(msg, r.error);
        return;
      }
      if (!r.moves.length) return;
      r.moves.forEach(function (m) {
        hist.push({ mv: m });
      });
      updUndo();
      say(msg, "");
      view.seq(r.moves, 150);
    }
    $("s-algok").onclick = applyAlgText;
    $("s-alg").addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        applyAlgText();
      }
    });
    $("s-scr").onclick = async function () {
      if (mode !== "edit" || view.busy) return;
      const b = $("s-scr");
      b.disabled = true;
      say(msg, "");
      try {
        hist.push({ snap: view.state.slice(), tag: cloneTag(view.tag) });
        updUndo();
        if (
          view.state.some(function (v) {
            return v < 0;
          })
        )
          await view.setState(E.solvedState(N));
        const r = await callEngine("scramble", [N, N === 4 ? 40 : N === 3 ? 25 : 14]);
        $("s-alg").value = r.alg.map(disp).join(" ");
        await view.seq(r.alg, 60);
      } catch (e) {
        say(msg, "Error: " + e.message);
      }
      b.disabled = false;
    };
    let lastRun = null;
    function showNote(f) {
      const box = $("s-note");
      if (!f) {
        box.hidden = true;
        box.textContent = "";
        return;
      }
      const lines = [];
      if (f.sys.length)
        lines.push("Every quarter turn of " + f.sys.join(" and ") + " was turned the other way.");
      f.devs.forEach(function (d) {
        const k = "Move " + (d.i + 1) + " (" + disp(d.from) + ")";
        if (d.t === "flip") lines.push(k + " was turned the other way.");
        else if (d.t === "skip") lines.push(k + " was skipped.");
        else if (d.t === "face") lines.push(k + " was turned on the opposite face (" + disp(d.to) + ").");
        else lines.push(k + " was turned as " + disp(d.to) + ".");
      });
      box.textContent = "";
      const head = document.createElement("div");
      head.textContent =
        "This cube is not what the previous solution should have given. It matches exactly if:";
      box.appendChild(head);
      lines.forEach(function (t) {
        const e = document.createElement("div");
        e.textContent = t;
        box.appendChild(e);
      });
      box.hidden = false;
    }
    async function runSolve(s, tag) {
      if (solving) return;
      solving = true;
      const btn = $("s-solve");
      btn.disabled = true;
      say(msg, "Searching for a solution", "plain");
      await view.idle();
      view.clearMarks();
      if (mode === "sol") view.setState(s.slice(), cloneTag(tag));
      try {
        let found = null;
        if (lastRun && lastRun.N === N) {
          try {
            found = await callEngine("explain", [N, lastRun.start, lastRun.moves, s]);
          } catch (e) {
            found = null;
          }
        }
        const r = await callEngine("solve", [N, s, "good"]);
        if (r.ok && r.moves && r.moves.length) lastRun = { N: N, start: s.slice(), moves: r.moves.slice() };
        showNote(found);
        if (!r.ok) {
          if (r.items && r.items.length) showProblem(r);
          else say(msg, r.error);
        } else if (!r.moves.length) {
          if (r.leftover && r.leftover.length) {
            showLines(
              r.leftover,
              "No moves are needed, but one piece is wrong. Put it in place by hand:",
              false,
            );
          } else say(msg, "The cube is already solved", "ok");
        } else {
          enterSolution(s, tag, r.moves);
          if (r.leftover && r.leftover.length) {
            showLines(
              r.leftover,
              "After the last move one piece will still be wrong. Put it in place by hand:",
              true,
            );
          }
        }
      } catch (e) {
        say(msg, "Solver error: " + e.message);
      }
      btn.disabled = false;
      solving = false;
    }
    $("s-solve").onclick = async function () {
      if (mode !== "edit" || solving) return;
      await view.idle();
      runSolve(view.state.slice(), cloneTag(view.tag));
    };
    function enterSolution(s, tag, moves) {
      mode = "sol";
      $("s-edit").hidden = true;
      $("s-sol").hidden = false;
      view.setEditable(false);
      $("s-soltitle").textContent = "Solution: " + moves.length + " " + plural(moves.length);
      player.load(moves, s, tag);
      say(msg, "");
    }
    function exitSolution(keepState) {
      player.stop();
      $("s-note").hidden = true;
      const s = player.start,
        t = player.startTag;
      mode = "edit";
      $("s-edit").hidden = false;
      $("s-sol").hidden = true;
      view.setEditable(true);
      if (!keepState && s) view.setState(s, t);
      player.clear();
      updUndo();
    }
    $("s-back").onclick = function () {
      exitSolution(false);
    };
    document.addEventListener("keydown", function (e) {
      if (curTab !== "solver" || mode !== "edit" || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT")) return;
      const k = e.key.toUpperCase();
      if ("FRUBLD".indexOf(k) < 0 || k.length !== 1) return;
      doMove(k + (e.shiftKey ? "'" : ""));
    });
    updUndo();
    return {
      pause: function () {
        player.stop();
      },
      setSize: function (n) {
        if (n === N) return;
        Array.prototype.forEach.call($("s-size").children, function (b) {
          if (b.dataset.v === String(n)) b.click();
        });
      },
      refresh: function () {
        Array.prototype.forEach.call(pal.children, function (b, i) {
          b.style.background = COLORS[i];
        });
        view.render();
      },
      load: function (n, state, tag) {
        if (mode !== "edit") exitSolution(true);
        if (n !== N) {
          N = n;
          view.setSize(n);
          sizeSeg.set(n);
          syncPad();
        }
        hist.length = 0;
        updUndo();
        view.setState(state, tag);
        say(msg, "");
      },
    };
  })();

  const Scr = (function () {
    let N = 3,
      busy = false;
    const SCRAMBLE_LEN = { 2: 14, 3: 25, 4: 40 };
    const view = new CubeView({ netEl: $("m-net"), stageEl: $("m-stage"), N: 3, editable: false });
    const msg = $("m-msg");
    segmented(
      $("m-size"),
      [
        { v: 2, label: "2×2" },
        { v: 3, label: "3×3" },
        { v: 4, label: "4×4" },
      ],
      3,
      function (v) {
        N = v;
        view.setSize(v);
        buildPad();
      },
    );
    const pad = $("m-pad");
    function cellsOf(m) {
      const d = E.movePerm(N, toEng(m)),
        r = [];
      for (let i = 0; i < d.length; i++) if (d[i] !== i) r.push(i);
      return r;
    }
    function buildPad() {
      pad.innerHTML = "";
      const rows = [
        ["F", "R", "U", "B", "L", "D"],
        ["F'", "R'", "U'", "B'", "L'", "D'"],
      ];
      if (N === 4) {
        rows.push(["Fw", "Rw", "Uw", "Bw", "Lw", "Dw"]);
        rows.push(["Fw'", "Rw'", "Uw'", "Bw'", "Lw'", "Dw'"]);
      }
      rows.forEach(function (row) {
        const r = el("div", "mvrow");
        row.forEach(function (m) {
          const b = el("button", "mv");
          b.textContent = m;
          const on = function () {
            if (!view.busy) view.hl(cellsOf(m));
          };
          const off = function () {
            if (!view.busy) view.clearPick();
          };
          b.onmouseenter = on;
          b.onmouseleave = off;
          b.onfocus = on;
          b.onblur = off;
          b.onclick = function () {
            if (view.busy) return;
            const cells = cellsOf(m);
            say(msg, "");
            view.move(toEng(m), 260);
            view.hl(cells);
            view.idle().then(function () {
              view.clearPick();
            });
          };
          r.appendChild(b);
        });
        pad.appendChild(r);
      });
    }
    buildPad();
    $("m-go").onclick = async function () {
      if (busy) return;
      busy = true;
      $("m-go").disabled = true;
      say(msg, "");
      try {
        const r = await callEngine("scramble", [N, SCRAMBLE_LEN[N]]);
        await view.idle();
        view.setState(E.applyMoves(N, E.solvedState(N), r.alg), advanceTag(N, view.defaultTag(), r.alg));
      } catch (e) {
        say(msg, "Error: " + e.message);
      }
      busy = false;
      $("m-go").disabled = false;
    };
    $("m-reset").onclick = function () {
      if (busy) return;
      view.setState(E.solvedState(N));
    };
    $("m-send").onclick = async function () {
      await view.idle();
      Solver.load(N, view.state.slice(), cloneTag(view.tag));
      $("tab-solver").scrollIntoView({ behavior: "smooth", block: "start" });
    };
    return {
      pause: function () {},
      refresh: function () {
        view.render();
      },
      setSize: function (n) {
        if (n === N) return;
        Array.prototype.forEach.call($("m-size").children, function (b) {
          if (b.dataset.v === String(n)) b.click();
        });
      },
    };
  })();
  const Rem = (function () {
    const COL = [
      "#e0312d",
      "#62d416",
      "#fbbc15",
      "#27b3e8",
      "#ff7a1a",
      "#8e4bff",
      "#ff4da6",
      "#12cfa5",
      "#eef1f6",
      "#2f48d8",
    ];
    const TONES = [262, 330, 392, 494, 294, 370, 440, 523, 349, 415];
    const root = $("rl"),
      boardEl = $("rl-board"),
      centerEl = $("rl-center"),
      msgEl = $("rl-msg"),
      overEl = $("rl-over");
    const sN = $("rl-n"),
      sSp = $("rl-sp"),
      sLim = $("rl-lim"),
      sMs = $("rl-ms");
    let n = 4,
      tiles = [],
      phase = "idle",
      seq = [],
      pos = 0,
      mistakes = 0,
      run = 0,
      limTimer = 0,
      raf = 0,
      st = null,
      cfg = null,
      soundOn = true,
      limOn = false,
      ac = null;
    centerEl.innerHTML = LOGO;
    function lighten(hex, a) {
      const v = parseInt(hex.slice(1), 16),
        r = v >> 16,
        g = (v >> 8) & 255,
        b = v & 255;
      const m = function (c) {
        return Math.round(c + (255 - c) * a);
      };
      return "rgb(" + m(r) + "," + m(g) + "," + m(b) + ")";
    }
    function clipPoly(poly, f) {
      const out = [];
      for (let i = 0; i < poly.length; i++) {
        const A = poly[i],
          B = poly[(i + 1) % poly.length],
          fa = f(A),
          fb = f(B);
        if (fa >= 0) out.push(A);
        if (fa >= 0 !== fb >= 0) {
          const t = fa / (fa - fb);
          out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]);
        }
      }
      return out;
    }
    function tilePoints(cnt, k) {
      const a = (Math.PI * (180 + (k * 360) / cnt)) / 180,
        b = (Math.PI * (180 + ((k + 1) * 360) / cnt)) / 180;
      const d = 1.6 + 2.6,
        lo = 7.6,
        hi = 92.4;
      const ua = [Math.cos(a), Math.sin(a)],
        ub = [Math.cos(b), Math.sin(b)];
      let poly = [
        [lo, lo],
        [hi, lo],
        [hi, hi],
        [lo, hi],
      ];
      poly = clipPoly(poly, function (p) {
        return ua[0] * (p[1] - 50) - ua[1] * (p[0] - 50) - d;
      });
      poly = clipPoly(poly, function (p) {
        return -(ub[0] * (p[1] - 50) - ub[1] * (p[0] - 50)) - d;
      });
      return poly;
    }
    function build() {
      const parts = [
        '<svg viewBox="0 0 100 100"><defs><linearGradient id="rlg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="100" height="100" rx="10" class="rl-frame"/>',
      ];
      for (let k = 0; k < n; k++) {
        const pts = tilePoints(n, k)
          .map(function (p) {
            return p[0].toFixed(2) + "," + p[1].toFixed(2);
          })
          .join(" ");
        parts.push(
          '<g class="rl-tile" data-i="' +
            k +
            '" style="--lit:' +
            lighten(COL[k], 0.55) +
            '"><polygon class="b" points="' +
            pts +
            '" fill="' +
            COL[k] +
            '" stroke="' +
            COL[k] +
            '" stroke-width="5.2" stroke-linejoin="round"/><polygon class="s" points="' +
            pts +
            '" fill="url(#rlg)" stroke="url(#rlg)" stroke-width="5.2" stroke-linejoin="round" pointer-events="none"/></g>',
        );
      }
      parts.push('<rect x="27" y="27" width="46" height="46" rx="7" class="rl-frame"/></svg>');
      boardEl.innerHTML = parts.join("");
      tiles = Array.prototype.slice.call(boardEl.querySelectorAll(".rl-tile"));
    }
    function tone(freq, ms, type, gain) {
      if (!soundOn) return;
      try {
        if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
        if (ac.state === "suspended") ac.resume();
        const o = ac.createOscillator(),
          g = ac.createGain(),
          t = ac.currentTime;
        o.type = type || "sine";
        o.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(gain || 0.18, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
        o.connect(g);
        g.connect(ac.destination);
        o.start(t);
        o.stop(t + ms / 1000 + 0.03);
      } catch (e) {}
    }
    function fmt(ms) {
      ms = Math.max(0, Math.floor(ms));
      const h = Math.floor(ms / 3600000),
        m = Math.floor(ms / 60000) % 60,
        s = Math.floor(ms / 1000) % 60,
        t = ms % 1000;
      const p2 = function (v) {
          return v < 10 ? "0" + v : "" + v;
        },
        p3 = function (v) {
          return v < 10 ? "00" + v : v < 100 ? "0" + v : "" + v;
        };
      if (h > 0) return h + ":" + p2(m) + ":" + p2(s) + "." + p3(t);
      if (m > 0) return m + ":" + p2(s) + "." + p3(t);
      return s + "." + p3(t);
    }
    function setMsg(t) {
      msgEl.textContent = t || "";
    }
    function flash(i, ms) {
      return new Promise(function (res) {
        const g = tiles[i];
        if (!g) {
          res();
          return;
        }
        g.classList.add("lit");
        tone(TONES[i], Math.max(ms, 120), "sine", 0.2);
        setTimeout(function () {
          g.classList.remove("lit");
          res();
        }, ms);
      });
    }
    function clearLim() {
      if (limTimer) {
        clearTimeout(limTimer);
        limTimer = 0;
      }
    }
    function armLim() {
      clearLim();
      if (cfg.lim > 0)
        limTimer = setTimeout(function () {
          fail("time");
        }, cfg.lim * 1000);
    }
    function hud() {
      $("rl-lvl").textContent = seq.length;
      $("rl-mis").textContent = mistakes + " / " + cfg.allowed;
    }
    function tick() {
      if (phase === "idle" || phase === "over") return;
      $("rl-time").textContent = fmt(performance.now() - st.t0);
      raf = requestAnimationFrame(tick);
    }
    function rnd() {
      return Math.floor(Math.random() * cfg.n);
    }
    async function playSeq(tok) {
      phase = "show";
      setMsg("Watch");
      clearLim();
      await sleep(550);
      const on = Math.max(120, cfg.speed * 700),
        gap = Math.max(70, cfg.speed * 300);
      for (let i = 0; i < seq.length; i++) {
        if (tok !== run) return;
        await flash(seq[i], on);
        await sleep(gap);
      }
      if (tok !== run) return;
      phase = "input";
      pos = 0;
      setMsg("Repeat");
      st.lastAt = performance.now();
      armLim();
    }
    function levelUp() {
      clearLim();
      phase = "wait";
      st.levelsDone++;
      seq.push(rnd());
      hud();
      setMsg("Level " + seq.length);
      const tok = ++run;
      setTimeout(function () {
        if (tok === run) playSeq(tok);
      }, 250);
    }
    function fail(reason) {
      if (phase !== "input") return;
      clearLim();
      phase = "wait";
      mistakes++;
      st.wrong++;
      hud();
      boardEl.classList.add("bad");
      setTimeout(function () {
        boardEl.classList.remove("bad");
      }, 350);
      tone(110, 380, "sawtooth", 0.16);
      if (mistakes > cfg.allowed) {
        over(reason);
        return;
      }
      setMsg(reason === "time" ? "Time is up" : "Wrong color");
      const tok = ++run;
      setTimeout(function () {
        if (tok === run) playSeq(tok);
      }, 800);
    }
    function answer(i) {
      const t = performance.now();
      st.presses++;
      if (i === seq[pos]) {
        st.correct++;
        const d = t - st.lastAt;
        st.respSum += d;
        st.respN++;
        if (d < st.fast) st.fast = d;
        st.lastAt = t;
        pos++;
        if (pos >= seq.length) levelUp();
        else armLim();
      } else fail("wrong");
    }
    function press(i) {
      if (phase === "idle") {
        flash(i, 200);
        return;
      }
      if (phase !== "input") return;
      flash(i, 200);
      answer(i);
    }
    function bestKey(c) {
      return "rl-best-" + c;
    }
    function getBest(c) {
      try {
        return +(localStorage.getItem(bestKey(c)) || 0);
      } catch (e) {
        return 0;
      }
    }
    function saveBest() {
      try {
        if (st.levelsDone > getBest(cfg.n)) localStorage.setItem(bestKey(cfg.n), String(st.levelsDone));
      } catch (e) {}
    }
    function showBest() {
      const b = getBest(+sN.value);
      $("rl-best").textContent = b ? "Best: " + b : "";
    }
    function rows() {
      const dur = st.tEnd - st.t0,
        acc = st.presses ? Math.round((st.correct * 1000) / st.presses) / 10 : 0;
      const res = { wrong: "Wrong color", time: "Time ran out", stop: "Stopped" }[st.reason];
      return [
        ["Ended by", res],
        ["Level reached", seq.length],
        ["Levels completed", st.levelsDone],
        ["Time", fmt(dur)],
        ["Presses", st.presses],
        ["Correct presses", st.correct],
        ["Mistakes", st.wrong],
        ["Accuracy", acc + "%"],
        ["Average answer", st.respN ? fmt(st.respSum / st.respN) : "none"],
        ["Fastest answer", st.respN ? fmt(st.fast) : "none"],
        ["Colors", cfg.n],
        ["Speed", cfg.speed.toFixed(2) + " s per color"],
        ["Answer time", cfg.lim ? cfg.lim + " s" : "Off"],
        ["Mistakes allowed", cfg.allowed],
      ];
    }
    function renderOver() {
      const rs = rows();
      overEl.innerHTML =
        '<div class="rl-card"><h2>Statistics</h2><dl>' +
        rs
          .map(function (r) {
            return "<div><dt>" + r[0] + "</dt><dd>" + r[1] + "</dd></div>";
          })
          .join("") +
        '</dl><div class="rl-btns"><button class="btn" id="rl-copy">Copy</button><button class="btn" id="rl-save">Download</button><button class="btn primary" id="rl-again">Play again</button></div></div>';
      const text =
        "Rem-Level\n" +
        rs
          .map(function (r) {
            return r[0] + ": " + r[1];
          })
          .join("\n");
      $("rl-save").onclick = function () {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
        a.download = "rem-level-statistics.txt";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () {
          URL.revokeObjectURL(a.href);
        }, 1000);
      };
      $("rl-copy").onclick = async function () {
        const ok = await copyText(text);
        $("rl-copy").textContent = ok ? "Copied" : "Error";
        setTimeout(function () {
          const b = $("rl-copy");
          if (b) b.textContent = "Copy";
        }, 1200);
      };
      $("rl-again").onclick = start;
    }
    function over(reason) {
      clearLim();
      run++;
      phase = "over";
      st.reason = reason;
      st.tEnd = performance.now();
      cancelAnimationFrame(raf);
      $("rl-time").textContent = fmt(st.tEnd - st.t0);
      saveBest();
      renderOver();
      showBest();
      setMsg("");
      root.classList.remove("play");
      root.classList.add("over");
    }
    function exit() {
      run++;
      phase = "idle";
      root.classList.remove("play", "over");
      document.body.classList.remove("rl-play");
      setMsg("");
    }
    function start() {
      if (phase === "show" || phase === "input" || phase === "wait") return;
      n = +sN.value;
      cfg = { n: n, speed: +sSp.value, lim: limOn ? +sLim.value : 0, allowed: +sMs.value };
      build();
      st = {
        t0: performance.now(),
        lastAt: 0,
        presses: 0,
        correct: 0,
        wrong: 0,
        levelsDone: 0,
        respSum: 0,
        respN: 0,
        fast: Infinity,
        reason: "",
        tEnd: 0,
      };
      seq = [rnd()];
      pos = 0;
      mistakes = 0;
      root.classList.remove("over");
      root.classList.add("play");
      document.body.classList.add("rl-play");
      hud();
      $("rl-time").textContent = fmt(0);
      phase = "wait";
      const tok = ++run;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
      playSeq(tok);
    }
    function stop() {
      if (phase === "show" || phase === "input" || phase === "wait") over("stop");
    }
    boardEl.addEventListener("pointerdown", function (e) {
      const g = e.target.closest && e.target.closest(".rl-tile");
      if (!g) return;
      e.preventDefault();
      press(+g.dataset.i);
    });
    centerEl.onclick = function () {
      if (phase === "idle") start();
    };
    document.addEventListener("click", function (e) {
      if (phase !== "over" || !root.classList.contains("over")) return;
      if (performance.now() - st.tEnd < 500) return;
      if (e.target.closest && (e.target.closest(".rl-card") || e.target.closest(".modal"))) return;
      exit();
    });
    $("rl-start").onclick = start;
    $("rl-stop").onclick = stop;
    sN.oninput = function () {
      $("rl-nv").textContent = this.value;
      if (phase === "idle") {
        n = +this.value;
        build();
      }
      showBest();
    };
    sSp.oninput = function () {
      $("rl-spv").textContent = (+this.value).toFixed(2) + " s";
    };
    sMs.oninput = function () {
      $("rl-msv").textContent = this.value;
    };
    function updLim() {
      $("rl-limv").textContent = limOn ? sLim.value + " s" : "Off";
      sLim.disabled = !limOn;
    }
    sLim.oninput = updLim;
    segmented(
      $("rl-limseg"),
      [
        { v: 0, label: "Off" },
        { v: 1, label: "On" },
      ],
      0,
      function (v) {
        limOn = v === 1;
        updLim();
      },
    );
    segmented(
      $("rl-snd"),
      [
        { v: 1, label: "On" },
        { v: 0, label: "Off" },
      ],
      1,
      function (v) {
        soundOn = v === 1;
      },
    );
    document.addEventListener("keydown", function (e) {
      if (curTab !== "rem" || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      if (e.key === "Escape") {
        stop();
        return;
      }
      const k = "1234567890".indexOf(e.key);
      if (k >= 0 && k < n && e.key.length === 1) press(k);
    });
    build();
    showBest();
    updLim();
    return {
      pause: function () {
        if (phase === "idle") return;
        stop();
      },
    };
  })();
  const Timer = (function () {
    const root = $("timer");
    root.innerHTML =
      '<h2 class="sec">Timer</h2>' +
      '<div class="tm-card">' +
      '<div class="tm-main">' +
      '<div class="tm-head"><b id="tm-puz">3×3</b><span id="tm-state">Ready</span></div>' +
      '<button class="tm-face" id="tm-face" aria-label="Start or stop the timer"><span class="tm-time" id="tm-time">0.000</span><small id="tm-hint">Click or press Space to start</small></button>' +
      "</div>" +
      '<div class="tm-side">' +
      '<div class="tm-stats" id="tm-stats"></div>' +
      '<div class="tm-list" id="tm-list"></div>' +
      '<div class="row tm-btns"><button class="btn" id="tm-del">Delete last</button><button class="btn" id="tm-copy">Copy times</button><button class="btn" id="tm-reset">Reset records</button></div>' +
      "</div>" +
      "</div>";
    let puz = "3",
      times = [],
      t0 = 0,
      raf = 0,
      running = false,
      flash = "";
    const face = $("tm-face"),
      timeEl = $("tm-time"),
      hint = $("tm-hint"),
      stateEl = $("tm-state");
    function fmt(ms) {
      if (ms == null || !isFinite(ms)) return "-";
      const total = Math.floor(ms),
        msr = total % 1000,
        sec = Math.floor(total / 1000) % 60,
        min = Math.floor(total / 60000) % 60,
        h = Math.floor(total / 3600000);
      const m3 = String(msr).padStart(3, "0");
      if (h > 0)
        return h + ":" + String(min).padStart(2, "0") + ":" + String(sec).padStart(2, "0") + "." + m3;
      if (min > 0) return min + ":" + String(sec).padStart(2, "0") + "." + m3;
      return sec + "." + m3;
    }
    function key() {
      return "ob-times-" + puz;
    }
    function load() {
      times = [];
      const raw = lsGet(key());
      if (raw) {
        try {
          const a = JSON.parse(raw);
          if (Array.isArray(a))
            times = a.filter(function (x) {
              return typeof x === "number" && x > 0;
            });
        } catch (e) {}
      }
    }
    function save() {
      lsSet(key(), JSON.stringify(times.slice(-1000)));
    }
    function avg(list) {
      if (list.length < 3)
        return (
          list.reduce(function (a, b) {
            return a + b;
          }, 0) / list.length
        );
      const s = list.slice().sort(function (a, b) {
        return a - b;
      });
      s.shift();
      s.pop();
      return (
        s.reduce(function (a, b) {
          return a + b;
        }, 0) / s.length
      );
    }
    function lastAvg(n) {
      return times.length >= n ? avg(times.slice(-n)) : null;
    }
    function bestAvg(n) {
      if (times.length < n) return null;
      let b = Infinity;
      for (let i = 0; i + n <= times.length; i++) {
        const v = avg(times.slice(i, i + n));
        if (v < b) b = v;
      }
      return b;
    }
    function render() {
      const has = times.length > 0;
      const best = has ? Math.min.apply(null, times) : null;
      const worst = has ? Math.max.apply(null, times) : null;
      const mean = has
        ? times.reduce(function (a, b) {
            return a + b;
          }, 0) / times.length
        : null;
      const cells = [
        ["Best", fmt(best)],
        ["Worst", fmt(worst)],
        ["Mean", fmt(mean)],
        ["Solves", String(times.length)],
        ["Current ao5", fmt(lastAvg(5))],
        ["Best ao5", fmt(bestAvg(5))],
        ["Current ao12", fmt(lastAvg(12))],
        ["Best ao12", fmt(bestAvg(12))],
      ];
      $("tm-stats").innerHTML = cells
        .map(function (c) {
          return '<div class="tm-cell"><small>' + c[0] + "</small><b>" + c[1] + "</b></div>";
        })
        .join("");
      const recent = times.slice(-14).reverse();
      $("tm-list").innerHTML = recent.length
        ? recent
            .map(function (v, i) {
              const n = times.length - i;
              return (
                '<span class="tm-t' + (v === best ? " best" : "") + '"><i>' + n + "</i>" + fmt(v) + "</span>"
              );
            })
            .join("")
        : '<span class="tm-none">No solves yet for this puzzle</span>';
      ["tm-del", "tm-copy", "tm-reset"].forEach(function (id) {
        $(id).classList.toggle("dis", !has);
      });
      $("tm-puz").textContent = PUZ_LABEL[puz] || puz;
    }
    function tick() {
      timeEl.textContent = fmt(performance.now() - t0);
      if (running) raf = requestAnimationFrame(tick);
    }
    function start() {
      running = true;
      t0 = performance.now();
      flash = "";
      face.classList.add("run");
      stateEl.textContent = "Running";
      hint.textContent = "Click or press Space to stop";
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    }
    function stop() {
      if (!running) return;
      const dt = performance.now() - t0;
      running = false;
      cancelAnimationFrame(raf);
      face.classList.remove("run");
      const prevBest = times.length ? Math.min.apply(null, times) : Infinity;
      times.push(Math.round(dt));
      save();
      timeEl.textContent = fmt(Math.round(dt));
      const rec = Math.round(dt) < prevBest && times.length > 1;
      stateEl.textContent = rec ? "New best" : "Stopped";
      face.classList.toggle("rec", rec);
      hint.textContent = "Click or press Space for the next solve";
      render();
    }
    function abort() {
      if (!running) return;
      running = false;
      cancelAnimationFrame(raf);
      face.classList.remove("run");
      timeEl.textContent = "0.000";
      stateEl.textContent = "Ready";
      hint.textContent = "Click or press Space to start";
    }
    function toggle() {
      if (running) stop();
      else {
        face.classList.remove("rec");
        start();
      }
    }
    face.onclick = toggle;
    document.addEventListener("keydown", function (e) {
      if (e.code !== "Space" || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (curTab === "rem" || $("timer").hidden) return;
      const t = e.target;
      if (
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.tagName === "SELECT" ||
          t.tagName === "BUTTON")
      )
        return;
      e.preventDefault();
      toggle();
    });
    $("tm-del").onclick = function () {
      if (running || !times.length) return;
      times.pop();
      save();
      render();
    };
    $("tm-reset").onclick = function () {
      if (running || !times.length) return;
      if (!window.confirm("Delete all records for " + (PUZ_LABEL[puz] || puz) + "?")) return;
      times = [];
      save();
      render();
      timeEl.textContent = "0.000";
      stateEl.textContent = "Ready";
    };
    $("tm-copy").onclick = async function () {
      if (!times.length) return;
      const ok = await copyText(times.map(fmt).join("\n"));
      const b = $("tm-copy");
      b.textContent = ok ? "Copied" : "Error";
      setTimeout(function () {
        b.textContent = "Copy times";
      }, 1200);
    };
    load();
    render();
    return {
      setPuzzle: function (p) {
        if (p === puz) return;
        abort();
        puz = p;
        load();
        render();
        face.classList.remove("rec");
        timeEl.textContent = "0.000";
        stateEl.textContent = "Ready";
        hint.textContent = "Click or press Space to start";
      },
    };
  })();

  const Colors = (function () {
    const btn = $("cpill"),
      pop = $("cpop"),
      cc = $("cc");
    const faces = ["f", "r", "b", "l", "t", "d"];
    const POSES = [
      [0, 0],
      [0, -90],
      [0, -180],
      [0, -270],
      [-90, -360],
      [90, -360],
    ];
    let idx = 0,
      cycle = 0;
    function pose() {
      const p = POSES[idx];
      return "rotateX(" + p[0] + "deg) rotateY(" + (p[1] - 360 * cycle) + "deg)";
    }
    function paintFaces() {
      faces.forEach(function (f, i) {
        cc.querySelector("." + f).style.backgroundColor = ACCENTS[i];
      });
    }
    function setPose(animate) {
      if (!animate) cc.style.transition = "none";
      cc.style.transform = pose();
      if (!animate) {
        void cc.offsetWidth;
        cc.style.transition = "";
      }
    }
    function apply() {
      applyAccent(ACCENTS[idx]);
      lsSet("ob-accent", ACCENTS[idx]);
      lsSet("ob-accent-i", String(idx));
    }
    function init() {
      paintFaces();
      const saved = parseInt(lsGet("ob-accent-i"), 10);
      const savedHex = (lsGet("ob-accent") || "").toLowerCase();
      if (saved >= 0 && saved < 6 && ACCENTS[saved] === savedHex) idx = saved;
      setPose(false);
      applyAccent(ACCENTS[idx]);
    }
    function next() {
      idx += 1;
      if (idx > 5) {
        idx = 0;
        cycle += 1;
      }
      setPose(true);
      apply();
    }
    function kind() {
      return curP === "pyra" ? "pyra" : "cube";
    }
    function arr(k) {
      return k === "pyra" ? PYRA_COLORS : COLORS;
    }
    function refreshViews() {
      Solver.refresh();
      Scr.refresh();
      if (PzPages.pyra) PzPages.pyra.refresh();
      if (PzPages.skewb) PzPages.skewb.refresh();
    }
    function build() {
      const k = kind();
      const names = FACE_NAMES[k],
        list = arr(k);
      let html =
        '<div class="cp-sec"><b>' +
        (k === "pyra" ? "Pyraminx faces" : curP === "skewb" ? "Skewb faces" : "Cube faces") +
        '</b><div class="cp-faces">';
      list.forEach(function (c, i) {
        html +=
          '<label class="cp-f"><input type="color" data-i="' +
          i +
          '" value="' +
          c +
          '"><span>' +
          names[i] +
          "</span></label>";
      });
      html +=
        '</div></div><div class="row cp-btns"><button class="btn" id="cp-reset">Reset colours</button></div>';
      pop.innerHTML = html;
      Array.prototype.forEach.call(pop.querySelectorAll(".cp-f input"), function (inp) {
        inp.oninput = function () {
          const l = arr(k);
          l[+inp.dataset.i] = inp.value;
          lsSet(k === "pyra" ? "ob-colors-pyra" : "ob-colors-cube", JSON.stringify(l));
          refreshViews();
        };
      });
      $("cp-reset").onclick = function () {
        DEFAULT_COLORS.cube.forEach(function (c, i) {
          COLORS[i] = c;
        });
        DEFAULT_COLORS.pyra.forEach(function (c, i) {
          PYRA_COLORS[i] = c;
        });
        lsSet("ob-colors-cube", JSON.stringify(COLORS));
        lsSet("ob-colors-pyra", JSON.stringify(PYRA_COLORS));
        refreshViews();
        build();
      };
    }
    function openPop(v) {
      pop.hidden = !v;
      if (v) build();
    }
    let pressTimer = 0,
      longDone = false;
    btn.onpointerdown = function () {
      longDone = false;
      clearTimeout(pressTimer);
      pressTimer = setTimeout(function () {
        longDone = true;
        openPop(true);
      }, 550);
    };
    const cancel = function () {
      clearTimeout(pressTimer);
    };
    btn.onpointerup = cancel;
    btn.onpointerleave = cancel;
    btn.onpointercancel = cancel;
    btn.onclick = function (e) {
      e.stopPropagation();
      if (longDone) {
        longDone = false;
        return;
      }
      if (!pop.hidden) openPop(false);
      next();
    };
    btn.oncontextmenu = function (e) {
      e.preventDefault();
      openPop(pop.hidden);
    };
    pop.onclick = function (e) {
      e.stopPropagation();
    };
    document.addEventListener("click", function () {
      if (!pop.hidden) openPop(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !pop.hidden) openPop(false);
    });
    init();
    return {
      icon: function () {},
      rebuild: function () {},
    };
  })();

  setTimeout(function () {
    callEngine("pzWarmup", ["skewb"])
      .then(function () {
        return callEngine("pzWarmup", ["pyra"]);
      })
      .catch(function () {});
  }, 1200);
  PzPages.mirror = buildMirrorPage();
  PzPages.pyra = buildPuzzlePage("pyra");
  PzPages.skewb = buildPuzzlePage("skewb");
  (function () {
    const saved = lsGet("ob-puz");
    showPuzzle(saved && PUZ_LABEL[saved] ? saved : "3");
  })();
})();
