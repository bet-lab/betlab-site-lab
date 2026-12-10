// The 비교 tab's list for each project that has one (BoardProject.tabs.compare), by project id.
import { groups as betlab, type ConceptGroup } from './concepts.js';
import { groups as dartwork } from '../dartwork/concepts.js';
import { groups as grCnu } from '../gr-cnu/concepts.js';

export const compareGroups: Record<string, ConceptGroup[]> = { betlab, dartwork, 'gr-cnu': grCnu };
