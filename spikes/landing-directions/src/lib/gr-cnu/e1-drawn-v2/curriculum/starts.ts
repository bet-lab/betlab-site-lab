// The terms one may come in, by the plan: from the second year on.
import { PLAN, termOf } from '../programme.js';
import { termIndex } from './planner.js';

export const STARTS = PLAN ? PLAN.starts.map((t) => ({ value: termIndex(t), name: termOf(t) })) : [];
