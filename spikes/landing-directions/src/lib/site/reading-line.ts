// The line a reader is at in the words below a pinned stage. A window of another shape (a phone folded, opened or
// turned, a side of the window dragged) breaks the words anew and gives the stage more scrolling or less; a page that
// kept the line can put it back where it stood.

/** how far down the window the reader is taken to read */
const AT = 1 / 3;
/** a line is never put lower than this, in a window that has become low */
const LOW = 1 / 2;
/** so many of the texts nearest to that height are kept: where the new shape leaves one out, the next one stands in */
const KEEP = 4;

/** a line by its first word: the text it is in, where it starts there, and where it stood, px from the window's top */
type Line = { text: Text; from: number; y: number };

/** the texts that come after the stage on the page, out to its foot */
function* textsAfter(stage: Element) {
	for (let at: Element | null = stage; at && at !== document.body; at = at.parentElement)
		for (let next = at.nextElementSibling; next; next = next.nextElementSibling) {
			const texts = document.createTreeWalker(next, NodeFilter.SHOW_TEXT);
			while (texts.nextNode()) if (texts.currentNode.nodeValue?.trim()) yield texts.currentNode as Text;
		}
}

export const readingLine = (stage: Element) => {
	const range = document.createRange();
	let lines: Line[] = [];
	/** where the page stood when a line was last put back: until the reader scrolls on, that line is the one they are at */
	let put: number | undefined;
	// (WebKit rounds that place a frame later)
	const stands = () => put !== undefined && Math.abs(scrollY - put) < 1.5;

	/** the box of a text, or of the word of it that starts there, if this shape of the window shows it */
	const boxOf = (text: Text, from?: number) => {
		if (!text.isConnected) return;
		range.selectNodeContents(text);
		if (from !== undefined) {
			range.setStart(text, from);
			range.setEnd(text, from + 1);
		}
		const box = range.getBoundingClientRect();
		return box.height ? box : undefined;
	};
	/** where in a text the line starts that is at this height of the window, or the first one below it */
	const lineAt = (text: Text, y: number) => {
		const words = Array.from(text.data.matchAll(/\S+/g), (word) => word.index);
		let first = 0;
		for (let last = words.length - 1; first < last; ) {
			const half = (first + last) >> 1;
			if ((boxOf(text, words[half])?.bottom ?? -Infinity) >= y) last = half;
			else first = half + 1;
		}
		return words[first];
	};

	return {
		/** Keep the line the reader is at now. (The head line and its menu come before the stage: they are never it.) */
		keep() {
			if (stands()) return;
			put = undefined;
			const at = innerHeight * AT;
			const near: { text: Text; box: DOMRect; off: number }[] = [];
			for (const text of textsAfter(stage)) {
				const box = boxOf(text);
				if (box) near.push({ text, box, off: Math.max(box.top - at, at - box.bottom, 0) });
			}
			near.sort((a, b) => a.off - b.off || a.box.height - b.box.height);
			lines = near.slice(0, KEEP).flatMap(({ text, box }) => {
				// (a text that ends above that height is kept by its last line)
				const from = lineAt(text, Math.min(at, box.bottom - 1));
				const word = boxOf(text, from);
				return word ? { text, from, y: word.top } : [];
			});
		},
		/** The reader is not in the words below the stage. */
		drop() {
			if (stands()) return;
			put = undefined;
			lines = [];
		},
		/** Put the line back where it stood; false where none is kept, or this shape of the window shows none of them. */
		back() {
			for (const { text, from, y } of lines) {
				const box = boxOf(text, from);
				if (!box) continue;
				scrollBy({ top: box.top - Math.min(y, innerHeight * LOW), behavior: 'instant' });
				put = scrollY;
				return true;
			}
			return false;
		}
	};
};
