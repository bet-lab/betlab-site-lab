// Each project's list of what its studies are, by project id, for scripts/board-check.mjs. Not for the board: its
// route passes the list of its own project, so that no board carries the others'.
import { groups as betlab, type ConceptGroup } from './concepts.js';
import { groups as dartwork } from '../dartwork/concepts.js';
import { groups as grCnu } from '../gr-cnu/concepts.js';

export const compareGroups: Record<string, ConceptGroup[]> = { betlab, dartwork, 'gr-cnu': grCnu };
