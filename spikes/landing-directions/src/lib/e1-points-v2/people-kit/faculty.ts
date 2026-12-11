// What a profile of the faculty shows beyond the list: the affiliation and the degrees. A profile
// tells the faculty from the students by the member's group, never by a name; the record holds these
// details for the group leader, and a member of the faculty it has nothing more on is shown with
// what the list has (the position and the email).
import { leader } from '#lib/site/facts.js';
import type { Person } from '#lib/site/people.js';

export type Standing = {
	affiliation?: string;
	/** the degrees, newest first: [year, degree and school] */
	education?: readonly (readonly [string, string])[];
};

export const isFaculty = (p: Person) => p.group === 'faculty';

export const standingOf = (p: Person): Standing =>
	isFaculty(p) && p.name === leader.name ? { affiliation: leader.affiliation, education: leader.education } : {};
