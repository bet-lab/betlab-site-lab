// What stands on the picture is gone before it would pass under the menu's words, which stay clear over it: it thins out
// line by line over a band under the menu while the page moves up (the mask is Frame.svelte's).
import type { Attachment } from 'svelte/attachments';

export const thin: Attachment<HTMLElement> = (el) => {
	let raf = 0;
	const look = () => {
		raf = 0;
		const y = (parseFloat(getComputedStyle(el).getPropertyValue('--head')) || 64) + 6 - el.getBoundingClientRect().top;
		el.classList.toggle('thin', scrollY > 0 && y > -48);
		el.style.setProperty('--y', `${y.toFixed(1)}px`);
		el.style.setProperty('--k', Math.min(1, scrollY / 24).toFixed(3));
	};
	const moved = () => (raf ||= requestAnimationFrame(look));
	look();
	addEventListener('scroll', moved, { passive: true });
	addEventListener('resize', moved);
	return () => {
		cancelAnimationFrame(raf);
		removeEventListener('scroll', moved);
		removeEventListener('resize', moved);
	};
};
