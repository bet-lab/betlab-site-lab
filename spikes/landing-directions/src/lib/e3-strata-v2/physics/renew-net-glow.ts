// The neighbourhood that shares its heat (`?geo=r`, renew-net-r.ts), on the same photograph and the same
// network, drawn so that the eye goes to the network first, without a heavier line or a stronger colour. Two
// ways, each its own version:
//
// - `?geo=x`, the ground set back and the network lit: the paving and the lawn round the buildings are laid
//   a tone lower and a little greyer (the buildings, the sky and the far town are left as they are), and the
//   two pipes show as fine threads of light, the warm one pale amber and the return pale cool, each with a
//   faint light spread on the ground round it, as if a little of it came up through the joints. The heat moves
//   along the warm thread in long dashes, brightest at their heads and fading back along their tails, so the
//   way it goes reads in a still;
// - `?geo=y`, the exchange put first: the network is drawn as r draws it, and where the most heat is going
//   now, from the buildings that give it to the ones that take it, a fine deep line runs along the warm lane
//   and slow pulses go over it, each a comet broad at its head and thinning along a long tail. As the season
//   turns, so does the way the heat goes, and the stressed part of the network goes with it.
//
// Everything lies on the photograph's ground and up its buildings' faces, and passes behind its buildings, as
// in r; no pulse reaches into a wall. Nothing floats, and the lawn is only shaded with the paving, never tinted.
import type { MakePainter, View } from "../scenes.js";
import { clamp, lensOf, type Lens } from "./depth-cam.js";
import {
  BUILDINGS,
  CAM,
  CROP,
  CYCLE,
  FLOW,
  GROUND,
  LAWN_I,
  N,
  NSEC,
  PATH_LEN,
  REACH,
  RING,
  RING_LEN,
  RISE,
  SECTIONS,
  SEC_DRIFT,
  SEC_FLOW,
  SEC_YEAR,
  STILL_T,
  TURN,
  at,
  driftAt,
  driftOf,
  workOut,
} from "./renew-net-r.js";

type Look = "x" | "y";

/** heat and the return as r draws them: one muted warm, a blue-grey ink */
const WARM = "rgb(178,140,124)";
const INK = "rgb(92,114,140)";
/** x: the two threads' light, pale and only a little warm or cool */
const LIGHT_WARM = "rgb(255,224,192)";
const LIGHT_COOL = "rgb(228,239,252)";
/** x: the ground's shade, a cool grey laid over the paving and the lawn */
const SHADE = "rgb(40,47,56)";
/** y: the warm lane where the heat is going now: a deeper muted warm, darker than the paving */
const DEEP = "rgb(146,98,80)";

/** the soft layer's scale: drawn at a quarter of the box and laid on smoothed */
const SOFT = 4;
/** the year's clock of each version, kept when the stage makes it anew */
const kept: Record<Look, number> = { x: STILL_T, y: STILL_T };

/** a lane of grains along one path: each grain's place along it (0–1) and across it (m) */
type Lane = { s: Float32Array; off: Float32Array };

export const makeRenewNetGlow: MakePainter = ({ front, trial }) => {
  workOut();
  const look: Look = trial === "y" ? "y" : "x";
  // the lanes and their dashes as r draws them; x's grains closer together and closer in, so they join into threads
  const WARM_PER_M = look === "x" ? 16 : 6;
  const COOL_PER_M = look === "x" ? 14 : 3.4;
  const WARM_OFF = 0.5;
  const COOL_OFF = -0.5;
  const SPREAD = look === "x" ? 0.06 : 0.14;
  const DASH = look === "x" ? 6.5 : 3.2;
  const SPOKES = 14;
  /** y: the pulses along where the heat goes: one every so many metres, over a share of that, at a slower pace */
  const PULSE = 8;
  const PULSE_OF = 0.55;
  const PULSE_PACE = 0.6;

  let view: View | undefined;
  let lens: Lens | undefined;
  let soft: CanvasRenderingContext2D | null = null;
  /** x: the ground's shade for this box, made once per box at the canvas's own pixels */
  let shade: CanvasRenderingContext2D | null = null;
  /** x: the glow of the grains up the buildings' faces, and the glow put together at the canvas's own pixels */
  let up: CanvasRenderingContext2D | null = null;
  let full: CanvasRenderingContext2D | null = null;
  /** the buildings' outlines on the box (CSS px), for the ground's shade and glow to be cut out of */
  let hulls: [number, number][][] = [];
  let sr = 0.9;
  let sa = 1;
  let boost = 1;
  let lo = 1;
  /** y: a pulse's half width at its head (m) and the route's line (px), from the photograph's scale in this box */
  let pulseHalf = 0.2;
  let lineW = 1;
  let clock = kept[look];
  const q = [0, 0, 0];
  const P = [0, 0, 0];
  const bx0 = new Float32Array(N);
  const bx1 = new Float32Array(N);
  const by0 = new Float32Array(N);
  const by1 = new Float32Array(N);
  const NX = [0, -1, 0, 1];
  const NZ = [1, 0, -1, 0];

  let r = look === "y" ? 2031 : 3517;
  const rnd = () => ((r = (r * 16807) % 2147483647), r / 2147483647);
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  const lane = (len: number, perM: number, mid: number): Lane => {
    const n = Math.max(1, Math.round(len * perM));
    const s = new Float32Array(n);
    const off = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      s[i] = (i + 0.5 + (rnd() - 0.5) * 0.8) / n;
      off[i] = mid + clamp(gauss(), -1, 1) * SPREAD;
    }
    return { s, off };
  };
  const secWarm = SECTIONS.map((sec) => lane(sec.len, WARM_PER_M, WARM_OFF));
  const secCool = SECTIONS.map((sec) => lane(sec.len, COOL_PER_M, COOL_OFF));
  const brWarm = PATH_LEN.map((len) => lane(len, WARM_PER_M, WARM_OFF * 0.7));
  const brCool = PATH_LEN.map((len) => lane(len, COOL_PER_M, COOL_OFF * 0.7));
  const secDash = SECTIONS.map((sec) =>
    Math.max(1, Math.round(sec.len / DASH)),
  );
  const brDash = PATH_LEN.map((len) => Math.max(1, Math.round(len / DASH)));
  const secPulse = SECTIONS.map((sec) =>
    Math.max(1, Math.round(sec.len / PULSE)),
  );
  const brPulse = PATH_LEN.map((len) => Math.max(1, Math.round(len / PULSE)));
  const spokes = Array.from({ length: SPOKES }, () =>
    lane(REACH, WARM_PER_M, 0),
  );
  const spokeDash = Math.max(1, Math.round(REACH / (DASH * 0.6)));

  /** whether a scene point is hidden from the camera by one of the buildings (as r tests it) */
  const hidden = (x: number, y: number, z: number, sx: number, sy: number) => {
    const ox = CAM.pos[0];
    const oy = CAM.pos[1];
    const oz = CAM.pos[2];
    const dx = x - ox;
    const dy = y - oy;
    const dz = z - oz;
    for (let b = 0; b < N; b++) {
      if (sx < bx0[b] || sx > bx1[b] || sy < by0[b] || sy > by1[b]) continue;
      const B = BUILDINGS[b];
      let t0 = 0;
      let t1 = 0.999;
      let a = (B.x0 - ox) / dx;
      let c = (B.x1 - ox) / dx;
      if (a > c) [a, c] = [c, a];
      t0 = Math.max(t0, a);
      t1 = Math.min(t1, c);
      if (t0 > t1) continue;
      a = (0 - oy) / dy;
      c = (B.h - oy) / dy;
      if (a > c) [a, c] = [c, a];
      t0 = Math.max(t0, a);
      t1 = Math.min(t1, c);
      if (t0 > t1) continue;
      a = (B.z0 - oz) / dz;
      c = (B.z1 - oz) / dz;
      if (a > c) [a, c] = [c, a];
      t0 = Math.max(t0, a);
      t1 = Math.min(t1, c);
      if (t0 <= t1) return true;
    }
    return false;
  };
  const sizeAt = (ln: Lens, depth: number, m: number, lo: number, hi: number) =>
    clamp(m * ln.scale(depth), lo, hi);
  const inBox = (v: View, x: number, y: number) =>
    x > -4 && y > -4 && x < v.W + 4 && y < v.H + 4;

  /** a point of the ring at s (0–1 round it), `off` m across it toward the lawn, round its corners without a jump (as r) */
  const onRing = (s: number, off: number, out: number[]) => {
    const wx = RING.x1 - RING.x0;
    const wz = RING.z1 - RING.z0;
    let d = (((s % 1) + 1) % 1) * RING_LEN;
    let side = 3;
    let len = wz;
    if (d < wx) {
      side = 0;
      len = wx;
      out[0] = RING.x0 + d;
      out[2] = RING.z0;
    } else if ((d -= wx) < wz) {
      side = 1;
      len = wz;
      out[0] = RING.x1;
      out[2] = RING.z0 + d;
    } else if ((d -= wz) < wx) {
      side = 2;
      len = wx;
      out[0] = RING.x1 - d;
      out[2] = RING.z1;
    } else {
      d -= wx;
      out[0] = RING.x0;
      out[2] = RING.z1 - d;
    }
    out[1] = 0.1;
    let nx = NX[side];
    let nz = NZ[side];
    const near = Math.min(d, len - d);
    if (near < 1) {
      const adj = d < len - d ? (side + 3) % 4 : (side + 1) % 4;
      const w = 0.5 + 0.5 * near;
      nx = nx * w + NX[adj] * (1 - w);
      nz = nz * w + NZ[adj] * (1 - w);
      const k = 1 / Math.hypot(nx, nz);
      nx *= k;
      nz *= k;
    }
    out[0] += nx * off;
    out[2] += nz * off;
    return side;
  };

  type Path = (u: number, off: number) => void;
  const ringPaths: Path[] = SECTIONS.map((sec) => (u, off) => {
    onRing((sec.from + u * sec.len) / RING_LEN, off, P);
  });
  const branchPaths: Path[] = GROUND.map((G, b) => (u, off) => {
    const m = u * PATH_LEN[b] - RISE;
    const w = Math.max(0, m);
    const k = clamp(w / TURN);
    let cx = G.tx * (1 - k) - G.ez * k;
    let cz = G.tz * (1 - k) + G.ex * k;
    const n = 1 / Math.hypot(cx, cz);
    cx *= n;
    cz *= n;
    P[0] = G.x0 + G.ex * w + cx * off;
    P[1] = 0.1 + Math.max(0, -m);
    P[2] = G.z0 + G.ez * w + cz * off;
  });

  /** a grain's place in its dash, 0 at the tail to 1 at the head, the head toward the way it goes; < 0 in the gap */
  const inDash = (s: number, dashes: number, way: number) => {
    const ph = (((s * dashes) % 1) + 1) % 1;
    const h = way >= 0 ? ph : 1 - ph;
    return (h - 0.34) / 0.66;
  };

  /** one grain at the point last put in P: fine on the box, and a faint soft one under it (in x, a grain up a
   * building's face puts its glow in a layer of its own, which the buildings are not cut out of) */
  const dot = (
    ctx: CanvasRenderingContext2D,
    g: CanvasRenderingContext2D | null,
    x: number,
    y: number,
    s: number,
    a: number,
    glow: number,
  ) => {
    if (g && glow > 0) {
      const layer = up && P[1] > 0.15 ? up : g;
      layer.globalAlpha = Math.min(1, a * glow * sa);
      const R = sr * (look === "x" ? 1.4 : 1);
      layer.fillRect(x / SOFT - R, y / SOFT - R, R * 2, R * 2);
    }
    ctx.globalAlpha = Math.min(1, a * boost);
    ctx.fillRect(x - s / 2, y - s / 2, s, s);
  };

  /**
   * one path's two lanes, as r draws them: the warm one going the way its heat goes (`flow` + along the path)
   * as strongly as `strength`, the return always faintly there going the other way. x draws them as threads of
   * light with a glow round them; y as r does, the warm lane stepping back (`under`) where a pulse goes over it
   */
  const lanes = (
    ctx: CanvasRenderingContext2D,
    g: CanvasRenderingContext2D | null,
    ln: Lens,
    v: View,
    path: Path,
    warm: Lane,
    cool: Lane,
    dashes: number,
    drift: number,
    flow: number,
    strength: number,
    under: number,
    ends: number,
  ) => {
    const way = Math.sign(flow);
    const x = look === "x";
    ctx.fillStyle = x ? LIGHT_COOL : INK;
    if (g) g.fillStyle = x ? LIGHT_COOL : INK;
    if (up) up.fillStyle = LIGHT_COOL;
    for (let i = 0; i < cool.s.length; i++) {
      const u = (((cool.s[i] - drift * 0.6) % 1) + 1) % 1;
      path(u, cool.off[i]);
      ln.at(P, q);
      if (!inBox(v, q[0], q[1]) || hidden(P[0], P[1], P[2], q[0], q[1]))
        continue;
      const h = clamp(inDash(cool.s[i], dashes, -way));
      const a =
        (x
          ? 0.07 + 0.06 * strength * (0.4 + 0.6 * h * h)
          : 0.24 + 0.14 * strength * (0.4 + 0.6 * (h * h))) *
        clamp(u / 0.03) *
        clamp((1 - u) / 0.03);
      dot(
        ctx,
        g,
        q[0],
        q[1],
        sizeAt(ln, q[2], x ? 0.08 : 0.14, lo, 2),
        a,
        x ? 0.35 : 0,
      );
    }
    if (strength < 0.01) return;
    ctx.fillStyle = x ? LIGHT_WARM : WARM;
    if (g) g.fillStyle = x ? LIGHT_WARM : WARM;
    if (up) up.fillStyle = LIGHT_WARM;
    for (let i = 0; i < warm.s.length; i++) {
      const u = (((warm.s[i] + drift) % 1) + 1) % 1;
      path(u, warm.off[i]);
      ln.at(P, q);
      if (!inBox(v, q[0], q[1]) || hidden(P[0], P[1], P[2], q[0], q[1]))
        continue;
      const h = clamp(inDash(warm.s[i], dashes, way));
      const fade = clamp(u / ends) * clamp((1 - u) / ends);
      if (x) {
        // a comet: the gap behind it all but dark, the head brightest
        const a = strength * (0.04 + 0.6 * h ** 1.8) * fade;
        if (a > 0.01)
          dot(
            ctx,
            g,
            q[0],
            q[1],
            sizeAt(ln, q[2], 0.08 + 0.06 * h, lo, 2),
            a,
            0.42,
          );
      } else {
        // as r draws it (its dashes brightening as the square of the way along), stepping back under a pulse
        const k = h * h;
        const a = strength * (0.2 + 0.8 * k) * fade * (1 - 0.65 * under);
        if (a >= 0.015)
          dot(
            ctx,
            g,
            q[0],
            q[1],
            sizeAt(ln, q[2], 0.14 + 0.12 * k, lo, 3),
            a,
            0.22,
          );
      }
    }
  };

  /** whether the point in P is inside one of the buildings, or within 5 cm of its walls */
  const inside = () => {
    const e = 0.05;
    for (const B of BUILDINGS)
      if (
        P[0] > B.x0 - e &&
        P[0] < B.x1 + e &&
        P[2] > B.z0 - e &&
        P[2] < B.z1 + e &&
        P[1] < B.h
      )
        return true;
    return false;
  };
  /** a pulse's edge at u, `w` m either side of `mid`: narrowed where it would reach into a building, then onto the
   * box; whether it shows */
  const edge = (
    ln: Lens,
    v: View,
    path: Path,
    u: number,
    mid: number,
    w: number,
  ) => {
    path(u, mid + w);
    if (inside()) {
      // the widest it may be: between the middle (taken as clear) and the full width, found by halving
      let lo = 0;
      let hi = w;
      for (let k = 0; k < 7; k++) {
        const m = (lo + hi) / 2;
        path(u, mid + m);
        if (inside()) hi = m;
        else lo = m;
      }
      path(u, mid + lo);
    }
    ln.at(P, q);
    return inBox(v, q[0], q[1]) && !hidden(P[0], P[1], P[2], q[0], q[1]);
  };
  const SAMPLES = 14;
  const xs = new Float32Array(2 * (SAMPLES + 1));
  const ys = new Float32Array(2 * (SAMPLES + 1));
  const seen = new Uint8Array(SAMPLES + 1);

  /**
   * y: where the heat goes now, along one path (`stress`, 0–1): a fine deep line along its warm lane, and over
   * it slow pulses, each broad at its head and thinning to nothing at its tail, so the way reads in a still.
   * Both break where a building stands in front of them
   */
  const pulses = (
    ln: Lens,
    v: View,
    path: Path,
    len: number,
    count: number,
    drift: number,
    flow: number,
    stress: number,
    mid: number,
    ends: number,
  ) => {
    if (stress < 0.02) return;
    const ctx = front;
    const way = flow >= 0 ? 1 : -1;
    // the line: the whole of the route, a sample every 0.4 m, broken where it is hidden
    ctx.strokeStyle = DEEP;
    ctx.lineWidth = lineW;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.globalAlpha = 0.78 * stress;
    ctx.beginPath();
    const n = Math.max(2, Math.ceil(len / 0.4));
    let pen = false;
    for (let i = 0; i <= n; i++) {
      const u = ends + (i / n) * (1 - 2 * ends);
      if (!edge(ln, v, path, u, mid, 0)) {
        pen = false;
        continue;
      }
      if (pen) ctx.lineTo(q[0], q[1]);
      else ctx.moveTo(q[0], q[1]);
      pen = true;
    }
    ctx.stroke();
    // the pulses: one path of their visible pieces, filled at once so the pieces do not show their seams
    ctx.fillStyle = DEEP;
    const L = PULSE_OF / count;
    ctx.globalAlpha = (0.55 + 0.4 * stress) * stress;
    for (let j = 0; j < count; j++) {
      const at0 = ((((j + (way > 0 ? 1 : 0)) / count + drift) % 1) + 1) % 1;
      // a pulse leaving one end of the path is still drawn there while the next comes in at the other
      for (let wrap = -1; wrap <= 1; wrap++) {
        const head = at0 + wrap;
        const tail = head - way * L;
        if (Math.max(head, tail) < 0 || Math.min(head, tail) > 1) continue;
        for (let i = 0; i <= SAMPLES; i++) {
          const f = i / SAMPLES;
          const u = head - way * L * (1 - f);
          // a comet: widening slowly from a long tail, full just behind the head, rounding off at it, and
          // narrowing to nothing toward the path's ends, where it goes on into the next path
          const w =
            pulseHalf *
            (0.35 + 0.65 * stress) *
            Math.min(
              (f / 0.88) ** 1.3,
              Math.sqrt(Math.max(0, (1 - f) / 0.12)),
            ) *
            clamp(u / ends) *
            clamp((1 - u) / ends);
          const ok = u >= 0 && u <= 1;
          const okL = ok && edge(ln, v, path, u, mid, w);
          xs[2 * i] = q[0];
          ys[2 * i] = q[1];
          const okR = ok && edge(ln, v, path, u, mid, -w);
          xs[2 * i + 1] = q[0];
          ys[2 * i + 1] = q[1];
          seen[i] = okL && okR ? 1 : 0;
        }
        ctx.beginPath();
        for (let i = 0; i < SAMPLES; i++) {
          if (!seen[i] || !seen[i + 1]) continue;
          ctx.moveTo(xs[2 * i], ys[2 * i]);
          ctx.lineTo(xs[2 * i + 2], ys[2 * i + 2]);
          ctx.lineTo(xs[2 * i + 3], ys[2 * i + 3]);
          ctx.lineTo(xs[2 * i + 1], ys[2 * i + 1]);
          ctx.closePath();
        }
        ctx.fill();
      }
    }
  };

  const shown = (f: number, full: number, floor: number) =>
    (0.5 + 0.45 * clamp(f / full)) * clamp((f - floor) / (floor * 2.5));

  /** y: how much of the heat moving now goes along a part of the network, 0 where little does, 1 where most does */
  let most = 0.05;
  const stressOf = (f: number) =>
    look === "y" ? clamp((f / most - 0.5) / 0.35) : 0;

  const weigh = (t: number) => {
    most = 0.05;
    for (let k = 0; k < NSEC; k++)
      most = Math.max(most, Math.abs(at(SEC_FLOW[k], t)));
    for (let b = 0; b < N; b++) most = Math.max(most, Math.abs(at(FLOW[b], t)));
  };

  const network = (
    ctx: CanvasRenderingContext2D,
    g: CanvasRenderingContext2D | null,
    ln: Lens,
    t: number,
    v: View,
  ) => {
    for (let k = 0; k < NSEC; k++) {
      const F = at(SEC_FLOW[k], t);
      const m = driftOf(SEC_DRIFT[k], SEC_YEAR[k], t);
      const len = SECTIONS[k].len;
      const st = stressOf(Math.abs(F));
      lanes(
        ctx,
        g,
        ln,
        v,
        ringPaths[k],
        secWarm[k],
        secCool[k],
        secDash[k],
        m / len,
        F,
        shown(Math.abs(F), 0.5, 0.03),
        st,
        0.05,
      );
      pulses(
        ln,
        v,
        ringPaths[k],
        len,
        secPulse[k],
        (PULSE_PACE * m) / len,
        F,
        st,
        WARM_OFF,
        0.05,
      );
    }
    for (let b = 0; b < N; b++) {
      const F = at(FLOW[b], t);
      const m = driftAt(b, t);
      const st = stressOf(Math.abs(F));
      lanes(
        ctx,
        g,
        ln,
        v,
        branchPaths[b],
        brWarm[b],
        brCool[b],
        brDash[b],
        m / PATH_LEN[b],
        F,
        shown(Math.abs(F), 0.35, 0.02),
        st,
        0.1,
      );
      pulses(
        ln,
        v,
        branchPaths[b],
        PATH_LEN[b],
        brPulse[b],
        (PULSE_PACE * m) / PATH_LEN[b],
        F,
        st,
        WARM_OFF * 0.7,
        0.1,
      );
    }
  };

  /** the store: warm dashes crossing from the ring into the lawn as it fills, and back out as it is drawn down */
  const spokePaths: Path[] = Array.from(
    { length: SPOKES },
    (_, k) => (u, off) => {
      const side = onRing((k + 0.5) / SPOKES, 1 + u * REACH, P);
      if (side === 0 || side === 2) P[0] += off;
      else P[2] += off;
    },
  );
  const store = (
    ctx: CanvasRenderingContext2D,
    g: CanvasRenderingContext2D | null,
    ln: Lens,
    t: number,
    v: View,
  ) => {
    const F = at(FLOW[LAWN_I], t);
    const f = Math.abs(F);
    if (f <= 0.02) return;
    const strength = shown(f, 0.4, 0.02) * 0.85;
    // the lawn takes or gives the most of all, but through fourteen ways at once: none of them is stressed fully
    const stress = 0.5 * stressOf(f);
    const m = driftAt(LAWN_I, t);
    const d = m / REACH;
    const way = Math.sign(F);
    const x = look === "x";
    for (let k = 0; k < SPOKES; k++) {
      const sp = spokes[k];
      ctx.fillStyle = x ? LIGHT_WARM : WARM;
      if (g) g.fillStyle = x ? LIGHT_WARM : WARM;
      if (up) up.fillStyle = LIGHT_WARM;
      for (let i = 0; i < sp.s.length; i++) {
        const u = (((sp.s[i] + d) % 1) + 1) % 1;
        spokePaths[k](u, sp.off[i]);
        ln.at(P, q);
        if (!inBox(v, q[0], q[1]) || hidden(P[0], P[1], P[2], q[0], q[1]))
          continue;
        const h = clamp(inDash(sp.s[i], spokeDash, way));
        const fade = clamp(u / 0.1) * clamp((1 - u) / (x ? 0.7 : 0.3));
        if (x) {
          const a = strength * (0.03 + 0.4 * h * h * h) * fade;
          if (a > 0.01)
            dot(
              ctx,
              g,
              q[0],
              q[1],
              sizeAt(ln, q[2], 0.08 + 0.05 * h, lo, 2),
              a,
              0.4,
            );
        } else {
          const k2 = h * h;
          const a = strength * (0.2 + 0.8 * k2) * fade * (1 - 0.65 * stress);
          if (a >= 0.015)
            dot(
              ctx,
              g,
              q[0],
              q[1],
              sizeAt(ln, q[2], 0.13 + 0.1 * k2, lo, 2.6),
              a,
              0.2,
            );
        }
      }
      if (!x)
        pulses(
          ln,
          v,
          spokePaths[k],
          REACH,
          1,
          (PULSE_PACE * m) / REACH,
          F,
          stress,
          0,
          0.1,
        );
    }
  };

  /**
   * x: the ground's shade, made once for a box: a cool grey laid over the ground round the buildings, fading
   * out toward the far town, with the buildings themselves cut out of it, so only the paving and the lawn go
   * down a tone
   */
  const SHADE_A = 0.24;
  /** the buildings cut out of a layer drawn at the canvas's own pixels in CSS px */
  const cut = (c: CanvasRenderingContext2D) => {
    c.globalCompositeOperation = "destination-out";
    c.globalAlpha = 1;
    c.fillStyle = "#000";
    for (const hull of hulls) {
      c.beginPath();
      for (const [hx, hy] of hull) c.lineTo(hx, hy);
      c.closePath();
      c.fill();
    }
    c.globalCompositeOperation = "source-over";
  };
  const makeShade = (v: View, ln: Lens) => {
    if (typeof document === "undefined") return;
    const dpr = front.canvas.width / Math.max(1, v.W);
    if (!shade) shade = document.createElement("canvas").getContext("2d");
    const low = document.createElement("canvas").getContext("2d");
    if (!shade || !low) return;
    shade.canvas.width = front.canvas.width;
    shade.canvas.height = front.canvas.height;
    // the shade's falloff, drawn small and laid on smoothed, so its cells do not show
    const L = 8;
    low.canvas.width = Math.max(1, Math.ceil(v.W / L));
    low.canvas.height = Math.max(1, Math.ceil(v.H / L));
    low.setTransform(1 / L, 0, 0, 1 / L, 0, 0);
    low.fillStyle = SHADE;
    const CELL = 4;
    const cx = -1;
    const cz = -2;
    for (let x = -96; x < 88; x += CELL)
      for (let z = -96; z < 80; z += CELL) {
        const d = Math.hypot(x + CELL / 2 - cx, z + CELL / 2 - cz);
        const a = SHADE_A * (1 - clamp((d - 42) / 40)) ** 2;
        if (a < 0.004) continue;
        low.globalAlpha = a;
        low.beginPath();
        for (const [px, pz] of [
          [x - 0.2, z - 0.2],
          [x + CELL + 0.2, z - 0.2],
          [x + CELL + 0.2, z + CELL + 0.2],
          [x - 0.2, z + CELL + 0.2],
        ]) {
          q[0] = px;
          q[1] = 0;
          q[2] = pz;
          ln.at(q, q);
          low.lineTo(q[0], q[1]);
        }
        low.closePath();
        low.fill();
      }
    shade.setTransform(1, 0, 0, 1, 0, 0);
    shade.clearRect(0, 0, shade.canvas.width, shade.canvas.height);
    shade.imageSmoothingEnabled = true;
    shade.imageSmoothingQuality = "high";
    shade.drawImage(
      low.canvas,
      0,
      0,
      low.canvas.width * L * dpr,
      low.canvas.height * L * dpr,
    );
    // the buildings out of it: each block's outline as the camera sees it
    shade.setTransform(dpr, 0, 0, dpr, 0, 0);
    shade.globalCompositeOperation = "destination-out";
    shade.globalAlpha = 1;
    shade.fillStyle = "#000";
    cut(shade);
    shade.globalCompositeOperation = "source-over";
  };

  const layout = (v: View, ln: Lens) => {
    hulls = BUILDINGS.map((B) => {
      const pts: [number, number][] = [];
      for (let k = 0; k < 8; k++) {
        q[0] = k & 1 ? B.x1 : B.x0;
        q[1] = k & 2 ? B.h : 0;
        q[2] = k & 4 ? B.z1 : B.z0;
        ln.at(q, q);
        pts.push([q[0], q[1]]);
      }
      return hullOf(pts);
    });
    for (let b = 0; b < N; b++) {
      const B = BUILDINGS[b];
      let x0 = Infinity;
      let x1 = -Infinity;
      let y0 = Infinity;
      let y1 = -Infinity;
      for (let k = 0; k < 8; k++) {
        q[0] = k & 1 ? B.x1 : B.x0;
        q[1] = k & 2 ? B.h : 0;
        q[2] = k & 4 ? B.z1 : B.z0;
        ln.at(q, q);
        x0 = Math.min(x0, q[0]);
        x1 = Math.max(x1, q[0]);
        y0 = Math.min(y0, q[1]);
        y1 = Math.max(y1, q[1]);
      }
      bx0[b] = x0;
      bx1[b] = x1;
      by0[b] = y0;
      by1[b] = y1;
    }
    if (look === "x") makeShade(v, ln);
  };

  const clear = (c: CanvasRenderingContext2D | null) => {
    if (!c) return;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    c.restore();
  };

  const draw = (t: number) => {
    clear(front);
    if (!view || !lens || view.W < 2 || view.H < 2) return;
    const g = soft;
    clear(g);
    clear(up);
    weigh(t);
    front.save();
    store(front, g, lens, t, view);
    network(front, g, lens, t, view);
    // laid under the fine grains, in turn: the soft light round them, then (x) the ground's shade under that
    front.globalCompositeOperation = "destination-over";
    front.globalAlpha = 1;
    front.imageSmoothingEnabled = true;
    front.imageSmoothingQuality = "high";
    if (look === "x" && g && up && full) {
      // the ground's glow is cut where the buildings stand, so it does not spill over their edges; the glow
      // up their faces is laid on after
      const dpr = front.canvas.width / view.W;
      if (
        full.canvas.width !== front.canvas.width ||
        full.canvas.height !== front.canvas.height
      ) {
        full.canvas.width = front.canvas.width;
        full.canvas.height = front.canvas.height;
      }
      clear(full);
      full.setTransform(dpr, 0, 0, dpr, 0, 0);
      full.imageSmoothingEnabled = true;
      full.imageSmoothingQuality = "high";
      full.drawImage(
        g.canvas,
        0,
        0,
        g.canvas.width * SOFT,
        g.canvas.height * SOFT,
      );
      cut(full);
      full.drawImage(
        up.canvas,
        0,
        0,
        up.canvas.width * SOFT,
        up.canvas.height * SOFT,
      );
      front.drawImage(full.canvas, 0, 0, view.W, view.H);
    } else if (g)
      front.drawImage(
        g.canvas,
        0,
        0,
        g.canvas.width * SOFT,
        g.canvas.height * SOFT,
      );
    if (look === "x" && shade)
      front.drawImage(shade.canvas, 0, 0, view.W, view.H);
    front.globalCompositeOperation = "source-over";
    front.restore();
  };

  return {
    resize(v) {
      view = v;
      lens = lensOf(CAM, CROP, v);
      if (!soft && typeof document !== "undefined") {
        soft = document.createElement("canvas").getContext("2d");
        if (look === "x") {
          up = document.createElement("canvas").getContext("2d");
          full = document.createElement("canvas").getContext("2d");
        }
      }
      for (const c of [soft, up]) {
        if (!c) continue;
        c.canvas.width = Math.max(1, Math.ceil(v.W / SOFT));
        c.canvas.height = Math.max(1, Math.ceil(v.H / SOFT));
      }
      const k = lens.scale(140);
      sr = clamp(0.5 * k, 3, 7) / SOFT / 2;
      sa = clamp(k / 12, 0.65, 1);
      boost = 1 + 1.2 * clamp((1 - sa) / 0.35);
      lo = 1 + 0.5 * clamp((1 - sa) / 0.35);
      pulseHalf = Math.max(0.4, 3.2 / k);
      lineW = clamp(0.16 * k, 1.5, 2.6);
      layout(v, lens);
    },
    frame(_t, dt) {
      if (!view) return;
      clock += dt;
      kept[look] = clock;
      draw(clock);
    },
    still() {
      const k = Math.floor(clock / CYCLE);
      const mark = k * CYCLE + STILL_T;
      clock = clock <= mark ? mark : mark + CYCLE;
      kept[look] = clock;
      draw(clock);
    },
  };
};

/** the convex hull of points on the screen (monotone chain) */
const hullOf = (pts: [number, number][]) => {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (
    o: [number, number],
    a: [number, number],
    b: [number, number],
  ) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: [number, number][] = [];
  for (const pt of p) {
    while (
      lower.length >= 2 &&
      cross(lower[lower.length - 2], lower[lower.length - 1], pt) <= 0
    )
      lower.pop();
    lower.push(pt);
  }
  const upper: [number, number][] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const pt = p[i];
    while (
      upper.length >= 2 &&
      cross(upper[upper.length - 2], upper[upper.length - 1], pt) <= 0
    )
      upper.pop();
    upper.push(pt);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper);
};
