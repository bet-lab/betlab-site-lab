// The terms one may come in, by the plan: from the second year on. One in the last of them needs terms left to finish it in.
import { PLAN, termOf } from '../programme.js';
import { termIndex } from './planner.js';

export const STARTS = PLAN ? PLAN.starts.map((t) => ({ value: termIndex(t), name: termOf(t) })) : [];
/** From here on the terms left have to be more than the years of the major leave. */
export const LATE = PLAN ? termIndex(PLAN.late) : Infinity;
