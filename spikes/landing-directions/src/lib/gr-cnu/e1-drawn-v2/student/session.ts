import { createContext } from 'svelte';
import { SIGNED } from '../site.js';

export const studentKey = SIGNED + '-student';
export const FORMS = ['활동계획서', '활동보고서'] as const;
/** Papers handed in: which, on what day, and how much of files. Their names are not kept: a file is named after people. */
export type Paper = { form: (typeof FORMS)[number]; on: string; files: number; size: number };
export type Student = {
	activities: string[];
	papers: Paper[];
	comments: Record<string, string[]>;
};

export const [getStudent, setStudent] = createContext<Student>();

export const blank = (): Student => ({ activities: [], papers: [], comments: {} });

export function restore(): Student {
	try {
		const saved: Partial<Student> | null = JSON.parse(sessionStorage.getItem(studentKey) ?? 'null');
		if (Array.isArray(saved?.activities) && Array.isArray(saved.papers) && saved.comments && typeof saved.comments === 'object')
			return { activities: saved.activities, papers: saved.papers, comments: saved.comments };
	} catch {
		// A damaged tab record should never prevent access to the board.
	}
	return blank();
}
