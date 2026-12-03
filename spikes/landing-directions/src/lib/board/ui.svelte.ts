// Page-only conveniences of the board, kept per device: the request basket and a one-line notice.
const BASKET_KEY = 'betlab-board-basket';

export const ui = $state({ basket: [] as string[], notice: '' });

let noticeTimer: ReturnType<typeof setTimeout> | undefined;
export function notify(text: string) {
	ui.notice = text;
	clearTimeout(noticeTimer);
	noticeTimer = setTimeout(() => (ui.notice = ''), 2400);
}

export function loadBasket() {
	try {
		const v = JSON.parse(localStorage.getItem(BASKET_KEY) ?? '[]');
		if (Array.isArray(v)) ui.basket = v.filter((x) => typeof x === 'string');
	} catch {
		// Storage unavailable (private mode): the basket simply starts empty.
	}
}
function saveBasket() {
	try {
		localStorage.setItem(BASKET_KEY, JSON.stringify(ui.basket));
	} catch {
		// Not fatal: the basket lives for this visit only.
	}
}
export function toggleBasket(id: string) {
	ui.basket = ui.basket.includes(id) ? ui.basket.filter((x) => x !== id) : [...ui.basket, id];
	saveBasket();
}
export function clearBasket() {
	ui.basket = [];
	saveBasket();
}

/** Copy text; falls back to a hidden textarea where the async clipboard API is unavailable. */
export async function copy(text: string): Promise<boolean> {
	try {
		await navigator.clipboard.writeText(text);
		return true;
	} catch {
		const ta = document.createElement('textarea');
		ta.value = text;
		ta.setAttribute('readonly', '');
		ta.style.position = 'fixed';
		ta.style.opacity = '0';
		document.body.appendChild(ta);
		ta.select();
		let ok = false;
		try {
			ok = document.execCommand('copy');
		} catch {
			ok = false;
		}
		ta.remove();
		return ok;
	}
}
