// Text that scrolls up toward the fixed header fades out before it gets there, so the header never
// needs a band behind it. Mark an element with `data-fade`.

export function fadeUnderHeader(root: HTMLElement) {
	let raf = 0;
	const update = () => {
		raf = 0;
		const bar = parseFloat(getComputedStyle(root).getPropertyValue('--bar')) || 72;
		// Gone by the time it would reach the wordmark; whole again a line's height below the bar.
		const from = bar - 8;
		const span = 30;
		for (const el of root.querySelectorAll<HTMLElement>('[data-fade]')) {
			const top = el.getBoundingClientRect().top;
			const o = Math.min(1, Math.max(0, (top - from) / span));
			el.style.opacity = o >= 1 ? '' : o.toFixed(3);
			el.style.visibility = o <= 0 ? 'hidden' : '';
		}
	};
	const ask = () => {
		if (!raf) raf = requestAnimationFrame(update);
	};
	window.addEventListener('scroll', ask, { passive: true });
	window.addEventListener('resize', ask);
	update();
	return () => {
		cancelAnimationFrame(raf);
		window.removeEventListener('scroll', ask);
		window.removeEventListener('resize', ask);
	};
}
