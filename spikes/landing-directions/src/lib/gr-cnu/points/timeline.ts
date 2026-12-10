// 고정 무대의 시간표. p = 무대 트랙 안에서 내려온 거리 ÷ 화면 높이.
// 장면 0 동네, 1–5 다섯 문제, 6 드러냄(점이 이름 둘레로 모였다가 바탕으로 물러남).
// 장면마다 머무는 구간(HOLD)과, 다음 장면으로 점이 풀려 다시 모이는 구간(TRANS)이 번갈아 온다.

export const HOLD = [0.85, 1.2, 1.2, 1.2, 1.2, 1.2, 1.6];
export const TRANS = 0.75;
export const COUNT = HOLD.length;

export const starts: number[] = [];
export const ends: number[] = [];
{
  let t = 0;
  for (let k = 0; k < COUNT; k++) {
    starts.push(t);
    t += HOLD[k];
    ends.push(t);
    t += TRANS;
  }
}
/** 마지막 장면이 끝나는 자리 — 무대 트랙은 이것보다 한 화면 더 길다 */
export const END = ends[COUNT - 1];

export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export type State = {
  /** 지금 보이는 장면(전환 중이면 떠나는 장면) */
  a: number;
  /** 전환 중이면 오는 장면, 아니면 a */
  b: number;
  /** 전환의 진행 0..1 */
  mix: number;
  /** 머무는 구간의 진행 0..1(a의, 전환 중이면 1) */
  hold: number;
  /** b가 머무는 구간에 들어선 진행(전환 중 0) */
  holdB: number;
};

export function stateAt(p: number): State {
  if (p <= 0) return { a: 0, b: 0, mix: 0, hold: 0, holdB: 0 };
  for (let k = 0; k < COUNT; k++) {
    if (p < ends[k])
      return {
        a: k,
        b: k,
        mix: 0,
        hold: (p - starts[k]) / HOLD[k],
        holdB: (p - starts[k]) / HOLD[k],
      };
    if (k < COUNT - 1 && p < starts[k + 1])
      return { a: k, b: k + 1, mix: (p - ends[k]) / TRANS, hold: 1, holdB: 0 };
  }
  return { a: COUNT - 1, b: COUNT - 1, mix: 0, hold: 1, holdB: 1 };
}

/** 장면 글의 짙기(0..1). 장면 0은 처음부터 보이고, 드러냄의 글은 끝까지 남는다. 전환 중에는 글이 없다. */
export function textOpacity(k: number, p: number) {
  const h = (p - starts[k]) / HOLD[k];
  if (p < starts[k] || p > ends[k])
    return k === COUNT - 1 && p > ends[k] ? 1 : 0;
  const inn = k === 0 ? 1 : smooth(0.06, 0.24, h);
  const out = k === COUNT - 1 ? 0 : smooth(0.8, 0.96, h);
  return inn * (1 - out);
}

/** 드러냄 안의 두 박자: 이름과 한 줄, 그다음 사업단이 하는 일 */
export function revealBeats(p: number) {
  const h = (p - starts[COUNT - 1]) / HOLD[COUNT - 1];
  return {
    title: smooth(0.1, 0.3, h),
    about: smooth(0.32, 0.52, h),
    recede: smooth(0.0, 0.42, h),
  };
}

/** 열이 점에 오르는 정도: 장면에 들어와 조금 머문 뒤 붉은 짙기가 오른다 */
export function heatFor(k: number, hold: number) {
  if (k === 0 || k === COUNT - 1) return 1;
  return smooth(0.04, 0.4, hold);
}
