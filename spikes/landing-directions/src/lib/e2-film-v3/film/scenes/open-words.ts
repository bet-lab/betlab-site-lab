// Where the page's words stand over an opening frame's picture, for a shader that has to end what it draws before them.

/** At most so many lines of them: on a window near square the picture's tower is right under them. */
export const WORDS = 6;
/** Those lines: from where to where across the frame each has the picture, down to where nothing is drawn there, and from where on
 *  all of it is (0 .. 1 of the frame; all 0 where there is none). */
export const wordsOver = (canvas: HTMLCanvasElement) => {
	const out = new Float32Array(WORDS * 4);
	const words = canvas.closest('.scene')?.querySelector('.words');
	const frame = canvas.getBoundingClientRect();
	if (!words || !frame.width || !frame.height) return out;
	const lines: DOMRect[] = [];
	const text = document.createRange();
	const nodes = document.createTreeWalker(words, NodeFilter.SHOW_TEXT);
	while (nodes.nextNode()) {
		text.selectNodeContents(nodes.currentNode);
		lines.push(...text.getClientRects());
	}
	lines
		.filter((r) => r.width > 0 && r.bottom > frame.top && (r.top + r.bottom) / 2 < frame.top + frame.height / 2)
		.sort((a, b) => b.bottom - a.bottom)
		.slice(0, WORDS)
		.forEach((r, i) => {
			out.set([(r.left - frame.left) / frame.width, (r.right - frame.left) / frame.width, (r.bottom + 2 - frame.top) / frame.height, (r.bottom + 40 - frame.top) / frame.height], i * 4);
		});
	return out;
};
