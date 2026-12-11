// What a profile of the faculty shows beyond the list: the affiliation and the degrees. A profile
// tells the faculty from the students by the member's group, never by a name, and reads these
// details from the member's own row below (by slug). The record (facts.ts) holds them for the group
// leader; a new member of the faculty gets a row from their own record, and one without a row is
// shown with what the list has (the position and the email).
import { leader } from '#lib/site/facts.js';
import { people, type Person } from '#lib/site/people.js';

export type Standing = {
	affiliation?: string;
	/** the degrees, newest first: [year, degree and school] */
	education?: readonly (readonly [string, string])[];
};

export const isFaculty = (p: Person) => p.group === 'faculty';

const leaderSlug = people.find((p) => p.name === leader.name)?.slug;
const standings: Record<string, Standing> = leaderSlug
	? { [leaderSlug]: { affiliation: leader.affiliation, education: leader.education } }
	: {};

export const standingOf = (p: Person): Standing => (isFaculty(p) ? (standings[p.slug] ?? {}) : {});
