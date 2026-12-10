// 점 구름 읽기. 파일 꼴은 리포 밖 굽기 스크립트가 정한다:
//   'PTS1' · uint32 점 수 · float32 판의 가로/세로, 그 뒤 점마다 8바이트
//   uint16 x · uint16 y(판 안 0..65535, y는 아래로) · uint8 깊이(255 가까움) · uint8 짙기(255 가장 어두움)
//   · uint8 열 · uint8 (역할 << 5 | 방향 0..31)
// 점은 힐베르트 곡선 순서로 놓여 있어, 한 장면의 i번째 점과 다음 장면의 i번째 점이 판에서 비슷한 자리에 있다.
import { media } from "./media.js";

export type Cloud = {
  n: number;
  aspect: number;
  /** 점마다 x, y(0..1), 깊이(0..1, 1 가까움), 짙기(0..1) */
  pos: Float32Array;
  /** 점마다 열(0..1), 역할(0..4), 방향(라디안, 화면 위가 +), 씨앗(0..1) */
  meta: Float32Array;
};

export type Device = "d" | "m";

/** 장면 순서: 여는 동네, 다섯 문제 */
export const SCENE_FILES = [
  "s0-town",
  "s1-facade",
  "s2-room",
  "s3-plant",
  "s4-roofs",
  "s5-alley",
] as const;

function hash(i: number) {
  let x = (i + 1) * 2654435761;
  x = Math.imul(x ^ (x >>> 15), 2246822519);
  x = Math.imul(x ^ (x >>> 13), 3266489917);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

export function parse(buf: ArrayBuffer): Cloud {
  const view = new DataView(buf);
  const magic = String.fromCharCode(
    view.getUint8(0),
    view.getUint8(1),
    view.getUint8(2),
    view.getUint8(3),
  );
  if (magic !== "PTS1") throw new Error("bad cloud");
  const n = view.getUint32(4, true);
  const aspect = view.getFloat32(8, true);
  const pos = new Float32Array(n * 4);
  const meta = new Float32Array(n * 4);
  let o = 12;
  for (let i = 0; i < n; i++, o += 8) {
    pos[i * 4] = view.getUint16(o, true) / 65535;
    pos[i * 4 + 1] = view.getUint16(o + 2, true) / 65535;
    pos[i * 4 + 2] = view.getUint8(o + 4) / 255;
    pos[i * 4 + 3] = view.getUint8(o + 5) / 255;
    const rd = view.getUint8(o + 7);
    meta[i * 4] = view.getUint8(o + 6) / 255;
    meta[i * 4 + 1] = rd >> 5;
    meta[i * 4 + 2] = ((rd & 31) / 32) * Math.PI * 2;
    meta[i * 4 + 3] = hash(i);
  }
  return { n, aspect, pos, meta };
}

export async function load(
  name: string,
  device: Device,
  signal?: AbortSignal,
): Promise<Cloud> {
  const res = await fetch(media(`clouds/${name}-${device}.bin`), { signal });
  if (!res.ok) throw new Error(`cloud ${name} ${res.status}`);
  return parse(await res.arrayBuffer());
}

/**
 * 드러냄의 판: 같은 수의 점을 화면 전체에 놓되 가운데(이름이 서는 자리)의 둥근 빈칸을 비운다.
 * 판은 화면 그대로(aspect = 화면의 가로/세로)이고, 힐베르트 순서로 정렬해 앞 장면에서 이웃끼리 옮겨 온다.
 */
export function gatherCloud(
  n: number,
  aspect: number,
  hole: { x: number; y: number; rx: number; ry: number },
): Cloud {
  const xs = new Float32Array(n);
  const ys = new Float32Array(n);
  const ring = new Uint8Array(n);
  // 이름 둘레의 고리 — 안쪽일수록 촘촘하고 간격이 좁으며, 바깥으로 갈수록 성기게 벌어진다(등온선처럼)
  const R = [1.0, 1.13, 1.29, 1.48, 1.71, 1.98, 2.3, 2.68, 3.12];
  let k = 0;
  let s = 1;
  // 시도의 상한: 화면이 아주 작아 빈칸이 판을 거의 덮으면 고리 자리가 모자라 끝나지 않는다. 상한을 넘으면
  // 빈칸 밖이면 어디든 받고, 그 두 배를 넘으면(빈칸이 판 전체를 덮은 경우) 남은 점을 판 바깥에 둔다.
  const cap = n * 200;
  while (k < n) {
    s++;
    const x = hash(s * 3);
    const y = hash(s * 3 + 1);
    const dx = (x - hole.x) / hole.rx;
    const dy = ((y - hole.y) / hole.ry) * 1.0;
    const th = Math.atan2(dy, dx);
    // 고리가 완전한 타원이 되지 않게 낮은 주파수로 일렁인다
    const d =
      Math.sqrt(dx * dx + dy * dy) *
      (1 + 0.035 * Math.sin(3 * th + 0.7) + 0.022 * Math.sin(5 * th + 2.1));
    if (d < 0.97 && s <= cap * 2) continue;
    let p = 0.006;
    let best = 0;
    for (let i = 0; i < R.length; i++) {
      const w = 0.011 + i * 0.0035;
      const g = Math.exp(-(((d - R[i]) / w) ** 2)) * (1 - i * 0.085);
      if (g > p) {
        p = g;
        best = i + 1;
      }
    }
    if (s > cap || hash(s * 3 + 2) < p) {
      // 빈칸이 판 전체를 덮은 화면: 남은 점은 글 뒤가 아니라 판의 양옆 바깥(보이지 않는 자리)으로
      const inside = d < 0.97;
      xs[k] = inside ? (x < 0.5 ? -0.04 - 0.04 * x : 1.04 + 0.04 * x) : x;
      ys[k] = y;
      ring[k] = best;
      k++;
    }
  }
  const order = hilbertOrder(xs, ys);
  const pos = new Float32Array(n * 4);
  const meta = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const j = order[i];
    pos[i * 4] = xs[j];
    pos[i * 4 + 1] = ys[j];
    pos[i * 4 + 2] = 0.5;
    pos[i * 4 + 3] = ring[j]
      ? 0.78 - ring[j] * 0.05 + 0.18 * hash(j * 7 + 5)
      : 0.3 + 0.3 * hash(j * 7 + 5);
    // 열은 안쪽 고리에서 짙고 바깥으로 갈수록 한 색의 짙기로 줄어 먹색이 된다
    const r = ring[j];
    const heat =
      r === 1 ? 0.95 : r === 2 ? 0.7 : r === 3 ? 0.42 : r === 4 ? 0.18 : 0;
    meta[i * 4] = heat > 0 && hash(j * 11 + 3) < 0.55 + heat * 0.4 ? heat : 0;
    meta[i * 4 + 1] = 0;
    meta[i * 4 + 2] = 0;
    meta[i * 4 + 3] = hash(i);
  }
  return { n, aspect, pos, meta };
}

function hilbertOrder(xs: Float32Array, ys: Float32Array) {
  const n = xs.length;
  const N = 1024;
  const d = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let x = Math.max(0, Math.min(N - 1, Math.floor(xs[i] * N)));
    let y = Math.max(0, Math.min(N - 1, Math.floor(ys[i] * N)));
    let acc = 0;
    for (let s = N >> 1; s > 0; s >>= 1) {
      const rx = (x & s) > 0 ? 1 : 0;
      const ry = (y & s) > 0 ? 1 : 0;
      acc += s * s * ((3 * rx) ^ ry);
      if (ry === 0) {
        if (rx === 1) {
          x = s - 1 - x;
          y = s - 1 - y;
        }
        const t = x;
        x = y;
        y = t;
      }
    }
    d[i] = acc;
  }
  const idx = Array.from({ length: n }, (_, i) => i);
  idx.sort((a, b) => d[a] - d[b]);
  return idx;
}
