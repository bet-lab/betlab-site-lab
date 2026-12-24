// The headers a page sends a change to a board with. A browser that a program drives (a test, an agent looking at the
// page) says so: the boards people decide on take no change from it (strayOf in serve/who.mjs).
export const headersOfChange = (): Record<string, string> => ({
	'content-type': 'application/json',
	accept: 'application/json',
	...(navigator.webdriver && { 'x-board-by': 'automation' })
});
