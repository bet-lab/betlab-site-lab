import { createContext } from 'svelte';
import { SIGNED } from '../site.js';

export const studentKey = SIGNED + '-student';
export type Student = {
	activities: string[];
	submission: { size: number } | null;
	comments: Record<string, string[]>;
};

export const [getStudent, setStudent] = createContext<Student>();

export function restore(): Student {
	const empty = { activities: [], submission: null, comments: {} };
	try {
		const saved: Student = JSON.parse(sessionStorage.getItem(studentKey) ?? 'null');
		if (Array.isArray(saved?.activities) && saved.comments && typeof saved.comments === 'object') return saved;
	} catch {
		// A damaged tab record should never prevent access to the board.
	}
	return empty;
}
