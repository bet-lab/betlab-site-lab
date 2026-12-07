// The old standalone pages (/k/, /specs-draft/, /specs-draft-v2/) open the board's tabs. Their
// deep links carry over: ?s=<study> to the study's spec, ?tab=terms&term=<id> to the term (with ?s= kept).
/** The board's query for an old tab page's query. */
export function boardTab(page: 'compare' | 'specs', search: string): string {
	const from = new URLSearchParams(search);
	const to = new URLSearchParams();
	if (page === 'compare') to.set('v', 'compare');
	else {
		const terms = from.get('tab') === 'terms';
		to.set('v', terms ? 'terms' : 'specs');
		// The study is kept on both tabs (the 용어 사전 tab remembers it for the way back to 스펙).
		if (from.get('s')) to.set('s', from.get('s')!);
		if (terms && from.get('term')) to.set('term', from.get('term')!);
	}
	return `?${to}`;
}
