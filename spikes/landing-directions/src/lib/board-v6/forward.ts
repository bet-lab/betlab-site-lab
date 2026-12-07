// The old standalone pages (/k/, /specs-draft/, /specs-draft-v2/) now open the board's tabs. Their
// deep links carry over: ?s=<study> to the study's spec, ?tab=terms&term=<id> to the term.
export function boardTab(page: 'compare' | 'specs', search: string): string {
	const from = new URLSearchParams(search);
	const to = new URLSearchParams();
	if (page === 'compare') to.set('v', 'compare');
	else if (from.get('tab') === 'terms') {
		to.set('v', 'terms');
		if (from.get('term')) to.set('term', from.get('term')!);
	} else {
		to.set('v', 'specs');
		if (from.get('s')) to.set('s', from.get('s')!);
	}
	return `../board-v6/?${to}`;
}
