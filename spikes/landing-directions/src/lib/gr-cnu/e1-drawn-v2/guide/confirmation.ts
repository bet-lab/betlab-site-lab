/** Store only the reviewed choices in this tab. Ignore obsolete or invalid records on return. */
import { round, tasks } from './admissions.js';
import { MONTHS, PROJECTS } from './term.js';

const key = `gr-cnu-e1-v2-application:${round.term}`;

/** Recover labels from the current curriculum, never displaying arbitrary stored text. */
export function restoreConfirmation() {
	try {
		const raw = sessionStorage.getItem(key);
		if (!raw || raw.length > 1024) return;
		const saved: unknown = JSON.parse(raw);
		if (!Array.isArray(saved) || (saved.length !== 4 && saved.length !== 5)) return;
		const [field, subject, activity, checks, filedAt] = saved;
		const project = PROJECTS.find((item) => item.field === field);
		const course = MONTHS.find((item) => item.subject === subject);
		const plan = MONTHS.find((item) => item.activity === activity);
		if (!project || !course || !plan || !Array.isArray(checks)) return;
		const checked = tasks.filter((task) => checks.includes(task));
		if (checked.length !== checks.length) return;
		const receipt = typeof filedAt === 'number' && filedAt > 0 && filedAt <= Date.now() ? filedAt : 0;
		return { field: project.field, subject: course.subject, activity: plan.activity, checked, receipt };
	} catch {
		return;
	}
}

/** A blocked write leaves the confirmation visible until navigation or refresh. */
export function saveConfirmation(field: string, subject: string, activity: string, checked: string[], receipt = 0) {
	try {
		sessionStorage.setItem(key, JSON.stringify([field, subject, activity, checked, receipt]));
		return true;
	} catch {
		return false;
	}
}

/** On failure leave the saved view in place so it cannot silently return after editing. */
export function undoConfirmation() {
	try {
		sessionStorage.removeItem(key);
		return true;
	} catch {
		return false;
	}
}
