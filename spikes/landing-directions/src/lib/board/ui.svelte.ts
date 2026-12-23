// Page-only conveniences of the board, kept per device: the request basket and a one-line notice.
// The basket is kept per project: a board of another project names its own (useBasketKey) before
// it loads the basket.
let basketKey = 'betlab-board-basket';
export function useBasketKey(key: string) {
	basketKey = key;
}

// Each addition has its own identity, even when the same target is removed and added again.
type BasketEntry = { id: string };
let entries = $state.raw<BasketEntry[]>([]);
const ids = $derived(entries.map((entry) => entry.id));
export const ui = $state({ get basket() { return ids; }, notice: '' });

// The request being written: kept for the project as the basket is, so closing the panel, a reload or
// a save that failed never loses it. `sending` stands here too: the panel can close and open meanwhile.
let requestKey = 'betlab-board-request';
export function useRequestKey(key: string) {
	requestKey = key;
}
export const request = $state({ text: '', sending: false });
export function loadRequestText() {
	try {
		request.text = localStorage.getItem(requestKey) ?? '';
	} catch {
		// Storage unavailable: it lives for this visit only.
	}
}
export function setRequestText(text: string) {
	request.text = text;
	try {
		if (text) localStorage.setItem(requestKey, text);
		else localStorage.removeItem(requestKey);
	} catch {
		// Not fatal: it lives for this visit only.
	}
}

/**
 * The server has the request `text`: empty the field and what is kept of it, each only if it still
 * holds that text (this tab or another may have gone on writing).
 */
export function requestSent(text: string) {
	if (request.text === text) request.text = '';
	try {
		if (localStorage.getItem(requestKey) === text) localStorage.removeItem(requestKey);
	} catch {
		// Nothing was kept.
	}
}

let noticeTimer: ReturnType<typeof setTimeout> | undefined;
export function notify(text: string) {
	ui.notice = text;
	clearTimeout(noticeTimer);
	noticeTimer = setTimeout(() => (ui.notice = ''), 2400);
}

export function loadBasket() {
	try {
		const v = JSON.parse(localStorage.getItem(basketKey) ?? '[]');
		if (Array.isArray(v)) entries = v.filter((x) => typeof x === 'string').map((id) => ({ id }));
	} catch {
		// Storage unavailable (private mode): the basket simply starts empty.
	}
}
function saveBasket() {
	try {
		localStorage.setItem(basketKey, JSON.stringify(ui.basket));
	} catch {
		// Not fatal: the basket lives for this visit only.
	}
}
export function toggleBasket(id: string) {
	entries = ui.basket.includes(id) ? entries.filter((entry) => entry.id !== id) : [...entries, { id }];
	saveBasket();
}
/** Capture the exact additions being sent, before waiting for acknowledgment. */
export function basketSnapshot(): readonly BasketEntry[] {
	return entries;
}
/** Remove only the additions included in the acknowledged request. */
export function clearBasket(submitted: readonly BasketEntry[]) {
	entries = entries.filter((entry) => !submitted.includes(entry));
	saveBasket();
}

/** Copy text; falls back to a hidden textarea where the async clipboard API is unavailable. */
export async function copy(text: string): Promise<boolean> {
	try {
		await navigator.clipboard.writeText(text);
		return true;
	} catch {
		// (inside the dialog that is open, which would take the keyboard back from anywhere else)
		const at = document.activeElement as HTMLElement | null;
		const ta = document.createElement('textarea');
		ta.value = text;
		ta.setAttribute('readonly', '');
		ta.style.position = 'fixed';
		ta.style.opacity = '0';
		(at?.closest('[role="dialog"]') ?? document.body).appendChild(ta);
		ta.select();
		let ok = false;
		try {
			ok = document.execCommand('copy');
		} catch {
			ok = false;
		}
		ta.remove();
		at?.focus({ preventScroll: true });
		return ok;
	}
}
