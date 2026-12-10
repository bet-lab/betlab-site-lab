// A full-page link that waits for queued board edits (BoardStore) gives way to any step the person
// takes on the page meanwhile. SvelteKit announces navigations through beforeNavigate; a view switched
// with replaceState is not one, so the code that switches it says so here. What a page writes into
// its address by itself (the element under playback, a reference opened in a view) is not a step.
let steps = 0;

/** The person took a step on this page: a link still waiting for edits no longer applies. */
export function supersedeWaitingLinks() {
	steps++;
}

export function stepsTaken() {
	return steps;
}
